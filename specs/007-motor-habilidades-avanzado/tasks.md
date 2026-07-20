# Tasks: Motor de habilidades avanzado (parte 1)

**Input**: Design documents from `/specs/007-motor-habilidades-avanzado/`

## Phase 0 — Descriptor de reducción de coste

- [ ] T001 `cartas.py`: campo `reduccion_coste: dict | None` en `Carta`.
- [ ] T002 `jugador.py`: `coste_de` evalúa la reducción contra el estado
      propio (por raza, por aliados, por cartas en mano, condicional por
      raza), con piso 0.
- [ ] T003 Tests del cálculo de coste efectivo (por cada raza, condicional,
      piso 0, sin criterio).

## Phase 1 — Efectos de mesa

- [ ] T004 `habilidades.py`: `agrupa_recurso(n)` (Oro Pagado → Reserva, hasta
      N), etiqueta "agrupar".
- [ ] T005 `habilidades.py`: `rebota_objetivo()` (aliado objetivo → mano de su
      dueño, sin al_morir; armas al Cementerio), etiqueta "rebote".
- [ ] T006 `motor.py` + `habilidades.py`: `roba_control()` mueve el aliado
      objetivo rival a la Línea de Defensa propia, etiqueta "robar_control".
- [ ] T007 Tests de los tres efectos.

## Phase 2 — Extractor

- [ ] T008 `vocabulario.py`: patrón "reduce su coste en N por cada <raza> que
      controles / por cada Aliado / por cada carta en tu Mano / por cada
      Aliado en juego / si controlas <raza>" → descriptor `reduccion_coste`.
- [ ] T009 `vocabulario.py`: patrones "agrupa … Oro(s)" → agrupar; "sube a la
      Mano … Aliado objetivo" → rebote; "ganas el control … Aliado objetivo"
      → robo (con objetivo rival).
- [ ] T010 `parsear_tolerante` expone `reduccion_coste`; `coleccion.
      _crear_importada` lo aplica a la carta creada.
- [ ] T011 Tests del extractor frase a frase (reducción y efectos).

## Phase 3 — IA

- [ ] T012 `controladores.py`: `_habilidad_util` para agrupar (requiere Oro
      Pagado), rebote/robo (requieren aliado rival).
- [ ] T013 Tests del juicio de la IA.

## Phase 4 — Verificación

- [ ] T014 Reporte del importador: cuántas cartas con reducción de coste y con
      cada efecto nuevo (medición antes/después).
- [ ] T015 Partida IA vs IA con el set VK: el registro muestra agrupar/rebote/
      robo; 20 partidas con ganador sin cuelgues.
- [ ] T016 Suite completa en verde + `graphify update .`.
