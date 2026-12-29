#!/bin/sh
# Construye el APK en macOS adaptando lo que construir.sh espera de Debian:
#   - usa el Android SDK de ~/Library/Android/sdk (o $ANDROID_HOME / $ANDROID_SDK_ROOT),
#   - elige unos build-tools que traigan 'aapt' y 'dx' (existen hasta la 30.x),
#   - crea wrappers para 'realpath -m' (el de BSD no lo acepta) y 'dalvik-exchange' (= dx),
#   - apunta SSL_CERT_FILE a certifi para que fuentes.py pueda bajar las tipografías.
# Uso: herramientas/android/construir-mac.sh [salida.apk]   (por defecto: taller-tcg.apk en la raíz)
set -eu
aqui=$(cd "$(dirname "$0")" && pwd)
repo=$(cd "$aqui/../.." && pwd)
salida=${1:-$repo/taller-tcg.apk}
case "$salida" in /*) ;; *) salida="$PWD/$salida" ;; esac

sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}
[ -d "$sdk/build-tools" ] || { echo "No encuentro el Android SDK en $sdk (define ANDROID_HOME)."; exit 1; }

# build-tools con 'aapt' y 'dx' (prueba primero la 30.0.3, luego cualquiera que sirva)
bt=""
for d in 30.0.3 $(ls "$sdk/build-tools"); do
  if [ -x "$sdk/build-tools/$d/aapt" ] && [ -x "$sdk/build-tools/$d/dx" ]; then bt="$sdk/build-tools/$d"; break; fi
done
[ -n "$bt" ] || { echo "Faltan build-tools con 'aapt' y 'dx'. Instala la 30.0.3:"; echo "  \"$sdk/cmdline-tools/latest/bin/sdkmanager\" 'build-tools;30.0.3'"; exit 1; }

# android.jar (prefiere android-34; si no, el primero que haya)
jar=""
for p in android-34 $(ls "$sdk/platforms" 2>/dev/null); do
  if [ -f "$sdk/platforms/$p/android.jar" ]; then jar="$sdk/platforms/$p/android.jar"; break; fi
done
[ -n "$jar" ] || { echo "Falta un platforms/android-*/android.jar. Instala uno:"; echo "  \"$sdk/cmdline-tools/latest/bin/sdkmanager\" 'platforms;android-34'"; exit 1; }

# certifi para la descarga de fuentes (fuentes.py usa el Python de python.org, que no mira el llavero del sistema)
cert=$(python3 -c "import certifi;print(certifi.where())" 2>/dev/null || true)
if [ -z "$cert" ]; then python3 -m pip install --quiet certifi >/dev/null 2>&1 || true; cert=$(python3 -c "import certifi;print(certifi.where())" 2>/dev/null || true); fi

# wrappers temporales
bin=$(mktemp -d)
trap 'rm -rf "$bin"' EXIT
cat > "$bin/realpath" <<'EOF'
#!/bin/sh
[ "$1" = "-m" ] && shift
case "$1" in /*) printf '%s\n' "$1" ;; *) printf '%s\n' "$PWD/$1" ;; esac
EOF
printf '#!/bin/sh\nexec "%s/dx" "$@"\n' "$bt" > "$bin/dalvik-exchange"
chmod +x "$bin/realpath" "$bin/dalvik-exchange"

echo "SDK:         $sdk"
echo "build-tools: $bt"
echo "android.jar: $jar"
echo "certifi:     ${cert:-(no encontrado: fuentes.py podría fallar al bajar las tipografías)}"
echo "salida:      $salida"
echo

export PATH="$bin:$bt:$PATH"
export ANDROID_JAR="$jar"
[ -n "$cert" ] && export SSL_CERT_FILE="$cert"
export LLAVE="${LLAVE:-$HOME/.taller-android.keystore}"
exec sh "$aqui/construir.sh" "$salida"
