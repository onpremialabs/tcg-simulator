# Imágenes de sets de Pokémon

Logo, símbolo y arte de sobre (booster) de cada edición de Pokémon del juego, para dar
una apariencia consistente a sets, sobres y mazos en la interfaz.

## Estructura

Una subcarpeta por edición, nombrada con el *slug* de la edición:

```
imagenes_sets/<slug>/
  logo.png              logo de la edición
  symbol.png            símbolo de la edición
  <slug>-pack-0.jpg     arte(s) de sobre (puede haber varios por edición)
  <slug>-pack-1.jpg
  ...
```

## Orígenes

- **`logo.png` y `symbol.png`** — API pública **pokemontcg.io**
  (`https://images.pokemontcg.io/<id>/logo.png` y `/symbol.png`).
- **`<slug>-pack-N.jpg`** — arte de sobre de **pokesymbols.com**
  (`/images/tcg/sets/booster-pack-art/<slug>-pack-N.jpg`), descargado manualmente por el
  dueño del proyecto. El `robots.txt` de ese sitio bloquea a agentes de IA, no a clientes
  normales.

> Bulbapedia (la fuente original pedida) quedó descartada: bloquea la descarga automatizada
> con Cloudflare. Las imágenes de carta ya viven aparte, en
> `web/creador/cartas/<edición>/imagenes_*.js`.

Las imágenes son propiedad de The Pokémon Company / Nintendo; uso no comercial de aficionado.

## Ediciones

El `id` de pokemontcg.io coincide con el código de cada edición en
`web/creador/cartas/indice.js`.

| Carpeta (slug) | Edición | Código | Carpeta del proyecto | Sobres |
|----------------|---------|--------|----------------------|:------:|
| `base-set` | Base Set | `base1` | `01_base_set` | 3 |
| `jungle` | Jungle | `base2` | `02_jungle` | 3 |
| `fossil` | Fossil | `base3` | `03_fossil` | 3 |
| `base-set-2` | Base Set 2 | `base4` | `04_base_set_2` | 4 |
| `team-rocket` | Team Rocket | `base5` | `05_team_rocket` | 2 |
| `gym-heroes` | Gym Heroes | `gym1` | `06_gym_heroes` | 4 |
| `gym-challenge` | Gym Challenge | `gym2` | `07_gym_challenge` | 4 |
| `neo-genesis` | Neo Genesis | `neo1` | `08_neo_genesis` | 4 |
| `neo-discovery` | Neo Discovery | `neo2` | `09_neo_discovery` | 4 |
| `neo-revelation` | Neo Revelation | `neo3` | `10_neo_revelation` | 4 |
| `neo-destiny` | Neo Destiny | `neo4` | `11_neo_destiny` | 4 |
| `base-promo` | Wizards Black Star Promos | `basep` | `12_promos` | 0 |

`base-promo` tiene logo y símbolo pero no arte de sobre: los promos no se vendían en sobre.
En total: 12 logos, 12 símbolos y 39 artes de sobre.
