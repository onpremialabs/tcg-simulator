"use strict";
/* Une el listado oficial, las imágenes y la traducción de habilidades en archivos que la web carga tal cual.

     python herramientas/primera_era/descargar.py descarga
     node herramientas/primera_era/generar.js descarga

   Escribe web/creador/primera_era.js y web/creador/galeria/*.js: un archivo por mazo inicial
   y el resto en tandas, para que una partida baje solo lo que usa. */
const fs = require("fs"), path = require("path"), H = require("./habilidades.js");
const origen = process.argv[2] || "descarga", web = path.join(__dirname, "../../web/creador");
const EDICIONES = [["el_reto", "el", 57, "El Reto"], ["mundo_gotico", "mu", 58, "Mundo Gótico"], ["ira_del_nahual", "ir", 59, "La Ira del Nahual"], ["ragnarok", "ra", 60, "Ragnarok"]];
const TIPO = { 1: "criatura", 2: "hechizo", 3: "arma", 4: "reliquia", 5: "recurso" }, RAREZA = { 0: "epica", 4: "epica", 5: "rara" };
const RAZAS = ["vampiro", "cazador", "licantropo", "chaman", "guerrero", "bestia", "dios", "abominacion", "barbaro", "caballero", "dragon"];
/* El Reto no trae razas: solo se asignan cuando el propio nombre la dice. */
const POR_NOMBRE = { "caballero blanco": "caballero", "caballero negro": "caballero", "dragon medieval": "dragon", "dragon oriental": "dragon", vampiro: "vampiro" };
/* El listado llega sin tildes ni eñes (y a veces sin la letra entera). */
const LETRAS = { guadaa: "guadaña", ermitao: "ermitaño", ltimo: "último", guila: "águila", seor: "señor", zampoa: "zampoña", totem: "tótem", odin: "odín", bufalo: "búfalo", oraculo: "oráculo", dragon: "dragón", vampiro: "vampiro", codice: "códice", poseidon: "poseidón", hercules: "hércules", merlin: "merlín", pajaro: "pájaro", lampara: "lámpara", caliz: "cáliz", salomon: "salomón", gigante: "gigante", oriental: "oriental", satiro: "sátiro", barbaro: "bárbaro", gargola: "gárgola", arpia: "arpía", ciclope: "cíclope", halcon: "halcón", abominacion: "abominación", triton: "tritón", dominacion: "dominación", cremacion: "cremación", licantropia: "licantropía", licantropo: "licántropo", licantropos: "licántropos", lider: "líder", jauria: "jauría", mascara: "máscara", incubo: "íncubo", evocacion: "evocación", arbol: "árbol", piromania: "piromanía", ofuscacion: "ofuscación", titan: "titán", corazon: "corazón", magnetico: "magnético", runico: "rúnico", iluminacion: "iluminación", genesis: "génesis", vacio: "vacío", baculo: "báculo", craneo: "cráneo", huracan: "huracán", caceria: "cacería", reduccion: "reducción", revolucion: "revolución", iniciacion: "iniciación", condor: "cóndor", cesares: "césares", ambroce: "ambroce", espiritus: "espíritus", heroes: "héroes", cinturon: "cinturón", quimera: "quimera", ataud: "ataúd", zingaro: "zíngaro", hiperboreo: "hiperbóreo", haiwatha: "haiwatha", kraken: "kraken", metamorfosis: "metamorfosis" };
const MENOR = new Set(["de", "del", "la", "las", "los", "el", "y", "por", "al"]);
const nombre = s => s.split(" ").map((w, i) => { w = LETRAS[w] || w; return i && MENOR.has(w) ? w : w.replace(/(^|-)(.)/g, (_, a, b) => a + b.toUpperCase()); }).join(" ").replace("Izanamie", "Izanami e");
const llano = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const cartas = [], foto = {}, slugs = {}; let ejecuta = 0, texto = 0; fs.mkdirSync(path.join(web, "galeria"), { recursive: true });
for (const [slug, pre, , ed] of EDICIONES) {
  const d = JSON.parse(fs.readFileSync(path.join(origen, slug + ".json"))), razas = Object.fromEntries(d.races.map(r => [r.id, llano(r.name)])), n = d.cards.length;
  for (const c of d.cards) {
    const id = pre + c.edid, raza = razas[c.race], t = H[id], hab = (c.ability || "").trim();
    const f = pre === "el" ? POR_NOMBRE[c.name] : RAZAS.includes(raza) ? raza : undefined;
    const x = { id, n: nombre(c.name), t: TIPO[c.type], e: ed }; if (!x.t) throw new Error("tipo desconocido en " + id);
    if (+c.cost) x.c = +c.cost; if (+c.damage) x.f = +c.damage; if (f) x.r = f; if (RAREZA[c.rarity]) x.z = RAREZA[c.rarity]; if (c.flavour) x.a = c.flavour.slice(0, 160);
    if (hab) texto++;
    if (t) {
      ejecuta++; const p = t.filter(q => typeof q === "string"), hs = t.filter(q => q.cuando).map(q => q.carta === "YO" ? { ...q, carta: id } : q);
      if (!hab) throw new Error(id + " no tiene texto que traducir"); if (p.length) x.p = p; if (hs.length) x.h = hs; Object.assign(x, ...t.filter(q => typeof q === "object" && !q.cuando));
    } else if (hab) x.x = hab;
    /* El límite de una copia vale aunque la habilidad aún no se ejecute. */
    if (/carta [uú]nica|\([uú]nica\)/i.test(hab) !== (x.p || []).includes("unica")) { if (t) throw new Error("revisa carta única en " + id); x.p = ["unica"]; }
    cartas.push(x); foto[id] = path.join(origen, slug, c.edid + ".webp"); slugs[id] = slug;
  }
  console.log(ed, n);
}
for (const id of Object.keys(H)) if (!cartas.some(c => c.id === id)) throw new Error("no existe " + id);
globalThis.PrimeraEra = cartas; const mazos = require(path.join(web, "plantillas.js")).find(t => t.id === "primera").crear().mazos, TANDA = 24, grupos = {}, suelta = {};
for (const c of cartas) {
  const m = mazos.find(m => m.cartas[c.id]), s = slugs[c.id]; const a = m ? m.id : `${s}_${Math.floor((suelta[s] = (suelta[s] ?? -1) + 1) / TANDA) + 1}`;
  c.i = `${a}/${c.id}`; (grupos[a] ||= {})[c.i] = "data:image/webp;base64," + fs.readFileSync(foto[c.id]).toString("base64");
}
for (const f of fs.readdirSync(path.join(web, "galeria"))) if (!grupos[f.replace(/\.js$/, "")]) console.log("sobra galeria/" + f);
let peso = 0; for (const [a, o] of Object.entries(grupos)) { const s = `(globalThis.Galeria ||= {}),Object.assign(Galeria,${JSON.stringify(o)});\n`; peso += s.length; fs.writeFileSync(path.join(web, "galeria", a + ".js"), s); }
console.log(Object.keys(grupos).length, "archivos de galería,", (peso / 1e6).toFixed(1), "MB");
fs.writeFileSync(path.join(web, "primera_era.js"), `"use strict";
/* Generado por herramientas/primera_era/generar.js: no editar a mano.
   Mitos y Leyendas, de El Reto a Ragnarok. Textos e ilustraciones © Fénix Entertainment; uso privado. */
(function (g) { const d = [\n${cartas.map(c => JSON.stringify(c)).join(",\n")}\n]; g.PrimeraEra = d; if (typeof module === "object") module.exports = d; })(globalThis);\n`);
console.log(`${cartas.length} cartas, ${texto} con habilidad, ${ejecuta} ejecutables`);
