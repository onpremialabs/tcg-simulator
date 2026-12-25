# Plan 009

Scripts clásicos sin compilación en `web/creador/` (abren también con `file://`):

| Archivo | Papel |
|---|---|
| `catalogo.js` | Vocabulario (efectos, objetivos, disparadores, reglas de palabra clave), normalización y validación |
| `motor.js` | Reglas puras sobre un estado serializable, con azar sembrado |
| `leyendas.js` | Reglas de Mitos y Leyendas que usa el motor: respuestas, vedas, elecciones, bloqueo múltiple, Oros con habilidad |
| `ia.js` | Elección de jugada por evaluación a un paso |
| `plantillas.js` | Juegos de partida: Mitos del Sur, Duelo Rápido, en blanco |
| `arte.js` | Pintado de la carta en canvas 2D (textura para WebGL) |
| `escena.js` | Render WebGL2: mesa, cartas, sombras, halos, partículas |
| `partida.js` | Interacción de la partida |
| `app.js` | Editor, mazos, laboratorio, guardado |

## Verificación de constitución

- 0, I, II, III: se cumplen.
- **V, desviación justificada**: el núcleo del proyecto es Python; este creador usa un segundo
  motor en JavaScript porque el requisito es correr 100 % en el navegador. Sin dependencias.
- IV: pruebas en `web/creador/tests/` con `node --test`, añadidas al CI.

## Añadidos posteriores

- `importar.js`, `enlace.js`, `coleccion.js`: subir reglas y cartas, juego en línea, sobres y guía.
- `primera_era.js` y `galeria/*.js`: datos generados por `herramientas/primera_era/`. El motor no los
  conoce: las cartas usan el mismo vocabulario de `catalogo.js` y las reglas propias del manual son
  opciones (`guerra`, `mulligan`, `recursoDelMazo`, `recursoPrimero`, `fuerzaCero`, `activarAgota`).
- La galería se pide por archivo al necesitarse; `carta.imagen` es `archivo/id`.
- `pasos.js`: efectos como lista de pasos (datos), con decisiones a mitad de camino guardadas en el
  estado; `motor.js` lo engancha solo si el juego los usa. `pokemon.js` y `galeria/pk_*.js` los
  genera `herramientas/pokemon/`.
