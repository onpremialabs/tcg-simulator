# Criatures TCG — Mitos del Sur

Videojuego de cartas coleccionables (TCG) por turnos, escrito en **Python puro**
(sin dependencias externas) e inspirado en *Mitos y Leyendas* y en la mitología
chilena: el Trauco, la Pincoya, el Caleuche, el Camahueto, Cai-Cai Vilú y más.

## Cómo jugar

Requiere Python 3.10 o superior.

```bash
python -m criatures_tcg
```

Del menú principal puedes jugar contra la IA, gastar puntos en el árbol de
habilidades o revisar las cartas del mazo básico.

## Reglas

- Cada jugador tiene un **castillo** con 20 puntos de vida y un **mazo de 40
  cartas** (oros, aliados, talismanes y armas).
- Ganas si el castillo rival llega a 0, o si el rival debe robar con el mazo vacío.

Cada turno tiene seis fases:

1. **Agrupación** — tus aliados se enderezan y pierden el mareo de invocación.
2. **Vigilia** — robas 1 carta.
3. **Oro** — puedes bajar 1 carta de oro (tu recurso para pagar cartas).
4. **Principal** — juegas aliados, talismanes y armas pagando su coste en oro.
5. **Ataque** — declaras atacantes; el rival asigna bloqueadores. En combate,
   cada aliado inflige su fuerza al otro: muere quien recibe daño igual o mayor
   a su fuerza. El daño no bloqueado golpea el castillo.
6. **Final** — efectos de fin de turno.

## Tipos de carta

| Tipo | Descripción |
|---|---|
| **Oro** | Recurso permanente. Uno por turno; el oro disponible se renueva cada turno. |
| **Aliado** | Criatura con fuerza (ataque y vida a la vez) y habilidades propias. |
| **Talismán** | Hechizo de un solo uso: sanar, robar, destruir, dañar el castillo… |
| **Arma** | Equipo que da fuerza permanente a un aliado. |

## Habilidades

Las cartas usan un sistema de habilidades con **disparadores**:

- `al_entrar` — al entrar en juego (ej.: el Alicanto roba una carta).
- `al_atacar` — al declararse atacante (ej.: el Camahueto gana fuerza).
- `al_morir` — al ir al cementerio (ej.: el Invunche daña al castillo rival).
- `al_jugar` — al lanzar un talismán o equipar un arma.

## Árbol de habilidades

La progresión persiste entre partidas (`perfil.json`). Ganas **3 puntos por
victoria y 1 por derrota**, y los gastas en tres ramas con nodos encadenados:

- **Guerrero** — más fuerza para tus aliados y castillo más resistente.
- **Machi** — curación por turno, talismanes más baratos, castillo mayor.
- **Mercader** — oro inicial, mano inicial más grande.

## Estructura del código

```
criatures_tcg/
├── cartas.py            # Tipos de carta (Aliado, Talismán, Arma, Oro)
├── habilidades.py       # Sistema de habilidades: disparadores y efectos
├── datos_cartas.py      # Base de datos de cartas y armado del mazo básico
├── jugador.py           # Estado de un jugador en partida
├── arbol_habilidades.py # Árbol de habilidades y perfil persistente
├── motor.py             # Motor de turnos, fases y combate
├── controladores.py     # Jugador humano (consola) e IA rival
└── main.py              # Menú principal
tests/
└── test_juego.py        # Pruebas de combate, habilidades, árbol y partidas completas
```

## Tests

```bash
python -m unittest discover -s tests
```

## Ideas futuras

- Construcción de mazos propios y más cartas (Tren-Tren Vilú ya espera en `datos_cartas.py`).
- Habilidades desbloqueables como cartas nuevas en el árbol.
- Interfaz gráfica (pygame) y partidas entre dos jugadores.
