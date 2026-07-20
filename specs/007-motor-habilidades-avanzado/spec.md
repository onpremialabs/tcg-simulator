# Feature Specification: Motor de habilidades avanzado (parte 1: recurso y mesa)

**Feature Branch**: `007-motor-habilidades-avanzado`

**Created**: 2026-07-20

**Status**: Draft

**Input**: User description: "Mecánicas avanzadas del set VK que quedan fuera del extractor de la spec 006: reducción de coste al jugar, agrupar recurso, rebote a la mano y robo de control."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Reducción de coste al jugar una carta (Priority: P1)

Muchas cartas VK cuestan menos según el tablero propio: "Cuando juegues esta
carta, reduce su coste en 1 por cada Eterno que controles". Hoy esa reducción
no ocurre: la carta cuesta su valor impreso y a veces no se puede pagar. Con
esta funcionalidad, el coste efectivo de la carta se calcula restando la
reducción evaluada contra el estado propio del jugador (con piso 0), de modo
que la IA (y el humano) pueden pagarla más barata y jugarla.

**Why this priority**: es el bucket más grande (22 cartas) y el que más
cambia qué se puede jugar cada turno; sin él, cartas caras clave quedan
muertas en la mano.

**Independent Test**: dar a un jugador 3 Eternos en mesa y una carta "reduce
su coste en 1 por cada Eterno que controles" de coste 5 en mano con 2 Oros;
comprobar que su coste efectivo es 2 y que puede jugarse.

**Acceptance Scenarios**:

1. **Given** un Aliado de coste 5 con "reduce su coste en 1 por cada Eterno
   que controles" y 3 Eterno propios, **When** se evalúa su coste, **Then**
   es 2.
2. **Given** la misma carta sin Eternos propios, **When** se evalúa, **Then**
   su coste es el impreso (5).
3. **Given** "reduce su coste en 5" y un coste base de 3, **When** se evalúa,
   **Then** el coste efectivo es 0 (nunca negativo).
4. **Given** "reduce su coste en 2 si controlas Héroes" con un Héroe propio,
   **When** se evalúa, **Then** baja 2; sin Héroes, no baja.

---

### User Story 2 - Agrupar recurso (Priority: P2)

"Agrupa el Oro objetivo" / "agrupa hasta N Oros" devuelve cartas de Oro
Pagado a la Reserva, dándote recurso extra este turno. Hoy no ocurre. Con la
funcionalidad, al dispararse el efecto, N cartas pasan de Oro Pagado a la
Reserva del jugador.

**Why this priority**: 9 cartas; da tempo (más Oro disponible) y habilita
jugadas grandes el mismo turno.

**Acceptance Scenarios**:

1. **Given** un jugador con 3 cartas en Oro Pagado y un efecto "agrupa hasta 2
   Oros", **When** se dispara, **Then** 2 cartas vuelven a la Reserva y queda
   1 en Oro Pagado.
2. **Given** un jugador sin Oro Pagado, **When** se dispara "agrupa 2 Oros",
   **Then** no pasa nada (sin error).

---

### User Story 3 - Rebote a la mano y robo de control (Priority: P3)

- **Rebote**: "sube a la Mano de su dueño el Aliado objetivo" saca un aliado
  de juego y lo devuelve a la mano de su dueño (sin morir; sus armas van al
  Cementerio, como cualquier salida de juego).
- **Robo de control**: "ganas el control del Aliado objetivo" mueve un aliado
  rival a tu Línea de Defensa; queda bajo tu control.

**Why this priority**: pocas cartas (3 + 3) pero añaden interacción de mesa
distinta del combate (quitar amenazas sin destruir, robar la del rival).

**Acceptance Scenarios**:

1. **Given** un aliado rival en juego y un efecto de rebote, **When** se
   dispara, **Then** ese aliado vuelve a la mano de su dueño y deja la mesa.
2. **Given** un aliado rival y un efecto de robo de control, **When** se
   dispara, **Then** ese aliado pasa a tu Línea de Defensa y cuenta como tuyo.

---

### Edge Cases

- Reducción que referencia estado del rival ("por cada carta en el Cementerio
  del jugador objetivo") o el historial del turno ("si jugaste Eternos este
  turno"): NO se soporta en esta parte; la carta conserva su coste impreso y
  queda parcial.
- Robar el control de un aliado con "inmunidad": no es objetivo válido (como
  cualquier efecto de objetivo rival).
- Rebote de un aliado con armas anexadas: las armas van al Cementerio (regla
  existente de salida de juego); el aliado vuelve limpio a la mano.
- Reducción de coste combinada con exhumar/retorno (jugar desde otra zona):
  la reducción se evalúa igual sobre el estado propio al pagar.
- Coste efectivo nunca baja de 0.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE calcular un **coste efectivo** de una carta al
  jugarla, restando del coste impreso la reducción declarada, con piso 0.
- **FR-002**: La reducción DEBE soportar: "en N por cada <raza> que controles"
  (Eterno/Tenebris/Héroe/Dragón u otra raza), "por cada Aliado que controles",
  "por cada carta en tu Mano", "por cada Aliado en juego" (propios), y "en N
  si controlas <raza>" (condicional simple sobre el tablero propio).
- **FR-003**: El coste efectivo DEBE usarse en la comprobación de pago y en el
  cobro (Reserva → Oro Pagado), y ser el que la interfaz muestra al jugador.
- **FR-004**: DEBE existir un efecto **agrupar recurso** que devuelve N cartas
  de Oro Pagado a la Reserva del jugador (o menos si no hay tantas).
- **FR-005**: DEBE existir un efecto **rebote** que saca el aliado objetivo de
  juego y lo devuelve a la mano de su dueño, sin dispararse "al morir"; sus
  armas van al Cementerio.
- **FR-006**: DEBE existir un efecto **robo de control** que mueve el aliado
  objetivo rival a la Línea de Defensa del jugador que lo roba.
- **FR-007**: El extractor de vocabulario DEBE reconocer las frases de estas
  cuatro mecánicas y conectarlas a efectos genéricos y parametrizables (o, en
  la reducción de coste, a un descriptor evaluado por el motor), sin casos por
  nombre de carta (constitución III).
- **FR-008**: La IA DEBE valorar los efectos nuevos: no agrupar sin Oro
  Pagado, no rebotar/robar sin objetivos rivales, y tener en cuenta el coste
  efectivo (más barato = más jugable).
- **FR-009**: El importador DEBE reportar cuántas cartas ejecutan cada
  mecánica nueva (medición antes/después).
- **FR-010**: Fuera de alcance de esta parte (spec 008): búsqueda/tutor en el
  Castillo (información oculta), jugar cartas desde el Castillo/Cementerio/
  Destierro sin pagar (recursión), y las reducciones que dependen del rival o
  del historial del turno.

### Key Entities

- **Descriptor de reducción de coste**: cantidad + criterio (por raza, por
  aliados, por cartas en mano, por aliados en juego; o condicional por raza),
  evaluado contra el estado propio del jugador al pagar.
- **Coste efectivo**: coste impreso menos la reducción, con piso 0; el valor
  real que se paga y se muestra.
- **Efectos de mesa nuevos**: agrupar recurso, rebote, robo de control, cada
  uno como fábrica genérica etiquetada para la IA.

## Success Criteria *(mandatory)*

### Measurable Outcomes

> **Nota de medición.** De las 22 cartas con "reduce su coste", solo **11**
> son auto-referenciales (miran el tablero/mano propios); las otras dependen
> del rival ("Cementerio del jugador objetivo") o del historial del turno
> ("si jugaste Eternos este turno") o de una acción previa ("Si lo haces,
> reduce…") — fuera de alcance (FR-010). Además, "rebote" existe como efecto
> genérico pero **ninguna carta VK usa la frase de un solo objetivo** (las del
> set son multi-objetivo "sube a la Mano N Aliados que controle"), así que se
> deja implementado para reglas propias y futuras. Los criterios reflejan lo
> medido.

- **SC-001**: Al menos **11** cartas del set VK aplican una reducción de coste
  real (coste efectivo < impreso en algún estado de tablero), verificable con
  el reporte del importador.
- **SC-002**: Reducción de coste (11), agrupar (6) y robo de control (1)
  tienen cartas del set que las ejecutan; rebote queda implementado y probado
  aunque sin carta VK que lo dispare con la frase de un objetivo.
- **SC-003**: Una carta cara con reducción por raza se vuelve pagable cuando
  el tablero propio la abarata, y la IA la juega en esa situación.
- **SC-004**: 20 partidas IA vs IA con el set VK terminan con ganador sin
  cuelgues, y el registro muestra agrupar/rebote/robo disparándose.
- **SC-005**: La suite completa sigue en verde; ninguna carta se rechaza al
  importar por causa de estas mecánicas.

## Assumptions

- Todas las reducciones dentro de alcance son **auto-referenciales** (miran el
  tablero, la mano o el Cementerio del propio jugador), por lo que el coste
  efectivo puede calcularse desde el estado del jugador que juega la carta.
- "Por cada Aliado en juego" se interpreta como los aliados **propios** en
  esta parte (la variante que cuenta ambos bandos se difiere con las que
  dependen del rival).
- El objetivo de rebote/robo lo elige el controlador con la maquinaria de
  objetivos existente; esta spec no cambia esa mecánica.
- El robo de control mueve el aliado a la Línea de Defensa (entra "en
  agrupación", puede atacar el turno siguiente); efectos temporales tipo
  "hasta la Fase Final" se aproximan como permanentes por ahora y se
  documentan como pendientes de afinar.
- La cobertura total del set (búsqueda, jugar-desde-zona, temporales exactos)
  es objeto de la spec 008.
