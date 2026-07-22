# Implementation Plan: Búsqueda en el Castillo y reducción de coste avanzada

**Branch**: `008-busqueda-y-coste-avanzado` | **Date**: 2026-07-20 | **Spec**: [spec.md](spec.md)

## Summary

Dos mecánicas que cierran hilos abiertos: **búsqueda/tutor** (efecto que deja
al controlador elegir una carta del Castillo propio, la sube a la Mano y
baraja) y **reducción de coste avanzada** (amplía el descriptor de la 007 con
Cementerio rival, historial de razas del turno y umbral de mano). El motor da
al jugador una referencia a la partida para evaluar el coste con estado del
rival/turno; registra las razas de Aliado que entran cada turno.

## Technical Context

**Language/Version**: Python 3.10+ (núcleo solo stdlib)
**Testing**: unittest headless; tests por mecánica + partidas IA vs IA
**Constraints**: español; habilidades como datos; información oculta (barajar)
**Scale/Scope**: ~4 cartas tutor + ~5 cartas reducción avanzada

## Constitution Check

- **III (habilidades como datos)**: PASA — tutor como fábrica genérica con
  filtro; reducción como descriptor. Cero `if nombre_carta`.
- **Información oculta**: PASA — el Castillo se baraja tras cada búsqueda.
- **I/IV/V**: PASA — el cálculo de coste sigue en `coste_de`; tests; stdlib.

## Project Structure

```text
criatures_tcg/
├── habilidades.py    # + busca_en_castillo(filtro)
├── jugador.py        # coste_de evalúa reducciones dependientes del rival/turno
├── motor.py          # jugador._motor; razas_jugadas_turno (registro por turno)
├── vocabulario.py    # extractor: búsqueda + reducciones avanzadas
└── controladores.py  # elegir_del_castillo (IA + humano); IA valora la búsqueda

tests/test_busqueda_y_coste.py   # NUEVO
```

**Structure Decision**: la búsqueda usa un método de controlador
`elegir_del_castillo` (patrón "elige de zona oculta"), con fallback por
defecto para controladores que no lo implementen (GUI: auto-elige la mejor;
un selector visual queda para una iteración posterior). La reducción avanzada
extiende el descriptor y `coste_de` usando `jugador._motor` para el rival y el
registro de razas del turno.

## Fases del plan

1. **Fase 0 — Registro del turno + referencia al motor** (`motor.py`): cada
   Jugador guarda `_motor`; `razas_jugadas_turno` se reinicia en `turno()` y
   se actualiza al entrar un Aliado en `jugar_carta`.
2. **Fase 1 — Reducción avanzada** (`jugador.py`, `vocabulario.py`):
   descriptor con `por_cementerio_rival`, `si_jugaste_raza`, `si_mano_max`;
   `coste_de` los evalúa (piso 0). Extractor de las frases. Tests.
3. **Fase 2 — Búsqueda/tutor** (`habilidades.py`, `controladores.py`,
   `vocabulario.py`): `busca_en_castillo(filtro)`; `elegir_del_castillo` en IA
   (heurística) y humano (consola); extractor "busca … en tu Castillo y ponl…
   en tu Mano". Baraja tras subir. Tests.
3. **Fase 3 — IA + verificación**: `_habilidad_util` para búsqueda; partida IA
   vs IA que muestre búsquedas; suite + graphify + medición.

## Complexity Tracking

Sin violaciones. La referencia `_motor` evita duplicar el cálculo de coste; el
barajado tras buscar respeta la información oculta.
