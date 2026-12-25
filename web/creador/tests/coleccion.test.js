"use strict";
const test = require("node:test"), assert = require("node:assert"), K = require("../coleccion.js"), PL = require("./juegos.js"), C = require("../catalogo.js");
test("sobre: tamaño del juego, cartas reales y una rara asegurada al final", () => {
  for (const t of PL) { const j = t.crear(), hay = j.cartas.some(c => c.tipo !== "recurso" && c.rareza !== "comun"); for (let n = 0; n < 200; n++) { const s = K.abrirSobre(j).map(i => j.cartas.find(c => c.id === i)); assert.equal(s.length, K.tamano(j)); assert.ok(s.every(Boolean)); if (hay && s.at(-1).edicion !== "Promos") assert.notEqual(s.at(-1).rareza, "comun", t.id); } }
  assert.deepEqual(K.abrirSobre(C.normalizar({ cartas: [], reglas: {} })), []);
});
test("sobre clásico: 7 comunes (2 Energías si las hay), 3 infrecuentes y 1 rara, holográfica una de cada tres", () => {
  const j = PL.find(t => t.id === "pokemon").crear(), de = Object.fromEntries(j.cartas.map(c => [c.id, c])); let r = 5; const azar = () => ((r = (r * 48271) % 2147483647) - 1) / 2147483646; let holo = 0, N = 0; assert.equal(K.tamano(j), 11);
  for (const e of K.ediciones(j).filter(e => e !== "Promos")) { const en = j.cartas.some(c => c.edicion === e && K.rareza(c) === "Energía"); for (let n = 0; n < 300; n++, N++) { const l = K.abrirSobre(j, azar, e), z = l.map(i => K.rareza(de[i])), q = k => z.filter(x => x === k).length; assert.equal(l.length, 11); assert.equal(new Set(l).size, 11, e); assert.ok(l.every(i => de[i].edicion === e)); assert.equal(q("Energía"), en ? 2 : 0, e); assert.equal(q("Común"), en ? 5 : 7, e); assert.equal(q("Infrecuente"), 3); assert.match(z[10], /^Rara/); holo += z[10] === "Rara holográfica"; } }
  assert.ok(Math.abs(holo / N - 1 / 3) < .03, String(holo / N));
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
    for (let n = 1; n <= 60; n++) { K.sumar(c, K.abrirSobre(j, azar, ed)); if (n % 10 && n > 1) continue; const m = { id: "q", nombre: "q", cartas: K.armarMazo(j, c) }; for (const [k, v] of Object.entries(m.cartas)) { const x = j.cartas.find(y => y.id === k); if (x.tipo !== "recurso" || x.da) assert.ok(v <= c.cartas[k], x.nombre); } const e = C.validarMazo(j, m).filter(x => !/^tiene/.test(x) && n > 9); assert.deepEqual(e, [], t.id); listo = !C.validarMazo(j, m).length; }
    assert.ok(listo, t.id); }
});
test("sobre de Mitos y Leyendas: 6 Vasallas, 1 Oro sin habilidad, 3 Cortesanas y 1 Real", () => {
  const j = PL.find(t => t.id === "primera").crear(), de = Object.fromEntries(j.cartas.map(c => [c.id, c])); assert.equal(K.tamano(j), 11);
  for (const e of [...K.ediciones(j), ""]) for (let n = 0; n < 200; n++) { const l = K.abrirSobre(j, Math.random, e), z = l.map(i => K.rareza(de[i])); assert.deepEqual(z, [...Array(6).fill("Vasalla"), "Oro", ...Array(3).fill("Cortesana"), "Real"]); assert.equal(new Set(l).size, 11); assert.equal(new Set(l.filter((_, k) => k !== 6).map(i => de[i].edicion)).size, 1); if (e) assert.equal(de[l[6]].edicion, e.split(":")[0]); assert.ok(!de[l[6]].pendiente && !de[l[6]].habilidades.length); }
});
test("colección ordenada por número, de la primera a la última, y completa", () => {
  for (const id of ["pokemon", "primera"]) { const j = PL.find(t => t.id === id).crear(); assert.equal(K.album(j).length, j.cartas.length); for (const e of K.ediciones(j)) { const n = K.album(j, e).map(K.numero); assert.equal(n.length, j.cartas.filter(c => c.edicion === e).length); assert.ok(n.every((x, i) => x > (i ? n[i - 1] : 0)), e); } }
  const base = K.album(PL.find(t => t.id === "pokemon").crear(), "Base Set"); assert.equal(base.length, 102); assert.equal(base[0].nombre, "Alakazam"); assert.deepEqual(base.map(K.numero), Array.from({ length: 102 }, (_, i) => i + 1));
});
