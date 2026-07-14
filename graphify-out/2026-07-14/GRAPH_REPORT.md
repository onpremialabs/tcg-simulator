# Graph Report - criatures_tcg  (2026-07-14)

## Corpus Check
- 24 files · ~12,391 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 331 nodes · 827 edges · 10 communities
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 76 edges (avg confidence: 0.52)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5fca56bf`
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
- ControladorGrafico

## God Nodes (most connected - your core abstractions)
1. `Aliado` - 44 edges
2. `Jugador` - 44 edges
3. `Motor` - 40 edges
4. `Carta` - 38 edges
5. `crear_mazo_basico()` - 34 edges
6. `EscenaPartida` - 32 edges
7. `Coleccion` - 28 edges
8. `EscenaMenu` - 24 edges
9. `Boton` - 24 edges
10. `ControladorIA` - 22 edges

## Surprising Connections (you probably didn't know these)
- `TestCombate` --uses--> `Perfil`  [INFERRED]
  tests/test_juego.py → criatures_tcg/arbol_habilidades.py
- `TestHabilidades` --uses--> `Perfil`  [INFERRED]
  tests/test_juego.py → criatures_tcg/arbol_habilidades.py
- `TestPartidaCompleta` --uses--> `Perfil`  [INFERRED]
  tests/test_juego.py → criatures_tcg/arbol_habilidades.py
- `TestArbolHabilidades` --uses--> `ControladorIA`  [INFERRED]
  tests/test_juego.py → criatures_tcg/controladores.py
- `TestPartidaCompleta` --uses--> `ControladorIA`  [INFERRED]
  tests/test_juego.py → criatures_tcg/controladores.py

## Import Cycles
- 1-file cycle: `criatures_tcg/__main__.py -> criatures_tcg/__main__.py`

## Communities (10 total, 0 thin omitted)

### Community 0 - "EscenaPartida"
Cohesion: 0.07
Nodes (27): Escena, EscenaArbol, EscenaDuelo, EscenaMazos, EscenaMenu, EscenaNuevaCarta, Rect, Escenas de la interfaz: menú, mazos, nueva carta y árbol de habilidades. (+19 more)

### Community 1 - "Aliado"
Cohesion: 0.08
Nodes (42): Aliado, Carta, crear_oro(), Definición de los tipos de carta del juego., Criatura que lucha en la mesa. Su fuerza es ataque y vida a la vez., Colección de cartas: las base del juego más las personalizadas del jugador.  Las, ControladorIA, Controladores: deciden las acciones de un jugador (humano por consola o IA). (+34 more)

### Community 2 - "Coleccion"
Cohesion: 0.07
Nodes (13): Coleccion, Path, PNGs subidos a la carpeta de cartas personalizadas., Todas las cartas disponibles para armar mazos., construir(), conteo_mazo_basico(), GestorMazos, Path (+5 more)

### Community 3 - "Jugador"
Cohesion: 0.16
Nodes (4): Jugador, Motor, partida_ia_vs_ia(), TestPartidaCompleta

### Community 4 - "ControladorIA"
Cohesion: 0.10
Nodes (13): Nodo, Perfil, Path, Árbol de habilidades con progresión persistente entre partidas.  Tres ramas — Gu, ControladorHumano, Pide las decisiones por consola., jugar_duelo_local(), jugar_partida() (+5 more)

### Community 5 - "habilidades.py"
Cohesion: 0.13
Nodes (10): destruye_aliado_debil(), gana_fuerza_propia(), Habilidad, impide_bloqueos(), modifica_fuerza(), Sistema de habilidades: efectos con disparadores.  Cada habilidad tiene un dispa, Suma (o resta, si es negativo) fuerza permanente al objetivo., El propio aliado fuente gana fuerza permanente. (+2 more)

### Community 6 - "Criatures TCG — Mitos del Sur"
Cohesion: 0.12
Nodes (15): Campo de juego (pygame), Cartas personalizadas con PNG, Construcción de mazos, Criatures TCG — Mitos del Sur, Cómo jugar, Demo HTML, Duelo local (2 jugadores), Estructura del código (+7 more)

### Community 7 - "app.py"
Cohesion: 0.18
Nodes (7): Aplicacion, main(), Aplicación pygame: ventana, bucle principal y estado compartido., Punto de entrada: `python -m criatures_tcg` (consola) o con `--gui` (pygame)., clic(), Prueba de humo de la interfaz pygame en modo headless (SDL dummy)., TestInterfazGrafica

### Community 8 - "ControladorHumano"
Cohesion: 0.36
Nodes (8): cargar_imagen(), dibujar_carta(), fuente(), Rect, Utilidades de dibujo: colores, fuentes, y el render de una carta., texto(), Font, Surface

### Community 10 - "ControladorGrafico"
Cohesion: 0.15
Nodes (3): ControladorGrafico, EscenaPartida, (jugador, solicitud) del controlador gráfico con una petición pendiente.

## Knowledge Gaps
- **15 isolated node(s):** `Nodo`, `Habilidad`, `Campo de juego (pygame)`, `Duelo local (2 jugadores)`, `Construcción de mazos` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Aliado` connect `Aliado` to `EscenaPartida`, `Coleccion`, `Jugador`, `ControladorIA`, `ControladorHumano`?**
  _High betweenness centrality (0.178) - this node is a cross-community bridge._
- **Why does `Coleccion` connect `Coleccion` to `Aliado`, `ControladorIA`, `app.py`?**
  _High betweenness centrality (0.136) - this node is a cross-community bridge._
- **Why does `Carta` connect `Aliado` to `Coleccion`, `Jugador`, `ControladorIA`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `Aliado` (e.g. with `Coleccion` and `ControladorHumano`) actually correct?**
  _`Aliado` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Are the 7 inferred relationships involving `Jugador` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Jugador` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Are the 7 inferred relationships involving `Motor` (e.g. with `Aliado` and `Carta`) actually correct?**
  _`Motor` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `Carta` (e.g. with `Coleccion` and `ControladorHumano`) actually correct?**
  _`Carta` has 6 INFERRED edges - model-reasoned connections that need verification._