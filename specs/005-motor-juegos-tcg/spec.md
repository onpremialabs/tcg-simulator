# Feature Specification: Motor de creación de juegos TCG

**Feature Branch**: `005-motor-juegos-tcg`

**Created**: 2026-07-19

**Status**: Draft

**Input**: User description: "Convertir el proyecto en un motor de creación de juegos TCG. El núcleo (motor de turnos, zonas, combate, habilidades, árbol de habilidades, IA, GUI) debe volverse independiente del juego concreto: las reglas de Mitos y Leyendas / Mitos del Sur pasan a ser la PRIMERA definición de juego, expresada como datos. Debe poder crearse un segundo juego SOLO con ficheros de datos y planillas, sin tocar el núcleo, para probar otras estrategias de diseño. Incluye ficheros de gobernanza (manifiesto por juego validable, guía docs/crear_un_juego.md, constitución enmendada) y la GUI debe permitir elegir el juego al iniciar."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Mitos del Sur se convierte en la primera definición de juego (Priority: P1)

Todo lo que hoy es constante del código (tamaño del mazo, copias máximas,
mano inicial, límite de mano, mulligans, palabras clave habilitadas, ramas
del árbol de habilidades, carpeta de cartas) pasa a declararse en un
**manifiesto de juego** (`juegos/mitos_del_sur/juego.json`). El núcleo lee
esos valores de la definición activa y deja de conocerlos. El juego actual
sigue funcionando exactamente igual.

**Why this priority**: es la base de todo lo demás — sin un núcleo
parametrizado no existe "motor de creación de juegos". Además es verificable
de inmediato: la suite completa actual debe seguir en verde.

**Independent Test**: correr la suite completa y una partida IA vs IA con la
definición de Mitos del Sur activa; el comportamiento es idéntico al actual.

**Acceptance Scenarios**:

1. **Given** el manifiesto de Mitos del Sur, **When** el núcleo arranca una
   partida, **Then** el mazo exige 50 cartas, la mano inicial es de 8, el
   límite de mano 8 y el Oro es la carta de recurso — todo leído del
   manifiesto, no de constantes del código.
2. **Given** la suite de pruebas existente, **When** se ejecuta con la
   definición de Mitos del Sur, **Then** pasa completa sin modificar las
   expectativas de reglas.

---

### User Story 2 - Crear un juego nuevo solo con datos (Priority: P2)

Una diseñadora crea la carpeta `juegos/mi_juego/` con su `juego.json`, su
planilla de cartas y sus imágenes. Sin tocar una línea del núcleo, el juego
aparece en el registro, se validan sus datos, y se puede jugar una partida
completa (consola y GUI) con sus propias reglas: otro tamaño de mazo, otros
límites, otras palabras clave habilitadas, otro árbol de habilidades.

**Why this priority**: es la promesa central del motor ("probar otras
estrategias"). Se demuestra con un **segundo juego de ejemplo** incluido en
el repositorio (p. ej. "Duelo Rápido": mazo de 30, mano de 5, sin mulligan,
árbol propio), construido únicamente con ficheros de datos.

**Independent Test**: partida IA vs IA completa en el segundo juego, con sus
límites propios verificados, sin que exista ninguna referencia a ese juego en
el código del núcleo.

**Acceptance Scenarios**:

1. **Given** una carpeta `juegos/duelo_rapido/` con manifiesto y planilla,
   **When** se lista el registro de juegos, **Then** el juego aparece con su
   nombre y descripción.
2. **Given** el segundo juego activo, **When** se construye un mazo, **Then**
   el constructor exige el tamaño y las copias que declara SU manifiesto (no
   los de Mitos del Sur).
3. **Given** el segundo juego activo, **When** se juega una partida IA vs IA,
   **Then** termina con un ganador respetando las reglas declaradas.

---

### User Story 3 - Elegir el juego al iniciar y persistencia separada (Priority: P3)

Al iniciar (GUI o consola), el jugador elige con qué juego jugar entre los
registrados. Los mazos, el perfil/árbol de habilidades y la colección
importada de cada juego viven separados: cambiar de juego no mezcla ni
corrompe los datos del otro.

**Why this priority**: sin selección ni persistencia separada, dos juegos no
pueden convivir en la práctica.

**Acceptance Scenarios**:

1. **Given** dos juegos registrados, **When** el jugador abre la GUI,
   **Then** puede elegir el juego antes del menú principal y el título/menú
   reflejan el juego elegido.
2. **Given** mazos guardados en Mitos del Sur, **When** el jugador cambia a
   Duelo Rápido, **Then** ve solo los mazos de Duelo Rápido y sus mazos de
   Mitos del Sur permanecen intactos al volver.

---

### User Story 4 - Gobernanza: manifiesto validable, guía y constitución (Priority: P4)

El manifiesto de un juego se valida al cargarlo con errores accionables
(campo y motivo). Existe una guía `docs/crear_un_juego.md` que documenta cada
campo del manifiesto y el proceso completo para crear un juego. La
constitución consagra el principio "el núcleo no conoce ningún juego
concreto; los juegos son datos".

**Why this priority**: la gobernanza es lo que permite que agregar lógica,
árboles y personajes sea fácil y seguro para cualquier colaborador (humano o
agente).

**Acceptance Scenarios**:

1. **Given** un manifiesto con un campo inválido (p. ej. mazo de tamaño 0 o
   una palabra clave inexistente), **When** se carga el juego, **Then** el
   error indica el juego, el campo y el motivo, y el resto de juegos siguen
   disponibles.
2. **Given** la guía `docs/crear_un_juego.md`, **When** una diseñadora la
   sigue de principio a fin, **Then** obtiene un juego jugable sin tocar el
   núcleo.

---

### Edge Cases

- Manifiesto ilegible o con JSON malformado → el juego se omite del registro
  con un error claro; los demás juegos cargan igual.
- Dos juegos con el mismo identificador → error de registro que nombra las
  dos carpetas en conflicto.
- Manifiesto que habilita una palabra clave o un efecto que el núcleo no
  implementa → error de validación que lista las opciones disponibles (mismo
  espíritu que el vocabulario de cartas).
- Juego sin planilla de cartas o con carpeta vacía → el juego carga pero se
  reporta como "sin cartas" y no permite iniciar partidas.
- Límites incoherentes (mano inicial mayor que el mazo, copias máximas 0,
  mazo de tamaño 0) → error de validación accionable.
- Mazos/perfil guardados antes de esta funcionalidad → migran automáticamente
  al juego por defecto (Mitos del Sur) sin pérdida.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El núcleo (motor, jugador, mazos, colección, importador, árbol
  de habilidades, IA) NO DEBE contener valores propios de un juego concreto:
  tamaño de mazo, copias máximas, mano inicial, límite de mano, mulligans
  máximos, palabras clave habilitadas, ramas del árbol y carpeta de cartas se
  leen de la definición de juego activa.
- **FR-002**: Una **definición de juego** DEBE declararse como datos en una
  carpeta propia bajo `juegos/`, con un manifiesto que incluya: identidad
  (id, nombre, descripción/ambientación), límites de mazo y mano, reglas de
  mulligan, recurso de pago (nombre y cantidad inicial en reserva), palabras
  clave habilitadas, efectos de vocabulario habilitados, condición de fin
  (vida = cartas del mazo), ramas y nodos del árbol de habilidades, y la
  ubicación de su planilla de cartas e imágenes.
- **FR-003**: El sistema DEBE descubrir y registrar automáticamente los
  juegos presentes en `juegos/` y ofrecer el registro a las interfaces.
- **FR-004**: La carga de un manifiesto DEBE validar sus datos y producir
  errores accionables (juego, campo, motivo, opciones válidas); un juego
  inválido no tumba el registro de los demás.
- **FR-005**: Mitos del Sur DEBE ser la primera definición registrada y el
  juego por defecto; la suite existente pasa sin cambiar expectativas de
  reglas (paridad de comportamiento).
- **FR-006**: El repositorio DEBE incluir un segundo juego de demostración
  creado solo con datos, con límites y árbol distintos, jugable de punta a
  punta (IA vs IA) — la prueba viviente de la independencia del núcleo.
- **FR-007**: Las interfaces (GUI y consola) DEBEN permitir elegir el juego
  al iniciar, y los datos persistentes (mazos, perfil, colección importada)
  DEBEN separarse por juego, con migración automática de los datos actuales
  al juego por defecto.
- **FR-008**: DEBE existir la guía `docs/crear_un_juego.md` con el proceso
  completo y la referencia de cada campo del manifiesto.
- **FR-009**: La constitución DEBE enmendarse para consagrar: "el núcleo no
  conoce ningún juego concreto; los juegos son datos", generalizando los
  principios que hoy nombran reglas de Mitos y Leyendas.
- **FR-010**: Los tests DEBEN cubrir el núcleo genérico (con definiciones
  sintéticas) y validar cada juego registrado (manifiesto válido + partida
  IA vs IA completa).

### Key Entities

- **Definición de Juego**: la identidad y las reglas paramétricas de un
  juego, expresadas como datos validables; una por carpeta en `juegos/`.
- **Registro de Juegos**: descubre las definiciones disponibles, informa las
  inválidas y entrega la definición activa al resto del sistema.
- **Manifiesto**: el fichero de gobernanza de un juego (`juego.json`); su
  esquema documentado es el contrato entre diseñadores y núcleo.
- **Árbol de habilidades por juego**: ramas y nodos declarados en el
  manifiesto; el progreso del jugador se guarda por juego.
- **Colección por juego**: cartas importadas de la planilla del juego; las
  personalizadas y los mazos también viven por juego.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Se puede crear un juego nuevo jugable modificando **cero
  líneas** del núcleo: solo ficheros nuevos bajo `juegos/<id>/`.
- **SC-002**: Paridad total: la suite completa actual pasa con Mitos del Sur
  cargado como definición de datos (ninguna expectativa de reglas cambia).
- **SC-003**: Dos juegos conviven en la misma instalación; elegir uno toma
  una sola pantalla al iniciar y los datos de cada uno permanecen separados.
- **SC-004**: El 100% de los errores de validación de manifiesto nombran el
  juego, el campo y el motivo (verificado por tests de manifiestos rotos).
- **SC-005**: Ambos juegos incluidos completan 20 partidas IA vs IA con
  ganador y sin intervención manual.

## Assumptions

- El manifiesto usa JSON legible (coherente con la persistencia del proyecto
  y sin dependencias nuevas); un futuro editor visual queda fuera de alcance.
- En esta versión, la **estructura del turno** (Agrupación → Vigilia →
  Batalla → Final) y el modelo "el mazo es la vida" son el marco común del
  motor; los juegos la parametrizan (límites, recursos, palabras clave,
  ventanas activadas/relámpago activables por bandera) pero no definen fases
  arbitrarias. Fases totalmente declarativas quedan como evolución futura de
  esta misma spec.
- El vocabulario de efectos y las palabras clave disponibles son el pool
  actual del motor; un juego elige cuáles habilita. Efectos nuevos siguen el
  principio constitucional III (primero la fábrica genérica).
- Los datos existentes (mazos.json, perfil.json, cartas/) migran al juego por
  defecto en la primera carga, sin intervención del usuario.
- El segundo juego de demostración reutiliza mecánicas existentes; su
  objetivo es probar la independencia del núcleo, no estrenar mecánicas.
