# Crear un juego con el Motor TCG

Este proyecto es un **motor de creación de juegos de cartas por turnos**. El
núcleo (motor de turnos, zonas, combate, habilidades, IA e interfaz) **no
conoce ningún juego concreto**: cada juego se declara como **datos** en una
carpeta bajo `juegos/`. Mitos del Sur es solo la primera definición; puedes
crear otras sin tocar una línea del núcleo.

Esta guía te lleva de cero a un juego jugable.

## 1. Crea la carpeta del juego

```
juegos/
└── mi_juego/
    ├── juego.json          # el manifiesto (reglas como datos)
    └── cartas/
        └── plantilla_cartas.csv   # tus cartas (y opcionalmente imágenes PNG/JPG)
```

El nombre de la carpeta es libre; lo que identifica al juego es el campo
`id` del manifiesto.

## 2. Escribe el manifiesto `juego.json`

El manifiesto es un objeto JSON. Este es el mínimo:

```json
{
  "id": "mi_juego",
  "nombre": "Mi Juego"
}
```

Todos los campos y sus valores por defecto:

| Campo | Tipo | Por defecto | Qué controla |
|---|---|---|---|
| `id` | texto | *(obligatorio)* | Identificador único del juego. |
| `nombre` | texto | *(obligatorio)* | Nombre visible en el menú. |
| `descripcion` | texto | `""` | Ambientación; se muestra bajo el nombre. |
| `tamano_mazo` | entero ≥ 1 | `50` | Cartas exactas que debe tener un mazo. |
| `copias_maximas` | entero ≥ 1 | `3` | Copias máximas por carta (el recurso es libre). |
| `mano_inicial` | entero ≥ 1 | `8` | Cartas de la mano inicial (no puede superar el mazo). |
| `limite_mano` | entero ≥ 1 | `8` | Tope de cartas en mano al final del turno. |
| `mulligans_maximos` | entero ≥ 0 | `7` | Cuántas veces se puede cambiar la mano inicial. |
| `limite_turnos` | entero ≥ 1 | `200` | Tope de seguridad anti-partidas infinitas. |
| `recurso` | texto | `"Oro"` | Nombre de la carta de recurso con la que se paga. |
| `palabras_clave` | lista | *(todas)* | Palabras clave habilitadas (ver abajo). |
| `efectos` | lista | *(todos)* | Efectos de vocabulario habilitados (ver abajo). |
| `arbol` | objeto | `{}` | Ramas del árbol de habilidades: `{ "Rama": ["Nodo", ...] }`. |
| `carpeta_cartas` | texto | `"cartas"` | Subcarpeta (relativa al juego) con la planilla e imágenes. |

### Palabras clave disponibles

El motor implementa hoy: `furia`, `exhumar`, `relampago`, `retorno`,
`inmunidad`, `unica`, `absorcion`, `mercenario`, `barrera`, `imbloqueable`,
`anulacion`. Tu juego habilita las que quiera; las demás no existirán en él.

### Efectos disponibles

Vocabulario de efectos para la columna `habilidad` de las cartas:
`robar`, `recuperar`, `botar_rival`, `descartar_rival`, `ganar_fuerza`,
`potenciar`, `debilitar`, `destruir_debil`, `remover_debil`,
`desterrar_debil`, `impedir_bloqueos`, `cancelar`.

> Si necesitas una **mecánica nueva** que no está en estas listas, primero se
> agrega al núcleo como efecto o palabra clave genérica (ver la constitución,
> principio III), y queda disponible para todos los juegos.

## 3. Añade tus cartas

Crea `cartas/plantilla_cartas.csv` con una fila por carta y estos encabezados:

```csv
nombre,tipo,coste,fuerza,raza,habilidad,descripcion
Guerrero Novato,Aliado,1,2,Humano,,Un luchador básico.
Rayo Veloz,Talismán,2,0,,al_jugar:botar_rival(2),El mazo rival bota 2 cartas.
Bandera de Guerra,Tótem,3,0,,continua:fuerza_aliados(1),Tus aliados ganan +1.
```

- `tipo`: `Aliado`, `Talismán`, `Arma`, `Tótem` o el nombre de tu `recurso`.
- `habilidad`: usa el vocabulario (`disparador:efecto(n)`, palabras clave
  separadas por `;`). Ver la sintaxis completa en el README, sección
  *Importar tus cartas*.
- Imágenes: copia PNG/JPG a la misma carpeta; se enlazan por nombre de
  archivo (`Guerrero Novato` → `guerrero-novato.png`). Son opcionales: sin
  imagen se usa un arte por defecto.

La carta de **recurso** (p. ej. "Oro" o "Chispa") no va en la planilla: el
motor la genera automáticamente con el nombre que pusiste en `recurso`.

## 4. Juega

```bash
python -m criatures_tcg --gui     # elige tu juego en la pantalla inicial
python -m criatures_tcg           # versión de consola (también pregunta el juego)
```

Al iniciar, si hay más de un juego registrado, se te pedirá elegir. Cada
juego guarda sus mazos y su perfil por separado en `datos_juego/<id>/`, así
que puedes tener varios juegos sin que se mezclen.

## 5. Validación y errores

El manifiesto se valida al cargarlo. Si algo está mal, el juego se omite del
registro (los demás siguen disponibles) y el error indica **el juego, el
campo y el motivo**. Por ejemplo:

```
juego 'mi_juego', campo 'palabras_clave': no soportadas por el motor:
['teletransporte']. Disponibles: ['absorcion', 'anulacion', ...]
```

## Referencia de código

- `criatures_tcg/definicion_juego.py` — `DefinicionJuego`, `validar_manifiesto`
  y `RegistroJuegos`.
- `criatures_tcg/sesion.py` — `ContextoJuego`: liga una definición con sus
  mazos, perfil y colección.
- `juegos/mitos_del_sur/juego.json` y `juegos/duelo_rapido/juego.json` —
  ejemplos completos (Duelo Rápido está hecho **solo con datos**).
