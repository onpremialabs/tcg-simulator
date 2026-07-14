# Graph Report - criatures_tcg  (2026-07-14)

## Corpus Check
- 61 files · ~52,254 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 734 nodes · 1453 edges · 41 communities (34 shown, 7 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 129 edges (avg confidence: 0.52)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `157e40cc`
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

## God Nodes (most connected - your core abstractions)
1. `Jugador` - 60 edges
2. `Motor` - 52 edges
3. `Carta` - 48 edges
4. `Aliado` - 48 edges
5. `Coleccion` - 47 edges
6. `crear_mazo_basico()` - 40 edges
7. `ControladorIA` - 38 edges
8. `EscenaPartida` - 34 edges
9. `GestorMazos` - 28 edges
10. `motor_simple()` - 26 edges

## Surprising Connections (you probably didn't know these)
- `TestPartidaCompleta` --uses--> `Perfil`  [INFERRED]
  tests/test_juego.py → criatures_tcg/arbol_habilidades.py
- `ControladorGuion` --uses--> `Coleccion`  [INFERRED]
  tests/test_guerra_e_importador.py → criatures_tcg/coleccion.py
- `TestAnulacion` --uses--> `Coleccion`  [INFERRED]
  tests/test_guerra_e_importador.py → criatures_tcg/coleccion.py
- `TestGuerraDeTalismanes` --uses--> `Coleccion`  [INFERRED]
  tests/test_guerra_e_importador.py → criatures_tcg/coleccion.py
- `TestImportador` --uses--> `Coleccion`  [INFERRED]
  tests/test_guerra_e_importador.py → criatures_tcg/coleccion.py

## Import Cycles
- 1-file cycle: `criatures_tcg/__main__.py -> criatures_tcg/__main__.py`

## Communities (41 total, 7 thin omitted)

### Community 0 - "EscenaPartida"
Cohesion: 0.05
Nodes (33): Nodo, Árbol de habilidades con progresión persistente entre partidas.  Tres ramas — Gu, Aplicacion, main(), Aplicación pygame: ventana, bucle principal y estado compartido., Escena, EscenaArbol, EscenaDuelo (+25 more)

### Community 1 - "Aliado"
Cohesion: 0.06
Nodes (24): Perfil, Path, crear_oro(), ControladorIA, Rival con heurísticas simples: desarrolla mesa, remata y bloquea con juicio., crear_caicai_vilu(), crear_colocolo(), crear_cuchillo_machi() (+16 more)

### Community 2 - "Coleccion"
Cohesion: 0.07
Nodes (12): Coleccion, Path, PNGs subidos a la carpeta de cartas personalizadas., Crea o actualiza una carta importada. Devuelve True si era nueva., Todas las cartas disponibles para armar mazos., conteo_mazo_basico(), GestorMazos, Path (+4 more)

### Community 3 - "Jugador"
Cohesion: 0.09
Nodes (19): es_anulacion(), Jugador, Todos los aliados en juego (Defensa + Ataque)., Oro inicial a la Reserva, barajar y robar la mano inicial., Devuelve la mano al Castillo y roba una mano con una carta menos., Envía las primeras cartas del Castillo al Cementerio (daño)., jugar_duelo_local(), jugar_partida() (+11 more)

### Community 4 - "ControladorIA"
Cohesion: 0.07
Nodes (43): Aliado, Arma, Carta, Definición de los tipos de carta del juego (reglas oficiales)., Criatura que ataca el Castillo rival y defiende el propio., Equipo que se anexa a un Aliado portador y le da fuerza extra.      Si el portad, Permanente de la Línea de Apoyo con un efecto continuo.      `bono_continuo` des, Totem (+35 more)

### Community 5 - "habilidades.py"
Cohesion: 0.11
Nodes (14): destruye_aliado_debil(), gana_fuerza_propia(), Habilidad, impide_bloqueos(), modifica_fuerza(), Sistema de habilidades: efectos con disparadores.  Cada habilidad tiene un dispa, Este turno, el rival no puede declarar bloqueadores., Efecto vacío para habilidades que el motor resuelve de forma especial. (+6 more)

### Community 6 - "Criatures TCG — Mitos del Sur"
Cohesion: 0.11
Nodes (19): Campo de juego (pygame), Cartas personalizadas con PNG, Construcción de mazos, Criatures TCG — Mitos del Sur, Cómo jugar, Demo HTML, Desarrollo guiado por especificaciones (Spec Kit), Duelo local (2 jugadores) (+11 more)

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
Cohesion: 0.10
Nodes (18): cargar_imagen(), dibujar_carta(), dibujar_carta_grande(), _envolver_texto(), fuente(), Rect, Utilidades de dibujo: colores, fuentes, y el render de una carta., Panel de inspección: la carta ampliada con su arte y el texto completo.      Se (+10 more)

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
Cohesion: 0.25
Nodes (7): Assumptions, Feature Specification: Importación de cartas desde Excel con imágenes, Functional Requirements, Key Entities, Measurable Outcomes, Requirements *(mandatory)*, Success Criteria *(mandatory)*

### Community 25 - "SKILL.md"
Cohesion: 0.29
Nodes (6): Completion Report, Done When, Mandatory Post-Execution Hooks, Outline, Pre-Execution Checks, User Input

### Community 26 - "SKILL.md"
Cohesion: 0.29
Nodes (6): Completion Report, Done When, Mandatory Post-Execution Hooks, Outline, Pre-Execution Checks, User Input

### Community 27 - "Cómo jugar"
Cohesion: 0.11
Nodes (19): _buscar_planilla(), importar(), _leer_planilla(), main(), normalizar(), Path, Importador de cartas: planilla Excel/CSV + imágenes PNG/JPG en `cartas/`.  Flujo, El Trauco Negro' → 'el-trauco-negro' (para casar con nombres de archivo). (+11 more)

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
Cohesion: 0.40
Nodes (5): Edge Cases, User Scenarios & Testing *(mandatory)*, User Story 1 - Importar una tabla de cartas (Priority: P1), User Story 2 - Mapear imágenes PNG/JPG a las cartas (Priority: P1), User Story 3 - Reporte de validación y actualización incremental (Priority: P2)

### Community 33 - "README.md"
Cohesion: 0.29
Nodes (7): Edge Cases, User Scenarios & Testing *(mandatory)*, User Story 1 - El Castillo es el mazo (Priority: P1), User Story 2 - Zonas y combate por líneas (Priority: P1), User Story 3 - Armas anexadas y Tótems (Priority: P2), User Story 4 - Razas y sinergias (Priority: P2), User Story 5 - Guerra de Talismanes y Anulación (Priority: P3)

### Community 38 - "User Scenarios & Testing *(mandatory)*"
Cohesion: 0.40
Nodes (5): Edge Cases, User Scenarios & Testing *(mandatory)*, User Story 1 - Ver la carta en grande al interactuar (Priority: P1), User Story 2 - Arte en miniatura en todas las zonas (Priority: P2), User Story 3 - Inspección desde el cementerio y zonas informativas (Priority: P3)

## Knowledge Gaps
- **211 isolated node(s):** `check-prerequisites.sh script`, `common.sh script`, `create-new-feature.sh script`, `setup-plan.sh script`, `setup-tasks.sh script` (+206 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Coleccion` connect `Coleccion` to `EscenaPartida`, `Aliado`, `Cómo jugar`, `ControladorIA`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Why does `Aliado` connect `ControladorIA` to `EscenaPartida`, `Aliado`, `Coleccion`, `Jugador`, `ControladorGrafico`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Why does `Jugador` connect `Jugador` to `Aliado`, `ControladorGrafico`, `Cómo jugar`, `ControladorIA`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Are the 15 inferred relationships involving `Jugador` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Jugador` has 15 INFERRED edges - model-reasoned connections that need verification._
- **Are the 17 inferred relationships involving `Motor` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Motor` has 17 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `Carta` (e.g. with `Coleccion` and `ControladorHumano`) actually correct?**
  _`Carta` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Are the 7 inferred relationships involving `Aliado` (e.g. with `Coleccion` and `ControladorHumano`) actually correct?**
  _`Aliado` has 7 INFERRED edges - model-reasoned connections that need verification._