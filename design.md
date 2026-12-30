# TCG Simulator: sistema visual

Guía para diseñar y programar la interfaz de la app. Describe el sistema aprobado por Carlos el 30-12-2026. La referencia visual es `sistema-de-diseno.html`; si algo difiere, manda el HTML.

## 1. Alcance

Este sistema define **la interfaz que rodea al contenido del juego**. No define el contenido.

| Lo define este sistema | Lo pone la app y no se toca |
|---|---|
| Color, tipografía, espacio y forma de la interfaz | Cartas: ilustración, marco, nombre y texto |
| Botones, campos, paneles, navegación, diálogos | Tipos y sus símbolos |
| Datos sobre la mesa: vida, estados, acciones | Logos, sobres, reversos y moneda |
| Iconos de interfaz | Lenguaje y reglas del juego |
| Movimiento de la interfaz | Color de mesa de cada juego (`--mesa`) |

Las cartas, sobres y símbolos del HTML son relleno. No son assets para la app ni reemplazan nada en ella.

## 2. Principios

1. **Verde avanza.** Un solo color para la acción principal: jugar, abrir, comprar, atacar, terminar turno.
2. **Azul tú, rojo rival.** Fuera del combate, el rojo solo significa borrar o error, y el azul, elegido.
3. **Noche enmarca.** Cabecera, navegación y datos sobre la mesa van en azul noche. El contenido va en paneles.
4. **Plano y simple.** La jerarquía sale del color de la superficie. Sin biseles, brillos ni degradados decorativos en los controles.
5. **Nada depende solo del color.** Siempre hay también forma, texto, icono o cifra.

## 3. Tokens

`light-dark()` da el valor de modo claro y luego el de modo oscuro.

```css
:root{color-scheme:light dark;
/* 1. Superficies y texto */
--fondo:light-dark(#edf1f8,#0a1322); --panel:light-dark(#ffffff,#142138); --panel-2:light-dark(#dfe7f3,#22344f);
--texto:light-dark(#0c1a30,#f3f6fc); --texto-2:light-dark(#44536b,#b6c3d9);
--linea:light-dark(#c5d0e0,#30456a); --linea-campo:light-dark(#66768f,#8396b6);
/* 2. Marca y acción */
--noche:light-dark(#0c1f3f,#060d19); --sobre-noche:#ffffff; --sobre-noche-2:#c3d0e6;
--azul:light-dark(#1550b4,#2a66d1); --azul-texto:light-dark(#1550b4,#9cc2ff);
--verde:#0d7a3e; --verde-alto:#0a6533; --ambar:#ffc21f; --rojo:light-dark(#c01f2c,#c9303c); --rojo-texto:light-dark(#b01a26,#ff9d9f);
/* 3. Bandos */
--tuyo:#2f7df0; --rival:#e5424d;
/* 4. Estado de carta */
--vida:#3ddc84; --vida-media:#ffb52e; --hud:#07101f;
/* 5. Tipografía */
--f-titulo:"Barlow Semi Condensed","Arial Narrow",sans-serif; --f-texto:Barlow,"Helvetica Neue",Arial,sans-serif;
--t-banda:46px; --t-1:34px; --t-2:26px; --t-3:20px; --t-base:17px; --t-menor:15px; --t-min:13px;
/* 6. Espacio y forma */
--e-1:4px; --e-2:8px; --e-3:12px; --e-4:16px; --e-5:24px; --e-6:32px;
--r-1:4px; --r-2:8px; --r-3:12px; --toque:44px;
--corte:polygon(0 0,calc(100% - 11px) 0,100% 11px,100% 100%,11px 100%,0 calc(100% - 11px));
/* 7. Movimiento */
--m-corto:.15s; --m-medio:.3s; --m-giro:.55s cubic-bezier(.2,.8,.3,1);
/* 8. Foco */
--foco:light-dark(#0c1a30,#ffc21f);
}
```

`--mesa` no está en la lista porque la define cada juego desde la app. Se usa solo en el tablero, la portada, la vista previa de carta y la tarjeta de cada juego.

### Contraste medido

| Combinación | Claro | Oscuro | Mínimo |
|---|---|---|---|
| `--texto` sobre `--fondo` | 15,4 | 17,2 | 4,5 |
| `--texto-2` sobre `--fondo` | 6,9 | 10,4 | 4,5 |
| `--texto-2` sobre `--panel-2` | 6,3 | 7,1 | 4,5 |
| Blanco sobre `--verde` | 5,4 | 5,4 | 4,5 |
| Blanco sobre `--azul` | 7,4 | 5,4 | 4,5 |
| `--azul-texto` sobre `--panel` | 7,4 | 8,9 | 4,5 |
| `--rojo-texto` sobre `--panel` | 6,9 | 8,1 | 4,5 |
| `--sobre-noche-2` sobre `--noche` | 10,5 | 12,5 | 4,5 |
| `--linea-campo` sobre `--panel` | 4,6 | 5,4 | 3 |
| `--ambar` sobre `--noche` | 10,1 | 12,0 | 3 |
| `--vida` sobre `--hud` | 10,7 | 10,7 | 3 |

### Uso correcto del color

- `--verde`: una vez por grupo de acciones. Nunca para «correcto» ni como adorno.
- `--ambar`: línea del destino actual, icono de saldo, anillo épico y banda de turno. Nunca como texto sobre fondo claro.
- `--rojo` es relleno; `--rojo-texto` es texto y contorno. Igual con `--azul` y `--azul-texto`.
- `--linea` separa contenido. `--linea-campo` delimita controles.

## 4. Tipografía

| Token | Tamaño | Familia y peso | Uso |
|---|---|---|---|
| `--t-banda` | 46px | Barlow Semi Condensed 700 | Banda de turno |
| `--t-1` | 34px | Barlow Semi Condensed 700 | Título mayor |
| `--t-2` | 26px | Barlow Semi Condensed 700 | Título de panel |
| `--t-3` | 20px | Barlow Semi Condensed 700 | Subtítulo |
| `--t-base` | 17px | Barlow 400 y 600 | Texto, campos y botones |
| `--t-menor` | 15px | Barlow 400 | Apoyo |
| `--t-min` | 13px | Barlow 600 | Navegación y datos en mesa |

- El nombre del juego en la portada va de 40 a 68px según el ancho.
- El botón grande usa Barlow a 20px.
- Los campos usan 17px para evitar el zoom automático al enfocar.
- Mínimo absoluto: 12px, solo en estados y nombres de zona sobre la mesa.
- Mayúscula inicial solamente. No escribir títulos ni botones en mayúsculas.
- Barlow tiene licencia SIL Open Font. El texto dentro de las cartas conserva la fuente de la app.

## 5. Forma y espacio

- **Esquina cortada** (`--corte`, 11px, arriba a la derecha y abajo a la izquierda): firma del sistema, exclusiva de la acción principal.
- Radios: 4px en etiquetas, 8px en botones y campos, 12px en paneles, diálogos y hojas. Píldora solo en fichas de filtro.
- Espacio: 4, 8, 12, 16, 24 y 32px.
- Pantalla móvil: margen de 12px, paneles con 16px a los lados y 14px entre paneles.
- Objetivo táctil mínimo: 44px. Botón grande: 56px. Ataque: 54px.
- Punto de cambio: 900px. Por debajo, navegación al pie y una columna.
- Diseñar a 390px y comprobar desde 320px.

## 6. Contenedores de contenido

El sistema reserva el lugar y define el entorno. La app pone la imagen, sin recortes, filtros ni textos encima, salvo los casos indicados.

| Contenedor | Medidas | Estados y comportamiento |
|---|---|---|
| Carta completa | 5:7. En el sobre: 70% del ancho, máximo 300px | Reposo, tapada, volteada |
| Carta en rejilla | 5:7, tres columnas en móvil, 8px entre cartas | Obtenida con nombre y cantidad. Faltante: reverso en gris al 35% con su nombre |
| Miniatura | 5:7, 46px de ancho | Abre la carta completa |
| Carta en mesa | 5:7, tamaño según el tablero | Tocable: halo. Con daño: ver Datos sobre la carta |
| Rara | Igual | Anillo de 3px `--tuyo` y texto de rareza |
| Épica | Igual | Anillo de 4px `--ambar` y texto de rareza |
| Sobre | 500:840, máximo 250px de ancho | Cerrado, rasgándose, abierto. Gesto o toque |
| Símbolo de tipo | 1:1, de 13 a 30px en mesa | Al pie de la carta, en fila. Con texto alternativo |
| Logo o nombre del juego | Cabecera de 52px, título de 24px | Sin efectos ni cambios |
| Moneda | 1:1, 150px | Espera, lanzamiento y resultado escrito |

## 7. Componentes

La columna Selector indica la clase o el id que la app ya usa, para localizar cada pieza.

### Acciones y navegación

| Componente | Selector | Especificación |
|---|---|---|
| Botón principal | `.fuerte` | `--verde`, texto blanco 700, esquina cortada, 20px a los lados. Encima: `--verde-alto`. |
| Botón secundario | `button` | `--panel-2`, `--texto` 600, radio 8px. |
| Botón de borrar | `.malo` | Contorno de 2px y texto en `--rojo-texto`, sin relleno. |
| Botón grande | `.gran` | 56px de alto, 20px de texto. |
| Desactivado | `:disabled` | Sin relleno, contorno `--linea`, `--texto-2`. Pierde la esquina cortada. |
| Cabecera | `header` | `--noche`, 52px de alto, título de 24px. |
| Pestañas | `#sub` | Sobre `--noche`. Actual: blanco y línea ámbar de 3px abajo. |
| Navegación | `nav` | Seis destinos, 58px de alto, icono de 24px y texto de 13px. Actual: blanco y línea ámbar de 3px arriba. |

### Entrada de datos

| Componente | Selector | Especificación |
|---|---|---|
| Campo y lista | `.c` | Etiqueta 600 arriba, control de 44px, borde de 1,5px `--linea-campo`, ayuda abajo. |
| Casilla | `.t` | 24px, `--azul`. |
| Cantidad | `.paso` | Botones a los lados del valor. Se desactivan en el límite. |
| Opción | `.op` | Botón de radio, título y descripción. Elegida: borde de 2,5px `--azul-texto` y fondo azul al 11%. |
| Ficha de filtro | `.fichas` | Píldora con contorno. Elegida: `--azul` y texto blanco. El color y el nombre del tipo vienen de la app. |

### Información

| Componente | Selector | Especificación |
|---|---|---|
| Panel | `.pag > section` | `--panel` sobre `--fondo`, radio 12px, sin sombra. |
| Fila de mazo | `.car` | Miniatura, nombre, datos y copias. |
| Contador de mazo | `.cuenta` | Fijo arriba: total, qué falta y guardar. |
| Selector de juego | `.juegos` | Fondo con la mesa del juego. Actual: anillo azul separado 2px. |
| Portada | `.hero` | Color de mesa con dos franjas diagonales tenues. Tres cartas y una acción principal. |
| Progreso | `progress` | 10px de alto, `--azul-texto`, con la cifra escrita. |
| Curva y comparación | `.curva`, `.barra` | Azul para lo propio, `--rojo` para el rival. |
| Aviso en página | `.prob` | «i» azul: falta algo. «!» rojo (`.g`): impide jugar. |
| Diálogo | `dialog` | Máximo 560px, radio 12px, fondo noche al 78%. |
| Aviso breve | `#nota` | Colores invertidos. Confirma y se va; nunca pide una acción. |

### Combate

| Componente | Selector | Especificación |
|---|---|---|
| Datos sobre la carta | `.hud` | Vida en etiqueta `--hud`, arriba a la derecha, con barra. Completa: `--vida`. Con daño: `--vida-media`. |
| Estado | `.est` | Etiqueta blanca con texto oscuro, a la izquierda. Siempre con palabra. |
| Acción de turno | `#p-botones.turno` | Verde, a la derecha de la carta activa. En turno rival: apagada. |
| Ataque | `.ataque` | Nombre a la izquierda y daño de 28px a la derecha. Verde si se puede pagar; apagado y legible si no. |
| Mensaje | `#p-mensaje` | Una frase en `--hud`, arriba al centro. |
| Menú | `.menu-arena` | 44 × 44px, arriba a la derecha. |
| Banda de turno | `#p-aviso` | Franja noche de lado a lado, línea ámbar arriba y texto de 46px. |
| Barra de jugador | `.lado` | Línea de 5px: `--rival` o `--tuyo`. En blanco: objetivo válido. |
| Hoja de partida | `.hoja` | Sube desde el pie. Jugadas e historial; permite jugar sin arrastrar. |
| Cortina | `#p-cortina` | Fin de partida o cambio de jugador. Título de 58px. |

### Opcionales

No existen hoy en la app. En el HTML están marcados como «Nuevo».

| Componente | Especificación |
|---|---|
| Cabecera con saldo | Créditos y sobres sin abrir, con icono ámbar y cifra 700. |
| Ficha de rival | 116px de ancho, inicial en círculo rojo, nombre, «Nivel 2 de 4» y barra. |
| Ficha de mazo | 116px de ancho, carta principal, nombre y total. Elegida: borde azul de 3px y marca «✓». |
| Pantalla Desafío | Saldo, carrusel de rivales, carrusel de mazos y botón Jugar a todo el ancho. |

### Iconos

Trazo de 2px en caja de 24px, extremos y uniones redondos, `currentColor`. Conjunto: inicio, jugar, coleccion, sobres, mazos, crear, monedas, premio, buscar, filtro, sonido, menu, cerrar, canje, deshacer, ayuda. Siempre con texto visible o `aria-label`. No sustituyen a los símbolos de tipo.

## 8. Pantallas

| Pantalla | Orden de lectura | Acción principal |
|---|---|---|
| Inicio | Portada, juegos, progreso | Jugar ahora |
| Elegir mazo | Edición, mazo propio, mazo rival | Jugar |
| Preparar partida | Modo, mazos, quién empieza | Empezar partida |
| Combate | Carta activa, banca, mano | Terminar turno o atacar |
| Tu colección | Saldo, mazos propios, tienda, sobres, cartas | Jugar o comprar |
| Sobres | Saldo, edición, sobre | Abrir sobre |
| Abrir un sobre | Rasgar, descubrir, resumen | Abrir otro |
| Editor de mazos | Contador, filtros, lista | Guardar mazo |
| Crear | Pestañas, vista previa, formulario | Según la pestaña |

En combate, la mesa ocupa toda la pantalla y solo flotan el mensaje, el menú y las acciones disponibles.

## 9. Movimiento

| Momento | Duración |
|---|---|
| Respuesta de botón | 0,15s, solo cambio de tono |
| Llega una carta | 0,32s |
| Voltear carta | 0,55s, `cubic-bezier(.2,.8,.3,1)` |
| Rasgar sobre | 0,75s |
| Banda de turno | 1,25s |

Los menús no se animan. Con `prefers-reduced-motion`, sin partículas, balanceo ni giros.

## 10. Textos de interfaz

Se conserva el lenguaje de la app. Para textos nuevos:

- Español neutro, de tú, frases cortas.
- El botón nombra el resultado: «Abrir sobre», «Guardar mazo».
- El precio va dentro del botón: «Comprar (50.000)».
- Los errores dicen qué falta: «Al mazo le faltan 4 cartas».
- Miles con punto.

## 11. Accesibilidad

- Texto con contraste de 4,5 o más; bordes de control y gráficos, 3 o más.
- Foco: contorno de 3px `--foco`, separado 2px. En el botón principal, blanco e interior, porque el recorte ocultaría el exterior.
- Todo gesto tiene un botón equivalente.
- Los cambios de turno, resultados y avisos se anuncian con `role="status"`.

## 12. Reglas para crear pantallas nuevas

1. Usa solo tokens. Si falta un valor, agrega primero el token.
2. Reutiliza un componente de la sección 7 antes de crear otro.
3. Una sola acción verde por grupo.
4. Deja cartas, sobres, símbolos y logos como contenedores de la sección 6. No los dibujes, no los generes y no cambies los de la app.
5. Prueba en 390px y 320px, en claro y oscuro, y con una mesa oscura y otra de color.
6. Revisa el contraste antes de entregar.

## 13. Estado

- La app no se modificó. El estilo se probó sobre una copia temporal, solo para las capturas del HTML.
- La prueba se hizo únicamente con CSS sobre las clases actuales, sin cambiar la estructura. Los componentes opcionales sí requieren código nuevo.
- Versiones anteriores: carpeta `anteriores/`.
