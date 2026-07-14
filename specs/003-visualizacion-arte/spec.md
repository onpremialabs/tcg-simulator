# Feature Specification: Visualización del arte de las cartas en el juego

**Feature Branch**: `003-visualizacion-arte`

**Created**: 2026-07-14

**Status**: Draft

**Input**: User description: "Que el usuario cuando interactúe con sus cartas
pueda ver la visualización del PNG directamente."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver la carta en grande al interactuar (Priority: P1)

Como jugador quiero que, al pasar el cursor (o mantener clic) sobre cualquier
carta —en mi mano, en las líneas del campo o en el constructor de mazos— se
muestre la carta en grande con su arte PNG/JPG completo, nombre, coste,
fuerza, raza y el texto íntegro de su habilidad.

**Why this priority**: hoy es imposible leer una habilidad durante la partida;
es el hueco de usabilidad más grande del juego y la petición directa del
usuario (ver el PNG al interactuar).

**Independent Test**: en una partida, posar el cursor sobre cada zona con
cartas muestra el panel ampliado con el arte real; se verifica con capturas
headless del demo.

**Acceptance Scenarios**:

1. **Given** una carta con imagen PNG en mi mano, **When** poso el cursor
   sobre ella, **Then** aparece un panel ampliado con el arte a mayor
   resolución y el texto completo de la habilidad, sin tapar la zona de
   decisión activa.
2. **Given** una carta sin imagen, **When** poso el cursor, **Then** el panel
   ampliado muestra el arte por defecto y toda la información textual.
3. **Given** un aliado rival en su Línea de Defensa, **When** poso el cursor,
   **Then** veo su carta ampliada (la información en mesa es pública).
4. **Given** que muevo el cursor fuera de la carta, **When** pasa un instante,
   **Then** el panel desaparece y no queda residuo visual.

---

### User Story 2 - Arte en miniatura en todas las zonas (Priority: P2)

Como jugador quiero que las miniaturas de las cartas (mano, líneas, colección,
mazo) usen el arte real reescalado en vez del marcador con la inicial, para
reconocer mis cartas de un vistazo.

**Why this priority**: refuerza la identidad visual con las cartas importadas
(spec 002); depende de tener buen arte disponible pero no bloquea la lectura.

**Independent Test**: con una colección importada con imágenes, todas las
zonas muestran miniaturas con el arte; las capturas del demo lo evidencian.

**Acceptance Scenarios**:

1. **Given** una colección con arte importado, **When** abro el constructor de
   mazos, **Then** cada fila/carta muestra su miniatura de arte.
2. **Given** 20 cartas visibles en pantalla, **When** se dibuja un cuadro,
   **Then** el juego mantiene fluidez (las imágenes se cargan y escalan una
   sola vez, con caché).

---

### User Story 3 - Inspección desde el cementerio y zonas informativas (Priority: P3)

Como jugador quiero abrir el Cementerio (propio y rival) y el Destierro para
revisar las cartas que contienen, viéndolas con su arte, y consultar cuántas
cartas quedan en cada Castillo.

**Why this priority**: información pública que el manual da por sentada en la
mesa física; completa la experiencia pero no bloquea lo anterior.

**Independent Test**: durante una partida se abre el visor del Cementerio y
se navegan sus cartas ampliadas.

**Acceptance Scenarios**:

1. **Given** un Cementerio con 5 cartas, **When** lo abro, **Then** veo las 5
   miniaturas y puedo ampliar cada una.
2. **Given** cualquier momento de la partida, **When** miro el tablero,
   **Then** veo el número de cartas restantes de ambos Castillos.

---

### Edge Cases

- Imágenes de proporciones distintas al marco de la carta: se recortan o
  ajustan con letterbox, nunca se deforman.
- Imágenes muy pesadas (fotos de cámara): se reescalan al cargar y la partida
  no se congela (carga perezosa + caché).
- Archivo de imagen borrado después de importar la carta: la miniatura y el
  panel usan el arte por defecto sin romper la partida.
- El panel ampliado cerca de los bordes de la ventana: se reposiciona para ser
  siempre visible por completo.
- En el duelo local (hotseat), el panel ampliado NUNCA se muestra sobre cartas
  de la mano del rival (siguen ocultas).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Toda carta visible MUST poder inspeccionarse en grande al posar
  el cursor (hover) mostrando arte completo, nombre, tipo, coste, fuerza,
  raza y texto íntegro de habilidad.
- **FR-002**: El panel ampliado MUST reposicionarse para no salir de pantalla
  ni cubrir los botones de la decisión en curso.
- **FR-003**: Las miniaturas MUST usar el arte real cuando exista, con un arte
  por defecto uniforme cuando no.
- **FR-004**: Las imágenes MUST cargarse y escalarse una sola vez por tamaño
  (caché) para mantener la fluidez del juego.
- **FR-005**: La inspección MUST respetar la información oculta: nunca amplia
  cartas de la mano rival ni del Castillo.
- **FR-006**: El Cementerio y el Destierro de ambos jugadores MUST ser
  navegables durante la partida, y el conteo de cartas de ambos Castillos
  MUST ser siempre visible.
- **FR-007**: La versión de consola MUST ofrecer el equivalente textual: un
  comando para ver el detalle completo de una carta por su número.

### Key Entities

- **PanelDeInspeccion**: vista ampliada de una carta con arte y texto.
- **CacheDeArte**: imágenes cargadas/escaladas reutilizables por tamaño.
- **VisorDeZona**: navegación de Cementerio/Destierro.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Cualquier habilidad de cualquier carta en juego puede leerse
  completa en menos de 1 segundo (un hover), sin abrir menús.
- **SC-002**: Con 50 cartas con arte importado, el juego mantiene 60 FPS en el
  tablero (sin recargas de imagen por cuadro).
- **SC-003**: En pruebas con usuarios, 0 confusiones del tipo "¿qué hace esta
  carta?" durante una partida completa.
- **SC-004**: Las capturas del demo HTML muestran el panel de inspección con
  arte real en mano, campo y constructor.

## Assumptions

- El hover requiere mouse (pygame en escritorio); no se contempla táctil.
- Depende de la spec 002 solo para tener arte abundante; funciona igual con
  las cartas base y las personalizadas actuales.
- El marco visual de la carta ampliada se genera con el estilo actual del
  juego (no se usan marcos de cartas comerciales).
