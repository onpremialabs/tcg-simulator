# TCG SIMULATOR — Pokémon TCG Y Mitos y Leyendas en version web Android

Juego de cartas coleccionables por turnos que corre entero en el navegador, sin servidor ni
dependencias, y que también se instala en Android para jugar sin internet. Trae **Mitos y
Leyendas** (1005 cartas, de El Reto a Espíritu de Dragón) y **Pokémon** (de Base Set a Neo
Destiny), y permite crear juegos propios.

## Pokémon

<table>
<tr><th>Tablero</th><th>Construcción de mazos</th><th>Apertura de sobres</th></tr>
<tr>
<td><img src="docs/capturas/pokemon-tablero.jpg" alt="Tablero de Pokémon" width="260"></td>
<td><img src="docs/capturas/pokemon-mazos.jpg" alt="Construcción de mazos de Pokémon" width="260"></td>
<td><img src="docs/capturas/pokemon-sobres.jpg" alt="Apertura de sobres de Pokémon" width="260"></td>
</tr>
</table>

## Mitos y Leyendas

<table>
<tr><th>Tablero</th><th>Construcción de mazos</th><th>Apertura de sobres</th></tr>
<tr>
<td><img src="docs/capturas/myl-tablero.jpg" alt="Tablero de Mitos y Leyendas" width="260"></td>
<td><img src="docs/capturas/myl-mazos.jpg" alt="Construcción de mazos de Mitos y Leyendas" width="260"></td>
<td><img src="docs/capturas/myl-sobres.jpg" alt="Apertura de sobres de Mitos y Leyendas" width="260"></td>
</tr>
</table>

## Qué se puede hacer

- **Jugar** contra la IA, dos personas en el mismo dispositivo, con otra persona en línea o mirar IA contra IA.
- **Armar mazos**: carta a carta con filtros, desde una lista o un archivo `.txt`, completados
  automáticamente o a partir de los sobres abiertos. Quedan guardados y se pueden editar.
- **Abrir sobres** y completar la colección.
- **Crear tu propio juego**: cartas, habilidades, reglas, fases y mazos, o importarlos desde Excel o CSV.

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

- **Un juego nuevo:** en Inicio, **Subir reglas y cartas**, y elige los dos archivos y las imágenes.
- **Cartas nuevas en un juego que ya existe** (también Mitos y Leyendas o Pokémon): en **Crear →
  Cartas → Importar lista**, con la opción **Añadir**.

Lo importado desde la aplicación se guarda en ese navegador (hasta 1500 cartas por juego). Para llevarlo a otro equipo,
usa **Exportar archivo** en la versión web.

## Cómo jugar

**En un computador:** abre `web/creador/index.html` con doble clic.

**En un teléfono:** sirve la carpeta y entra desde el navegador:

```bash
python -m http.server -d web/creador 8000   # luego http://IP-DE-TU-PC:8000
```

**App de Android sin internet:** se construye en Ubuntu o Debian con un JDK.

```bash
sudo apt-get install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
herramientas/android/construir.sh taller-tcg.apk
```

La app se firma con la llave `~/.taller-android.keystore` (o la que indique `$LLAVE`). Guárdala:
para actualizar sin perder los mazos hay que firmar siempre con la misma. En la app no están el
juego en línea, la importación desde PDF ni la exportación a archivo.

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

## Licencia

El código está bajo [Apache 2.0](LICENSE).

**La licencia no cubre las cartas.** Sus nombres, textos e ilustraciones pertenecen a sus dueños (Fénix Entertainment;
Nintendo, Creatures, GAME FREAK y The Pokémon Company). Están aquí **solo para uso privado**: no
publiques ni redistribuyas el repositorio o la app sin su permiso.

La versión anterior en Python y pygame se retiró del repositorio; sigue en el historial de git.
