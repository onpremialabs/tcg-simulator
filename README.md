# Taller TCG — Mitos y Leyendas y Pokémon en el navegador y en Android

Juego de cartas coleccionables por turnos que corre entero en el navegador, sin servidor ni
dependencias, y que también se instala en Android para jugar sin internet. Trae **Mitos y
Leyendas** (1005 cartas, de El Reto a Espíritu de Dragón) y **Pokémon** (de Base Set a Neo
Destiny), y permite crear juegos propios.

<p align="center">
  <img src="docs/capturas/inicio.jpg" alt="Pantalla de inicio de Mitos y Leyendas" width="260">
  <img src="docs/capturas/partida.jpg" alt="Partida de Mitos y Leyendas con sus líneas, Castillo y zonas de Oro" width="260">
  <img src="docs/capturas/mazos.jpg" alt="Constructor de mazos con filtros por rareza, raza y edición" width="260">
</p>
<p align="center">
  <img src="docs/capturas/sobres.jpg" alt="Apertura de sobres" width="260">
  <img src="docs/capturas/pokemon.jpg" alt="Partida de Pokémon con banca, premios y lanzamiento de moneda" width="260">
</p>

## Qué se puede hacer

- **Jugar** contra la IA, dos personas en el mismo dispositivo, con otra persona en línea o mirar IA contra IA.
- **Armar mazos**: carta a carta con filtros, desde una lista o un archivo `.txt`, completados
  automáticamente o a partir de los sobres abiertos. Quedan guardados y se pueden editar.
- **Abrir sobres** y completar la colección.
- **Crear tu propio juego**: cartas, habilidades, reglas, fases y mazos, o importarlos desde Excel o CSV.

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
