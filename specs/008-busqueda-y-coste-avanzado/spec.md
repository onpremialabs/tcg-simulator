# Feature Specification: Búsqueda en el Castillo y reducción de coste avanzada

**Feature Branch**: `008-busqueda-y-coste-avanzado`

**Created**: 2026-07-20

**Status**: Draft

**Input**: User description: "Parte 2 del motor de habilidades avanzado (spec 007 dif.): búsqueda/tutor en el Castillo (información oculta) y las reducciones de coste que dependen del rival o del historial del turno."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Búsqueda/tutor en el Castillo (Priority: P1)

Varias cartas VK dicen "Cuando entra en juego, busca una carta [de un tipo]
en tu Castillo y ponla en tu Mano". Hoy no ocurre. Con esta funcionalidad, al
entrar la carta, su dueño elige una carta de su Castillo que cumpla el filtro
(cualquiera, un Aliado, un Tótem o un Oro), la sube a su Mano, y el Castillo
se baraja para preservar la información oculta.

**Why this priority**: es la mecánica marquesina que faltaba —buscar en la
zona oculta— y el mayor bucket limpio restante (Skidbladnir, Freyr, Grabak,
Reindeer…). Introduce el patrón "el controlador elige de una zona oculta",
reutilizable a futuro.

**Independent Test**: jugar Freyr ("busca un Tótem en tu Castillo y ponlo en
tu Mano") con un Tótem en el Castillo; comprobar que ese Tótem pasa a la Mano
y el resto del Castillo sigue oculto (barajado).

**Acceptance Scenarios**:

1. **Given** un Castillo con al menos un Tótem y "busca un Tótem…", **When**
   entra la carta, **Then** un Tótem del Castillo pasa a la Mano.
2. **Given** "busca una carta en tu Castillo…" (sin filtro), **When** entra,
   **Then** su dueño sube una carta cualquiera a su Mano.
3. **Given** un filtro sin coincidencias en el Castillo (p. ej. "busca un
   Tótem" sin Tótems), **When** entra, **Then** no pasa nada (sin error).
4. **Given** cualquier búsqueda, **When** se resuelve, **Then** el Castillo
   queda barajado (no se filtra su orden).

---

### User Story 2 - Reducción de coste dependiente del rival y del turno (Priority: P2)

Completa la reducción de coste de la spec 007 con las formas que quedaron
fuera: "reduce su coste en N por cada carta en el Cementerio del jugador
objetivo" (mira el Cementerio rival), "reduce su coste en N si jugaste
<raza> este turno" (historial del turno), y "si tienes X o menos cartas en tu
Mano, reduce su coste en N" (umbral de mano). El coste efectivo se calcula
igual que en la 007, ahora con acceso al estado del rival y del turno.

**Why this priority**: cierra el tema de reducción de coste (empezado en la
007) para que ninguna de esas cartas quede a coste impreso por una limitación
del motor.

**Acceptance Scenarios**:

1. **Given** "reduce su coste en 1 por cada carta en el Cementerio del jugador
   objetivo" con 4 cartas en el Cementerio rival y coste 6, **When** se
   evalúa, **Then** el coste efectivo es 2.
2. **Given** "reduce su coste en 2 si jugaste Eternos este turno" y un Eterno
   ya jugado este turno, **When** se evalúa, **Then** baja 2; si no se jugó
   ningún Eterno este turno, no baja.
3. **Given** "si tienes 4 o menos cartas en tu Mano, reduce su coste en 2" con
   3 cartas en Mano, **When** se evalúa, **Then** baja 2; con 5, no baja.

---

### Edge Cases

- Búsqueda en el Castillo rival ("busca en el Castillo del jugador objetivo")
  o "ponlos boca arriba bajo esta carta": NO se soporta en esta parte (otra
  mecánica); esas cartas quedan parciales.
- "Si jugaste Eternos este turno" cuenta los Aliados de esa raza que ENTRARON
  en juego este turno antes de la carta actual (el propio no cuenta a sí mismo).
- Reducción por Cementerio rival con Cementerio vacío: no reduce.
- Coste efectivo nunca baja de 0 (regla de la 007).
- Barajar el Castillo tras buscar preserva la información oculta (constitución).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: DEBE existir un efecto **búsqueda en el Castillo** que reúne las
  cartas del Castillo propio que cumplen un filtro (cualquiera / Aliado /
  Tótem / recurso), deja que el controlador elija una, la sube a la Mano y
  **baraja** el Castillo.
- **FR-002**: El controlador (IA y humano) DEBE poder elegir la carta buscada;
  la IA usa una heurística (la más valiosa/jugable). Si un controlador no
  implementa la elección, se toma un valor por defecto razonable.
- **FR-003**: El extractor DEBE reconocer "busca [un Aliado | un Tótem | un
  Oro | una carta] en tu Castillo y ponl{a,o} en tu Mano" (Castillo propio, a
  la Mano) y conectarlo al efecto, sin casos por nombre de carta.
- **FR-004**: El descriptor de reducción de coste DEBE soportar además: por
  cada carta en el Cementerio del rival, condicional "si jugaste <raza> este
  turno", y umbral "si tienes X o menos cartas en tu Mano".
- **FR-005**: El motor DEBE registrar qué razas de Aliado entraron en juego en
  el turno en curso, para evaluar la condición de historial del turno; se
  reinicia al comenzar cada turno.
- **FR-006**: El cálculo del coste efectivo con dependencias del rival/turno
  DEBE seguir con piso 0 y usarse en la comprobación de pago y el cobro.
- **FR-007**: La IA DEBE valorar la búsqueda (útil si el Castillo tiene una
  carta que cumpla el filtro).
- **FR-008**: Fuera de alcance (spec 009): jugar cartas desde el Castillo/
  Cementerio/Destierro sin pagar su coste (recursión), búsqueda en el Castillo
  rival, y "ponlos boca arriba bajo esta carta" (incrustar/presagiar).

### Key Entities

- **Filtro de búsqueda**: el criterio que una carta del Castillo debe cumplir
  (cualquiera, Aliado, Tótem, recurso).
- **Descriptor de reducción (ampliado)**: además de lo de la 007, criterios
  que miran el Cementerio rival, el historial de razas del turno y el tamaño
  de la Mano.
- **Historial de razas del turno**: el conjunto de razas de Aliado que
  entraron en juego en el turno en curso.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Al menos **4** cartas del set VK ejecutan una búsqueda en el
  Castillo que sube una carta a la Mano (antes: 0), verificable en pruebas y
  en el registro de partida. *(Medido: 5 — Skidbladnir, Reindeer, Grabak,
  Freyr, Liosafal; requirió corregir que Armas y Tótems conservaran sus
  habilidades extraídas.)*
- **SC-002**: Al menos **5** cartas VK más aplican una reducción de coste que
  antes no se evaluaba (Cementerio rival, historial del turno, umbral de
  mano), completando la reducción iniciada en la 007.
- **SC-003**: El Castillo queda barajado tras cada búsqueda (información
  oculta preservada), verificado en prueba.
- **SC-004**: 20 partidas IA vs IA con el set VK terminan con ganador sin
  cuelgues, y el registro muestra búsquedas disparándose.
- **SC-005**: La suite completa sigue en verde; ninguna carta se rechaza al
  importar por causa de estas mecánicas.

## Assumptions

- La búsqueda es sobre el Castillo **propio** y a la **Mano**; las variantes
  sobre el Castillo rival o a otras zonas se difieren.
- "Jugaste <raza> este turno" se evalúa por las razas de Aliado que entraron
  en juego en el turno en curso (registro del motor).
- La reducción por Cementerio rival y las condicionales del turno se evalúan
  con la referencia del jugador a su partida (motor), manteniendo `coste_de`
  como el único lugar de cálculo.
- El número de cartas tocadas es modesto: tras las specs 006 y 007, el resto
  del set es de cola larga (muchos efectos únicos de 1-3 cartas); esta entrega
  cierra los dos hilos limpios que quedaban (tutor y reducción de coste).
