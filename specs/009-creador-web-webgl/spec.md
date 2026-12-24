# Spec 009 — Creador de TCG en la web con WebGL

**Creada**: 2026-12-24 · **Estado**: implementada (v2)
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
- **H6 (P1) Subir.** Carga reglas y listado de cartas de un juego existente y lo simula.
- **H7 (P1) Estilos base.** Parte de reglas estilo Mitos y Leyendas, Pokémon o Yu-Gi-Oh y las amplía.
- **H8 (P1) En línea.** Dos personas juegan cada una en su navegador.
- **H9 (P2) Jugar primero.** Una portada permite jugar al instante, leer la guía, abrir sobres y coleccionar.

## Requisitos

- **RF-1** Todo corre en el navegador: sin servidor, sin instalación, sin compilación.
- **RF-2** El motor no conoce ningún juego: solo lee la definición (constitución 0 y III).
- **RF-3** Las reglas viven en `motor.js`, que no toca pantalla ni red (constitución I).
- **RF-4** Una definición importada se normaliza; los errores nombran el campo y el motivo.
- **RF-5** La IA solo usa información pública y su propia mano.
- **RF-6** Sin WebGL2, el editor funciona y se puede jugar con la lista de acciones.
- **RF-7** El importador informa de lo que no entiende; nunca ejecuta una habilidad a medias.
- **RF-8** En línea, el invitado no recibe mano, trampas, premios, orden del mazo ni azar del rival.
- **RF-9** La guía y los sobres se derivan de la definición del juego, sin casos por juego.

## Criterios de éxito

- **CE-1** Las plantillas completan 40 partidas IA contra IA cada una sin errores.
- **CE-2** Un juego nuevo hecho solo en el editor se puede jugar hasta el final.
- **CE-3** El tablero y el editor se usan en un teléfono de 390 px sin desbordes.
- **CE-4** El Excel de 223 cartas VK se importa y se juega con él hasta el final.
- **CE-5** Dos navegadores completan una partida en línea con el mismo estado, aun perdiendo mensajes.

## Fuera de alcance (v2)

Cuentas, ranking, emparejamiento, torneos, intercambio de cartas, sincronizar entre dispositivos y
la pila de respuestas (Relámpago, Anulación).
