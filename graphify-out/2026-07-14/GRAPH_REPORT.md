# Graph Report - criatures_tcg  (2026-07-14)

## Corpus Check
- 24 files · ~11,327 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 317 nodes · 781 edges · 11 communities (9 shown, 2 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 72 edges (avg confidence: 0.52)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ec7c695b`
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
- dibujo.py
- ControladorGrafico

## God Nodes (most connected - your core abstractions)
1. `Aliado` - 44 edges
2. `Jugador` - 43 edges
3. `Motor` - 39 edges
4. `Carta` - 38 edges
5. `crear_mazo_basico()` - 33 edges
6. `Coleccion` - 28 edges
7. `EscenaPartida` - 25 edges
8. `EscenaMenu` - 23 edges
9. `ControladorIA` - 22 edges
10. `Boton` - 22 edges

## Surprising Connections (you probably didn't know these)
- `TestCombate` --uses--> `Perfil`  [INFERRED]
  tests/test_juego.py → criatures_tcg/arbol_habilidades.py
- `TestHabilidades` --uses--> `Perfil`  [INFERRED]
  tests/test_juego.py → criatures_tcg/arbol_habilidades.py
- `TestPartidaCompleta` --uses--> `Perfil`  [INFERRED]
  tests/test_juego.py → criatures_tcg/arbol_habilidades.py
- `TestCombate` --uses--> `ControladorIA`  [INFERRED]
  tests/test_juego.py → criatures_tcg/controladores.py
- `TestHabilidades` --uses--> `ControladorIA`  [INFERRED]
  tests/test_juego.py → criatures_tcg/controladores.py

## Import Cycles
- 1-file cycle: `criatures_tcg/__main__.py -> criatures_tcg/__main__.py`

## Communities (11 total, 2 thin omitted)

### Community 0 - "EscenaPartida"
Cohesion: 0.06
Nodes (28): Escena, EscenaArbol, EscenaMazos, EscenaMenu, EscenaNuevaCarta, Rect, Escenas de la interfaz: menú, mazos, nueva carta y árbol de habilidades., Izquierda: colección (clic para añadir). Derecha: mazo (clic para quitar). (+20 more)

### Community 1 - "Aliado"
Cohesion: 0.08
Nodes (42): Aliado, Carta, crear_oro(), Definición de los tipos de carta del juego., Criatura que lucha en la mesa. Su fuerza es ataque y vida a la vez., Colección de cartas: las base del juego más las personalizadas del jugador.  Las, Controladores: deciden las acciones de un jugador (humano por consola o IA)., crear_alicanto() (+34 more)

### Community 2 - "Coleccion"
Cohesion: 0.07
Nodes (11): Coleccion, Path, PNGs subidos a la carpeta de cartas personalizadas., Todas las cartas disponibles para armar mazos., conteo_mazo_basico(), GestorMazos, Path, validar() (+3 more)

### Community 3 - "Jugador"
Cohesion: 0.16
Nodes (4): Jugador, Motor, partida_ia_vs_ia(), TestPartidaCompleta

### Community 4 - "ControladorIA"
Cohesion: 0.10
Nodes (12): Nodo, Perfil, Path, Árbol de habilidades con progresión persistente entre partidas.  Tres ramas — Gu, ControladorIA, Rival con heurísticas simples: desarrolla mesa, remata y bloquea con juicio., jugar_partida(), main() (+4 more)

### Community 5 - "habilidades.py"
Cohesion: 0.13
Nodes (10): destruye_aliado_debil(), gana_fuerza_propia(), Habilidad, impide_bloqueos(), modifica_fuerza(), Sistema de habilidades: efectos con disparadores.  Cada habilidad tiene un dispa, Suma (o resta, si es negativo) fuerza permanente al objetivo., El propio aliado fuente gana fuerza permanente. (+2 more)

### Community 6 - "Criatures TCG — Mitos del Sur"
Cohesion: 0.14
Nodes (13): Campo de juego (pygame), Cartas personalizadas con PNG, Construcción de mazos, Criatures TCG — Mitos del Sur, Cómo jugar, Demo HTML, Estructura del código, Habilidades (+5 more)

### Community 7 - "app.py"
Cohesion: 0.27
Nodes (5): Aplicacion, main(), Aplicación pygame: ventana, bucle principal y estado compartido., Punto de entrada: `python -m criatures_tcg` (consola) o con `--gui` (pygame)., clic()

### Community 9 - "dibujo.py"
Cohesion: 0.36
Nodes (8): cargar_imagen(), dibujar_carta(), fuente(), Rect, Utilidades de dibujo: colores, fuentes, y el render de una carta., texto(), Font, Surface

## Knowledge Gaps
- **13 isolated node(s):** `Nodo`, `Habilidad`, `Campo de juego (pygame)`, `Construcción de mazos`, `Cartas personalizadas con PNG` (+8 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Aliado` connect `Aliado` to `EscenaPartida`, `Coleccion`, `Jugador`, `ControladorIA`, `ControladorHumano`, `dibujo.py`?**
  _High betweenness centrality (0.185) - this node is a cross-community bridge._
- **Why does `Coleccion` connect `Coleccion` to `Aliado`, `app.py`?**
  _High betweenness centrality (0.143) - this node is a cross-community bridge._
- **Why does `Carta` connect `Aliado` to `ControladorHumano`, `Coleccion`, `Jugador`, `ControladorIA`?**
  _High betweenness centrality (0.112) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `Aliado` (e.g. with `Coleccion` and `ControladorHumano`) actually correct?**
  _`Aliado` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Are the 7 inferred relationships involving `Jugador` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Jugador` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Are the 7 inferred relationships involving `Motor` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Motor` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `Carta` (e.g. with `Coleccion` and `ControladorHumano`) actually correct?**
  _`Carta` has 6 INFERRED edges - model-reasoned connections that need verification._