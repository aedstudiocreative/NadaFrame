# NadaFrame

Studio web ringan untuk menambahkan musik ke foto dan video lengkap dengan pemotongan audio waveform, equalizer & kecepatan putar, filter visual sinematik, **300 visualizer modern**, dan mode terang/gelap.

Dibuat oleh **Aed Studio Creative**.

## Deploy ke GitHub Pages

1. Unggah proyek ini ke repository GitHub Anda (branch `main` atau `master`).
2. Buka **Settings → Pages → Build and deployment**.
3. Pada **Source**, pilih **GitHub Actions**.
4. Setiap `push` ke branch `main`/`master` akan otomatis menjalankan workflow **Deploy NadaFrame ke GitHub Pages** (`.github/workflows/deploy-gh-pages.yml`) dan memublikasikan aplikasi ke:
   `https://<username>.github.io/<nama-repo>/`

Aplikasi sudah dilengkapi **PWA manifest**, **Service Worker offline**, dan **ikon 192px/512px/maskable**, sehingga bisa langsung dipasang ke layar utama HP.

## Build APK Android

### Opsi 1: Otomatis lewat GitHub Actions (tanpa Android Studio)
1. Buka tab **Actions** di repository GitHub Anda.
2. Pilih workflow **Build APK Android (NadaFrame)**.
3. Klik **Run workflow** (atau buat tag rilis seperti `v1.0.0`).
4. Setelah selesai, unduh file **`NadaFrame-debug-apk`** (`app-debug.apk`) dari bagian **Artifacts**.

### Opsi 2: Build lokal dengan Capacitor
```bash
npm install --legacy-peer-deps
npm install --save-dev @capacitor/core @capacitor/cli @capacitor/android
npm run build:gh-pages
npm run cap:add:android
npm run cap:sync
npm run cap:build:apk
```
Hasil APK akan tersedia di `android/app/build/outputs/apk/debug/app-debug.apk`.

### Opsi 3: PWABuilder (dari link GitHub Pages)
Setelah GitHub Pages aktif, tempelkan URL GitHub Pages Anda ke **pwabuilder.com** untuk menghasilkan paket APK / AAB Android secara instan.
