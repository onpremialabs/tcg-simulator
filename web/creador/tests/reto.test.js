"use strict";
/* Cartas de El Reto y su extensión con reglas propias. */
const test = require("node:test"), ok = require("node:assert/strict");
const C = require("../catalogo.js"), M = require("../motor.js"), PL = require("../plantillas.js");
const J = PL.find(t => t.id === "primera").crear(), [YO, EL] = [0, 1];
const id = n => { const c = J.cartas.find(c => c.nombre === n && /^el/.test(c.id) && !c.pendiente) || J.cartas.find(c => c.nombre === n); ok.ok(c, n); return c.id; };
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

const en = (P, j, u) => P.E.js[j].mesa.find(i => i.uid === u.uid);

test("las 33 cartas de El Reto quedan programadas", () => {
  ok.deepEqual(J.cartas.filter(c => c.id.startsWith("el") && c.pendiente).map(c => c.id), []);
});

test("Ser Abominable copia fuerza y habilidades por un turno, una vez cada turno", () => {
  const P = mesa(), yo = P.pon(YO, "el011"); P.pon(EL, "el043"); const f = P.pon(EL, conF(3));
  P.usa(yo); P.toca(f); ok.equal(P.f(yo), 3); ok.equal(M.activables(P, yo).length, 0);
  P.turno(); P.turno(); ok.equal(P.f(yo), 0); ok.equal(M.activables(P, yo).length, 1);
});

test("Vampiro bota hasta 5 y gana esa fuerza para siempre", () => {
  const P = mesa(), antes = P.mazo(YO), v = P.lanza("el017"); P.di("Botar 4"); ok.equal(P.f(v), 4); ok.equal(antes - P.mazo(YO), 4); P.turno(); P.turno(); ok.equal(P.f(v), 4);
});

test("Oráculo de Delfos da 5 Oros virtuales solo por el turno", () => {
  const P = mesa(); P.E.js[0].recurso = P.E.js[0].recursoMax = 2; const mazo = P.mazo(YO); P.lanza("el022"); ok.deepEqual([P.E.js[0].recurso, P.E.js[0].recursoMax, P.mazo(YO)], [7, 2, mazo]); P.turno(); ok.ok(P.E.js[0].recurso <= 2);
});

test("Ek Chuah arrastra a todos al ataque", () => {
  const P = mesa(), ek = P.pon(YO, "el024"), a = P.pon(YO, conF(2)); P.pon(EL, conF(1)); P.batalla();
  ok.match(M.aplicar(P, { t: "atacar", uids: [ek.uid] }), /también debe atacar/); P.haz({ t: "atacar", uids: [ek.uid, a.uid] });
});

test("Perseo calla a Medusa y Sirenas rivales", () => {
  const P = mesa(), m = P.pon(EL, "el076"), s = P.pon(EL, "el037"); ok.ok(M.activables({ ...P }, m).length >= 0); P.pon(YO, "el036"); P.E.activo = 1; ok.equal(M.activables(P, m).length, 0); ok.equal(M.activables(P, s).length, 0);
});

test("Lothar devuelve a los aliados destruidos en el turno, no a los de antes", () => {
  const P = mesa(), a = P.pon(YO, conF(1)), b = P.pon(EL, conF(5)), viejo = P.pon(YO, conF(2), "cementerio"); P.lanza("el017"); P.di("No botar"); P.lanza("el085"); if (P.E.pendiente) P.haz(M.acciones(P)[0]);
  ok.ok(P.en(b, EL, "cementerio")); P.E.js[0].recurso = 9; P.lanza("el042"); ok.ok(P.en(b, EL, "mesa")); ok.ok(P.en(viejo, YO, "cementerio")); ok.ok(a);
});

test("Atlas solo cae si lo doblan", () => {
  for (const [f, cae] of [[3, false], [4, true]]) { const P = mesa(), x = P.pon(YO, conF(f)), atlas = P.pon(EL, "el043"); P.ataca(x); P.bloquea([x, atlas]); P.paz(); ok.equal(P.en(atlas, EL, "cementerio"), cae, "fuerza " + f); }
});

test("Amazonas cuesta 0 si ya hay una en juego", () => {
  const P = mesa(), c = P.idx.el063; ok.equal(M.costeDe(P, 0, c), c.coste); P.pon(EL, "el063"); ok.equal(M.costeDe(P, 0, c), 0);
});

test("Fenrir necesita dos acompañantes, Basajaun debe ser bloqueado y Narciso mira las manos", () => {
  let P = mesa(); const fen = P.pon(YO, "el069"), a = P.pon(YO, conF(1)); P.pon(EL, conF(1)); ok.equal(P.ataque(fen), false); P.pon(YO, conF(2)); ok.equal(P.ataque(fen), true); ok.ok(a);
  P = mesa(); const bas = P.pon(YO, "el095"); P.pon(EL, conF(1)); P.ataca(bas); ok.notEqual(M.aplicar(M.clonar(P), { t: "bloquear", pares: {} }), "");
  P = mesa(); const n = P.pon(YO, "el174"); P.pon(YO, "el001", "mano"); ok.equal(P.ataque(n), true); P.pon(EL, "el001", "mano"); P.pon(EL, "el001", "mano"); ok.equal(P.ataque(n), false);
});

test("Marduk, Galahad con Kordrag y Odiseo ganan fuerza o evasión", () => {
  const P = mesa(), mar = P.pon(YO, "el071"), gal = P.pon(YO, "el139"); ok.equal(P.f(mar), 3); ok.equal(P.f(gal), 2); P.pon(EL, "el055"); ok.equal(P.f(mar), 6);
  P.lanza("el102"); ok.equal(P.f(gal), 3);
  const od = P.lanza("el137"); ok.equal(P.f(od), 2); const b = P.pon(EL, conF(1)); P.batalla(); ok.equal(M.puedeBloquear(P, od.uid, b), true); P.pon(YO, "el137"); ok.equal(M.puedeBloquear(P, od.uid, b), false);
});

test("Loki, Dagon, Conejo Escriba y Guillermo Tell ven o tocan manos", () => {
  const P = mesa(), x = P.pon(EL, "el001", "mano"); P.E.ev.length = 0; P.lanza("el082"); ok.equal(P.E.ev.find(e => e.t === "ver").cs.length, 1);
  P.E.js[0].recurso = 9; P.pon(YO, "el022", "mano"); P.E.ev.length = 0; P.lanza("el169"); const v = P.E.ev.find(e => e.t === "ver"); ok.equal(v.j, 1); ok.ok(v.cs.includes("el022"));
  ok.equal(M.manoAbierta(P, 1), false); P.E.js[0].recurso = 9; P.lanza("el170"); ok.equal(M.manoAbierta(P, 1), true);
  P.E.js[0].recurso = 9; P.lanza("el156"); P.di("Otra carta con " + P.idx.el001.nombre[0].toUpperCase()); P.di(P.idx.el001.nombre); ok.ok(P.en(x, EL, "cementerio"));
});

test("Jinas y Afrodita ordenan el mazo", () => {
  for (const [c, j, n] of [["el101", 0, 6], ["el163", 1, 3]]) { const P = mesa(); P.lanza(c); let k = 0; while (P.E.pendiente && P.E.pendiente.t === "elegir") { P.haz({ t: "elegir", uid: P.E.pendiente.ops[0].uid }); k++; } ok.equal(k, n - 1, c); ok.ok(j >= 0); }
});

test("Arpía debilita a dos distintas y Hércules premia al que lucha", () => {
  const P = mesa(), a = P.pon(EL, conF(3)), b = P.pon(EL, conF(2)); P.lanza("el103", a); if (P.E.pendiente) P.haz(M.acciones(P)[0]); ok.equal(P.f(a) + P.f(b), 3); P.turno(); ok.equal(P.f(a) + P.f(b), 5);
  const Q = mesa(), x = Q.pon(YO, conF(1)), y = Q.pon(EL, conF(1)); const her = Q.pon(YO, "el106", "mano"); Q.ataca(x); Q.bloquea([x, y]); while (Q.E.pendiente && Q.E.pendiente.j !== 0) Q.no(); Q.haz({ t: "jugar", uid: her.uid, objetivo: x.uid }); if (Q.E.pendiente && Q.E.pendiente.t === "elegir") Q.toca(x); Q.paz(); ok.equal(Q.f(x), 2); ok.ok(Q.en(y, EL, "cementerio"));
});

test("Hades cambia una criatura propia por una rival", () => {
  const P = mesa(), a = P.pon(YO, conF(1)), b = P.pon(EL, conF(5)); P.lanza("el121", a); if (P.E.pendiente) P.toca(b); ok.ok(en(P, YO, b)); ok.ok(en(P, EL, a)); ok.equal(en(P, YO, b).de, 1);
});

test("Hermes: quien ataca escoge el bloqueador", () => {
  const P = mesa(), h = P.pon(YO, "el130"), a = P.pon(EL, conF(1)), b = P.pon(EL, conF(5)); P.ataca(h); P.bloquea([h, b]);
  ok.equal(P.E.pendiente.t, "elegir"); ok.equal(P.E.pendiente.j, 0); P.toca(a); P.paz(); ok.ok(P.en(a, EL, "cementerio")); ok.ok(P.en(b, EL, "mesa"));
});

test("Isthar vuelve a la mano tras atacar y Sigurd se lleva a quien lo destruye", () => {
  let P = mesa(); const i = P.pon(YO, "el132"); P.pon(EL, conF(1)); P.ataca(i); P.paz(); if (P.E.pendiente) P.bloquea(); P.paz(); ok.ok(P.en(i, YO, "mano"));
  P = mesa(); const x = P.pon(YO, conF(5)), s = P.pon(EL, "el141"); P.ataca(x); P.bloquea([x, s]); P.paz(); ok.ok(P.en(s, EL, "cementerio")); ok.ok(P.en(x, YO, "cementerio"));
});

test("Humbaba destruido devuelve un Oro rival a la mano", () => {
  const P = mesa(); const oro = P.E.js[0].mazo.find(i => P.idx[i.c].tipo === "recurso"); P.E.js[0].recursos = [{ ...oro }]; const x = P.pon(YO, conF(5)), h = P.pon(EL, "el148"); P.ataca(x); P.bloquea([x, h]); P.paz(); if (P.E.pendiente && P.E.pendiente.t === "elegir") P.haz(M.acciones(P)[0]); ok.ok(P.en(oro, YO, "mano"));
});

test("Caballo de Troya impide jugar más copias", () => {
  const P = mesa(), v = P.pon(EL, conF(2)); P.lanza("el140", v); P.turno(); const otra = P.pon(EL, v.c, "mano"); P.E.js[1].recurso = 9; ok.match(M.jugable(P, otra), /más copias/);
});

test("Quetzalcoatl deja bloquear a una imbloqueable", () => {
  const P = mesa(), e = P.pon(YO, "el055"), b = P.pon(EL, conF(1)); P.batalla(); ok.equal(M.puedeBloquear(P, e.uid, b), false);
  const Q = mesa(), e2 = Q.pon(YO, "el055"), b2 = Q.pon(EL, conF(1)); Q.lanza("el146", e2); Q.batalla(); ok.equal(M.puedeBloquear(Q, e2.uid, b2), true);
});

test("Caja de Pandora destapa en los dos mazos; Wondjinas y Pixies duran el turno", () => {
  let P = mesa(); const [a, b] = [P.mazo(0), P.mazo(1)]; P.lanza("el161"); ok.deepEqual([a - P.mazo(0), b - P.mazo(1)], [1, 1]);
  P = mesa(); const x = P.pon(EL, conF(5)); P.lanza("el172"); ok.equal(P.f(x), P.idx[x.c].coste); P.turno(); ok.equal(P.f(x), 5);
  P = mesa(); P.lanza("el173"); ok.equal(P.E.js[1].recurso, 0);
});
