# Implementation Plan: Reglas oficiales de Mitos y Leyendas

**Spec**: `specs/001-reglas-oficiales/spec.md` | **Fecha**: 2026-07-14

## Decisión confirmada por el usuario

El modo clásico (castillo de 20 puntos) se **reemplaza por completo** por las
reglas oficiales. No se mantienen dos modos.

## Alcance de esta iteración

Historias **P1 y P2** (US1–US4): castillo-mazo, zonas y líneas, combate por
diferencia, mulligan, armas anexadas, tótems con efectos continuos y razas.
**US5 (Guerra de Talismanes y Anulación) se difiere** a una iteración
posterior, como permite la spec.

## Diseño técnico

### Modelo (cumple Constitución I y III)

- `Jugador` pasa a zonas explícitas: `castillo` (lista, el final es el tope),
  `mano`, `cementerio`, `destierro`, `linea_defensa`, `linea_ataque`,
  `linea_apoyo` (tótems), `reserva_oro`, `oro_pagado` (listas de cartas Oro).
  Propiedad `aliados` = defensa + ataque. `esta_vivo()` = castillo no vacío.
- `cartas.py`: nuevo `TIPO_TOTEM`; `Aliado.raza: str | None`,
  `Aliado.armas: list`; `Arma` (dataclass) con `bono_fuerza`; `Totem` con
  `bono_continuo: dict` (`fuerza_aliados`, `raza` filtro opcional). Se elimina
  `agotado` (lo reemplaza la pertenencia a línea); `mareo` se conserva (no
  ataca el turno que entra; bloquear sí puede).
- Daño = botar: `Motor.dana_castillo(jugador, n)` mueve las `n` primeras
  cartas del castillo al cementerio (respetando `proteccion_por_turno` del
  árbol). Sin puntos de vida.
- Fuerza efectiva = fuerza base + bonos permanentes + armas anexadas + tótems
  propios (filtrados por raza) + bono del árbol.

### Motor: fases

1. **Agrupación**: `oro_pagado`→`reserva_oro`; `linea_ataque`→`linea_defensa`;
   mareo fuera; se restaura la protección del turno.
2. **Vigilia**: (A) un Oro opcional de la mano a la reserva — primera acción
   de la fase; (B) jugar cartas pagando (reserva→pagado). Aliado→defensa,
   Arma→anexar a portador elegido (no se puede jugar sin aliados propios),
   Tótem→apoyo, Talismán→efecto y cementerio.
3. **Batalla**: atacantes (sin mareo, desde defensa) se mueven a ataque y
   disparan `al_atacar`; el defensor bloquea solo desde su defensa (mareo
   puede bloquear); daño por pareja según la tabla oficial (la diferencia bota
   cartas); sin bloqueo, toda la fuerza.
4. **Final**: `recuperacion_final_turno` (cementerio→fondo del castillo),
   robar 1 (castillo vacío = derrota), descartar hasta 8 (decide el dueño).

### Preparación

Mazo de 50 exactas. 1 Oro sin habilidad del castillo a la reserva (más
`oro_inicial` del árbol). Barajar, robar 8 (+`mano_extra`). Mulligan: repetir
con una carta menos por vez (mínimo 1), decisión del controlador.

### Controladores (API nueva)

Se agregan `decidir_mulligan(motor, jugador) -> bool` y
`elegir_descarte(motor, jugador) -> Carta` a los tres controladores. El
gráfico suma solicitudes `mulligan` (Sí/No) y `descartar` (clic en la mano).
La IA: mulligan si no tiene Oros en mano (hasta 2 veces); descarta la carta
más cara repetida.

### Árbol de habilidades (FR-019, re-mapeo)

| Nodo | Antes | Ahora |
|---|---|---|
| Piel de Cuero | castillo +3 | `proteccion_por_turno` 1 (ignora 1 daño por turno) |
| Favor de Tren-Tren | castillo +5 | `proteccion_por_turno` 1 adicional |
| Yerbas Medicinales | curación 1/turno | `recuperacion_final_turno` 1 (cementerio→castillo) |
| Pepitas / Tesoro | oro inicial | igual (Oros extra del castillo a la reserva) |
| Resto | fuerza/mano/descuento | sin cambios |

### Mazos y colección

`TAMANO_MAZO = 50`. Mazo básico rebalanceado: 18 Oros, 22 Aliados (con razas:
Bestia, Espíritu, Brujo, Serpiente), 6 Talismanes, 2 Armas anexables, 2
Tótems nuevos (`Tótem de la Bestia`, `Altar de los Espíritus`). Migración
FR-018: mazos guardados con menos de 50 se rellenan con Oros al cargar (los
sobrantes quedan inválidos y el constructor lo señala).

### Interfaces

- GUI: la fila de cada jugador muestra defensa+ataque (atacantes marcados);
  info de castillo pasa a "cartas restantes"; oro como `reserva/pagado`;
  tótems listados en la línea de info; solicitudes nuevas de mulligan y
  descarte. La cortina del hotseat no cambia.
- CLI: mismos cambios textuales y preguntas nuevas.

### Riesgos

- La IA debe seguir cerrando partidas (SC-001): se verifica con 20 semillas.
- El descarte/mulligan agregan solicitudes al hilo del motor: se prueban en
  headless igual que las existentes.

## Constitución check

- I ✅ reglas solo en el motor; II ✅ español; III ✅ tótems/armas como datos
  (`bono_continuo`, `bono_fuerza`), sin casos por carta; IV ✅ cada regla con
  test + partidas IA vs IA; V ✅ sin dependencias nuevas.
