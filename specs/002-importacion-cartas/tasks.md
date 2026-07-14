# Tasks: Importación de cartas desde Excel con imágenes

- [x] T01 Vocabulario controlado de habilidades (vocabulario.py):
      disparador:efecto(n), continua:fuerza_aliados(n[, raza]), palabras
      clave imbloqueable/anulacion, errores con mensaje claro
- [x] T02 Colección extendida: cartas importadas de cualquier tipo
      persistidas en cartas/coleccion_importada.json (coleccion.py)
- [x] T03 Importador (importador.py): lee .xlsx y .csv por nombre de
      encabezado, valida fila a fila, idempotente por nombre
- [x] T04 Mapeo de imágenes: columna `imagen` o coincidencia por nombre
      de archivo normalizado (PNG/JPG) en la carpeta cartas/
- [x] T05 Reporte: creadas/actualizadas/rechazadas con fila y motivo,
      cartas sin imagen e imágenes huérfanas; CLI con código de salida
- [x] T06 Plantilla de ejemplo en cartas/plantilla_cartas.csv con
      imágenes de muestra
- [x] T07 Tests: mapeo por nombre, todos los tipos, reporte, idempotencia,
      xlsx, colisiones con cartas base, carta importada en un mazo
