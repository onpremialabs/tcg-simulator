"use strict";
/* Carpeta de cada edición, por su código. Las imágenes se llaman "<código>__<grupo>/<carta>" y viven en
   cartas/<carpeta>/imagenes_<grupo>.js. */
(function (g) {
  const mitos = { el: "01_el_reto", mu: "02_mundo_gotico", ir: "03_la_ira_del_nahual", ra: "04_ragnarok", co: "05_la_cofradia", es: "06_espiritu_de_dragon" };
  const pokemon = { base1: "01_base_set", base2: "02_jungle", base3: "03_fossil", base4: "04_base_set_2", base5: "05_team_rocket", gym1: "06_gym_heroes", gym2: "07_gym_challenge", neo1: "08_neo_genesis", neo2: "09_neo_discovery", neo3: "10_neo_revelation", neo4: "11_neo_destiny", basep: "12_promos" };
  const d = {};
  for (const [k, v] of Object.entries(mitos)) d[k] = "mitos_y_leyendas/" + v;
  for (const [k, v] of Object.entries(pokemon)) d["pk_" + k] = "pokemon/" + v;
  g.Ediciones = d; if (typeof module === "object") module.exports = d;
})(globalThis);
