---
name: parsear-cartas
description: "Lee las imágenes de cartas (Mitos y Leyendas) en cartas/ con visión y regenera cartas/plantilla_cartas.xlsx. Úsalo cuando el usuario pida parsear, importar o transcribir cartas desde imágenes, o generar/actualizar la plantilla. Reemplaza al OCR: la visión del agente lee el texto estilizado que Tesseract no puede."
---

# /parsear-cartas

Convierte las imágenes de cartas de `cartas/*.jpg` en la planilla
`cartas/plantilla_cartas.xlsx`, leyéndolas **con visión** (no con OCR).

Estas cartas siguen el diseño oficial de Mitos y Leyendas: texto sobre
ilustraciones, nombre en vertical y tipografías decorativas. Tesseract falla con
eso; por eso el trabajo de lectura lo hace el agente y la escritura del `.xlsx`
la hace un script determinista.

## Flujo

1. **Lista las imágenes.** Busca en `cartas/` los archivos `.jpg`/`.jpeg`
   (ignora `plantilla_cartas.xlsx` y cualquier `.csv`).

2. **Lee cada imagen** con la herramienta Read (visión) y extrae los campos.
   Procesa las imágenes en lotes pequeños para no perder detalle. Transcribe el
   texto **exactamente** como aparece en la carta, en español, respetando
   tildes y mayúsculas.

3. **Escribe un JSON** en el scratchpad con una lista de objetos, un objeto por
   carta (ver esquema abajo).

4. **Regenera la planilla** ejecutando el escritor determinista:

   ```bash
   python herramientas/escribir_plantilla.py <ruta-al-json>
   ```

   Regenera el `.xlsx` completo desde el JSON (la lista es la fuente de verdad).

5. **Reporta** al usuario una tabla resumen (nombre, tipo, coste, fuerza, nº) y
   señala cualquier campo que no hayas podido leer con seguridad para revisión
   manual.

## Mapa del diseño de la carta → campos del JSON

| Campo JSON    | Dónde mirar en la carta                                                                 |
|---------------|------------------------------------------------------------------------------------------|
| `archivo`     | Nombre exacto del archivo de imagen (p. ej. `VK 001 - 220.jpg`).                          |
| `nombre`      | Texto en **vertical** en el lateral izquierdo.                                            |
| `tipo`        | Ícono + rótulo arriba a la izquierda: `Talismán`, `Tótem`, `Arma`, `Oro` o `Aliado`.     |
| `coste`       | Número dentro de la **moneda de oro** (arriba a la derecha).                              |
| `fuerza`      | Número en el **escudo rojo** (arriba a la izquierda). Solo Aliados/Armas; si no hay, "". |
| `raza`        | Rótulo pequeño bajo el escudo (p. ej. `Eterno`, `Tenebris`). Si no hay, "".              |
| `habilidad`   | Texto del **recuadro inferior** (reglas). Transcríbelo completo.                          |
| `descripcion` | Flavor text en *cursiva* (a veces arriba, a veces sobre la ilustración). Ambientación.   |
| `ilustrador`  | Pie de carta: tras `ILUSTRADOR:`.                                                         |
| `edicion`     | Prefijo del código inferior derecho (p. ej. `VK`).                                        |
| `numero`      | Número de carta del código inferior derecho (p. ej. `1/220`).                             |
| `rareza`      | Sufijo del código inferior derecho (p. ej. `UR`, `SP`, `C`, `PR`).                        |

Notas:

- **Coste vs. Fuerza**: la moneda de oro (arriba derecha) es el **coste**; el
  escudo rojo (arriba izquierda) es la **fuerza**. Talismán/Tótem/Oro no tienen
  escudo → `fuerza` y `raza` quedan en `""`.
- Si un campo es ilegible, déjalo en `""` y avísalo; nunca inventes valores.

## Esquema del JSON

```json
[
  {
    "archivo": "VK 001 - 220.jpg",
    "nombre": "Demonios del Norte",
    "tipo": "Talismán",
    "coste": "2",
    "fuerza": "",
    "raza": "",
    "habilidad": "Única, exhumar. Demonios del Norte no puede ser anulado...",
    "descripcion": "Temerarios azotan los gélidos parajes del ártico... ¡Libéranos de su furia!",
    "ilustrador": "Trejoe",
    "edicion": "VK",
    "numero": "1/220",
    "rareza": "UR"
  }
]
```

Todas las claves salvo `archivo` son opcionales; las que falten quedan en blanco
en la planilla.
