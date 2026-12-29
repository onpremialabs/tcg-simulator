# Graph Report - criatures_tcg  (2026-12-29)

## Corpus Check
- 109 files · ~98,839 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 1, .csv 1)

## Summary
- 1402 nodes · 2953 edges · 86 communities (67 shown, 19 thin omitted)
- Extraction: 86% EXTRACTED · 14% INFERRED · 0% AMBIGUOUS · INFERRED: 425 edges (avg confidence: 0.52)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `72493300`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- EscenaPartida
- parsear
- Coleccion
- Jugador
- TestValeLaPena
- habilidades.py
- Criatures TCG — Mitos del Sur
- app.py
- ControladorHumano
- common.sh
- ControladorGrafico
- Execution Steps
- User Scenarios & Testing *(mandatory)*
- Diseño técnico
- Feature Specification: [FEATURE NAME]
- Feature Specification: Visualización del arte de las cartas en el juego
- SKILL.md
- SKILL.md
- SKILL.md
- Principios fundamentales
- Core Principles
- Implementation Plan: [FEATURE]
- SKILL.md
- Resumen técnico del manual oficial de Mitos y Leyendas
- Feature Specification: Importación de cartas desde Excel con imágenes
- SKILL.md
- SKILL.md
- Cómo jugar
- SKILL.md
- SKILL.md
- create-new-feature.sh
- [CHECKLIST TYPE] Checklist: [FEATURE NAME]
- TestEscribirPlantilla
- README.md
- check-prerequisites.sh
- setup-plan.sh
- setup-tasks.sh
- tasks.md
- test_definicion_juego.py
- tasks.md
- tasks.md
- EscenaMenu
- vocabulario.py
- ControladorHumano
- Boton
- tablero.py
- EscenaMazos
- ControladorGrafico
- escenas.py
- motor_simple
- Implementation Plan: Textos de cartas VK ejecutables
- motor_simple
- User Scenarios & Testing *(mandatory)*
- Crear tu propio juego
- Criatures TCG — guía para agentes
- test_palabras_clave.py
- TestArbolHabilidades
- TestExportarParaImportador
- Duelo Crónicas — VK (cliente web para móvil)
- Reporte
- /parsear-cartas
- Implementation Plan: Motor de ejecución de habilidades MyL
- Tasks: Motor de ejecución de habilidades MyL
- test_guerra_e_importador.py
- Coleccion
- TestInmunidad
- Data Model — Motor de ejecución de habilidades MyL (Phase 1)
- Carta
- test_palabras_clave.py
- Research — Motor de ejecución de habilidades MyL (Phase 0)
- Motor
- Quickstart — Validar el motor de habilidades MyL
- cartas.py
- ControladorHumano
- Contrato — Vocabulario de habilidades como datos
- ControladorGrafico
- ImportacionVKSinRechazos
- Contrato — Reporte de cobertura del importador
- main.py
- .rival
- Aliado
- motor_simple
- .jugar_carta
- Tasks: Textos de cartas VK ejecutables
- TestInmunidad
- es_cancelacion

## God Nodes (most connected - your core abstractions)
1. `Jugador` - 139 edges
2. `Motor` - 130 edges
3. `Aliado` - 128 edges
4. `Carta` - 120 edges
5. `ControladorIA` - 108 edges
6. `Coleccion` - 88 edges
7. `crear_oro()` - 70 edges
8. `EscenaPartida` - 46 edges
9. `GestorMazos` - 33 edges
10. `ErrorDeVocabulario` - 27 edges

## Surprising Connections (you probably didn't know these)
- `TestArmasYTotemsConHabilidad` --uses--> `Carta`  [INFERRED]
  tests/test_busqueda_y_coste.py → criatures_tcg/cartas.py
- `TestBusqueda` --uses--> `Carta`  [INFERRED]
  tests/test_busqueda_y_coste.py → criatures_tcg/cartas.py
- `TestExtractor008` --uses--> `Carta`  [INFERRED]
  tests/test_busqueda_y_coste.py → criatures_tcg/cartas.py
- `TestReduccionAvanzada` --uses--> `Carta`  [INFERRED]
  tests/test_busqueda_y_coste.py → criatures_tcg/cartas.py
- `TestActivadasDesdeZonas` --uses--> `Carta`  [INFERRED]
  tests/test_cancelar.py → criatures_tcg/cartas.py

## Import Cycles
- None detected.

## Communities (86 total, 19 thin omitted)

### Community 1 - "parsear"
Cohesion: 0.07
Nodes (27): Content Quality, Feature Readiness, Notes, Requirement Completeness, Specification Quality Checklist: Motor de creación de juegos TCG, Complexity Tracking, Constitution Check, Documentation (this feature) (+19 more)

### Community 2 - "Coleccion"
Cohesion: 0.15
Nodes (3): GestorMazos, TestMazos, TestMigracion

### Community 3 - "Jugador"
Cohesion: 0.24
Nodes (5): carta_cancelar(), motor_simple(), TestActivadasDesdeZonas, TestCancelarAlEntrar, TestCancelarEnJuego

### Community 4 - "TestValeLaPena"
Cohesion: 0.19
Nodes (3): talisman(), TestRelampagos, TestValeLaPena

### Community 5 - "habilidades.py"
Cohesion: 0.08
Nodes (19): agrupa_recurso(), busca_en_castillo(), cancela_efectos(), dana_castillo_rival(), destierra_aliado_debil(), destierra_objetivo(), destruye_aliado_debil(), destruye_objetivo() (+11 more)

### Community 6 - "Criatures TCG — Mitos del Sur"
Cohesion: 0.17
Nodes (12): Cómo jugar, Desarrollo guiado por especificaciones (Spec Kit), Estructura del código, Grafo de conocimiento del proyecto, Habilidades, Ideas futuras, Motor de creación de juegos TCG — Criatures, Reglas (oficiales de Mitos y Leyendas) (+4 more)

### Community 7 - "app.py"
Cohesion: 0.07
Nodes (26): Dependencies & Execution Order, Format: `[ID] [P?] [Story] Description`, Implementation for User Story 1, Implementation for User Story 2, Implementation for User Story 3, Implementation Strategy, Incremental Delivery, MVP First (User Story 1 Only) (+18 more)

### Community 8 - "ControladorHumano"
Cohesion: 0.08
Nodes (25): 1. Initialize Analysis Context, 2. Load Artifacts (Progressive Disclosure), 3. Build Semantic Models, 4. Detection Passes (Token-Efficient Analysis), 5. Severity Assignment, 6. Produce Compact Analysis Report, 7. Provide Next Actions, 8. Offer Remediation (+17 more)

### Community 9 - "common.sh"
Cohesion: 0.13
Nodes (5): get_feature_paths(), get_repo_root(), _persist_feature_json(), resolve_specify_init_dir(), common.sh script

### Community 10 - "ControladorGrafico"
Cohesion: 0.13
Nodes (13): cargar_imagen(), dibujar_carta(), dibujar_carta_grande(), dibujar_dorso(), dibujar_pila_oro(), _envolver_texto(), fuente(), texto() (+5 more)

### Community 11 - "Execution Steps"
Cohesion: 0.12
Nodes (15): 1. Initialize Convergence Context, 2. Load Artifacts (Progressive Disclosure), 3. Build the Intent Inventory, 4. Assess the Codebase and Classify Findings, 5. Assign Severity, 6. Present the In-Session Findings Summary, 7. Append Convergence Tasks (or report converged), 8. Provide Next Actions (Handoff) (+7 more)

### Community 12 - "User Scenarios & Testing *(mandatory)*"
Cohesion: 0.22
Nodes (8): Assumptions, Contexto: delta entre el motor actual y el manual, Feature Specification: Reglas oficiales de Mitos y Leyendas en el motor, Functional Requirements, Key Entities, Measurable Outcomes, Requirements *(mandatory)*, Success Criteria *(mandatory)*

### Community 13 - "Diseño técnico"
Cohesion: 0.14
Nodes (13): Alcance de esta iteración, Constitución check, Controladores (API nueva), Decisión confirmada por el usuario, Diseño técnico, Implementation Plan: Reglas oficiales de Mitos y Leyendas, Interfaces, Mazos y colección (+5 more)

### Community 14 - "Feature Specification: [FEATURE NAME]"
Cohesion: 0.15
Nodes (12): Assumptions, Edge Cases, Feature Specification: [FEATURE NAME], Functional Requirements, Key Entities *(include if feature involves data)*, Measurable Outcomes, Requirements *(mandatory)*, Success Criteria *(mandatory)* (+4 more)

### Community 15 - "Feature Specification: Visualización del arte de las cartas en el juego"
Cohesion: 0.15
Nodes (12): Assumptions, Edge Cases, Feature Specification: Visualización del arte de las cartas en el juego, Functional Requirements, Key Entities, Measurable Outcomes, Requirements *(mandatory)*, Success Criteria *(mandatory)* (+4 more)

### Community 16 - "SKILL.md"
Cohesion: 0.18
Nodes (10): Completion Report, Done When, Key rules, Mandatory Post-Execution Hooks, Outline, Phase 0: Outline & Research, Phase 1: Design & Contracts, Phases (+2 more)

### Community 17 - "SKILL.md"
Cohesion: 0.18
Nodes (10): Completion Report, Done When, For AI Generation, Mandatory Post-Execution Hooks, Outline, Pre-Execution Checks, Quick Guidelines, Section Requirements (+2 more)

### Community 18 - "SKILL.md"
Cohesion: 0.18
Nodes (10): Checklist Format (REQUIRED), Completion Report, Done When, Mandatory Post-Execution Hooks, Outline, Phase Structure, Pre-Execution Checks, Task Generation Rules (+2 more)

### Community 19 - "Principios fundamentales"
Cohesion: 0.17
Nodes (11): 0. El núcleo no conoce ningún juego concreto; los juegos son datos, Constitución de Criatures TCG — Motor de creación de juegos TCG, Flujo de desarrollo, Gobernanza, I. El motor manda (núcleo independiente de la interfaz), II. Español consistente, III. Habilidades como datos, no como casos especiales, IV. Probado y verificable (NO NEGOCIABLE) (+3 more)

### Community 20 - "Core Principles"
Cohesion: 0.18
Nodes (10): Core Principles, Governance, [PRINCIPLE_1_NAME], [PRINCIPLE_2_NAME], [PRINCIPLE_3_NAME], [PRINCIPLE_4_NAME], [PRINCIPLE_5_NAME], [PROJECT_NAME] Constitution (+2 more)

### Community 21 - "Implementation Plan: [FEATURE]"
Cohesion: 0.22
Nodes (8): Complexity Tracking, Constitution Check, Documentation (this feature), Implementation Plan: [FEATURE], Project Structure, Source Code (repository root), Summary, Technical Context

### Community 22 - "SKILL.md"
Cohesion: 0.25
Nodes (7): Anti-Examples: What NOT To Do, Checklist Purpose: "Unit Tests for English", Example Checklist Types & Sample Items, Execution Steps, Post-Execution Checks, Pre-Execution Checks, User Input

### Community 23 - "Resumen técnico del manual oficial de Mitos y Leyendas"
Cohesion: 0.18
Nodes (8): Conceptos núcleo, Estructura del turno, Jugar cartas y habilidades, Preparativos de la partida, Reglas de tiempo (dudas frecuentes), Resumen técnico del manual oficial de Mitos y Leyendas, Tipos de carta, Zonas del juego

### Community 24 - "Feature Specification: Importación de cartas desde Excel con imágenes"
Cohesion: 0.15
Nodes (12): Assumptions, Edge Cases, Feature Specification: Importación de cartas desde Excel con imágenes, Functional Requirements, Key Entities, Measurable Outcomes, Requirements *(mandatory)*, Success Criteria *(mandatory)* (+4 more)

### Community 25 - "SKILL.md"
Cohesion: 0.29
Nodes (6): Completion Report, Done When, Mandatory Post-Execution Hooks, Outline, Pre-Execution Checks, User Input

### Community 26 - "SKILL.md"
Cohesion: 0.29
Nodes (6): Completion Report, Done When, Mandatory Post-Execution Hooks, Outline, Pre-Execution Checks, User Input

### Community 27 - "Cómo jugar"
Cohesion: 0.21
Nodes (5): _buscar_planilla(), importar(), _leer_planilla(), normalizar(), TestImportador

### Community 28 - "SKILL.md"
Cohesion: 0.40
Nodes (4): Outline, Post-Execution Checks, Pre-Execution Checks, User Input

### Community 29 - "SKILL.md"
Cohesion: 0.40
Nodes (4): Outline, Post-Execution Checks, Pre-Execution Checks, User Input

### Community 31 - "[CHECKLIST TYPE] Checklist: [FEATURE NAME]"
Cohesion: 0.40
Nodes (4): [Category 1], [Category 2], [CHECKLIST TYPE] Checklist: [FEATURE NAME], Notes

### Community 33 - "README.md"
Cohesion: 0.10
Nodes (10): Aplicacion, main(), EscenaDuelo, EscenaMenu, EscenaSeleccionJuego, capturar(), clic(), generar() (+2 more)

### Community 41 - "EscenaMenu"
Cohesion: 0.22
Nodes (9): 1. Crea la carpeta del juego, 2. Escribe el manifiesto `juego.json`, 3. Añade tus cartas, 4. Juega, 5. Validación y errores, Crear un juego con el Motor TCG, Efectos disponibles, Palabras clave disponibles (+1 more)

### Community 42 - "vocabulario.py"
Cohesion: 0.14
Nodes (6): _extraer_busqueda(), extraer_de_texto(), _extraer_palabras_iniciales(), _numero(), _sin_tildes(), TestExtractor

### Community 43 - "ControladorHumano"
Cohesion: 0.14
Nodes (5): Totem, coste_activada(), es_cancelacion(), TestJuicioIA, TestVocabularioCancelar

### Community 44 - "Boton"
Cohesion: 0.13
Nodes (3): EscenaMazos, Boton, Selector

### Community 46 - "EscenaMazos"
Cohesion: 0.11
Nodes (6): extraer_reduccion(), parsear_tolerante(), TestExtractor008, TestExtractorAvanzado, TestParseoParcialDeTextoOficial, TestIntegracionParseo

### Community 47 - "ControladorGrafico"
Cohesion: 0.06
Nodes (8): es_anulacion(), Jugador, Motor, TestEtiquetasDeEfectos, TestFasesEnLog, motor_simple(), TestEfectoEnPartida, TestEfectosNuevos

### Community 48 - "escenas.py"
Cohesion: 0.29
Nodes (6): Phase 0 — Contrato de definición de juego, Phase 1 — Núcleo parametrizado (US1, paridad), Phase 2 — Segundo juego solo con datos (US2), Phase 3 — Selección y persistencia por juego (US3), Phase 4 — Gobernanza (US4), Tasks: Motor de creación de juegos TCG

### Community 49 - "motor_simple"
Cohesion: 0.07
Nodes (24): Content Quality, Feature Readiness, Notes, Requirement Completeness, Specification Quality Checklist: Motor de habilidades avanzado (parte 1), Complexity Tracking, Constitution Check, Fases del plan (+16 more)

### Community 50 - "Implementation Plan: Textos de cartas VK ejecutables"
Cohesion: 0.07
Nodes (24): Content Quality, Feature Readiness, Notes, Requirement Completeness, Specification Quality Checklist: Textos de cartas VK ejecutables, Complexity Tracking, Constitution Check, Fases del plan (+16 more)

### Community 51 - "motor_simple"
Cohesion: 0.31
Nodes (3): motor_simple(), TestActivadas, TestAnulacion

### Community 52 - "User Scenarios & Testing *(mandatory)*"
Cohesion: 0.29
Nodes (7): Edge Cases, User Scenarios & Testing *(mandatory)*, User Story 1 - El Castillo es el mazo (Priority: P1), User Story 2 - Zonas y combate por líneas (Priority: P1), User Story 3 - Armas anexadas y Tótems (Priority: P2), User Story 4 - Razas y sinergias (Priority: P2), User Story 5 - Guerra de Talismanes y Anulación (Priority: P3)

### Community 53 - "Crear tu propio juego"
Cohesion: 0.22
Nodes (9): Campo de juego (pygame), Cartas personalizadas con PNG, Construcción de mazos, Crear tu propio juego, Demo HTML, Duelo local (2 jugadores), Importar tus cartas desde Excel (carpeta `cartas/`), Partida demo en texto (cartas VK con habilidades activas) (+1 more)

### Community 54 - "Criatures TCG — guía para agentes"
Cohesion: 0.40
Nodes (4): Ahorra tokens: consulta el grafo antes de leer archivos, Comandos, Criatures TCG — guía para agentes, Reglas del proyecto

### Community 55 - "test_palabras_clave.py"
Cohesion: 0.07
Nodes (18): Habilidad, _error(), ErrorDeVocabulario, parsear(), TestVocabulario, _aliado_activada(), GuionActivada, GuionRelampago (+10 more)

### Community 56 - "TestArbolHabilidades"
Cohesion: 0.08
Nodes (23): Content Quality, Feature Readiness, Notes, Requirement Completeness, Specification Quality Checklist: Búsqueda en el Castillo y reducción de coste avanzada, Complexity Tracking, Constitution Check, Fases del plan (+15 more)

### Community 58 - "Duelo Crónicas — VK (cliente web para móvil)"
Cohesion: 0.33
Nodes (5): Alcance, Cómo abrirlo, Cómo se juega (todo por toque), Duelo Crónicas — VK (cliente web para móvil), Qué implementa

### Community 63 - "/parsear-cartas"
Cohesion: 0.40
Nodes (4): Esquema del JSON, Flujo, Mapa del diseño de la carta → campos del JSON, /parsear-cartas

### Community 64 - "Implementation Plan: Motor de ejecución de habilidades MyL"
Cohesion: 0.07
Nodes (27): Content Quality, Feature Readiness, Notes, Requirement Completeness, Specification Quality Checklist: Motor de ejecución de habilidades MyL, Complexity Tracking, Constitution Check, Documentation (this feature) (+19 more)

### Community 65 - "Tasks: Motor de ejecución de habilidades MyL"
Cohesion: 0.07
Nodes (27): Dependencies & Execution Order, Format: `[ID] [P?] [Story] Descripción`, Implementation for User Story 1, Implementation for User Story 2, Implementation for User Story 3, Implementation for User Story 4, Implementation Strategy, Incremental Delivery (+19 more)

### Community 66 - "test_guerra_e_importador.py"
Cohesion: 0.06
Nodes (30): crear_oro(), ControladorIA, crear_alicanto(), crear_caicai_vilu(), crear_camahueto(), crear_colocolo(), crear_cuchillo_machi(), crear_cuero() (+22 more)

### Community 68 - "TestInmunidad"
Cohesion: 0.60
Nodes (3): exportar(), _leer_filas(), main()

### Community 69 - "Data Model — Motor de ejecución de habilidades MyL (Phase 1)"
Cohesion: 0.14
Nodes (13): Aliado (Carta), Arma (Carta), Carta (base), Coste (nuevo), Data Model — Motor de ejecución de habilidades MyL (Phase 1), Disparadores (enum), Habilidad, Objetivo (enum) (+5 more)

### Community 71 - "test_palabras_clave.py"
Cohesion: 0.26
Nodes (3): motor_simple(), TestBusqueda, TestReduccionAvanzada

### Community 72 - "Research — Motor de ejecución de habilidades MyL (Phase 0)"
Cohesion: 0.20
Nodes (9): R1. Forma del modelo de carta (Armas sin fuerza, Aliados de fuerza 0), R2. Representación de habilidades como datos, R3. Palabras clave nuevas y dónde se aplican, R4. Costes de habilidad y "réplica", R5. Familias de efecto a implementar, R6. Marca de jugabilidad y reporte de cobertura, R7. Conservar el texto de reglas original, R8. Compatibilidad con cartas de diseño propio existentes (+1 more)

### Community 73 - "Motor"
Cohesion: 0.24
Nodes (4): cartas_con_efecto(), generar(), main(), TestPartidaDemoVK

### Community 74 - "Quickstart — Validar el motor de habilidades MyL"
Cohesion: 0.22
Nodes (8): Prerrequisitos, Quickstart — Validar el motor de habilidades MyL, Tras validar, Validación integral — Partida y suite completa (SC-005, SC-006), Validación P1 — El modelo acepta las cartas VK (SC-001), Validación P2 — Palabras clave con efecto observable (SC-002), Validación P3 — Habilidades disparadas, activadas y costes (SC-003), Validación P4 — Importación jugable con degradación (SC-004)

### Community 75 - "cartas.py"
Cohesion: 0.21
Nodes (4): motor_simple(), TestAgruparRecurso, TestIAValoraAvanzadas, TestReboteYRobo

### Community 77 - "Contrato — Vocabulario de habilidades como datos"
Cohesion: 0.29
Nodes (6): Catálogo de efectos, Compatibilidad, Contrato — Vocabulario de habilidades como datos, Entrada, Reglas de error, Salida (dict)

### Community 78 - "ControladorGrafico"
Cohesion: 0.17
Nodes (3): ControladorGrafico, PartidaAbandonada, Solicitud

### Community 79 - "ImportacionVKSinRechazos"
Cohesion: 0.17
Nodes (5): sin_efecto(), limite_copias(), validar(), armar_mazo_cargado(), TestLimitesDeMazo

### Community 80 - "Contrato — Reporte de cobertura del importador"
Cohesion: 0.40
Nodes (4): Contrato — Reporte de cobertura del importador, Criterios de aceptación del contrato, Estructura de `Reporte`, Formato de `resumen()`

### Community 81 - "main.py"
Cohesion: 0.07
Nodes (19): DefinicionJuego, _error(), ErrorDeManifiesto, RegistroJuegos, validar_manifiesto(), elegir_juego(), _elegir_mazo(), jugar_duelo_local() (+11 more)

### Community 82 - ".rival"
Cohesion: 0.29
Nodes (6): Phase 0 — Descriptor de reducción de coste, Phase 1 — Efectos de mesa, Phase 2 — Extractor, Phase 3 — IA, Phase 4 — Verificación, Tasks: Motor de habilidades avanzado (parte 1)

### Community 83 - "Aliado"
Cohesion: 0.18
Nodes (3): Aliado, TestReduccionCoste, TestBloqueosConAbsorcion

### Community 85 - ".jugar_carta"
Cohesion: 0.33
Nodes (5): Phase 0 — Registro del turno + referencia al motor, Phase 1 — Reducción de coste avanzada, Phase 2 — Búsqueda/tutor, Phase 3 — IA + verificación, Tasks: Búsqueda en el Castillo y reducción de coste avanzada

### Community 87 - "Tasks: Textos de cartas VK ejecutables"
Cohesion: 0.29
Nodes (6): Phase 0 — Efectos que faltan, Phase 1 — Extractor de patrones, Phase 2 — Integración de estado, Phase 3 — IA, Phase 4 — Verificación, Tasks: Textos de cartas VK ejecutables

## Knowledge Gaps
- **19 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Aliado` connect `Aliado` to `Jugador`, `TestValeLaPena`, `ControladorGrafico`, `test_definicion_juego.py`, `vocabulario.py`, `ControladorHumano`, `tablero.py`, `EscenaMazos`, `ControladorGrafico`, `motor_simple`, `test_palabras_clave.py`, `test_guerra_e_importador.py`, `Coleccion`, `Carta`, `test_palabras_clave.py`, `cartas.py`, `ControladorHumano`, `ImportacionVKSinRechazos`, `motor_simple`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Are the 58 inferred relationships involving `Jugador` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Jugador` has 58 INFERRED edges - model-reasoned connections that need verification._
- **Should `EscenaPartida` be split into smaller, more focused modules?**
  _Cohesion score 0.08748615725359911 - nodes in this community are weakly interconnected._
- **Why does `Jugador` connect `ControladorGrafico` to `Jugador`, `TestValeLaPena`, `Cómo jugar`, `test_definicion_juego.py`, `vocabulario.py`, `ControladorHumano`, `Boton`, `tablero.py`, `EscenaMazos`, `motor_simple`, `test_palabras_clave.py`, `test_guerra_e_importador.py`, `Coleccion`, `Carta`, `test_palabras_clave.py`, `Motor`, `cartas.py`, `ImportacionVKSinRechazos`, `main.py`, `Aliado`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Are the 60 inferred relationships involving `Motor` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Motor` has 60 INFERRED edges - model-reasoned connections that need verification._
- **Should `parsear` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._
- **Why does `Coleccion` connect `Coleccion` to `Coleccion`, `Cómo jugar`, `TestEscribirPlantilla`, `test_definicion_juego.py`, `ControladorHumano`, `EscenaMazos`, `ControladorGrafico`, `test_palabras_clave.py`, `TestExportarParaImportador`, `Reporte`, `test_guerra_e_importador.py`, `Carta`, `test_palabras_clave.py`, `Motor`, `ImportacionVKSinRechazos`, `main.py`, `Aliado`, `motor_simple`, `TestInmunidad`, `es_cancelacion`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._