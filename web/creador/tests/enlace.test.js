"use strict";
const test = require("node:test"), assert = require("node:assert"), { Enlace } = require("../enlace.js"), M = require("../motor.js"), IA = require("../ia.js"), PL = require("../plantillas.js");

function par(perdida) {
  let s = 7; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647; let a, b;
  const hacia = f => m => { const t = JSON.stringify(m); assert.ok(t.length < 3500, "trozo demasiado grande"); if (azar() >= perdida) setTimeout(() => f().recibir(JSON.parse(t)), azar() * 5); };
  a = new Enlace(hacia(() => b), 0); b = new Enlace(hacia(() => a), 0); return [a, b];
}
test("enlace: entrega todo, en orden y una sola vez aunque se pierdan mensajes", async () => {
  const [a, b] = par(.2), visto = [], ruido = Array.from({ length: 9000 }, (_, i) => (i * 7919) % 10007);
  const fin = new Promise(f => b.escuchar(m => { visto.push(m.k); if (m.k === 0) assert.deepEqual(m.ruido, ruido); if (visto.length === 6) f(); }));
  for (let k = 0; k < 6; k++) a.enviar(k ? { k } : { k, ruido });
  await fin; await new Promise(f => setTimeout(f, 60)); assert.deepEqual(visto, [0, 1, 2, 3, 4, 5]); a.cerrar(); b.cerrar();
});
test("enlace: ignora basura y avisa al cerrar", () => {
  const [a, b] = par(0); for (const x of [null, 3, "x", {}, { i: 1, k: 0, n: 1e9, d: "a" }, { i: 1, k: -1, n: 2, d: "a" }, { q: "1" }]) b.recibir(x);
  let motivo; b.alCerrar = t => motivo = t; b.recibir({ adios: 1 }); assert.match(motivo, /salió/); a.vivo = false;
});
test("vista: el rival nunca recibe mano, trampas, premios, mazo ni azar", () => {
  for (const t of PL) {
    const j = t.crear(), P = M.crear(j, j.mazos[0], j.mazos[1], { semilla: 5 });
    for (let n = 0; n < 120 && P.E.ganador === null; n++) {
      const v = M.vista(P, 1), R = P.E.js[0], texto = JSON.stringify(v);
      assert.equal(v.rng, 0); assert.equal(v.js[0].mazo, R.mazo.length); assert.equal(typeof v.js[0].premios, "number");
      assert.ok([...v.js[0].mano, ...v.js[0].trampas].every(i => i.c === "?"), t.id); assert.equal(v.js[0].mano.length, R.mano.length);
      const Q = M.deVista(j, JSON.parse(texto)); if (M.decide(P) === 1) assert.deepEqual(M.acciones(Q).map(a => JSON.stringify(a)).sort(), M.acciones(P).map(a => JSON.stringify(a)).sort(), t.id);
      assert.equal(M.aplicar(P, IA.elegir(P)) || null, null);
    }
  }
});
