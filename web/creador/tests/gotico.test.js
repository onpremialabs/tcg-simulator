"use strict";
/* Cartas de Mundo Gótico y su extensión con reglas propias. */
const test = require("node:test"), ok = require("node:assert/strict");
const C = require("../catalogo.js"), M = require("../motor.js"), PL = require("../plantillas.js");
const J = PL.find(t => t.id === "primera").crear(), [YO, EL] = [0, 1];
const id = n => { const c = J.cartas.find(c => c.nombre === n && /^mu/.test(c.id) && !c.pendiente) || J.cartas.find(c => c.nombre === n); ok.ok(c, n); return c.id; };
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
const rico = P => { P.E.js[0].recurso = P.E.js[1].recurso = 9; };
const VA = J.cartas.find(c => c.faccion === "vampiro" && c.tipo === "criatura" && !c.habilidades.length && !c.palabras.length).id;
const LI = J.cartas.find(c => c.faccion === "licantropo" && c.tipo === "criatura" && !c.habilidades.length && !c.palabras.length).id;

test("solo Tótem del Bosque queda pendiente en Mundo Gótico", () => {
  ok.deepEqual(J.cartas.filter(c => c.id.startsWith("mu") && c.pendiente).map(c => c.id), ["mu130"]);
});

test("Vigilia de Armas cierra hechizos y habilidades por el turno", () => {
  const P = mesa(); P.lanza("mu005"); const h = P.pon(YO, "mu016", "mano"); ok.ok(M.jugable(P, h)); P.turno(); const g = P.pon(EL, "mu008", "mano"); rico(P); ok.equal(M.jugable(P, g), "");
});

test("Golems y Eclipse vetan el cementerio; Licantropía y Estigma cambian fuerza y posición", () => {
  const P = mesa(), x = P.pon(EL, conF(5)); P.lanza("mu009", x); sig(P); ok.equal(P.f(x), P.idx[x.c].coste); P.turno(); ok.equal(P.f(x), P.idx[x.c].coste);
  const Q = mesa(), v = Q.pon(EL, conF(2)); v.agotada = true; Q.lanza("mu016", v); sig(Q); ok.equal(Q.E.js[1].mesa[0].agotada, false);
  for (const c of ["mu008", "mu021"]) { const R = mesa(); R.lanza(c); ok.ok(R.E.vedas.some(v => v.j === 1 && v.clase === "cementerio" && v.hasta > 100), c); }
});

test("Arlequín descarta según el daño recibido", () => {
  const P = mesa(); [1, 2, 3].forEach(() => P.pon(EL, conF(1), "mano")); P.E.js[0].golpes = 2; P.lanza("mu011"); sig(P); sig(P); ok.equal(P.E.js[1].mano.length, 1);
});

test("Tumba del Caballero roba de más al final y descarta otras tantas", () => {
  const P = mesa(), mazo = P.mazo(YO); P.lanza("mu028"); while (!(P.E.pendiente && P.E.pendiente.modo === "de_mas")) P.no(); P.di("Robar 2"); let n = 0; while (P.E.pendiente && P.E.pendiente.t === "elegir" && n++ < 5) sig(P); ok.ok(mazo - P.mazo(YO) >= 2);
});

test("armas: Hacha baraja al portador, Guantelete usa el coste y Dagas lo vuelven vampiro", () => {
  let P = mesa(); const x = P.pon(YO, conF(2)); P.arma(x, "mu034"); const mazo = P.mazo(YO); P.lanza("mu017"); sig(P); ok.ok(!P.en(x, YO, "mesa") && !P.en(x, YO, "cementerio")); ok.equal(P.mazo(YO), mazo + 1);
  P = mesa(); const y = P.pon(YO, conF(5)); P.arma(y, "mu035"); ok.equal(P.f(y), P.idx[y.c].coste);
  P = mesa(); const z = P.pon(YO, conF(1)), otro = P.pon(YO, conF(2)); P.lanza("mu039", z); ok.equal(M.acciones(P).length > 0, true); ok.equal(P.E.js[0].mesa[0].fac, "vampiro"); ok.equal(P.E.js[0].mesa[1].fac, undefined);
});

test("Tótem de la Fecundidad da un robo más y el del Vacío solo un Talismán", () => {
  let P = mesa(); P.lanza("mu041"); P.turno(); const mano = P.E.js[1].mano.length, mazo = P.mazo(EL); P.turno(); ok.equal(mazo - P.mazo(EL), 2); ok.ok(mano >= 0);
  P = mesa(); P.lanza("mu042"); P.lanza("mu008"); ok.match(M.jugable(P, P.pon(YO, "mu021", "mano")), /Solo un Talismán/); P.turno(); rico(P); ok.equal(M.jugable(P, P.pon(EL, "mu021", "mano")), "");
});

test("Tótem Último anula las armas este turno", () => {
  const P = mesa(), t = P.pon(YO, "mu048", "reliquias"), y = P.pon(EL, conF(5)); P.arma(y, "mu035"); P.usa(t); ok.equal(P.f(y), 5); P.turno(); ok.equal(P.f(y), P.idx[y.c].coste);
});

test("Guevadan se come un licántropo, Strix necesita compañía y el Vampiro del Desierto sale atacando", () => {
  let P = mesa(); const g = P.pon(YO, "mu057"), l = P.pon(YO, LI); P.usa(g, l); ok.ok(P.en(l, YO, "cementerio")); ok.equal(P.f(g), 4);
  P = mesa(); const s = P.pon(YO, "mu075"); ok.equal(P.ataque(s), false); P.pon(YO, conF(1)); ok.equal(P.ataque(s), true);
  P = mesa(); const d = P.lanza("mu151"); ok.equal(P.ataque(d), true);
});

test("Hiedra Espino, Nosferatu y Xamedhi", () => {
  let P = mesa(); const h = P.pon(YO, "mu076"); P.pon(EL, conF(1), "mano"); P.pon(EL, conF(2), "mano"); const b = P.pon(EL, conF(5)); P.ataca(h); P.bloquea([h, b]); P.paz(); sig(P); ok.equal(P.E.js[1].mano.length, 1);
  P = mesa(); const n = P.pon(YO, "mu083"), v = P.pon(EL, conF(1)); P.ataca(n); if (P.E.pendiente && P.E.pendiente.t !== "guerra") P.bloquea(); P.paz(); sig(P); ok.ok(P.en(v, EL, "cementerio"));
  P = mesa(); const x = P.pon(YO, "mu086"); P.pon(EL, conF(1)); P.ataca(x); if (P.E.pendiente && P.E.pendiente.t !== "guerra") P.bloquea(); P.paz(); while (P.E.activo === 0) P.turno(); P.turno(); ok.equal(P.E.js[0].mesa[0].agotada, true);
});

test("Karl bloquea con su coste", () => {
  const P = mesa(), x = P.pon(YO, conF(2)), k = P.pon(EL, "mu108"); P.pon(YO, "mu016", "mano"); P.ataca(x); P.bloquea([x, k]); ok.equal(P.f(k), P.idx.mu108.coste);
});

test("Tótem Bienaventurado deja bajar un Oro extra desde el turno siguiente", () => {
  const P = mesa(); const oro = J.cartas.find(c => c.tipo === "recurso" && !c.habilidades.length).id; P.lanza("mu131"); const dos = () => { P.E.js[0].turno = 0; P.lanza(oro); P.E.js[0].turno = 0; return M.jugable(P, P.pon(YO, oro, "mano")); };
  ok.ok(dos()); P.turno(); P.turno(); ok.equal(dos(), "");
});

test("Tótem del Viento, de Salamandra y Rúnico", () => {
  let P = mesa(); const a = P.pon(YO, conF(2)), b = P.pon(YO, conF(2)), c = P.pon(YO, conF(3)); P.lanza("mu133", a); if (P.E.pendiente) P.toca(a); ok.deepEqual([P.f(a), P.f(b), P.f(c)], [3, 3, 3]);
  P = mesa(); const x = P.pon(YO, conF(1)), y = P.pon(YO, conF(2)); P.pon(EL, "mu134", "reliquias"); P.ataca(x, y); ok.equal(P.E.pendiente.modo, "diezmo"); P.toca(y); ok.ok(P.en(y, YO, "cementerio")); P.haz({ t: "atacar", uids: [x.uid] });
  P = mesa(); ok.equal(M.manoAbierta(P, 1), false); P.lanza("mu136"); ok.equal(M.manoAbierta(P, 1), true); ok.equal(M.manoAbierta(P, 0), false);
});

test("Ataque Suicida: turno extra y, sin victoria, derrota", () => {
  const P = mesa(); P.lanza("mu139"); P.turno(); ok.equal(P.E.activo, 0); ok.equal(P.E.ganador, null); for (let n = 0; P.E.ganador === null && n < 30; n++) P.haz(P.E.pendiente && P.E.pendiente.t !== "guerra" ? M.acciones(P)[0] : { t: "pasar" }); ok.equal(P.E.ganador, 1);
});

test("Líder de la Jauría, Piromanía y Ermitaño", () => {
  let P = mesa(); const l = P.pon(YO, LI), antes = P.f(l); P.lanza("mu142", l); sig(P); ok.equal(P.f(l), antes + P.idx[l.c].coste); P.turno(); ok.equal(P.f(l), antes);
  P = mesa(); P.E.js[1].mazo.push(P.nueva("mu008"), P.nueva("mu008")); const n = P.mazo(EL); P.lanza("mu143"); P.di(P.idx.mu008.nombre); ok.equal(n - P.mazo(EL), P.E.js[1].cementerio.length); ok.equal(P.E.js[1].mazo.filter(i => i.c === "mu008").length, 0);
  P = mesa(); P.lanza("mu144"); P.di("Otra carta con L"); P.di(P.idx.mu008.nombre); P.turno(); rico(P); ok.match(M.jugable(P, P.pon(EL, "mu008", "mano")), /más copias/); P.turno(); rico(P); ok.ok(M.jugable(P, P.pon(YO, "mu144", "mano")));
});

test("Alas Negras muere al final si no hay otro vampiro", () => {
  for (const [otro, queda] of [[false, false], [true, true]]) { const P = mesa(); if (otro) P.pon(YO, VA); const a = P.pon(YO, "mu148"); P.turno(); ok.equal(P.en(a, YO, "mesa"), queda); }
});

test("Rafaceny limita el ataque a 4 y quita los bloqueos", () => {
  const P = mesa(), x = P.pon(YO, conF(5)), y = P.pon(YO, conF(3)), b = P.pon(EL, conF(1)), r = P.pon(EL, "mu156", "mano"), mazo = P.mazo(EL); P.ataca(x, y); P.bloquea([x, b]); ok.equal(P.E.pendiente.j, 1); P.haz({ t: "jugar", uid: r.uid }); P.paz(); ok.equal(mazo - P.mazo(EL), 4); ok.ok(P.en(b, EL, "mesa"));
});

test("Vlad Tepes recupera solo los vampiros propios del turno", () => {
  const P = mesa(), v = P.pon(YO, VA), o = P.pon(YO, conF(1)), r = P.pon(EL, VA); P.lanza("mu017"); sig(P); ok.ok(P.en(v, YO, "cementerio")); rico(P); P.lanza("mu163"); ok.ok(P.en(v, YO, "mesa")); ok.ok(!P.en(o, YO, "mesa") && !P.en(r, EL, "mesa"));
});
