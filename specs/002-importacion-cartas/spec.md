# Feature Specification: Importación de cartas desde Excel con imágenes

**Feature Branch**: `002-importacion-cartas`

**Created**: 2026-07-14

**Status**: Draft

**Input**: User description: "Mapeo de cartas PNG o JPG con sus tablas Excel
con sus nombres, habilidades y atributos para que se apliquen al juego."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Importar una tabla de cartas (Priority: P1)

Como creador de contenido quiero mantener mis cartas en una planilla Excel (o
CSV) con columnas de nombre, tipo, coste, fuerza, raza y habilidad, e
importarla al juego con un comando, para que toda mi colección quede
disponible en el constructor de mazos sin tocar código.

**Why this priority**: es la puerta de entrada de todo el contenido; sin la
tabla no hay cartas nuevas que mapear a imágenes.

**Independent Test**: importar una planilla de ejemplo con los cinco tipos de
carta produce una colección jugable; los tests cubren lectura, validación y
persistencia.

**Acceptance Scenarios**:

1. **Given** una planilla con 30 cartas válidas, **When** se importa,
   **Then** las 30 cartas aparecen en la colección con sus atributos y pueden
   añadirse a mazos.
2. **Given** una fila con tipo "Aliado" sin fuerza, **When** se importa,
   **Then** la fila se rechaza con un mensaje que indica fila y motivo, y el
   resto de la planilla sí se importa.
3. **Given** una carta cuyo nombre ya existe en la colección, **When** se
   reimporta la planilla, **Then** la carta se **actualiza** (la importación
   es idempotente, sin duplicados).
4. **Given** una columna de habilidad con un valor fuera del vocabulario,
   **When** se importa, **Then** la fila se reporta como inválida con la lista
   de habilidades disponibles.

---

### User Story 2 - Mapear imágenes PNG/JPG a las cartas (Priority: P1)

Como creador de contenido quiero que cada fila de la planilla se asocie a un
archivo PNG o JPG (por columna `imagen` o por coincidencia de nombre de
archivo), para que cada carta tenga su arte.

**Why this priority**: junto con la historia 1 completa el pipeline
tabla+imágenes que pidió el usuario; el arte es la identidad de cada carta.

**Independent Test**: una carpeta con imágenes y una planilla se importan y
cada carta referencia su archivo; el reporte lista las cartas sin imagen y las
imágenes huérfanas.

**Acceptance Scenarios**:

1. **Given** una fila con `imagen: trauco.png` y ese archivo presente,
   **When** se importa, **Then** la carta muestra ese arte en el juego.
2. **Given** una fila sin columna `imagen` pero con un archivo cuyo nombre
   normalizado coincide con el nombre de la carta ("El Trauco" →
   `el-trauco.jpg`), **When** se importa, **Then** la imagen se asocia
   automáticamente.
3. **Given** una carta sin imagen disponible, **When** se importa, **Then**
   la carta es válida y usa el arte generado por defecto (marcador), y el
   reporte final la lista como "sin imagen".

---

### User Story 3 - Reporte de validación y actualización incremental (Priority: P2)

Como creador de contenido quiero un reporte claro al final de cada importación
(cartas creadas, actualizadas, rechazadas y por qué; imágenes faltantes y
huérfanas) y poder reimportar tras corregir la planilla sin perder nada.

**Why this priority**: hace el flujo de trabajo sostenible con colecciones
grandes; sin reporte, los errores de planilla son invisibles.

**Independent Test**: importar una planilla con errores conocidos produce un
reporte que los enumera todos; corregir y reimportar deja la colección
consistente.

**Acceptance Scenarios**:

1. **Given** una planilla con 3 filas inválidas de 20, **When** se importa,
   **Then** el reporte indica 17 importadas y detalla fila y motivo de las 3
   rechazadas, con código de salida distinto de cero.

---

### Edge Cases

- Nombres con tildes/mayúsculas/espacios: la coincidencia carta↔imagen usa
  normalización (minúsculas, sin tildes, guiones).
- Dos filas con el mismo nombre en la misma planilla: se rechaza la segunda.
- Una carta importada que colisiona con una carta base del juego: se rechaza
  (las cartas base no son sobreescribibles).
- Imágenes corruptas o en formato no soportado: la carta se importa sin arte y
  el reporte lo indica.
- Planilla con columnas desordenadas o con columnas extra: se acepta (se leen
  por nombre de encabezado, no por posición).
- Eliminación: una carta importada que ya no está en la planilla NO se borra
  automáticamente (borrado solo explícito), porque puede estar en mazos.
- Cartas importadas usadas en mazos guardados: la actualización de atributos
  se refleja en los mazos; si la carta se elimina explícitamente, los mazos
  que la usan quedan inválidos y el constructor lo señala.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema MUST leer planillas `.xlsx` y `.csv` con encabezados
  por nombre: `nombre` (obligatorio), `tipo` (obligatorio: Aliado, Talismán,
  Arma, Tótem u Oro), `coste`, `fuerza` (obligatoria solo para Aliados),
  `raza` (opcional, solo Aliados), `habilidad` (opcional), `descripcion`
  (opcional), `imagen` (opcional).
- **FR-002**: La columna `habilidad` MUST aceptar un vocabulario controlado y
  documentado de efectos parametrizables (los presets existentes y los que
  agregue la spec 001), p. ej. `al_entrar:robar(1)`,
  `al_atacar:ganar_fuerza(1)`, `continua:fuerza_aliados(+1, raza=Chilote)`.
  Los valores fuera del vocabulario rechazan la fila con mensaje claro.
- **FR-003**: El sistema MUST asociar imágenes por columna `imagen` (ruta
  relativa a la carpeta de importación) y, en su ausencia, por coincidencia de
  nombre de archivo normalizado; los formatos aceptados son PNG y JPG/JPEG.
- **FR-004**: La importación MUST ser idempotente: reimportar actualiza las
  cartas existentes por nombre y nunca crea duplicados.
- **FR-005**: La importación MUST validar cada fila (tipos, rangos de coste y
  fuerza, vocabulario de habilidad, colisiones con cartas base) y rechazar
  solo las filas inválidas, importando el resto.
- **FR-006**: La importación MUST emitir un reporte final: creadas,
  actualizadas, rechazadas (con fila y motivo), cartas sin imagen e imágenes
  huérfanas; con errores, el proceso MUST señalarlo con código de salida.
- **FR-007**: Las cartas importadas MUST quedar disponibles en la colección,
  el constructor de mazos, la IA y ambas interfaces, persistidas en el formato
  JSON del proyecto.
- **FR-008**: MUST existir una planilla de ejemplo documentada en el
  repositorio como plantilla de partida.
- **FR-009**: La importación MUST poder ejecutarse desde la línea de comandos
  (herramienta del proyecto) y ser invocable sin interfaz gráfica.

### Key Entities

- **PlanillaDeCartas**: archivo Excel/CSV con una fila por carta.
- **CartaImportada**: carta de la colección proveniente de una planilla;
  conserva su origen para reimportaciones.
- **MapaDeImagenes**: asociación nombre de carta → archivo de arte.
- **ReporteDeImportacion**: resumen de resultados y errores de una corrida.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Una colección de 50+ cartas con imágenes se importa en una sola
  corrida en menos de 10 segundos, lista para usarse en un mazo.
- **SC-002**: El 100% de las filas inválidas de una planilla de prueba aparece
  en el reporte con su motivo.
- **SC-003**: Reimportar la misma planilla dos veces deja la colección
  idéntica (0 duplicados).
- **SC-004**: Un usuario sin conocimientos de programación puede agregar una
  carta nueva editando la planilla y copiando una imagen, sin tocar JSON ni
  código.

## Assumptions

- Se agrega una dependencia de desarrollo/ejecución para leer `.xlsx`
  (`openpyxl`), justificada por el requisito explícito de Excel; CSV funciona
  sin dependencias.
- El vocabulario de habilidades crece con la spec 001; esta spec no inventa
  efectos nuevos, solo los expone en la planilla.
- Las imágenes se copian/quedan en una carpeta del proyecto
  (`cartas_personalizadas/` o sucesora); no se descargan de internet.
- La edición visual de cartas dentro del juego (escena "Crear carta") se
  mantiene como alternativa para cartas sueltas.
