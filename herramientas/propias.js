"use strict";
/* Convierte los CSV de web/creador/propias/ en web/creador/propias/datos.js, que la web y la app cargan al abrir.

     node herramientas/propias.js

   propias/mitos_y_leyendas/ y propias/pokemon/ suman cartas a esos juegos; cualquier otra carpeta con juego.txt
   y cartas.csv es un juego nuevo. Las imágenes van en <carpeta>/imagenes/. */
const fs = require("fs"), path = require("path");
const WEB = path.join(__dirname, "../web/creador"), I = require(path.join(WEB, "importar.js")), C = require(path.join(WEB, "catalogo.js")), PL = require(path.join(WEB, "plantillas.js"));
const BASES = { mitos_y_leyendas: "primera", pokemon: "pokemon" }, TIPOS = { png: "png", jpg: "jpeg", jpeg: "jpeg", webp: "webp" };
const llano = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const idDe = n => "x_" + llano(n).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 50);

function fotos(dir, cartas, archivos) {
  const d = path.join(dir, "imagenes"), nombres = fs.existsSync(d) ? fs.readdirSync(d).filter(f => TIPOS[f.split(".").pop().toLowerCase()]).sort() : [], r = {};
  for (const [id, k] of Object.entries(I.emparejar(archivos, nombres))) {
    const c = cartas.find(c => c.id === id); if (!c) continue;
    r[c.id] = `data:image/${TIPOS[nombres[k].split(".").pop().toLowerCase()]};base64,${fs.readFileSync(path.join(d, nombres[k])).toString("base64")}`; c.imagen = c.id;
  }
  return r;
}

/* Devuelve { datos, avisos }. Falla con un mensaje claro si una carta repite un nombre. */
function generar(raiz = path.join(WEB, "propias")) {
  const datos = { sumar: {}, juegos: {} }, avisos = [];
  for (const nombre of fs.readdirSync(raiz, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort()) {
    const dir = path.join(raiz, nombre), csv = path.join(dir, "cartas.csv"); if (!fs.existsSync(csv)) continue;
    const filas = I.csv(fs.readFileSync(csv, "utf8")), base = BASES[nombre];
    if (filas.length < 2) { if (base) datos.sumar[base] = { cartas: [], mazos: [], facciones: [], palabras: [], imagenes: {} }; continue; }
    const col = filas[0].map(llano).indexOf("nombre"), vistos = new Set();
    if (col < 0) throw new Error(`${nombre}: la primera fila debe tener una columna «nombre»`);
    for (const f of filas.slice(1)) { const n = llano(f[col] || ""); if (!n) continue; if (vistos.has(n)) throw new Error(`${nombre}: «${f[col]}» está dos veces en el CSV`); vistos.add(n); }
    let juego;
    if (base) { juego = PL.find(t => t.id === base).crear(); const ya = juego.cartas.find(c => vistos.has(llano(c.nombre))); if (ya) throw new Error(`${nombre}: ya existe una carta llamada «${ya.nombre}»; usa otro nombre`); }
    else {
      const txt = path.join(dir, "juego.txt"); if (!fs.existsSync(txt)) throw new Error(`${nombre}: falta juego.txt con las reglas`);
      const r = I.reglas(fs.readFileSync(txt, "utf8")); juego = r.juego; avisos.push(...r.informe.map(a => `${nombre}: ${a}`));
    }
    const x = I.cartas(juego, filas, base ? "agregar" : "reemplazar"), J = x.juego, antes = new Set(base ? juego.cartas.map(c => c.id) : []);
    const nuevas = J.cartas.filter(c => !antes.has(c.id)), cambio = {}, archivos = {};
    for (const c of nuevas) { const id = idDe(c.nombre); cambio[c.id] = id; if (x.archivos[c.id]) archivos[id] = x.archivos[c.id]; c.id = id; }
    for (const c of nuevas) if (cambio[c.evolucionaDe]) c.evolucionaDe = cambio[c.evolucionaDe];
    /* Los ataques de Pokémon piden Energía de cualquier tipo. */
    if (base === "pokemon") for (const c of nuevas) for (const a of c.ataques) { a.pide ||= {}; a.pasos ||= []; }
    const mazos = J.mazos.filter(m => Object.keys(m.cartas).some(i => cambio[i])).filter(m => !base || !juego.mazos.some(z => z.id === m.id));
    for (const m of J.mazos) m.cartas = Object.fromEntries(Object.entries(m.cartas).map(([k, n]) => [cambio[k] || k, n]));
    J.mazos.forEach((m, i) => { if (!base || mazos.includes(m)) m.id = `x_mazo_${i}`; });
    const imagenes = fotos(dir, nuevas, archivos);
    avisos.push(...x.informe.filter(a => !/mazos automáticos/.test(a)).map(a => `${nombre}: ${a}`));
    if (base) {
      for (const c of nuevas) c.edicion ||= "Propias";
      const otras = (a, b) => a.filter(y => !b.some(z => z.id === y.id));
      datos.sumar[base] = { cartas: nuevas, mazos, facciones: otras(J.facciones, juego.facciones), palabras: otras(J.palabras, juego.palabras), imagenes };
    } else datos.juegos[nombre] = { ...J, imagenes: { ...J.imagenes, ...imagenes } };
  }
  return { datos, avisos };
}
const texto = datos => `"use strict";\n/* Generado por herramientas/propias.js a partir de los CSV de esta carpeta: no editar a mano. */\nglobalThis.PropiasDatos = ${JSON.stringify(datos)};\nif (typeof module === "object") module.exports = globalThis.PropiasDatos;\n`;
module.exports = { generar, texto, idDe };

if (require.main === module) {
  try {
    const { datos, avisos } = generar(); fs.writeFileSync(path.join(WEB, "propias/datos.js"), texto(datos));
    for (const a of avisos) console.log("Aviso:", a);
    console.log("Cartas propias:", Object.entries(datos.sumar).map(([k, v]) => `${v.cartas.length} en ${k}`).join(", "), "· juegos nuevos:", Object.keys(datos.juegos).length);
  } catch (e) { console.error("No se pudo:", e.message); process.exit(1); }
}
