# Tasks: Motor de ejecución de habilidades MyL

**Input**: Documentos de diseño en `specs/004-motor-habilidades-myl/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: SE INCLUYEN. La constitución (principio IV, no negociable) exige
pruebas para todo cambio de lógica; SC-002/SC-003 las requieren explícitamente.
Cada tarea de test se escribe **antes** de la implementación y debe fallar primero.

**Organización**: por historia de usuario (US1→US4), en orden de prioridad, para
entrega incremental. Rutas relativas a la raíz del repo.

## Format: `[ID] [P?] [Story] Descripción`

- **[P]**: puede correr en paralelo (archivo distinto, sin dependencias abiertas).
- **[Story]**: US1..US4 (solo en fases de historia).

---

## Phase 1: Setup (infraestructura compartida)

**Purpose**: dejar el proyecto en condiciones de ejecutar importador y suite.

- [x] T001 Arreglar la codificación del resumen en `criatures_tcg/importador.py` (`Reporte.resumen`): sustituir el marcador `✗` (y cualquier carácter fuera de la consola por defecto) por ASCII (`-`/`*`), para que `python -m criatures_tcg.importador` no lance `UnicodeEncodeError` en Windows (contrato CA-4).
- [x] T002 [P] Crear los esqueletos de prueba vacíos: `tests/test_modelo_carta_myl.py`, `tests/test_palabras_clave_estado.py`, `tests/test_habilidades_disparadas.py`, `tests/test_efectos_familias.py`, `tests/test_importacion_vk.py` (imports + `unittest.TestCase` sin casos aún).

---

## Phase 2: Foundational (prerrequisitos bloqueantes)

**Purpose**: cambios de forma de datos, con valores por defecto compatibles, de
los que cuelgan todas las historias.

**⚠️ CRITICAL**: ninguna historia puede completarse hasta cerrar esta fase.

- [x] T003 Extender el dataclass `Carta` en `criatures_tcg/cartas.py`: añadir `texto_reglas: str = ""` y `estado_jugabilidad: str = "pendiente"`, y las constantes `JUGABLE = "jugable"`, `PARCIAL = "parcial"`, `PENDIENTE = "pendiente"` (defaults no cambian el comportamiento actual).
- [x] T004 Extender el dataclass `Habilidad` en `criatures_tcg/habilidades.py`: añadir `costes: tuple = ()` y `opcional: bool = False`; añadir las constantes de disparador `AL_BLOQUEAR`, `AL_INICIO_FASE`, `AL_SALIR`, `ACTIVADA`.
- [x] T005 [P] Añadir un helper genérico de movimiento entre zonas `mover_a_zona(dueno, carta, destino)` en `criatures_tcg/motor.py` (Mano/Castillo/Cementerio/Destierro/Remoción/líneas), sin cambiar comportamiento existente; base para efectos de US3.

**Checkpoint**: forma de datos lista; las historias pueden empezar.

---

## Phase 3: User Story 1 - Modelo de carta fiel a MyL (Priority: P1) 🎯 MVP

**Goal**: que las 223 cartas VK se importen sin rechazos por forma, con su
imagen `.jpg` asociada, aunque su comportamiento aún no se ejecute.

**Independent Test**: `PYTHONUTF8=1 python -m criatures_tcg.importador` reporta
223 cargadas, 0 rechazadas por forma, `sin_imagen` vacía para VK.

### Tests for User Story 1 ⚠️ (escribir primero, deben fallar)

- [x] T006 [P] [US1] En `tests/test_modelo_carta_myl.py`: casos para (a) Arma sin fuerza se registra; (b) Aliado "Fenris" con fuerza 0 se registra; (c) razas del set quedan accesibles; (d) importar `cartas/plantilla_cartas.xlsx` da 0 rechazos por forma; (e) `sin_imagen` vacía para VK y cada carta con su `.jpg` (FR-018, SC-007).

### Implementation for User Story 1

- [x] T007 [US1] En `criatures_tcg/cartas.py`: permitir `Aliado.fuerza == 0` (quitar el supuesto de ≥1) y confirmar que `Arma` no depende de un valor de fuerza propio (usa `bono_fuerza`).
- [x] T008 [US1] En `criatures_tcg/importador.py` (`_validar_fila`): dejar de exigir `fuerza` 1–15 a las Armas y de rechazar fuerza 0 en Aliados; mapear la columna `habilidad` también a `Carta.texto_reglas` (conservar el texto original, R7/RV-2).
- [x] T009 [US1] En `criatures_tcg/importador.py`: garantizar el mapeo imagen→`.jpg` vía la columna "Nombre de Archivo (Índice)" (`ALIAS_ENCABEZADOS` ya la traduce a `imagen`) y que `sin_imagen` quede vacía para VK (FR-018, CA-6).
- [x] T010 [US1] Validación: ejecutar el importador sobre VK y confirmar 223 cargadas / 0 rechazos por forma (SC-001); ajustar hasta que `tests/test_modelo_carta_myl.py` pase.

**Checkpoint**: MVP — el set VK entra al motor como catálogo fiel con arte.

---

## Phase 4: User Story 2 - Palabras clave de estado ejecutables (Priority: P2)

**Goal**: que las palabras clave nuevas alteren realmente el juego.

**Independent Test**: `python -m unittest tests.test_palabras_clave_estado` pasa;
cada palabra clave cambia un escenario mínimo.

### Tests for User Story 2 ⚠️ (escribir primero, deben fallar)

- [ ] T011 [P] [US2] En `tests/test_palabras_clave_estado.py`: `guardian` (no atacable), `indestructible` (sobrevive a destrucción), `indesterrable` (sobrevive a destierro), `lealtad` (no cambia de control), `embarcacion`/`maquinaria` (permanente de Línea de Apoyo con su tamaño), `errante` (movible); más regresión de `furia`/`inmunidad`/`barrera`.

### Implementation for User Story 2

- [ ] T012 [US2] En `criatures_tcg/vocabulario.py`: añadir a `PALABRAS_CLAVE_ESTADO` y `DESCRIPCIONES_PALABRAS` las nuevas (`indestructible`, `indesterrable`, `guardian`, `lealtad`, `embarcacion`, `maquinaria`, `errante`).
- [ ] T013 [US2] En `criatures_tcg/motor.py`: aplicar `indestructible` en `destruir_aliado`/`verificar_muertes`; `indesterrable` en `desterrar_aliado`/efectos de destierro; `guardian` para excluir de atacantes elegibles en `fase_batalla`; marcar `embarcacion`/`maquinaria`/`errante` como permanentes de Línea de Apoyo con su tamaño.
- [ ] T014 [US2] Validación: correr `tests.test_palabras_clave_estado` y ajustar hasta verde (SC-002).

**Checkpoint**: US1 + US2 funcionan de forma independiente.

---

## Phase 5: User Story 3 - Habilidades disparadas, activadas y con coste (Priority: P3)

**Goal**: resolver disparadores nuevos, costes y familias de efecto.

**Independent Test**: `python -m unittest tests.test_habilidades_disparadas
tests.test_efectos_familias` pasa.

### Tests for User Story 3 ⚠️ (escribir primero, deben fallar)

- [ ] T015 [P] [US3] En `tests/test_habilidades_disparadas.py`: `al_entrar:robar(2)` roba 2; activada `pagar_oro(1):anular(0)` mueve 1 Oro a Oro Pagado y anula objetivo legal; coste `destruir_propio` sin Aliado propio ⇒ no se activa (US3-3); disparo de `al_bloquear`, `al_inicio_fase`, `al_salir`.
- [ ] T016 [P] [US3] En `tests/test_efectos_familias.py`: una prueba por familia nueva (anular, cancelar_habilidad, buscar_castillo, jugar_gratis, mover_zona, ganar_control, agrupar_oro, descartar_propio), verificando el cambio de estado de zonas (SC-003).

### Implementation for User Story 3

- [ ] T017 [US3] En `criatures_tcg/habilidades.py`: primitivas de coste (`pagar_oro`, `destruir_propio`, `desterrar_propio`, `remover_propio`, `descartar`, `destierra_cementerio`, `replica`) y un helper `cobrar_costes()` que aplica todos o ninguno (RV-4).
- [ ] T018 [P] [US3] En `criatures_tcg/habilidades.py`: fábricas de efecto nuevas (`anular`, `cancelar_habilidad`, `buscar_castillo`, `jugar_gratis`, `mover_zona`, `ganar_control`, `agrupar_oro`, `descartar_propio`), respetando protecciones (inmunidad, indestructible, indesterrable, "no puede ser anulado") y la información oculta del Castillo (RV-6).
- [ ] T019 [US3] En `criatures_tcg/motor.py`: disparar los eventos nuevos (`al_bloquear` en `_combate`/`fase_batalla`, `al_inicio_fase` en `turno`/fases, `al_salir_juego` en `_retirar_de_juego`/`destruir_aliado`) y un `activar_habilidad()` que cobra costes antes de resolver (respetando `lealtad` en `ganar_control`).
- [ ] T020 [US3] En `criatures_tcg/vocabulario.py`: ampliar la gramática para parsear activadas `coste[/coste]:efecto(n)`, `replica(n):…` y los efectos nuevos; devolver `soporte` (`completo`/`parcial`/`ninguno`) en vez de abortar la fila (contrato vocabulario).
- [ ] T021 [US3] Validación: correr `tests.test_habilidades_disparadas` y `tests.test_efectos_familias` hasta verde.

**Checkpoint**: US1 + US2 + US3 funcionan de forma independiente.

---

## Phase 6: User Story 4 - Importación jugable del set VK con degradación explícita (Priority: P3)

**Goal**: cargar VK con su comportamiento soportado y marcar lo pendiente sin
fabricar datos, con reporte de cobertura.

**Independent Test**: el importador reporta cobertura (jugables/parciales/
pendientes) que suma 223; pendientes conservan `texto_reglas` y `habilidades`
vacía.

### Tests for User Story 4 ⚠️ (escribir primero, deben fallar)

- [ ] T022 [P] [US4] En `tests/test_importacion_vk.py`: `jugables+parciales+pendientes == 223` (CA-2); toda carta `pendiente` con `habilidades` vacía y `texto_reglas` conservado (CA-3/SC-004); reimportación idempotente (CA-5); `sin_imagen` vacía (CA-6).

### Implementation for User Story 4

- [ ] T023 [US4] En `criatures_tcg/importador.py` (`Reporte`): añadir `jugables`, `parciales`, `pendientes`; `resumen()` con líneas de cobertura en ASCII (contrato reporte-cobertura).
- [ ] T024 [US4] En `criatures_tcg/importador.py` (`_validar_fila`/`importar`): fijar `carta.estado_jugabilidad` desde el `soporte` del vocabulario; registrar (no rechazar) las cartas con efecto no soportado como `pendiente`, conservando `texto_reglas` (FR-010, R6).
- [ ] T025 [US4] Validación: importar VK completo y confirmar el reporte de cobertura y las cláusulas CA-2..CA-6 (SC-004/SC-007).

**Checkpoint**: las cuatro historias funcionan de forma independiente.

---

## Phase 7: Polish & cross-cutting

- [ ] T026 Ejecutar la suite completa headless: `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy python -m unittest discover -s tests` — todo verde, incluida la prueba de humo de la GUI (SC-005).
- [ ] T027 [P] Guard de arquitectura: verificar que no hay `if nombre_carta ==` en `criatures_tcg/motor.py` (`grep -nE "if .*nombre.*==" criatures_tcg/motor.py`) (SC-006).
- [ ] T028 Humo de comportamiento: correr una partida IA vs IA con cartas VK jugables y confirmar que se resuelve sin errores (`python -m criatures_tcg`).
- [ ] T029 [P] Regenerar el grafo de conocimiento (`graphify update .`) y, si cambió la interfaz, el demo (`python herramientas/generar_demo.py`).
- [ ] T030 Ejecutar la validación de `quickstart.md` de principio a fin (P1→P4 + integral).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias.
- **Foundational (Phase 2)**: depende de Setup; BLOQUEA todas las historias.
- **US1 (Phase 3)**: tras Foundational. MVP.
- **US2 (Phase 4)**: tras Foundational; independiente de US1 (regresión aparte).
- **US3 (Phase 5)**: tras Foundational; usa disparadores/costes de la fase base.
- **US4 (Phase 6)**: tras Foundational; se beneficia de US3 (más cartas jugables) pero es testeable sola (clasificación por `soporte`).
- **Polish (Phase 7)**: tras las historias deseadas.

### User Story Dependencies

- **US1 (P1)**: independiente — entrega el catálogo cargable (MVP).
- **US2 (P2)**: independiente — palabras clave con efecto observable.
- **US3 (P3)**: independiente — disparadores/costes/efectos.
- **US4 (P3)**: independiente en su test (clasificación); mayor cobertura real cuando US3 avanza.

### Within Each User Story

- Los tests se escriben y fallan antes de implementar.
- Modelo/datos antes que motor; motor antes que validación.
- Historia cerrada antes de pasar a la siguiente prioridad.

### Parallel Opportunities

- T002 en paralelo con T001.
- T005 en paralelo dentro de Foundational.
- Tests de cada historia (`[P]`) en paralelo entre sí.
- T018 en paralelo con T017 (mismo archivo `habilidades.py`: coordinar; marcado [P] por ser secciones distintas — si hay conflicto, secuenciar).
- Con equipo: US1/US2/US3/US4 en paralelo tras Foundational.

---

## Parallel Example: User Story 3

```bash
# Tests de US3 juntos (deben fallar primero):
Task: "tests/test_habilidades_disparadas.py — disparadores, costes y activadas"
Task: "tests/test_efectos_familias.py — una prueba por familia de efecto"
```

---

## Implementation Strategy

### MVP First (solo US1)

1. Phase 1 Setup → 2. Phase 2 Foundational → 3. Phase 3 US1.
4. **PARAR y VALIDAR**: importar VK → 223 cargadas, 0 rechazos por forma, arte
   asociado. Es un entregable demostrable por sí solo.

### Incremental Delivery

1. Setup + Foundational → base lista.
2. US1 → catálogo fiel cargable (MVP).
3. US2 → palabras clave con efecto.
4. US3 → disparadores/costes/efectos.
5. US4 → cobertura del set con degradación explícita.
Cada historia agrega valor sin romper las anteriores.

---

## Notes

- `[P]` = archivos distintos, sin dependencias abiertas.
- Verificar que los tests fallan antes de implementar.
- Commit por tarea o grupo lógico; trabajo en `feature/motor-habilidades-myl` → PR a `development`.
- Evitar `if nombre_carta ==` (principio III) y reglas fuera del núcleo (principio I).
