# Implementation Plan: Motor de ejecución de habilidades MyL

**Branch**: `feature/motor-habilidades-myl` | **Date**: 2026-07-16 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/004-motor-habilidades-myl/spec.md`

## Summary

Extender el núcleo (`criatures_tcg/`) para representar y **ejecutar** las
habilidades oficiales de MyL como datos, tomando las 223 cartas de la edición
Vikingos (VK) como corpus. El trabajo se apoya en un motor ya sólido (zonas por
jugador, disparadores `al_entrar/al_atacar/al_morir/al_jugar`, y palabras clave
`barrera/absorcion/inmunidad/furia/exhumar/retorno/relampago/mercenario/unica`
ya funcionando). Los faltantes son: (1) el **modelo/importador** rechaza Armas
sin fuerza y Aliados de fuerza 0; (2) el **vocabulario** no cubre las nuevas
palabras clave ni las familias de efecto y costes de VK; (3) no hay **reporte de
cobertura** ni marca de jugabilidad. El enfoque es incremental por fases
(P1 modelo → P2 palabras clave → P3/P4 habilidades/efectos + importación con
degradación explícita), ampliando `habilidades.py`/`vocabulario.py` con efectos
genéricos parametrizables (sin `if nombre_carta ==`) y colgándolos de los eventos
del turno que ya existen en `motor.py`.

## Technical Context

**Language/Version**: Python 3.10+ (biblioteca estándar).

**Primary Dependencies**: Núcleo sin dependencias externas. `openpyxl` solo en el
importador (herramienta de carga, ya presente); `pygame` solo en la GUI. No se
agregan dependencias nuevas.

**Storage**: La plantilla `cartas/plantilla_cartas.xlsx` (y CSV) como fuente de
importación; colección persistida en JSON legible (`coleccion.py`). El núcleo no
introduce persistencia nueva.

**Testing**: `unittest` en `tests/` sin dependencias externas; suite completa con
`SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy python -m unittest discover -s tests`,
incluida la prueba de humo de la GUI headless. Verificación adicional con
partidas IA vs IA.

**Target Platform**: Escritorio (Windows/Linux); interfaces consola y pygame.

**Project Type**: Proyecto único (motor + interfaces + herramientas) en un solo
paquete `criatures_tcg/`.

**Performance Goals**: Una partida IA vs IA debe resolverse en pocos segundos; la
importación de las 223 cartas VK, en menos de 5 s. No hay metas de latencia
estrictas.

**Constraints**: Núcleo independiente de la interfaz (ninguna regla en escenas o
widgets); habilidades como datos sin ramas por nombre de carta; textos visibles
de la GUI limitados a latin-1; información oculta del Castillo respetada.

**Scale/Scope**: 223 cartas VK; ~18 palabras clave de estado (9 existentes + 9
nuevas); ~11 familias de efecto; 5 tipos de carta; 6 razas; 9 zonas.

## Constitution Check

*GATE: Debe pasar antes de la investigación (Phase 0) y re-evaluarse tras el
diseño (Phase 1).*

| Principio | Estado | Nota |
|-----------|--------|------|
| I. El motor manda (núcleo independiente de la interfaz) | ✅ | Todo el nuevo comportamiento vive en `cartas.py`, `habilidades.py`, `vocabulario.py`, `motor.py`. Ninguna regla en consola/GUI. El importador es herramienta, no interfaz de juego. |
| II. Español consistente | ✅ | Código, identificadores, mensajes y docs en español, como el código actual. |
| III. Habilidades como datos, no casos especiales | ✅ | Se amplían fábricas de efecto genéricas y parametrizables en `habilidades.py`; el motor NO tendrá `if nombre_carta ==`. Prueba de cobertura verifica esto (SC-006). |
| IV. Probado y verificable (NO NEGOCIABLE) | ✅ | Cada palabra clave/efecto lleva prueba en `tests/`; la suite completa (incl. humo GUI headless) debe pasar. |
| V. Núcleo liviano, dependencias justificadas | ✅ | Solo biblioteca estándar en el núcleo; sin dependencias nuevas. |

**Restricciones adicionales**: se respetan las fases del turno oficiales
(agrupación, vigilia, oro, principal, ataque, final) — este trabajo cuelga
habilidades de esos eventos sin redefinir el flujo. La información oculta del
Castillo se mantiene (los efectos "buscar en Castillo" no revelan orden al rival).

**Resultado del gate**: PASA. Sin violaciones que justificar; `Complexity
Tracking` queda vacío.

## Project Structure

### Documentation (this feature)

```text
specs/004-motor-habilidades-myl/
├── plan.md              # Este archivo
├── research.md          # Phase 0 — decisiones de diseño
├── data-model.md        # Phase 1 — entidades y esquema de habilidad-dato
├── quickstart.md        # Phase 1 — cómo validar la funcionalidad
├── contracts/
│   ├── vocabulario-habilidades.md   # Gramática/catálogo de habilidades como datos
│   └── reporte-cobertura.md         # Formato del reporte de importación
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 (lo genera /speckit-tasks)
```

### Source Code (repository root)

```text
criatures_tcg/
├── cartas.py          # [M] Aliado.fuerza permite 0; Arma sin fuerza; razas; estado_jugabilidad
├── habilidades.py     # [M] nuevos disparadores, costes y fábricas de efecto genéricas
├── vocabulario.py     # [M] amplía palabras clave y gramática de habilidad como datos
├── motor.py           # [M] nuevos puntos de disparo (al_bloquear, inicio_fase, al_salir) y resolución de costes/palabras clave
├── importador.py      # [M] acepta forma real (Arma sin fuerza, fuerza 0) + reporte de cobertura + marca de jugabilidad
├── coleccion.py       # [M?] persistir estado de jugabilidad si aplica
└── (posible) zonas.py # [N?] helpers de movimiento entre zonas si conviene extraer

tests/
├── test_modelo_carta_myl.py        # [N] P1: forma del modelo e importación sin rechazos
├── test_palabras_clave_estado.py   # [N] P2: cada palabra clave altera el juego
├── test_habilidades_disparadas.py  # [N] P3: disparadores y costes
├── test_efectos_familias.py        # [N] P3: cada familia de efecto
└── test_importacion_vk.py          # [N] P4: cobertura del set VK, sin datos fabricados

cartas/plantilla_cartas.xlsx        # Corpus VK (ya generado por /parsear-cartas)
```

`[M]` modificar · `[N]` nuevo · `[?]` según diseño de Phase 1.

**Structure Decision**: Proyecto único. Se extiende el paquete `criatures_tcg/`
in situ, manteniendo la separación núcleo/interfaz existente. No se crean nuevos
subproyectos ni capas; las habilidades siguen siendo datos colgados de eventos
del motor, coherente con la arquitectura actual.

## Complexity Tracking

> Sin violaciones de la constitución. Sección vacía intencionalmente.
