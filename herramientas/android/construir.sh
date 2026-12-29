#!/bin/sh
# Construye el APK del creador web para usarlo sin internet.
# Necesita (Ubuntu/Debian): aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 y un JDK.
# Uso: herramientas/android/construir.sh salida.apk
# La firma se guarda en $LLAVE (por defecto ~/.taller-android.keystore). Para actualizar la
# app sin borrar los mazos hay que firmar siempre con la misma llave; no se sube al repositorio.
set -eu
aqui=$(cd "$(dirname "$0")" && pwd)
salida=$(realpath -m "$1")
jar=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
llave=${LLAVE:-$HOME/.taller-android.keystore}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# Con Node instalado, recoge los cambios de los CSV de cartas propias.
if command -v node >/dev/null; then node "$aqui/../propias.js"; fi
mkdir -p "$tmp/assets/web" "$tmp/clases"
(cd "$aqui/../../web/creador" && tar -c --exclude=./tests --exclude=./README.md .) | tar -x -C "$tmp/assets/web"
python3 "$aqui/fuentes.py" "$tmp/assets/web"

javac --release 8 -classpath "$jar" -d "$tmp/clases" "$aqui/src/cl/taller/tcg/Principal.java"
dalvik-exchange --dex --min-sdk-version=24 --output="$tmp/classes.dex" "$tmp/clases"
version=$(($(date +%s) / 60))
aapt package -f -M "$aqui/AndroidManifest.xml" -S "$aqui/res" -A "$tmp/assets" -I "$jar" \
  --version-code "$version" --version-name "1.$version" -F "$tmp/base.apk"
(cd "$tmp" && aapt add base.apk classes.dex >/dev/null)
zipalign -f 4 "$tmp/base.apk" "$tmp/alineado.apk"
[ -f "$llave" ] || keytool -genkeypair -keystore "$llave" -storepass android -keypass android \
  -alias taller -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Taller TCG"
apksigner sign --ks "$llave" --ks-pass pass:android --out "$salida" "$tmp/alineado.apk"
apksigner verify "$salida"
rm -f "$salida.idsig"
echo "APK: $salida"
