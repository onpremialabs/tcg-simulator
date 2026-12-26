"use strict";
/* Reglas de La Cofradía y Espíritu de Dragón (leyendas.js), con sus cartas reales. */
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

test("bloqueo múltiple: Cao Cao detiene a dos, Knochen a todas hasta acabar su fuerza y Kunoichi paga la segunda", () => {
  for (const [n, caben, pago] of [["Cao Cao", 2, 0], ["Knochen", 3, 0], ["Kunoichi", 2, 1]]) {
    const P = mesa(), l = [1, 1, 1].map(f => P.pon(YO, conF(f))), b = P.pon(EL, n); P.E.js[1].recurso = 3; P.pon(EL, "co005", "mano"); P.ataca(...l); const pares = {}; let k = 0;
    for (const x of l) if (M.cabe(P, pares, b)) { pares[x.uid] = b.uid; k++; } ok.equal(k, caben, n);
    const mal = M.clonar(P); if (caben < 3) ok.notEqual(M.aplicar(mal, { t: "bloquear", pares: Object.fromEntries(l.map(x => [x.uid, b.uid])) }), "", n);
    P.haz({ t: "bloquear", pares }); ok.equal(P.E.js[1].recurso, 3 - pago, n); const antes = P.mazo(EL); P.paz(); ok.equal(antes - P.mazo(EL), 3 - caben, n); for (const x of l.slice(0, caben)) ok.ok(P.en(x, YO, "cementerio"), n);
  }
});
test("Katanas: Miyamoto Musashi lleva dos y entonces no puede ser bloqueado", () => {
  for (const n of ["Miyamoto Musashi", "Yagyu Jubei"]) {
    const P = mesa(), m = P.pon(YO, n), b = P.pon(EL, conF(1)); P.lanza("es211", m); P.lanza("es211", m); ok.equal(m.armas.length, 2); ok.notEqual(M.jugable(P, P.pon(YO, "es211", "mano")), "");
    P.ataca(m); ok.ok(!P.E.pendiente || P.E.pendiente.t !== "bloquear" || !M.puedeBloquear(P, m.uid, b), n);
  }
});
test("costes: tres Cachorros, próximo licántropo gratis, Yu Huang y vales solo para lo suyo", () => {
  const P = mesa(), l = J.cartas.find(c => c.faccion === "licantropo" && c.coste > 2 && c.tipo === "criatura"); P.pon(YO, "Cachorro"); P.pon(YO, "Cachorro"); ok.equal(M.costeDe(P, 0, l), l.coste); P.pon(YO, "Cachorro"); ok.equal(M.costeDe(P, 0, l), 0); ok.equal(M.costeDe(P, 1, l), l.coste);
  const Q = mesa(); Q.lanza("Hombre Lobo"); ok.equal(M.costeDe(Q, 0, l), 0); ok.notEqual(M.costeDe(Q, 0, Q.idx.es069), 0); Q.lanza(l.id); ok.equal(M.costeDe(Q, 0, l), l.coste);
  const R = mesa(), y = R.idx[id("Yu Huang")]; R.pon(YO, "es034"); R.pon(EL, "es034"); ok.equal(M.costeDe(R, 0, y), Math.max(0, y.coste - 2));
});
test("silencios: Perseo acalla a Medusa, Tui a los Oros y Shuar a una carta nombrada con sus copias", () => {
  const P = mesa(), m = P.pon(YO, "co079"), x = P.pon(EL, conF(2)); ok.equal(M.activables(P, m).length, 1); P.pon(EL, "Perseo"); ok.equal(M.activables(P, m).length, 0); ok.ok(x);
  const Q = mesa(), o = Q.nueva("co065"), c = Q.pon(YO, conF(2)); o.vivo = true; Q.E.js[0].recursos.push(o); ok.equal(Q.f(c), 3); Q.pon(EL, "es199", "reliquias"); ok.equal(Q.f(c), 2);
  const R = mesa(), v = R.pon(EL, "es086"); R.lanza("Shuar"); while (R.E.pendiente) R.di(R.E.pendiente.ops.some(o => o.txt === "Tomoe Gozen") ? "Tomoe Gozen" : "T"); ok.deepEqual(M.habs(R, v), []); ok.deepEqual(M.habs(R, R.pon(YO, "es086")), []);
});
test("copias: Tsao Guojiu toma la habilidad de un Oro y Amaru la fuerza y el poder de un chamán", () => {
  const P = mesa(), o = P.nueva("co065"); o.vivo = true; P.E.js[0].recursos.push(o); const c = P.pon(YO, conF(2)), t = P.lanza("Tsao Guojiu"); if (P.E.pendiente) P.haz(M.acciones(P)[0]); ok.equal(P.f(c), 4); ok.ok(M.habs(P, M.buscar(P, t.uid).i).length);
  const Q = mesa(), h = J.cartas.find(c => c.faccion === "chaman" && c.id.startsWith("ir") && c.fuerza > 1 && c.habilidades.some(h => h.cuando === "activada")), s = Q.pon(EL, h.id), a = Q.lanza("Amaru"); if (Q.E.pendiente) Q.toca(s); const i = M.buscar(Q, a.uid).i; ok.equal(Q.f(i), Q.f(s)); ok.equal(M.habs(Q, i).filter(h => h.cuando === "activada").length > 0, true);
});
test("respuestas: Jujitsu anula salvo que el rival bote dos y Shiro Amakusa cancela una habilidad", () => {
  const P = mesa(); P.pon(EL, "es130", "mano"); const c = P.lanza("es008"); ok.equal(P.E.pendiente.t, "responder"); P.haz({ t: "jugar", uid: P.E.js[1].mano[0].uid }); ok.equal(P.E.pendiente.j, 0); const Q = M.clonar(P), n = P.mazo(YO);
  P.no(); ok.ok(P.en(c, YO, "cementerio")); ok.equal(M.rescate(Q, 0), 2); ok.equal(M.aplicar(Q, { t: "rescatar" }), ""); ok.equal(Q.E.js[0].mazo.length, n - 2); ok.ok(Q.E.js[0].mesa.some(i => i.uid === c.uid));
  const R = mesa(), m = R.pon(YO, "co079"), v = R.pon(EL, "es075"), y = R.pon(EL, conF(1)); R.usa(m, v); ok.deepEqual([R.E.pendiente.t, R.E.pendiente.tipo], ["responder", "habilidad"]); R.haz({ t: "jugar", uid: v.uid }); while (R.E.pendiente) R.haz(R.E.pendiente.t === "elegir" ? { t: "elegir", uid: y.uid } : { t: "pasar" }); ok.ok(R.en(y, EL, "cementerio")); ok.ok(R.E.js[0].mazo.some(i => i.uid === m.uid), "la criatura cancelada vuelve a su mazo");
});
test("respuestas: Niamh se destruye y anula al aliado que entra", () => {
  const P = mesa(), n = P.pon(EL, "Niamh"), c = P.lanza(conF(3)); ok.equal(P.E.pendiente.t, "responder"); P.haz({ t: "jugar", uid: n.uid }); while (P.E.pendiente) P.no(); ok.ok(P.en(n, EL, "cementerio")); ok.ok(P.en(c, YO, "cementerio"));
});
test("elegir: Niten Ichi Ryu, Exorcista y Hattori Hanzo ofrecen sus opciones a quien toca", () => {
  const P = mesa(), a = P.pon(YO, conF(2)), b = P.pon(EL, conF(3)); P.lanza("es150"); ok.equal(P.E.pendiente.j, 0); ok.equal(P.E.pendiente.ops.length, 2); P.di("destruye"); ok.ok(P.en(a, YO, "cementerio") && P.en(b, EL, "cementerio"));
  const Q = mesa(); Q.pon(EL, conF(2), "mano"); const n = Q.mazo(EL); Q.lanza("Exorcista"); ok.equal(Q.E.pendiente.j, 1); Q.di("botas"); ok.equal(Q.mazo(EL), n - 2); ok.equal(Q.E.js[1].mano.length, 1);
  const R = mesa(), m = R.mazo(YO); R.lanza("Hattori Hanzo"); ok.equal(R.E.pendiente.j, 0); R.di("robas 2"); ok.equal(R.mazo(YO), m - 2); ok.equal(R.E.js[0].mano.length, 2);
});
test("ataque con condiciones: compañía, pago en Oro y descarte", () => {
  const P = mesa(), t = P.pon(YO, "Tengu"), a = P.pon(YO, conF(1)), b = P.pon(YO, conF(1)); P.batalla(); ok.notEqual(M.ataqueIlegal(P, [t]), ""); ok.notEqual(M.aplicar(P, { t: "atacar", uids: [t.uid, a.uid] }), ""); P.haz({ t: "atacar", uids: [t.uid, a.uid, b.uid] });
  const Q = mesa(), g = Q.pon(YO, "Tomoe Gozen"); Q.ataca(g); ok.equal(Q.E.js[0].recurso, 7); const R = mesa(), h = R.pon(YO, "Tomoe Gozen"); R.E.js[0].recurso = 1; ok.ok(!R.ataque(h)); R.E.js[0].recurso = 2; ok.ok(R.ataque(h));
  const S = mesa(), n = S.pon(YO, "Niu Wa"); S.pon(YO, conF(1), "mano"); ok.ok(!S.ataque(n)); S.pon(YO, conF(1), "mano"); S.ataca(n); while (S.E.pendiente && S.E.pendiente.t === "elegir") S.haz(M.acciones(S)[0]); ok.equal(S.E.js[0].cementerio.length, 2);
});
test("Linna debe ser bloqueada si se puede", () => {
  const P = mesa(), l = P.pon(YO, "Linna"), b = P.pon(EL, conF(1)); P.ataca(l); ok.deepEqual(M.forzados(P), { [l.uid]: b.uid }); ok.notEqual(M.aplicar(P, { t: "bloquear", pares: {} }), ""); P.bloquea([l, b]);
});
test("vedas: Vikingo, Abominación, Killa y Vigilia de Armas", () => {
  const P = mesa(), m = P.pon(YO, "co079"), v = P.pon(EL, conF(2)); ok.equal(M.jugable(P, P.pon(YO, "co005", "mano")), ""); P.pon(EL, "Vikingo"); ok.notEqual(M.jugable(P, P.E.js[0].mano[0]), ""); ok.ok(v && M.activables(P, m).length); ok.ok(P.ataque(m)); P.pon(EL, "Abominación"); ok.ok(!P.ataque(m));
  const Q = mesa(); Q.E.js[0].jugadas = 0; const o = Q.pon(YO, "el001", "mano"), r = Q.idx[J.cartas.find(c => c.tipo === "recurso").id]; Q.pon(EL, "Killa"); ok.notEqual(M.jugable(Q, Q.pon(YO, r.id, "mano")), ""); ok.ok(o);
  const R = mesa(), x = R.pon(YO, "co079"); R.pon(EL, conF(2)); R.lanza("co051"); ok.equal(M.activables(R, x).length, 0); ok.notEqual(M.jugable(R, R.pon(YO, "co005", "mano")), "");
});
test("salvar: el Tótem de Conejo se ofrece en lugar del aliado", () => {
  const P = mesa(), c = P.pon(YO, conF(2)), t = P.pon(YO, "Tótem de Conejo", "reliquias"); P.lanza("es184"); while (P.E.pendiente && P.E.pendiente.modo !== "salvar") { const o = P.E.pendiente.ops.find(o => o.uid === c.uid); P.haz(o ? { t: "elegir", uid: o.uid } : M.acciones(P)[0]); }
  ok.equal(P.E.pendiente && P.E.pendiente.modo, "salvar"); P.haz(M.acciones(P)[0]); while (P.E.pendiente) P.haz(M.acciones(P)[0]); ok.ok(P.en(c, YO, "mesa")); ok.ok(!P.en(t, YO, "reliquias"));
});
test("trueques: Hades cambia un aliado por otro y Sengen renueva la mano", () => {
  const P = mesa(), a = P.pon(YO, conF(1)), b = P.pon(EL, conF(4)); P.lanza("Hades", b); while (P.E.pendiente) P.haz(M.acciones(P)[0]); ok.ok(P.en(b, YO, "mesa")); ok.ok(P.en(a, EL, "mesa"));
  const Q = mesa(); for (let i = 0; i < 3; i++) Q.pon(YO, conF(1), "mano"); const n = Q.mazo(YO); Q.lanza("Sengen"); for (let k = 0; k < 2; k++) Q.haz(M.acciones(Q)[0]); Q.no(); ok.equal(Q.E.js[0].mano.length, 3); ok.equal(Q.mazo(YO), n);
});
test("fin de turno: Ogro crece si no ataca y Tang Lang castiga el turno sin ataque", () => {
  const P = mesa(), o = P.pon(YO, "Ogro"), f = P.f(o), n = P.mazo(EL); P.lanza("es166"); P.turno(); ok.equal(P.f(o), f + 2); ok.equal(P.mazo(EL), n - 4);
  const Q = mesa(), x = Q.pon(YO, "Ogro"); x.modF = 1; const g = Q.f(x), m = Q.mazo(EL); Q.E.turno = 3; Q.lanza("es166"); const t = Q.E.turno; Q.ataca(x); Q.paz(); if (Q.E.turno === t) Q.turno(); ok.equal(Q.f(x), g); ok.equal(Q.mazo(EL), m - g);
});
test("robo: Tótem de la Fecundidad da una extra y Pa Kua Tai Chi lo impide", () => {
  const n = (...l) => { const P = mesa(); l.forEach(c => P.pon(YO, c, "reliquias")); const a = P.mazo(YO); P.turno(); return a - P.mazo(YO); }; const base = n(); ok.equal(n("co045"), base + 1); ok.equal(n("es194"), 0);
});
test("próxima carta: Tradición Viva la hace gratis e inanulable y Pao Chuan Fa anula el siguiente talismán rival", () => {
  const P = mesa(); P.pon(EL, "es130", "mano"); const c = J.cartas.find(c => c.tipo === "criatura" && c.coste >= 4 && !c.pendiente && !c.habilidades.length); P.lanza("es163"); while (P.E.pendiente) P.no(); const o = P.E.js[0].recurso; P.lanza(c.id); ok.ok(!P.E.pendiente || P.E.pendiente.t !== "responder"); ok.equal(P.E.js[0].recurso, o);
  const Q = mesa(), n = Q.mazo(EL); Q.E.js[0].recurso = 30; Q.lanza("es137"); Q.lanza("es158"); const q = Q.mazo(EL); Q.lanza("es158"); ok.equal(n - q, 4, "Yabusame no puede ser anulado"); ok.equal(q - Q.mazo(EL), 4);
  const R = mesa(), m = R.mazo(EL); R.E.js[0].recurso = 30; R.lanza("es137"); R.lanza("mu019"); ok.equal(R.mazo(EL), m); R.lanza("mu019"); ok.ok(R.mazo(EL) < m);
});
test("sin cementerio y destierro: Tammo exilia los talismanes y Eclipse de Dragón cierra el cementerio rival", () => {
  const P = mesa(); P.pon(YO, "Tammo"); const t = P.lanza("es158"); ok.ok(!P.en(t, YO, "cementerio")); ok.ok(P.E.js[0].destierro.some(i => i.uid === t.uid));
  const Q = mesa(); Q.lanza("Eclipse de Dragón"); Q.pon(EL, conF(2), "cementerio"); Q.turno(); Q.E.js[1].jugadas = 3; Q.E.js[1].recurso = 9; Q.pon(EL, "es101", "cementerio"); Q.E.js[1].mazo = Q.E.js[1].mazo.filter(i => i.c !== "es101"); const k = Q.E.js[1].cementerio.length; Q.lanza("es101"); while (Q.E.pendiente) Q.haz(M.acciones(Q)[0]); ok.equal(Q.E.js[1].cementerio.length, k);
});
test("Lei Kung entra como otro Xian y el Tótem de Perro iguala las razas", () => {
  const P = mesa(), x = P.pon(YO, "Yu Huang"), l = P.lanza("Lei Kung"); if (P.E.pendiente) P.toca(x); ok.equal(M.carta(P, M.buscar(P, l.uid).i).nombre, "Yu Huang");
  const Q = mesa(), a = Q.pon(YO, conF(2)); Q.pon(EL, "es069"); Q.pon(YO, "es069"); Q.lanza("Tótem de Perro"); Q.di("Campe"); ok.equal(M.carta(Q, a).faccion, "campeon"); ok.equal(Q.f(a), 3);
});
test("textos: ninguna habilidad deja huecos y no queda ninguna pendiente", () => {
  for (const c of J.cartas) for (const h of c.habilidades) ok.doesNotMatch(C.textoHabilidad(J, h), /undefined|NaN|\bnull\b/, c.id); ok.equal(J.cartas.filter(c => c.pendiente && /^(co|es)/.test(c.id)).length, 0);
});
