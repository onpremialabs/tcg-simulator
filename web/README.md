# Duelo Crónicas — VK (cliente web para móvil)

`duelo_vk.html` es un juego **autocontenido** (un solo archivo HTML con CSS y
JS embebidos, sin dependencias ni red) para jugar una partida por turnos
contra la IA desde el **móvil o el navegador**, con las cartas **VK** del
proyecto y el flujo del **formato Crónicas**.

## Cómo abrirlo

- **Local**: abre `web/duelo_vk.html` en cualquier navegador (doble clic o
  arrástralo a una pestaña). Funciona sin servidor.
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
