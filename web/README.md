# Duelo Crónicas — VK (cliente web para móvil)

`duelo_vk.html` es un juego **autocontenido** (un solo archivo HTML con CSS y
JS embebidos, sin dependencias ni red) para jugar una partida por turnos
contra la IA desde el **móvil o el navegador**, con las cartas **VK** del
proyecto y el flujo del **formato Crónicas**.

La interfaz está hecha con **React 18** (+ `htm` para JSX sin paso de build);
React, ReactDOM y htm van **embebidos** en el propio archivo, así que no hay
descargas en tiempo de ejecución. El motor de reglas es JavaScript puro,
separado de la vista (React solo renderiza y despacha las acciones), igual que
el motor Python es independiente de su interfaz.

## Cómo abrirlo

- **Local**: abre `web/duelo_vk.html` en cualquier navegador (doble clic o
  arrástralo a una pestaña). Funciona sin servidor. **Importante:** ábrelo con
  un navegador real (Safari, Chrome…), no con un visor de archivos que no
  ejecute JavaScript.
- **Móvil**: sírvelo por HTTP y ábrelo desde el teléfono, por ejemplo:

  ```bash
  python -m http.server -d web 8000
  # luego, en el móvil (misma red): http://IP-DE-TU-PC:8000/duelo_vk.html
  ```

## Cómo se juega (todo por toque)

- **Vigilia**: toca un Oro para bajarlo a tu Reserva; toca los Aliados que
  puedas pagar (marcados en verde) para invocarlos. Mantén pulsada una carta
  para ver su ficha.
- **Batalla**: toca tus Aliados listos (los mareados salen atenuados) y pulsa
  **Atacar**. La IA bloquea sola.
- **Defensa**: cuando la IA ataca, toca un atacante y luego tu Aliado para
  bloquear; pulsa **Confirmar defensa**.

## Qué implementa

Reimplementación en JavaScript del **núcleo** de Crónicas (el motor real es
Python y no corre en el navegador):

- Castillo = mazo (pierdes al vaciarlo), daño por **diferencia de fuerzas**,
  robo en Agrupación, quien parte no ataca en su primer turno, límite de mano 8.
- Palabras clave: **furia**, **imbloqueable**, **barrera**, **inmunidad**.
- Efectos al entrar de las specs 006–008: robar, botar / remover del Castillo
  rival, destruir objetivo, hacer descartar, agrupar recurso.

## Alcance

Es un cliente de **demostración/playtest**, no el motor completo: las cartas
llevan sus stats y palabras clave reales, pero los efectos avanzados de
exhumar/relámpago/reducción de coste no se disparan aquí (sí en el motor
Python). El arte es estilizado (runa + color de raza) para carga instantánea.
La fuente de verdad de las reglas sigue siendo el paquete `criatures_tcg`.

Para regenerar el archivo, React/ReactDOM/htm se embeben desde sus builds UMD
(`react@18`, `react-dom@18`, `htm@3`); no se sirven desde una CDN en runtime.
