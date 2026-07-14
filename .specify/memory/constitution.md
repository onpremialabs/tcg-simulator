# Constitución de Criatures TCG

Principios que gobiernan el desarrollo de Criatures TCG — Mitos del Sur,
un videojuego de cartas por turnos inspirado en la mitología chilena.

## Principios fundamentales

### I. El motor manda (núcleo independiente de la interfaz)
Toda la lógica del juego (reglas, fases, combate, habilidades) vive en el
núcleo (`motor.py`, `cartas.py`, `habilidades.py`, `jugador.py`) y no conoce
ninguna interfaz. Las interfaces (consola, pygame, futuras) consumen el motor
a través de controladores que implementan las decisiones de un jugador
(`elegir_oro`, `fase_principal`, `elegir_atacantes`, `elegir_bloqueos`,
`elegir_aliado`). Ninguna regla del juego puede implementarse dentro de una
escena, un widget o un menú.

### II. Español consistente
El código, los comentarios, los mensajes al jugador y la documentación se
escriben en español, incluidos los identificadores (clases, funciones,
variables). Las cartas y habilidades usan nombres de la mitología chilena y
del universo del juego.

### III. Habilidades como datos, no como casos especiales
Las cartas nuevas se crean combinando efectos existentes del sistema de
habilidades (disparadores `al_entrar`, `al_atacar`, `al_morir`, `al_jugar` y
fábricas de efectos). Si una carta necesita lógica nueva, primero se agrega el
efecto genérico y parametrizable a `habilidades.py`; los `if nombre_carta ==`
dentro del motor están prohibidos.

### IV. Probado y verificable (NO NEGOCIABLE)
Todo cambio de lógica lleva pruebas en `tests/` (unittest, sin dependencias
externas). La suite completa debe pasar antes de cada commit, incluidas las
pruebas de humo de la GUI en modo headless (SDL dummy). Las funciones nuevas
del juego se verifican además con partidas reales (IA vs IA o guion sobre la
GUI) y, cuando cambian pantallas, con capturas regeneradas del demo HTML.

### V. Núcleo liviano, dependencias justificadas
El núcleo del juego usa solo la biblioteca estándar de Python (3.10+). Las
dependencias de ejecución se limitan a la interfaz (pygame, en
`requirements.txt`); las herramientas de desarrollo van en
`requirements-dev.txt`. Agregar una dependencia nueva exige justificar por qué
no basta la biblioteca estándar y verificar su legitimidad en PyPI.

## Restricciones adicionales

- **Persistencia simple**: el estado del jugador (perfil, mazos, cartas
  personalizadas) se guarda en JSON legible junto al proyecto; nada de bases
  de datos mientras no exista una necesidad demostrada.
- **Reglas del mazo**: 40 cartas exactas, máximo 3 copias por carta (el Oro es
  libre). Cualquier modo de juego nuevo respeta las fases del turno:
  agrupación, vigilia, oro, principal, ataque y final.
- **Información oculta**: ninguna interfaz debe revelar la mano de un jugador
  a su rival (en hotseat, mediante la cortina de traspaso) ni el contenido u
  orden del Castillo de nadie (sus cartas están boca abajo y solo se revelan
  al salir de él: botadas, removidas, desterradas, robadas o por habilidad).
- **Progresión justa**: los bonos del árbol de habilidades solo aplican contra
  la IA; los duelos entre humanos se juegan sin bonos.
- **Compatibilidad de fuentes**: la GUI usa la fuente por defecto de pygame;
  los textos visibles deben limitarse a caracteres latin-1 (sin emojis).

## Flujo de desarrollo

- Las funcionalidades nuevas parten de una especificación en `specs/` usando
  Spec Kit: `/speckit-specify` → `/speckit-plan` → `/speckit-tasks` →
  `/speckit-implement`, con `/speckit-clarify` cuando la petición sea ambigua.
- Tras cambios de código se regenera el grafo de conocimiento
  (`graphify update .`) y, si cambió la interfaz, el demo
  (`python herramientas/generar_demo.py`).
- Los commits son descriptivos y en español; el trabajo se hace en ramas y se
  integra por pull request.

## Gobernanza

Esta constitución prevalece sobre cualquier otra convención del proyecto. Toda
especificación, plan o revisión debe verificar el cumplimiento de estos
principios; una desviación exige justificación explícita en el plan
(`Complexity Tracking`) o una enmienda a este documento. Las enmiendas se
documentan en el propio commit que las introduce, con su motivación.

**Versión**: 1.1.0 | **Ratificada**: 2026-07-14 | **Última enmienda**: 2026-07-15
