# Data Model — Motor de ejecución de habilidades MyL (Phase 1)

Entidades del núcleo y su esquema como datos. No prescribe implementación de
métodos; describe atributos, relaciones y reglas de validación derivadas de los
requisitos.

## Carta (base)

| Atributo | Tipo | Notas |
|----------|------|-------|
| `nombre` | texto | Único por colección. |
| `tipo` | enum | Aliado · Talismán · Arma · Tótem · Oro. |
| `coste` | entero ≥ 0 | Oro puede ser 0/None (Oro Inicial no tiene coste). |
| `raza` | texto \| None | Solo Aliados: Eterno, Tenebris, Sombra, Dragón, Faerie, Héroe. |
| `descripcion` | texto | Flavor / ambientación. |
| `texto_reglas` | texto | **Nuevo.** Texto natural original de la habilidad (transcripción). |
| `habilidades` | lista[Habilidad] | Comportamiento como datos. |
| `palabras_clave` | set[texto] | Sin tildes. |
| `imagen` | ruta \| None | Arte/miniatura de la carta: el `.jpg` de `cartas/` resuelto por la columna "Nombre de Archivo (Índice)". Para VK nunca es None. |
| `estado_jugabilidad` | enum | **Nuevo.** `jugable` · `parcial` · `pendiente`. |

Reglas:
- **RV-1**: `fuerza` NO es atributo de la base; solo `Aliado` la tiene.
- **RV-2**: `estado_jugabilidad = pendiente` ⇒ `habilidades` puede estar vacía,
  pero `texto_reglas` se conserva. Nunca se fabrica comportamiento.
- **RV-7**: Fuente de datos = `cartas/plantilla_cartas.xlsx`. La miniatura de
  cada carta es el `.jpg` homónimo en `cartas/` (columna "Nombre de Archivo
  (Índice)"). Las 223 cartas VK mapean 1:1; `sin_imagen` debe quedar vacía para
  el set VK.

### Aliado (Carta)

| Atributo | Tipo | Notas |
|----------|------|-------|
| `fuerza` | entero **≥ 0** | Cambio: antes exigía ≥ 1. Fenris = 0 válido. |
| `fuerza_extra` | entero | Bonos permanentes. |
| `raza` | texto \| None | |
| `armas` | lista[Arma] | Armas anexadas. |
| `mareo` | bool | No ataca el turno que entra salvo `furia`. |
| `imbloqueable` | bool | Derivado de palabra clave. |

### Arma (Carta)

| Atributo | Tipo | Notas |
|----------|------|-------|
| `bono_fuerza` | entero | Fuerza que otorga al portador. **No** es la fuerza de la carta. |

Regla **RV-3**: el importador NO exige `fuerza` a las Armas (hoy las rechaza).

### Totem (Carta)

| Atributo | Tipo | Notas |
|----------|------|-------|
| `bono_continuo` | dict | p. ej. `{"fuerza_aliados": 1, "raza": "Dragón"}`. |

## Habilidad

Dato colgado de una carta. Se ejecuta cuando su disparador ocurre o cuando el
jugador la activa pagando su coste.

| Atributo | Tipo | Notas |
|----------|------|-------|
| `nombre` | texto | Legible. |
| `descripcion` | texto | Explicación generada. |
| `disparador` | enum | Ver **Disparadores**. |
| `costes` | lista[Coste] | **Nuevo.** Vacía = sin coste. |
| `efecto` | callable(motor, jugador, fuente, objetivo) | Fábrica genérica. |
| `objetivo` | enum \| None | Tipo de objetivo requerido. |
| `opcional` | bool | Réplica u opciones "puedes…". |

### Disparadores (enum)

`al_entrar` · `al_jugar` · `al_morir` · `al_atacar` · `al_bloquear` (nuevo) ·
`al_inicio_fase` (nuevo, con parámetro de fase) · `al_salir_juego` (nuevo) ·
`activada` (nuevo: la dispara el jugador pagando coste) · `anulacion` (existente).

### Coste (nuevo)

| Verbo | Parámetro | Semántica |
|-------|-----------|-----------|
| `pagar_oro` | n | Mueve n Oros Reserva → Oro Pagado. |
| `destruir_propio` | — | Destruye un Aliado propio (dispara al_morir). |
| `desterrar_propio` | — | Envía un permanente propio al Destierro. |
| `remover_propio` | — | Envía un permanente propio a Remoción. |
| `descartar` | n | Descarta n cartas de la Mano. |
| `destierra_de_cementerio` | n | Destierra n cartas del Cementerio propio. |
| `replica` | n | Coste opcional al jugar; habilita la cláusula "si pagaste la réplica". |

Regla **RV-4**: el motor cobra TODOS los costes antes de resolver el efecto; si
alguno no puede pagarse, la habilidad no se activa (US3-3).

### Objetivo (enum)

`aliado_propio` · `aliado_rival` · `carta_en_juego` · `oro` · `carta_castillo` ·
`ninguno`. La selección respeta `inmunidad` y "no puede ser objetivo".

## Palabra clave (estado)

Modificadores de estado; sin lógica por carta. Punto de aplicación en el motor:

| Palabra clave | Aplicación | Estado |
|---------------|-----------|--------|
| única | límite de copias en mazo | existente |
| exhumar | jugable desde Cementerio | existente |
| retorno | jugable desde Destierro | existente |
| relámpago | jugable en ventanas de prioridad | existente |
| inmunidad | no elegible por efectos rivales | existente |
| furia | ataca el turno que entra | existente |
| barrera | detiene la secuencia de daño al ser botada | existente |
| absorción | anula el daño filtrado al bloquear | existente |
| mercenario | sin límite de copias | existente |
| indestructible | inmune a destrucción | **nuevo** |
| indesterrable | inmune a destierro | **nuevo** |
| guardián | no puede atacar | **nuevo** |
| lealtad | no puede cambiar de control | **nuevo** |
| embarcación | permanente de Línea de Apoyo, tamaño 0 | **nuevo** |
| maquinaria | permanente de Línea de Apoyo, tamaño 1 | **nuevo** |
| errante | puede moverse entre líneas/portadores | **nuevo** |

## Zona

Lugar donde reside una carta. Ya modeladas en `Jugador`; las habilidades mueven
cartas entre ellas.

`Mano` · `Castillo` (mazo, boca abajo) · `Cementerio` · `Destierro` · `Remoción`
· `Línea de Ataque` · `Línea de Defensa` · `Línea de Apoyo` · `Reserva de Oro` ·
`Oro Pagado`.

Regla **RV-5**: mover a `Remoción`/`Destierro` NO dispara `al_morir`; a
`Cementerio` por destrucción sí.
Regla **RV-6**: "buscar en Castillo" no revela al rival el orden ni el resto del
Castillo (información oculta).

## Reporte de cobertura

Resultado de importar un set.

| Campo | Tipo | Notas |
|-------|------|-------|
| `creadas` / `actualizadas` | lista[nombre] | Como hoy. |
| `rechazadas` | lista[(fila, nombre, motivo)] | Debe ser 0 por forma tras P1. |
| `jugables` / `parciales` / `pendientes` | lista[nombre] | **Nuevo.** Cobertura por estado. |
| `resumen()` | texto | Totales + detalle, en español, sin caracteres fuera de la consola. |

## Transiciones de estado de jugabilidad

```
(importación) --representa toda la habilidad--> jugable
(importación) --representa parte--------------> parcial
(importación) --efecto no soportado----------> pendiente   (conserva texto_reglas)
```

Reimportar no cambia el estado salvo que cambien los datos de la carta o el
soporte del vocabulario crezca (US4 / edge "reimportación").
