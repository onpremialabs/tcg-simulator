# Motor de creación de juegos TCG — Criatures

**Motor de juegos de cartas coleccionables (TCG) por turnos**, escrito en
**Python puro** (núcleo sin dependencias externas). El núcleo no conoce ningún
juego concreto: cada juego se declara como **datos** en `juegos/<id>/`. La
primera definición es *Criatures TCG — Mitos del Sur*, inspirada en *Mitos y
Leyendas* y la mitología chilena (el Trauco, la Pincoya, el Caleuche,
Cai-Cai Vilú…); la segunda, *Duelo Rápido*, es un juego de demostración hecho
**solo con datos**.

## Taller TCG: el creador en la web

[`web/creador/`](web/creador/README.md) permite subir o diseñar cartas, reglas y mazos y jugar
el resultado en un tablero WebGL contra la IA o con otra persona en línea, todo en el navegador.

## Cómo jugar

Requiere Python 3.10 o superior. La interfaz gráfica usa pygame:

```bash
pip install -r requirements.txt
python -m criatures_tcg --gui     # interfaz gráfica (pygame): elige el juego al iniciar
python -m criatures_tcg           # versión de consola
```

## Crear tu propio juego

Este proyecto es un **motor**: puedes crear un juego de cartas nuevo —con otro
tamaño de mazo, otros límites, otras palabras clave y su propio árbol de
habilidades— **sin tocar el núcleo**, solo con ficheros de datos:

```
juegos/mi_juego/
├── juego.json                    # manifiesto: las reglas como datos
└── cartas/plantilla_cartas.csv   # tus cartas (+ imágenes PNG/JPG opcionales)
```

El manifiesto se valida al cargarlo (errores que nombran juego, campo y
motivo) y el juego aparece en el selector al iniciar. Cada juego guarda sus
mazos y su perfil por separado en `datos_juego/<id>/`. La guía completa, con
la referencia de cada campo del manifiesto, está en
[`docs/crear_un_juego.md`](docs/crear_un_juego.md). El principio rector —"el
núcleo no conoce ningún juego concreto; los juegos son datos"— vive en la
[constitución](.specify/memory/constitution.md).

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
colección añade cartas y clic en el mazo las quita. Reglas: exactamente 50
cartas y máximo 3 copias por carta (el Oro es libre). Se guardan en
`mazos.json` (los mazos antiguos de 40 se rellenan con Oros al cargar).

### Cartas personalizadas con PNG

1. Copia tu imagen PNG a la carpeta `cartas_personalizadas/`.
2. En **Crear carta (PNG)** elige la imagen, define nombre, coste, fuerza y una
   habilidad (exploradora, sanadora, feroz, espectral o ninguna).
3. La carta queda en tu colección y puedes añadirla a cualquier mazo propio.

### Importar tus cartas desde Excel (carpeta `cartas/`)

1. Copia tus imágenes **PNG o JPG** a la carpeta `cartas/`.
2. Mantén ahí una planilla (`.xlsx` o `.csv`) con una fila por carta y
   columnas `nombre, tipo, coste, fuerza, raza, habilidad, descripcion,
   imagen` (mira `cartas/plantilla_cartas.csv`).
3. Ejecuta:

   ```bash
   python -m criatures_tcg.importador
   ```

El mapeo de imágenes es automático: si la fila no trae columna `imagen`, se
busca un archivo cuyo nombre coincida con el de la carta ("El Trauco Negro" →
`el-trauco-negro.png`). La columna `habilidad` usa un vocabulario controlado:
`al_entrar:robar(1)`, `al_atacar:botar_rival(2)`, `imbloqueable`, `anulacion`,
`continua:fuerza_aliados(1, raza=Bestia)` (tótems), entre otros — los valores
inválidos se rechazan fila a fila con su motivo. Reimportar actualiza sin
duplicar, y las cartas quedan disponibles en el constructor de mazos.

### Ver las cartas en grande

Pasa el cursor sobre cualquier carta (tu mano, las líneas del campo, el
constructor o los cementerios) y se abre un panel con su arte completo y el
texto íntegro de la habilidad. El botón **Cementerios** del tablero muestra
los cementerios y destierros de ambos jugadores.

### Jugar desde el móvil (cliente web)

`web/duelo_vk.html` es un juego **autocontenido** (un solo archivo, sin red)
para jugar una partida por turnos contra la IA desde el móvil o el navegador,
con las cartas VK y el flujo de Crónicas. Ábrelo directo o sírvelo con
`python -m http.server -d web 8000`. Es un cliente de playtest en JavaScript
(el motor de reglas real es Python); ver [`web/README.md`](web/README.md).

### Demo HTML

`demo/index.html` es un front HTML autocontenido con capturas reales de la
ejecución (generadas corriendo el juego headless). Para regenerarlo:

```bash
python herramientas/generar_demo.py
```

### Partida demo en texto (cartas VK con habilidades activas)

Para ver el flujo completo de una partida VS IA en texto plano —los mazos y
cada fase de cada turno— con las cartas VK **ejecutando sus habilidades** al
entrar/al jugarse (extractor de la spec 006):

```bash
python herramientas/partida_demo_vk.py            # semilla 7, escribe docs/partida_demo_vk.txt
python herramientas/partida_demo_vk.py 42         # otra semilla
```

Arma dos mazos cargados con las cartas cuyos textos oficiales el motor ya
ejecuta, así que en una sola partida se ven disparar los efectos: robar,
botar el Castillo rival, remover cartas del Castillo, destruir un Aliado
objetivo y hacer descartar al rival. El resultado queda en
[`docs/partida_demo_vk.txt`](docs/partida_demo_vk.txt).

## Reglas (oficiales de Mitos y Leyendas)

- **Tu Castillo ES tu mazo**: una baraja de exactamente **50 cartas**. Cada
  punto de daño que recibes "bota" la primera carta de tu Castillo al
  Cementerio. **Pierdes cuando tu Castillo se queda sin cartas.**
- Preparación: 1 Oro del Castillo a tu Reserva, mano inicial de 8 con
  **mulligan** (una carta menos por repetición) y límite de mano de 8.

Cada turno tiene cuatro fases:

1. **Agrupación** — los Oros pagados vuelven a tu Reserva y tus atacantes
   vuelven a la Línea de Defensa.
2. **Vigilia** — puedes poner **un** Oro en tu Reserva (debe ser tu primera
   carta de la fase) y luego jugar cuantas cartas puedas pagar.
3. **Batalla Mitológica** — declaras atacantes (pasan a tu Línea de Ataque y
   no podrán bloquear); el rival bloquea desde su Línea de Defensa. Por pareja:
   el más fuerte destruye al más débil, iguales mueren ambos, y **la diferencia
   de fuerzas daña el Castillo defensor**. Sin bloqueo, pega toda la fuerza.
4. **Final** — terminan los efectos del turno, robas 1 carta y descartas
   hasta 8.

Zonas públicas fuera del juego: **Cementerio** (destruidas, descartadas y
botadas), **Remoción** (retiradas del juego por efectos, sin disparar
"al morir") y **Destierro** (exilio casi irrecuperable). El **Castillo está
boca abajo**: sus cartas solo se revelan al salir de él. El botón
**Cementerios** del tablero abre el visor de las tres zonas.

## Tipos de carta

| Tipo | Descripción |
|---|---|
| **Oro** | Recurso: pagar mueve Oros de tu Reserva a Oro Pagado hasta tu próxima Agrupación. |
| **Aliado** | Criatura con fuerza y **raza** (Bestia, Espíritu, Brujo, Serpiente). |
| **Talismán** | Hechizo de un solo uso: recuperar cartas, robar, destruir, botar el castillo rival… |
| **Arma** | Se **anexa** a un portador; se destruye con él. |
| **Tótem** | Permanente de la Línea de Apoyo con efectos continuos (p. ej. +1 a una raza). |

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
| [`specs/001-reglas-oficiales/`](specs/001-reglas-oficiales/spec.md) | **Implementada** | Motor bajo el manual oficial de Mitos y Leyendas: castillo-mazo de 50, líneas, daño por diferencia, mulligan, armas anexadas, tótems, razas, Guerra de Talismanes y Anulación (Trafuca) |
| [`specs/002-importacion-cartas/`](specs/002-importacion-cartas/spec.md) | **Implementada** | Importación desde Excel/CSV en `cartas/` con mapeo de imágenes PNG/JPG por nombre de archivo |
| [`specs/003-visualizacion-arte/`](specs/003-visualizacion-arte/spec.md) | **Implementada** | Panel de inspección con el arte al pasar el cursor, visor de cementerios y destierro |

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

El grafo se **regenera automáticamente** en cada push a `development`/`main`
(workflow de CI en `.github/workflows/ci.yml`, que además corre la suite de
pruebas en cada PR). Los agentes de IA lo consultan antes de leer archivos
gracias a la skill instalada en `.claude/skills/graphify/` (ver `CLAUDE.md`),
lo que reduce el gasto de tokens en la exploración del código.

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
