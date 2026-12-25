# Taller TCG — creador de juegos de cartas en la web

Diseña un juego de cartas y pruébalo sin salir del navegador. Sin servidor, sin
compilación y sin dependencias: el tablero es WebGL2 propio.

## Abrirlo

Abre `index.html` con doble clic, o sirve la carpeta (por ejemplo con GitHub Pages).
En un teléfono hace falta servirla: el archivo suelto no encuentra los demás.

## Qué se puede cambiar

- **Cartas**: tipo, coste, fuerza, vida, facción, rareza, palabras clave, hasta cuatro
  habilidades (cuándo, efecto, objetivo, condición) e imagen propia.
- **Reglas**: puntos de vida o mazo como vida, recurso automático o por cartas, ataque
  directo, con bloqueo o activa y banca, premios, tributos, trampas, daño o comparación de fuerzas, y fases del turno reordenables.
- **Mazos**: a mano o completados automáticamente, con curva de coste.

## Jugar

- **Mitos y Leyendas** (juego inicial): 1005 cartas en ocho ediciones: El Reto, Mundo Gótico (cada una
  con su Extensión), La Ira del Nahual, Ragnarok, La Cofradía y Espíritu de Dragón. Las 1005 tienen su imagen; «Subir imágenes» permite cambiarlas por nombre o número. Con las reglas del manual de Primera Era (oro inicial, cambio de
  mano, Guerra de Talismanes, robo al final). Antes de empezar se sortea quién parte (dados, moneda o piedra, papel o tijeras), cada
  jugador busca su Oro Inicial o sin habilidad, baraja y el rival corta, y luego roba 8 con
  cambio de mano. Las 821 cartas con texto ejecutan su habilidad
  completa; las reglas de mesa e interpretaciones están en `herramientas/primera_era/habilidades.js`.
- **Pokémon**: las 1070 cartas de Base Set a Neo Destiny (once expansiones) con sus imágenes, las 53 promos, 29 mazos
  temáticos oficiales y las reglas de la época: Energías por tipo, estados, monedas, debilidad,
  resistencia, retirada, evolución por nombre y seis premios. Se ejecutan todos: 1405
  ataques, 176 entrenadores y 157 poderes. Lo que el motor no entendiera mostraría su texto con «aún no se ejecuta».
- **Sobres**: se rasgan y se ven carta a carta, sin límite, por edición. Los de Pokémon traen 11: 7 comunes (2 Energías básicas si la expansión las tiene), 3 infrecuentes y 1 rara, holográfica en uno de cada tres; los de Mitos y Leyendas, 6 Vasallas, 1 Oro, 3 Cortesanas y 1 Real. `efectos.js` pone partículas, destello y sonido. El envoltorio es original y admite imagen propia. Con lo que sale se arma un mazo.
- **Reverso**: en «Jugar» o en «Juego» se puede subir una imagen propia para el dorso de las cartas.
- **Zonas**: los juegos de líneas muestran ataque, defensa, apoyo, Cementerio, Castillo, oro en reserva (bajo el
  Castillo) y oro pagado (encima). Toda carta boca arriba se abre en grande con su habilidad.
- **Mazos**: «Crear mazo» lee una lista en texto (`4 Nombre`, con edición y número opcionales), arma uno
  por raza y edición, copia otro o parte vacío. Quedan guardados en el navegador; «Copiar lista» los saca en texto. «Probar mazo» lo
  juega contra la máquina sin salir del editor.
- **Inicio**: elige Mitos y Leyendas o Pokémon, o crea otro juego subiendo sus reglas y su listado
  de cartas. Los que creas aparecen ahí mismo. La guía «Cómo se juega» se redacta sola desde las reglas.
- **Jugar**: contra la IA, dos personas en un dispositivo, otra persona en línea o IA contra IA.
  El laboratorio simula 200 partidas y muestra qué mazo o carta pesa demasiado.
- **Sobres**: se rasgan y se ven carta a carta, sin límite, por edición. Los de Pokémon traen 11: 7 comunes (2 Energías básicas si la expansión las tiene), 3 infrecuentes y 1 rara, holográfica en uno de cada tres; los de Mitos y Leyendas, 6 Vasallas, 1 Oro, 3 Cortesanas y 1 Real. `efectos.js` pone partículas, destello y sonido. El envoltorio es original y admite imagen propia. Con lo que sale se arma un mazo.
  y uno por día. La colección es de este navegador y no limita los mazos.

## Subir reglas y cartas

«Subir reglas y cartas» admite reglas en texto (`clave: valor`), PDF con texto o JSON, y cartas en
`.xlsx`, CSV o texto, con sus imágenes emparejadas por nombre de archivo. Lo que el motor no sabe
ejecutar queda en la carta como «Texto pendiente» y no tiene efecto. En claude.ai, «Convertir con
Claude» pasa un manual libre a ese formato para que lo revises.

## Jugar en línea

El navegador de quien crea la sala manda: valida cada jugada y envía al otro solo lo que puede ver.

- En claude.ai: un código de cinco letras. Ambos necesitan cuenta y acceso de colaborador a la página.
- En cualquier otro sitio: conexión directa (WebRTC) copiando un código de ida y otro de vuelta.
  No hay servidor de retransmisión, así que algunas redes móviles pueden impedirla.

Los proyectos se guardan en el navegador (IndexedDB). Exporta el JSON para respaldarlos.
El formato es propio (`taller-tcg/1`) y todavía no es intercambiable con `juegos/<id>/juego.json`.

## Añadir un efecto

1. En `catalogo.js`, una entrada en `EFECTOS` (nombre, objetivos admitidos y texto).
2. En `motor.js`, su `case` en `resolver` (o en `leyendas.js` si es una regla de Mitos y Leyendas).
3. Una prueba en `tests/motor.test.js`.

El editor, el texto de la carta y la IA lo recogen solos.

## Pruebas

    node --test web/creador/tests/*.test.js

## Cartas de Pokémon

`pokemon.js` y `galeria/pk_*.js` se generan; no se editan a mano:

```bash
python herramientas/pokemon/descargar.py cartas_pokemon   # listado, imágenes y mazos (pokemon-tcg-data)
node herramientas/pokemon/generar.js cartas_pokemon        # escribe la web
```

`traducir.js` convierte el texto inglés de los ataques en pasos y devuelve `null` si queda algo sin
entender. Entrenadores, Energías especiales y poderes están a mano en `cartas.js`. Los ejecuta `pasos.js`, y lo propio de Gym
(acertijos, cartas boca abajo, estadios con moneda), `gimnasio.js`; lo de Neo y las cartas más raras de Base
(Ditto, Buzzap, premios a la vista, decisiones de los dos jugadores), `neo.js`.

Las reglas siguen la época de Wizards (1999-2002), contrastadas con una guía de aficionados
(jklaczpokemon.com/pokemon-wotc-rules) y las respuestas a jueces (compendium.pokegym.net): preparación como en la guía oficial de Nintendo de 1999 (págs. 6-18), banca inicial boca abajo, hasta dos cartas por mano repetida del rival, retiradas sin límite,
confusión con debilidad propia y muerte súbita. La guía de Nintendo cubre el juego básico, no Neo: las
cartas extra por mano repetida y la muerte súbita salen de las otras dos fuentes.

Se roban 8 cartas (la guía dice 7), se apartan 6 premios y se ponen activo y banca boca abajo; luego se lanza la moneda
y quien gana elige si va primero. Las dos cosas se cambian en Reglas: cartas iniciales y «Moneda al principio».

Diferencias con la mesa: el premio se toma solo (están boca abajo); si el atacante puede elegir estado, se aplica el más fuerte; los bebés no evolucionan a su básico; las
promocionales no están. Nombres e ilustraciones son de Nintendo, Creatures, GAME FREAK y The Pokémon
Company: solo para uso privado.

## Cartas de Primera Era

`primera_era.js` y `galeria/` se generan; no se editan a mano:

```bash
python herramientas/primera_era/descargar.py descarga   # listado e imágenes (API oficial)
node herramientas/primera_era/generar.js descarga       # escribe la web
```

Las habilidades se traducen a datos en `herramientas/primera_era/habilidades.js`. Solo entra ahí una
carta si se ejecuta entera. Textos e ilustraciones son de Fénix Entertainment: están para uso
privado y hace falta su permiso para publicarlos.
