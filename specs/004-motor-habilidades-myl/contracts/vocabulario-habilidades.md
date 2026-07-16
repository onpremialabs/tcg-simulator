# Contrato — Vocabulario de habilidades como datos

Interfaz interna que expone `vocabulario.parsear(especificacion)` al importador.
Amplía el contrato actual sin romperlo: toda especificación válida hoy sigue
siendo válida.

## Entrada

La columna `habilidad` de la plantilla. Piezas separadas por `;`. Cada pieza es
una de:

1. **Palabra clave de estado** (con o sin tilde):
   `unica`, `exhumar`, `relampago`, `inmunidad`, `retorno`, `furia`, `absorcion`,
   `mercenario`, `barrera`, `indestructible`, `indesterrable`, `guardian`,
   `lealtad`, `embarcacion`, `maquinaria`, `errante`.

2. **Palabra clave de motor**: `imbloqueable`, `anulacion`.

3. **Habilidad disparada**: `disparador:efecto(n[, raza=R])`
   - disparadores: `al_entrar`, `al_jugar`, `al_morir`, `al_atacar`,
     `al_bloquear`, `al_salir`, `al_inicio_fase`.
   - efectos: ver **Catálogo de efectos**.

4. **Bono continuo de Tótem**: `continua:fuerza_aliados(n[, raza=R])`.

5. **Habilidad activada con coste** (nuevo):
   `coste[/coste...]:efecto(n)` — el jugador la dispara pagando los costes.
   - costes: `pagar_oro(n)`, `destruir_propio`, `desterrar_propio`,
     `remover_propio`, `descartar(n)`, `destierra_cementerio(n)`.

6. **Réplica** (nuevo): `replica(n):efecto(...)` — coste opcional al jugar.

## Catálogo de efectos

| Efecto | Objetivo | Semántica |
|--------|----------|-----------|
| `robar(n)` | ninguno | El controlador roba n. |
| `botar_rival(n)` | ninguno | El Castillo rival bota n. |
| `descartar_rival(n)` | ninguno | El rival descarta n al azar. |
| `descartar_propio(n)` | ninguno | El controlador descarta n. |
| `recuperar(n)` | ninguno | Cementerio → fondo del Castillo, n. |
| `ganar_fuerza(n)` | ninguno | La fuente gana +n permanente. |
| `potenciar(n)` | aliado_propio | +n a un Aliado propio. |
| `debilitar(n)` | aliado_rival | −n a un Aliado rival. |
| `destruir_debil(n)` | aliado_rival | Destruye si fuerza ≤ n. |
| `remover_debil(n)` | aliado_rival | A Remoción si fuerza ≤ n. |
| `desterrar_debil(n)` | aliado_rival | A Destierro si fuerza ≤ n. |
| `impedir_bloqueos(0)` | ninguno | El rival no bloquea este turno. |
| `anular(0)` | carta_en_juego | **Nuevo.** Anula la carta objetivo que no sea Oro. |
| `cancelar_habilidad(0)` | carta_en_juego | **Nuevo.** Cancela una habilidad. |
| `buscar_castillo(n)` | carta_castillo | **Nuevo.** Mueve n del Castillo a la Mano (sin revelar orden). |
| `jugar_gratis(0)` | carta_castillo/cementerio/destierro | **Nuevo.** Juega una carta sin pagar su coste. |
| `mover_zona(0, destino=Z)` | carta_en_juego | **Nuevo.** Mueve la carta objetivo a la zona Z. |
| `ganar_control(0)` | aliado_rival | **Nuevo.** Toma control (respeta `lealtad`). |
| `agrupar_oro(n)` | oro | **Nuevo.** Mueve n Oros objetivo a Oro Pagado de su dueño. |

Los efectos nuevos respetan protecciones: no afectan cartas con `inmunidad`,
`indestructible` (destrucción), `indesterrable` (destierro) o "no puede ser
anulado" según corresponda.

## Salida (dict)

```text
{
  "habilidades": [Habilidad, ...],   # datos con disparador/costes/efecto/objetivo
  "imbloqueable": bool,
  "bono_continuo": dict | None,       # tótems
  "palabras_clave": set[str],         # estado (incl. nuevas)
  "descripcion": str,                 # legible, en español
  "soporte": "completo" | "parcial" | "ninguno"   # NUEVO: base del estado_jugabilidad
}
```

## Reglas de error

- Una pieza fuera del vocabulario **ya no** aborta la fila. En su lugar, marca
  `soporte = parcial` o `ninguno` y conserva el `texto_reglas` original; el
  importador la registra como `parcial`/`pendiente` (FR-010, R6). El modo
  estricto anterior (excepción `ErrorDeVocabulario`) se conserva como opción para
  las cartas de diseño propio que quieran validación dura.
- Un Tótem con habilidad que no produce `bono_continuo` ni otras habilidades
  válidas se marca `pendiente`, no se rechaza.

## Compatibilidad

- Todas las piezas válidas antes siguen produciendo el mismo resultado.
- El campo `soporte` es aditivo; los consumidores que lo ignoren no se rompen.
