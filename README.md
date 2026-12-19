# Lvara.Lab — Multiplatform Trading Journal

![Thumbnail Lvara.Lab](./Tampilan%20Asset/02-Thumbnail-1920x720-Landscape.png)

**Lvara.Lab** adalah aplikasi **Trading Journal Multiplatform** (Web, PWA, Mobile Android/iOS via Capacitor, dan Desktop via Tauri) untuk **Saham, Crypto, dan Forex**, dirancang dengan sistem visual **Neo-Brutalist Kawaii & Acid Lime** (`#D6F829`).

Kini dilengkapi **database SQLite lokal** (`./data/lvara-journal.sqlite`) dengan **cache offline otomatis** (`localStorage`), **Export PDF (`.pdf`)** dan **Export Excel 3-sheet (`.xlsx`)**, serta aset logo baru `Lvara.Lab`, thumbnail, dan screenshot di folder **`Tampilan Asset/`**.

---

## Daftar Fitur Utama

- **Analytics Dashboard**: Filter aset (`Semua`, `Saham`, `Crypto`, `Forex`), 4 KPI Cards (**Total Net PnL**, **Win Rate**, **Profit Factor**, **Avg R:R**), **Equity Curve Chart** interaktif, perbandingan performa antar aset, evaluasi psikologi (`Disiplin`, `Tenang`, `FOMO`, `Revenge`), dan peringkat setup strategi.
- **Multi-Asset Trade Logger**: Form tambah/edit dinamis sesuai kelas aset:
  - **Saham** → Lot, Lembar Saham, Sekuritas
  - **Crypto** → Spot / Futures, Leverage
  - **Forex** → Lot, Pips (+/-), Sesi Pasar (`Asia`, `London`, `New York`, `Overlap`)
- **Database SQLite + Offline-First**:
  - Mode Web/Server menyimpan data secara persisten di `./data/lvara-journal.sqlite` melalui Next.js API Routes dengan query terparameterisasi.
  - Mode statis (Capacitor/Tauri) atau saat offline otomatis menggunakan cache `localStorage` tanpa crash.
  - Unduh langsung file database **`.sqlite`** atau **Backup JSON** (Gabungkan / Timpa Semua).
- **Export PDF & Excel Universal**:
  - **Export PDF (`.pdf`)**: `Lvara-Lab-YYYY-MM-DD.pdf` lengkap dengan logo `Lvara.Lab`, ringkasan KPI, Analitik Per Aset, Evaluasi Psikologi, Performa Setup Strategi, dan Riwayat Jurnal lengkap.
  - **Export Excel (`.xlsx`)**: `Lvara-Lab-YYYY-MM-DD.xlsx` berisi 3 sheet (`Jurnal_Trading`, `Analitik_Per_Aset`, `Evaluasi_Strategi`) dengan fallback aman untuk Web & Mobile.
- **PWA Siap Pasang**: Web App Manifest, Service Worker offline, ikon PNG (192x192, 512x512, maskable, dan `apple-touch-icon.png`), serta tombol instalasi in-app.

---

## Galeri Aset (`Tampilan Asset/`)

| File | Rasio / Ukuran | Keterangan |
| :--- | :--- | :--- |
| `Tampilan Asset/01-Logo-Lvara-Lab-1x1.png` | `1024 × 1024` (1:1) | Logo resmi baru `Lvara.Lab` (recolor Acid Lime & Hitam) |
| `Tampilan Asset/02-Thumbnail-1920x720-Landscape.png` | `1920 × 720` (Landscape) | Thumbnail promosi dengan daftar fitur utama |
| `Tampilan Asset/03-Screenshot-Analytics-Dashboard.png` | `1440 × 900` | Tampilan Analytics Dashboard Desktop |
| `Tampilan Asset/04-Screenshot-Jurnal-Trading.png` | `1440 × 900` | Tampilan tabel Jurnal Trading Desktop |
| `Tampilan Asset/05-Screenshot-Form-Catat-Trade.png` | `1440 × 900` | Tampilan Form Catat Trade Multi-Aset |
| `Tampilan Asset/06-Screenshot-Mobile-dan-Fitur.png` | `1440 × 900` | Showcase tampilan Mobile, Bottom Nav & Multiplatform |
| `Tampilan Asset/07-Screenshot-SQLite-Backup-PWA.png` | `1440 × 900` | Tampilan modal Database SQLite, Backup & PWA |

---

## Prasyarat Instalasi

- **Node.js `>= 22.5.0`** (disarankan Node.js 22 LTS agar modul bawaan `node:sqlite` langsung aktif tanpa kompilasi native C++)
- **npm** (atau **bun**)
- *(Opsional untuk Mobile)* Android Studio / Xcode untuk Capacitor
- *(Opsional untuk Desktop)* Rust & Cargo untuk Tauri

---

## Panduan Instalasi (How to Install)

### 1. Klon / Masuk ke Folder Project & Pasang Dependensi

```bash
npm install
```

### 2. Konfigurasi Environment (Opsional)

Salin file `.env.example` menjadi `.env.local` jika ingin menyesuaikan nama file database SQLite:

```bash
cp .env.example .env.local
```

Variabel yang tersedia:

```env
SQLITE_DB_PATH="lvara-journal.sqlite"
```

> File database otomatis dibuat di `./data/lvara-journal.sqlite` dan langsung diisi 12 data contoh saat aplikasi pertama kali dijalankan.

### 3. Jalankan Mode Development (Web + SQLite)

```bash
npm run dev
```

Buka browser di **`http://localhost:3000`**.

### 4. Build & Jalankan Mode Production (Web / Server)

```bash
npm run build
npm run start
```

---

## Panduan Database SQLite

- **Lokasi file database**: `./data/lvara-journal.sqlite`
- **Skema SQL**: [`database/schema.sql`](./database/schema.sql)
- **API Endpoints**:
  - `GET /api/trades` — Ambil semua transaksi (mendukung filter `?assetClass=Saham|Crypto|Forex`) + metadata SQLite
  - `POST /api/trades` — Tambah transaksi baru (tervalidasi & terparameterisasi)
  - `PUT /api/trades/:id` — Perbarui transaksi berdasarkan ID
  - `DELETE /api/trades/:id` — Hapus transaksi berdasarkan ID
  - `POST /api/trades/import` — Impor bulk JSON (`mode: "merge" | "replace"`) dalam transaksi SQLite
  - `POST /api/trades/reset` — Reset database ke 12 transaksi contoh
  - `GET /api/database/export` — Unduh file database `.sqlite` siap pakai

Anda dapat membuka file `./data/lvara-journal.sqlite` secara langsung menggunakan **DB Browser for SQLite**, **DBeaver**, atau **SQLite CLI**:

```bash
sqlite3 data/lvara-journal.sqlite "SELECT symbol, asset_class, net_pnl, psychology FROM trades ORDER BY date DESC;"
```

---

## Build Multiplatform (PWA, Mobile Capacitor & Desktop Tauri)

### A. Pasang sebagai PWA
1. Jalankan aplikasi pada HTTPS (atau `localhost`).
2. Di Chrome/Edge/Android: klik tombol **`Install PWA`** di header atau menu Backup.
3. Di iPhone/iPad (Safari): ketuk **Share** → **Add to Home Screen** → **Add**.

### B. Build Statis untuk Capacitor (Android / iOS) & Tauri (Desktop)

Aktifkan static export dengan perintah:

```bash
STATIC_EXPORT=true npm run build
```

> Catatan: Next.js static export (`output: 'export'`) tidak menyertakan server API routes `/app/api/*`. Jika Anda ingin melakukan build statis murni tanpa API server, pindahkan sementara folder `app/api` ke luar `app/` sebelum menjalankan `STATIC_EXPORT=true npm run build` (aplikasi akan otomatis menggunakan penyimpanan offline `localStorage` atau dapat dihubungkan ke plugin SQLite native di Capacitor/Tauri).

#### Integrasi Capacitor (Android / iOS)

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
npx cap init "Lvara,Journal" "com.lvara.journal" --web-dir out
npx cap add android
npx cap add ios
npx cap sync
npx cap open android
```

#### Integrasi Tauri (Desktop Windows / macOS / Linux)

```bash
npm install -D @tauri-apps/cli
npx tauri init
# Pastikan frontendDist diarahkan ke "../out"
npx tauri build
```

---

## Verifikasi Kode & Lint

```bash
npm run lint
npm run build
```
