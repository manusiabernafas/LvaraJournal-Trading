# Lvara,Journal — Multiplatform Trading Journal (Web, Mobile, Desktop)

Aplikasi pencatatan trading **Saham, Crypto, dan Forex** dengan **Analytics Dashboard** dan **Export Excel (`.xlsx`)** yang dapat dijalankan di **Web/PWA**, **Android & iOS (Capacitor)**, serta **Windows, macOS, & Linux (Tauri)** dari satu codebase Next.js (TypeScript).

## 1. Setup Proyek Dasar (Web & PWA)

### Buat Proyek Next.js
```bash
npx create-next-app@latest lvara-journal --typescript --tailwind --eslint --app --src-dir
cd lvara-journal
npm install lucide-react xlsx
