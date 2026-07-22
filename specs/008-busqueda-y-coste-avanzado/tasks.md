# Tasks: Búsqueda en el Castillo y reducción de coste avanzada

**Input**: Design documents from `/specs/008-busqueda-y-coste-avanzado/`

## Phase 0 — Registro del turno + referencia al motor

- [ ] T001 `motor.py`: cada Jugador recibe `_motor` (referencia a la partida).
- [ ] T002 `motor.py`: `razas_jugadas_turno` (set) se reinicia en `turno()` y
      se llena con la raza de cada Aliado que entra en `jugar_carta`.

## Phase 1 — Reducción de coste avanzada

- [ ] T003 `jugador.py`: `_reduccion_de` soporta `por_cementerio_rival`,
      `si_jugaste_raza`, `si_mano_max` (usa `_motor` para rival/turno), piso 0.
- [ ] T004 `vocabulario.py`: patrones "por cada carta en el Cementerio del
      jugador objetivo", "si jugaste <raza> este turno", "si tienes N o menos
      cartas en tu Mano, reduce su coste en N".
- [ ] T005 Tests del cálculo avanzado (rival, turno, umbral, piso 0).

## Phase 2 — Búsqueda/tutor

- [ ] T006 `habilidades.py`: `busca_en_castillo(filtro)` (reúne candidatos,
      pide elección al controlador, sube a la Mano, baraja), etiqueta "buscar".
- [ ] T007 `controladores.py`: `elegir_del_castillo` en IA (heurística: la más
      valiosa) y humano (consola); fallback por defecto (mejor candidato).
- [ ] T008 `vocabulario.py`: patrón "busca [un Aliado|un Tótem|un Oro|una
      carta] en tu Castillo y ponl{a,o} en tu Mano" → filtro.
- [ ] T009 Tests del efecto (por tipo, sin coincidencias, barajado) y extractor.

## Phase 3 — IA + verificación

- [ ] T010 `controladores.py`: `_habilidad_util` para búsqueda (Castillo con
      carta que cumple el filtro).
- [ ] T011 Medición antes/después (cartas con búsqueda / reducción avanzada).
- [ ] T012 Partida IA vs IA con el set VK: el registro muestra búsquedas; 20
      partidas con ganador sin cuelgues.
- [ ] T013 Suite completa en verde + `graphify update .`.
