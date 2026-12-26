"use strict";
/* Une el listado oficial, las imágenes y la traducción de habilidades en archivos que la web carga tal cual.

     python herramientas/primera_era/descargar.py descarga
     node herramientas/primera_era/generar.js descarga [carpeta_con_imágenes_propias]

   Escribe web/creador/primera_era.js y web/creador/galeria/*.js: un archivo por mazo inicial
   y el resto en tandas, para que una partida baje solo lo que usa. */
const fs = require("fs"), path = require("path"), H = require("./habilidades.js");
const origen = process.argv[2] || "descarga", propias = process.argv[3] || "", web = path.join(__dirname, "../../web/creador");
/* [fuerza, coste] que imprime la carta cuando el listado trae otros. */
const IMPRESOS = { mu164: [0, 2], mu165: [1, 1] };
const EDICIONES = [["el_reto", "el", 57, "El Reto"], ["mundo_gotico", "mu", 58, "Mundo Gótico"], ["ira_del_nahual", "ir", 59, "La Ira del Nahual"], ["ragnarok", "ra", 60, "Ragnarok"], ["cofradia", "co", 61, "La Cofradía"], ["espiritu_del_dragon", "es", 0, "Espíritu de Dragón"]];
/* El Reto y Mundo Gótico: de la 127 en adelante es su extensión. */
const edicion = (pre, n, ed) => (pre === "el" || pre === "mu") && n > 126 ? ed + ": Extensión" : ed;
const TIPO = { 1: "criatura", 2: "hechizo", 3: "arma", 4: "reliquia", 5: "recurso" }, RAREZA = { 0: "epica", 4: "epica", 5: "rara" };
const RAZAS = ["vampiro", "cazador", "licantropo", "chaman", "guerrero", "bestia", "dios", "abominacion", "barbaro", "caballero", "dragon", "kami", "xian", "criaturas", "campeon"];
/* El Reto no trae razas: solo se asignan cuando el propio nombre la dice. */
const POR_NOMBRE = { "caballero blanco": "caballero", "caballero negro": "caballero", "dragon medieval": "dragon", "dragon oriental": "dragon", vampiro: "vampiro" };
/* El listado llega sin tildes ni eñes (y a veces sin la letra entera). */
const LETRAS = { guadaa: "guadaña", ermitao: "ermitaño", ltimo: "último", guila: "águila", seor: "señor", zampoa: "zampoña", totem: "tótem", odin: "odín", bufalo: "búfalo", oraculo: "oráculo", dragon: "dragón", vampiro: "vampiro", codice: "códice", poseidon: "poseidón", hercules: "hércules", merlin: "merlín", pajaro: "pájaro", lampara: "lámpara", caliz: "cáliz", salomon: "salomón", gigante: "gigante", oriental: "oriental", satiro: "sátiro", barbaro: "bárbaro", gargola: "gárgola", arpia: "arpía", ciclope: "cíclope", halcon: "halcón", abominacion: "abominación", triton: "tritón", dominacion: "dominación", cremacion: "cremación", licantropia: "licantropía", licantropo: "licántropo", licantropos: "licántropos", lider: "líder", jauria: "jauría", mascara: "máscara", incubo: "íncubo", evocacion: "evocación", arbol: "árbol", piromania: "piromanía", ofuscacion: "ofuscación", titan: "titán", corazon: "corazón", magnetico: "magnético", runico: "rúnico", iluminacion: "iluminación", genesis: "génesis", vacio: "vacío", baculo: "báculo", craneo: "cráneo", huracan: "huracán", caceria: "cacería", reduccion: "reducción", revolucion: "revolución", iniciacion: "iniciación", condor: "cóndor", cesares: "césares", ambroce: "ambroce", espiritus: "espíritus", heroes: "héroes", cinturon: "cinturón", quimera: "quimera", ataud: "ataúd", zingaro: "zíngaro", hiperboreo: "hiperbóreo", haiwatha: "haiwatha", kraken: "kraken", metamorfosis: "metamorfosis" };
/* Nombres con erratas en el listado de las dos últimas ediciones. */
const OTRO = { "tezcaltlipoca   falta una l": "tezcatlipoca", "bruja de la montaa": "bruja de la montaña", "teatro noh no": "teatro noh", "caceria del peyotl": "cacería del peyotl", dominacion: "dominación", "tecnica de un dedo": "técnica de un dedo", "tradicion viva": "tradición viva", "banquete japones": "banquete japonés", "tecnica de la media luna": "técnica de la media luna", cienpies: "ciempiés", "marca de dragon": "marca de dragón", "perla de dragon": "perla de dragón", abaco: "ábaco", "templo de la armonia": "templo de la armonía", bonsai: "bonsái", "corazon de leon": "corazón de león", arlequin: "arlequín", icaro: "ícaro", "golem sombrio": "golem sombrío", "lampara magica": "lámpara mágica", "13 heroes shaolin": "13 héroes shaolin" };
/* El listado de las dos últimas ediciones viene casi sin tildes. */
const TILDES = Object.fromEntries("ademas:además algun:algún asi:así automaticamente:automáticamente barajala:barájala barajalas:barájalas barajalo:barájalo boqueada:bloqueada botala:bótala cambiala:cámbiala campeon:campeón chaman:chamán dano:daño debera:deberá demas:demás descartale:descártale despues:después destierrala:destiérrala destierralas:destiérralas destruyelo:destrúyelo devuelvelas:devuélvelas devuelvelo:devuélvelo eleccion:elección entrara:entrará enviandola:enviándola envia:envía identicos:idénticos licantropo:licántropo licantropos:licántropos limite:límite linea:línea mitologica:mitológica muestralas:muéstralas muestralo:muéstralo numero:número perderan:perderán podra:podrá podran:podrán podras:podrás proximo:próximo reagrupacion:reagrupación recibiria:recibiría samurai:samurái senala:señala sera:será seran:serán shaolin:shaolín talisman:talismán tendra:tendrá totem:tótem unica:única acompanan:acompañan mas:más mientra:mientras".split(" ").map(p => p.split(":")));
const tildar = s => s.replace(/[a-záéíóúñ]+/gi, p => { const t = TILDES[p.toLowerCase()]; return !t ? p : /^[A-ZÁÉÍÓÚ]/.test(p) ? t[0].toUpperCase() + t.slice(1) : t; }).replace(/\+ (?=\d)/g, "+");
const MENOR = new Set(["de", "del", "la", "las", "los", "el", "y", "por", "al"]);
const nombre = s => s.split(" ").map((w, i) => { w = LETRAS[w] || w; return i && MENOR.has(w) ? w : w.replace(/(^|-)(.)/g, (_, a, b) => a + b.toUpperCase()); }).join(" ").replace("Izanamie", "Izanami e");
const llano = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const texo = s => llano(String(s ?? "")).replace(/[^a-z0-9]+/g, " ").trim(), previas = {}, calco = {};
const cartas = [], foto = {}, slugs = {}; let ejecuta = 0, texto = 0; fs.mkdirSync(path.join(web, "galeria"), { recursive: true });
for (const [slug, pre, , ed] of EDICIONES) {
  const d = JSON.parse(fs.readFileSync(path.join(origen, slug + ".json"))), razas = Object.fromEntries(d.races.map(r => [r.id, llano(r.name)])), n = d.cards.length;
  for (const c of d.cards) {
    const id = pre + c.edid, [raza, sub] = (razas[c.race] || "").split(" / "), ultima = pre === "co" || pre === "es", hab = ultima ? tildar((c.ability || "").trim()) : (c.ability || "").trim(), n0 = ultima ? OTRO[c.name] || c.name.trim() : c.name;
    /* Reimpresión con el mismo texto y números: misma traducción e imagen. */
    const vieja = pre === "co" && previas[llano(n0)], igual = vieja && [["ability"], ["cost"], ["damage"], ["type"]].every(([k]) => texo(vieja.c[k]) === texo(c[k])) ? vieja : null, t = H[id] || igual && H[igual.id];
    const f = pre === "el" ? POR_NOMBRE[c.name] : RAZAS.includes(raza) ? raza : undefined;
    const x = { id, n: vieja ? vieja.n : nombre(n0), t: TIPO[c.type], e: edicion(pre, +c.edid, ed) }; if (!x.t) throw new Error("tipo desconocido en " + id);
    const [fuerza, coste] = IMPRESOS[id] || [+c.damage, +c.cost]; if (coste) x.c = coste; if (fuerza) x.f = fuerza; if (f) x.r = f; if (sub) x.s = sub; if (RAREZA[c.rarity]) x.z = RAREZA[c.rarity]; if (c.flavour && !ultima) x.a = c.flavour.slice(0, 160);
    if (hab) texto++;
    if (t) {
      ejecuta++; const p = t.filter(q => typeof q === "string"), hs = t.filter(q => q.cuando).map(q => q.carta === "YO" ? { ...q, carta: id } : q);
      if (!hab) throw new Error(id + " no tiene texto que traducir"); if (p.length) x.p = p; if (hs.length) x.h = hs; Object.assign(x, ...t.filter(q => typeof q === "object" && !q.cuando));
    } else if (hab) x.x = hab;
    /* El límite de una copia vale aunque la habilidad aún no se ejecute. */
    if (/carta [uú]nica|\([uú]nica\)/i.test(hab) !== (x.p || []).includes("unica")) { if (t) throw new Error("revisa carta única en " + id); x.p = ["unica"]; }
    if (/más de 3 copias/i.test(hab) && !t) x.p = ["sin_limite"];
    cartas.push(x); slugs[id] = slug; /* Imágenes que aporta quien juega: <carpeta>/<edición>/<número>.webp; mandan sobre la de la reimpresión. */
    const suya = propias && path.join(propias, slug, c.edid + ".webp"); if (suya && fs.existsSync(suya)) foto[id] = suya; else if (igual) calco[id] = igual.id; else if (!ultima) foto[id] = path.join(origen, slug, c.edid + ".webp");
    previas[llano(c.name)] ||= { id, c, n: x.n };
  }
  console.log(ed, n);
}
for (const id of Object.keys(H)) if (!cartas.some(c => c.id === id)) throw new Error("no existe " + id);
globalThis.PrimeraEra = cartas; const mazos = require(path.join(web, "plantillas.js")).find(t => t.id === "primera").crear().mazos.filter(m => !m.id.startsWith("ed_")), TANDA = 24, grupos = {}, suelta = {};
for (const c of cartas) if (foto[c.id]) {
  const m = mazos.find(m => m.cartas[c.id]), s = slugs[c.id]; const a = m ? m.id : `${s}_${Math.floor((suelta[s] = (suelta[s] ?? -1) + 1) / TANDA) + 1}`;
  c.i = `${a}/${c.id}`; (grupos[a] ||= {})[c.i] = "data:image/webp;base64," + fs.readFileSync(foto[c.id]).toString("base64");
}
const imagen = Object.fromEntries(cartas.map(c => [c.id, c.i])); for (const [a, b] of Object.entries(calco)) cartas.find(c => c.id === a).i = imagen[b];
for (const f of fs.readdirSync(path.join(web, "galeria"))) if (!f.startsWith("pk_") && !grupos[f.replace(/\.js$/, "")]) console.log("sobra galeria/" + f);
let peso = 0; for (const [a, o] of Object.entries(grupos)) { const s = `(globalThis.Galeria ||= {}),Object.assign(Galeria,${JSON.stringify(o)});\n`; peso += s.length; fs.writeFileSync(path.join(web, "galeria", a + ".js"), s); }
console.log(Object.keys(grupos).length, "archivos de galería,", (peso / 1e6).toFixed(1), "MB");
fs.writeFileSync(path.join(web, "primera_era.js"), `"use strict";
/* Generado por herramientas/primera_era/generar.js: no editar a mano.
   Mitos y Leyendas, de El Reto a Espíritu de Dragón. Textos e ilustraciones © Fénix Entertainment; uso privado. */
(function (g) { const d = [\n${cartas.map(c => JSON.stringify(c)).join(",\n")}\n]; g.PrimeraEra = d; if (typeof module === "object") module.exports = d; })(globalThis);\n`);
console.log(`${cartas.length} cartas, ${texto} con habilidad, ${ejecuta} ejecutables`);
