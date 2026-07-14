"""Punto de entrada: `python -m criatures_tcg` (consola) o con `--gui` (pygame)."""

import sys

if "--gui" in sys.argv:
    from .interfaz_grafica.app import main
else:
    from .main import main

main()
