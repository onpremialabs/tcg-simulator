# TCG Simulator

Simulador de partidas de **Pokémon TCG** y **Mitos y Leyendas** para **probar mazos y estrategias** en
combates realistas. Es un proyecto **sin fines comerciales**.

Armas un mazo, lo enfrentas a la máquina o a otra persona y ves cómo responde: si las energías o los oros
llegan a tiempo, qué cartas sobran y qué estrategia aguanta. Funciona en el navegador, sin servidor ni
dependencias, y en Android sin conexión.

| | Pokémon TCG | Mitos y Leyendas |
|---|---|---|
| Cartas | 1123 | 1005 |
| Ediciones | De Base Set a Neo Destiny, con las promos | De El Reto a Espíritu de Dragón, ocho en total |
| Mazo | 60 cartas, hasta 4 copias por nombre | 50 cartas, hasta 3 copias |
| Se gana | Tomando los 6 premios, dejando al rival sin Pokémon o si no puede robar | Vaciando el castillo (el mazo) del rival |

## Para probar mazos y estrategias

- **Arma el mazo** carta a carta con filtros por tipo, rareza, raza o etapa y edición; pega una lista o
  importa un `.txt`; complétalo automáticamente, o parte de un mazo preconstruido.
- **Elige el rival**: la máquina con el mazo que quieras, para medir un enfrentamiento concreto.
- **Cambia y vuelve a probar**: los mazos quedan guardados y se editan cuando quieras.
- **Mira jugar a la IA contra la IA** para ver cómo se comporta un mazo sin pilotarlo.

También puedes jugar dos personas en el mismo dispositivo o a distancia, abrir sobres y completar la
colección, y crear tus propios juegos.

Al abrirlo pregunta qué quieres simular (Pokémon, Mitos y Leyendas o un juego tuyo) y solo muestra ese.

## Premios, logros y gimnasios

Contra la IA o en una sala, ganar da **10.000 monedas y un sobre**; perder, **1.000 monedas**. Los premios
quedan en **Colección**. Salir o reiniciar un combate sin terminarlo corta la racha.

| Logro | Premio (además de las monedas de cada victoria) |
|---|---|
| 3 victorias seguidas | 1 mazo a elección y 30.000 monedas |
| 5 victorias seguidas | 2 mazos a elección, 1 sobre y 50.000 monedas |
| 10 victorias seguidas | 1 caja de 36 sobres a elección y 100.000 monedas |
| 25 combates jugados | 2 cajas y 250.000 monedas |
| 50 victorias seguidas | 100 sobres de una edición y 500.000 monedas |
| 100 combates jugados | 1 colección completa y 1.000.000 de monedas |
| 200 combates jugados | 3 colecciones completas y 2.000.000 de monedas |

En Pokémon, con 200 combates eres **Entrenador Pokémon**: las monedas por victoria valen x10 y pones nombre a
tu gimnasio. Quien te venza en una sala se lleva tu **medalla**. Con 5 medallas de otros líderes eres **líder
de todos los gimnasios**: x20, y solo combates en sala contra otro que también lo sea. Todo se guarda en cada
teléfono, sin servidor que lo verifique.

## Salas en línea

En **Jugar → En línea, con una sala**, una persona crea la sala y la otra entra con su código de ocho
caracteres. Dentro pueden:

- **Jugar** una partida.
- **Pasar mazos**: se envía una copia y la otra persona decide si la guarda.
- **Intercambiar cartas** de la colección (las de los sobres). Solo se mueven cuando los dos aceptan las
  mismas ofertas; ofrecer sin pedir nada es regalar.

Funciona entre dos teléfonos con la app, a distancia, con internet en ambos. La sala pasa por un servidor
público de mensajes (EMQX o HiveMQ) y lo que se envía va cifrado con una clave que sale del código.

## Cómo son las partidas

El motor resuelve las reglas y los textos de las cartas: tú decides las jugadas.

**Pokémon TCG**

- Lanzamiento de moneda, Pokémon iniciales boca abajo, banca y 6 premios.
- Fichas de 10 y de 50 para contar el daño.
- Una Energía por turno, evoluciones, retirada, debilidad y resistencia.
- Ataques, Poderes, monedas y estados especiales (dormido, confundido, paralizado, envenenado…).
- Entrenadores sin límite por turno, un solo Estadio en juego y una Herramienta por Pokémon.

**Mitos y Leyendas**

- Cada uno corta su mazo y muestra la carta: parte quien tenga el mayor coste (con empate, el rival).
- Oro inicial, barajar y cortar, mano de 8 cartas desde arriba del mazo y mulligan.
- Fases de Agrupación, Vigilia, Batalla Mitológica, Fase final y Robar.
- Aliados, Talismanes, Armas, Tótems y Oros, con sus habilidades.
- Zonas separadas: líneas de defensa, ataque y apoyo, oro en reserva y pagado, cementerio y castillo.

La máquina sirve para ensayar, pero no juega como un jugador de torneo: los resultados contra ella son
una referencia, no una medida definitiva de un mazo.

## Capturas

### Pokémon TCG

<table>
<tr><th>Tablero</th><th>Construcción de mazos</th><th>Apertura de sobres</th></tr>
<tr>
<td><img src="docs/capturas/pokemon-tablero.jpg" alt="Tablero de Pokémon" width="260"></td>
<td><img src="docs/capturas/pokemon-mazos.jpg" alt="Construcción de mazos de Pokémon" width="260"></td>
<td><img src="docs/capturas/pokemon-sobres.jpg" alt="Apertura de sobres de Pokémon" width="260"></td>
</tr>
</table>

### Mitos y Leyendas

<table>
<tr><th>Tablero</th><th>Construcción de mazos</th><th>Apertura de sobres</th></tr>
<tr>
<td><img src="docs/capturas/myl-tablero.jpg" alt="Tablero de Mitos y Leyendas" width="260"></td>
<td><img src="docs/capturas/myl-mazos.jpg" alt="Construcción de mazos de Mitos y Leyendas" width="260"></td>
<td><img src="docs/capturas/myl-sobres.jpg" alt="Apertura de sobres de Mitos y Leyendas" width="260"></td>
</tr>
</table>

## Agregar cartas

El motor no depende de ningún juego: un juego es **un archivo de reglas y una tabla de cartas**.
No hay que tocar el código. Hay un ejemplo completo en [`ejemplos/mi_juego/`](ejemplos/mi_juego/).

**1. Las reglas** (`juego.txt`), una por línea como `clave: valor`. Lo que no digas se toma del estilo elegido.

```
Estilo: Mitos y Leyendas
Nombre: Guardianes del Sur
Mazo: 40
Copias: 3
Razas: Bosque, Mar
```

`Estilo` admite Mitos y Leyendas, Pokémon, Yu-Gi-Oh, Duelo rápido o cero.

**2. Las cartas** (`cartas.csv`, o Excel `.xlsx`), una fila por carta:

```csv
nombre,tipo,coste,fuerza,raza,rareza,habilidad,descripción,archivo
Zorro Andante,Aliado,1,1,Bosque,comun,,Conoce todos los senderos.,
Guardiana del Roble,Aliado,3,3,Bosque,rara,"Cuando entra en juego, roba una carta.",,
Rayo en el Monte,Talismán,3,,Bosque,rara,Destruye un aliado rival.,,
```

| Columna | Para qué |
|---|---|
| `nombre` | Obligatoria. Si ya existe una carta con ese nombre, se actualiza |
| `tipo` | Aliado, Talismán, Oro, Tótem, Trampa… (o los de tu juego) |
| `coste`, `fuerza`, `vida` | Números de la carta |
| `raza` | Raza, facción o elemento |
| `habilidad` | Una frase («Cuando entra en juego, roba 2 cartas.») o código (`al_entrar:robar(2)`). Lo que el motor no entienda queda anotado como texto pendiente |
| `rareza`, `descripción` | Opcionales |
| `archivo` | Nombre del archivo de su imagen; si se deja vacío, se busca por el nombre de la carta |
| `copias`, `mazo` | Opcionales: arman un mazo al importar |

**3. Cargarlos en el juego.** Para que aparezcan **para todos al abrir**, pon los archivos en
[`web/creador/propias/`](web/creador/propias/README.md) y ejecuta:

```bash
node herramientas/propias.js
```

- `propias/mitos_y_leyendas/cartas.csv` y `propias/pokemon/cartas.csv` suman cartas a esos juegos.
- Otra carpeta con `juego.txt` y `cartas.csv` aparece en Inicio como un juego nuevo.

Si solo las quieres en tu equipo, sin tocar el repositorio:

- **Un juego nuevo:** en la pantalla de elección, **Crear nuevo juego**, y elige los dos archivos y las imágenes.
- **Cartas nuevas en un juego tuyo:** en **Crear → Cartas → Importar lista**, con la opción **Añadir**. En
  Pokémon y Mitos y Leyendas las cartas no se editan desde la aplicación.

Lo importado desde la aplicación se guarda en ese navegador (hasta 1500 cartas por juego). Para llevarlo a otro equipo,
usa **Exportar archivo** en la versión web.

## Cómo jugar

**En un computador:** abre `web/creador/index.html` con doble clic.

**En un teléfono:** sirve la carpeta y entra desde el navegador:

```bash
python -m http.server -d web/creador 8000   # luego http://IP-DE-TU-PC:8000
```

**App de Android** (se juega sin internet; solo las salas lo usan): se construye en Ubuntu o Debian con un JDK.

```bash
sudo apt-get install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
herramientas/android/construir.sh tcg-simulator.apk
```

En **macOS**, con el Android SDK instalado (`~/Library/Android/sdk`), usa
`herramientas/android/construir-mac.sh [salida.apk]`: arma el entorno (build-tools con `aapt` y
`dx`, un `android.jar`, y certifi para bajar las tipografías) y llama al script anterior.

La app se firma con la llave `~/.taller-android.keystore` (o la que indique `$LLAVE`). Guárdala:
para actualizar sin desinstalar hay que firmar siempre con la misma. Además, la app copia el avance a
`Descargas/tcg-simulator-respaldo.json` (Android 10 o posterior): tras reinstalar se recupera con
**Restaurar un respaldo**. En la app no están la importación desde PDF ni la
exportación a archivo.

## Estructura

| Carpeta | Contenido |
|---|---|
| `web/creador/` | El juego: motor, IA, interfaz y pruebas. [Más detalles](web/creador/README.md) |
| `web/creador/cartas/` | Las cartas, una carpeta por edición. [Índice](web/creador/cartas/README.md) |
| `ejemplos/mi_juego/` | Un juego de muestra: reglas y CSV de cartas |
| `herramientas/android/` | Empaquetado de la app |
| `herramientas/primera_era/` | Genera las cartas de Mitos y Leyendas y traduce el listado oficial |
| `herramientas/pokemon/` | Genera las cartas de Pokémon |

## Pruebas

```bash
node --test web/creador/tests/*.test.js
```

## Sin fines comerciales

Este es un proyecto de aficionados para practicar. No vende nada y no está afiliado ni respaldado por
Nintendo, Creatures, GAME FREAK, The Pokémon Company, Fénix Entertainment ni los actuales titulares de
Mitos y Leyendas. Los nombres, textos, ilustraciones y marcas de las cartas pertenecen a sus dueños.

## Licencia

El código está bajo [Apache 2.0](LICENSE).
