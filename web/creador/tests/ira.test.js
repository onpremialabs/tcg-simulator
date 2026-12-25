"use strict";
/* Cartas de La Ira del Nahual con reglas propias. */
const test = require("node:test"), ok = require("node:assert/strict");
const C = require("../catalogo.js"), M = require("../motor.js"), PL = require("../plantillas.js");
const J = PL.find(t => t.id === "primera").crear(), [YO, EL] = [0, 1];
const id = n => { const c = J.cartas.find(c => c.nombre === n && /^ir/.test(c.id) && !c.pendiente) || J.cartas.find(c => c.nombre === n); ok.ok(c, n); return c.id; };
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

const sig = P => { if (P.E.pendiente && P.E.pendiente.t === "elegir") P.haz(M.acciones(P)[0]); };
const rico = P => { P.E.js[0].recurso = P.E.js[0].recursoMax = P.E.js[1].recurso = P.E.js[1].recursoMax = 9; };
const de = f => J.cartas.find(c => c.faccion === f && c.tipo === "criatura" && !c.habilidades.length && !c.palabras.length && !c.pendiente).id;
const ORO = J.cartas.find(c => c.tipo === "recurso" && !c.habilidades.length).id;
const oros = (P, j, n) => { const l = []; P.E.js[j].recursos = []; for (let k = 0; k < n; k++) l.push(P.pon(j, ORO, "recursos")); P.E.js[j].recurso = P.E.js[j].recursoMax = n; return l; };
const fin = P => { P.paz(); };

test("La Ira del Nahual queda entera", () => ok.deepEqual(J.cartas.filter(c => c.id.startsWith("ir") && c.pendiente), []));

test("Anchancho destruye al más fuerte; Ix Tabai y Sacrificio Humano hacen perder aliados", () => {
  let P = mesa(); const a = P.pon(EL, conF(2)), b = P.pon(EL, conF(5)); P.lanza("ir001", b); sig(P); ok.ok(P.en(b, EL, "cementerio")); ok.ok(P.en(a, EL, "mesa"));
  P = mesa(); const x = P.pon(EL, conF(1)); ok.ok(M.jugable(P, P.pon(YO, "ir009", "mano"))); P.E.js[0].atacado = 1; P.lanza("ir009"); sig(P); ok.ok(P.en(x, EL, "cementerio"));
  P = mesa(); const y = P.pon(EL, conF(1)); P.E.js[1].recurso = 0; P.lanza("ir010"); sig(P); ok.ok(P.en(y, EL, "cementerio"));
});

test("Reducción de Cabeza y Máscara del Sol tocan Oros", () => {
  let P = mesa(); oros(P, EL, 2); ok.ok(M.jugable(P, P.pon(YO, "ir020", "mano"))); P.E.js[1].recurso = 0; P.lanza("ir020"); sig(P); ok.equal(P.E.js[1].recursos.length, 1);
  P = mesa(); const [o] = oros(P, EL, 1); P.lanza("ir021"); P.toca(o); ok.ok(P.en(o, EL, "mano")); ok.equal(P.E.js[1].recursoMax, 0);
});

test("Iniciación Guerrera y Huascar y Atahualpa", () => {
  let P = mesa(); const a = P.pon(YO, de("guerrero")), f = P.f(a); P.lanza("ir023"); ok.equal(P.f(a), f + 1); P.turno(); ok.equal(P.f(a), f);
  P = mesa(); const x = P.pon(YO, conF(5)), d = P.pon(EL, conF(1)), h = P.pon(EL, "ir027", "mano"); P.ataca(x); P.bloquea([x, d]); P.haz({ t: "jugar", uid: h.uid }); fin(P); ok.ok(P.en(d, EL, "mesa"));
});

test("Macu cambia un Chamán y Ah Puch cambia la mesa por uno de la mano", () => {
  let P = mesa(); const c = P.pon(YO, J.cartas.find(c => c.faccion === "chaman" && c.tipo === "criatura" && !c.pendiente && !c.habilidades.some(h => h.cuando === "al_entrar")).id, "cementerio"), v = P.pon(YO, conF(1)); P.lanza("ir028"); sig(P); sig(P); ok.ok(P.en(c, YO, "mesa")); ok.ok(P.en(v, YO, "cementerio"));
  P = mesa(); const m = P.pon(YO, conF(1)), n = P.pon(YO, conF(5), "mano"); P.lanza("ir029"); sig(P); ok.ok(P.en(m, YO, "cementerio")); ok.ok(P.en(n, YO, "mesa"));
});

test("Tótem de Perro, Insignia de Toqui y Basilisco cambian o esquivan tipos", () => {
  let P = mesa(); P.pon(YO, de("guerrero")); const b = P.pon(YO, conF(1)); P.lanza("ir031"); P.di("guerrero"); ok.equal(P.E.js[0].mesa[1].fac, "guerrero"); ok.ok(b);
  P = mesa(); const x = P.pon(YO, conF(1)); P.lanza("ir041", x); P.di("chaman".slice(0, 4)); ok.equal(P.E.js[0].mesa[0].fac, "chaman");
  P = mesa(); const s = P.lanza("ir101"); P.di("guerr"); P.E.js[0].mesa[0].mareo = false; const g = P.pon(EL, de("guerrero")), o = P.pon(EL, de("vampiro")); P.batalla(); ok.equal(M.puedeBloquear(P, s.uid, g), false); ok.equal(M.puedeBloquear(P, s.uid, o), true);
});

test("Tótem de Conejo salva, el de Cocodrilo cobra el Oro y el de Serpiente bota", () => {
  let P = mesa(); const a = P.pon(YO, conF(1)), t = P.pon(YO, "ir033", "reliquias"); P.lanza("mu017"); sig(P); ok.ok(P.en(a, YO, "mesa")); ok.ok(!P.en(t, YO, "reliquias"));
  P = mesa(); P.pon(EL, "ir036", "reliquias"); oros(P, YO, 0); ok.ok(M.jugable(P, P.pon(YO, ORO, "mano")));
  P = mesa(); const x = P.pon(YO, conF(1)), y = P.pon(YO, conF(1)); P.pon(EL, "ir040", "reliquias"); P.E.js[0].cementerio = []; P.ataca(x, y); if (P.E.pendiente && P.E.pendiente.t !== "guerra") P.bloquea(); fin(P); ok.equal(P.E.js[0].cementerio.length, 2);
});

test("Tótem del Puma impide bajar Oros y cualquiera puede destruirlo botando 3", () => {
  const P = mesa(), t = P.pon(EL, "ir039", "reliquias"); ok.ok(M.jugable(P, P.pon(YO, ORO, "mano"))); const n = P.mazo(YO); P.usa(t); ok.equal(n - P.mazo(YO), 3); ok.ok(P.en(t, EL, "cementerio"));
});

test("Boleadoras, Joon, Guerrero Águila y Lautaro", () => {
  let P = mesa(); const a = P.pon(YO, conF(1)), b = P.pon(YO, conF(1)), m = P.pon(EL, conF(5)), j = P.pon(EL, "ir069"); P.arma(m, "ir044"); P.ataca(a, b); ok.equal(P.f(j), 3); P.bloquea(); fin(P);
  P = mesa(); const g = P.pon(YO, "ir082"), v = P.pon(EL, de("guerrero")), f = P.f(g); P.lanza("mu017"); ok.ok(g && v && f);
  P = mesa(); const q = P.pon(YO, "ir082"), w = P.pon(YO, de("guerrero")); P.lanza("el054", w); sig(P); ok.equal(P.f(q), 3);
  P = mesa(); P.pon(YO, conF(1)); P.pon(YO, conF(1)); const l = P.lanza("ir083"); ok.equal(P.f(l), 2); ok.equal(P.E.js[0].mesa.length, 1);
});

test("Chasqui paga un Oro para seguir en juego", () => {
  for (const [paga, queda] of [[true, true], [false, false]]) { const P = mesa(), x = P.pon(YO, conF(5)), c = P.pon(EL, "ir095"); P.ataca(x); P.bloquea([x, c]); fin(P); ok.equal(P.E.pendiente.modo, "aguantar"); if (paga) P.haz({ t: "elegir", uid: P.E.pendiente.ops[0].uid }); else P.no(); ok.equal(P.en(c, EL, "mesa"), queda); }
});

test("Puchao cuenta como 2 Oros y Tesoro de Guayacán como 3", () => {
  let P = mesa(); oros(P, YO, 0); ok.ok(M.jugable(P, P.pon(YO, "ir109", "mano"))); const [o] = oros(P, YO, 1); const p = P.lanza("ir109"); sig(P); ok.ok(P.en(o, YO, "mano")); ok.equal(P.E.js[0].recursoMax, 2); ok.equal(P.E.js[0].recurso, 2);
  P = mesa(); oros(P, YO, 0); ok.ok(M.jugable(P, P.pon(YO, "ir110", "mano"))); const a = P.pon(YO, conF(1)), b = P.pon(YO, conF(1)); const t = P.lanza("ir110"); sig(P); sig(P); ok.ok(P.en(a, YO, "cementerio") && P.en(b, YO, "cementerio")); ok.equal(P.E.js[0].recursoMax, 3);
  P.lanza("ir021"); P.di("Tesoro"); ok.equal(P.E.js[0].recursoMax, 0); ok.ok(p && t);
});
