"use strict";
/* Cartas de los CSV de propias/: se convierten, se suman al abrir y se juegan. */
const test = require("node:test"), ok = require("node:assert/strict"), fs = require("fs"), os = require("os"), path = require("path");
const G = require("../../../herramientas/propias.js"), P = require("../propias.js"), C = require("../catalogo.js"), M = require("../motor.js"), IA = require("../ia.js"), K = require("../coleccion.js"), PL = require("../plantillas.js");
const base = id => PL.find(t => t.id === id).crear();
function carpeta(archivos) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "propias-"));
  for (const [n, t] of Object.entries(archivos)) { fs.mkdirSync(path.join(d, path.dirname(n)), { recursive: true }); fs.writeFileSync(path.join(d, n), t); }
  return d;
}
function con(archivos, f) { const d = carpeta(archivos); globalThis.PropiasDatos = G.generar(d).datos; try { f(); } finally { delete globalThis.PropiasDatos; fs.rmSync(d, { recursive: true }); } }
const MYL = "nombre,tipo,coste,fuerza,raza,rareza,habilidad\nZorro de Prueba,Aliado,2,3,Vampiro,Real,\"Cuando entra en juego, roba una carta.\"";
const POKE = "nombre,tipo,vida,raza,ataques\nBicho de Prueba,Pokémon,60,Fuego,Chispa 1 20";

test("datos.js está al día con los CSV del repositorio", () => {
  ok.equal(fs.readFileSync(path.join(__dirname, "../propias/datos.js"), "utf8"), G.texto(G.generar().datos), "ejecuta: node herramientas/propias.js");
});

test("una carta del CSV aparece en Mitos y Leyendas, también en un juego ya guardado, y se quita al borrarla", () => {
  const guardado = base("primera"), n = guardado.cartas.length;
  con({ "mitos_y_leyendas/cartas.csv": MYL }, () => {
    const j = P.poner(guardado), c = j.cartas.at(-1);
    ok.equal(j.cartas.length, n + 1); ok.equal(c.id, "x_zorro_de_prueba"); ok.equal(c.rareza, "epica"); ok.equal(c.edicion, "Propias"); ok.equal(c.habilidades.length, 1);
    ok.equal(P.poner(j).cartas.length, n + 1, "abrir dos veces no la repite");
    ok.equal(C.normalizar(j).cartas.length, n + 1);
    ok.ok(K.abrirSobre(j, Math.random, "Propias").includes(c.id));
    j.mazos[0].cartas[c.id] = 3;
  });
  con({ "mitos_y_leyendas/cartas.csv": "nombre\n" }, () => {
    const j = P.poner(guardado); ok.equal(j.cartas.length, n); ok.ok(!("x_zorro_de_prueba" in j.mazos[0].cartas));
  });
});

test("una carta de Pokémon del CSV se puede jugar contra la IA sin que el motor falle", () => {
  con({ "pokemon/cartas.csv": POKE }, () => {
    const j = C.normalizar(P.poner(base("pokemon"))), c = j.cartas.at(-1), m = { ...j.mazos[0], cartas: { ...j.mazos[0].cartas, [c.id]: 4 } };
    ok.deepEqual(c.ataques[0].pide, {});
    for (let s = 1; s <= 6; s++) {
      const q = M.crear(j, m, m, { semilla: s, empieza: 0 });
      for (let k = 0; k < 600 && q.E.ganador === null; k++) { const a = IA.elegir(q); if (!a) break; ok.equal(M.aplicar(q, a), ""); }
    }
  });
});

test("una carpeta con juego.txt es un juego nuevo, y un nombre repetido se rechaza", () => {
  const leer = f => fs.readFileSync(path.join(__dirname, "../../../ejemplos/mi_juego", f), "utf8");
  con({ "guardianes/juego.txt": leer("juego.txt"), "guardianes/cartas.csv": leer("cartas.csv") }, () => {
    const [t] = P.juegos(); ok.equal(t.id, "propio_guardianes"); ok.equal(t.nombre, "Guardianes del Sur");
    const j = P.poner(C.normalizar({ ...t.crear(), id: "base_" + t.id }));
    ok.equal(j.cartas.length, 11); ok.ok(j.mazos.every(m => !C.validarMazo(j, m).length));
  });
  const d = carpeta({ "mitos_y_leyendas/cartas.csv": "nombre,tipo\nEspada Real,Oro" });
  ok.throws(() => G.generar(d), /ya existe una carta/); fs.rmSync(d, { recursive: true });
});
