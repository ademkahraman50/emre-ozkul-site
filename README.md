# Emre Özkul — Kişisel Portfolyo, Proje Vitrini & Admin Paneli

Nevşehir / Avanos merkezli Assuva Savunma Sanayi Elektrik-Elektronik Mühendisi **Emre Özkul** için hazırlanmış kişisel portfolyo, cihaz vitrini, randevu ve yönetim paneli uygulaması.

## Özellikler
- Gerçek cihaz fotoğrafları, çıkış tarihleri ve teknik özet pencereleri
- İnteraktif LiDAR 3B / Gaz Sensörü / İDA Rota simülasyonu
- TR / EN dil geçişi, PDF CV indirme, Dijital QR Kartvizit (`.vcf`), tam ekran Lightbox galeri
- Randevu formu (sadece harf / `+90 5` TR cep numarası / geçmiş & kapalı tarih koruması) → WhatsApp, SMS ve doğrudan Admin Paneline kayıt
- Şifre korumalı Admin Paneli (`/admin`): Randevu yönetimi, Excel (CSV) dışa aktarma, kapalı gün belirleme, profil/fotoğraf/proje/basın düzenleme

## Yerel Çalıştırma
```bash
python3 server.py
```
- Site: `http://127.0.0.1:8765`
- Admin Paneli: `http://127.0.0.1:8765/admin`

## Render.com 7/24 Kalıcı Yayın
1. Bu depoyu GitHub’a yükleyin.
2. [Render.com](https://render.com) → **New +** → **Blueprint** (veya **Web Service**) seçip GitHub deponuzu bağlayın.
3. `ADMIN_PASSWORD` ortam değişkenine istediğiniz yönetici şifresini yazın ve **Deploy** butonuna basın.
