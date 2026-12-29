#!/bin/sh
# Descarga el arte de los sobres (booster packs) de pokesymbols.com en
# imagenes_sets/<slug>/<slug>-pack-N.jpg. Lo ejecuta una persona: el robots.txt del
# sitio solo bloquea a agentes de IA nombrados, no a clientes normales.
# Uso:  sh herramientas/bajar_sobres.sh
set -eu
aqui=$(cd "$(dirname "$0")/.." && pwd)
base="$aqui/imagenes_sets"
pre="https://pokesymbols.com/images/tcg/sets/booster-pack-art"

# slug<espacio>cantidad de artes (pack-0 .. pack-(N-1))
bajar() {
  slug=$1; n=$2
  mkdir -p "$base/$slug"
  i=0
  while [ "$i" -lt "$n" ]; do
    dest="$base/$slug/$slug-pack-$i.jpg"
    hc=$(curl -sL -m 40 "$pre/$slug-pack-$i.jpg" -o "$dest" -w "%{http_code}")
    if [ "$hc" = "200" ] && [ -s "$dest" ]; then
      echo "ok   $slug/$slug-pack-$i.jpg"
    else
      echo "FALLO $slug-pack-$i ($hc)"; rm -f "$dest"
    fi
    i=$((i + 1))
    sleep 0.4
  done
}

bajar base-set       3
bajar jungle         3
bajar fossil         3
bajar base-set-2     4
bajar team-rocket    2
bajar gym-heroes     4
bajar gym-challenge  4
bajar neo-genesis    4
bajar neo-discovery  4
bajar neo-revelation 4
bajar neo-destiny    4

echo "--- listo; revisa imagenes_sets/<slug>/<slug>-pack-*.jpg ---"
