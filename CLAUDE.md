# Taller TCG — guía para agentes

Juego de cartas por turnos (Mitos y Leyendas y Pokémon) en JavaScript sin dependencias, en
`web/creador/`, más la app de Android de `herramientas/android/`. Todo el código, los mensajes y
la documentación van en **español**.

## Reglas del proyecto

- El motor (`motor.js`, `leyendas.js`, `catalogo.js`) es independiente de la interfaz.
- Las habilidades son datos; las de Mitos y Leyendas viven en
  `web/creador/cartas/mitos_y_leyendas/<edición>/habilidades.js`.
- Manda el texto impreso en la carta. No se inventan reglas para textos incompletos.
- Todo cambio de reglas lleva su prueba.
- En `web/creador/cartas/`, los `cartas.js`, `imagenes_*.js`, `todas.js` y `mazos.js` se generan; no se editan
  a mano.
- Las cartas añadidas por CSV van en `web/creador/propias/`; tras cambiarlas, `node herramientas/propias.js`.
- Flujo git: rama de trabajo → **PR hacia `development`** (nunca directo a `main`; `main` se
  promueve desde `development` por PR del dueño).

## Comandos

```bash
node --test web/creador/tests/*.test.js            # suite completa
herramientas/android/construir.sh salida.apk       # app de Android
```
