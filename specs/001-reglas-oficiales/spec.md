# Feature Specification: Reglas oficiales de Mitos y Leyendas en el motor

**Feature Branch**: `001-reglas-oficiales`

**Created**: 2026-07-14

**Status**: Draft

**Input**: User description: "Adaptar el manual de juego oficial de Mitos y
Leyendas a las especificaciones y a la lógica del juego." Referencia de
mecánicas: `docs/reglas_oficiales_resumen.md`.

## Contexto: delta entre el motor actual y el manual

| Regla | Motor actual | Manual oficial |
|---|---|---|
| Vida | Castillo de 20 puntos, mazo aparte de 40 | **El Castillo ES el mazo (50 cartas)**: el daño bota cartas; pierdes sin cartas |
| Robo | 1 carta al inicio del turno | 1 carta en la **Fase Final**; mano inicial 8 con **límite de 8** |
| Mulligan | No existe | Manos nuevas con una carta menos por repetición |
| Oro inicial | 0 (o bono del árbol) | 1 Oro sin habilidad del Castillo a la Reserva |
| Oro | Contador `oros_en_juego` / `oro_disponible` | Zonas **Reserva de Oro** y **Oro Pagado**; el Oro debe ser la primera carta de la Vigilia |
| Líneas | No existen (`agotado` aproximado) | **Línea de Defensa / Ataque / Apoyo**; solo bloquea quien está en Defensa |
| Combate | El bloqueador absorbe todo el daño | La **diferencia** de fuerzas pasa como daño al Castillo |
| Armas | Buff instantáneo (+fuerza permanente) | **Anexadas** a un portador; se destruyen si el portador sale |
| Tótems | No existen | Permanentes en Línea de Apoyo con efectos continuos |
| Razas | No existen | Atributo de Aliados con sinergias de habilidades |
| Respuestas | No existen | Guerra de Talismanes y Anulación |
| Habilidades continuas | No existen | "Tus aliados ganan 1 de fuerza", etc. |
| Destierro | No existe | Zona de exilio |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - El Castillo es el mazo (Priority: P1)

Como jugador quiero que mi mazo sea mi Castillo: el daño que recibo bota
cartas de mi mazo al cementerio y pierdo cuando me quedo sin cartas, tal como
en el juego de mesa. Incluye: mazo de 50 cartas, mano inicial de 8 con
mulligan decreciente, un Oro inicial en Reserva, robo en la Fase Final y
límite de mano de 8.

**Why this priority**: es el cambio de identidad del juego — convierte la
partida en una carrera de desgaste del mazo y habilita todas las demás reglas
del manual. Sin esto, el resto del manual no calza.

**Independent Test**: una partida IA vs IA completa bajo las reglas nuevas
termina cuando un Castillo se queda sin cartas; los tests codifican daño→botar
cartas, mulligan, robo en fase final y descarte sobre el límite de mano.

**Acceptance Scenarios**:

1. **Given** un jugador con 5 cartas en su Castillo, **When** recibe 5 o más
   puntos de daño, **Then** su Castillo queda vacío y pierde la partida de
   inmediato.
2. **Given** el inicio de una partida, **When** se preparan los jugadores,
   **Then** cada uno tiene 1 Oro en su Reserva (tomado del Castillo), 8 cartas
   en mano y su Castillo barajado con el resto.
3. **Given** un jugador que decide hacer mulligan dos veces, **When** roba su
   mano definitiva, **Then** tiene 6 cartas.
4. **Given** la Fase Final de un turno, **When** el jugador activo tiene 9 o
   más cartas tras robar, **Then** descarta hasta quedar con 8.
5. **Given** un daño de 3 al Castillo, **When** se asigna, **Then** las 3
   primeras cartas del Castillo van al Cementerio de su dueño una a una.

---

### User Story 2 - Zonas y combate por líneas (Priority: P1)

Como jugador quiero que mis Aliados se muevan entre Línea de Defensa y Línea
de Ataque, que los Oros pasen por Reserva/Oro Pagado, y que el combate asigne
la diferencia de fuerzas como daño a mi Castillo cuando bloqueo con un Aliado
más débil.

**Why this priority**: junto con la historia 1 forma el núcleo jugable del
manual; cambia las decisiones tácticas (atacar te deja sin bloqueadores).

**Independent Test**: tests de combate cubren los cuatro resultados de la
tabla de asignación de daño y la restricción "quien atacó no bloquea hasta
reagruparse"; una partida completa respeta el ciclo Agrupación→Vigilia→
Batalla→Final.

**Acceptance Scenarios**:

1. **Given** un atacante de fuerza 5 bloqueado por un Aliado de fuerza 2,
   **When** se asigna el daño, **Then** el bloqueador es destruido y el
   Castillo defensor bota 3 cartas.
2. **Given** un Aliado que atacó este turno (Línea de Ataque), **When** el
   rival contraataca antes de mi Agrupación, **Then** ese Aliado no puede
   bloquear.
3. **Given** un Aliado que entró en juego este turno, **When** se declaran
   atacantes, **Then** no puede ser declarado (pero sí puede bloquear).
4. **Given** una Vigilia donde ya jugué cualquier carta, **When** intento
   bajar un Oro, **Then** no está permitido (el Oro debe ser la primera carta
   de la fase).
5. **Given** costes pagados durante la Vigilia, **When** llega mi próxima
   Agrupación, **Then** los Oros de Oro Pagado vuelven a la Reserva.

---

### User Story 3 - Armas anexadas y Tótems (Priority: P2)

Como jugador quiero equipar Armas a un portador (que se pierden si el portador
sale del juego) y jugar Tótems que permanecen en la Línea de Apoyo modificando
la partida de forma continua.

**Why this priority**: completa los cinco tipos de carta del manual y habilita
el vocabulario de efectos continuos, pero el juego es viable sin ellos.

**Independent Test**: tests unitarios de anexar/destruir armas en cascada y de
tótems aplicando/retirando su efecto continuo; el constructor de mazos acepta
los tipos nuevos.

**Acceptance Scenarios**:

1. **Given** un Aliado con dos Armas anexadas, **When** el Aliado es
   destruido, **Then** ambas Armas van al Cementerio.
2. **Given** un Arma anexada que da +2 de fuerza, **When** se compara fuerza
   en combate, **Then** el portador usa su fuerza aumentada.
3. **Given** un Tótem "tus Aliados ganan 1 de Fuerza" en mi Línea de Apoyo,
   **When** el Tótem es destruido, **Then** mis Aliados vuelven a su fuerza
   normal.

---

### User Story 4 - Razas y sinergias (Priority: P2)

Como jugador quiero que mis Aliados tengan Raza y que existan habilidades que
interactúen con ella ("tus Aliados [Raza] ganan...", "destruye un Aliado
[Raza]"), para armar mazos temáticos.

**Why this priority**: da profundidad de construcción de mazos y es requisito
del formato de importación de cartas (spec 002), pero no bloquea el núcleo.

**Independent Test**: tests de efectos filtrados por raza; la raza se muestra
donde se muestra la carta.

**Acceptance Scenarios**:

1. **Given** un efecto "tus Aliados Chilote ganan +1 de fuerza" y una mesa con
   un Chilote y un Mapuche, **When** se aplica, **Then** solo el Chilote
   recibe el bono.

---

### User Story 5 - Guerra de Talismanes y Anulación (Priority: P3)

Como jugador quiero una ventana de respuesta: al declararse bloqueadores,
ambos jugadores (empezando por el defensor) pueden jugar Talismanes y
habilidades alternadamente; y quiero Talismanes de Anulación capaces de
cancelar una carta del rival cuando la juega.

**Why this priority**: es la capa más compleja del manual (interacción en el
turno rival). Aporta la profundidad "competitiva" pero exige rediseñar el
flujo de decisiones de las interfaces; se implementa al final.

**Independent Test**: tests del intercambio alternado defensor→atacante y de
una Anulación enviando la carta anulada al Cementerio sin efecto.

**Acceptance Scenarios**:

1. **Given** bloqueadores declarados, **When** comienza la Guerra de
   Talismanes, **Then** el defensor tiene la primera oportunidad de jugar un
   Talismán y luego se alterna hasta que ambos pasen.
2. **Given** un rival que juega un Aliado, **When** respondo con un Talismán
   de Anulación, **Then** el Aliado va al Cementerio sin entrar en juego y su
   coste queda pagado.
3. **Given** varios disparos simultáneos, **When** se resuelven, **Then** el
   jugador activo ordena y resuelve primero los suyos.

---

### Edge Cases

- Daño mayor que las cartas restantes del Castillo: se botan las que hay y el
  jugador pierde (no hay "daño sobrante" que importe).
- Robar con el Castillo vacío en la Fase Final: el jugador pierde la partida.
- Mulligan repetido hasta quedarse con 0 cartas: se permite hasta 1 carta como
  mínimo práctico; con 0 el jugador simplemente juega sin mano.
- Un Aliado destruido durante la Guerra de Talismanes antes de asignar daño:
  no participa de la comparación de fuerzas.
- Un bloqueador retirado tras declararse: el atacante pasa a no bloqueado y
  daña el Castillo.
- Efectos continuos duplicados (dos Tótems iguales): los bonos se suman.
- El Oro inicial cuando el mazo no contiene ningún Oro sin habilidad: se toma
  el primer Oro disponible; si no hay Oros, no se coloca ninguno.
- Compatibilidad: los mazos guardados de 40 cartas deben migrarse o validarse
  contra la regla nueva de 50.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El Castillo del jugador MUST ser su mazo: cada punto de daño
  recibido mueve la primera carta del Castillo al Cementerio de su dueño.
- **FR-002**: Un jugador MUST perder inmediatamente cuando su Castillo no
  tiene cartas (por daño o por robo imposible).
- **FR-003**: Los mazos MUST tener exactamente 50 cartas (se mantiene el
  máximo de 3 copias por carta, Oro libre).
- **FR-004**: La preparación MUST colocar 1 Oro sin habilidad del Castillo en
  la Reserva de cada jugador, barajar y repartir 8 cartas, y ofrecer mulligan
  con una carta menos por repetición.
- **FR-005**: El turno MUST seguir las fases: Agrupación (Oro Pagado→Reserva,
  Ataque→Defensa), Vigilia (un Oro opcional primero, luego cartas sin límite),
  Batalla Mitológica (atacantes→bloqueadores→respuestas→daño) y Fase Final
  (fin de efectos "por el turno", robo de 1 carta, descarte a 8).
- **FR-006**: Los Aliados MUST entrar a la Línea de Defensa; al atacar MUST
  moverse a la Línea de Ataque; solo los de la Línea de Defensa pueden
  bloquear; los que entraron este turno no pueden atacar.
- **FR-007**: La asignación de daño MUST seguir la tabla oficial: bloqueador
  más fuerte destruye al atacante; iguales se destruyen ambos; bloqueador más
  débil es destruido y la diferencia daña el Castillo; atacante sin bloquear
  daña con toda su fuerza.
- **FR-008**: Pagar costes MUST mover Oros de Reserva a Oro Pagado; los Oros
  en Oro Pagado no pueden usarse hasta la próxima Agrupación.
- **FR-009**: Las Armas MUST anexarse a un Aliado portador, aportar sus bonos
  mientras estén anexadas y destruirse cuando el portador salga del juego.
- **FR-010**: Los Tótems MUST entrar a la Línea de Apoyo y aplicar efectos
  continuos que cesan al salir del juego.
- **FR-011**: Los Aliados MUST tener Raza opcional y los efectos MUST poder
  filtrar por Raza.
- **FR-012**: El sistema de habilidades MUST soportar efectos continuos
  (recalculados según el estado de la mesa) además de los disparados.
- **FR-013**: La Batalla MUST incluir la Guerra de Talismanes: ventana
  alternada de Talismanes/habilidades empezando por el defensor.
- **FR-014**: MUST existir la Anulación: responder a una carta jugada y
  enviarla al Cementerio sin efecto.
- **FR-015**: MUST existir la zona de Destierro, separada del Cementerio.
- **FR-016**: Los disparos simultáneos MUST resolverse ordenados por el
  jugador activo primero, luego el oponente.
- **FR-017**: Las interfaces (consola y pygame) MUST reflejar las zonas
  nuevas: cartas restantes del Castillo, Reserva/Oro Pagado, líneas de
  Defensa/Ataque/Apoyo, Cementerio y Destierro.
- **FR-018**: Los mazos guardados en formato anterior (40 cartas) MUST
  detectarse y guiarse a migración (rellenar con Oros o pedir edición).
- **FR-019**: El árbol de habilidades MUST re-mapearse a las reglas nuevas
  (p. ej. "castillo_extra" pasa a "cartas extra de Castillo").

### Key Entities

- **Castillo**: mazo-vida del jugador; fuente de robo y receptor de daño.
- **Zona**: Mano, Castillo, Cementerio, Destierro, Línea de Defensa, Línea de
  Ataque, Línea de Apoyo, Reserva de Oro, Oro Pagado.
- **Arma anexada**: relación arma→portador con ciclo de vida dependiente.
- **Tótem**: permanente con efecto continuo asociado a su presencia.
- **Raza**: atributo de Aliado usado como filtro de efectos.
- **Ventana de respuesta**: turno alternado de decisiones dentro de la Batalla.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Una partida IA vs IA completa bajo reglas nuevas termina con un
  ganador en menos de 200 turnos en el 100% de 20 semillas distintas.
- **SC-002**: Cada regla del resumen (`docs/reglas_oficiales_resumen.md`)
  tiene al menos un test que la codifica; la suite completa pasa.
- **SC-003**: Las historias P1 son jugables de punta a punta en la GUI y en
  consola (partida completa contra la IA sin errores).
- **SC-004**: Un jugador que conoce el juego de mesa reconoce el flujo del
  turno sin leer documentación (validación manual con el demo HTML).

## Assumptions

- El modo "clásico" actual (castillo de 20 puntos) se reemplaza, no se
  mantiene en paralelo; el manual pasa a ser la única regla.
- Las cartas base existentes se rebalancean al nuevo tamaño de mazo (50) en
  esta misma feature, sin esperar la importación externa (spec 002).
- La IA se adapta con heurísticas equivalentes (no se exige que "juegue bien"
  la Guerra de Talismanes en la primera versión: puede pasar siempre).
- Los bonos del árbol de habilidades se re-mapean con equivalencias simples y
  se re-balancean después con datos de partidas.
- P5 (respuestas/Anulación) puede entregarse en una iteración posterior sin
  bloquear P1–P4.
