# Implementation Plan: Motor de creación de juegos TCG

**Branch**: `005-motor-juegos-tcg` | **Date**: 2026-07-19 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/005-motor-juegos-tcg/spec.md`

## Summary

Parametrizar el núcleo para que toda regla propia de un juego (límites,
recurso, palabras clave, árbol, cartas) provenga de una **definición de
juego** declarada como datos en `juegos/<id>/juego.json`. Mitos del Sur se
convierte en la primera definición (paridad total con la suite actual) y un
segundo juego de demostración ("Duelo Rápido") prueba que se puede crear un
juego sin tocar el núcleo. Gobernanza: validación de manifiestos con errores
accionables, guía `docs/crear_un_juego.md` y constitución enmendada (v2).

## Technical Context

**Language/Version**: Python 3.10+ (núcleo solo stdlib — constitución V)

**Primary Dependencies**: pygame (solo GUI), openpyxl (solo importador)

**Storage**: JSON legible por juego: `juegos/<id>/juego.json` (manifiesto),
`datos_juego/<id>/mazos.json`, `datos_juego/<id>/perfil.json`, colección
importada junto a la planilla del juego. Migración de `mazos.json` /
`perfil.json` raíz al juego por defecto en la primera carga.

**Testing**: unittest headless (SDL dummy), definiciones sintéticas en tests
+ validación de cada juego registrado (manifiesto + partida IA vs IA)

**Target Platform**: escritorio Linux/Windows/macOS (local)

**Project Type**: aplicación de escritorio + núcleo de biblioteca

**Constraints**: sin dependencias nuevas; textos latin-1 en GUI; español

**Scale/Scope**: 2 juegos incluidos; manifiestos de ~10 campos; el núcleo no
crece en dependencias

## Constitution Check

- **I (motor manda)**: PASA — la definición de juego se inyecta al núcleo;
  las interfaces solo eligen el juego y consumen el registro.
- **II (español)**: PASA — identificadores y manifiestos en español.
- **III (habilidades como datos)**: PASA y se refuerza — ahora también los
  juegos son datos; el manifiesto habilita palabras clave/efectos existentes.
- **IV (probado)**: PASA — paridad de la suite + tests nuevos de registro,
  validación y partidas por juego.
- **V (núcleo liviano)**: PASA — JSON con stdlib, cero dependencias nuevas.
- **Enmienda requerida**: la constitución nombra reglas concretas de MyL
  ("50 cartas", "castillo", fases) en Restricciones adicionales; se enmienda
  a v2.0.0 para consagrar "el núcleo no conoce ningún juego concreto; los
  juegos son datos" (FR-009). La enmienda es parte de esta feature.

## Project Structure

### Documentation (this feature)

```text
specs/005-motor-juegos-tcg/
├── spec.md
├── plan.md              # este archivo
├── tasks.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
juegos/                          # NUEVO: definiciones de juego (datos)
├── mitos_del_sur/
│   ├── juego.json               # manifiesto (límites MyL actuales)
│   └── cartas -> ../../cartas   # la planilla/imágenes actuales (ruta en el manifiesto)
└── duelo_rapido/
    ├── juego.json               # mazo 30, mano 5, sin mulligan, árbol propio
    └── cartas/                  # planilla propia (reutiliza mecánicas existentes)

criatures_tcg/
├── definicion_juego.py          # NUEVO: DefinicionJuego + validación + registro
├── motor.py                     # lee límites de la definición (mulligans, turnos)
├── jugador.py                   # mano inicial / límite de mano desde la definición
├── mazos.py                     # tamaño/copias desde la definición; ruta por juego
├── coleccion.py                 # carpeta de cartas según la definición
├── arbol_habilidades.py         # ramas/nodos desde la definición; perfil por juego
├── main.py                      # selector de juego en consola
└── interfaz_grafica/
    ├── app.py                   # selector de juego al iniciar; título por juego
    └── escenas.py               # menú refleja el juego activo

docs/crear_un_juego.md           # NUEVO: guía de gobernanza
.specify/memory/constitution.md  # enmienda v2.0.0
tests/test_definicion_juego.py   # NUEVO: registro, validación, partidas por juego
```

**Structure Decision**: un módulo nuevo (`definicion_juego.py`) concentra el
contrato; el resto del núcleo recibe la definición por parámetro (con la de
Mitos del Sur como valor por defecto para compatibilidad). Los juegos viven
en `juegos/` (datos puros) y los datos del jugador en `datos_juego/<id>/`.

## Fases del plan

1. **Fase 0 — Contrato**: `DefinicionJuego` (dataclass) + `validar_manifiesto`
   (errores: juego, campo, motivo, opciones) + `RegistroJuegos` (descubre
   `juegos/`, tolera inválidos) + manifiesto de Mitos del Sur con los valores
   actuales. El núcleo aún no cambia. Tests de contrato con manifiestos rotos.
2. **Fase 1 — Núcleo parametrizado (US1)**: `motor/jugador/mazos/coleccion/
   arbol_habilidades` leen sus constantes de la definición inyectada; las
   constantes actuales pasan a ser los valores del manifiesto de Mitos del
   Sur. Paridad: suite completa en verde sin cambiar expectativas.
3. **Fase 2 — Segundo juego (US2)**: `juegos/duelo_rapido/` solo con datos;
   tests de partida IA vs IA y de límites propios.
4. **Fase 3 — Selección y persistencia (US3)**: selector en consola y GUI,
   datos por juego con migración automática del legado.
5. **Fase 4 — Gobernanza (US4)**: `docs/crear_un_juego.md`, enmienda de la
   constitución a v2.0.0, README actualizado.

## Complexity Tracking

Sin violaciones: la feature elimina complejidad implícita (constantes
dispersas) a cambio de un contrato explícito de datos.
