# Implementation Plan: Textos de cartas VK ejecutables

**Branch**: `006-textos-vk-ejecutables` | **Date**: 2026-07-20 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/006-textos-vk-ejecutables/spec.md`

## Summary

Un **extractor de patrones** lee el texto oficial de cada carta VK y mapea las
frases de plantilla de alta frecuencia a efectos ejecutables del motor
(`al_entrar`/`al_jugar` + robar/botar/destruir/desterrar/ganar fuerza/
descartar/remover). Vive junto al vocabulario existente y es tolerante: lo no
reconocido deja la carta parcial, como hoy. Se añaden a `habilidades.py` solo
los efectos que falten (destruir/desterrar objetivo sin tope, remover N del
Castillo rival), como fábricas genéricas y etiquetadas para la IA.

## Technical Context

**Language/Version**: Python 3.10+ (núcleo solo stdlib)

**Primary Dependencies**: ninguna nueva (regex de la stdlib)

**Storage**: sin cambios (colección importada por juego)

**Testing**: unittest headless; tests del extractor + partidas IA vs IA

**Project Type**: núcleo de biblioteca + datos

**Constraints**: español; habilidades como datos; prohibido `if nombre_carta`

**Scale/Scope**: 223 cartas VK; objetivo ≥40 ejecutando efecto extraído

## Constitution Check

- **0 (los juegos son datos)**: PASA — el extractor es data-driven; no toca
  la independencia del núcleo respecto del juego.
- **III (habilidades como datos)**: PASA y es el corazón — cada patrón se
  resuelve a una fábrica genérica; cero `if nombre_carta`.
- **IV (probado)**: PASA — tests del extractor frase a frase + partidas.
- **V (núcleo liviano)**: PASA — solo `re` de la stdlib.

## Project Structure

```text
criatures_tcg/
├── vocabulario.py        # + extractor de frases de plantilla (parseo NL tolerante)
├── habilidades.py        # + destruye_objetivo, destierra_objetivo, remueve_castillo_rival
├── importador.py         # el reporte ya cuenta por estado; se expone JUGABLE/PARCIAL/PENDIENTE
└── controladores.py      # la IA valora los efectos nuevos (etiqueta/magnitud)

specs/006-textos-vk-ejecutables/
├── spec.md · plan.md · tasks.md · checklists/requirements.md

tests/test_textos_vk.py   # NUEVO: extractor por patrón + subida de estado + efecto en partida
```

**Structure Decision**: el extractor se suma a `vocabulario.py` como una capa
que corre DESPUÉS de `parsear_tolerante` (palabras clave iniciales) sobre el
texto restante. Reutiliza `DISPARADORES` y `EFECTOS`; añade patrones de
lenguaje natural (regex) que producen `Habilidad(...)` con las fábricas.

## Fases del plan

1. **Fase 0 — Efectos que faltan** (`habilidades.py`): `destruye_objetivo()`
   (destruye el aliado objetivo, sin tope de fuerza), `destierra_objetivo()`,
   `remueve_castillo_rival(n)`; todos etiquetados. Tests unitarios.
2. **Fase 1 — Extractor de patrones** (`vocabulario.py`): función que, dado el
   texto restante tras las palabras clave, reconoce por regex las frases
   "Cuando entra en juego, …" / "Cuando juegues esta carta, …" + los efectos
   de FR-002, distinguiendo bando (propio/rival), y produce habilidades.
   Tolerante: lo no reconocido no rompe nada.
3. **Fase 2 — Integración de estado**: `parsear_tolerante` incorpora lo
   extraído; el estado sube a JUGABLE si todo el texto quedó cubierto, PARCIAL
   si queda cola, PENDIENTE si nada. Reporte del importador por estado.
4. **Fase 3 — IA**: `_habilidad_util` cubre los efectos nuevos (destruir/
   desterrar objetivo requieren aliado rival; remover castillo siempre útil).
5. **Fase 4 — Verificación**: medir antes/después (conteo por estado),
   partida IA vs IA con el set VK que muestre los efectos, suite + graphify.

## Complexity Tracking

Sin violaciones. El extractor añade una capa de parseo, no casos especiales;
la cobertura parcial es deliberada y está acotada en la spec (FR-009).
