# Bakso Ikan Ali — Sistem Informasi Geospasial & QR Titik Kunci

Aplikasi web informasi lokasi outlet, batas jangkauan pengiriman (`POLYGON SRID 4326`), pemesanan via Scan QR titik delivery (`POINT SRID 4326`), dan riwayat pembelian terpisah berdasarkan peran pengguna (**Pembeli**, **Pemilik Usaha**, **Kurir**, dan **Admin Bakso Ikan**).

## Struktur Folder Terpisah
- `api/` — Back-end Express.js + MySQL (`mysql2/promise`) dengan query geospasial.
- `frontend-titik-kunci/` — Front-end React + Vite + Tailwind CSS.
- `titikkunci_database.sql` (dan `api/database/titikkunci_database.sql`) — File SQL **full & final (1 kali instalasi)** tanpa migrasi ulang.

## 1. Instalasi Database (1 Kali Import)
1. Buka **phpMyAdmin** (Laragon / MySQL 8.4) atau terminal MySQL.
2. Import file `titikkunci_database.sql` (otomatis membuat database `titikkunci_database`, seluruh tabel spasial, data asli tanpa diubah, data tambahan `delivery_points`, kolom tujuan pengantaran, dan `qr_scan_logs`).

## 2. Menjalankan Back-end & Front-end di Terminal Terpisah

### Terminal 1 — Back-end (`api`)
```bash
cd api
cp .env.example .env   # isi DB_USER / DB_PASSWORD sesuai MySQL lokal Anda
npm install
npm run dev            # berjalan di http://localhost:5000
```

### Terminal 2 — Front-end (`frontend-titik-kunci`)
```bash
cd frontend-titik-kunci
npm install
npm run dev            # berjalan di http://localhost:5173 (proxy /api -> :5000)
```
