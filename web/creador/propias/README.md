# Cartas propias

Lo que pongas aquí aparece para todos al abrir el juego, sin importar nada a mano.

1. Edita el CSV:
   - `mitos_y_leyendas/cartas.csv` o `pokemon/cartas.csv` para **sumar cartas** a esos juegos.
   - Para un **juego nuevo**, crea una carpeta (`mi_juego/`) con `juego.txt` y `cartas.csv`; hay un ejemplo en
     [`ejemplos/mi_juego/`](../../../ejemplos/mi_juego/).
2. Las imágenes van en `<carpeta>/imagenes/` (PNG, JPG o WebP), con el nombre de la carta o el de la columna `archivo`.
3. Ejecuta `node herramientas/propias.js` y sube los cambios, incluido `datos.js`.

Cada carta necesita un nombre que no exista ya en el juego. Si la borras del CSV, desaparece también de los mazos
guardados. Los cambios hechos a una de estas cartas dentro de la aplicación se pierden al volver a abrirla: manda el CSV.

Las imágenes no se reducen solas y se descargan al abrir: conviene que pesen menos de 200 KB cada una.
