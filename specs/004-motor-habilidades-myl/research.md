# Research — Motor de ejecución de habilidades MyL (Phase 0)

Decisiones de diseño que resuelven las incógnitas del plan. Formato:
Decisión · Justificación · Alternativas descartadas.

## R1. Forma del modelo de carta (Armas sin fuerza, Aliados de fuerza 0)

**Decisión**: La fuerza deja de ser obligatoria y positiva. `Aliado.fuerza`
admite 0. Las Armas NO tienen `fuerza` propia (mantienen `bono_fuerza`, que es la
fuerza que otorgan al portador); el importador deja de exigir `fuerza` a las
Armas y de rechazar fuerza 0 en Aliados. La columna `fuerza` de la plantilla se
interpreta solo para Aliados; vacía = sin fuerza (Arma/Talismán/Tótem/Oro).

**Justificación**: Refleja las reglas reales de MyL (solo los Aliados llevan el
escudo de fuerza) y desbloquea SC-001 (0 rechazos por forma). Cambio mínimo:
`cartas.py` ya separa `Aliado.fuerza` de `Arma.bono_fuerza`; el bug vive en la
validación del importador (`_validar_fila` trata Arma como Aliado).

**Alternativas descartadas**: (a) asignar fuerza ficticia a las Armas — viola "no
fabricar datos"; (b) un tipo de carta nuevo para Armas sin fuerza — redundante,
ya existe `Arma`.

## R2. Representación de habilidades como datos

**Decisión**: Mantener y ampliar el modelo actual: una `Habilidad` es un dato
`(nombre, descripcion, disparador, efecto, objetivo, coste)`. Se amplía con:
- **coste** opcional (lista de sub-costes: pagar N Oros, destruir/desterrar/
  remover/descartar como coste) que el motor cobra antes de resolver el efecto.
- **disparadores** nuevos: `al_bloquear`, `al_inicio_fase(fase)`,
  `al_salir_juego`, y `activada` (habilidad con coste que el jugador dispara).
- El texto DSL de la columna `habilidad` sigue separando piezas por `;`, con la
  sintaxis existente `disparador:efecto(n[, raza=R])`, palabras clave sueltas, y
  se añade sintaxis de coste `coste[/coste]:efecto(n)` para activadas.

**Justificación**: Cumple el principio III (habilidades como datos, sin ramas por
nombre). Reutiliza `disparar()` y las fábricas de `habilidades.py`. Evita un
motor de reglas nuevo.

**Alternativas descartadas**: (a) un intérprete de lenguaje natural sobre el
texto de reglas — frágil y no determinista; (b) subclases por carta — prohibido
por la constitución.

## R3. Palabras clave nuevas y dónde se aplican

**Decisión**: Agregar a `PALABRAS_CLAVE_ESTADO` de `vocabulario.py`:
`indestructible, indesterrable, embarcacion, maquinaria, lealtad, errante,
guardian, absorcion` (esta última ya se aplica en combate) y tratar `réplica`
como coste-al-jugar opcional (ver R4). Puntos de aplicación en `motor.py`:
- `indestructible` → `destruir_aliado`/`verificar_muertes` no lo envían al
  Cementerio.
- `indesterrable` → `desterrar_aliado`/efectos de destierro lo ignoran.
- `guardian` → no puede declararse atacante (`fase_batalla`).
- `errante` / `embarcacion` / `maquinaria` → ubicación y tamaño en Línea de
  Apoyo (marcadores de zona/tamaño; el comportamiento concreto de cada carta se
  cuelga como efecto).
- `lealtad` → no puede cambiar de control (efectos de "ganar control" lo ignoran).

**Justificación**: Consistente con cómo ya se aplican `inmunidad`, `barrera`,
`furia`. Cada palabra clave es un check de estado, no lógica por carta.

**Alternativas descartadas**: modelar cada palabra clave como habilidad disparada
— más pesado y menos legible que un check de estado en el punto pertinente.

## R4. Costes de habilidad y "réplica"

**Decisión**: Un coste es un dato con verbo + cantidad/objetivo (`pagar_oro(n)`,
`destruir_propio`, `desterrar_propio`, `remover_propio`, `descartar(n)`,
`destierra_de_cementerio(n)`). El motor intenta cobrarlos todos; si alguno no
puede pagarse, la habilidad no se activa (US3 escenario 3). "Réplica" es un coste
opcional evaluado al jugar la carta: si el jugador lo paga, se aplica la cláusula
"si pagaste la réplica…".

**Justificación**: Cubre el patrón omnipresente en VK ("paga 1 Oro − …",
"destruye un Aliado que controles − …", "Réplica: …"). Mantiene la resolución
atómica (todos los costes o ninguno).

**Alternativas descartadas**: costes implícitos dentro del efecto — mezcla
responsabilidades y complica el "no se pudo pagar → no se activa".

## R5. Familias de efecto a implementar

**Decisión**: Ampliar `habilidades.py` con fábricas genéricas para: robar, botar
(ya existe `dana/botar`), descartar (propio/rival), anular (ya existe
ANULACION; generalizar a "anular objetivo que no sea Oro"), cancelar habilidad,
buscar en Castillo (mover a Mano sin revelar orden), jugar sin pagar coste (desde
Castillo/Cementerio/Destierro), mover entre zonas (Mano/Castillo/Cementerio/
Destierro/Remoción), modificar fuerza (ya existe), ganar control, agrupar Oro.
Cada una recibe `(motor, jugador, fuente, objetivo)` y respeta protecciones
(inmunidad, "no puede ser anulado", indestructible, etc.).

**Justificación**: Es el conjunto observado al clasificar las 223 cartas VK.
Genéricas y parametrizables ⇒ cubren muchas cartas con pocas fábricas.

**Alternativas descartadas**: implementar solo las de mayor frecuencia — deja el
corpus a medias y dificulta medir cobertura real.

## R6. Marca de jugabilidad y reporte de cobertura

**Decisión**: `Carta` gana un campo `estado_jugabilidad`:
`jugable` | `parcial` | `pendiente`. El importador clasifica cada carta según si
su habilidad se representó por completo, en parte, o no se pudo (efecto aún no
soportado). El reporte agrega totales por estado y lista el detalle por carta.
Ninguna carta con efecto no soportado inventa comportamiento: entra como
`pendiente` conservando su texto de reglas original en un campo
`texto_reglas`.

**Justificación**: Cumple FR-010/FR-011 y "no fabricar datos"; hace visible el
avance por cobertura entre fases.

**Alternativas descartadas**: rechazar las no soportadas (regresa al problema
actual) o marcarlas como jugables vacías (engaña sobre la cobertura).

## R7. Conservar el texto de reglas original

**Decisión**: Añadir `texto_reglas` a `Carta` para guardar el texto natural de la
columna `habilidad` de la plantilla. El DSL/efectos van en `habilidades`; el
texto humano queda como referencia y para mostrar en la GUI.

**Justificación**: La plantilla es transcripción fiel; no debe perderse al pasar
al motor. Habilita comparar comportamiento ejecutado vs. texto oficial.

**Alternativas descartadas**: descartar el texto tras parsear — pierde la fuente
de verdad y complica auditar la cobertura.

## R8. Compatibilidad con cartas de diseño propio existentes

**Decisión**: Ampliar, no reemplazar, el vocabulario y el modelo. Las cartas y
tests actuales (efectos simples, tótems `continua:fuerza_aliados`) siguen
funcionando sin cambios; los nuevos campos tienen valores por defecto que no
alteran el comportamiento previo.

**Justificación**: Evita regresiones (principio IV) y respeta el trabajo previo.

**Alternativas descartadas**: reescribir el vocabulario desde cero — riesgo alto
de regresión sin beneficio.
