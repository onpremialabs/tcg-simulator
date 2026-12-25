"""Descarga el listado y las imágenes de Pokémon TCG, de Base Set a Neo Destiny.

Fuente: el repositorio abierto PokemonTCG/pokemon-tcg-data y su servidor de
imágenes. Nombres, textos e ilustraciones son de The Pokémon Company, Nintendo,
Creatures y GAME FREAK: se guardan solo para uso privado.

    python herramientas/pokemon/descargar.py [carpeta]

Deja `<expansion>.json`, `<expansion>/<numero>.webp` y los mazos temáticos en
`mazos/<expansion>.json`. Repetirlo baja solo lo que falta.
"""
import io
import json
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

DATOS = "https://raw.githubusercontent.com/PokemonTCG/pokemon-tcg-data/master/cards/en/"
MAZOS = DATOS.replace("/cards/", "/decks/")
EXPANSIONES = ["base1", "base2", "base3", "base4", "base5", "gym1", "gym2", "neo1", "neo2", "neo3", "neo4"]
# De las promos solo se baja el listado: sus imágenes van a mano en `basep/<numero>.webp`.
SOLO_LISTADO = ["basep"]
ANCHO, CALIDAD = 330, 70


def peticion(url: str) -> urllib.request.Request:
    return urllib.request.Request(url, headers={"User-Agent": "descarga-cartas/1.0"})


def pedir(url: str) -> bytes:
    for intento in range(4):
        try:
            with urllib.request.urlopen(peticion(url), timeout=40) as r:
                return r.read()
        except OSError as e:
            if intento == 3 or getattr(e, "code", 0) in (403, 404):
                raise
            time.sleep(2 ** intento)
    raise RuntimeError(url)


def imagen(tarea) -> str:
    url, destino = tarea
    if destino.exists():
        return ""
    try:
        img = Image.open(io.BytesIO(pedir(url))).convert("RGB")
    except OSError as e:
        return f"{destino.parent.name}/{destino.stem}: {e}"
    img = img.resize((ANCHO, round(img.height * ANCHO / img.width)), Image.LANCZOS)
    img.save(destino, "WEBP", quality=CALIDAD, method=6)
    return ""


def main() -> None:
    base = Path(sys.argv[1] if len(sys.argv) > 1 else "cartas_pokemon")
    tareas = []
    (base / "mazos").mkdir(parents=True, exist_ok=True)
    for exp in EXPANSIONES:
        cartas = json.loads(pedir(f"{DATOS}{exp}.json"))
        (base / exp).mkdir(parents=True, exist_ok=True)
        (base / f"{exp}.json").write_text(json.dumps(cartas, ensure_ascii=False, indent=1), encoding="utf-8")
        tareas += [(c["images"]["large"], base / exp / f"{c['number']}.webp") for c in cartas]
        try:
            (base / "mazos" / f"{exp}.json").write_bytes(pedir(f"{MAZOS}{exp}.json"))
        except OSError as e:
            if getattr(e, "code", 0) != 404:  # algunas expansiones no tienen mazos en la fuente
                raise
        print(exp, len(cartas))
    for exp in SOLO_LISTADO:
        (base / exp).mkdir(parents=True, exist_ok=True)
        (base / f"{exp}.json").write_bytes(pedir(f"{DATOS}{exp}.json"))
    with ThreadPoolExecutor(6) as grupo:
        fallos = [f for f in grupo.map(imagen, tareas) if f]
    print(f"{len(tareas) - len(fallos)} de {len(tareas)} imágenes")
    print("\n".join(fallos))


if __name__ == "__main__":
    main()
