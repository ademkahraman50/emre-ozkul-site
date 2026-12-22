#!/usr/bin/env python3
"""
Emre Özkul Portfolio & Admin Panel Backend Server
Zero external dependencies — pure Python 3 standard library.
"""

import base64
import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import threading
import time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "data.json"
AUTH_FILE = BASE_DIR / "admin_auth.json"
UPLOAD_DIR = BASE_DIR / "assets" / "uploads"

PORT = int(os.environ.get("PORT", "8765"))
HOST = os.environ.get("HOST", "0.0.0.0" if os.environ.get("PORT") else "127.0.0.1")
SECRET_ADMIN_PATH = "/" + os.environ.get("ADMIN_PATH", "emre-yonetim-50").strip("/")
SESSION_TTL = 60 * 60 * 12  # 12 hours
MAX_BODY_BYTES = 8 * 1024 * 1024  # 8 MB

BLOCKED_STATIC = {
    "server.py",
    "data.json",
    "data.tmp",
    "admin_auth.json",
    "render.yaml",
    "Procfile",
    ".gitignore",
}

DATA_LOCK = threading.Lock()
SESSIONS = {}  # token -> expiry timestamp


def hash_password(password: str, salt: str) -> str:
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return dk.hex()


def ensure_auth_file():
    if not AUTH_FILE.exists():
        salt = secrets.token_hex(16)
        default_pw = os.environ.get("ADMIN_PASSWORD", "1234")
        auth_data = {
            "username": "emre",
            "salt": salt,
            "password_hash": hash_password(default_pw, salt),
            "is_default_password": False,
        }
        AUTH_FILE.write_text(json.dumps(auth_data, ensure_ascii=False, indent=2), encoding="utf-8")


def verify_password(password: str) -> bool:
    ensure_auth_file()
    auth = json.loads(AUTH_FILE.read_text(encoding="utf-8"))
    computed = hash_password(password, auth["salt"])
    return hmac.compare_digest(computed, auth["password_hash"])


def update_password(new_password: str):
    salt = secrets.token_hex(16)
    auth_data = {
        "username": "emre",
        "salt": salt,
        "password_hash": hash_password(new_password, salt),
        "is_default_password": False,
    }
    AUTH_FILE.write_text(json.dumps(auth_data, ensure_ascii=False, indent=2), encoding="utf-8")


def read_data() -> dict:
    with DATA_LOCK:
        return json.loads(DATA_FILE.read_text(encoding="utf-8"))


def write_data(data: dict):
    with DATA_LOCK:
        tmp = DATA_FILE.with_suffix(".tmp")
        tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        tmp.replace(DATA_FILE)


def create_session() -> str:
    now = time.time()
    # Prune expired
    expired = [t for t, exp in SESSIONS.items() if exp < now]
    for t in expired:
        SESSIONS.pop(t, None)
    token = secrets.token_hex(32)
    SESSIONS[token] = now + SESSION_TTL
    return token


def is_authenticated(headers) -> bool:
    auth_header = headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return False
    token = auth_header[7:].strip()
    exp = SESSIONS.get(token)
    if not exp or exp < time.time():
        SESSIONS.pop(token, None)
        return False
    return True


def sanitize_phone(phone: str) -> str:
    digits = re.sub(r"\D+", "", phone or "")
    if digits.startswith("00"):
        digits = digits[2:]
    if digits.startswith("0") and len(digits) == 11:
        digits = "90" + digits[1:]
    elif len(digits) == 10 and digits.startswith("5"):
        digits = "90" + digits
    return digits


class PortfolioHandler(BaseHTTPRequestHandler):
    server_version = "AssuvaPortfolioServer/1.0"

    def log_message(self, format, *args):
        ts = datetime.now().strftime("%H:%M:%S")
        print(f"[{ts}] {self.address_string()} {format % args}", flush=True)

    def send_cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_cors_headers()
        self.end_headers()

    def send_json(self, status: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self):
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0 or length > MAX_BODY_BYTES:
            return None
        raw = self.rfile.read(length)
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            return None

    def serve_static(self, rel_path: str):
        raw_clean = "/" + rel_path.strip("/")
        if raw_clean in ("/admin", "/admin.html"):
            self.send_error(404, "Not Found")
            return

        if raw_clean == SECRET_ADMIN_PATH:
            clean = "admin.html"
        elif rel_path in ("", "/"):
            clean = "index.html"
        else:
            clean = rel_path.lstrip("/")

        target = (BASE_DIR / clean).resolve()
        try:
            target.relative_to(BASE_DIR)
        except ValueError:
            self.send_error(403, "Forbidden")
            return

        if target.name in BLOCKED_STATIC or target.name.startswith("."):
            self.send_error(403, "Forbidden")
            return

        if not target.exists() or not target.is_file():
            self.send_error(404, "Not Found")
            return

        ctype, _ = mimetypes.guess_type(str(target))
        if not ctype:
            ctype = "application/octet-stream"
        if ctype.startswith("text/") or ctype in ("application/javascript", "application/json"):
            ctype += "; charset=utf-8"

        data = target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    def do_HEAD(self):
        parsed = urlparse(self.path)
        if parsed.path.startswith("/api/"):
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            return
        self.serve_static(parsed.path)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/content":
            data = read_data()
            self.send_json(200, {
                "profile": data.get("profile", {}),
                "projects": data.get("projects", []),
                "press": data.get("press", []),
                "timeline": data.get("timeline", []),
                "blockedDates": data.get("blockedDates", []),
            })
            return

        if path == "/api/admin/overview":
            if not is_authenticated(self.headers):
                self.send_json(401, {"error": "Yetkisiz erişim. Lütfen giriş yapın."})
                return
            data = read_data()
            ensure_auth_file()
            auth = json.loads(AUTH_FILE.read_text(encoding="utf-8"))
            appts = data.get("appointments", [])
            self.send_json(200, {
                "profile": data.get("profile", {}),
                "projects": data.get("projects", []),
                "press": data.get("press", []),
                "blockedDates": data.get("blockedDates", []),
                "appointments": appts,
                "isDefaultPassword": bool(auth.get("is_default_password", False)),
                "stats": {
                    "totalAppointments": len(appts),
                    "newAppointments": sum(1 for a in appts if a.get("status") == "Yeni"),
                    "confirmedAppointments": sum(1 for a in appts if a.get("status") == "Onaylandı"),
                    "totalProjects": len(data.get("projects", [])),
                },
            })
            return

        self.serve_static(path)

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/login":
            body = self.read_json_body()
            if not body:
                self.send_json(400, {"error": "Geçersiz istek."})
                return
            password = str(body.get("password", ""))
            if not verify_password(password):
                self.send_json(401, {"error": "Şifre hatalı."})
                return
            token = create_session()
            self.send_json(200, {"ok": True, "token": token})
            return

        if path == "/api/logout":
            auth_header = self.headers.get("Authorization", "")
            if auth_header.startswith("Bearer "):
                SESSIONS.pop(auth_header[7:].strip(), None)
            self.send_json(200, {"ok": True})
            return

        if path == "/api/appointments":
            body = self.read_json_body()
            if not body:
                self.send_json(400, {"error": "Geçersiz veri."})
                return
            name = str(body.get("name", "")).strip()
            contact = str(body.get("contact", "")).strip()
            message = str(body.get("message", "")).strip()
            if not name or not contact or not message:
                self.send_json(400, {"error": "Ad soyad, telefon ve mesaj zorunludur."})
                return
            if not re.match(r"^[a-zA-ZçğıöşüÇĞİÖŞÜ\s]{2,120}$", name):
                self.send_json(400, {"error": "Ad soyad yalnızca harflerden oluşmalıdır."})
                return
            phone_digits = sanitize_phone(contact)
            if not re.match(r"^905\d{9}$", phone_digits):
                self.send_json(400, {"error": "Telefon numarası +90 5 ile başlayan geçerli bir TR cep numarası olmalıdır."})
                return
            contact = f"+90 {phone_digits[2:5]} {phone_digits[5:8]} {phone_digits[8:10]} {phone_digits[10:12]}"

            raw_date = str(body.get("date", "")).strip()[:30]
            data_snapshot = read_data()
            if raw_date and raw_date != "Belirtilmedi":
                parsed_date = None
                for fmt in ("%d.%m.%Y", "%Y-%m-%d"):
                    try:
                        parsed_date = datetime.strptime(raw_date, fmt).date()
                        break
                    except ValueError:
                        pass
                if parsed_date:
                    if parsed_date < datetime.now().date():
                        self.send_json(400, {"error": "Geçmiş bir tarih için randevu alınamaz."})
                        return
                    iso_str = parsed_date.strftime("%Y-%m-%d")
                    for bd in data_snapshot.get("blockedDates", []):
                        if bd.get("date") == iso_str:
                            reason = bd.get("note") or "Müsait değil"
                            self.send_json(400, {"error": f"Seçilen tarih kapalı ({reason}). Lütfen başka bir gün seçin."})
                            return

            appt = {
                "id": "rnd-" + secrets.token_hex(4),
                "name": name[:120],
                "contact": contact[:120],
                "topic": str(body.get("topic", "Genel Görüşme / Randevu")).strip()[:120],
                "date": raw_date,
                "time": str(body.get("time", "Esnek / Fark etmez")).strip()[:40],
                "message": message[:1500],
                "channel": str(body.get("channel", "WhatsApp")).strip()[:20],
                "status": "Yeni",
                "createdAt": datetime.now(timezone.utc).isoformat(),
            }
            data = read_data()
            data.setdefault("appointments", []).insert(0, appt)
            write_data(data)
            self.send_json(201, {"ok": True, "appointment": appt})
            return

        if path == "/api/admin/upload":
            if not is_authenticated(self.headers):
                self.send_json(401, {"error": "Yetkisiz erişim."})
                return
            body = self.read_json_body()
            if not body or "dataUrl" not in body:
                self.send_json(400, {"error": "Görsel verisi bulunamadı."})
                return
            data_url = str(body.get("dataUrl", ""))
            m = re.match(r"^data:image/(jpeg|jpg|png|webp);base64,(.+)$", data_url, re.DOTALL)
            if not m:
                self.send_json(400, {"error": "Yalnızca JPG, PNG veya WebP yüklenebilir."})
                return
            ext = "jpg" if m.group(1) in ("jpeg", "jpg") else m.group(1)
            try:
                raw_bytes = base64.b64decode(m.group(2), validate=True)
            except Exception:
                self.send_json(400, {"error": "Görsel çözümlenemedi."})
                return
            if len(raw_bytes) > 5 * 1024 * 1024:
                self.send_json(400, {"error": "Dosya boyutu 5 MB sınırını aşıyor."})
                return

            UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
            filename = f"img_{int(time.time())}_{secrets.token_hex(4)}.{ext}"
            out_path = UPLOAD_DIR / filename
            out_path.write_bytes(raw_bytes)
            self.send_json(200, {"ok": True, "path": f"assets/uploads/{filename}"})
            return

        if path == "/api/admin/password":
            if not is_authenticated(self.headers):
                self.send_json(401, {"error": "Yetkisiz erişim."})
                return
            body = self.read_json_body()
            if not body:
                self.send_json(400, {"error": "Geçersiz veri."})
                return
            current_pw = str(body.get("currentPassword", ""))
            new_pw = str(body.get("newPassword", ""))
            if not verify_password(current_pw):
                self.send_json(400, {"error": "Mevcut şifre yanlış."})
                return
            if len(new_pw) < 4:
                self.send_json(400, {"error": "Yeni şifre en az 4 karakter olmalıdır."})
                return
            update_password(new_pw)
            self.send_json(200, {"ok": True})
            return

        self.send_json(404, {"error": "Endpoint bulunamadı."})

    def do_PUT(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/admin/content":
            if not is_authenticated(self.headers):
                self.send_json(401, {"error": "Yetkisiz erişim."})
                return
            body = self.read_json_body()
            if not body:
                self.send_json(400, {"error": "Geçersiz JSON."})
                return
            data = read_data()
            if "profile" in body and isinstance(body["profile"], dict):
                prof = data.get("profile", {})
                prof.update(body["profile"])
                if "phoneDisplay" in prof:
                    cleaned_phone = sanitize_phone(prof["phoneDisplay"])
                    if cleaned_phone:
                        prof["phoneRaw"] = cleaned_phone
                data["profile"] = prof
            if "projects" in body and isinstance(body["projects"], list):
                data["projects"] = body["projects"]
            if "press" in body and isinstance(body["press"], list):
                data["press"] = body["press"]
            if "blockedDates" in body and isinstance(body["blockedDates"], list):
                data["blockedDates"] = body["blockedDates"]
            write_data(data)
            self.send_json(200, {"ok": True, "profile": data["profile"]})
            return
        self.send_json(404, {"error": "Endpoint bulunamadı."})

    def do_PATCH(self):
        parsed = urlparse(self.path)
        if parsed.path.startswith("/api/admin/appointments/"):
            if not is_authenticated(self.headers):
                self.send_json(401, {"error": "Yetkisiz erişim."})
                return
            appt_id = parsed.path.rsplit("/", 1)[-1]
            body = self.read_json_body()
            if not body:
                self.send_json(400, {"error": "Geçersiz veri."})
                return
            status = str(body.get("status", "")).strip()
            if status not in ("Yeni", "Onaylandı", "Tamamlandı", "İptal"):
                self.send_json(400, {"error": "Geçersiz durum."})
                return
            data = read_data()
            found = False
            for a in data.get("appointments", []):
                if a.get("id") == appt_id:
                    a["status"] = status
                    found = True
                    break
            if not found:
                self.send_json(404, {"error": "Randevu bulunamadı."})
                return
            write_data(data)
            self.send_json(200, {"ok": True})
            return
        self.send_json(404, {"error": "Endpoint bulunamadı."})

    def do_DELETE(self):
        parsed = urlparse(self.path)
        if parsed.path.startswith("/api/admin/appointments/"):
            if not is_authenticated(self.headers):
                self.send_json(401, {"error": "Yetkisiz erişim."})
                return
            appt_id = parsed.path.rsplit("/", 1)[-1]
            data = read_data()
            appts = data.get("appointments", [])
            new_appts = [a for a in appts if a.get("id") != appt_id]
            if len(new_appts) == len(appts):
                self.send_json(404, {"error": "Randevu bulunamadı."})
                return
            data["appointments"] = new_appts
            write_data(data)
            self.send_json(200, {"ok": True})
            return
        self.send_json(404, {"error": "Endpoint bulunamadı."})


if __name__ == "__main__":
    ensure_auth_file()
    server = ThreadingHTTPServer((HOST, PORT), PortfolioHandler)
    print(f"Portfolio & Admin server listening on http://{HOST}:{PORT}/ (Private Admin: {SECRET_ADMIN_PATH})", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
