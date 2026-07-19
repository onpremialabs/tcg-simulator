# Graph Report - criatures_tcg  (2026-07-19)

## Corpus Check
- 89 files · ~5,505,276 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1121 nodes · 2273 edges · 85 communities (70 shown, 15 thin omitted)
- Extraction: 87% EXTRACTED · 13% INFERRED · 0% AMBIGUOUS · INFERRED: 304 edges (avg confidence: 0.52)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3e49a011`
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
- TestValeLaPena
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
- TestInmunidad
- Data Model — Motor de ejecución de habilidades MyL (Phase 1)
- tablero.py
- test_palabras_clave.py
- Research — Motor de ejecución de habilidades MyL (Phase 0)
- coleccion.py
- Quickstart — Validar el motor de habilidades MyL
- cartas.py
- ControladorHumano
- Contrato — Vocabulario de habilidades como datos
- ControladorGrafico
- ImportacionVKSinRechazos
- Contrato — Reporte de cobertura del importador
- main.py
- motor_simple
- TestExportarParaImportador
- TestColeccion

## God Nodes (most connected - your core abstractions)
1. `Jugador` - 105 edges
2. `Motor` - 100 edges
3. `Aliado` - 98 edges
4. `Carta` - 97 edges
5. `ControladorIA` - 76 edges
6. `Coleccion` - 72 edges
7. `crear_oro()` - 49 edges
8. `EscenaPartida` - 45 edges
9. `GestorMazos` - 36 edges
10. `ErrorDeVocabulario` - 27 edges

## Surprising Connections (you probably didn't know these)
- `TestActivadasDesdeZonas` --uses--> `Carta`  [INFERRED]
  tests/test_cancelar.py → criatures_tcg/cartas.py
- `TestCancelarAlEntrar` --uses--> `Carta`  [INFERRED]
  tests/test_cancelar.py → criatures_tcg/cartas.py
- `TestCancelarEnJuego` --uses--> `Carta`  [INFERRED]
  tests/test_cancelar.py → criatures_tcg/cartas.py
- `TestActivadas` --uses--> `Carta`  [INFERRED]
  tests/test_ia.py → criatures_tcg/cartas.py
- `TestAnulacion` --uses--> `Carta`  [INFERRED]
  tests/test_ia.py → criatures_tcg/cartas.py

## Import Cycles
- 1-file cycle: `criatures_tcg/__main__.py -> criatures_tcg/__main__.py`

## Communities (85 total, 15 thin omitted)

### Community 0 - "EscenaPartida"
Cohesion: 0.11
Nodes (9): EscenaPartida, (jugador, solicitud) del controlador gráfico con una petición pendiente., Registra el Oro elegido por el chooser actual y pasa el turno., Cierra el pregame y arranca el hilo del motor con `activo` de partida., Auto-elige el Oro inicial de ambos y arranca el motor (para pruebas/humo)., El rival IA pone un Oro en su Reserva. Devuelve el Oro elegido o None., Overlay con TODAS las cartas de una zona pública, boca arriba.          Se abre, Visor de las zonas públicas: Cementerio, Remoción y Destierro.          El Casti (+1 more)

### Community 1 - "parsear"
Cohesion: 0.27
Nodes (6): _error(), ErrorDeVocabulario, parsear(), Convierte la columna `habilidad` en piezas de carta.      Devuelve {"habilidades, TestVocabulario, TestVocabulario

### Community 2 - "Coleccion"
Cohesion: 0.14
Nodes (5): GestorMazos, Path, Pruebas de la colección importada y el gestor de mazos., TestMazos, TestMigracion

### Community 3 - "Jugador"
Cohesion: 0.23
Nodes (7): _extraer_palabras_iniciales(), parsear_tolerante(), Extrae la lista inicial de palabras clave del texto oficial de una carta.      L, Como `parsear`, pero nunca lanza: degrada de forma explícita.      Añade la clav, _sin_tildes(), El texto oficial de MyL abre con palabras clave que el motor ejecuta:     se act, TestParseoParcialDeTextoOficial

### Community 4 - "ControladorIA"
Cohesion: 0.12
Nodes (8): motor_simple(), Pruebas del juicio de la IA: etiquetas de efectos, habilidades activadas, presup, talisman(), TestActivadas, TestAnulacion, TestEtiquetasDeEfectos, TestRelampagos, TestValeLaPena

### Community 5 - "habilidades.py"
Cohesion: 0.13
Nodes (20): cancela_efectos(), destierra_aliado_debil(), destruye_aliado_debil(), _etiquetar(), gana_fuerza_propia(), impide_bloqueos(), modifica_fuerza(), Sistema de habilidades: efectos con disparadores.  Cada habilidad tiene un dispa (+12 more)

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
Cohesion: 0.21
Nodes (8): _buscar_planilla(), importar(), _leer_planilla(), normalizar(), Path, El Trauco Negro' → 'el-trauco-negro' (para casar con nombres de archivo)., Lee filas como diccionarios {encabezado: valor} desde .csv o .xlsx., TestImportador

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
Cohesion: 0.12
Nodes (14): Aplicacion, main(), Aplicación pygame: ventana, bucle principal y estado compartido., Punto de entrada: `python -m criatures_tcg` (consola) o con `--gui` (pygame)., Construcción y persistencia de mazos.  Un mazo se guarda como un conteo {nombre, capturar(), clic(), generar() (+6 more)

### Community 38 - "exportar"
Cohesion: 0.22
Nodes (5): EscenaDuelo, EscenaMazos, EscenaMenu, Izquierda: colección (clic para añadir). Derecha: mazo (clic para quitar)., Cada jugador elige su mazo antes de empezar el duelo en el mismo equipo.

### Community 41 - "EscenaMenu"
Cohesion: 0.17
Nodes (7): _aliado_activada(), GuionActivada, motor_simple(), IA que activa la primera habilidad activada que se le ofrezca, una vez., TestActivada, TestExhumarYRetorno, TestTurnoInicial

### Community 43 - "ControladorHumano"
Cohesion: 0.11
Nodes (7): Jugador, Oro inicial a la Reserva, barajar y robar la mano inicial., Devuelve la mano al Castillo y roba una mano con una carta menos., Envía las primeras cartas del Castillo al Cementerio (daño)., Saca un aliado del juego SIN que muera (no dispara 'al morir').          Sus arm, Mapa nombre → lista de zona, para mover cartas de forma genérica., Mueve una carta a otra zona del mismo jugador. Base para los efectos         de

### Community 44 - "Boton"
Cohesion: 0.11
Nodes (11): Escena, Rect, Escenas de la interfaz: menú, duelo local y constructor de mazos., Interfaz gráfica del juego con pygame., Boton, CampoTexto, Rect, Widgets simples para pygame: botones y campos de texto. (+3 more)

### Community 45 - "Cómo jugar"
Cohesion: 0.08
Nodes (24): For /graphify add and --watch, For /graphify query, For the commit hook and native CLAUDE.md integration, For --update and --cluster-only, /graphify, Honesty Rules, Interpreter guard for subcommands, Part A - Structural extraction for code files (+16 more)

### Community 46 - "EscenaMazos"
Cohesion: 0.16
Nodes (11): dana_castillo_rival(), Habilidad, Efecto vacío para habilidades que el motor resuelve de forma especial., sin_efecto(), GuionRelampago, Pruebas de las palabras clave del motor: exhumar, relámpago, inmunidad, única, r, IA que juega una carta relámpago concreta cuando se le ofrece prioridad., TestBarrera (+3 more)

### Community 47 - "ControladorGrafico"
Cohesion: 0.14
Nodes (9): Motor, ¿La carta tiene efectos que una Cancelación pueda apagar?, Cancela los efectos de una carta en juego: habilidades, palabras         clave y, Ventana de prioridad para cartas 'relámpago' (interrupción total).          Ambo, Dispara una habilidad ACTIVADA pagando su coste en Oros. True si se activó., Ventana de prioridad para habilidades ACTIVADA (interrupción total).          Es, Deja que el jugador activo confirme el inicio de la fase.          Solo bloquea, Tabla oficial: la diferencia de fuerzas daña el Castillo defensor. (+1 more)

### Community 48 - "escenas.py"
Cohesion: 0.25
Nodes (4): Dibuja cartas dentro de un rectángulo y devuelve (rect, carta) por cada una., Una línea del campo (Ataque/Defensa/Apoyo), como en la Arena de Juego., Un slot de zona de la columna izquierda (Mazo, Oros, Cementerio...)., La mitad de un jugador: columna de zonas + las tres líneas.          `espejada`

### Community 49 - "motor_simple"
Cohesion: 0.16
Nodes (6): Aliado, Criatura que ataca el Castillo rival y defiende el propio., Todos los aliados en juego (Defensa + Ataque)., TestBloqueosConAbsorcion, TestAbsorcion, TestFuria

### Community 50 - "TestValeLaPena"
Cohesion: 0.20
Nodes (8): es_anulacion(), es_cancelacion(), True si la carta porta un efecto 'cancelar' (Cancelación de efectos)., Cartas jugables ahora FUERA de la mano: (carta, zona).          'exhumar' habili, Ofrece al rival anular la carta recién jugada. True si fue anulada., Ofrece al rival Cancelar los efectos del permanente que entra.          A difere, Ventana alternada de Talismanes; comienza el defensor., (carta, zona) con 'relámpago' que el jugador puede jugar ahora.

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
Cohesion: 0.07
Nodes (36): crear_oro(), crear_alicanto(), crear_caicai_vilu(), crear_camahueto(), crear_colocolo(), crear_cuchillo_machi(), crear_cuero(), crear_fiura() (+28 more)

### Community 67 - "Coleccion"
Cohesion: 0.16
Nodes (6): Coleccion, Path, Todas las cartas disponibles para armar mazos: el Oro + las importadas., Crea o actualiza una carta importada. Devuelve True si era nueva., Palabras clave de una carta (para límites de mazo). Vacío si no existe., construir()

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
Cohesion: 0.32
Nodes (4): limite_copias(), Máximo de copias permitido en el mazo. None = sin límite.      'mercenario' (y e, validar(), TestLimitesDeMazo

### Community 72 - "Research — Motor de ejecución de habilidades MyL (Phase 0)"
Cohesion: 0.20
Nodes (9): R1. Forma del modelo de carta (Armas sin fuerza, Aliados de fuerza 0), R2. Representación de habilidades como datos, R3. Palabras clave nuevas y dónde se aplican, R4. Costes de habilidad y "réplica", R5. Familias de efecto a implementar, R6. Marca de jugabilidad y reporte de cobertura, R7. Conservar el texto de reglas original, R8. Compatibilidad con cartas de diseño propio existentes (+1 more)

### Community 73 - "coleccion.py"
Cohesion: 0.15
Nodes (11): Definición de los tipos de carta del juego (reglas oficiales)., Colección de cartas: el Oro base más las cartas importadas del set oficial.  Las, main(), Importador de cartas: planilla Excel/CSV + imágenes PNG/JPG en `cartas/`.  Flujo, Reporte, _validar_fila(), Criatures TCG — juego de cartas por turnos inspirado en la mitología chilena., Vocabulario controlado de habilidades para cartas importadas.  La columna `habil (+3 more)

### Community 74 - "Quickstart — Validar el motor de habilidades MyL"
Cohesion: 0.22
Nodes (8): Prerrequisitos, Quickstart — Validar el motor de habilidades MyL, Tras validar, Validación integral — Partida y suite completa (SC-005, SC-006), Validación P1 — El modelo acepta las cartas VK (SC-001), Validación P2 — Palabras clave con efecto observable (SC-002), Validación P3 — Habilidades disparadas, activadas y costes (SC-003), Validación P4 — Importación jugable con degradación (SC-004)

### Community 75 - "cartas.py"
Cohesion: 0.14
Nodes (14): Carta, True si la carta porta la palabra clave indicada (sin tildes)., Permanente de la Línea de Apoyo con un efecto continuo.      `bono_continuo` des, Totem, Controladores: deciden las acciones de un jugador (humano por consola o IA)., coste_activada(), Oros que cuesta disparar una habilidad ACTIVADA (suma de sus `costes`)., Campo de juego: la escena de partida y el controlador gráfico.  El motor corre e (+6 more)

### Community 77 - "Contrato — Vocabulario de habilidades como datos"
Cohesion: 0.29
Nodes (6): Catálogo de efectos, Compatibilidad, Contrato — Vocabulario de habilidades como datos, Entrada, Reglas de error, Salida (dict)

### Community 78 - "ControladorGrafico"
Cohesion: 0.17
Nodes (4): ControladorGrafico, PartidaAbandonada, Solicitud, Exception

### Community 79 - "ImportacionVKSinRechazos"
Cohesion: 0.18
Nodes (3): Arma, Equipo que se anexa a un Aliado portador y le da fuerza extra.      Si el portad, ImportacionVKSinRechazos

### Community 80 - "Contrato — Reporte de cobertura del importador"
Cohesion: 0.40
Nodes (4): Contrato — Reporte de cobertura del importador, Criterios de aceptación del contrato, Estructura de `Reporte`, Formato de `resumen()`

### Community 81 - "main.py"
Cohesion: 0.52
Nodes (6): _elegir_mazo(), jugar_duelo_local(), jugar_partida(), main(), Punto de entrada de consola: menú principal del juego.  Los mazos se arman con l, Pide al usuario un mazo válido de mazos.json. None si no hay ninguno.

### Community 83 - "TestExportarParaImportador"
Cohesion: 0.15
Nodes (5): Pruebas del escritor determinista de la plantilla de cartas.  El escritor (`herr, Parte (a): el importador entiende los encabezados verbosos de la plantilla., Parte (b): traducir la plantilla al .xlsx canónico del importador., TestExportarParaImportador, TestImportadorAceptaPlantilla

## Knowledge Gaps
- **331 isolated node(s):** `check-prerequisites.sh script`, `common.sh script`, `create-new-feature.sh script`, `setup-plan.sh script`, `setup-tasks.sh script` (+326 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Coleccion` connect `Coleccion` to `parsear`, `Coleccion`, `Jugador`, `Cómo jugar`, `TestEscribirPlantilla`, `README.md`, `exportar`, `EscenaMenu`, `EscenaMazos`, `motor_simple`, `test_guerra_e_importador.py`, `test_palabras_clave.py`, `coleccion.py`, `cartas.py`, `ImportacionVKSinRechazos`, `main.py`, `motor_simple`, `TestExportarParaImportador`, `TestColeccion`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **Why does `Aliado` connect `motor_simple` to `parsear`, `test_guerra_e_importador.py`, `Coleccion`, `ControladorIA`, `Jugador`, `tablero.py`, `test_palabras_clave.py`, `coleccion.py`, `ControladorGrafico`, `cartas.py`, `ControladorHumano`, `ControladorHumano`, `EscenaMazos`, `ControladorGrafico`, `ImportacionVKSinRechazos`, `EscenaMenu`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Why does `Jugador` connect `ControladorHumano` to `parsear`, `test_guerra_e_importador.py`, `Jugador`, `ControladorIA`, `test_palabras_clave.py`, `coleccion.py`, `EscenaMenu`, `cartas.py`, `Boton`, `EscenaMazos`, `ControladorGrafico`, `main.py`, `motor_simple`, `TestValeLaPena`, `motor_simple`, `Cómo jugar`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Are the 40 inferred relationships involving `Jugador` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Jugador` has 40 INFERRED edges - model-reasoned connections that need verification._
- **Are the 42 inferred relationships involving `Motor` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Motor` has 42 INFERRED edges - model-reasoned connections that need verification._
- **Are the 37 inferred relationships involving `Aliado` (e.g. with `Coleccion` and `ControladorHumano`) actually correct?**
  _`Aliado` has 37 INFERRED edges - model-reasoned connections that need verification._
- **Are the 31 inferred relationships involving `Carta` (e.g. with `Coleccion` and `ControladorHumano`) actually correct?**
  _`Carta` has 31 INFERRED edges - model-reasoned connections that need verification._