# Spec 009 — Creador de TCG en la web con WebGL

**Creada**: 2026-12-24 · **Estado**: implementada (v1)
**Petición**: "quiero generar un creador de tcg game pero que funcione 100% en la web con webGL".

## Historias

- **H1 (P1) Diseñar cartas.** Quien diseña crea cartas (tipo, coste, fuerza, vida,
  facción, rareza, palabras clave, habilidades, ilustración) y ve la carta en 3D mientras edita.
- **H2 (P1) Diseñar reglas.** Cambia cómo se gana, el recurso, el combate y las fases del
  turno (orden, nombre, repetición) sin programar.
- **H3 (P1) Probar.** Juega su propio juego contra la IA, entre dos personas en el mismo
  equipo, o mirando IA contra IA, en un tablero WebGL táctil.
- **H4 (P2) Medir.** Simula partidas y ve si el juego está equilibrado.
- **H5 (P2) Conservar.** Los proyectos se guardan en el navegador y se exportan e importan como JSON.

## Requisitos

- **RF-1** Todo corre en el navegador: sin servidor, sin instalación, sin compilación.
- **RF-2** El motor no conoce ningún juego: solo lee la definición (constitución 0 y III).
- **RF-3** Las reglas viven en `motor.js`, que no toca pantalla ni red (constitución I).
- **RF-4** Una definición importada se normaliza; los errores nombran el campo y el motivo.
- **RF-5** La IA solo usa información pública y su propia mano.
- **RF-6** Sin WebGL2, el editor funciona y se puede jugar con la lista de acciones.

## Criterios de éxito

- **CE-1** Las plantillas completan 40 partidas IA contra IA cada una sin errores.
- **CE-2** Un juego nuevo hecho solo en el editor se puede jugar hasta el final.
- **CE-3** El tablero y el editor se usan en un teléfono de 390 px sin desbordes.

## Fuera de alcance (v1)

Juego en línea, cuentas, sincronizar entre dispositivos, pila de respuestas (Relámpago,
Anulación) e importar las 223 cartas VK, que tienen su propio motor en Python.
