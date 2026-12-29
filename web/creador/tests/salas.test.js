"use strict";
/* Salas por internet e intercambio de cartas. */
const test = require("node:test"), ok = require("node:assert/strict");
const R = require("../enlace.js"), T = require("../canje.js"), { broker, enchufe } = require("./broker.js");
const servidores = { a: "ws://uno", b: "ws://dos" };
const sala = async () => {
  const s = broker(), op = { servidores, Socket: enchufe(s) }; let codigo, listo; const hay = new Promise(f => listo = f);
  const anfitrion = R.crearSala(c => { codigo = c; listo(); }, undefined, op); await hay;
  const invitado = await R.entrar(codigo.toLowerCase(), undefined, op);
  return { s, op, codigo, a: await anfitrion, b: invitado };
};
const llega = en => new Promise(f => en.escuchar(f));

test("dos equipos se juntan con el código y se pasan mensajes en los dos sentidos, cifrados", async () => {
  const { s, codigo, a, b } = await sala(); ok.match(codigo, /^A[A-Z0-9]{3}-[A-Z0-9]{4}$/);
  const x = llega(b); a.enviar({ t: "mazo", nombre: "Secreto" }); ok.deepEqual(await x, { t: "mazo", nombre: "Secreto" });
  const y = llega(a); b.enviar({ t: "hola" }); ok.deepEqual(await y, { t: "hola" });
  const trafico = s.visto.map(v => v.tema + v.dato.toString("latin1")).join(""); ok.ok(!trafico.includes("Secreto") && !trafico.toLowerCase().includes(codigo.replace("-", "").toLowerCase()), "el servidor no ve el contenido ni el código");
  a.cerrar(); b.cerrar();
});

test("una tercera persona no entra, y si la otra se desconecta se avisa", async () => {
  const { s, op, codigo, a, b } = await sala();
  await ok.rejects(R.entrar(codigo, undefined, op), /ya tiene dos/);
  const aviso = new Promise(f => a.alCerrar = f);
  b.cerrar(); ok.match(await aviso, /salió|desconectó/);
});

test("un código equivocado y un servidor caído fallan con un mensaje claro", async () => {
  await ok.rejects(R.entrar("zzzz-zzzz", undefined, { servidores, Socket: enchufe(broker()) }), /no es de una sala/);
  const Caido = class { constructor() { setTimeout(() => this.onerror && this.onerror()); } close() { } send() { } };
  await ok.rejects(R.crearSala(() => { }, undefined, { servidores, Socket: Caido }), /No se pudo conectar/);
});

/* Dos tratos conectados entre sí, cada uno con su colección. */
function mesa(colA, colB) {
  const cola = [], lado = (col, anfitrion, otro) => new T.Trato({ anfitrion, enviar: m => cola.push(() => otro().recibir(structuredClone(m))), existe: id => /^c\d$/.test(id), puedo: doy => T.puede(col, doy), aplicar: (d, r) => T.canjear(col, d, r), cambio: () => { } });
  const A = lado(colA, true, () => B), B = lado(colB, false, () => A);
  return { A, B, pasa: () => { while (cola.length) cola.shift()(); } };
}

test("el intercambio mueve las cartas solo cuando los dos aceptan lo mismo", () => {
  const a = { cartas: { c1: 2 } }, b = { cartas: { c2: 1 } }, { A, B, pasa } = mesa(a, b);
  ok.ok(A.ofrecer({ c1: 1 })); ok.ok(B.ofrecer({ c2: 1 })); pasa();
  A.aceptar(); pasa(); ok.deepEqual([a.cartas, b.cartas], [{ c1: 2 }, { c2: 1 }]);
  B.aceptar(); pasa(); ok.deepEqual([a.cartas, b.cartas], [{ c1: 1, c2: 1 }, { c1: 1 }]); ok.deepEqual([A.mia, B.suya], [{}, {}]);
});

test("cambiar la oferta anula lo aceptado, y no se ofrece lo que no se tiene", () => {
  const a = { cartas: { c1: 2 } }, b = { cartas: {} }, { A, B, pasa } = mesa(a, b);
  ok.ok(!A.ofrecer({ c1: 3 })); A.ofrecer({ c1: 1 }); pasa(); B.aceptar(); A.ofrecer({ c1: 2 }); pasa(); A.aceptar(); pasa(); ok.deepEqual(a.cartas, { c1: 2 }, "B aceptó la oferta anterior");
  B.aceptar(); pasa(); ok.deepEqual([a.cartas, b.cartas], [{}, { c1: 2 }], "regalar");
});

test("lo que llega de la otra persona se revisa", () => {
  const e = id => id === "c1";
  for (const malo of [null, [1], { c9: 1 }, { c1: 0 }, { c1: 1.5 }, { c1: 1e9 }, { __proto__x: 1 }]) ok.equal(T.limpia(malo, e), null, JSON.stringify(malo));
  const a = { cartas: { c1: 1 } }, { A } = mesa(a, { cartas: {} }); A.recibir({ t: "hecho", da: { c1: 1 }, recibe: {} }); ok.deepEqual(a.cartas, { c1: 1 }, "el anfitrión no obedece un «hecho»");
});
