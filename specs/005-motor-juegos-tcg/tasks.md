# Tasks: Motor de creación de juegos TCG

**Input**: Design documents from `/specs/005-motor-juegos-tcg/`
**Prerequisites**: plan.md, spec.md

## Phase 0 — Contrato de definición de juego

- [ ] T001 Crear `criatures_tcg/definicion_juego.py` con `DefinicionJuego`
      (dataclass: id, nombre, descripcion, tamano_mazo, copias_maximas,
      mano_inicial, limite_mano, mulligans_maximos, limite_turnos, recurso
      {nombre, en_reserva_inicial}, palabras_clave habilitadas, efectos
      habilitados, arbol {ramas → nodos}, carpeta_cartas) y
      `MITOS_DEL_SUR` como definición por defecto con los valores actuales.
- [ ] T002 `validar_manifiesto(datos, origen)` con errores accionables
      (juego, campo, motivo, opciones válidas) para: límites incoherentes,
      palabras clave/efectos inexistentes, tipos incorrectos.
- [ ] T003 `RegistroJuegos`: descubre `juegos/*/juego.json`, carga válidos,
      acumula errores de los inválidos sin tumbar el registro; ids duplicados
      son error.
- [ ] T004 Manifiesto `juegos/mitos_del_sur/juego.json` con los valores
      actuales del juego (50/3/8/8/7/200, Oro, palabras clave y efectos
      completos, árbol Guerrero/Machi/Mercader, carpeta `cartas/`).
- [ ] T005 Tests `tests/test_definicion_juego.py`: manifiestos rotos (campo a
      campo), registro con inválidos mezclados, ids duplicados, paridad de la
      definición Mitos del Sur con las constantes históricas.

## Phase 1 — Núcleo parametrizado (US1, paridad)

- [ ] T006 `jugador.py`: `Jugador` recibe la definición (mano inicial,
      límite de mano, recurso inicial); las constantes de módulo delegan en
      `MITOS_DEL_SUR` para compatibilidad.
- [ ] T007 `motor.py`: mulligans máximos y límite de turnos desde la
      definición del juego de la partida.
- [ ] T008 `mazos.py`: tamaño y copias desde la definición; `GestorMazos`
      con ruta por juego (`datos_juego/<id>/mazos.json`) y migración del
      `mazos.json` legado al juego por defecto.
- [ ] T009 `coleccion.py`: carpeta de cartas y colección importada según la
      definición.
- [ ] T010 `arbol_habilidades.py`: ramas/nodos desde la definición; perfil
      por juego (`datos_juego/<id>/perfil.json`) con migración del legado.
- [ ] T011 Paridad: suite completa en verde sin cambiar expectativas de
      reglas.

## Phase 2 — Segundo juego solo con datos (US2)

- [ ] T012 `juegos/duelo_rapido/juego.json` (mazo 30, mano 5, sin mulligan,
      recurso Chispa, árbol propio de 2 ramas) + planilla de cartas propia
      reutilizando el vocabulario existente.
- [ ] T013 Tests: registro detecta ambos juegos; límites propios del segundo
      juego aplican en mazos y partida; 20 partidas IA vs IA con ganador.

## Phase 3 — Selección y persistencia por juego (US3)

- [ ] T014 Consola (`main.py`): selector de juego al iniciar (si hay más de
      uno); el menú refleja el juego activo.
- [ ] T015 GUI (`app.py`/`escenas.py`): pantalla de selección de juego al
      iniciar; título y menú con el nombre del juego activo.
- [ ] T016 Tests de humo GUI headless con dos juegos registrados.

## Phase 4 — Gobernanza (US4)

- [ ] T017 `docs/crear_un_juego.md`: guía paso a paso + referencia de cada
      campo del manifiesto + errores comunes.
- [ ] T018 Constitución v2.0.0: principio "el núcleo no conoce ningún juego
      concreto; los juegos son datos"; generalizar Restricciones adicionales.
- [ ] T019 README: sección "Motor de creación de juegos" con el registro de
      juegos incluidos.
- [ ] T020 `graphify update .` + demo si cambió la GUI.
