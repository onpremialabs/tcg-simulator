# Graph Report - criatures_tcg  (2026-07-14)

## Corpus Check
- 56 files · ~48,160 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 652 nodes · 1205 edges · 38 communities (33 shown, 5 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 92 edges (avg confidence: 0.52)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ea1c6595`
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
- check-prerequisites.sh
- setup-plan.sh
- setup-tasks.sh
- tasks.md

## God Nodes (most connected - your core abstractions)
1. `Jugador` - 51 edges
2. `Aliado` - 46 edges
3. `Motor` - 43 edges
4. `Carta` - 41 edges
5. `crear_mazo_basico()` - 39 edges
6. `EscenaPartida` - 32 edges
7. `Coleccion` - 30 edges
8. `ControladorIA` - 29 edges
9. `motor_simple()` - 26 edges
10. `EscenaMenu` - 24 edges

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

## Communities (38 total, 5 thin omitted)

### Community 0 - "EscenaPartida"
Cohesion: 0.05
Nodes (41): Aplicacion, main(), Aplicación pygame: ventana, bucle principal y estado compartido., cargar_imagen(), dibujar_carta(), fuente(), Rect, Utilidades de dibujo: colores, fuentes, y el render de una carta. (+33 more)

### Community 1 - "Aliado"
Cohesion: 0.05
Nodes (56): Aliado, Arma, Carta, crear_oro(), Definición de los tipos de carta del juego (reglas oficiales)., Criatura que ataca el Castillo rival y defiende el propio., Equipo que se anexa a un Aliado portador y le da fuerza extra.      Si el portad, Permanente de la Línea de Apoyo con un efecto continuo.      `bono_continuo` des (+48 more)

### Community 2 - "Coleccion"
Cohesion: 0.07
Nodes (12): Coleccion, Path, PNGs subidos a la carpeta de cartas personalizadas., Todas las cartas disponibles para armar mazos., conteo_mazo_basico(), GestorMazos, Path, validar() (+4 more)

### Community 3 - "Jugador"
Cohesion: 0.12
Nodes (8): Jugador, Todos los aliados en juego (Defensa + Ataque)., Oro inicial a la Reserva, barajar y robar la mano inicial., Devuelve la mano al Castillo y roba una mano con una carta menos., Envía las primeras cartas del Castillo al Cementerio (daño)., Motor, Tabla oficial: la diferencia de fuerzas daña el Castillo defensor., Fuerza base + armas anexadas + tótems propios (por raza) + árbol.

### Community 4 - "ControladorIA"
Cohesion: 0.11
Nodes (12): Nodo, Perfil, Path, Árbol de habilidades con progresión persistente entre partidas.  Tres ramas — Gu, ControladorHumano, Pide las decisiones por consola., jugar_duelo_local(), jugar_partida() (+4 more)

### Community 5 - "habilidades.py"
Cohesion: 0.11
Nodes (13): destruye_aliado_debil(), gana_fuerza_propia(), Habilidad, impide_bloqueos(), modifica_fuerza(), Sistema de habilidades: efectos con disparadores.  Cada habilidad tiene un dispa, Devuelve cartas del Cementerio al fondo del Castillo (la "curación")., Suma (o resta, si es negativo) fuerza permanente al objetivo. (+5 more)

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
Cohesion: 0.11
Nodes (4): ControladorGrafico, EscenaPartida, (jugador, solicitud) del controlador gráfico con una petición pendiente., TestInterfazGrafica

### Community 11 - "Execution Steps"
Cohesion: 0.12
Nodes (15): 1. Initialize Convergence Context, 2. Load Artifacts (Progressive Disclosure), 3. Build the Intent Inventory, 4. Assess the Codebase and Classify Findings, 5. Assign Severity, 6. Present the In-Session Findings Summary, 7. Append Convergence Tasks (or report converged), 8. Provide Next Actions (Handoff) (+7 more)

### Community 12 - "User Scenarios & Testing *(mandatory)*"
Cohesion: 0.13
Nodes (15): Assumptions, Contexto: delta entre el motor actual y el manual, Edge Cases, Feature Specification: Reglas oficiales de Mitos y Leyendas en el motor, Functional Requirements, Key Entities, Measurable Outcomes, Requirements *(mandatory)* (+7 more)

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
Cohesion: 0.25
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
Cohesion: 0.33
Nodes (6): Campo de juego (pygame), Cartas personalizadas con PNG, Construcción de mazos, Cómo jugar, Demo HTML, Duelo local (2 jugadores)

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

## Knowledge Gaps
- **207 isolated node(s):** `check-prerequisites.sh script`, `common.sh script`, `create-new-feature.sh script`, `setup-plan.sh script`, `setup-tasks.sh script` (+202 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Aliado` connect `Aliado` to `EscenaPartida`, `Coleccion`, `Jugador`, `ControladorIA`, `habilidades.py`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **Why does `Coleccion` connect `Coleccion` to `EscenaPartida`, `Aliado`, `ControladorIA`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Why does `Carta` connect `Aliado` to `Coleccion`, `Jugador`, `ControladorIA`, `habilidades.py`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `Jugador` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Jugador` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `Aliado` (e.g. with `Coleccion` and `ControladorHumano`) actually correct?**
  _`Aliado` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Are the 12 inferred relationships involving `Motor` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Motor` has 12 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `Carta` (e.g. with `Coleccion` and `ControladorHumano`) actually correct?**
  _`Carta` has 6 INFERRED edges - model-reasoned connections that need verification._