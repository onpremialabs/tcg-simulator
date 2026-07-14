# Criatures TCG — Mitos del Sur

Videojuego de cartas coleccionables (TCG) por turnos, escrito en **Python puro**
(sin dependencias externas) e inspirado en *Mitos y Leyendas* y en la mitología
chilena: el Trauco, la Pincoya, el Caleuche, el Camahueto, Cai-Cai Vilú y más.

## Cómo jugar

Requiere Python 3.10 o superior. La interfaz gráfica usa pygame:

```bash
pip install -r requirements.txt
python -m criatures_tcg --gui     # interfaz gráfica (pygame)
python -m criatures_tcg           # versión de consola
```

Del menú principal puedes jugar contra la IA en el campo de juego, construir
mazos, crear cartas con tu propio arte PNG y gastar puntos en el árbol de
habilidades.

### Campo de juego (pygame)

- Arriba: aliados rivales · centro: tus aliados · abajo: tu mano · derecha: registro.
- La instrucción amarilla indica qué se espera de ti en cada fase: clic en las
  cartas de tu mano para jugarlas, clic en tus aliados para marcar atacantes,
  clic en un atacante y luego en tu aliado para asignar bloqueos.

### Duelo local (2 jugadores)

En **Duelo local** dos personas juegan en el mismo equipo (hotseat): cada una
elige su mazo y, cada vez que le toca decidir al otro jugador, una pantalla de
traspaso oculta el tablero para que las manos sigan siendo secretas. El duelo
local es parejo: no aplica los bonos del árbol de habilidades ni otorga puntos.
También está disponible en la versión de consola (opción 2 del menú).

### Construcción de mazos

En **Construir mazos** creas mazos propios (parten del básico): clic en la
colección añade cartas y clic en el mazo las quita. Reglas: exactamente 40
cartas y máximo 3 copias por carta (el Oro es libre). Se guardan en `mazos.json`.

### Cartas personalizadas con PNG

1. Copia tu imagen PNG a la carpeta `cartas_personalizadas/`.
2. En **Crear carta (PNG)** elige la imagen, define nombre, coste, fuerza y una
   habilidad (exploradora, sanadora, feroz, espectral o ninguna).
3. La carta queda en tu colección y puedes añadirla a cualquier mazo propio.

### Demo HTML

`demo/index.html` es un front HTML autocontenido con capturas reales de la
ejecución (generadas corriendo el juego headless). Para regenerarlo:

```bash
python herramientas/generar_demo.py
```

## Reglas

- Cada jugador tiene un **castillo** con 20 puntos de vida y un **mazo de 40
  cartas** (oros, aliados, talismanes y armas).
- Ganas si el castillo rival llega a 0, o si el rival debe robar con el mazo vacío.

Cada turno tiene seis fases:

1. **Agrupación** — tus aliados se enderezan y pierden el mareo de invocación.
2. **Vigilia** — robas 1 carta.
3. **Oro** — puedes bajar 1 carta de oro (tu recurso para pagar cartas).
4. **Principal** — juegas aliados, talismanes y armas pagando su coste en oro.
5. **Ataque** — declaras atacantes; el rival asigna bloqueadores. En combate,
   cada aliado inflige su fuerza al otro: muere quien recibe daño igual o mayor
   a su fuerza. El daño no bloqueado golpea el castillo.
6. **Final** — efectos de fin de turno.

## Tipos de carta

| Tipo | Descripción |
|---|---|
| **Oro** | Recurso permanente. Uno por turno; el oro disponible se renueva cada turno. |
| **Aliado** | Criatura con fuerza (ataque y vida a la vez) y habilidades propias. |
| **Talismán** | Hechizo de un solo uso: sanar, robar, destruir, dañar el castillo… |
| **Arma** | Equipo que da fuerza permanente a un aliado. |

## Habilidades

Las cartas usan un sistema de habilidades con **disparadores**:

- `al_entrar` — al entrar en juego (ej.: el Alicanto roba una carta).
- `al_atacar` — al declararse atacante (ej.: el Camahueto gana fuerza).
- `al_morir` — al ir al cementerio (ej.: el Invunche daña al castillo rival).
- `al_jugar` — al lanzar un talismán o equipar un arma.

## Árbol de habilidades

La progresión persiste entre partidas (`perfil.json`). Ganas **3 puntos por
victoria y 1 por derrota**, y los gastas en tres ramas con nodos encadenados:

- **Guerrero** — más fuerza para tus aliados y castillo más resistente.
- **Machi** — curación por turno, talismanes más baratos, castillo mayor.
- **Mercader** — oro inicial, mano inicial más grande.

## Estructura del código

```
criatures_tcg/
├── cartas.py            # Tipos de carta (Aliado, Talismán, Arma, Oro)
├── habilidades.py       # Sistema de habilidades: disparadores y efectos
├── datos_cartas.py      # Base de datos de cartas y armado del mazo básico
├── coleccion.py         # Colección completa + cartas personalizadas (PNG)
├── mazos.py             # Construcción, validación y persistencia de mazos
├── jugador.py           # Estado de un jugador en partida
├── arbol_habilidades.py # Árbol de habilidades y perfil persistente
├── motor.py             # Motor de turnos, fases y combate
├── controladores.py     # Jugador humano (consola) e IA rival
├── main.py              # Menú principal de consola
└── interfaz_grafica/
    ├── app.py           # Ventana y bucle principal de pygame
    ├── dibujo.py        # Render de cartas, colores y fuentes
    ├── widgets.py       # Botones, campos de texto y selectores
    ├── escenas.py       # Menú, mazos, nueva carta y árbol de habilidades
    └── tablero.py       # Campo de juego + controlador gráfico (motor en hilo)
herramientas/
└── generar_demo.py      # Genera demo/index.html con capturas reales (headless)
tests/                   # Combate, habilidades, árbol, mazos, colección y GUI
```

## Desarrollo guiado por especificaciones (Spec Kit)

El proyecto integra [Spec Kit](https://github.com/github/spec-kit) para
desarrollar funcionalidades nuevas a partir de especificaciones. La
constitución del proyecto —los principios que toda spec debe respetar— vive en
`.specify/memory/constitution.md` (motor independiente de la interfaz, español
consistente, habilidades como datos, pruebas obligatorias, núcleo liviano).

Con Claude Code, el flujo para una funcionalidad nueva es:

1. `/speckit-specify` — describe el *qué* y el *porqué* (crea `specs/NNN-nombre/spec.md`).
2. `/speckit-clarify` — (opcional) preguntas estructuradas si hay ambigüedad.
3. `/speckit-plan` — el *cómo* técnico, validado contra la constitución.
4. `/speckit-tasks` — lista de tareas accionables.
5. `/speckit-implement` — ejecuta las tareas.

### Specs activas

| Spec | Estado | Contenido |
|---|---|---|
| [`specs/001-reglas-oficiales/`](specs/001-reglas-oficiales/spec.md) | Draft | Adaptar el motor al manual oficial de Mitos y Leyendas: castillo-mazo de 50, líneas de Defensa/Ataque/Apoyo, daño por diferencia, mulligan, armas anexadas, tótems, razas, Guerra de Talismanes y Anulación |
| [`specs/002-importacion-cartas/`](specs/002-importacion-cartas/spec.md) | Draft | Importar colecciones desde Excel/CSV con mapeo de imágenes PNG/JPG |
| [`specs/003-visualizacion-arte/`](specs/003-visualizacion-arte/spec.md) | Draft | Inspección ampliada de cartas con su arte (hover), miniaturas reales y visores de zonas |

La síntesis de mecánicas del manual oficial está en
[`docs/reglas_oficiales_resumen.md`](docs/reglas_oficiales_resumen.md)
(el PDF original no se incluye por derechos de autor).

Los skills están en `.claude/skills/speckit-*` y las plantillas y scripts en
`.specify/`. Para reinstalar o actualizar:

```bash
uvx --from git+https://github.com/github/spec-kit.git specify init . \
    --integration claude --script sh --force
```

## Grafo de conocimiento del proyecto

El proyecto integra [Graphify](https://github.com/safishamsi/graphify)
(paquete PyPI `graphifyy`) para mantener un **grafo de conocimiento** de todo
el código: clases, funciones, módulos y sus relaciones (importa, llama, usa,
contiene), agrupados en comunidades.

```bash
pip install -r requirements-dev.txt
graphify update .        # (re)genera el grafo tras cambiar código, sin LLM
```

Los resultados quedan en `graphify-out/`:

- `graph.html` — visualización interactiva del grafo (ábrela en el navegador).
- `graph.json` — el grafo completo, consultable desde la CLI.
- `GRAPH_REPORT.md` — resumen: hubs, "god nodes" y comunidades detectadas.

Consultas útiles sobre el grafo:

```bash
graphify explain "Motor"                  # un nodo y todas sus conexiones
graphify query "cómo se resuelve el combate"  # recorrido BFS desde tu pregunta
graphify path "EscenaPartida" "Aliado"    # camino más corto entre dos nodos
graphify affected "Jugador"               # qué se ve impactado si cambias algo
```

## Tests

```bash
python -m unittest discover -s tests
```

## Ideas futuras

- Construcción de mazos propios y más cartas (Tren-Tren Vilú ya espera en `datos_cartas.py`).
- Habilidades desbloqueables como cartas nuevas en el árbol.
- Interfaz gráfica (pygame) y partidas entre dos jugadores.
