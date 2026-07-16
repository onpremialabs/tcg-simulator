# Contrato — Reporte de cobertura del importador

Salida de `python -m criatures_tcg.importador` (y de `importar()`), en español y
apta para consola (sin caracteres que rompan la codificación por defecto de
Windows; usar marcadores ASCII como `-`/`*` en vez de `✗`).

## Estructura de `Reporte`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `creadas` | lista[nombre] | Cartas nuevas registradas. |
| `actualizadas` | lista[nombre] | Cartas existentes actualizadas por nombre. |
| `rechazadas` | lista[(fila, nombre, motivo)] | Filas inválidas. **Objetivo: 0 por forma** tras P1. |
| `jugables` | lista[nombre] | Habilidad representada por completo. |
| `parciales` | lista[nombre] | Habilidad representada en parte. |
| `pendientes` | lista[nombre] | Efecto aún no soportado; conserva `texto_reglas`. |
| `sin_imagen` | lista[nombre] | Sin arte asociado. |

`exito` = `not rechazadas`.

## Formato de `resumen()`

```text
Cartas creadas: <c> | actualizadas: <a> | rechazadas: <r>
Cobertura de habilidades: jugables <j> | parciales <p> | pendientes <q>  (total <n>)
  - pendiente: <nombre> — <primer motivo/efecto no soportado>
  ...
Sin imagen (usarán el arte por defecto): <lista>
```

## Criterios de aceptación del contrato

- **CA-1**: Importar el set VK reporta `rechazadas` = 0 por forma del modelo
  (SC-001).
- **CA-2**: `jugables + parciales + pendientes = 223` (toda carta clasificada).
- **CA-3**: Ninguna carta `pendiente` tiene comportamiento fabricado; su
  `habilidades` está vacía y su `texto_reglas` conserva el texto original
  (FR-010, SC-004).
- **CA-4**: El resumen se imprime sin error de codificación en la consola por
  defecto (regresión del `UnicodeEncodeError` observado con `✗`).
- **CA-5**: Reimportar el mismo set no duplica cartas y mantiene la clasificación
  salvo que cambien los datos.
- **CA-6**: Fuente de datos = `cartas/plantilla_cartas.xlsx`; cada carta VK
  asocia su `.jpg` de `cartas/` como miniatura vía la columna "Nombre de Archivo
  (Índice)". `sin_imagen` queda vacía para el set VK (SC-007).
