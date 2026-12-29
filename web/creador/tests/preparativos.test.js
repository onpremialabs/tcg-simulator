/* Preparativos de Mitos y Leyendas: sorteo, Oro inicial, corte, mano y cambio. */
"use strict";
const test = require("node:test"), ok = require("node:assert/strict");
const C = require("../catalogo.js"), M = require("../motor.js"), IA = require("../ia.js"), PL = require("../plantillas.js");
const J = C.normalizar(PL.find(t => t.id === "primera").crear());
const nueva = (semilla = 3, op = {}) => M.crear(J, J.mazos[0], J.mazos[1], { semilla, preparativos: true, ...op });
const haz = (P, a) => ok.equal(M.aplicar(P, a), "");
const hasta = (P, t) => { for (let n = 0; P.E.pendiente && P.E.pendiente.t !== t && n < 20; n++) haz(P, IA.elegir(P)); };
const total = K => K.mazo.length + K.mano.length + K.recursos.length;

test("se sortea antes de tocar los mazos", () => {
  const P = nueva(); ok.equal(P.E.pendiente.t, "sorteo"); ok.deepEqual(P.E.js.map(K => [K.mano.length, K.recursos.length]), [[0, 0], [0, 0]]);
  ok.deepEqual(M.acciones(P).map(a => a.con), ["dado", "moneda", "piedra", "papel", "tijeras"]);
});

test("cada forma de sortear decide quién empieza, y el empate repite", () => {
  for (const con of ["dado", "moneda"]) { const v = new Set(); for (let s = 1; s < 40; s++) { const P = nueva(s); haz(P, { t: "sorteo", con }); v.add(P.E.primero); } ok.equal(v.size, 2, con); }
  for (const [a, b, gana] of [["piedra", "tijeras", 0], ["papel", "piedra", 0], ["tijeras", "papel", 0], ["piedra", "papel", 1]]) { const P = nueva(); haz(P, { t: "sorteo", con: a }); ok.equal(M.decide(P), 1); ok.equal(M.vista(P, 1).manoSorteo, undefined); haz(P, { t: "sorteo", con: b }); ok.equal(P.E.primero, gana); }
  const P = nueva(); haz(P, { t: "sorteo", con: "papel" }); haz(P, { t: "sorteo", con: "papel" }); ok.deepEqual(P.E.pendiente, { t: "sorteo", j: 0 });
});

test("Oro sin habilidad en la reserva, corte del rival y 8 cartas", () => {
  const P = nueva(5), antes = P.E.js.map(total); haz(P, { t: "sorteo", con: "dado" }); hasta(P, "cortar");
  for (const K of P.E.js) { ok.equal(K.recursos.length, 1); ok.equal(P.idx[K.recursos[0].c].habilidades.length, 0); ok.equal(K.mano.length, 0); }
  const j = M.decide(P), m = P.E.js[1 - j].mazo.map(i => i.uid); haz(P, { t: "cortar", donde: "medio" }); const d = P.E.js[1 - j].mazo.map(i => i.uid); ok.notDeepEqual(d, m); ok.deepEqual([...d].sort(), [...m].sort());
  haz(P, { t: "cortar", donde: "arriba" }); ok.equal(P.E.pendiente.t, "mulligan"); ok.equal(M.decide(P), P.E.primero); ok.deepEqual(P.E.js.map(K => K.mano.length), [8, 8]); ok.deepEqual(P.E.js.map(total), antes);
});

test("el cambio de mano baja de a una carta", () => {
  const P = nueva(9, { empieza: 0 }); hasta(P, "mulligan"); for (const n of [7, 6, 5]) { haz(P, { t: "cambiar" }); ok.equal(P.E.js[0].mano.length, n); }
  haz(P, { t: "mantener" }); haz(P, { t: "mantener" }); ok.equal(P.E.turno, 1);
});

test("con dos Oros sin habilidad distintos, el jugador elige", () => {
  const lisos = J.cartas.filter(c => c.tipo === "recurso" && !c.habilidades.length).slice(0, 2), mazo = { id: "x", nombre: "x", cartas: { ...J.mazos[0].cartas } };
  for (const c of lisos) mazo.cartas[c.id] = 2;
  const P = M.crear(J, mazo, J.mazos[1], { semilla: 2, preparativos: true, empieza: 0 }); ok.equal(P.E.pendiente.t, "oroInicial"); const o = P.E.pendiente.ops.find(o => o.c === lisos[1].id); haz(P, { t: "oroInicial", uid: o.uid }); ok.equal(P.E.js[0].recursos[0].c, lisos[1].id);
});

test("un Oro marcado «Oro Inicial» sirve aunque tenga habilidad", () => {
  const K = C.normalizar(PL.find(t => t.id === "primera").crear()), liso = K.cartas.find(c => c.tipo === "recurso" && !c.habilidades.length), con = K.cartas.find(c => c.id === "co065"); ok.ok(con.habilidades.length && con.palabras.includes("oro_inicial"), "Espada Real de Cofradía es Oro Inicial");
  const mazo = { id: "z", nombre: "z", cartas: { ...K.mazos[0].cartas } }; for (const c of K.cartas) if (c.tipo === "recurso") delete mazo.cartas[c.id]; mazo.cartas[liso.id] = 1; mazo.cartas[con.id] = 1;
  const P = M.crear(K, mazo, K.mazos[1], { semilla: 4, preparativos: true, empieza: 0 }); ok.deepEqual(P.E.pendiente.ops.map(o => o.c).sort(), [liso.id, con.id].sort()); ok.ok(!C.validarMazo(K, mazo).some(e => /sin habilidad/.test(e)));
});

test("sin preparativos (laboratorio) también se empieza con un Oro válido", () => {
  for (let s = 0; s < 60; s++) { const P = M.crear(J, J.mazos[0], J.mazos[1], { semilla: s, empieza: 0 }); for (const K of P.E.js) { const c = P.idx[K.recursos[0].c]; ok.ok(!c.habilidades.length || c.palabras.includes("oro_inicial"), c.nombre); } }
});

test("un mazo sin Oro sin habilidad se avisa, y el armado automático lo incluye", () => {
  const m = { id: "y", nombre: "y", cartas: {} }; ok.ok(C.validarMazo(J, m).some(e => /inicial o sin habilidad/.test(e)));
  const f = J.cartas.find(c => c.tipo === "criatura").faccion, a = C.completarMazo(J, m, [f]); ok.deepEqual(C.validarMazo(J, a), []);
  for (const x of J.mazos) ok.ok(!C.validarMazo(J, x).some(e => /sin habilidad/.test(e)), x.nombre);
});

test("partidas enteras entre dos IA con los preparativos", () => {
  for (let s = 0; s < 30; s++) { const P = nueva(s); for (let n = 0; P.E.ganador === null && n < 4000; n++) haz(P, IA.elegir(P)); ok.notEqual(P.E.ganador, null, "semilla " + s); }
});
