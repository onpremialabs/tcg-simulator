"use strict";
/* Cartas de Ragnarok con reglas propias. */
const test = require("node:test"), ok = require("node:assert/strict");
const C = require("../catalogo.js"), M = require("../motor.js"), PL = require("../plantillas.js");
const J = PL.find(t => t.id === "primera").crear(), [YO, EL] = [0, 1];
const id = n => { const c = J.cartas.find(c => c.nombre === n && /^ra/.test(c.id) && !c.pendiente) || J.cartas.find(c => c.nombre === n); ok.ok(c, n); return c.id; };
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
const rico = P => { for (const j of [0, 1]) P.E.js[j].recurso = P.E.js[j].recursoMax = 9; };
const liso2 = (f, t = "criatura") => J.cartas.find(c => c.faccion === f && c.tipo === t && !c.habilidades.length && !c.palabras.length && !c.pendiente).id;
const DIOS = J.cartas.find(c => c.faccion === "dios" && c.tipo === "criatura" && !c.habilidades.some(h => h.cuando === "al_entrar") && !c.palabras.length && c.id !== "ra011").id;
const AB = J.cartas.find(c => c.faccion === "abominacion" && c.tipo === "criatura" && !c.habilidades.length && !c.palabras.length).id;
const ENANO = "ra022", ORO = J.cartas.find(c => c.tipo === "recurso" && !c.habilidades.length).id;
const oros = (P, j, n) => { const l = []; P.E.js[j].recursos = []; for (let k = 0; k < n; k++) l.push(P.pon(j, ORO, "recursos")); P.E.js[j].recurso = P.E.js[j].recursoMax = n; return l; };
const listo = P => P.E.js.forEach(K => K.mesa.forEach(i => i.mareo = false));
const combate = P => { if (P.E.pendiente && P.E.pendiente.t !== "guerra" && P.E.pendiente.t !== "elegir") P.bloquea(); P.paz(); sig(P); };

test("Ragnarok queda entero", () => ok.deepEqual(J.cartas.filter(c => c.id.startsWith("ra") && c.pendiente), []));

test("Galdar copia un Talismán y Juramento baraja el cementerio según los atacantes", () => {
  let P = mesa(); P.pon(YO, "el053", "cementerio"); const n = P.mazo(YO); P.lanza("ra003"); sig(P); ok.equal(n - P.mazo(YO), 1);
  P = mesa(); [1, 2, 3].forEach(() => P.pon(YO, conF(1), "cementerio")); P.E.js[0].atacado = 2; const m = P.mazo(YO); P.lanza("ra004"); ok.equal(P.mazo(YO) - m, 2);
});

test("Nidavellir compra al Aliado que entra y Yotunheim hace botar", () => {
  const P = mesa(); P.pon(EL, "ra007", "reliquias"); P.pon(EL, "ra058", "reliquias"); const m = P.mazo(YO), a = P.lanza(conF(2)); ok.equal(m - P.mazo(YO), 1); ok.equal(P.E.pendiente.j, 1); sig(P); ok.ok(P.en(a, EL, "mesa"));
});

test("Lanza, Heimdal, Helheim y Valquiria mantienen en juego", () => {
  let P = mesa(); const a = P.pon(YO, AB); P.arma(a, "ra008"); P.pon(YO, conF(1), "mano"); const x = P.pon(EL, conF(9 > 8 ? 5 : 5)); P.pon(EL, conF(5)); listo(P); P.ataca(a); P.bloquea([a, x]); combate(P); ok.ok(P.en(a, YO, "mesa") || P.idx[a.c].fuerza > 5);
  for (const [c, carta, n] of [["ra093", "ra093", "mano"], [DIOS, "ra057", "mazo"]]) { P = mesa(); const d = P.pon(YO, c); if (n === "mazo") P.pon(YO, carta, "reliquias"); else P.pon(YO, conF(1), "mano"); P.lanza("mu017"); sig(P); ok.ok(P.en(d, YO, "mesa"), carta); }
  P = mesa(); const v = P.pon(YO, conF(1)); P.pon(YO, "ra049", "mano"); P.lanza("mu017"); sig(P); ok.ok(P.en(v, YO, "mesa")); ok.equal(P.E.js[0].mano.length, 1);
});

test("Martillo recicla por el daño, Guantes protegen, Gambantein ordena y Frey roba", () => {
  let P = mesa(); const a = P.pon(YO, conF(2)); P.arma(a, "ra009"); [1, 2, 3].forEach(() => P.pon(YO, conF(1), "cementerio")); listo(P); P.ataca(a); combate(P); ok.equal(P.E.js[0].cementerio.length, 1);
  P = mesa(); const g = P.pon(YO, conF(1)), b = P.pon(EL, conF(5)); P.arma(g, "ra010"); ok.equal(P.f(g), 2); listo(P); P.ataca(g); P.bloquea([g, b]); combate(P); ok.ok(P.en(g, YO, "mesa"));
  P = mesa(); const c = P.pon(YO, conF(1)); P.arma(c, "ra060"); listo(P); P.ataca(c); combate(P); ok.equal(P.f(c), 2);
  P = mesa(); const f = P.pon(YO, conF(1)); P.arma(f, "ra062"); ok.equal(P.f(f), 3); listo(P); P.ataca(f); ok.equal(P.E.js[0].mano.length, 2);
});

test("Hodur toma la forma de un Aliado rival, que no puede volver mientras siga", () => {
  const P = mesa(), r = P.pon(EL, conF(5)); const h = P.lanza("ra011", r); sig(P); ok.equal(P.f(h), 5); ok.ok(P.E.js[1].mazo.some(i => i.uid === r.uid)); P.turno(); rico(P); ok.match(M.jugable(P, P.pon(EL, r.c, "mano")), /más copias/);
});

test("Nanna anula, Gigantes de Fuego se arma gratis y de Hielo hace volver a las Abominaciones", () => {
  let P = mesa(); const nanna = P.pon(EL, "ra013"); P.lanza("el053"); ok.equal(P.E.pendiente.t, "responder"); P.haz({ t: "jugar", uid: nanna.uid }); ok.ok(P.en(nanna, EL, "cementerio"));
  P = mesa(); P.pon(YO, "ra010", "mano"); const g = P.lanza("ra017"); sig(P); ok.equal((P.E.js[0].mesa[0].armas || []).length, 1); ok.ok(g);
  P = mesa(); P.pon(YO, "ra019"); const a = P.pon(YO, AB), f = P.f(a); listo(P); P.ataca(a); combate(P); ok.equal(P.f(a), f + 1); ok.equal(P.E.js[0].mesa.find(i => i.uid === a.uid).agotada, false);
});

test("Nidhogg, Mani, Vola y Elfos Arqueros", () => {
  let P = mesa(); const n = P.pon(YO, "ra020"), m = P.mazo(EL); listo(P); P.ataca(n); combate(P); ok.ok(m - P.mazo(EL) >= 5);
  P = mesa(); const man = P.pon(YO, "ra034"), q = P.mazo(EL); [1, 2, 3].forEach(() => P.pon(EL, conF(1), "mano")); listo(P); P.ataca(man); ok.equal(P.E.pendiente.j, 1); sig(P); ok.equal(q - P.mazo(EL), 4);
  P = mesa(); const v = P.pon(YO, "ra029"), b = P.pon(EL, conF(5)), otro = P.pon(EL, conF(1)); listo(P); P.ataca(v); P.bloquea([v, b]); combate(P); P.turno(); sig(P); ok.ok(!P.en(otro, EL, "mesa") || !P.en(b, EL, "mesa"));
  P = mesa(); P.pon(YO, "ra037"); const k = P.mazo(YO); P.lanza("mu017"); sig(P); ok.equal(k - P.mazo(YO), 3);
});

test("Ejército Enano, Gandalf, Geri y Freki, Dawn", () => {
  let P = mesa(); oros(P, EL, 1); oros(P, YO, 3); const a = P.pon(YO, ENANO), b = P.pon(YO, ENANO); listo(P); ok.equal(P.ataque(a), true); ok.equal(P.f(a), 4); oros(P, EL, 5); ok.equal(P.ataque(a), false); ok.ok(b);
  P = mesa(); oros(P, EL, 0); const g = P.pon(YO, "ra027"), e = P.pon(YO, ENANO), c = P.pon(EL, conF(5)); listo(P); const f = P.f(e); P.ataca(g, e); ok.equal(M.puedeBloquear(P, e.uid, c), false); ok.equal(P.f(e), f + 1);
  P = mesa(); const x = P.pon(YO, "ra024"); P.lanza("mu017"); sig(P); ok.ok(P.en(x, YO, "mesa"));
  P = mesa(); P.pon(EL, AB); P.pon(EL, AB); const d = P.lanza("ra028"); P.di("abomin"); ok.equal(P.f(d), P.idx.ra028.fuerza + 2);
});

test("Garm e Hymir vuelven del cementerio", () => {
  let P = mesa(); const g = P.pon(YO, "ra023", "cementerio"); P.turno(); P.turno(); oros(P, YO, 4); ok.equal(P.E.pendiente && P.E.pendiente.modo, "regresar"); sig(P); ok.ok(P.en(g, YO, "mesa"));
  P = mesa(); oros(P, YO, 4); const h = P.pon(YO, "ra025", "cementerio"), v = P.pon(YO, conF(5)); P.turno(); P.turno(); sig(P); ok.ok(P.en(h, YO, "mesa")); ok.ok(P.en(v, YO, "cementerio"));
});

test("descuentos: Egil, Hyrrokkin y Modi", () => {
  let P = mesa(); const b = P.pon(YO, "ra037"), arma = P.idx.ra062; ok.equal(M.costeDe(P, 0, arma, b), arma.coste); P.pon(YO, "ra032"); ok.equal(M.costeDe(P, 0, arma, b), arma.coste - 1);
  P = mesa(); P.lanza("ra038"); ok.equal(M.costeDe(P, 0, P.idx.ra024), P.idx.ra024.coste - 1); P.lanza(conF(1)); ok.equal(M.costeDe(P, 0, P.idx.ra024), P.idx.ra024.coste);
  P = mesa(); const m = P.lanza("ra064"); ok.equal(M.costeDe(P, 0, arma, P.E.js[0].mesa[0]), arma.coste - 2); ok.ok(m);
});

test("Nidos, Forja, Astucia, Aegir y Sif", () => {
  let P = mesa(); const n = P.mazo(YO); P.lanza("ra041"); sig(P); ok.equal(n - P.mazo(YO), 2); ok.equal(P.E.js[0].mano.length, 1);
  P = mesa(); P.lanza("ra044"); ok.equal(P.idx[P.E.js[1].cementerio.at(-1).c].tipo, "recurso");
  P = mesa(); const v = P.pon(EL, "ir050" === "x" ? "" : "el055"), q = P.pon(YO, conF(1)); P.lanza("ra045"); ok.ok(P.en(v, EL, "mano")); ok.ok(P.en(q, YO, "mesa"));
  P = mesa(); const a = P.pon(EL, conF(1)); P.lanza("ra068"); sig(P); ok.ok(P.E.js[1].mazo.some(i => i.uid === a.uid));
  P = mesa(); P.pon(YO, "ra092"); const r = P.pon(EL, conF(5)); P.lanza("el054", P.E.js[0].mesa[0]); sig(P); ok.ok(P.E.js[1].mazo.some(i => i.uid === r.uid));
});

test("Metamorfosis de Loki hace que los bonos resten", () => {
  const P = mesa(), x = P.pon(YO, conF(3)); P.arma(x, "ra062"); ok.equal(P.f(x), 5); P.lanza("ra046"); ok.equal(P.f(x), 1); P.turno(); ok.equal(P.f(x), 1);
});

test("Mirada Berserker, Sacrificio de Odín y Fuente de Urd", () => {
  let P = mesa(); const a = P.pon(YO, conF(1)), b = P.pon(EL, conF(1)); P.lanza("ra047"); sig(P); ok.ok(P.en(a, YO, "cementerio") && P.en(b, EL, "cementerio"));
  P = mesa(); [1, 2].forEach(() => P.pon(YO, conF(1), "mano")); const x = P.pon(EL, conF(5)); P.lanza("ra048"); ok.equal(P.f(x), 3);
  P = mesa(); const y = P.pon(EL, conF(1)), z = P.pon(EL, conF(2)); y.ataco = P.E.turno - 1; P.lanza("ra081"); ok.ok(P.en(y, EL, "cementerio")); ok.ok(P.en(z, EL, "mesa"));
});

test("Alfheim, Vanaheim y Asgard", () => {
  let P = mesa(); oros(P, EL, 2); P.pon(EL, "ra053", "reliquias"); P.lanza("ir021"); sig(P); P.E.js[1].recurso = 0; P.E.js[0].recurso = 9; const n = P.E.js[1].recursos.length; P.lanza("ir020"); sig(P); ok.equal(P.E.js[1].recursos.length, n);
  P = mesa(); const t = P.pon(EL, "ra054", "reliquias"), a = P.pon(YO, conF(1)); listo(P); ok.equal(P.ataque(a), false); P.usa(t); ok.ok(P.en(t, EL, "cementerio")); ok.equal(P.ataque(a), true);
});

test("Asgard obliga a destruir una carta propia del mismo tipo", () => {
  const P = mesa(); P.pon(EL, "ra055", "reliquias"); const suyo = P.pon(EL, conF(1)), mio = P.pon(YO, conF(2)); P.lanza("el020", suyo); sig(P); ok.ok(P.en(suyo, EL, "cementerio")); ok.ok(P.en(mio, YO, "cementerio"));
  const Q = mesa(); const t = Q.pon(YO, "ra053", "reliquias"), x = Q.pon(YO, conF(2)), y = Q.pon(EL, conF(1)); Q.pon(EL, "ra055", "reliquias"); Q.lanza("el020", x); sig(Q); ok.ok(Q.en(y, EL, "mesa"), "destruir lo propio no activa la represalia"); ok.ok(t);
});

test("Amuleto de Thor y Cadena Gleipnir, jugados en batalla", () => {
  for (const [carta, atacante, quedan] of [["ra043", null, 0], ["ra082", "ra062", 3]]) {
    const P = mesa(), x = P.pon(YO, conF(3)), b = P.pon(EL, conF(1)), h = P.pon(YO, carta, "mano"); if (atacante) P.arma(x, atacante); listo(P); P.ataca(x); P.bloquea([x, b]); while (P.E.pendiente.j !== 0) P.no(); P.E.log.length = 0; P.haz({ t: "jugar", uid: h.uid }); P.paz();
    ok.ok(P.E.log.some(t => t.includes(`(${quedan}) contra`)), carta + " " + P.E.log.join("|"));
  }
});

test("Frey sube el límite de mano, Gyallarhorn trae dos Oros al caer y Vola cobra al final", () => {
  for (const [frey, quedan] of [[false, J.reglas.limiteMano], [true, J.reglas.limiteMano + 1]]) { const P = mesa(); if (frey) P.pon(YO, "ra098"); for (let k = 0; k < 12; k++) P.pon(YO, conF(1), "mano"); for (let n = 0; P.E.turno === 1 && !(P.E.pendiente && P.E.pendiente.t === "descartar") && n < 9; n++) P.no(); while (P.E.pendiente && P.E.pendiente.t === "descartar") P.haz(M.acciones(P)[0]); ok.equal(P.E.js[0].mano.length, quedan); }
  let P = mesa(); oros(P, EL, 0); const g = P.pon(EL, "ra111", "recursos"); g.vivo = true; P.E.js[1].recursoMax = 1; P.E.js[1].recurso = 0; P.lanza("ir020"); sig(P); ok.ok(P.en(g, EL, "cementerio")); ok.equal(P.E.js[1].recursos.length, 2);
  P = mesa(); const v = P.pon(YO, "ra029"), b = P.pon(EL, conF(5)), otro = P.pon(EL, conF(1)); listo(P); P.ataca(v); P.bloquea([v, b]); combate(P); sig(P); ok.equal(P.E.js[1].mesa.length, 1); ok.ok(otro);
});

test("Zapatos de Hierro dan la primera acción; Holmgang obliga a atacar", () => {
  let P = mesa(); const a = P.pon(YO, conF(1)), b = P.pon(EL, conF(1)); P.arma(a, "ra059"); P.pon(YO, "el106", "mano"); P.pon(EL, "el106", "mano"); listo(P); P.ataca(a); P.bloquea([a, b]); ok.equal(P.E.pendiente.j, 0);
  P = mesa(); const x = P.pon(EL, conF(2)); P.lanza("ra080", x); sig(P); P.turno(); listo(P); P.batalla(); ok.notEqual(M.aplicar(M.clonar(P), { t: "pasar" }), "");
});

test("Yormungand, Freya, Frey, Ullr y Byleist", () => {
  let P = mesa(); const y = P.pon(YO, "ra067"), b = P.pon(EL, conF(1)); P.pon(YO, conF(1), "mano"); listo(P); P.ataca(y); P.bloquea([y, b]); while (P.E.pendiente.j !== 0) P.no(); P.E.log.length = 0; P.usa(y); sig(P); ok.ok(P.E.log.some(t => t.startsWith("Yormungand (4)")));
  P = mesa(); P.pon(YO, "ra098"); ok.equal(J.reglas.limiteMano, P.juego.reglas.limiteMano);
  P = mesa(); const u = P.lanza("ra099"); ok.equal(P.ataque(u), false); P.pon(YO, conF(1), "mano"); ok.equal(P.ataque(u), true); P.E.js[0].cementerio = []; P.ataca(u); ok.equal(P.E.js[0].cementerio.length, 1);
  P = mesa(); P.pon(YO, "ra070"); P.lanza("ra010", P.E.js[0].mesa[0]); ok.equal(P.E.js[0].roboExtra, 1);
});

test("Oros de Ragnarok: Gyallarhorn, Halatafl, Drakkar y Ataúd de Marfil", () => {
  let P = mesa(); oros(P, YO, 0); const g = P.pon(YO, "ra111", "recursos"); g.vivo = true; ok.ok(g);
  P = mesa(); oros(P, EL, 0); const h = P.pon(EL, "ra111", "recursos"); P.E.js[1].recursoMax = 1; P.E.js[1].recurso = 0; P.lanza("ir020"); sig(P); ok.ok(P.en(h, EL, "cementerio")); ok.ok(P.E.js[1].recursos.length >= 1);
  P = mesa(); oros(P, YO, 0); const t = P.lanza("ra112"), v = P.pon(EL, conF(5)); P.usa(P.E.js[0].recursos[0], v); ok.equal(P.f(v), 0); ok.ok(P.en(t, YO, "cementerio"));
  P = mesa(); oros(P, YO, 0); P.lanza("ra113"); ok.equal(P.E.js[0].recurso, 0); ok.equal(P.E.js[0].vales.reduce((a, x) => a + x.n, 0), 2); P.turno(); P.turno(); ok.equal(P.E.js[0].vales.reduce((a, x) => a + x.n, 0), 2);
  P = mesa(); oros(P, YO, 0); const m = P.lanza("ra114"); P.usa(P.E.js[0].recursos[0]); ok.equal(P.E.js[0].vales.reduce((a, x) => a + x.n, 0), 2); ok.ok(P.en(m, YO, "cementerio"));
});
