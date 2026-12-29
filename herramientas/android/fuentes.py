"""Cambia las tipografías de Google por copias locales en la carpeta web dada."""

import pathlib
import re
import sys
import urllib.request

# Con un navegador reciente Google entrega archivos woff2.
NAVEGADOR = "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36"


def bajar(url):
    pedido = urllib.request.Request(url, headers={"User-Agent": NAVEGADOR})
    with urllib.request.urlopen(pedido, timeout=60) as r:
        return r.read()


def main(carpeta):
    web = pathlib.Path(carpeta)
    index = web / "index.html"
    html = index.read_text(encoding="utf-8")
    enlace = re.search(r'<link rel="stylesheet" href="(https://fonts\.googleapis\.com/[^"]+)">', html)
    css = bajar(enlace.group(1)).decode("utf-8")
    (web / "fuentes").mkdir(exist_ok=True)
    for n, url in enumerate(sorted(set(re.findall(r"url\((https://[^)]+)\)", css)))):
        (web / "fuentes" / f"{n}.woff2").write_bytes(bajar(url))
        css = css.replace(url, f"fuentes/{n}.woff2")
    (web / "fuentes.css").write_text(css, encoding="utf-8")
    html = re.sub(r'<link rel="preconnect"[^>]*>\n', "", html)
    html = html.replace(enlace.group(0), '<link rel="stylesheet" href="fuentes.css">')
    index.write_text(html, encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1])
