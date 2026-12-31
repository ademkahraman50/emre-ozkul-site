#!/usr/bin/env python3
"""
Emre Özkul Portfolio & Admin Panel Backend Server
Zero external dependencies — pure Python 3 standard library.
Hardened with PBKDF2-SHA256, optional TOTP 2FA, brute-force IP lockout,
HttpOnly session cookies, security headers, anti-spam rate limiting,
security audit logs, and backup/restore APIs.
"""

import base64
import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import struct
import threading
import time
from datetime import datetime, timezone
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote, urlparse

BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "data.json"
AUTH_FILE = BASE_DIR / "admin_auth.json"
SECURITY_LOG_FILE = BASE_DIR / "security_logs.json"
UPLOAD_DIR = BASE_DIR / "assets" / "uploads"

PORT = int(os.environ.get("PORT", "8765"))
HOST = os.environ.get("HOST", "0.0.0.0" if os.environ.get("PORT") else "127.0.0.1")
SECRET_ADMIN_PATH = "/" + os.environ.get("ADMIN_PATH", "emre-yonetim-50").strip("/")
SESSION_TTL = 60 * 60 * 12  # 12 hours
SESSION_COOKIE_NAME = "emre_adm_sid"
MAX_BODY_BYTES = 8 * 1024 * 1024  # 8 MB

MAX_LOGIN_FAILS = 5
LOCKOUT_SECONDS = 15 * 60  # 15 minutes
APPT_WINDOW_SECONDS = 10 * 60  # 10 minutes
MAX_APPT_PER_WINDOW = 5
MAX_SECURITY_LOGS = 100

BLOCKED_STATIC = {
    "server.py",
    "data.json",
    "data.tmp",
    "admin_auth.json",
    "admin_auth.tmp",
    "smtp_config.json",
    "smtp_config.tmp",
    "security_logs.json",
    "security_logs.tmp",
    "render.yaml",
    "Procfile",
    ".gitignore",
}

CSP_HEADER = (
    "default-src 'self'; "
    "img-src 'self' data: https://api.qrserver.com; "
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
    "font-src 'self' https://fonts.gstatic.com; "
    "script-src 'self' 'unsafe-inline'; "
    "connect-src 'self' http://127.0.0.1:8765; "
    "frame-ancestors 'none'; "
    "base-uri 'self'"
)

DATA_LOCK = threading.Lock()
AUTH_LOCK = threading.Lock()
LOG_LOCK = threading.Lock()
SESSIONS = {}  # token -> {"exp": float, "ip": str, "ua": str, "createdAt": str}
LOGIN_ATTEMPTS = {}  # ip -> {"fails": int, "locked_until": float}
APPT_RATE = {}  # ip -> [timestamps]


def hash_password(password: str, salt: str) -> str:
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return dk.hex()


def read_auth() -> dict:
    with AUTH_LOCK:
        if not AUTH_FILE.exists():
            salt = secrets.token_hex(16)
            default_pw = os.environ.get("ADMIN_PASSWORD", "1234")
            auth_data = {
                "username": "emre",
                "salt": salt,
                "password_hash": hash_password(default_pw, salt),
                "is_default_password": False,
                "totp_enabled": False,
                "totp_secret": "",
                "totp_pending_secret": "",
            }
            AUTH_FILE.write_text(json.dumps(auth_data, ensure_ascii=False, indent=2), encoding="utf-8")
            return auth_data
        auth = json.loads(AUTH_FILE.read_text(encoding="utf-8"))
        auth.setdefault("totp_enabled", False)
        auth.setdefault("totp_secret", "")
        auth.setdefault("totp_pending_secret", "")
        return auth


def write_auth(auth_data: dict):
    with AUTH_LOCK:
        tmp = AUTH_FILE.with_suffix(".tmp")
        tmp.write_text(json.dumps(auth_data, ensure_ascii=False, indent=2), encoding="utf-8")
        tmp.replace(AUTH_FILE)


def ensure_auth_file():
    read_auth()


def verify_password(password: str) -> bool:
    auth = read_auth()
    computed = hash_password(password, auth["salt"])
    return hmac.compare_digest(computed, auth["password_hash"])


def update_password(new_password: str):
    auth = read_auth()
    salt = secrets.token_hex(16)
    auth["salt"] = salt
    auth["password_hash"] = hash_password(new_password, salt)
    auth["is_default_password"] = False
    write_auth(auth)


# ---------- RFC 6238 TOTP (Google Authenticator / Apple Passwords) ----------
def generate_totp_secret() -> str:
    return base64.b32encode(secrets.token_bytes(20)).decode("ascii").rstrip("=")


def compute_totp(secret: str, counter: int) -> str:
    padded = secret.upper() + "=" * ((8 - len(secret) % 8) % 8)
    key = base64.b32decode(padded, casefold=True)
    msg = struct.pack(">Q", counter)
    digest = hmac.new(key, msg, hashlib.sha1).digest()
    offset = digest[-1] & 0x0F
    code_int = (struct.unpack(">I", digest[offset:offset + 4])[0] & 0x7FFFFFFF) % 1_000_000
    return f"{code_int:06d}"


def verify_totp(secret: str, code: str, window: int = 1) -> bool:
    cleaned = re.sub(r"\s+", "", str(code or ""))
    if not secret or not re.match(r"^\d{6}$", cleaned):
        return False
    now_counter = int(time.time() // 30)
    for drift in range(-window, window + 1):
        if hmac.compare_digest(compute_totp(secret, now_counter + drift), cleaned):
            return True
    return False


# ---------- Security Audit Logs ----------
def read_security_logs() -> list:
    with LOG_LOCK:
        if not SECURITY_LOG_FILE.exists():
            return []
        try:
            data = json.loads(SECURITY_LOG_FILE.read_text(encoding="utf-8"))
            return data if isinstance(data, list) else []
        except Exception:
            return []


def log_security_event(event_type: str, ip: str, detail: str, ua: str = ""):
    entry = {
        "id": "log-" + secrets.token_hex(4),
        "time": datetime.now(timezone.utc).isoformat(),
        "type": event_type,
        "ip": str(ip or "unknown")[:64],
        "detail": str(detail or "")[:240],
        "ua": str(ua or "")[:140],
    }
    with LOG_LOCK:
        logs = []
        if SECURITY_LOG_FILE.exists():
            try:
                raw = json.loads(SECURITY_LOG_FILE.read_text(encoding="utf-8"))
                if isinstance(raw, list):
                    logs = raw
            except Exception:
                logs = []
        logs.insert(0, entry)
        logs = logs[:MAX_SECURITY_LOGS]
        tmp = SECURITY_LOG_FILE.with_suffix(".tmp")
        tmp.write_text(json.dumps(logs, ensure_ascii=False, indent=2), encoding="utf-8")
        tmp.replace(SECURITY_LOG_FILE)


# ---------- Data Storage ----------
def read_data() -> dict:
    with DATA_LOCK:
        return json.loads(DATA_FILE.read_text(encoding="utf-8"))


def write_data(data: dict):
    with DATA_LOCK:
        tmp = DATA_FILE.with_suffix(".tmp")
        tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        tmp.replace(DATA_FILE)


# ---------- Sessions & Rate Limiting ----------
def prune_sessions():
    now = time.time()
    expired = [t for t, meta in list(SESSIONS.items()) if meta["exp"] < now]
    for t in expired:
        SESSIONS.pop(t, None)


def create_session(ip: str = "", ua: str = "") -> str:
    prune_sessions()
    token = secrets.token_hex(32)
    SESSIONS[token] = {
        "exp": time.time() + SESSION_TTL,
        "ip": ip,
        "ua": ua[:120],
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }
    return token


def get_token_from_headers(headers) -> str:
    auth_header = headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        tok = auth_header[7:].strip()
        if tok:
            return tok
    cookie_header = headers.get("Cookie", "")
    if cookie_header:
        c = SimpleCookie()
        try:
            c.load(cookie_header)
            if SESSION_COOKIE_NAME in c:
                return c[SESSION_COOKIE_NAME].value.strip()
        except Exception:
            pass
    return ""


def is_authenticated(headers) -> bool:
    token = get_token_from_headers(headers)
    if not token:
        return False
    meta = SESSIONS.get(token)
    if not meta or meta["exp"] < time.time():
        SESSIONS.pop(token, None)
        return False
    return True


def check_login_lockout(ip: str) -> int:
    rec = LOGIN_ATTEMPTS.get(ip)
    if not rec:
        return 0
    rem = int(rec["locked_until"] - time.time())
    if rem > 0:
        return rem
    if rec["locked_until"] > 0:
        LOGIN_ATTEMPTS.pop(ip, None)
    return 0


def record_login_failure(ip: str) -> tuple[int, bool]:
    rec = LOGIN_ATTEMPTS.get(ip, {"fails": 0, "locked_until": 0.0})
    rec["fails"] += 1
    locked = False
    if rec["fails"] >= MAX_LOGIN_FAILS:
        rec["locked_until"] = time.time() + LOCKOUT_SECONDS
        locked = True
    LOGIN_ATTEMPTS[ip] = rec
    remaining_tries = max(0, MAX_LOGIN_FAILS - rec["fails"])
    return remaining_tries, locked


def reset_login_failures(ip: str):
    LOGIN_ATTEMPTS.pop(ip, None)


def check_appt_rate_limit(ip: str) -> bool:
    now = time.time()
    hits = [ts for ts in APPT_RATE.get(ip, []) if now - ts < APPT_WINDOW_SECONDS]
    if len(hits) >= MAX_APPT_PER_WINDOW:
        APPT_RATE[ip] = hits
        return False
    hits.append(now)
    APPT_RATE[ip] = hits
    return True


VALID_TR_GSM_PREFIXES = {
    "501", "505", "506", "507", "516",
    "530", "531", "532", "533", "534", "535", "536", "537", "538", "539",
    "540", "541", "542", "543", "544", "545", "546", "547", "548", "549",
    "551", "552", "553", "554", "555", "559", "561",
}

FAKE_NAME_WORDS = {
    "test", "deneme", "asdf", "asdfg", "qwer", "qwert", "zxcv",
    "sahte", "fake", "isim", "soyisim", "salla", "null", "none", "spam",
}

DISPOSABLE_EMAIL_DOMAINS = {
    "tempmail.com", "temp-mail.org", "temp-mail.io", "yopmail.com", "yopmail.fr", "yopmail.net",
    "guerrillamail.com", "guerrillamail.org", "guerrillamail.net", "sharklasers.com",
    "mailinator.com", "10minutemail.com", "10minutemail.net", "trashmail.com", "throwawaymail.com",
    "fakeinbox.com", "dispostable.com", "getnada.com", "mohmal.com", "maildrop.cc",
    "mintemail.com", "mytemp.email", "emailondeck.com", "tempinbox.com", "discard.email",
    "example.com", "example.org", "test.com", "fake.com", "sahte.com", "asdf.com", "mail.test",
}

TYPO_EMAIL_DOMAINS = {
    "gmial.com", "gmal.com", "gamil.com", "gnail.com", "gmaill.com", "gmail.co", "gmail.con", "gmail.cm",
    "hotmial.com", "hotmal.com", "hotmaill.com", "outlok.com", "outllok.com", "yaho.com", "yhoo.com",
}


def validate_full_name(name: str) -> str:
    if not re.match(r"^[a-zA-ZçğıöşüÇĞİÖŞÜ\s]{4,120}$", name):
        return "Ad soyad yalnızca harflerden oluşmalıdır."
    parts = [p for p in name.split() if p]
    if len(parts) < 2:
        return "Lütfen hem adınızı hem soyadınızı aralarında boşluk bırakarak girin."
    for w in parts:
        if len(w) < 2:
            return "Ad ve soyad en az 2'şer harften oluşmalıdır."
        low = w.lower()
        if re.search(r"(.)\1{3,}", low) or low in FAKE_NAME_WORDS:
            return "Lütfen geçerli ve gerçek bir Ad Soyad girin."
    return ""


def validate_tr_phone_digits(phone_digits: str) -> str:
    if not re.match(r"^905\d{9}$", phone_digits):
        return "Telefon numarası +90 5 ile başlayan geçerli bir TR cep numarası olmalıdır."
    mob10 = phone_digits[2:]  # 5XXXXXXXXX
    prefix = mob10[:3]
    sub7 = mob10[3:]
    if prefix not in VALID_TR_GSM_PREFIXES:
        return "Geçersiz operatör kodu. Lütfen gerçek bir Türkiye cep numarası girin."
    fake_seqs = {"1234567", "0123456", "2345678", "3456789", "7654321", "9876543", "8765432", "6543210", "1112223", "1231231"}
    if re.search(r"(\d)\1{4,}", sub7) or len(set(mob10)) < 3 or sub7 in fake_seqs:
        return "Sahte veya deneme telefon numaraları kabul edilmez. Lütfen gerçek cep numaranızı girin."
    return ""


def validate_email_strict(raw_email: str) -> str:
    email = (raw_email or "").strip().lower()
    if not email:
        return ""
    if not re.match(r"^[a-z0-9._%+-]{3,64}@[a-z0-9.-]+\.[a-z]{2,12}$", email) or ".." in email or email.startswith(".") or ".@" in email:
        return "Lütfen geçerli bir e-posta adresi girin."
    local, domain = email.split("@", 1)
    if domain in TYPO_EMAIL_DOMAINS:
        return "E-posta uzantısı hatalı yazılmış görünüyor (örn: gmail.com)."
    if domain in DISPOSABLE_EMAIL_DOMAINS:
        return "Geçici veya sahte e-posta adresleri kabul edilmez."

    base_local = local.split("+", 1)[0]
    clean_local = base_local.replace(".", "")
    letters_only = re.sub(r"[^a-z]", "", clean_local)
    digits_only = re.sub(r"[^0-9]", "", clean_local)

    if domain == "gmail.com":
        if re.search(r"[^a-z0-9.]", base_local) or len(clean_local) < 6 or len(clean_local) > 30 or clean_local.isdigit():
            return "Geçersiz Gmail adresi (Gmail 6–30 karakter olmalı, _ veya - içeremez ve sadece rakam olamaz)."
        if len(letters_only) < 3 or (len(digits_only) / max(1, len(clean_local))) > 0.65:
            return "Bu Gmail adresi sahte/geçersiz görünüyor. Lütfen gerçek Gmail adresinizi girin."

    fake_tokens = (
        "test", "deneme", "sahte", "fake", "spam", "salla", "gecici", "dummy", "example",
        "noname", "rasgele", "random", "asdf", "sdfg", "dfgh", "fghj", "ghjk", "hjkl",
        "qwer", "wert", "erty", "rtyu", "tyui", "yuio", "uiop", "zxcv", "xcvb", "cvbn", "vbnm",
        "asd", "qwe", "zxc", "1234", "2345", "3456", "4567", "5678", "6789", "0123", "9876", "8765", "7654",
    )
    has_fake = any(t in clean_local for t in fake_tokens)
    has_rep = bool(re.search(r"(.)\1{3,}", clean_local))
    is_rep_chunk = bool(re.match(r"^(.{2,4})\1+$", clean_local))
    is_alt_ld = bool(re.search(r"([a-z]\d){3,}|(\d[a-z]){3,}", clean_local))
    no_vowels = len(letters_only) >= 5 and not re.search(r"[aeiou]", letters_only)
    gibberish = bool(re.search(r"[bcdfghjklmnpqrstvwxyz]{5,}", letters_only))

    if has_fake or has_rep or is_rep_chunk or is_alt_ld or no_vowels or gibberish:
        return "Sahte, rastgele veya deneme e-posta adresleri kabul edilmez. Lütfen gerçek e-posta adresinizi girin."
    return ""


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
    server_version = "AssuvaPortfolioServer/2.0"

    def log_message(self, format, *args):
        ts = datetime.now().strftime("%H:%M:%S")
        print(f"[{ts}] {self.address_string()} {format % args}", flush=True)

    def get_client_ip(self) -> str:
        xff = self.headers.get("X-Forwarded-For", "")
        if xff:
            return xff.split(",")[0].strip()
        return self.client_address[0] if self.client_address else "unknown"

    def is_https_request(self) -> bool:
        return self.headers.get("X-Forwarded-Proto", "").lower() == "https"

    def send_security_headers(self, noindex: bool = False):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        self.send_header("Content-Security-Policy", CSP_HEADER)
        if noindex:
            self.send_header("X-Robots-Tag", "noindex, nofollow, noarchive")

    def send_cors_headers(self):
        origin = self.headers.get("Origin", "")
        if origin and origin != "null":
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Access-Control-Allow-Credentials", "true")
            self.send_header("Vary", "Origin")
        else:
            self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")

    def build_cookie_header(self, token: str, clear: bool = False) -> str:
        secure_attr = "; Secure" if self.is_https_request() else ""
        if clear:
            return f"{SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0{secure_attr}"
        return f"{SESSION_COOKIE_NAME}={token}; Path=/; HttpOnly; SameSite=Strict; Max-Age={SESSION_TTL}{secure_attr}"

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_security_headers(noindex=True)
        self.send_cors_headers()
        self.end_headers()

    def send_json(self, status: int, payload: dict, extra_headers: list = None):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_security_headers(noindex=True)
        self.send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if extra_headers:
            for k, v in extra_headers:
                self.send_header(k, v)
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

        is_admin_page = raw_clean == SECRET_ADMIN_PATH
        if is_admin_page:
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
        is_code_asset = target.suffix.lower() in (".html", ".css", ".js")
        self.send_response(200)
        self.send_security_headers(noindex=is_admin_page)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header(
            "Cache-Control",
            "no-store, no-cache, must-revalidate, max-age=0" if (is_admin_page or is_code_asset) else "no-cache",
        )
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    def do_HEAD(self):
        parsed = urlparse(self.path)
        if parsed.path.startswith("/api/"):
            self.send_response(200)
            self.send_security_headers(noindex=True)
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
            prune_sessions()
            data = read_data()
            auth = read_auth()
            appts = data.get("appointments", [])
            now = time.time()
            locked_count = sum(1 for r in LOGIN_ATTEMPTS.values() if r.get("locked_until", 0) > now)
            self.send_json(200, {
                "profile": data.get("profile", {}),
                "projects": data.get("projects", []),
                "press": data.get("press", []),
                "blockedDates": data.get("blockedDates", []),
                "appointments": appts,
                "isDefaultPassword": bool(auth.get("is_default_password", False)),
                "security": {
                    "totpEnabled": bool(auth.get("totp_enabled", False)),
                    "activeSessions": len(SESSIONS),
                    "lockedIpsCount": locked_count,
                    "recentLogs": read_security_logs()[:30],
                },
                "stats": {
                    "totalAppointments": len(appts),
                    "newAppointments": sum(1 for a in appts if a.get("status") == "Yeni"),
                    "confirmedAppointments": sum(1 for a in appts if a.get("status") == "Onaylandı"),
                    "totalProjects": len(data.get("projects", [])),
                },
            })
            return

        if path == "/api/admin/backup":
            if not is_authenticated(self.headers):
                self.send_json(401, {"error": "Yetkisiz erişim."})
                return
            data = read_data()
            ip = self.get_client_ip()
            ua = self.headers.get("User-Agent", "")
            log_security_event("BACKUP_EXPORT", ip, "Tam site yedeği indirildi.", ua)
            raw = json.dumps(data, ensure_ascii=False, indent=2).encode("utf-8")
            date_str = datetime.now().strftime("%Y-%m-%d")
            self.send_response(200)
            self.send_security_headers(noindex=True)
            self.send_cors_headers()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Disposition", f'attachment; filename="emre_ozkul_yedek_{date_str}.json"')
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(raw)
            return

        self.serve_static(path)

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path
        ip = self.get_client_ip()
        ua = self.headers.get("User-Agent", "")

        if path == "/api/login":
            rem_lock = check_login_lockout(ip)
            if rem_lock > 0:
                mins = max(1, (rem_lock + 59) // 60)
                log_security_event("LOGIN_LOCKED", ip, f"Kilitli IP giriş denemesi ({mins} dk kaldı).", ua)
                self.send_json(429, {"error": f"Çok fazla hatalı deneme. Güvenlik nedeniyle {mins} dakika bekleyin."})
                return

            body = self.read_json_body()
            if not body:
                self.send_json(400, {"error": "Geçersiz istek."})
                return

            password = str(body.get("password", ""))
            totp_code = str(body.get("totpCode", "")).strip()

            if not verify_password(password):
                rem_tries, locked = record_login_failure(ip)
                if locked:
                    log_security_event("LOGIN_LOCKED", ip, "5 hatalı şifre denemesi sonrası IP 15 dk kilitlendi.", ua)
                    self.send_json(429, {"error": "5 kez hatalı şifre girildi. Bu IP 15 dakika kilitlendi."})
                else:
                    log_security_event("LOGIN_FAIL", ip, f"Hatalı şifre denemesi (kalan hak: {rem_tries}).", ua)
                    self.send_json(401, {"error": f"Şifre hatalı. (Kalan deneme hakkı: {rem_tries})"})
                return

            auth = read_auth()
            if auth.get("totp_enabled") and auth.get("totp_secret"):
                if not totp_code:
                    self.send_json(200, {"ok": False, "requiresTotp": True, "message": "Google Authenticator 6 haneli kodunu girin."})
                    return
                if not verify_totp(auth["totp_secret"], totp_code):
                    rem_tries, locked = record_login_failure(ip)
                    log_security_event("TOTP_FAIL", ip, f"Hatalı 2FA kodu (kalan hak: {rem_tries}).", ua)
                    if locked:
                        self.send_json(429, {"error": "Çok fazla hatalı 2FA kodu. IP 15 dakika kilitlendi."})
                    else:
                        self.send_json(401, {"error": f"6 haneli 2FA kodu geçersiz. (Kalan hak: {rem_tries})"})
                    return

            reset_login_failures(ip)
            token = create_session(ip, ua)
            log_security_event("LOGIN_OK", ip, "Admin paneline başarılı giriş yapıldı.", ua)
            self.send_json(
                200,
                {"ok": True, "token": token},
                extra_headers=[("Set-Cookie", self.build_cookie_header(token))],
            )
            return

        if path == "/api/logout":
            tok = get_token_from_headers(self.headers)
            if tok:
                SESSIONS.pop(tok, None)
            log_security_event("LOGOUT", ip, "Admin oturumu kapatıldı.", ua)
            self.send_json(
                200,
                {"ok": True},
                extra_headers=[("Set-Cookie", self.build_cookie_header("", clear=True))],
            )
            return

        if path == "/api/admin/logout-all":
            if not is_authenticated(self.headers):
                self.send_json(401, {"error": "Yetkisiz erişim."})
                return
            count = len(SESSIONS)
            SESSIONS.clear()
            log_security_event("LOGOUT_ALL", ip, f"Tüm cihazlardaki {count} oturum sonlandırıldı.", ua)
            self.send_json(
                200,
                {"ok": True, "closed": count},
                extra_headers=[("Set-Cookie", self.build_cookie_header("", clear=True))],
            )
            return

        if path == "/api/admin/2fa/setup":
            if not is_authenticated(self.headers):
                self.send_json(401, {"error": "Yetkisiz erişim."})
                return
            auth = read_auth()
            secret = generate_totp_secret()
            auth["totp_pending_secret"] = secret
            write_auth(auth)
            issuer = quote("EmreOzkul-Assuva")
            account = quote("emre@assuva-panel")
            otpauth_url = f"otpauth://totp/{issuer}:{account}?secret={secret}&issuer={issuer}&algorithm=SHA1&digits=6&period=30"
            self.send_json(200, {"ok": True, "secret": secret, "otpauthUrl": otpauth_url})
            return

        if path == "/api/admin/2fa/enable":
            if not is_authenticated(self.headers):
                self.send_json(401, {"error": "Yetkisiz erişim."})
                return
            body = self.read_json_body()
            code = str((body or {}).get("code", "")).strip()
            auth = read_auth()
            pending = auth.get("totp_pending_secret", "")
            if not pending:
                self.send_json(400, {"error": "Önce 2FA kurulumunu başlatın."})
                return
            if not verify_totp(pending, code):
                self.send_json(400, {"error": "6 haneli doğrulama kodu geçersiz. Telefonunuzun saatini kontrol edip tekrar deneyin."})
                return
            auth["totp_enabled"] = True
            auth["totp_secret"] = pending
            auth["totp_pending_secret"] = ""
            write_auth(auth)
            log_security_event("TOTP_ENABLED", ip, "Çift Aşamalı Doğrulama (2FA) aktifleştirildi.", ua)
            self.send_json(200, {"ok": True})
            return

        if path == "/api/admin/2fa/disable":
            if not is_authenticated(self.headers):
                self.send_json(401, {"error": "Yetkisiz erişim."})
                return
            body = self.read_json_body() or {}
            password = str(body.get("password", ""))
            if not verify_password(password):
                self.send_json(400, {"error": "2FA kapatmak için mevcut yönetici şifrenizi doğru girin."})
                return
            auth = read_auth()
            auth["totp_enabled"] = False
            auth["totp_secret"] = ""
            auth["totp_pending_secret"] = ""
            write_auth(auth)
            log_security_event("TOTP_DISABLED", ip, "Çift Aşamalı Doğrulama (2FA) devre dışı bırakıldı.", ua)
            self.send_json(200, {"ok": True})
            return

        if path == "/api/admin/restore":
            if not is_authenticated(self.headers):
                self.send_json(401, {"error": "Yetkisiz erişim."})
                return
            body = self.read_json_body()
            if not isinstance(body, dict) or not isinstance(body.get("profile"), dict) or not isinstance(body.get("projects"), list):
                self.send_json(400, {"error": "Geçersiz yedek dosyası formatı."})
                return
            cleaned = {
                "profile": body.get("profile", {}),
                "projects": body.get("projects", []),
                "press": body.get("press", []) if isinstance(body.get("press"), list) else [],
                "timeline": body.get("timeline", []) if isinstance(body.get("timeline"), list) else [],
                "blockedDates": body.get("blockedDates", []) if isinstance(body.get("blockedDates"), list) else [],
                "appointments": body.get("appointments", []) if isinstance(body.get("appointments"), list) else [],
            }
            write_data(cleaned)
            log_security_event("BACKUP_RESTORE", ip, f"Yedek geri yüklendi ({len(cleaned['projects'])} proje, {len(cleaned['appointments'])} randevu).", ua)
            self.send_json(200, {"ok": True})
            return

        if path == "/api/appointments":
            data_snapshot = read_data()
            if data_snapshot.get("profile", {}).get("acceptingAppointments", True) is False:
                self.send_json(403, {"error": "Şu an randevu kabul edilmiyor (Müsait Değil). Lütfen daha sonra tekrar deneyin."})
                return

            body = self.read_json_body()
            if not body:
                self.send_json(400, {"error": "Geçersiz veri."})
                return
            # Honeypot anti-bot field
            if str(body.get("website", "")).strip():
                log_security_event("APPT_SPAM_BLOCKED", ip, "Honeypot bot randevu girişimi engellendi.", ua)
                self.send_json(400, {"error": "Geçersiz istek."})
                return
            if not check_appt_rate_limit(ip):
                log_security_event("APPT_SPAM_BLOCKED", ip, "Randevu hız limiti aşıldı.", ua)
                self.send_json(429, {"error": "Çok sık randevu gönderildi. Lütfen birkaç dakika sonra tekrar deneyin."})
                return

            name = " ".join(str(body.get("name", "")).strip().split())
            contact = str(body.get("contact", "")).strip()
            message = str(body.get("message", "")).strip()
            if not name or not contact or not message:
                self.send_json(400, {"error": "Ad soyad, telefon ve mesaj zorunludur."})
                return
            name_err = validate_full_name(name)
            if name_err:
                self.send_json(400, {"error": name_err})
                return
            phone_digits = sanitize_phone(contact)
            phone_err = validate_tr_phone_digits(phone_digits)
            if phone_err:
                self.send_json(400, {"error": phone_err})
                return
            contact = f"+90 {phone_digits[2:5]} {phone_digits[5:8]} {phone_digits[8:10]} {phone_digits[10:12]}"

            raw_date = str(body.get("date", "")).strip()[:30]
            if raw_date and raw_date not in ("Belirtilmedi", "Not specified"):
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
                "date": raw_date or "Belirtilmedi",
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
            log_security_event("PASSWORD_CHANGED", ip, "Yönetici şifresi güncellendi.", ua)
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
