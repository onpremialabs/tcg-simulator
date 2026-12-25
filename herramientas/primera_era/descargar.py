"""Descarga el listado y las imágenes de Mitos y Leyendas, de El Reto a Espíritu de Dragón.

Fuente: la API pública que usa el buscador oficial (tor.myl.cl). Textos e
ilustraciones son de Fénix Entertainment: se guardan solo para uso privado.

    python herramientas/primera_era/descargar.py [carpeta]

Deja `<edicion>.json` y `<edicion>/<numero>.webp`. Repetirlo baja solo lo que falta.
"""
import io
import json
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

API = "https://api.myl.cl"
EDICIONES = ["el_reto", "mundo_gotico", "ira_del_nahual", "ragnarok"]
# De estas solo se baja el listado: sus cartas se dibujan en la web o llevan la imagen que ponga cada quien.
SOLO_DATOS = ["cofradia", "espiritu_del_dragon"]
ANCHO, CALIDAD = 350, 72


def pedir(ruta: str) -> bytes:
    for intento in range(4):
        try:
            with urllib.request.urlopen(API + ruta, timeout=40) as r:
                return r.read()
        except OSError:
            if intento == 3:
                raise
            time.sleep(2 ** intento)
    raise RuntimeError(ruta)


def imagen(tarea) -> str:
    edicion, numero, destino = tarea
    if destino.exists():
        return ""
    try:
        img = Image.open(io.BytesIO(pedir(f"/static/cards/{edicion}/{numero}.png"))).convert("RGB")
    except OSError as e:
        return f"{destino.parent.name}/{numero}: {e}"
    img = img.resize((ANCHO, round(img.height * ANCHO / img.width)), Image.LANCZOS)
    img.save(destino, "WEBP", quality=CALIDAD, method=6)
    return ""


def main() -> None:
    base = Path(sys.argv[1] if len(sys.argv) > 1 else "cartas_primera_era")
    tareas = []
    for slug in EDICIONES + SOLO_DATOS:
        datos = json.loads(pedir(f"/cards/edition/{slug}"))
        (base / slug).mkdir(parents=True, exist_ok=True)
        (base / f"{slug}.json").write_text(json.dumps(datos, ensure_ascii=False, indent=1), encoding="utf-8")
        if slug in EDICIONES:
            tareas += [(datos["edition"]["id"], c["edid"], base / slug / f"{c['edid']}.webp") for c in datos["cards"]]
    with ThreadPoolExecutor(4) as grupo:
        fallos = [f for f in grupo.map(imagen, tareas) if f]
    print(f"{len(tareas) - len(fallos)} de {len(tareas)} imágenes")
    print("\n".join(fallos))


if __name__ == "__main__":
    main()
