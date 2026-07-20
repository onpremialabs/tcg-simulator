# Implementation Plan: Motor de habilidades avanzado (parte 1)

**Branch**: `007-motor-habilidades-avanzado` | **Date**: 2026-07-20 | **Spec**: [spec.md](spec.md)

## Summary

Cuatro mecánicas avanzadas del set VK. La **reducción de coste** se modela
como un *descriptor* en la carta (`reduccion_coste`) que `jugador.coste_de`
evalúa contra el estado propio, con piso 0. **Agrupar recurso**, **rebote** y
**robo de control** son efectos nuevos en `habilidades.py`. El extractor de
`vocabulario.py` reconoce las frases y produce el descriptor o el efecto.

## Technical Context

**Language/Version**: Python 3.10+ (núcleo solo stdlib)

**Primary Dependencies**: ninguna nueva (regex stdlib)

**Testing**: unittest headless; tests por mecánica + partidas IA vs IA

**Constraints**: español; habilidades como datos; prohibido `if nombre_carta`

**Scale/Scope**: ~31 cartas tocadas (22 coste + 9 agrupar) + rebote/robo

## Constitution Check

- **III (habilidades como datos)**: PASA — reducción como descriptor de datos;
  agrupar/rebote/robo como fábricas genéricas. Cero `if nombre_carta`.
- **I (motor manda)**: PASA — el coste efectivo lo calcula el núcleo; la GUI
  solo lo muestra.
- **IV/V**: PASA — tests por mecánica; solo stdlib.

## Project Structure

```text
criatures_tcg/
├── cartas.py         # Carta.reduccion_coste (descriptor de datos)
├── jugador.py        # coste_de evalúa la reducción sobre el estado propio
├── habilidades.py    # + agrupa_recurso, rebota_objetivo, roba_control
├── motor.py          # robo mueve el aliado entre líneas (control)
├── vocabulario.py    # extractor: reducción de coste + agrupar/rebote/robo
└── controladores.py  # la IA valora los efectos nuevos

tests/test_habilidades_avanzadas.py   # NUEVO
```

**Structure Decision**: la reducción de coste es un **atributo de datos** de
la carta (no un efecto disparado), porque el coste se paga ANTES de disparar
`al_jugar`. `coste_de(carta)` la evalúa con el estado del jugador. Agrupar/
rebote/robo sí son efectos (disparadores al_entrar/al_jugar), reutilizando la
maquinaria de objetivos.

## Fases del plan

1. **Fase 0 — Descriptor de reducción** (`cartas.py`, `jugador.py`):
   `reduccion_coste` = {"cantidad": n, "criterio": ...}; `coste_de` lo evalúa
   (por raza propia, por aliados, por mano, condicional por raza), piso 0.
   Tests de cálculo.
2. **Fase 1 — Efectos de mesa** (`habilidades.py`, `motor.py`):
   `agrupa_recurso(n)`, `rebota_objetivo()`, `roba_control()`; el robo usa un
   helper del motor para mover el aliado a la Línea de Defensa propia. Tests.
3. **Fase 2 — Extractor** (`vocabulario.py`): patrones para "reduce su coste…"
   (produce el descriptor en el resultado del parseo) y para agrupar/rebote/
   robo (producen habilidades). Integración en `parsear_tolerante` y en
   `coleccion._crear_importada` (aplicar el descriptor a la carta).
4. **Fase 3 — IA** (`controladores.py`): `_habilidad_util` para agrupar
   (requiere Oro Pagado), rebote/robo (requieren objetivo rival); el coste
   efectivo ya hace más jugables las cartas caras.
5. **Fase 4 — Verificación**: medición antes/después (cuántas cartas con
   reducción/efecto), partida IA vs IA que muestre agrupar/rebote/robo, suite
   + graphify.

## Complexity Tracking

Sin violaciones. La reducción como descriptor evita meter lógica de coste en
el extractor o en el motor por nombre; se evalúa en un solo lugar (`coste_de`).
