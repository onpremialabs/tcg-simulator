"use strict";
/* Cofradía: la habilidad que vale es la impresa, no la del listado oficial. */
const test = require("node:test"), ok = require("node:assert/strict");
const C = require("../catalogo.js"), M = require("../motor.js"), PL = require("../plantillas.js");
const J = PL.find(t => t.id === "primera").crear(), [YO, EL] = [0, 1];
const id = n => { const c = J.cartas.find(c => c.nombre === n && /^(co|es)/.test(c.id) && !c.pendiente) || J.cartas.find(c => c.nombre === n); ok.ok(c, n); return c.id; };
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

test("cada carta corregida hace lo que dice impreso", () => {
  const de = id => J.cartas.find(c => c.id === id).habilidades.map(h => C.textoHabilidad(J, h)).join(" ");
  for (const [id, dice] of [["co045", /roba 1 más/], ["co047", /cuestan 1 más/], ["co048", /facción/], ["co049", /Descarta 1.*2 de Oro/], ["co096", /arma más/], ["co080", /entra otra criatura.*\+1/], ["co081", /Caballero/], ["co082", /descarta/i]]) ok.match(de(id), dice, id);
});

test("Melusina crece con cada Aliado y Mesalina descarta pagando 2 una vez por turno", () => {
  const P = mesa(), m = P.pon(YO, "co080"), f = P.f(m); P.lanza(conF(1)); ok.equal(P.f(m), f + 1);
  const Q = mesa(), x = Q.pon(YO, "co082"); Q.pon(EL, conF(1), "mano"); Q.pon(EL, conF(1), "mano"); Q.E.js[0].recurso = 9; const n = Q.E.js[1].mano.length; Q.usa(x); ok.equal(Q.E.js[1].mano.length, n - 1); ok.equal(Q.E.js[0].recurso, 7); ok.equal(M.activables(Q, x).length, 0);
});

test("Espíritu de Dragón: Liu Bei devuelve al mazo las 3 cartas de arriba del cementerio", () => {
  const P = mesa(), c = [1, 2, 3, 4, 5].map(f => P.pon(YO, conF(f), "cementerio")), n = P.mazo(YO); P.lanza("es079"); ok.equal(P.mazo(YO) - n, 3);
  ok.deepEqual(P.E.js[0].cementerio.map(i => i.uid), c.slice(0, 2).map(i => i.uid));
});

test("El Reto: Hefesto suma 1 en batalla y Hércules 3 siempre, como imprimen las cartas", () => {
  const P = mesa(), a = P.pon(YO, conF(1)); P.lanza("el106", a); if (P.E.pendiente) P.toca(a); ok.equal(P.f(a), 4);
  const h = id => C.normalizar(require("../plantillas.js").find(t => t.id === "primera").crear()).cartas.find(c => c.id === id).habilidades[0];
  ok.deepEqual([h("el040").n, h("el040").en, h("el106").n, h("el106").en], [1, "batalla", 3, undefined]);
});

test("Mundo Gótico: Tótem de Magma solo potencia a tus vampiros; Calixto y Cachorro con sus números", () => {
  const P = mesa(), mio = P.pon(YO, "mu072"), suyo = P.pon(EL, "mu072"), a = P.f(mio); P.pon(YO, "mu128", "reliquias"); ok.deepEqual([P.f(mio), P.f(suyo)], [a + 1, a]);
  const J = C.normalizar(require("../plantillas.js").find(t => t.id === "primera").crear()), n = id => { const c = J.cartas.find(c => c.id === id); return [c.fuerza, c.coste]; };
  ok.deepEqual([n("mu164"), n("mu165")], [[0, 2], [1, 1]]);
});

test("Gnomos Burlones: su X es destruir un Aliado, sin uno no entran", () => {
  const P = mesa(), g = P.pon(YO, "el020", "mano"); ok.match(M.jugable(P, g), /Aliado en juego/);
  const v = P.pon(EL, conF(1)); ok.equal(M.jugable(P, g), ""); ok.equal(M.aplicar(P, { t: "jugar", uid: g.uid, objetivo: v.uid }), "");
  ok.ok(P.E.js[0].mesa.some(i => i.uid === g.uid)); ok.ok(P.E.js[1].cementerio.some(i => i.uid === v.uid));
});
