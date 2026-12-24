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
  directo o con bloqueo, daño o comparación de fuerzas, y fases del turno reordenables.
- **Mazos**: a mano o completados automáticamente, con curva de coste.
- **Jugar**: contra la IA, dos personas en un dispositivo o IA contra IA. El laboratorio
  simula 200 partidas y muestra qué mazo o carta pesa demasiado.

Los proyectos se guardan en el navegador (IndexedDB). Exporta el JSON para respaldarlos.
El formato es propio (`taller-tcg/1`) y todavía no es intercambiable con `juegos/<id>/juego.json`.

## Añadir un efecto

1. En `catalogo.js`, una entrada en `EFECTOS` (nombre, objetivos admitidos y texto).
2. En `motor.js`, su `case` en `resolver`.
3. Una prueba en `tests/motor.test.js`.

El editor, el texto de la carta y la IA lo recogen solos.

## Pruebas

    node --test web/creador/tests/*.test.js
