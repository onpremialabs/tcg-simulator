"use strict";
/* Genera web/creador/sobres.js: todos los artes de sobre por edición de Pokémon, en base64,
   para que el juego pinte una portada al azar al abrir sobres. Lee imagenes_sets/<slug>/<slug>-pack-N.jpg.
   Uso: node herramientas/sobres.js */
const fs = require("fs");
const path = require("path");

const raiz = path.join(__dirname, "..");
const dir = path.join(raiz, "imagenes_sets");

// Carpeta (slug) -> nombre de edición (debe calzar con c.edicion de las cartas) y clave de imagen.
const EDICIONES = [
  ["base-set", "Base Set", "sobre_base1"],
  ["jungle", "Jungle", "sobre_base2"],
  ["fossil", "Fossil", "sobre_base3"],
  ["base-set-2", "Base Set 2", "sobre_base4"],
  ["team-rocket", "Team Rocket", "sobre_base5"],
  ["gym-heroes", "Gym Heroes", "sobre_gym1"],
  ["gym-challenge", "Gym Challenge", "sobre_gym2"],
  ["neo-genesis", "Neo Genesis", "sobre_neo1"],
  ["neo-discovery", "Neo Discovery", "sobre_neo2"],
  ["neo-revelation", "Neo Revelation", "sobre_neo3"],
  ["neo-destiny", "Neo Destiny", "sobre_neo4"],
];

const sobres = [];
for (const [slug, e, k] of EDICIONES) {
  const sub = path.join(dir, slug);
  const files = fs.readdirSync(sub).filter(f => /-pack-\d+\.jpg$/.test(f)).sort();
  if (!files.length) { console.warn("Sin artes de sobre:", slug); continue; }
  for (const f of files) {
    const n = f.match(/-pack-(\d+)\.jpg$/)[1];
    const u = "data:image/jpeg;base64," + fs.readFileSync(path.join(sub, f)).toString("base64");
    sobres.push({ e, k: `${k}_${n}`, u });
  }
}

const salida = path.join(raiz, "web", "creador", "sobres.js");
const cuerpo = sobres.map(s => "    " + JSON.stringify(s) + ",").join("\n");
fs.writeFileSync(salida,
`"use strict";
/* Generado por herramientas/sobres.js: un arte de sobre por edición de Pokémon, en base64.
   No editar a mano. Fuente de las imágenes: pokesymbols.com (ver imagenes_sets/README.md). */
(function (g) {
  g.SobresPokemon = [
${cuerpo}
  ];
  if (typeof module === "object") module.exports = g.SobresPokemon;
})(globalThis);
`);
console.log(`sobres.js: ${sobres.length} artes, ${new Set(sobres.map(s => s.e)).size} ediciones, ${(fs.statSync(salida).size / 1024).toFixed(0)} KB`);
