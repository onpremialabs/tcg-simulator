# Quickstart — Validar el motor de habilidades MyL

Guía para comprobar, extremo a extremo, que la funcionalidad hace lo que la spec
promete. No incluye implementación; son escenarios ejecutables de validación.

## Prerrequisitos

- Python 3.10+.
- Repo en la rama `feature/motor-habilidades-myl`.
- `cartas/plantilla_cartas.xlsx` presente (223 cartas VK ya transcritas).
- `openpyxl` instalado (solo para el importador).

## Validación P1 — El modelo acepta las cartas VK (SC-001)

```bash
# En Windows, forzar UTF-8 para el resumen:
PYTHONUTF8=1 python -m criatures_tcg.importador
```

**Esperado**:
- `rechazadas` = 0 por forma del modelo (ni Armas sin fuerza ni Fenris con
  fuerza 0 se rechazan).
- El resumen imprime la cobertura: `jugables + parciales + pendientes = 223`.
- El resumen se imprime sin `UnicodeEncodeError` (CA-4).

Comprobación por prueba:

```bash
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy \
  python -m unittest tests.test_modelo_carta_myl tests.test_importacion_vk
```

## Validación P2 — Palabras clave con efecto observable (SC-002)

```bash
python -m unittest tests.test_palabras_clave_estado
```

**Esperado**: cada palabra clave del alcance cambia el resultado en un escenario
mínimo. Ejemplos que deben pasar:
- `guardian`: un Aliado guardián no aparece entre los atacantes elegibles.
- `indestructible`: un efecto `destruir_debil` no lo envía al Cementerio.
- `indesterrable`: un efecto de destierro lo deja en juego.
- `furia`: puede atacar el turno que entra.
- `inmunidad`: no es seleccionable como objetivo rival.

## Validación P3 — Habilidades disparadas, activadas y costes (SC-003)

```bash
python -m unittest tests.test_habilidades_disparadas tests.test_efectos_familias
```

**Esperado**:
- `al_entrar:robar(2)` roba exactamente 2 al entrar la carta.
- Una activada `pagar_oro(1):anular(0)` mueve 1 Oro a Oro Pagado y anula el
  objetivo legal; si no hay Oro, no se activa.
- Un coste `destruir_propio` sin Aliado propio impide activar la habilidad.
- Cada familia de efecto (robar, botar, descartar, anular, cancelar habilidad,
  buscar en Castillo, jugar sin pagar coste, mover entre zonas, modificar fuerza,
  ganar control, agrupar Oro) tiene una prueba que verifica el cambio de estado.

## Validación P4 — Importación jugable con degradación (SC-004)

```bash
PYTHONUTF8=1 python -m criatures_tcg.importador
```

**Esperado**:
- Reporte de cobertura con detalle por carta.
- Toda carta `pendiente` conserva su `texto_reglas` y tiene `habilidades` vacía
  (ningún comportamiento fabricado).
- Reimportar no duplica cartas (CA-5).

## Validación integral — Partida y suite completa (SC-005, SC-006)

```bash
# Suite completa headless (incluye humo de la GUI)
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy python -m unittest discover -s tests

# Partida IA vs IA con cartas VK jugables (humo de comportamiento)
python -m criatures_tcg   # modo consola / IA según controladores

# Regla de arquitectura: sin ramas por nombre de carta en el motor
grep -RnE "if .*nombre.*==" criatures_tcg/motor.py && echo "VIOLACION" || echo "OK: sin if por nombre"
```

**Esperado**: la suite completa pasa; la partida IA vs IA se resuelve sin
errores; no hay `if nombre_carta ==` en el motor (SC-006).

## Tras validar

```bash
graphify update .                 # regenerar el grafo de conocimiento
# si cambió la interfaz: python herramientas/generar_demo.py
```
