# Tasks: Textos de cartas VK ejecutables

**Input**: Design documents from `/specs/006-textos-vk-ejecutables/`
**Prerequisites**: plan.md, spec.md

## Phase 0 — Efectos que faltan

- [ ] T001 `habilidades.py`: `destruye_objetivo()` (destruye el Aliado
      objetivo sin tope de fuerza), etiqueta "destruir_objetivo".
- [ ] T002 `habilidades.py`: `destierra_objetivo()`, etiqueta
      "desterrar_objetivo".
- [ ] T003 `habilidades.py`: `remueve_castillo_rival(n)` (remueve las N
      primeras cartas del Castillo rival a su Remoción), etiqueta
      "remover_castillo".
- [ ] T004 Tests unitarios de los tres efectos nuevos.

## Phase 1 — Extractor de patrones

- [ ] T005 `vocabulario.py`: tabla de patrones (regex → disparador, efecto,
      bando, número) para al_entrar/al_jugar + robar/botar_rival/
      destruye_objetivo/destierra_objetivo/ganar_fuerza/descartar_rival/
      remueve_castillo_rival.
- [ ] T006 `extraer_de_texto(texto)`: aplica los patrones sobre el texto,
      distingue bando por redacción ("el jugador objetivo" = rival; "robas"/
      "gana" = propio), devuelve habilidades + el texto no cubierto.
- [ ] T007 Tolerancia: frases no reconocidas se ignoran sin error; no se
      duplica un efecto ya dado por palabra clave.
- [ ] T008 Tests del extractor frase a frase (positivos y de degradación).

## Phase 2 — Integración de estado

- [ ] T009 `parsear_tolerante` combina palabras clave + extractor; fija
      JUGABLE (todo cubierto) / PARCIAL (queda cola) / PENDIENTE (nada).
- [ ] T010 Importador: reporte con conteo JUGABLE/PARCIAL/PENDIENTE.
- [ ] T011 Test de subida de estado sobre cartas reales del set (≥40 con
      efecto extraído; conteo cambia respecto de la base).

## Phase 3 — IA

- [ ] T012 `controladores.py`: `_habilidad_util` cubre destruir/desterrar
      objetivo (requieren aliado rival) y remover castillo (siempre útil).
- [ ] T013 Tests de juicio de la IA para los efectos nuevos.

## Phase 4 — Verificación

- [ ] T014 Partida IA vs IA con el set VK: el registro muestra efectos
      extraídos (robo/boteo/destrucción al entrar/al jugar).
- [ ] T015 Suite completa en verde + 20 partidas IA vs IA sin cuelgues.
- [ ] T016 `graphify update .`; medición antes/después en el commit.
