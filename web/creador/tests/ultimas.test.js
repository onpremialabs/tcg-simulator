"use strict";
/* Las últimas seis cartas pendientes de Mitos y Leyendas. */
const test = require("node:test"), ok = require("node:assert/strict");
const C = require("../catalogo.js"), M = require("../motor.js"), PL = require("../plantillas.js");
const J = PL.find(t => t.id === "primera").crear(), [YO, EL] = [0, 1];
const id = n => { const c = J.cartas.find(c => c.nombre === n && /^(mu|co|es)/.test(c.id) && !c.pendiente) || J.cartas.find(c => c.nombre === n); ok.ok(c, n); return c.id; };
const liso = J.cartas.filter(c => c.tipo === "criatura" && !c.habilidades.length && !c.palabras.length && !c.pendiente), conF = f => { const c = liso.find(c => c.fuerza === f); ok.ok(c, "fuerza " + f); return c.id; };

/* Vigilia del jugador 0: mesas vacías, 9 de Oro y manos vacías. Las cartas se nombran por su id o su nombre. */
function mesa() {
  const P = M.crear(J, J.mazos[0], J.mazos[1], { semilla: 4, empieza: 0 }); P.haz = a => ok.equal(M.aplicar(P, a), ""); P.haz({ t: "mantener" }); P.haz({ t: "mantener" }); let u = 5000;
  for (const K of P.E.js) { K.mano = []; K.recurso = K.recursoMax = 9; K.jugadas = 3; }
  P.nueva = c => ({ uid: ++u, c: J.cartas.some(x => x.id === c) ? c : id(c), modF: 0, temF: 0, dano: 0, agotada: false, mareo: false, barrera: false, mudo: false });
  P.pon = (j, c, z = "mesa") => { const i = P.nueva(c); P.E.js[j][z].push(i); return i; }; P.arma = (i, c) => { const a = P.nueva(c); (i.armas ||= []).push(a); return a; };
  P.lanza = (c, objetivo) => { const i = P.pon(P.E.pendiente ? P.E.pendiente.j : P.E.activo, c, "mano"); P.haz({ t: "jugar", uid: i.uid, ...(objetivo ? { objetivo: objetivo.uid } : {}) }); return i; };
  P.usa = (i, objetivo, k) => { const a = M.activables(P, i).find(x => k === undefined || x.k === k); ok.ok(a, "se puede activar"); P.haz({ t: "activar", uid: i.uid, k: a.k, ...(objetivo ? { objetivo: objetivo.uid } : {}) }); };
  P.di = t => { const o = P.E.pendiente.ops.find(o => (o.txt || P.idx[o.c].nombre).toLowerCase().includes(t.toLowerCase())); ok.ok(o, `${t} en ${P.E.pendiente.ops.map(o => o.txt || P.idx[o.c].nombre)}`); P.haz({ t: "elegir", uid: o.uid }); };
  P.toca = i => P.haz({ t: "elegir", uid: i.uid }); P.no = () => P.haz({ t: "pasar" }); P.f = i => M.fuerza(P, M.buscar(P, i.uid).j, i); P.en = (i, j, z) => P.E.js[j][z].some(x => x.uid === i.uid); P.mazo = j => P.E.js[j].mazo.length;
  P.ataque = i => { const Q = M.clonar(P), t = Q.E.turno; while (Q.E.turno === t && M.fase(Q).tipo !== "combate" && !M.aplicar(Q, { t: "pasar" })); return Q.E.turno === t && M.atacantes(Q).some(x => x.uid === i.uid); };
  P.batalla = () => { while (M.fase(P).tipo !== "combate") P.no(); }; P.ataca = (...l) => { P.batalla(); P.haz({ t: "atacar", uids: l.map(i => i.uid) }); }; P.bloquea = (...l) => P.haz({ t: "bloquear", pares: Object.fromEntries(l.map(([a, b]) => [a.uid, b.uid])) });
  P.paz = () => { while (P.E.pendiente && P.E.pendiente.t === "guerra") P.no(); }; P.turno = () => { const t = P.E.turno; for (let n = 0; P.E.turno === t && n < 30; n++) P.haz(P.E.pendiente && P.E.pendiente.t !== "guerra" ? M.acciones(P)[0] : { t: "pasar" }); ok.notEqual(P.E.turno, t); };
  return P;
}

const sig = P => { let n = 0; while (P.E.pendiente && P.E.pendiente.t === "elegir" && n++ < 12) P.haz(M.acciones(P)[0]); };
const LI = J.cartas.find(c => c.faccion === "licantropo" && c.tipo === "criatura" && c.coste > 1).id;

test("no queda ninguna carta de Mitos y Leyendas sin programar", () => ok.deepEqual(J.cartas.filter(c => c.pendiente).map(c => c.id), []));

test("Tótem del Bosque abarata en 1 los Licántropos propios, no los rivales", () => {
  const P = mesa(), c = P.idx[LI]; P.lanza("mu130"); ok.equal(M.costeDe(P, 0, c), c.coste - 1); ok.equal(M.costeDe(P, 1, c), c.coste); ok.equal(M.costeDe(P, 0, P.idx[conF(1)]), P.idx[conF(1)].coste);
});

test("Merlín trae un Caballero del mazo, como dice la carta impresa", () => {
  const P = mesa(), k = J.cartas.find(c => c.faccion === "caballero" && c.tipo === "criatura" && !c.habilidades.length).id, x = P.nueva(k); P.E.js[0].mazo.push(x); P.lanza("co081"); P.di(P.idx[k].nombre); ok.ok(P.en(x, YO, "mesa"));
});

test("Amatsu Mara comparte con su elegido lo que reciba", () => {
  const P = mesa(), r = P.pon(EL, conF(5)), a = P.lanza("es012", r); sig(P); P.lanza("mu009", a); sig(P); ok.equal(P.f(r), P.idx[r.c].coste); ok.equal(P.f(a), P.idx.es012.coste);
  const Q = mesa(), r2 = Q.pon(EL, conF(5)), a2 = Q.lanza("es012", r2); sig(Q); Q.lanza("el054", a2); sig(Q); ok.ok(Q.en(a2, YO, "cementerio")); ok.ok(Q.en(r2, EL, "cementerio"));
});

test("Heng-O guarda cartas que se juegan como de la mano, sin descartarse", () => {
  const P = mesa(), g = [1, 2].map(f => P.pon(YO, conF(f), "mano")), h = P.lanza("es047"); ok.equal(P.E.pendiente.modo, "guardar_bajo"); P.toca(g[0]); P.toca(g[1]);
  ok.equal(P.E.js[0].mano.filter(i => i.bajo === h.uid).length, 2); ok.equal(M.jugable(P, P.E.js[0].mano[0]), ""); P.haz({ t: "jugar", uid: g[0].uid }); ok.ok(P.en(g[0], YO, "mesa"));
  P.E.js[0].recurso = 9; P.lanza("mu017"); sig(P); P.E.js[0].mano.length; ok.ok(P.en(g[1], YO, "cementerio"), "al salir Heng-O se pierde lo guardado");
});

test("Men Shen baraja un Oro rival con habilidad", () => {
  const P = mesa(); P.E.js[1].recursos = []; const o = P.pon(EL, "ir109", "recursos"), liso = P.pon(EL, J.cartas.find(c => c.tipo === "recurso" && !c.habilidades.length).id, "recursos"); P.E.js[1].recursoMax = 2; P.lanza("es056"); sig(P); ok.ok(P.E.js[1].mazo.some(i => i.uid === o.uid)); ok.ok(P.en(liso, EL, "recursos"));
});

test("She Chuan Fa destierra al Aliado rival que cae", () => {
  const P = mesa(), v = P.pon(EL, conF(1)), s = P.pon(YO, "es181", "mano"); ok.match(M.jugable(P, s), /sola/); P.lanza("el020", v); sig(P); ok.ok(P.en(v, EL, "destierro")); ok.ok(!P.en(v, EL, "cementerio")); ok.equal(P.E.js[0].mano.length, 0);
});
