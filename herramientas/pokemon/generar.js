"use strict";
/* Une el listado, las imágenes, los mazos temáticos y la traducción de efectos en archivos que la web carga tal cual.

     python herramientas/pokemon/descargar.py descarga
     node herramientas/pokemon/generar.js descarga

   Escribe web/creador/pokemon.js y web/creador/galeria/pk_*.js. */
const fs = require("fs"), path = require("path"), { traducir, TIPO } = require("./traducir.js"), M = require("./cartas.js"), ALTURA = require("./alturas.js");
const origen = process.argv[2] || "descarga", web = path.join(__dirname, "../../web/creador");
const SETS = [["base1", "Base Set"], ["base2", "Jungle"], ["base3", "Fossil"], ["base4", "Base Set 2"], ["base5", "Team Rocket"], ["gym1", "Gym Heroes"], ["gym2", "Gym Challenge"], ["neo1", "Neo Genesis"], ["neo2", "Neo Discovery"], ["neo3", "Neo Revelation"], ["neo4", "Neo Destiny"], ["basep", "Promos"]];
const lee = f => JSON.parse(fs.readFileSync(path.join(origen, f))), idDe = x => x.replace("-", "_"), llano = s => s.replace(/\s+/g, " ").trim();
const todas = SETS.flatMap(([s, ed]) => lee(s + ".json").map(c => ({ ...c, s, ed }))), cuenta = { ataques: 0, si: 0, tr: 0, trSi: 0, po: 0, poSi: 0 }, usados = new Set();
const RAREZA = r => /Holo|Secret|Shining/.test(r) ? "epica" : /Rare/.test(r) ? "rara" : "comun";
function base(c) { const l = todas.filter(x => x.name === c.evolvesFrom), b = l.find(x => x.s === c.s) || l[0]; if (!b) throw new Error(`${c.id}: falta ${c.evolvesFrom}`); return idDe(b.id); }
function ataque(a, c) {
  const pide = {}; let n = 0; for (const t of a.cost || []) if (TIPO[t]) { n++; if (t !== "Colorless") pide[TIPO[t]] = (pide[TIPO[t]] || 0) + 1; }
  const d = a.damage || "", x = { n: a.name, c: n, pide }, texto = llano(a.text || ""); cuenta.ataques++;
  x.d = /×/.test(d) ? 0 : parseInt(d) || 0; const signo = (d.match(/[+×-]/) || [""])[0]; if (signo) { x.s = signo; if (signo === "×") x.v = parseInt(d); }
  if (!texto) { cuenta.si++; return x; }
  const mano = [c.name + "|" + a.name, "*|" + a.name].find(k => M.ATAQUES[k] && (!M.ATAQUES[k].texto || M.ATAQUES[k].texto.test(texto))); if (mano) { usados.add(mano); cuenta.si++; const { pasos, si } = M.ATAQUES[mano]; if (pasos.length) x.p = pasos; if (si) x.si = si; return x; }
  const r = traducir(texto, c.name); if (!r) { x.x = texto; return x; } cuenta.si++;
  /* "este ataque hace 20" solo importa cuando no es el daño impreso. */
  const poda = l => l.filter(p => !(p.dicho && p.n === x.d)).map(p => { p = { ...p }; delete p.dicho; for (const k of ["si", "no", "cada"]) if (p[k]) p[k] = poda(p[k]); if (p.casos) p.casos = Object.fromEntries(Object.entries(p.casos).map(([k, v]) => [k, poda(v)])); if (p.con_n && !c.attacks.some(q => q.name === p.con_n)) { const q = c.attacks.find(q => q.name.startsWith(p.con_n)); if (!q) throw new Error(c.id + ": " + p.con_n); p.con_n = q.name; } return p; });
  const p = poda(r.pasos); if (p.length) x.p = p; if (r.si) x.si = r.si; if (r.banca) x.b = 1; return x;
}
const cartas = todas.map(c => {
  const id = idDe(c.id), x = { id, n: c.name, e: c.ed, z: RAREZA(c.rarity || "") }, reglas = llano((c.rules || []).join(" "));
  if (/can't have more than 1/.test(reglas)) x.u = 1;
  if (c.supertype === "Pokémon") {
    Object.assign(x, { t: "criatura", v: +c.hp, f: TIPO[c.types[0]], r: (c.retreatCost || []).length }); if (c.evolvesFrom) x.de = base(c); if ((c.subtypes || []).includes("Baby")) x.bebe = true;
    const dex = (c.nationalPokedexNumbers || [])[0]; if (ALTURA[dex]) x.o = { largo: Math.round(ALTURA[dex] * 10 / 2.54) };
    if (c.weaknesses) x.w = TIPO[c.weaknesses[0].type]; if (c.resistances) x.k = TIPO[c.resistances[0].type]; if (c.attacks) x.a = c.attacks.map(a => ataque(a, c));
    if (c.abilities) x.p = c.abilities.map(h => { cuenta.po++; const m = M.PODERES[h.name], t = llano(h.text); if (!m) return { nombre: h.name, k: "", texto: t }; cuenta.poSi++; usados.add(h.name); return { nombre: h.name, k: m.k || h.name.toLowerCase().replace(/\W+/g, "_"), ...m, ...(!/Asleep, Confused, or Paralyzed/.test(t) || /even (if|while)/.test(t) ? { siempre: true } : {}) }; });
    if (c.attacks && c.attacks.length && x.a.every(a => a.x) && !x.p) x.x = "Ninguno de sus ataques se ejecuta todavía.";
  } else if (c.supertype === "Energy") {
    const m = M.ENERGIAS[c.name], b = Object.keys(TIPO).find(t => c.name === t + " Energy"); Object.assign(x, { t: "recurso", f: m ? m[0].da[0] === "*" ? "incoloro" : m[0].da[0] : TIPO[b] });
    if (!m && !b) throw new Error(c.name); if (m) { const o = { ...m[0] }; if (o.unica) x.u = 1; delete o.unica; x.o = o; x.g = m[1]; }
  } else if (c.name === "Clefairy Doll" || c.name === "Mysterious Fossil") {
    cuenta.tr++; cuenta.trSi++; Object.assign(x, { t: "criatura", v: 10, f: "incoloro", r: 0, o: { fosil: true }, g: "Se juega como un Pokémon básico. No ataca, no se retira, no sufre estados y su KO no da premio.", p: [{ nombre: "Descartar", k: "descartar", activo: true, siempre: true, pasos: [{ e: "salir" }] }] });
  } else {
    cuenta.tr++; const e = M.ENTRENADORES[c.name], u = M.UTILES[c.name], s = M.ESTADIOS[c.name]; x.f = "incoloro"; if (e || u || s) { cuenta.trSi++; usados.add(c.name); }
    if ((c.subtypes || []).includes("Stadium")) { x.t = "reliquia"; if (s) { x.o = { estadio: s[0] }; if (s[1]) x.g = s[1]; if (s[2]) x.p = s[2].map(p => ({ k: "estadio", ...p })); } else { x.o = { estadio: "sin_efecto" }; x.x = reglas; } }
    else if (u) { x.t = "arma"; x.o = { util: u[0], ...(u[2] || {}) }; x.g = u[1]; } else { x.t = "hechizo"; if (e) { x.s = e; if (M.EXTRA[c.name]) x.o = M.EXTRA[c.name]; } else x.x = reglas; }
  }
  return x;
});
for (const [q, o] of [["entrenador", { ...M.ENTRENADORES, ...M.UTILES, ...M.ESTADIOS }], ["poder", M.PODERES], ["ataque", M.ATAQUES]]) for (const n of Object.keys(o)) if (!usados.has(n)) throw new Error(`${q} que no existe: ${n}`);
const porId = Object.fromEntries(cartas.map(c => [c.id, c])), mazos = [];
for (const [s, ed] of SETS) { const f = path.join(origen, "mazos", s + ".json"); if (!fs.existsSync(f)) continue; for (const m of JSON.parse(fs.readFileSync(f))) { const l = {}; let n = 0; for (const c of m.cards) { const id = idDe(c.id); if (!porId[id]) throw new Error("mazo con carta ajena " + c.id); l[id] = (l[id] || 0) + c.count; n += c.count; } if (n === 60) mazos.push({ id: "pk_" + m.name.toLowerCase().replace(/\W+/g, ""), nombre: `${m.name} (${ed})`, cartas: l }); else console.log("fuera", m.name, n); } }
/* Galería: lo compartido por tres mazos o más, un archivo por mazo y el resto en tandas. */
const TANDA = 24, grupos = {}, suelta = {}; let peso = 0;
for (const [i, c] of cartas.entries()) {
  const ms = mazos.filter(m => m.cartas[c.id]), s = todas[i].s, a = ms.length > 2 ? "pk_comun" : ms.length ? ms[0].id : `pk_${s}_${Math.floor((suelta[s] = (suelta[s] ?? -1) + 1) / TANDA) + 1}`;
  const f = path.join(origen, s, todas[i].number + ".webp"); if (s === "basep" && !fs.existsSync(f)) continue; /* Las promos esperan las imágenes del dueño. */
  c.i = `${a}/${c.id}`; (grupos[a] ||= {})[c.i] = "data:image/webp;base64," + fs.readFileSync(f).toString("base64");
}
for (const f of fs.readdirSync(path.join(web, "galeria"))) if (f.startsWith("pk_") && !grupos[f.replace(/\.js$/, "")]) console.log("sobra galeria/" + f);
for (const [a, o] of Object.entries(grupos)) { const s = `(globalThis.Galeria ||= {}),Object.assign(Galeria,${JSON.stringify(o)});\n`; peso += s.length; fs.writeFileSync(path.join(web, "galeria", a + ".js"), s); }
fs.writeFileSync(path.join(web, "pokemon.js"), `"use strict";
/* Generado por herramientas/pokemon/generar.js: no editar a mano.
   Pokémon TCG, de Base Set a Neo Destiny. Cartas © Nintendo, Creatures, GAME FREAK, The Pokémon Company, Wizards of the Coast; uso privado. */
(function (g) { const d = { cartas: [\n${cartas.map(c => JSON.stringify(c)).join(",\n")}\n], mazos: [\n${mazos.map(m => JSON.stringify(m)).join(",\n")}\n] }; g.Pokemon = d; if (typeof module === "object") module.exports = d; })(globalThis);\n`);
console.log(`${cartas.length} cartas, ${mazos.length} mazos, ${Object.keys(grupos).length} archivos de galería (${(peso / 1e6).toFixed(1)} MB)`); console.log(cuenta);
