#!/usr/bin/env bash
set -euo pipefail

# Generate ONE permanent RSA keystore for NadaFrame signed release APKs.
# Alias "aed" + v1 signing produces META-INF/AED.SF and META-INF/AED.RSA
# with certificate: CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID

KEYSTORE_FILE="${1:-aed-studio-release.jks}"
KEY_ALIAS="aed"
DNAME="CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID"

if [ -f "$KEYSTORE_FILE" ]; then
  echo "File '$KEYSTORE_FILE' sudah ada! Jangan timpa agar tanda tangan APK tetap permanen."
  exit 1
fi

read -rsp "Masukkan password keystore (min 6 karakter): " STORE_PASS
echo
read -rsp "Konfirmasi password keystore: " STORE_PASS_2
echo
if [ "$STORE_PASS" != "$STORE_PASS_2" ] || [ "${#STORE_PASS}" -lt 6 ]; then
  echo "Password tidak cocok atau terlalu pendek (minimal 6 karakter)."
  exit 1
fi

keytool -genkeypair -v \
  -keystore "$KEYSTORE_FILE" \
  -alias "$KEY_ALIAS" \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -storetype JKS \
  -storepass "$STORE_PASS" \
  -keypass "$STORE_PASS" \
  -dname "$DNAME"

echo ""
echo "=== BERHASIL DIBUAT: $KEYSTORE_FILE ==="
echo "SIMPAN file ini & password-nya dengan aman (jangan unggah file .jks ke repository publik)."
echo ""
echo "Tambahkan 3 Secrets berikut di GitHub -> Settings -> Secrets and variables -> Actions:"
echo "  1. AED_KEYSTORE_BASE64   : (salin teks base64 di bawah ini)"
echo "  2. AED_KEYSTORE_PASSWORD : password keystore Anda"
echo "  3. AED_KEY_PASSWORD      : password keystore Anda (sama)"
echo ""
if base64 -w 0 "$KEYSTORE_FILE" >/dev/null 2>&1; then
  base64 -w 0 "$KEYSTORE_FILE"
else
  base64 "$KEYSTORE_FILE" | tr -d '\n'
fi
echo ""
