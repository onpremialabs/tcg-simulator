"use strict";
const test = require("node:test"), assert = require("node:assert"), K = require("../coleccion.js"), PL = require("../plantillas.js"), C = require("../catalogo.js");
test("sobre: seis cartas reales, sin recursos y con una rara o épica asegurada", () => {
  for (const t of PL) { const j = t.crear(), hay = j.cartas.some(c => c.tipo !== "recurso" && c.rareza !== "comun"); for (let n = 0; n < 200; n++) { const s = K.abrirSobre(j).map(i => j.cartas.find(c => c.id === i)); assert.equal(s.length, 6); assert.ok(s.every(c => c && c.tipo !== "recurso")); if (hay) assert.notEqual(s[5].rareza, "comun", t.id); } }
  assert.deepEqual(K.abrirSobre(C.normalizar({ cartas: [], reglas: {} })), []);
});
test("sobre: con el tiempo aparecen todas las cartas", () => { let r = 7; const azar = () => ((r = (r * 48271) % 2147483647) - 1) / 2147483646; for (const t of PL) { const j = t.crear(), c = K.leer(null, "a"); for (let n = 0; n < (j.cartas.length > 400 ? 8000 : 900); n++) K.sumar(c, K.abrirSobre(j, azar)); const p = K.progreso(j, c); assert.equal(p.tengo, p.total, t.id); } });
test("colección: un sobre inicial, uno por día nuevo y tolera datos rotos", () => {
  let c = K.leer(null, "d1"); assert.equal(c.sobres, 1); c = K.leer(c, "d1"); assert.equal(c.sobres, 1); c = K.leer(c, "d2"); assert.equal(c.sobres, 2);
  c = K.leer({ sobres: "x", cartas: { a: -1, b: 2, c: "z" } }, "d3"); assert.deepEqual(c.cartas, { b: 2 }); assert.equal(c.sobres, 1); assert.deepEqual(K.sumar(c, ["b", "n", "n"]), ["n"]); assert.equal(c.cartas.n, 2);
});
test("guía: describe las reglas de cada plantilla", () => { for (const t of PL) { const x = JSON.stringify(K.guia(t.crear())); assert.doesNotMatch(x, /undefined|null|NaN/, t.id); } assert.match(JSON.stringify(K.guia(PL.find(t => t.id === "liga").crear())), /premios/); assert.match(JSON.stringify(K.guia(PL.find(t => t.id === "arcano").crear())), /sacrificar/); });
test("mazo con lo de los sobres: respeta lo que se tiene y acaba siendo legal", () => {
  let r = 11; const azar = () => ((r = (r * 48271) % 2147483647) - 1) / 2147483646;
  for (const t of PL) { const j = t.crear(); if (!K.deSobre(j).length) continue; const c = K.leer(null, "a"), ed = K.ediciones(j)[0] || ""; assert.ok(Object.values(K.armarMazo(j, c)).every(n => n > 0)); let listo = 0;
    for (let n = 1; n <= 60; n++) { K.sumar(c, K.abrirSobre(j, azar, ed)); if (n % 10 && n > 1) continue; const m = { id: "q", nombre: "q", cartas: K.armarMazo(j, c) }; for (const [k, v] of Object.entries(m.cartas)) { const x = j.cartas.find(y => y.id === k); if (x.tipo !== "recurso") assert.ok(v <= c.cartas[k], x.nombre); } const e = C.validarMazo(j, m).filter(x => !/^tiene/.test(x) && n > 9); assert.deepEqual(e, [], t.id); listo = !C.validarMazo(j, m).length; }
    assert.ok(listo, t.id); }
});
