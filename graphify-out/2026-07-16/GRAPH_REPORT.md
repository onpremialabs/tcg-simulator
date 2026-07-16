# Graph Report - criatures_tcg  (2026-07-15)

## Corpus Check
- 76 files · ~150,718 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 922 nodes · 1858 edges · 64 communities (50 shown, 14 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 214 edges (avg confidence: 0.52)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5832a2d7`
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
- escenas.py
- ControladorGrafico
- EscenaArbol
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

## God Nodes (most connected - your core abstractions)
1. `Jugador` - 79 edges
2. `Motor` - 71 edges
3. `Carta` - 69 edges
4. `Aliado` - 68 edges
5. `Coleccion` - 67 edges
6. `ControladorIA` - 51 edges
7. `crear_mazo_basico()` - 40 edges
8. `EscenaPartida` - 37 edges
9. `crear_oro()` - 31 edges
10. `GestorMazos` - 29 edges

## Surprising Connections (you probably didn't know these)
- `TestArmasYTotems` --uses--> `Perfil`  [INFERRED]
  tests/test_juego.py → criatures_tcg/arbol_habilidades.py
- `TestCastilloEsElMazo` --uses--> `Perfil`  [INFERRED]
  tests/test_juego.py → criatures_tcg/arbol_habilidades.py
- `TestCombatePorLineas` --uses--> `Perfil`  [INFERRED]
  tests/test_juego.py → criatures_tcg/arbol_habilidades.py
- `TestHabilidades` --uses--> `Perfil`  [INFERRED]
  tests/test_juego.py → criatures_tcg/arbol_habilidades.py
- `TestOroYZonas` --uses--> `Perfil`  [INFERRED]
  tests/test_juego.py → criatures_tcg/arbol_habilidades.py

## Import Cycles
- 1-file cycle: `criatures_tcg/__main__.py -> criatures_tcg/__main__.py`

## Communities (64 total, 14 thin omitted)

### Community 0 - "EscenaPartida"
Cohesion: 0.13
Nodes (8): EscenaPartida, (jugador, solicitud) del controlador gráfico con una petición pendiente., Dibuja cartas dentro de un rectángulo y devuelve (rect, carta) por cada una., Una línea del campo (Ataque/Defensa/Apoyo), como en la Arena de Juego., Un slot de zona de la columna izquierda (Mazo, Oros, Cementerio...)., La mitad de un jugador: columna de zonas + las tres líneas.          `espejada`, Visor de las zonas públicas: Cementerio, Remoción y Destierro.          El Casti, Panel ampliado de la carta bajo el cursor (mano, líneas o cementerio).

### Community 1 - "Aliado"
Cohesion: 0.06
Nodes (53): Arma, crear_oro(), Definición de los tipos de carta del juego (reglas oficiales)., Equipo que se anexa a un Aliado portador y le da fuerza extra.      Si el portad, Permanente de la Línea de Apoyo con un efecto continuo.      `bono_continuo` des, Totem, Colección de cartas: las base del juego más las personalizadas del jugador.  Las, Controladores: deciden las acciones de un jugador (humano por consola o IA). (+45 more)

### Community 2 - "Coleccion"
Cohesion: 0.05
Nodes (19): Coleccion, Path, PNGs subidos a la carpeta de cartas personalizadas., Crea o actualiza una carta importada. Devuelve True si era nueva., Palabras clave de una carta (para límites de mazo). Vacío si no existe., Todas las cartas disponibles para armar mazos., construir(), conteo_mazo_basico() (+11 more)

### Community 3 - "Jugador"
Cohesion: 0.06
Nodes (28): Nodo, Perfil, Path, Árbol de habilidades con progresión persistente entre partidas.  Tres ramas — Gu, es_anulacion(), Jugador, Envía las primeras cartas del Castillo al Cementerio (daño)., Todos los aliados en juego (Defensa + Ataque). (+20 more)

### Community 5 - "habilidades.py"
Cohesion: 0.11
Nodes (15): destierra_aliado_debil(), destruye_aliado_debil(), gana_fuerza_propia(), impide_bloqueos(), modifica_fuerza(), Sistema de habilidades: efectos con disparadores.  Cada habilidad tiene un dispa, Envía el objetivo a la Remoción si su fuerza no supera el límite.      A diferen, Envía el objetivo al Destierro (exilio casi irrecuperable) si su     fuerza no s (+7 more)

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
Cohesion: 0.13
Nodes (25): cargar_imagen(), dibujar_carta(), dibujar_carta_grande(), dibujar_dorso(), dibujar_pila_oro(), _envolver_texto(), fuente(), Rect (+17 more)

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
Cohesion: 0.07
Nodes (22): _buscar_planilla(), importar(), _leer_planilla(), main(), normalizar(), Path, Importador de cartas: planilla Excel/CSV + imágenes PNG/JPG en `cartas/`.  Flujo, El Trauco Negro' → 'el-trauco-negro' (para casar con nombres de archivo). (+14 more)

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
Cohesion: 0.19
Nodes (9): dana_castillo_rival(), Habilidad, Efecto vacío para habilidades que el motor resuelve de forma especial., sin_efecto(), GuionRelampago, Pruebas de las palabras clave del motor: exhumar, relámpago, inmunidad, única, r, IA que juega una carta relámpago concreta cuando se le ofrece prioridad., TestInmunidad (+1 more)

### Community 33 - "README.md"
Cohesion: 0.20
Nodes (5): Rect, Boton, Rect, Selector cíclico de opciones con flechas < >., Selector

### Community 38 - "User Scenarios & Testing *(mandatory)*"
Cohesion: 0.18
Nodes (11): Aplicacion, main(), Aplicación pygame: ventana, bucle principal y estado compartido., Punto de entrada: `python -m criatures_tcg` (consola) o con `--gui` (pygame)., capturar(), clic(), generar(), Path (+3 more)

### Community 41 - "EscenaMenu"
Cohesion: 0.22
Nodes (6): Interfaz gráfica del juego con pygame., PartidaAbandonada, Campo de juego: la escena de partida y el controlador gráfico.  El motor corre e, Solicitud, Widgets simples para pygame: botones y campos de texto., Exception

### Community 42 - "escenas.py"
Cohesion: 0.16
Nodes (7): Escena, EscenaDuelo, EscenaMenu, EscenaNuevaCarta, Escenas de la interfaz: menú, mazos, nueva carta y árbol de habilidades., Cada jugador elige su mazo antes de empezar el duelo en el mismo equipo., CampoTexto

### Community 44 - "EscenaArbol"
Cohesion: 0.24
Nodes (5): EscenaArbol, EscenaMazos, Izquierda: colección (clic para añadir). Derecha: mazo (clic para quitar)., Prueba de humo de la interfaz pygame en modo headless (SDL dummy)., TestInterfazGrafica

### Community 45 - "Cómo jugar"
Cohesion: 0.08
Nodes (24): For /graphify add and --watch, For /graphify query, For the commit hook and native CLAUDE.md integration, For --update and --cluster-only, /graphify, Honesty Rules, Interpreter guard for subcommands, Part A - Structural extraction for code files (+16 more)

### Community 46 - "EscenaMazos"
Cohesion: 0.17
Nodes (7): Aliado, Criatura que ataca el Castillo rival y defiende el propio., crear_trentren_vilu(), motor_simple(), TestAbsorcion, TestExhumarYRetorno, TestFuria

### Community 47 - "Carta"
Cohesion: 0.16
Nodes (5): Carta, True si la carta porta la palabra clave indicada (sin tildes)., ControladorIA, Rival con heurísticas simples: desarrolla mesa, remata y bloquea con juicio., TestBarrera

### Community 48 - "test_guerra_e_importador.py"
Cohesion: 0.21
Nodes (8): _error(), ErrorDeVocabulario, parsear(), Vocabulario controlado de habilidades para cartas importadas.  La columna `habil, Convierte la columna `habilidad` en piezas de carta.      Devuelve {"habilidades, _sin_tildes(), TestVocabulario, TestVocabulario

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

## Knowledge Gaps
- **258 isolated node(s):** `check-prerequisites.sh script`, `common.sh script`, `create-new-feature.sh script`, `setup-plan.sh script`, `setup-tasks.sh script` (+253 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Coleccion` connect `Coleccion` to `User Scenarios & Testing *(mandatory)*`, `Aliado`, `User Scenarios & Testing *(mandatory)*`, `EscenaMazos`, `Carta`, `test_guerra_e_importador.py`, `test_juego.py`, `Cómo jugar`?**
  _High betweenness centrality (0.079) - this node is a cross-community bridge._
- **Why does `Aliado` connect `EscenaMazos` to `User Scenarios & Testing *(mandatory)*`, `Aliado`, `Coleccion`, `Jugador`, `ControladorIA`, `ControladorGrafico`, `escenas.py`, `Carta`, `test_guerra_e_importador.py`, `cartas.py`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Why does `Jugador` connect `Jugador` to `User Scenarios & Testing *(mandatory)*`, `Aliado`, `Coleccion`, `EscenaMenu`, `EscenaMazos`, `Carta`, `test_guerra_e_importador.py`, `cartas.py`, `Cómo jugar`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Are the 25 inferred relationships involving `Jugador` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Jugador` has 25 INFERRED edges - model-reasoned connections that need verification._
- **Are the 27 inferred relationships involving `Motor` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Motor` has 27 INFERRED edges - model-reasoned connections that need verification._
- **Are the 15 inferred relationships involving `Carta` (e.g. with `Coleccion` and `ControladorHumano`) actually correct?**
  _`Carta` has 15 INFERRED edges - model-reasoned connections that need verification._
- **Are the 16 inferred relationships involving `Aliado` (e.g. with `Coleccion` and `ControladorHumano`) actually correct?**
  _`Aliado` has 16 INFERRED edges - model-reasoned connections that need verification._