# NadaFrame

Studio web & Android ringan untuk menambahkan musik ke foto dan video lengkap dengan pemotongan audio waveform, equalizer & kecepatan putar, filter visual sinematik, **300 visualizer modern**, mode terang/gelap, dialog konfirmasi keluar (tombol kembali), penyimpanan file langsung di perangkat (`Dokumen/NadaFrame/`), serta **ikon & splash screen senada**.

Dibuat oleh **Aed Studio Creative**.

## Deploy ke GitHub Pages

1. Unggah proyek ini ke repository GitHub Anda (branch `main` atau `master`).
2. Buka **Settings → Pages → Build and deployment**.
3. Pada **Source**, pilih **GitHub Actions**.
4. Setiap `push` ke branch `main`/`master` otomatis memublikasikan aplikasi ke:
   `https://<username>.github.io/<nama-repo>/`

## Setup Tanda Tangan Permanen AED (`META-INF/AED.SF` & `META-INF/AED.RSA`)

Agar setiap versi baru APK bisa **auto-update** langsung di atas versi lama tanpa hapus aplikasi, Anda wajib membuat **satu keystore permanen** sekali saja dengan sertifikat:
`CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID`

1. Jalankan script di komputer/Termux (butuh `keytool` dari Java JDK):
   ```bash
   chmod +x scripts/generate-aed-keystore.sh
   ./scripts/generate-aed-keystore.sh
   ```
   Simpan file `aed-studio-release.jks` dan password-nya di tempat aman (jangan di-commit ke git).
2. Di GitHub repository Anda, buka **Settings → Secrets and variables → Actions → New repository secret**, lalu tambahkan:
   - `AED_KEYSTORE_BASE64` → teks Base64 hasil output script di atas
   - `AED_KEYSTORE_PASSWORD` → password keystore Anda
   - `AED_KEY_PASSWORD` → password keystore Anda (sama)

## Build Signed APK & Auto-Update

1. Buka tab **Actions** di repository GitHub Anda.
2. Pilih workflow **Build APK Android (NadaFrame)** lalu klik **Run workflow** (atau buat tag rilis seperti `v1.0.1`).
3. Workflow otomatis akan:
   - Menaikkan `versionCode` & `versionName` secara otomatis.
   - Memasang ikon & splash screen NadaFrame di semua resolusi Android.
   - Mengaktifkan izin penyimpanan & plugin native (`App`, `Filesystem`, `Share`, `SplashScreen`).
   - Menandatangani APK Release (v1 + v2) dengan alias **`aed`** sehingga menghasilkan **`META-INF/AED.SF`** dan **`META-INF/AED.RSA`**.
   - Memverifikasi tanda tangan dan sertifikat dengan `unzip`, `keytool`, dan `apksigner`.
   - Mengunggah `NadaFrame-v<versi>.apk` ke **Artifacts** dan **GitHub Releases** agar aplikasi APK yang sudah terpasang otomatis mendeteksi pembaruan terbaru.
