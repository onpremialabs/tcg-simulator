# Criatures TCG — guía para agentes

Videojuego de cartas por turnos (reglas oficiales de Mitos y Leyendas) en
Python puro + pygame. Todo el código, los mensajes y la documentación van en
**español**.

## Ahorra tokens: consulta el grafo antes de leer archivos

Este repo mantiene un grafo de conocimiento en `graphify-out/` (skill
`/graphify` instalada en `.claude/skills/`). Para ubicar código, entender
relaciones o evaluar el impacto de un cambio, consulta el grafo primero y lee
después solo los fragmentos exactos:

```bash
graphify query "tu pregunta" --budget 2000   # contexto compacto con archivo:línea
graphify explain "Motor"                     # un nodo y todas sus conexiones
graphify affected "Jugador"                  # qué se impacta si lo cambias
graphify update .                            # regenerar tras cambiar código (sin LLM)
```

## Reglas del proyecto

- La **constitución** manda: `.specify/memory/constitution.md` (motor
  independiente de la interfaz, español, habilidades como datos, tests
  obligatorios, núcleo sin dependencias).
- Funcionalidades nuevas via Spec Kit: specs en `specs/`, flujo
  `/speckit-specify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`.
- Flujo git: rama de trabajo → **PR hacia `development`** (nunca directo a
  `main`; `main` se promueve desde `development` por PR del dueño).

## Comandos

```bash
python -m criatures_tcg --gui                                  # jugar (pygame)
python -m criatures_tcg                                        # consola
python -m criatures_tcg.importador                             # importar cartas de cartas/
SDL_VIDEODRIVER=dummy python -m unittest discover -s tests     # suite completa
python herramientas/generar_demo.py                            # regenerar demo HTML
```

La GUI en tests/capturas corre headless con `SDL_VIDEODRIVER=dummy` y
`SDL_AUDIODRIVER=dummy`.
