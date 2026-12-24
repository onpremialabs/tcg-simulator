# Taller TCG — creador de juegos de cartas en la web

Diseña un juego de cartas y pruébalo sin salir del navegador. Sin servidor, sin
compilación y sin dependencias: el tablero es WebGL2 propio.

## Abrirlo

Abre `index.html` con doble clic, o sirve la carpeta (por ejemplo con GitHub Pages).
En un teléfono hace falta servirla: el archivo suelto no encuentra los demás.

## Qué se puede cambiar

- **Cartas**: tipo, coste, fuerza, vida, facción, rareza, palabras clave, hasta cuatro
  habilidades (cuándo, efecto, objetivo, condición) e ilustración generada o subida.
- **Reglas**: puntos de vida o mazo como vida, recurso automático o por cartas, ataque
  directo, con bloqueo o activa y banca, premios, tributos, trampas, daño o comparación de fuerzas, y fases del turno reordenables.
- **Mazos**: a mano o completados automáticamente, con curva de coste.

## Jugar

- **Mitos y Leyendas** (juego inicial): las 599 cartas de El Reto, Mundo Gótico, La Ira del
  Nahual y Ragnarok con sus imágenes, y las reglas del manual de Primera Era (oro inicial, cambio de
  mano, Guerra de Talismanes, robo al final). 296 de las 442 cartas con texto ejecutan su habilidad
  completa; las demás se juegan sin ella y lo avisan.
- **Mazos**: «Crear mazo» arma uno por raza y edición, copia otro o parte vacío. «Probar mazo» lo
  juega contra la máquina sin salir del editor.
- **Inicio**: elige un juego de base (estilo Mitos y Leyendas, Pokémon o Yu-Gi-Oh, con cartas
  propias) y juega al instante. La guía «Cómo se juega» se redacta sola desde las reglas.
- **Jugar**: contra la IA, dos personas en un dispositivo, otra persona en línea o IA contra IA.
  El laboratorio simula 200 partidas y muestra qué mazo o carta pesa demasiado.
- **Sobres**: seis cartas del juego abierto, una rara o épica asegurada. Se gana uno por victoria
  y uno por día. La colección es de este navegador y no limita los mazos.

## Subir reglas y cartas

«Subir reglas y cartas» admite reglas en texto (`clave: valor`), PDF con texto o JSON, y cartas en
`.xlsx`, CSV o texto, con sus imágenes emparejadas por nombre de archivo. Lo que el motor no sabe
ejecutar queda en la carta como «Texto pendiente» y no tiene efecto. En claude.ai, «Convertir con
Claude» pasa un manual libre a ese formato para que lo revises.

## Jugar en línea

El navegador de quien crea la sala manda: valida cada jugada y envía al otro solo lo que puede ver.

- En claude.ai: un código de cinco letras. Ambos necesitan cuenta y acceso de colaborador a la página.
- En cualquier otro sitio: conexión directa (WebRTC) copiando un código de ida y otro de vuelta.
  No hay servidor de retransmisión, así que algunas redes móviles pueden impedirla.

Los proyectos se guardan en el navegador (IndexedDB). Exporta el JSON para respaldarlos.
El formato es propio (`taller-tcg/1`) y todavía no es intercambiable con `juegos/<id>/juego.json`.

## Añadir un efecto

1. En `catalogo.js`, una entrada en `EFECTOS` (nombre, objetivos admitidos y texto).
2. En `motor.js`, su `case` en `resolver`.
3. Una prueba en `tests/motor.test.js`.

El editor, el texto de la carta y la IA lo recogen solos.

## Pruebas

    node --test web/creador/tests/*.test.js

## Cartas de Primera Era

`primera_era.js` y `galeria/` se generan; no se editan a mano:

```bash
python herramientas/primera_era/descargar.py descarga   # listado e imágenes (API oficial)
node herramientas/primera_era/generar.js descarga       # escribe la web
```

Las habilidades se traducen a datos en `herramientas/primera_era/habilidades.js`. Solo entra ahí una
carta si se ejecuta entera. Textos e ilustraciones son de Fénix Entertainment: están para uso
privado y hace falta su permiso para publicarlos.
