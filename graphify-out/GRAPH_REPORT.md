# Graph Report - criatures_tcg  (2026-07-20)

## Corpus Check
- 106 files · ~5,518,137 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1322 nodes · 2700 edges · 89 communities (74 shown, 15 thin omitted)
- Extraction: 86% EXTRACTED · 14% INFERRED · 0% AMBIGUOUS · INFERRED: 372 edges (avg confidence: 0.52)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `57d9e714`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- EscenaPartida
- parsear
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
- TestEscribirPlantilla
- README.md
- check-prerequisites.sh
- setup-plan.sh
- setup-tasks.sh
- tasks.md
- exportar
- tasks.md
- tasks.md
- EscenaMenu
- plantilla_cartas_f8f3fec2.md
- ControladorHumano
- Boton
- Cómo jugar
- EscenaMazos
- ControladorGrafico
- escenas.py
- motor_simple
- Implementation Plan: Textos de cartas VK ejecutables
- graphify reference: extra exports and benchmark
- User Scenarios & Testing *(mandatory)*
- graphify reference: query, path, explain
- Criatures TCG — guía para agentes
- test_palabras_clave.py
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
- TestInmunidad
- Data Model — Motor de ejecución de habilidades MyL (Phase 1)
- tablero.py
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
- TestExportarParaImportador
- motor_simple
- .jugar_carta
- test_textos_vk.py
- Tasks: Textos de cartas VK ejecutables
- TestInmunidad

## God Nodes (most connected - your core abstractions)
1. `Jugador` - 121 edges
2. `Motor` - 115 edges
3. `Aliado` - 106 edges
4. `Carta` - 102 edges
5. `ControladorIA` - 92 edges
6. `Coleccion` - 82 edges
7. `crear_oro()` - 54 edges
8. `EscenaPartida` - 46 edges
9. `GestorMazos` - 33 edges
10. `ErrorDeVocabulario` - 27 edges

## Surprising Connections (you probably didn't know these)
- `TestActivadasDesdeZonas` --uses--> `Carta`  [INFERRED]
  tests/test_cancelar.py → criatures_tcg/cartas.py
- `TestCancelarAlEntrar` --uses--> `Carta`  [INFERRED]
  tests/test_cancelar.py → criatures_tcg/cartas.py
- `TestCancelarEnJuego` --uses--> `Carta`  [INFERRED]
  tests/test_cancelar.py → criatures_tcg/cartas.py
- `TestJuicioIA` --uses--> `Carta`  [INFERRED]
  tests/test_cancelar.py → criatures_tcg/cartas.py
- `TestVocabularioCancelar` --uses--> `Carta`  [INFERRED]
  tests/test_cancelar.py → criatures_tcg/cartas.py

## Import Cycles
- 1-file cycle: `criatures_tcg/__main__.py -> criatures_tcg/__main__.py`

## Communities (89 total, 15 thin omitted)

### Community 0 - "EscenaPartida"
Cohesion: 0.09
Nodes (13): EscenaPartida, (jugador, solicitud) del controlador gráfico con una petición pendiente., Registra el Oro elegido por el chooser actual y pasa el turno., Cierra el pregame y arranca el hilo del motor con `activo` de partida., Auto-elige el Oro inicial de ambos y arranca el motor (para pruebas/humo)., El rival IA pone un Oro en su Reserva. Devuelve el Oro elegido o None., Dibuja cartas dentro de un rectángulo y devuelve (rect, carta) por cada una., Una línea del campo (Ataque/Defensa/Apoyo), como en la Arena de Juego. (+5 more)

### Community 1 - "parsear"
Cohesion: 0.07
Nodes (27): Content Quality, Feature Readiness, Notes, Requirement Completeness, Specification Quality Checklist: Motor de creación de juegos TCG, Complexity Tracking, Constitution Check, Documentation (this feature) (+19 more)

### Community 2 - "Coleccion"
Cohesion: 0.17
Nodes (3): GestorMazos, Path, TestMazos

### Community 3 - "Jugador"
Cohesion: 0.19
Nodes (10): Permanente de la Línea de Apoyo con un efecto continuo.      `bono_continuo` des, Totem, carta_cancelar(), motor_simple(), Pruebas de la Cancelación: apagar los efectos de cartas que entran en juego o qu, TestActivadasDesdeZonas, TestCancelarAlEntrar, TestCancelarEnJuego (+2 more)

### Community 4 - "ControladorIA"
Cohesion: 0.12
Nodes (7): motor_simple(), Pruebas del juicio de la IA: etiquetas de efectos, habilidades activadas, presup, talisman(), TestActivadas, TestAnulacion, TestRelampagos, TestValeLaPena

### Community 5 - "habilidades.py"
Cohesion: 0.11
Nodes (26): cancela_efectos(), destierra_aliado_debil(), destierra_objetivo(), destruye_aliado_debil(), destruye_objetivo(), _etiquetar(), gana_fuerza_propia(), impide_bloqueos() (+18 more)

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
Cohesion: 0.14
Nodes (24): cargar_imagen(), dibujar_carta(), dibujar_carta_grande(), dibujar_dorso(), dibujar_pila_oro(), _envolver_texto(), fuente(), Rect (+16 more)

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
Cohesion: 0.08
Nodes (17): _buscar_planilla(), importar(), _leer_planilla(), main(), normalizar(), Path, Importador de cartas: planilla Excel/CSV + imágenes PNG/JPG en `cartas/`.  Flujo, El Trauco Negro' → 'el-trauco-negro' (para casar con nombres de archivo). (+9 more)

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
Cohesion: 0.15
Nodes (12): Aplicacion, main(), Aplicación pygame: ventana, bucle principal y estado compartido., Cambia el juego activo y recarga su colección y sus mazos., Punto de entrada: `python -m criatures_tcg` (consola) o con `--gui` (pygame)., capturar(), clic(), generar() (+4 more)

### Community 38 - "exportar"
Cohesion: 0.15
Nodes (9): EscenaDuelo, EscenaMazos, EscenaMenu, EscenaSeleccionJuego, Cada jugador elige su mazo antes de empezar el duelo en el mismo equipo., Izquierda: colección (clic para añadir). Derecha: mazo (clic para quitar)., Elige con qué juego jugar entre los registrados en `juegos/`., Prueba de humo de la interfaz pygame en modo headless (SDL dummy). (+1 more)

### Community 41 - "EscenaMenu"
Cohesion: 0.22
Nodes (9): 1. Crea la carpeta del juego, 2. Escribe el manifiesto `juego.json`, 3. Añade tus cartas, 4. Juega, 5. Validación y errores, Crear un juego con el Motor TCG, Efectos disponibles, Palabras clave disponibles (+1 more)

### Community 43 - "ControladorHumano"
Cohesion: 0.23
Nodes (6): Path, Descubre las definiciones de `juegos/` y reporta las inválidas.      Un manifies, RegistroJuegos, Path, TestParidadMitosDelSur, TestRegistro

### Community 44 - "Boton"
Cohesion: 0.11
Nodes (10): Escena, Rect, Escenas de la interfaz: menú, duelo local y constructor de mazos., Interfaz gráfica del juego con pygame., Boton, CampoTexto, Rect, Widgets simples para pygame: botones y campos de texto. (+2 more)

### Community 45 - "Cómo jugar"
Cohesion: 0.08
Nodes (24): For /graphify add and --watch, For /graphify query, For the commit hook and native CLAUDE.md integration, For --update and --cluster-only, /graphify, Honesty Rules, Interpreter guard for subcommands, Part A - Structural extraction for code files (+16 more)

### Community 46 - "EscenaMazos"
Cohesion: 0.07
Nodes (21): Criatures TCG — juego de cartas por turnos inspirado en la mitología chilena., _error(), ErrorDeVocabulario, extraer_de_texto(), _extraer_palabras_iniciales(), _numero(), parsear(), parsear_tolerante() (+13 more)

### Community 47 - "ControladorGrafico"
Cohesion: 0.11
Nodes (9): Jugador, Envía las primeras cartas del Castillo al Cementerio (daño)., Oro inicial a la Reserva, barajar y robar la mano inicial., Devuelve la mano al Castillo y roba una mano con una carta menos., Saca un aliado del juego SIN que muera (no dispara 'al morir').          Sus arm, Mapa nombre → lista de zona, para mover cartas de forma genérica., Mueve una carta a otra zona del mismo jugador. Base para los efectos         de, TestEtiquetasDeEfectos (+1 more)

### Community 48 - "escenas.py"
Cohesion: 0.29
Nodes (6): Phase 0 — Contrato de definición de juego, Phase 1 — Núcleo parametrizado (US1, paridad), Phase 2 — Segundo juego solo con datos (US2), Phase 3 — Selección y persistencia por juego (US3), Phase 4 — Gobernanza (US4), Tasks: Motor de creación de juegos TCG

### Community 49 - "motor_simple"
Cohesion: 0.18
Nodes (6): Aliado, Criatura que ataca el Castillo rival y defiende el propio., Todos los aliados en juego (Defensa + Ataque)., TestBloqueosConAbsorcion, TestAbsorcion, TestFuria

### Community 50 - "Implementation Plan: Textos de cartas VK ejecutables"
Cohesion: 0.07
Nodes (24): Content Quality, Feature Readiness, Notes, Requirement Completeness, Specification Quality Checklist: Textos de cartas VK ejecutables, Complexity Tracking, Constitution Check, Fases del plan (+16 more)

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

### Community 55 - "test_palabras_clave.py"
Cohesion: 0.15
Nodes (12): dana_castillo_rival(), Habilidad, _aliado_activada(), GuionRelampago, motor_simple(), Pruebas de las palabras clave del motor: exhumar, relámpago, inmunidad, única, r, IA que juega una carta relámpago concreta cuando se le ofrece prioridad., TestActivada (+4 more)

### Community 56 - "TestArbolHabilidades"
Cohesion: 0.22
Nodes (9): Campo de juego (pygame), Cartas personalizadas con PNG, Construcción de mazos, Crear tu propio juego, Demo HTML, Duelo local (2 jugadores), Importar tus cartas desde Excel (carpeta `cartas/`), Partida demo en texto (cartas VK con habilidades activas) (+1 more)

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
Cohesion: 0.07
Nodes (39): Arma, crear_oro(), Definición de los tipos de carta del juego (reglas oficiales)., Equipo que se anexa a un Aliado portador y le da fuerza extra.      Si el portad, La carta de recurso base. Su nombre lo fija la definición del juego     (en Mito, crear_alicanto(), crear_caicai_vilu(), crear_camahueto() (+31 more)

### Community 67 - "Coleccion"
Cohesion: 0.07
Nodes (24): Counter, Coleccion, Colección de cartas: el Oro base más las cartas importadas del set oficial.  Las, Palabras clave de una carta (para límites de mazo). Vacío si no existe., Todas las cartas para armar mazos: el recurso base + las importadas.      La car, construir(), limite_copias(), Construcción y persistencia de mazos.  Un mazo se guarda como un conteo {nombre (+16 more)

### Community 68 - "TestInmunidad"
Cohesion: 0.60
Nodes (5): exportar(), _leer_filas(), main(), Path, Escribe un `.xlsx` con solo las columnas del importador.

### Community 69 - "Data Model — Motor de ejecución de habilidades MyL (Phase 1)"
Cohesion: 0.14
Nodes (13): Aliado (Carta), Arma (Carta), Carta (base), Coste (nuevo), Data Model — Motor de ejecución de habilidades MyL (Phase 1), Disparadores (enum), Habilidad, Objetivo (enum) (+5 more)

### Community 70 - "tablero.py"
Cohesion: 0.15
Nodes (3): ControladorIA, ¿El efecto lograría algo en el estado actual de la partida?          Razona sobr, Rival con heurísticas simples: desarrolla mesa, remata y bloquea con juicio.

### Community 71 - "test_palabras_clave.py"
Cohesion: 0.20
Nodes (15): elegir_juego(), _elegir_mazo(), jugar_duelo_local(), jugar_partida(), main(), Punto de entrada de consola: menú principal del juego.  Los mazos se arman con l, Elige el juego a jugar. Si solo hay uno, entra directo., Pide al usuario un mazo válido del juego activo. None si no hay ninguno. (+7 more)

### Community 72 - "Research — Motor de ejecución de habilidades MyL (Phase 0)"
Cohesion: 0.20
Nodes (9): R1. Forma del modelo de carta (Armas sin fuerza, Aliados de fuerza 0), R2. Representación de habilidades como datos, R3. Palabras clave nuevas y dónde se aplican, R4. Costes de habilidad y "réplica", R5. Familias de efecto a implementar, R6. Marca de jugabilidad y reporte de cobertura, R7. Conservar el texto de reglas original, R8. Compatibilidad con cartas de diseño propio existentes (+1 more)

### Community 73 - "Motor"
Cohesion: 0.21
Nodes (5): Motor, Cancela los efectos de una carta en juego: habilidades, palabras         clave y, Ofrece al rival Cancelar los efectos del permanente que entra.          A difere, Tabla oficial: la diferencia de fuerzas daña el Castillo defensor., Fuerza base + armas anexadas + tótems propios (por raza).

### Community 74 - "Quickstart — Validar el motor de habilidades MyL"
Cohesion: 0.22
Nodes (8): Prerrequisitos, Quickstart — Validar el motor de habilidades MyL, Tras validar, Validación integral — Partida y suite completa (SC-005, SC-006), Validación P1 — El modelo acepta las cartas VK (SC-001), Validación P2 — Palabras clave con efecto observable (SC-002), Validación P3 — Habilidades disparadas, activadas y costes (SC-003), Validación P4 — Importación jugable con degradación (SC-004)

### Community 75 - "cartas.py"
Cohesion: 0.22
Nodes (4): _armar_mazo(), Mazo válido para el juego: recurso hasta ~40% y el resto repartido., FR-010: cada juego del repositorio carga y se juega de punta a punta., TestJuegosRegistrados

### Community 76 - "ControladorHumano"
Cohesion: 0.14
Nodes (5): Carta, True si la carta porta la palabra clave indicada (sin tildes)., ControladorHumano, Controladores: deciden las acciones de un jugador (humano por consola o IA)., Pide las decisiones por consola.

### Community 77 - "Contrato — Vocabulario de habilidades como datos"
Cohesion: 0.29
Nodes (6): Catálogo de efectos, Compatibilidad, Contrato — Vocabulario de habilidades como datos, Entrada, Reglas de error, Salida (dict)

### Community 78 - "ControladorGrafico"
Cohesion: 0.16
Nodes (5): ControladorGrafico, PartidaAbandonada, Campo de juego: la escena de partida y el controlador gráfico.  El motor corre e, Solicitud, Exception

### Community 80 - "Contrato — Reporte de cobertura del importador"
Cohesion: 0.40
Nodes (4): Contrato — Reporte de cobertura del importador, Criterios de aceptación del contrato, Estructura de `Reporte`, Formato de `resumen()`

### Community 81 - "main.py"
Cohesion: 0.15
Nodes (13): DefinicionJuego, _error(), ErrorDeManifiesto, ValueError, Definiciones de juego: el núcleo no conoce ningún juego concreto.  Un juego se d, Manifiesto inválido. El mensaje siempre nombra juego, campo y motivo., Los parámetros de reglas de un juego, como datos validados., Valida un manifiesto y devuelve su DefinicionJuego.      Todo error indica juego (+5 more)

### Community 82 - ".rival"
Cohesion: 0.14
Nodes (8): coste_activada(), Oros que cuesta disparar una habilidad ACTIVADA (suma de sus `costes`)., ¿La carta tiene efectos que una Cancelación pueda apagar?, Ventana de prioridad para cartas 'relámpago' (interrupción total).          Ambo, (fuente, habilidad) con habilidad ACTIVADA pagable, como en una         partida, Dispara una habilidad ACTIVADA pagando su coste en Oros. True si se activó., Ventana de prioridad para habilidades ACTIVADA (interrupción total).          Es, Deja que el jugador activo confirme el inicio de la fase.          Solo bloquea

### Community 85 - ".jugar_carta"
Cohesion: 0.26
Nodes (5): es_anulacion(), Cartas jugables ahora FUERA de la mano: (carta, zona).          'exhumar' habili, Ofrece al rival anular la carta recién jugada. True si fue anulada., Ventana alternada de Talismanes; comienza el defensor., (carta, zona) con 'relámpago' que el jugador puede jugar ahora.

### Community 86 - "test_textos_vk.py"
Cohesion: 0.17
Nodes (7): es_cancelacion(), True si la carta porta un efecto 'cancelar' (Cancelación de efectos)., Motor de la partida según las reglas oficiales.  Estructura del turno (formato C, motor_simple(), Pruebas del extractor de patrones de los textos oficiales del set VK y de los ef, TestEfectoEnPartida, TestEfectosNuevos

### Community 87 - "Tasks: Textos de cartas VK ejecutables"
Cohesion: 0.29
Nodes (6): Phase 0 — Efectos que faltan, Phase 1 — Extractor de patrones, Phase 2 — Integración de estado, Phase 3 — IA, Phase 4 — Verificación, Tasks: Textos de cartas VK ejecutables

### Community 88 - "TestInmunidad"
Cohesion: 0.47
Nodes (3): Efecto vacío para habilidades que el motor resuelve de forma especial., sin_efecto(), TestInmunidad

## Knowledge Gaps
- **389 isolated node(s):** `check-prerequisites.sh script`, `common.sh script`, `create-new-feature.sh script`, `setup-plan.sh script`, `setup-tasks.sh script` (+384 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Coleccion` connect `Coleccion` to `TestEscribirPlantilla`, `test_guerra_e_importador.py`, `Jugador`, `Coleccion`, `test_palabras_clave.py`, `cartas.py`, `ControladorHumano`, `ControladorHumano`, `EscenaMazos`, `ImportacionVKSinRechazos`, `ControladorGrafico`, `motor_simple`, `main.py`, `TestExportarParaImportador`, `motor_simple`, `test_palabras_clave.py`, `TestInmunidad`, `Cómo jugar`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **Why does `Aliado` connect `motor_simple` to `test_guerra_e_importador.py`, `Coleccion`, `Jugador`, `ControladorIA`, `tablero.py`, `Motor`, `ControladorGrafico`, `ControladorHumano`, `EscenaMazos`, `ControladorGrafico`, `ImportacionVKSinRechazos`, `main.py`, `motor_simple`, `test_textos_vk.py`, `test_palabras_clave.py`, `TestInmunidad`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Why does `Jugador` connect `ControladorGrafico` to `Jugador`, `ControladorIA`, `Cómo jugar`, `ControladorHumano`, `EscenaMazos`, `motor_simple`, `test_palabras_clave.py`, `test_guerra_e_importador.py`, `Coleccion`, `test_palabras_clave.py`, `Motor`, `cartas.py`, `ControladorHumano`, `ControladorGrafico`, `main.py`, `.rival`, `motor_simple`, `.jugar_carta`, `test_textos_vk.py`, `TestInmunidad`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Are the 49 inferred relationships involving `Jugador` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Jugador` has 49 INFERRED edges - model-reasoned connections that need verification._
- **Are the 51 inferred relationships involving `Motor` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Motor` has 51 INFERRED edges - model-reasoned connections that need verification._
- **Are the 41 inferred relationships involving `Aliado` (e.g. with `Coleccion` and `ControladorHumano`) actually correct?**
  _`Aliado` has 41 INFERRED edges - model-reasoned connections that need verification._
- **Are the 35 inferred relationships involving `Carta` (e.g. with `Coleccion` and `ControladorHumano`) actually correct?**
  _`Carta` has 35 INFERRED edges - model-reasoned connections that need verification._