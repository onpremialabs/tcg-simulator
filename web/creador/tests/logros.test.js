"use strict";
const test = require("node:test"), assert = require("node:assert"), L = require("../logros.js"), K = require("../coleccion.js"), R = require("../respaldo.js");
const nueva = () => K.leer(null), EDS = ["Base Set", "Jungle", "Promos"];
const juega = (c, gano, op = {}) => L.registrar(c, { gano, ediciones: EDS, azar: () => .99, ...op });
const veces = (c, n, gano, op) => { let r; for (let i = 0; i < n; i++) r = juega(c, gano, op); return r; };

test("ganar da 10.000 monedas y un sobre; perder, 1.000", () => {
  const c = nueva(); let r = juega(c, true);
  assert.equal(c.monedas, 10000); assert.deepEqual(r.sobres, ["Jungle"]); assert.deepEqual(c.inv, { Jungle: 1 });
  r = juega(c, false); assert.equal(c.monedas, 11000); assert.deepEqual(r.sobres, []); assert.equal(c.racha, 0);
});
test("rachas de 3, 5, 10 y 50: cada premio una sola vez", () => {
  const c = nueva(); let r = veces(c, 3, true);
  assert.deepEqual(r.logros.map(l => l.id), ["r3"]); assert.equal(c.monedas, 60000); assert.deepEqual(c.premios, ["mazo"]);
  r = veces(c, 2, true); assert.deepEqual(r.logros.map(l => l.id), ["r5"]); assert.equal(r.sobres.length, 2); assert.equal(c.premios.length, 3);
  juega(c, false); r = veces(c, 5, true); assert.deepEqual(r.logros, []);
  r = veces(c, 5, true); assert.deepEqual(r.logros.map(l => l.id), ["r10"]); assert.equal(c.premios.filter(p => p === "caja").length, 1);
  veces(c, 40, true); assert.ok(c.logros.includes("r50")); assert.ok(c.premios.includes("sobres100"));
});
test("25, 100 y 200 cuentan combates jugados, también los perdidos", () => {
  const c = nueva(); veces(c, 24, false); assert.deepEqual(c.logros, []);
  juega(c, false); assert.deepEqual(c.logros, ["p25"]); assert.equal(c.monedas, 25000 + 250000);
  veces(c, 175, false); assert.deepEqual(c.logros, ["p25", "p100", "p200"]); assert.equal(c.premios.filter(p => p === "coleccion").length, 4);
});
test("Entrenador Pokémon multiplica por 10 las monedas al ganar; en Mitos no hay título", () => {
  const c = nueva(); veces(c, 200, false, { pokemon: true });
  assert.ok(L.entrenador(c, true)); assert.ok(!L.entrenador(c, false));
  const antes = c.monedas, r = juega(c, true, { pokemon: true }); assert.equal(r.monedas, 100000); assert.equal(c.monedas - antes, 100000); assert.equal(r.sobres.length, 1);
});
test("medallas: se ganan a un líder, una por líder, y con cinco se es líder de todos", () => {
  const c = nueva(); c.jugador = "yo";
  const lider = k => ({ jugador: "j" + k, gimnasio: "Gimnasio " + k });
  assert.equal(juega(c, false, { pokemon: true, rival: lider(1) }).medalla, "");
  assert.equal(juega(c, true, { pokemon: true, rival: lider(1) }).medalla, "Gimnasio 1");
  assert.equal(juega(c, true, { pokemon: true, rival: lider(1) }).medalla, ""); assert.equal(c.medallas.length, 1);
  for (let k = 2; k <= 5; k++) juega(c, true, { pokemon: true, rival: lider(k) });
  assert.ok(!L.maestro(c, true), "sin ser Entrenador no basta");
  veces(c, 200, false, { pokemon: true }); assert.ok(L.maestro(c, true)); assert.equal(L.multiplicador(c, true), 20);
  assert.ok(L.puedeRetar(L.ficha(c, true), { maestro: true })); assert.ok(!L.puedeRetar(L.ficha(c, true), { maestro: false }));
});
test("salir sin terminar corta la racha", () => { const c = nueva(); veces(c, 2, true); L.abandonar(c); juega(c, true); assert.deepEqual(c.logros, []); });
test("premios a elección: caja, mazo y colección", () => {
  const c = nueva(); c.premios = ["caja", "mazo", "coleccion"];
  assert.ok(!L.reclamar(c, 0, {})); assert.ok(L.reclamar(c, 0, { edicion: "Jungle" })); assert.equal(c.inv.Jungle, 36);
  assert.ok(L.reclamar(c, 0, { mazo: "m1", cartas: ["a", "a"] })); assert.equal(c.cartas.a, 2); assert.deepEqual(c.mazos, ["m1"]);
  assert.ok(L.reclamar(c, 0, { cartas: ["a", "b"] })); assert.equal(c.cartas.b, 1); assert.deepEqual(c.premios, []);
});
test("la colección conserva logros, premios y medallas al releerla", () => {
  const c = nueva(); veces(c, 5, true); c.gimnasio = "Volcán"; c.medallas.push({ de: "x", gimnasio: "Mar" });
  assert.deepEqual(K.leer(JSON.parse(JSON.stringify(c))), c);
});
test("respaldo: ida y vuelta, y rechaza archivos ajenos", () => {
  const c = nueva(); veces(c, 3, true);
  const r = R.leer(R.crear({ base_pokemon: { col: c, mazos: [{ id: "m1", nombre: "Mío", cartas: { base1_1: 2, x: -1 }, mio: true }] } }, 7));
  assert.deepEqual(r.juegos.base_pokemon.col, c); assert.deepEqual(r.juegos.base_pokemon.mazos[0].cartas, { base1_1: 2 }); assert.equal(r.fecha, 7);
  assert.throws(() => R.leer("hola")); assert.throws(() => R.leer("{}")); assert.ok(R.conAvance(c)); assert.ok(!R.conAvance(nueva()));
});
