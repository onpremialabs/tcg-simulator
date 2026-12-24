"use strict";
const test = require("node:test"), ok = require("node:assert/strict");
const C = require("../catalogo.js"), M = require("../motor.js"), IA = require("../ia.js"), PL = require("../plantillas.js");

const h = (cuando, efecto, n, objetivo, x) => ({ cuando, efecto, n, objetivo, ...x });
/* Juego mínimo: `cartas` se añaden a una vainilla; la mesa se arma a mano. */
function banco(reglas, cartas = [], fases) {
  const pal = Object.keys(C.REGLAS_PALABRA).filter(Boolean).map(r => ({ id: r, nombre: r, regla: r }));
  const juego = C.normalizar({ reglas: { tamanoMazo: 20, manoInicial: 1, ...reglas }, fases, palabras: pal, cartas: [{ id: "v", nombre: "V", fuerza: 2, vida: 2, coste: 0 }, ...cartas] });
  const P = M.crear(juego, { cartas: { v: 20 } }, { cartas: { v: 20 } }, { semilla: 1, empieza: 0 });
  let u = 1000;
  P.pon = (j, c, z = "mesa", x = {}) => { const i = { uid: ++u, c, modF: 0, temF: 0, dano: 0, agotada: false, mareo: false, barrera: (P.idx[c].palabras || []).includes("barrera"), mudo: false, ...x }; P.E.js[j][z].push(i); return i; };
  P.haz = a => ok.equal(M.aplicar(P, a), "");
  P.combate = () => { P.E.turno = 3; while (M.fase(P).tipo !== "combate") P.haz({ t: "pasar" }); };
  return P;
}
const cri = (id, fuerza, vida, palabras = [], habilidades = []) => ({ id, nombre: id, fuerza, vida, coste: 0, palabras, habilidades });

test("ataque directo: daño simultáneo y criatura que sobrevive queda herida", () => {
  const P = banco({}, [cri("a", 3, 5), cri("b", 2, 3)]), a = P.pon(0, "a"), b = P.pon(1, "b"); P.combate();
  P.haz({ t: "atacar", uid: a.uid, objetivo: b.uid });
  ok.equal(P.E.js[1].mesa.length, 0); ok.equal(M.vidaDe(P, 0, a), 3); ok.equal(P.E.js[1].vida, 20);
});
test("guardián obliga y esquiva lo ignora", () => {
  const P = banco({}, [cri("g", 1, 1, ["guardian"]), cri("e", 1, 1, ["esquiva"])]), a = P.pon(0, "v"), e = P.pon(0, "e"), g = P.pon(1, "g"); P.pon(1, "v"); P.combate();
  ok.deepEqual(M.blancosDe(P, a), [g.uid]); ok.ok(M.blancosDe(P, e).includes("rival"));
  ok.notEqual(M.aplicar(P, { t: "atacar", uid: a.uid, objetivo: "rival" }), "");
});
test("comparación con bloqueo: el excedente bota cartas del mazo", () => {
  const P = banco({ vida: "mazo", combate: "bloqueo", choque: "comparacion", excedente: true }, [cri("a", 5, 1), cri("b", 2, 1)]), a = P.pon(0, "a"), b = P.pon(1, "b"); P.combate();
  const antes = P.E.js[1].mazo.length; P.haz({ t: "atacar", uids: [a.uid] }); ok.equal(M.decide(P), 1);
  P.haz({ t: "bloquear", pares: { [a.uid]: b.uid } });
  ok.equal(P.E.js[1].cementerio.filter(i => i.c === "v").length, 3); ok.ok(antes - P.E.js[1].mazo.length >= 3); ok.ok(P.E.js[0].mesa.includes(a));
});
test("empate de fuerzas destruye a ambas; letal mata aunque pierda", () => {
  for (const [x, y] of [[["p", 3], ["q", 3]], [["p", 5], ["q", 1, ["letal"]]]]) {
    const P = banco({ combate: "bloqueo", choque: "comparacion" }, [cri(x[0], x[1], 1), cri(y[0], y[1], 1, y[2])]), a = P.pon(0, "p"), b = P.pon(1, "q"); P.combate();
    P.haz({ t: "atacar", uids: [a.uid] }); P.haz({ t: "bloquear", pares: { [a.uid]: b.uid } });
    ok.equal(P.E.js[0].mesa.length + P.E.js[1].mesa.length, 0);
  }
});
test("barrera absorbe un golpe, drenar cura, arrollar pasa el sobrante", () => {
  const P = banco({}, [cri("x", 4, 9, ["drenar", "arrollar"]), cri("b", 1, 1, ["barrera"])]), x = P.pon(0, "x"), b = P.pon(1, "b"), c = P.pon(1, "v"); P.E.js[0].vida = 10; P.combate();
  P.haz({ t: "atacar", uid: x.uid, objetivo: b.uid }); ok.ok(P.E.js[1].mesa.includes(b)); ok.equal(b.barrera, false);
  x.agotada = false; P.E.activo = 0; P.E.fase = P.juego.fases.findIndex(f => f.tipo === "combate"); P.E.pendiente = null; const v = P.E.js[1].vida;
  P.haz({ t: "atacar", uid: x.uid, objetivo: c.uid }); ok.equal(P.E.js[1].vida, v - 2); ok.ok(P.E.js[0].vida > 10);
});
test("sin prisa no ataca el turno que entra; quien parte no ataca en el turno 1", () => {
  const P = banco({}, [cri("r", 2, 2, ["prisa"])]), r = P.pon(0, "r", "mano"); P.haz({ t: "jugar", uid: r.uid }); P.haz({ t: "jugar", uid: P.E.js[0].mano[0].uid });
  ok.deepEqual(M.atacantes(P).map(i => i.uid), [r.uid]); P.haz({ t: "pasar" }); ok.equal(P.E.turno, 2);
});
test("recurso por cartas: una por turno y se paga el coste", () => {
  const P = banco({ recurso: "cartas", recursoInicial: 0 }, [{ id: "o", nombre: "O", tipo: "recurso" }, { ...cri("k", 1, 1), coste: 1 }]), o = P.pon(0, "o", "mano"), o2 = P.pon(0, "o", "mano"), k = P.pon(0, "k", "mano");
  ok.notEqual(M.aplicar(P, { t: "jugar", uid: k.uid }), ""); P.haz({ t: "jugar", uid: o.uid }); ok.match(M.aplicar(P, { t: "jugar", uid: o2.uid }), /Ya bajaste/);
  P.haz({ t: "jugar", uid: k.uid }); ok.equal(P.E.js[0].recurso, 0);
});
test("objetivo elegido, inmune no elegible y hechizo sin objetivo no se juega", () => {
  const P = banco({}, [cri("i", 1, 1, ["inmune"]), { id: "s", nombre: "S", tipo: "hechizo", coste: 0, habilidades: [h("al_entrar", "destruir", 0, "criatura_rival")] }]), s = P.pon(0, "s", "mano"); P.pon(1, "i");
  ok.match(M.jugable(P, s), /objetivo/); const v = P.pon(1, "v"); ok.deepEqual(M.objetivosJugar(P, s), [v.uid]);
  P.haz({ t: "jugar", uid: s.uid, objetivo: v.uid }); ok.equal(P.E.js[1].mesa.length, 1);
});
test("continua, silenciar, activada, invocar al morir y devolver", () => {
  const P = banco({}, [{ id: "r", nombre: "R", tipo: "reliquia", coste: 0, habilidades: [h("continua", "potenciar", 2, "todas_propias")] }, cri("m", 1, 1, [], [h("al_morir", "invocar", 2, "", { carta: "v" }), h("activada", "destruir", 0, "si_misma", { coste: 0 })])]);
  P.pon(0, "r", "reliquias"); const m = P.pon(0, "m"); ok.equal(M.fuerza(P, 0, m), 3);
  const Q = M.clonar(P); Q.E.js[0].mesa[0].mudo = true; ok.equal(M.activables(Q, Q.E.js[0].mesa[0]).length, 0);
  P.haz({ t: "activar", uid: m.uid, k: 1 }); ok.equal(P.E.js[0].mesa.length, 2);
});
test("el segundo recibe sus cartas de compensación", () => {
  const P = banco({ manoInicial: 3, extraSegundo: 2 }); ok.deepEqual(P.E.js.map(J => J.mano.length), [3, 5]);
});
test("condición por facción y fases repetidas en el orden que dicta el juego", () => {
  const P = banco({}, [], ["enderezar", "principal", "combate", "principal", "final"].map(tipo => ({ tipo }))); P.E.fase = 1; P.haz({ t: "pasar" }); ok.equal(P.E.fase, 3); P.haz({ t: "pasar" }); ok.equal(P.E.activo, 1);
});
test("mano sobre el límite obliga a descartar", () => {
  const P = banco({ limiteMano: 1 }); P.pon(0, "v", "mano"); P.haz({ t: "pasar" }); ok.equal(P.E.pendiente.t, "descartar"); P.haz({ t: "descartar", uid: P.E.js[0].mano[0].uid }); ok.equal(P.E.activo, 1);
});
test("sin cartas que robar, el daño crece y la partida acaba", () => {
  const P = banco({}); P.E.js.forEach(J => J.mazo = []); let n = 0; while (P.E.ganador === null && n++ < 200) M.aplicar(P, P.E.pendiente ? M.acciones(P)[0] : { t: "pasar" }); ok.ok(P.E.ganador !== null && P.E.turno < 25);
});
test("clonar no toca el original y el azar es reproducible", () => {
  const j = PL.find(p => p.id === "mitos").crear(), P = M.crear(j, ...j.mazos, { semilla: 5 }), foto = JSON.stringify(P.E), Q = M.clonar(P); for (let i = 0; i < 30 && Q.E.ganador === null; i++) M.aplicar(Q, IA.elegir(Q)); ok.equal(JSON.stringify(P.E), foto);
  const f = () => { const R = IA.partida(j, ...j.mazos, { semilla: 9 }).E; return [R.ganador, R.turno, R.log.length]; }; ok.deepEqual(f(), f());
});
test("la IA no usa el contenido de la mano rival", () => {
  const j = PL.find(p => p.id === "mitos").crear(), P = M.crear(j, ...j.mazos, { semilla: 3, empieza: 0 }), Q = M.clonar(P); Q.E.js[1].mano.forEach(i => i.c = "titan"); ok.deepEqual(IA.elegir(P), IA.elegir(Q));
});
test("normalizar acota, descarta lo desconocido y no acepta marcado ni urls", () => {
  const j = C.normalizar({ nombre: 5, reglas: { tamanoMazo: 9999, vida: "x" }, tema: { mesa: "red;}" }, cartas: [{ id: "<b>", nombre: "Z", tipo: "constructor", coste: "3", palabras: ["nada"], habilidades: [{ efecto: "toString" }] }], imagenes: { a: "https://x", b: "data:image/svg+xml;base64,AA" }, mazos: [{ cartas: { __proto__: 1, no: 3 } }] });
  ok.equal(j.reglas.tamanoMazo, 100); ok.equal(j.reglas.vida, "puntos"); ok.equal(j.tema.mesa, "#0b4a50"); ok.equal(j.cartas[0].tipo, "criatura"); ok.equal(j.cartas[0].coste, 3); ok.match(j.cartas[0].id, /^c_/); ok.deepEqual(j.imagenes, {}); ok.deepEqual(j.mazos[0].cartas, {});
  ok.throws(() => C.normalizar(null)); ok.deepEqual(C.normalizar(j), j);
});
test("revisar nombra dónde está el problema", () => {
  const j = C.normalizar({ reglas: { recurso: "cartas" }, fases: [{ tipo: "principal" }] }); const p = C.revisar(j).filter(x => x.grave).map(x => x.donde); ok.ok(p.includes("Fases") && p.includes("Recurso") && p.includes("Cartas"));
});
const poke = () => { const e = (id, x) => ({ id, nombre: id, tipo: "criatura", vida: 60, faccion: "f", ataques: [{ nombre: "A", coste: 1, dano: 30 }], ...x }); return C.normalizar({ facciones: [{ id: "f", nombre: "F" }, { id: "g", nombre: "G" }], reglas: { vida: "premios", premios: 2, recurso: "unidas", combate: "activa", tamanoMazo: 20, manoInicial: 5 }, cartas: [e("b"), e("d", { debil: "f", retirada: 1 }), e("evo", { vida: 100, evolucionaDe: "b" }), { id: "en", nombre: "En", tipo: "recurso", faccion: "f" }] }); };
const mesaPoke = () => { const j = poke(), P = M.crear(j, { cartas: { b: 10, en: 10 } }, { cartas: { d: 10, en: 10 } }, { semilla: 4, empieza: 0 }); let u = 5000; P.haz = a => ok.equal(M.aplicar(P, a), ""); P.da = (j, c) => { const i = { uid: ++u, c, modF: 0, temF: 0, dano: 0 }; P.E.js[j].mano.push(i); return i; }; while (P.E.pendiente) P.haz(M.acciones(P)[0]); return P; };
test("criatura activa: inicio con básica, energía, debilidad doble, premio y relevo", () => {
  const P = mesaPoke(), [A, B] = P.E.js; ok.ok(M.laActiva(P, 0) && M.laActiva(P, 1)); ok.equal(A.premios.length, 2); P.E.turno = 5;
  const e = P.da(0, "en"); ok.deepEqual(M.objetivosJugar(P, e), A.mesa.map(i => i.uid)); P.haz({ t: "jugar", uid: e.uid, objetivo: A.mesa[0].uid }); ok.match(M.jugable(P, P.da(0, "en")), /Ya bajaste/);
  B.mesa.push({ uid: 900, c: "d", modF: 0, temF: 0, dano: 0 }, { uid: 901, c: "d", modF: 0, temF: 0, dano: 0 }); const m = A.mano.length;
  P.haz({ t: "pasar" }); P.haz({ t: "atacar", uid: A.mesa[0].uid, k: 0 }); ok.equal(A.premios.length, 1); ok.equal(A.mano.length, m + 1); ok.deepEqual([P.E.pendiente.t, P.E.pendiente.j], ["promover", 1]); P.haz({ t: "promover", uid: 901 }); ok.equal(M.laActiva(P, 1).uid, 901); ok.equal(P.E.activo, 1);
});
test("evolución conserva daño y energías; retirada paga energía; sin criaturas se pierde", () => {
  const P = mesaPoke(), A = P.E.js[0], x = A.mesa[0]; P.E.turno = 5; x.nueva = false; x.dano = 20; x.energias = [{ uid: 1, c: "en" }]; const ev = P.da(0, "evo"); P.haz({ t: "jugar", uid: ev.uid, objetivo: x.uid }); const y = M.laActiva(P, 0); ok.equal(y.c, "evo"); ok.equal(M.vidaDe(P, 0, y), 80); ok.equal(y.energias.length, 1);
  A.mesa.push({ uid: 902, c: "b", modF: 0, temF: 0, dano: 0 }); P.haz({ t: "retirar", uid: 902 }); ok.equal(M.laActiva(P, 0).uid, 902); ok.equal(y.energias.length, 0); ok.equal(M.puedeRetirar(P), false);
  P.E.js[1].mesa = [P.E.js[1].mesa[0]]; P.E.js[1].mesa[0].dano = 50; M.laActiva(P, 0).energias = [{ uid: 3, c: "en" }]; P.haz({ t: "pasar" }); P.haz({ t: "atacar", uid: 902, k: 0 }); ok.equal(P.E.ganador, 0);
});
const yugi = (x = []) => banco({ choque: "posicion", recurso: "ninguno", directo: "sin_criaturas", puntosVida: 8000, invocaciones: 1, tributos: true, sinCartas: "pierde" }, [{ ...cri("a", 1800, 1000), coste: 4 }, { ...cri("b", 1500, 2000), coste: 4 }, { ...cri("gr", 2500, 2000), coste: 7 }, ...x]);
test("posiciones: ataque contra ataque resta la diferencia y la defensa no daña al dueño", () => {
  let P = yugi(), a = P.pon(0, "a"), b = P.pon(1, "b"); P.combate(); ok.deepEqual(M.blancosDe(P, a), [b.uid]); P.haz({ t: "atacar", uid: a.uid, objetivo: b.uid }); ok.equal(P.E.js[1].vida, 7700); ok.equal(P.E.js[1].mesa.length, 0);
  P = yugi(); a = P.pon(0, "a"); b = P.pon(1, "b", "mesa", { defensa: true }); P.combate(); P.haz({ t: "atacar", uid: a.uid, objetivo: b.uid }); ok.equal(P.E.js[0].vida, 7800); ok.ok(P.E.js[0].mesa.includes(a) && P.E.js[1].mesa.includes(b));
});
test("una invocación por turno y tributos según nivel", () => {
  const P = yugi(), g = P.pon(0, "gr", "mano"), a = P.pon(0, "a", "mano"); ok.match(M.jugable(P, g), /2 tributos/); const x = P.pon(0, "a"), y = P.pon(0, "b"), z = P.pon(0, "b"); ok.notEqual(M.aplicar(P, { t: "jugar", uid: g.uid, tributos: [x.uid] }), ""); P.haz({ t: "jugar", uid: g.uid, tributos: [x.uid, z.uid], defensa: true }); ok.deepEqual(P.E.js[0].mesa.map(i => i.uid), [y.uid, g.uid]); ok.equal(g.defensa, true); ok.match(M.jugable(P, a), /Ya invocaste/);
});
test("trampas: detienen el ataque, destruyen a la invocada y quien no puede robar pierde", () => {
  const T = (id, hs) => ({ id, nombre: id, tipo: "trampa", habilidades: hs }), P = yugi([T("muro", [h("rival_ataca", "detener", 0)]), T("foso", [h("rival_invoca", "destruir", 0, "causante")])]);
  P.pon(1, "muro", "trampas"); P.pon(1, "foso", "trampas"); const n = P.pon(0, "a", "mano"), a = P.pon(0, "a"); P.haz({ t: "jugar", uid: n.uid }); ok.equal(P.E.js[0].mesa.length, 1); P.combate(); P.haz({ t: "atacar", uid: a.uid, objetivo: "rival" }); ok.equal(P.E.js[1].vida, 8000); ok.equal(P.E.js[1].trampas.length, 0);
  const Q = yugi(); Q.E.js[1].mazo = []; Q.haz({ t: "pasar" }); ok.equal(Q.E.ganador, 0);
});
for (const t of PL) test(`plantilla ${t.nombre}: sin problemas y 40 partidas IA contra IA`, () => {
  const j = t.crear(); ok.deepEqual(C.revisar(j), []); const g = [0, 0, 0], tur = [];
  for (let s = 0; s < 40; s++) { const E = IA.partida(j, ...j.mazos, { semilla: s, empieza: s % 2 }).E; g[E.ganador < 0 ? 2 : E.ganador]++; tur.push(E.turno); }
  console.log(`   ${t.nombre}: ${g[0]}-${g[1]}, empates ${g[2]}, turnos ${Math.min(...tur)}-${Math.max(...tur)}`); ok.ok(g[2] < 8);
});
