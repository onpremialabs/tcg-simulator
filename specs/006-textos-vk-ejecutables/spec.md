# Feature Specification: Textos de cartas VK ejecutables

**Feature Branch**: `006-textos-vk-ejecutables`

**Created**: 2026-07-20

**Status**: Draft

**Input**: User description: "Ejecutar los textos oficiales de las cartas VK que hoy no se disparan mediante un extractor de patrones de lenguaje natural que los mapea al vocabulario de efectos, subiendo cartas de parcial/pendiente a jugable sin casos especiales por nombre de carta."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Las habilidades "al entrar" y "al jugar" ocurren de verdad (Priority: P1)

Hoy, cuando un aliado VK con "Cuando entra en juego, el jugador objetivo
bota 3 cartas" entra al campo, **no pasa nada**: el motor solo corre sus
palabras clave iniciales (furia, barrera…) y el resto del texto oficial se
ignora. Con esta funcionalidad, el motor lee ese texto, lo reconoce como un
disparador `al_entrar` con el efecto `botar_rival(3)`, y **bota 3 cartas** del
Castillo rival al entrar la carta. Lo mismo para los Talismanes con "Cuando
juegues esta carta, …" (disparador `al_jugar`).

**Why this priority**: es el patrón más frecuente del set (57 cartas "al
entrar" + 35 "al jugar") y el que más acerca la partida a una de verdad.
Muchas cartas dejan de ser floreros y pasan a hacer lo que dicen.

**Independent Test**: importar el set VK, jugar una carta con "Cuando entra en
juego, el jugador objetivo bota N cartas" y comprobar que el Castillo rival
pierde N cartas; medir cuántas cartas suben de "parcial"/"pendiente" a
"jugable".

**Acceptance Scenarios**:

1. **Given** un Aliado cuyo texto empieza "Cuando entra en juego, el jugador
   objetivo bota 3 cartas.", **When** se juega desde la mano, **Then** el
   Castillo rival bota exactamente 3 cartas al entrar.
2. **Given** un Talismán "Cuando juegues esta carta, robas 2 cartas.",
   **When** se lanza, **Then** su dueño roba 2 cartas.
3. **Given** un texto cuya frase no encaja en ningún patrón conocido, **When**
   se importa, **Then** la carta conserva su estado actual (parcial/pendiente)
   y su texto de reglas, sin fabricar comportamiento ni romper la importación.

---

### User Story 2 - Efectos frecuentes sobre objetivos y fuerza (Priority: P2)

Además de robar/botar, el extractor reconoce los efectos de objetivo más
comunes del set: "destruye el Aliado objetivo", "destierra el Aliado
objetivo", "gana N a la fuerza", "el jugador objetivo descarta N de su Mano",
"remueve las N primeras cartas del Castillo rival". Cada uno se ejecuta con el
efecto genérico correspondiente (creando el efecto nuevo en el sistema de
habilidades si aún no existe, siempre parametrizable, nunca por nombre de
carta).

**Why this priority**: completa el núcleo de acciones que dan
interactividad al combate y al control de mesa; sin ellos, las partidas se
deciden casi solo por fuerza bruta.

**Acceptance Scenarios**:

1. **Given** "Cuando entra en juego, destruye el Aliado objetivo.", **When**
   entra con un aliado rival en mesa, **Then** ese aliado es destruido y
   dispara su "al morir" si lo tiene.
2. **Given** "Cuando entra en juego, gana 2 a la fuerza.", **When** entra,
   **Then** la propia carta queda con +2 de fuerza.
3. **Given** un efecto de objetivo sin objetivos válidos (p. ej. destruir sin
   aliados rivales), **When** se dispara, **Then** el efecto se pierde sin
   error (comportamiento actual del motor).

---

### User Story 3 - Medición del antes/después y verificación en partida (Priority: P3)

El importador reporta cuántas cartas quedan JUGABLE / PARCIAL / PENDIENTE, de
modo que el avance sea medible entre esta funcionalidad y la anterior. Una
partida IA vs IA con el set VK muestra en su registro que los efectos
extraídos ocurren (p. ej. "El castillo rival bota 3 cartas" atribuible a una
habilidad al entrar, no solo a combate).

**Why this priority**: sin medición no sabemos si el extractor cubre lo que
promete; la spec fija el número como criterio de éxito.

**Acceptance Scenarios**:

1. **Given** el set VK importado, **When** termina la importación, **Then** el
   reporte indica el conteo por estado de jugabilidad.
2. **Given** una partida IA vs IA con el set VK, **When** se registra el
   desarrollo, **Then** aparecen efectos de habilidad (robo/boteo/destrucción
   al entrar o al jugar) distinguibles del daño de combate.

---

### Edge Cases

- Una carta con varias frases (palabras clave + "al entrar" + activada de
  pago): se extrae lo reconocible (palabras clave y el disparador soportado) y
  el resto queda como texto pendiente; no se rompe nada.
- "el jugador objetivo" vs "robas"/"gana": el extractor distingue quién es el
  afectado (rival vs propio) por la redacción, para no botar/robar al bando
  equivocado.
- Números escritos con dígitos ("bota 3 cartas") — se soportan; variantes en
  palabras ("bota tres cartas") quedan fuera de alcance por ahora.
- Un efecto ya cubierto por una palabra clave inicial no se duplica.
- Textos con condicionales ("si controlas Héroes…"), réplica, "Paga N Oro -",
  reducción de coste o elección de montones: NO se ejecutan; la carta queda
  parcial y su texto se conserva íntegro.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE reconocer, en el texto oficial de una carta, las
  frases de plantilla del set VK para los disparadores `al_entrar` ("Cuando
  entra en juego, …") y `al_jugar` ("Cuando juegues esta carta, …") y
  asociarles el efecto correspondiente.
- **FR-002**: El sistema DEBE ejecutar al menos estos efectos extraídos: robar
  N (propio), botar N al Castillo rival, destruir el Aliado objetivo,
  desterrar el Aliado objetivo, ganar N de fuerza (propia), el rival descarta
  N de su Mano, remover N primeras cartas del Castillo rival.
- **FR-003**: Cada efecto DEBE existir como fábrica genérica y parametrizable
  en el sistema de habilidades; está PROHIBIDO cualquier `if nombre_carta ==`
  (constitución III). Los efectos que ya existan se reutilizan.
- **FR-004**: El extractor DEBE ser tolerante: una frase no reconocida no
  rechaza la carta ni la importación; la carta conserva su estado y su texto
  de reglas (degradación explícita, como hoy).
- **FR-005**: El extractor DEBE distinguir el bando afectado (propio vs rival)
  según la redacción, para aplicar el efecto al jugador correcto.
- **FR-006**: Una carta cuyo texto queda **completamente** cubierto por
  palabras clave + efectos extraídos DEBE marcarse JUGABLE; si queda texto sin
  cubrir, PARCIAL; si no se extrae nada, PENDIENTE.
- **FR-007**: El importador DEBE reportar el conteo de cartas por estado de
  jugabilidad (JUGABLE / PARCIAL / PENDIENTE) tras importar.
- **FR-008**: La IA DEBE poder valorar los efectos nuevos igual que los
  existentes (etiqueta + magnitud), sin jugar efectos inútiles.
- **FR-009**: Fuera de alcance de esta funcionalidad (documentado como
  pendiente para una spec futura): réplica, habilidades activadas con coste de
  pago ("Paga N Oro -"), reducción de coste condicional, elección de montones
  y cualquier condicional ("si controlas…").

### Key Entities

- **Patrón de texto**: una expresión de plantilla del set VK (disparador +
  efecto + bando + número) y el efecto ejecutable al que se mapea.
- **Extractor**: convierte el texto oficial de una carta en habilidades
  ejecutables, de forma tolerante; vive junto al vocabulario existente.
- **Estado de jugabilidad**: JUGABLE / PARCIAL / PENDIENTE, ahora determinado
  también por lo que el extractor logra cubrir.

## Success Criteria *(mandatory)*

### Measurable Outcomes

> **Nota de medición (corrección honesta).** La estimación inicial de "≥40
> cartas" contaba **subcadenas** repetidas en los textos completos, no frases
> mapeables. Medido sobre las 90 oraciones disparadoras reales del set: 16
> son "reduce su coste…", 11 "busca…", 6 "agrupa…", y el resto exigen
> mecánicas fuera de alcance (FR-009). Solo ~10 mapean limpiamente a efectos
> dentro de alcance. Los criterios se fijan a la realidad medida.

- **SC-001**: Al menos **10** cartas del set VK ejecutan, al entrar o al
  jugarse, un efecto extraído de su texto oficial que **antes no ocurría**
  (línea base: 0). Verificable con el conteo del importador y con el registro
  de partida (p. ej. "Rossthiof activa 'Botar Rival'").
- **SC-002**: El conteo por estado de jugabilidad **cambia** respecto de la
  versión previa (menos PENDIENTE); ninguna carta que ejecutaba algo lo pierde.
- **SC-003**: El importador informa el conteo JUGABLE/PARCIAL/PENDIENTE tras
  importar.
- **SC-004**: Una partida IA vs IA con el set VK muestra en su registro
  efectos de habilidad extraídos, y 20 partidas terminan con ganador sin
  cuelgues.
- **SC-005**: Ninguna carta se rechaza al importar por causa del extractor; la
  suite completa sigue en verde.

> El techo de cobertura de esta funcionalidad es intencionalmente modesto:
> desbloquea los disparadores simples de alta frecuencia. Subir el resto del
> set exige las mecánicas de FR-009 (reducción de coste, búsqueda, rebote,
> robo de control, jugar desde zona, réplica, condicionales), objeto de specs
> posteriores.

## Assumptions

- Los textos vienen de la planilla ya transcrita (`cartas/`), en español y con
  las frases de plantilla del set VK; el extractor trabaja sobre ese texto, no
  sobre imágenes.
- Se soportan números en dígitos; variantes en palabras quedan fuera.
- El extractor reutiliza los efectos existentes de `habilidades.py`
  (robar, botar_rival, destruir/desterrar, ganar_fuerza, descartar_rival) y
  añade solo los que falten (p. ej. destruir/desterrar objetivo sin tope de
  fuerza, remover N del Castillo rival) como fábricas genéricas.
- El objetivo de un efecto lo elige el controlador (IA/humano) con la
  maquinaria de objetivos ya existente; esta spec no cambia esa mecánica.
- La cobertura total del set VK (condicionales, réplica, activadas de pago)
  es un objetivo de specs posteriores; esta entrega el núcleo de disparadores
  simples de alta frecuencia.
