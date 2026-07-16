# Especificación: Motor de ejecución de habilidades MyL

**Feature Branch**: `feature/motor-habilidades-myl`

**Created**: 2026-07-16

**Status**: Draft

**Input**: Extender el motor para representar y **ejecutar** las habilidades reales
de las cartas de Mitos y Leyendas (reglas oficiales), tomando como corpus de
referencia las 223 cartas transcritas de la edición Vikingos (VK) en
`cartas/plantilla_cartas.xlsx`. Hoy el importador rechaza esas cartas porque su
columna *Habilidad* es texto de reglas natural (no cabe en el vocabulario
controlado actual) y porque el modelo exige fuerza 1–15 a las Armas y no admite
Aliados de fuerza 0.

## Contexto y problema

El motor actual (`criatures_tcg/`) modela cartas y un vocabulario controlado
mínimo (`vocabulario.py`, `habilidades.py`) con ~11 efectos y unas pocas
palabras clave. Ese vocabulario alcanza para cartas de diseño propio simples,
pero **no** para las cartas oficiales de MyL, cuyas habilidades combinan
disparadores, costes, objetivos, movimientos entre zonas y palabras clave que
hoy no existen en el motor.

Consecuencia medible actual: al importar la plantilla VK, **0 de 223** cartas se
cargan; 223 se rechazan por "habilidad desconocida" y, aun vaciando la
habilidad, 31 se rechazan por reglas de fuerza (30 Armas sin fuerza + 1 Aliado
de fuerza 0). El objetivo es cerrar esa brecha ejecutando las habilidades como
datos, sin romper la constitución (motor independiente de la interfaz,
español, habilidades como datos sin `if nombre_carta ==`, núcleo sin
dependencias, tests obligatorios).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Modelo de carta fiel a MyL (Priority: P1)

Como diseñador del juego, quiero que el motor represente las cartas oficiales con
sus atributos reales (tipos con y sin fuerza, Aliados de fuerza 0, razas del
set) para que las 223 cartas VK dejen de ser inválidas por forma y puedan
cargarse como datos, aunque su comportamiento aún no se ejecute.

**Why this priority**: Es el cimiento. Sin un modelo que acepte la forma real de
las cartas, ninguna habilidad puede colgarse de ellas. Entrega valor por sí sola:
convierte el rechazo total en un catálogo cargable e inspeccionable.

**Independent Test**: Importar `cartas/plantilla_cartas.xlsx` y verificar que las
223 cartas quedan registradas con tipo, coste, fuerza (o su ausencia), raza,
descripción e imagen correctos, sin fabricar datos.

**Acceptance Scenarios**:

1. **Given** una carta Arma sin valor de fuerza, **When** se importa, **Then** se
   registra correctamente sin exigir fuerza y sin inventar un valor.
2. **Given** el Aliado "Fenris" con fuerza 0, **When** se importa, **Then** se
   registra con fuerza 0 (no se rechaza).
3. **Given** las 223 cartas VK, **When** se ejecuta el importador, **Then** el
   reporte indica 223 cargadas y 0 rechazadas por forma del modelo.
4. **Given** una carta de raza del set (Eterno, Tenebris, Sombra, Dragón,
   Faerie, Héroe), **When** se importa, **Then** su raza queda disponible para
   consultas y efectos condicionados por raza.
5. **Given** una carta de la plantilla con su columna "Nombre de Archivo
   (Índice)" (p. ej. `VK 001 - 220.jpg`), **When** se importa, **Then** su
   miniatura/arte queda asociada al `.jpg` correspondiente en `cartas/` y no
   usa el arte por defecto.

---

### User Story 2 - Palabras clave de estado ejecutables (Priority: P2)

Como jugador (humano o IA), quiero que las palabras clave de estado de MyL
alteren realmente el juego, para que cartas con "furia", "guardián",
"indestructible", etc. se comporten según las reglas.

**Why this priority**: Muchas cartas VK definen buena parte de su
comportamiento con palabras clave puras. Ejecutarlas cubre un gran número de
cartas con un esfuerzo acotado y sienta las bases de estado sobre las que se
apoyan las habilidades complejas.

**Independent Test**: Construir situaciones de juego mínimas donde cada palabra
clave cambia el resultado (p. ej. un "guardián" no puede atacar; un
"indestructible" sobrevive a un efecto de destrucción) y comprobarlo con pruebas.

**Acceptance Scenarios**:

1. **Given** un Aliado con "furia", **When** entra en juego, **Then** puede
   atacar ese mismo turno.
2. **Given** un Aliado "imbloqueable", **When** ataca, **Then** el rival no puede
   asignarle bloqueadores.
3. **Given** una carta "indestructible", **When** un efecto intenta destruirla,
   **Then** permanece en juego.
4. **Given** una carta "inmunidad", **When** el rival intenta elegirla como
   objetivo, **Then** no puede seleccionarla.
5. **Given** una carta con "exhumar"/"retorno", **When** está en Cementerio/
   Destierro, **Then** puede jugarse desde esa zona según la palabra clave.

---

### User Story 3 - Habilidades disparadas, activadas y con coste (Priority: P3)

Como jugador, quiero que las habilidades que se disparan por eventos
(entrar, jugar, morir, atacar, bloquear, inicio de fase, salir del juego) y las
habilidades activadas con coste (pagar Oro, destruir/desterrar/remover/descartar
como coste) se resuelvan de verdad y muevan cartas entre las zonas de MyL.

**Why this priority**: Es el corazón jugable de MyL. Depende del modelo (P1) y
del estado por palabras clave (P2). Se aborda por familias de efecto para poder
entregar valor incremental.

**Independent Test**: Para cada familia de efecto (robar, botar, descartar,
anular, cancelar habilidad, buscar en Castillo, jugar sin pagar coste, mover
entre zonas, modificar fuerza, ganar control, agrupar Oro), una prueba que
ejecuta la habilidad y verifica el nuevo estado de zonas y cartas.

**Acceptance Scenarios**:

1. **Given** una habilidad "al entrar: roba 2 cartas", **When** la carta entra en
   juego, **Then** el controlador roba exactamente 2 cartas.
2. **Given** una habilidad activada "paga 1 Oro − anula una carta que no sea
   Oro", **When** el jugador paga el coste y elige objetivo legal, **Then** el
   efecto se resuelve y el Oro pasa a Oro Pagado.
3. **Given** un coste "destruye un Aliado que controles", **When** el jugador no
   tiene Aliado que destruir, **Then** la habilidad no puede activarse.
4. **Given** una habilidad que mueve una carta a otra zona (Mano, Castillo,
   Cementerio, Destierro, Remoción), **When** se resuelve, **Then** la carta
   queda en la zona destino y sale de la de origen.

---

### User Story 4 - Importación jugable del set VK con degradación explícita (Priority: P3)

Como diseñador, quiero cargar el set VK completo al motor con el comportamiento
ya soportado, y que las cartas cuyo comportamiento todavía no esté implementado
se marquen explícitamente como "aún no jugable" en vez de rechazarse o de
fabricar reglas.

**Why this priority**: Convierte el trabajo del motor en un producto usable con
el corpus real y hace visible el avance por cobertura, respetando "no fabricar
datos".

**Independent Test**: Importar VK y obtener un reporte de cobertura: cuántas
cartas quedan totalmente jugables, cuántas parcialmente y cuántas marcadas como
pendientes, con el detalle por carta.

**Acceptance Scenarios**:

1. **Given** una carta cuyo texto de reglas se representa por completo, **When**
   se importa, **Then** queda marcada como jugable y su habilidad se ejecuta.
2. **Given** una carta con un efecto aún no soportado, **When** se importa,
   **Then** queda registrada (atributos + texto de reglas conservado) y marcada
   como "aún no jugable", sin inventar comportamiento.
3. **Given** el set VK, **When** se importa, **Then** el reporte total indica 0
   rechazos por forma y una cobertura de habilidades cuantificada.

---

### Edge Cases

- Habilidades con múltiples cláusulas y coste adicional (p. ej. "como coste
  adicional, destruye un Aliado que controles"): el motor exige pagar todos los
  costes antes de resolver el efecto; si algún coste no puede pagarse, la
  habilidad no se activa.
- Objetivos ilegales o inexistentes (no hay Aliado rival, no hay Oro que
  agrupar): la habilidad se resuelve en la medida posible sin exigir lo
  imposible; los efectos "hasta N" aceptan menos objetivos.
- Interacción entre palabras clave contrapuestas (una carta "no puede ser
  anulado" contra un efecto de anulación): la protección prevalece.
- Cartas Oro que generan más de 1 Oro o que son "Oro Inicial": el modelo debe
  distinguir esos casos sin fabricar un coste.
- Cartas que se remueven a sí mismas al jugarse (Talismanes con "remuévela"):
  terminan en la Zona de Remoción, no en el Cementerio.
- "Réplica": coste opcional al jugar que copia o potencia el efecto; el motor
  debe permitir pagarlo o no.
- Reimportación: cargar dos veces el mismo set actualiza por nombre sin
  duplicar y sin cambiar la marca de jugabilidad salvo que cambie el dato.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El modelo de carta MUST admitir tipos sin fuerza (Arma, Talismán,
  Tótem, Oro) sin exigir ni fabricar un valor de fuerza.
- **FR-002**: El modelo de carta MUST admitir Aliados con fuerza 0.
- **FR-003**: El modelo MUST representar las razas del set (Eterno, Tenebris,
  Sombra, Dragón, Faerie, Héroe) y permitir efectos condicionados por raza.
- **FR-004**: El importador MUST cargar las 223 cartas VK sin rechazos por forma
  del modelo, conservando siempre el texto de reglas original de cada carta.
- **FR-005**: El motor MUST ejecutar las palabras clave de estado ya existentes
  (única, exhumar, relámpago, inmunidad, retorno, furia, imbloqueable, barrera,
  mercenario) y las nuevas observadas en VK (indestructible, indesterrable,
  embarcación, maquinaria, lealtad, errante, guardián, absorción, réplica),
  alterando el estado del juego según las reglas oficiales.
- **FR-006**: El motor MUST soportar habilidades disparadas por eventos: al
  entrar, al jugar, al morir, al atacar, al bloquear, al comienzo de una fase y
  al salir del juego una carta.
- **FR-007**: El motor MUST soportar habilidades activadas con coste (pagar Oro;
  destruir/desterrar/remover/descartar cartas como coste) y resolver el efecto
  solo si todos los costes pudieron pagarse.
- **FR-008**: El motor MUST implementar las familias de efecto observadas en VK:
  robar, botar, descartar, anular, cancelar habilidad, buscar en el Castillo,
  jugar una carta sin pagar su coste, mover cartas entre zonas, modificar fuerza,
  ganar control de una carta y agrupar Oro.
- **FR-009**: El motor MUST modelar las zonas de MyL: Mano, Castillo, Cementerio,
  Destierro, Línea de Ataque, Línea de Apoyo, Oro, Oro Pagado y Zonas de
  Remoción; y mover cartas entre ellas de forma consistente.
- **FR-010**: El sistema MUST marcar de forma explícita cada carta importada como
  totalmente jugable, parcialmente jugable o "aún no jugable", sin inventar
  comportamiento para las no soportadas.
- **FR-011**: El importador MUST producir un reporte de cobertura que cuantifique
  cuántas cartas del set quedan en cada estado de jugabilidad, con detalle por
  carta.
- **FR-012**: Las habilidades MUST definirse como datos combinando efectos
  genéricos y parametrizables; el motor NO puede contener ramas `if
  nombre_carta ==` (principio III de la constitución).
- **FR-013**: Toda la lógica MUST vivir en el núcleo independiente de la interfaz;
  ninguna regla puede depender de consola o GUI (principio I).
- **FR-014**: Cada capacidad nueva MUST llevar pruebas en `tests/` (unittest, sin
  dependencias externas) y la suite completa MUST pasar (principio IV).
- **FR-015**: El código, mensajes y documentación MUST estar en español,
  incluidos los identificadores (principio II).
- **FR-016**: El núcleo MUST usar solo la biblioteca estándar de Python 3.10+
  (principio V).
- **FR-017**: El motor MUST resolver correctamente las protecciones que impiden
  un efecto ("no puede ser anulado", "no puede salir del juego", inmunidad,
  indestructible, indesterrable) frente a los efectos que las contradicen.
- **FR-018**: La fuente de datos de las cartas MUST ser
  `cartas/plantilla_cartas.xlsx`, y cada carta importada MUST asociar como
  miniatura/arte el archivo `.jpg` correspondiente en `cartas/`, resuelto por la
  columna "Nombre de Archivo (Índice)". Ninguna carta del set VK debe recurrir al
  arte por defecto (las 223 mapean 1:1 con su `.jpg`).

### Key Entities *(include if feature involves data)*

- **Carta**: unidad del juego. Atributos: nombre, tipo (Aliado, Talismán, Arma,
  Tótem, Oro), coste, fuerza (opcional / puede ser 0), raza (opcional),
  habilidades (datos), texto de reglas original, descripción, imagen, estado de
  jugabilidad.
- **Habilidad**: dato asociado a una carta. Compuesta por disparador o
  activación, coste(s) opcional(es), efecto(s), objetivo(s) y condiciones
  (incluidas las de raza y palabras clave). Sin lógica específica por nombre.
- **Palabra clave**: modificador de estado (furia, guardián, indestructible,
  etc.) que altera reglas generales de juego, ataque, bloqueo, objetivo o
  permanencia.
- **Zona**: lugar donde reside una carta (Mano, Castillo, Cementerio, Destierro,
  Línea de Ataque, Línea de Apoyo, Oro, Oro Pagado, Remoción). Las habilidades
  mueven cartas entre zonas.
- **Reporte de cobertura**: resultado de la importación que clasifica cada carta
  por estado de jugabilidad y agrega totales.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Tras P1, las 223 cartas VK se importan con **0 rechazos por forma**
  del modelo (hoy 223 rechazos).
- **SC-002**: El 100% de las palabras clave de estado del alcance (las 9
  existentes + las 9 nuevas) tienen efecto observable verificado por pruebas.
- **SC-003**: Cada familia de efecto del alcance (FR-008) cuenta con al menos una
  prueba que verifica el cambio de estado resultante.
- **SC-004**: La importación del set VK reporta la cobertura de jugabilidad
  (totalmente / parcialmente / pendiente) para las 223 cartas, sin ninguna carta
  con comportamiento fabricado.
- **SC-005**: La suite de pruebas completa pasa en modo headless, incluida la
  prueba de humo de la GUI.
- **SC-006**: Ninguna regla de juego reside fuera del núcleo y no existe ninguna
  rama `if nombre_carta ==` en el motor.
- **SC-007**: Las 223 cartas VK importadas tienen su miniatura asociada a un
  `.jpg` de `cartas/` (0 cartas del set con arte por defecto / lista
  `sin_imagen` vacía para VK).

## Assumptions

- El corpus de referencia es la edición Vikingos (VK) ya transcrita; otras
  ediciones quedan fuera de este incremento, pero el diseño debe generalizar.
- "Ejecutar las habilidades" se aborda por fases: primero forma del modelo (P1),
  luego palabras clave (P2), luego familias de habilidades/efectos (P3–P4). No se
  exige que las 223 cartas queden 100% jugables en el primer entregable; sí que
  ninguna se rechace por forma y que lo no soportado quede marcado.
- Se reutiliza el pipeline de importación existente (plantilla/CSV) y el
  vocabulario controlado se amplía en vez de reemplazarse, manteniendo
  compatibilidad con las cartas de diseño propio ya soportadas.
- Las razas y palabras clave se transcriben en la plantilla tal como se leyeron
  del set; ambigüedades del corpus (p. ej. rarezas o promos) no bloquean la
  ejecución de habilidades.
- El motor sigue siendo consumido por controladores (consola/GUI/IA); esta
  funcionalidad no añade ni modifica interfaces, solo el núcleo y el importador.
- La numeración de mazo y las fases del turno oficiales (agrupación, vigilia,
  oro, principal, ataque, final) permanecen como marco; este trabajo cuelga las
  habilidades de esos eventos sin redefinir el flujo de turno.
