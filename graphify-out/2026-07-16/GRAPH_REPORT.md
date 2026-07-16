# Graph Report - criatures_tcg  (2026-07-16)

## Corpus Check
- 88 files · ~5,504,885 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1089 nodes · 2121 edges · 83 communities (65 shown, 18 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 252 edges (avg confidence: 0.52)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d16a7f14`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- EscenaPartida
- Aliado
- Coleccion
- Jugador
- ControladorIA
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
- User Scenarios & Testing *(mandatory)*
- README.md
- check-prerequisites.sh
- setup-plan.sh
- setup-tasks.sh
- tasks.md
- User Scenarios & Testing *(mandatory)*
- tasks.md
- tasks.md
- EscenaMenu
- app.py
- EscenaMenu
- ControladorGrafico
- Cómo jugar
- EscenaMazos
- Carta
- test_guerra_e_importador.py
- cartas.py
- test_juego.py
- graphify reference: extra exports and benchmark
- User Scenarios & Testing *(mandatory)*
- graphify reference: query, path, explain
- Criatures TCG — guía para agentes
- User Scenarios & Testing *(mandatory)*
- TestArbolHabilidades
- graphify reference: add a URL and watch a folder
- graphify reference: commit hook and native CLAUDE.md integration
- graphify reference: incremental update and cluster-only
- graphify reference: GitHub clone and cross-repo merge
- graphify reference: transcribe video and audio
- extraction-spec.md
- /parsear-cartas
- Implementation Plan: Motor de ejecución de habilidades MyL
- Tasks: Motor de ejecución de habilidades MyL
- test_guerra_e_importador.py
- Coleccion
- Aliado
- Data Model — Motor de ejecución de habilidades MyL (Phase 1)
- TestImportador
- test_palabras_clave.py
- Research — Motor de ejecución de habilidades MyL (Phase 0)
- ImportacionVKSinRechazos
- Quickstart — Validar el motor de habilidades MyL
- TestColeccion
- Habilidad
- Contrato — Vocabulario de habilidades como datos
- exportar
- TestExportarParaImportador
- Contrato — Reporte de cobertura del importador
- TestImportadorAceptaPlantilla
- tablero.py

## God Nodes (most connected - your core abstractions)
1. `Jugador` - 90 edges
2. `Motor` - 82 edges
3. `Aliado` - 77 edges
4. `Carta` - 76 edges
5. `Coleccion` - 74 edges
6. `ControladorIA` - 57 edges
7. `EscenaPartida` - 47 edges
8. `crear_mazo_basico()` - 41 edges
9. `crear_oro()` - 33 edges
10. `GestorMazos` - 29 edges

## Surprising Connections (you probably didn't know these)
- `TestArbolHabilidades` --uses--> `Perfil`  [INFERRED]
  tests/test_juego.py → criatures_tcg/arbol_habilidades.py
- `TestArmasYTotems` --uses--> `Perfil`  [INFERRED]
  tests/test_juego.py → criatures_tcg/arbol_habilidades.py
- `TestCastilloEsElMazo` --uses--> `Perfil`  [INFERRED]
  tests/test_juego.py → criatures_tcg/arbol_habilidades.py
- `TestCombatePorLineas` --uses--> `Perfil`  [INFERRED]
  tests/test_juego.py → criatures_tcg/arbol_habilidades.py
- `TestHabilidades` --uses--> `Perfil`  [INFERRED]
  tests/test_juego.py → criatures_tcg/arbol_habilidades.py

## Import Cycles
- 1-file cycle: `criatures_tcg/__main__.py -> criatures_tcg/__main__.py`

## Communities (83 total, 18 thin omitted)

### Community 0 - "EscenaPartida"
Cohesion: 0.09
Nodes (13): EscenaPartida, (jugador, solicitud) del controlador gráfico con una petición pendiente., Registra el Oro elegido por el chooser actual y pasa el turno., Cierra el pregame y arranca el hilo del motor con `activo` de partida., Auto-elige el Oro inicial de ambos y arranca el motor (para pruebas/humo)., El rival IA pone un Oro en su Reserva. Devuelve el Oro elegido o None., Dibuja cartas dentro de un rectángulo y devuelve (rect, carta) por cada una., Una línea del campo (Ataque/Defensa/Apoyo), como en la Arena de Juego. (+5 more)

### Community 1 - "Aliado"
Cohesion: 0.19
Nodes (8): crear_caicai_vilu(), crear_cuchillo_machi(), crear_cuero(), motor_simple(), Dos jugadores con castillos de relleno, sin barajar ni robar., TestArmasYTotems, TestCombatePorLineas, TestOroYZonas

### Community 2 - "Coleccion"
Cohesion: 0.12
Nodes (8): Colección de cartas: las base del juego más las personalizadas del jugador.  L, conteo_mazo_basico(), GestorMazos, Path, Construcción y persistencia de mazos.  Un mazo se guarda como un conteo {nombr, Pruebas de la colección, cartas personalizadas con PNG y gestor de mazos., TestMazos, TestMigracion

### Community 3 - "Jugador"
Cohesion: 0.07
Nodes (26): coste_activada(), es_anulacion(), Oros que cuesta disparar una habilidad ACTIVADA (suma de sus `costes`)., Jugador, Envía las primeras cartas del Castillo al Cementerio (daño)., Todos los aliados en juego (Defensa + Ataque)., Oro inicial a la Reserva, barajar y robar la mano inicial., Devuelve la mano al Castillo y roba una mano con una carta menos. (+18 more)

### Community 4 - "ControladorIA"
Cohesion: 0.10
Nodes (12): Nodo, Perfil, Path, Árbol de habilidades con progresión persistente entre partidas.  Tres ramas —, ControladorHumano, Pide las decisiones por consola., jugar_duelo_local(), jugar_partida() (+4 more)

### Community 5 - "habilidades.py"
Cohesion: 0.11
Nodes (15): destierra_aliado_debil(), destruye_aliado_debil(), gana_fuerza_propia(), impide_bloqueos(), modifica_fuerza(), Sistema de habilidades: efectos con disparadores.  Cada habilidad tiene un dis, Suma (o resta, si es negativo) fuerza permanente al objetivo., El propio aliado fuente gana fuerza permanente. (+7 more)

### Community 6 - "Criatures TCG — Mitos del Sur"
Cohesion: 0.18
Nodes (11): Criatures TCG — Mitos del Sur, Desarrollo guiado por especificaciones (Spec Kit), Estructura del código, Grafo de conocimiento del proyecto, Habilidades, Ideas futuras, Reglas (oficiales de Mitos y Leyendas), Specs activas (+3 more)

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
Cohesion: 0.14
Nodes (24): cargar_imagen(), dibujar_carta(), dibujar_carta_grande(), dibujar_dorso(), dibujar_pila_oro(), _envolver_texto(), fuente(), Rect (+16 more)

### Community 11 - "Execution Steps"
Cohesion: 0.12
Nodes (15): 1. Initialize Convergence Context, 2. Load Artifacts (Progressive Disclosure), 3. Build the Intent Inventory, 4. Assess the Codebase and Classify Findings, 5. Assign Severity, 6. Present the In-Session Findings Summary, 7. Append Convergence Tasks (or report converged), 8. Provide Next Actions (Handoff) (+7 more)

### Community 12 - "User Scenarios & Testing *(mandatory)*"
Cohesion: 0.25
Nodes (8): Assumptions, Contexto: delta entre el motor actual y el manual, Feature Specification: Reglas oficiales de Mitos y Leyendas en el motor, Functional Requirements, Key Entities, Measurable Outcomes, Requirements *(mandatory)*, Success Criteria *(mandatory)*

### Community 13 - "Diseño técnico"
Cohesion: 0.14
Nodes (13): Alcance de esta iteración, Constitución check, Controladores (API nueva), Decisión confirmada por el usuario, Diseño técnico, Implementation Plan: Reglas oficiales de Mitos y Leyendas, Interfaces, Mazos y colección (+5 more)

### Community 14 - "Feature Specification: [FEATURE NAME]"
Cohesion: 0.15
Nodes (12): Assumptions, Edge Cases, Feature Specification: [FEATURE NAME], Functional Requirements, Key Entities *(include if feature involves data)*, Measurable Outcomes, Requirements *(mandatory)*, Success Criteria *(mandatory)* (+4 more)

### Community 15 - "Feature Specification: Visualización del arte de las cartas en el juego"
Cohesion: 0.25
Nodes (7): Assumptions, Feature Specification: Visualización del arte de las cartas en el juego, Functional Requirements, Key Entities, Measurable Outcomes, Requirements *(mandatory)*, Success Criteria *(mandatory)*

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
Cohesion: 0.18
Nodes (10): Constitución de Criatures TCG, Flujo de desarrollo, Gobernanza, I. El motor manda (núcleo independiente de la interfaz), II. Español consistente, III. Habilidades como datos, no como casos especiales, IV. Probado y verificable (NO NEGOCIABLE), Principios fundamentales (+2 more)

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
Cohesion: 0.14
Nodes (16): _buscar_planilla(), importar(), _leer_planilla(), main(), normalizar(), Path, Importador de cartas: planilla Excel/CSV + imágenes PNG/JPG en `cartas/`.  Flu, El Trauco Negro' → 'el-trauco-negro' (para casar con nombres de archivo). (+8 more)

### Community 28 - "SKILL.md"
Cohesion: 0.40
Nodes (4): Outline, Post-Execution Checks, Pre-Execution Checks, User Input

### Community 29 - "SKILL.md"
Cohesion: 0.40
Nodes (4): Outline, Post-Execution Checks, Pre-Execution Checks, User Input

### Community 31 - "[CHECKLIST TYPE] Checklist: [FEATURE NAME]"
Cohesion: 0.40
Nodes (4): [Category 1], [Category 2], [CHECKLIST TYPE] Checklist: [FEATURE NAME], Notes

### Community 32 - "User Scenarios & Testing *(mandatory)*"
Cohesion: 0.24
Nodes (5): dana_castillo_rival(), GuionRelampago, Pruebas de las palabras clave del motor: exhumar, relámpago, inmunidad, única,, IA que juega una carta relámpago concreta cuando se le ofrece prioridad., TestRelampago

### Community 33 - "README.md"
Cohesion: 0.12
Nodes (13): Escena, EscenaArbol, EscenaDuelo, EscenaMazos, Rect, Escenas de la interfaz: menú, mazos, nueva carta y árbol de habilidades., Izquierda: colección (clic para añadir). Derecha: mazo (clic para quitar)., Cada jugador elige su mazo antes de empezar el duelo en el mismo equipo. (+5 more)

### Community 38 - "User Scenarios & Testing *(mandatory)*"
Cohesion: 0.28
Nodes (4): _aliado_activada(), GuionActivada, IA que activa la primera habilidad activada que se le ofrezca, una vez., TestActivada

### Community 42 - "app.py"
Cohesion: 0.17
Nodes (11): Aplicacion, main(), Aplicación pygame: ventana, bucle principal y estado compartido., Punto de entrada: `python -m criatures_tcg` (consola) o con `--gui` (pygame)., capturar(), clic(), generar(), Path (+3 more)

### Community 43 - "EscenaMenu"
Cohesion: 0.18
Nodes (4): EscenaMenu, EscenaNuevaCarta, Prueba de humo de la interfaz pygame en modo headless (SDL dummy)., TestInterfazGrafica

### Community 45 - "Cómo jugar"
Cohesion: 0.08
Nodes (24): For /graphify add and --watch, For /graphify query, For the commit hook and native CLAUDE.md integration, For --update and --cluster-only, /graphify, Honesty Rules, Interpreter guard for subcommands, Part A - Structural extraction for code files (+16 more)

### Community 46 - "EscenaMazos"
Cohesion: 0.20
Nodes (5): motor_simple(), TestAbsorcion, TestExhumarYRetorno, TestFuria, TestTurnoInicial

### Community 47 - "Carta"
Cohesion: 0.11
Nodes (4): ControladorIA, Rival con heurísticas simples: desarrolla mesa, remata y bloquea con juicio., TestArbolHabilidades, TestCastilloEsElMazo

### Community 48 - "test_guerra_e_importador.py"
Cohesion: 0.17
Nodes (10): Criatures TCG — juego de cartas por turnos inspirado en la mitología chilena., _error(), ErrorDeVocabulario, parsear(), Vocabulario controlado de habilidades para cartas importadas.  La columna `hab, Convierte la columna `habilidad` en piezas de carta.      Devuelve {"habilidad, _sin_tildes(), TestRemocionYDestierro (+2 more)

### Community 49 - "cartas.py"
Cohesion: 0.16
Nodes (9): Definición de los tipos de carta del juego (reglas oficiales)., Controladores: deciden las acciones de un jugador (humano por consola o IA)., crear_alicanto(), crear_fiura(), crear_pincoya(), Estado de un jugador durante la partida, organizado por zonas.  Según las regl, Motor de la partida según las reglas oficiales.  Estructura del turno:   1. A, Pruebas del motor bajo las reglas oficiales, las habilidades y el árbol. (+1 more)

### Community 51 - "graphify reference: extra exports and benchmark"
Cohesion: 0.22
Nodes (8): graphify reference: extra exports and benchmark, Step 6b - Wiki (only if --wiki flag), Step 7 - Neo4j export (only if --neo4j or --neo4j-push flag), Step 7a - FalkorDB export (only if --falkordb or --falkordb-push flag), Step 7b - SVG export (only if --svg flag), Step 7c - GraphML export (only if --graphml flag), Step 7d - MCP server (only if --mcp flag), Step 8 - Token reduction benchmark (only if total_words > 5000)

### Community 52 - "User Scenarios & Testing *(mandatory)*"
Cohesion: 0.29
Nodes (7): Edge Cases, User Scenarios & Testing *(mandatory)*, User Story 1 - El Castillo es el mazo (Priority: P1), User Story 2 - Zonas y combate por líneas (Priority: P1), User Story 3 - Armas anexadas y Tótems (Priority: P2), User Story 4 - Razas y sinergias (Priority: P2), User Story 5 - Guerra de Talismanes y Anulación (Priority: P3)

### Community 53 - "graphify reference: query, path, explain"
Cohesion: 0.33
Nodes (5): For /graphify explain, For /graphify path, graphify reference: query, path, explain, Step 0 — Constrained query expansion (REQUIRED before traversal), Step 1 — Traversal

### Community 54 - "Criatures TCG — guía para agentes"
Cohesion: 0.40
Nodes (4): Ahorra tokens: consulta el grafo antes de leer archivos, Comandos, Criatures TCG — guía para agentes, Reglas del proyecto

### Community 55 - "User Scenarios & Testing *(mandatory)*"
Cohesion: 0.40
Nodes (5): Edge Cases, User Scenarios & Testing *(mandatory)*, User Story 1 - Ver la carta en grande al interactuar (Priority: P1), User Story 2 - Arte en miniatura en todas las zonas (Priority: P2), User Story 3 - Inspección desde el cementerio y zonas informativas (Priority: P3)

### Community 56 - "TestArbolHabilidades"
Cohesion: 0.25
Nodes (8): Campo de juego (pygame), Cartas personalizadas con PNG, Construcción de mazos, Cómo jugar, Demo HTML, Duelo local (2 jugadores), Importar tus cartas desde Excel (carpeta `cartas/`), Ver las cartas en grande

### Community 57 - "graphify reference: add a URL and watch a folder"
Cohesion: 0.50
Nodes (3): For /graphify add, For --watch, graphify reference: add a URL and watch a folder

### Community 58 - "graphify reference: commit hook and native CLAUDE.md integration"
Cohesion: 0.50
Nodes (3): For git commit hook, For native CLAUDE.md integration, graphify reference: commit hook and native CLAUDE.md integration

### Community 59 - "graphify reference: incremental update and cluster-only"
Cohesion: 0.50
Nodes (3): For --cluster-only, For --update (incremental re-extraction), graphify reference: incremental update and cluster-only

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
Cohesion: 0.17
Nodes (14): crear_oro(), crear_camahueto(), crear_colocolo(), crear_kalku(), crear_machitun(), crear_nguillatun(), crear_soplo_olvido(), crear_trafuca() (+6 more)

### Community 67 - "Coleccion"
Cohesion: 0.15
Nodes (7): Coleccion, Path, PNGs subidos a la carpeta de cartas personalizadas., Crea o actualiza una carta importada. Devuelve True si era nueva., Palabras clave de una carta (para límites de mazo). Vacío si no existe., Todas las cartas disponibles para armar mazos., construir()

### Community 68 - "Aliado"
Cohesion: 0.12
Nodes (26): Aliado, Arma, Carta, True si la carta porta la palabra clave indicada (sin tildes)., Criatura que ataca el Castillo rival y defiende el propio., Equipo que se anexa a un Aliado portador y le da fuerza extra.      Si el port, Permanente de la Línea de Apoyo con un efecto continuo.      `bono_continuo` d, Totem (+18 more)

### Community 69 - "Data Model — Motor de ejecución de habilidades MyL (Phase 1)"
Cohesion: 0.14
Nodes (13): Aliado (Carta), Arma (Carta), Carta (base), Coste (nuevo), Data Model — Motor de ejecución de habilidades MyL (Phase 1), Disparadores (enum), Habilidad, Objetivo (enum) (+5 more)

### Community 71 - "test_palabras_clave.py"
Cohesion: 0.28
Nodes (4): limite_copias(), Máximo de copias permitido en el mazo. None = sin límite.      'mercenario' (y, validar(), TestLimitesDeMazo

### Community 72 - "Research — Motor de ejecución de habilidades MyL (Phase 0)"
Cohesion: 0.20
Nodes (9): R1. Forma del modelo de carta (Armas sin fuerza, Aliados de fuerza 0), R2. Representación de habilidades como datos, R3. Palabras clave nuevas y dónde se aplican, R4. Costes de habilidad y "réplica", R5. Familias de efecto a implementar, R6. Marca de jugabilidad y reporte de cobertura, R7. Conservar el texto de reglas original, R8. Compatibilidad con cartas de diseño propio existentes (+1 more)

### Community 74 - "Quickstart — Validar el motor de habilidades MyL"
Cohesion: 0.22
Nodes (8): Prerrequisitos, Quickstart — Validar el motor de habilidades MyL, Tras validar, Validación integral — Partida y suite completa (SC-005, SC-006), Validación P1 — El modelo acepta las cartas VK (SC-001), Validación P2 — Palabras clave con efecto observable (SC-002), Validación P3 — Habilidades disparadas, activadas y costes (SC-003), Validación P4 — Importación jugable con degradación (SC-004)

### Community 76 - "Habilidad"
Cohesion: 0.31
Nodes (5): Habilidad, Efecto vacío para habilidades que el motor resuelve de forma especial., sin_efecto(), TestBarrera, TestInmunidad

### Community 77 - "Contrato — Vocabulario de habilidades como datos"
Cohesion: 0.29
Nodes (6): Catálogo de efectos, Compatibilidad, Contrato — Vocabulario de habilidades como datos, Entrada, Reglas de error, Salida (dict)

### Community 78 - "exportar"
Cohesion: 0.60
Nodes (5): exportar(), _leer_filas(), main(), Path, Escribe un `.xlsx` con solo las columnas del importador.

### Community 80 - "Contrato — Reporte de cobertura del importador"
Cohesion: 0.40
Nodes (4): Contrato — Reporte de cobertura del importador, Criterios de aceptación del contrato, Estructura de `Reporte`, Formato de `resumen()`

### Community 82 - "tablero.py"
Cohesion: 0.22
Nodes (6): Interfaz gráfica del juego con pygame., PartidaAbandonada, Campo de juego: la escena de partida y el controlador gráfico.  El motor corre, Solicitud, Widgets simples para pygame: botones y campos de texto., Exception

## Knowledge Gaps
- **332 isolated node(s):** `check-prerequisites.sh script`, `common.sh script`, `create-new-feature.sh script`, `setup-plan.sh script`, `setup-tasks.sh script` (+327 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Coleccion` connect `Coleccion` to `User Scenarios & Testing *(mandatory)*`, `Coleccion`, `test_guerra_e_importador.py`, `Aliado`, `Jugador`, `TestImportador`, `test_palabras_clave.py`, `User Scenarios & Testing *(mandatory)*`, `ImportacionVKSinRechazos`, `app.py`, `TestColeccion`, `Habilidad`, `EscenaMazos`, `TestExportarParaImportador`, `test_guerra_e_importador.py`, `TestImportadorAceptaPlantilla`, `test_juego.py`, `Cómo jugar`?**
  _High betweenness centrality (0.075) - this node is a cross-community bridge._
- **Why does `Aliado` connect `Aliado` to `Aliado`, `Coleccion`, `Jugador`, `ControladorIA`, `ControladorGrafico`, `Cómo jugar`, `User Scenarios & Testing *(mandatory)*`, `README.md`, `User Scenarios & Testing *(mandatory)*`, `EscenaMenu`, `EscenaMazos`, `Carta`, `test_guerra_e_importador.py`, `cartas.py`, `test_guerra_e_importador.py`, `Coleccion`, `test_palabras_clave.py`, `ImportacionVKSinRechazos`, `Habilidad`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Why does `Carta` connect `Aliado` to `User Scenarios & Testing *(mandatory)*`, `test_guerra_e_importador.py`, `Coleccion`, `Coleccion`, `ControladorIA`, `Jugador`, `User Scenarios & Testing *(mandatory)*`, `test_palabras_clave.py`, `Habilidad`, `EscenaMazos`, `Carta`, `test_guerra_e_importador.py`, `cartas.py`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Are the 29 inferred relationships involving `Jugador` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Jugador` has 29 INFERRED edges - model-reasoned connections that need verification._
- **Are the 31 inferred relationships involving `Motor` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Motor` has 31 INFERRED edges - model-reasoned connections that need verification._
- **Are the 22 inferred relationships involving `Aliado` (e.g. with `Coleccion` and `ControladorHumano`) actually correct?**
  _`Aliado` has 22 INFERRED edges - model-reasoned connections that need verification._
- **Are the 19 inferred relationships involving `Carta` (e.g. with `Coleccion` and `ControladorHumano`) actually correct?**
  _`Carta` has 19 INFERRED edges - model-reasoned connections that need verification._