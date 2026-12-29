"use strict";
/* Pokémon, de Base Set a Neo Destiny: reglas de la época y cartas reales. */
const test = require("node:test"), ok = require("node:assert/strict");
const C = require("../catalogo.js"), M = require("../motor.js"), IA = require("../ia.js"), Pasos = require("../pasos.js"), PL = require("../plantillas.js"), K = require("../coleccion.js");
const J = PL.find(t => t.id === "pokemon").crear(), porId = Object.fromEntries(J.cartas.map(c => [c.id, c])), base = n => J.cartas.find(c => c.nombre === n && c.edicion === "Base Set").id;

/* Mesa armada: turno 5 del jugador 0, un Pokémon activo por lado y las manos vacías. */
function mesa(a, b) {
  const P = M.crear(J, J.mazos[0], J.mazos[1], { semilla: 4, empieza: 0 }); let u = 5000;
  P.haz = x => ok.equal(M.aplicar(P, x), ""); while (P.E.pendiente) P.haz(M.acciones(P)[0]);
  const nuevo = c => ({ uid: ++u, c, modF: 0, temF: 0, dano: 0, agotada: false, mareo: false, barrera: false, mudo: false });
  P.pon = (j, n, z = "mesa", activa = false) => { const i = nuevo(base(n)); if (activa) i.activa = true; P.E.js[j][z].push(i); return i; };
  P.une = (i, n, q = 1) => { while (q--) (i.energias ||= []).push(nuevo(base(n))); };
  for (const S of P.E.js) { S.mano = []; S.mesa = []; } P.E.turno = 5;
  P.a = P.pon(0, a, "mesa", true); P.b = P.pon(1, b, "mesa", true); P.pon(0, "Chansey"); P.pon(1, "Chansey");
  P.lanza = (n, x = {}) => { const i = P.pon(0, n, "mano"); P.haz({ t: "jugar", uid: i.uid, ...x }); return i; };
  P.combate = () => { while (M.fase(P).tipo !== "combate") P.haz({ t: "pasar" }); };
  P.ataca = k => { P.combate(); P.haz({ t: "atacar", uid: P.a.uid, k }); };
  return P;
}
/* Repite con otra suerte hasta que la moneda salga como se pide. */
const conCara = (cara, f) => { for (let s = 1; s < 60; s++) { const r = f(s); if (r.ev.find(e => e.t === "moneda")?.c === cara || r.ev.some(e => e.t === "moneda" && !!e.c === cara)) return r.P; } ok.fail("la moneda nunca salió así"); };
const vida = (P, j, i) => M.vidaDe(P, j, i);

test("catálogo: 1070 cartas de once expansiones, 53 promos y mazos legales de 60", () => {
  ok.equal(J.cartas.length, 1123); const n = {}; J.cartas.forEach(c => n[c.edicion] = (n[c.edicion] || 0) + 1);
  ok.equal(Object.keys(n).length, 12); ok.equal(n.Promos, 53); ok.equal(n["Base Set"], 102); ok.ok(n["Neo Destiny"] > 100); ok.equal(J.mazos.length, 29);
  for (const m of J.mazos) ok.deepEqual(C.validarMazo(J, m), [], m.nombre);
  ok.deepEqual(C.normalizar(J), C.normalizar(C.normalizar(J)));
});
test("galería: cada carta tiene su imagen", () => {
  const fs = require("fs"), dir = require("path").join(__dirname, "../cartas/pokemon"); for (const d of fs.readdirSync(dir, { withFileTypes: true })) if (d.isDirectory()) for (const f of fs.readdirSync(dir + "/" + d.name)) if (f.startsWith("imagenes_")) require(dir + "/" + d.name + "/" + f);
  ok.deepEqual(J.cartas.filter(c => !/^data:image\/webp;base64,/.test(Galeria[c.imagen] || "")).map(c => c.id), []);
});
test("lo que no se ejecuta lo dice y no se puede usar", () => {
  for (const c of J.cartas) for (const a of c.ataques) { ok.ok(!(a.x && a.pasos.length), c.id); const t = Pasos.textoAtaque(J, a); ok.ok(!/undefined|\[object|NaN/.test(t), c.id + " " + t); }
  const P = mesa("Gastly", "Chansey"); P.une(P.a, "Psychic Energy", 2); P.combate(); const a = porId[P.a.c].ataques[1]; a.x = "Texto que el motor no entiende."; const l = M.ataquesDe(P, P.a); delete a.x; ok.equal(l[0].puede, true); ok.equal(l[1].puede, false); ok.match(l[1].no, /aún no se ejecuta/);
});
test("mazo: cuatro por nombre entre expansiones y energía básica sin límite", () => {
  const l = J.cartas.filter(c => c.nombre === "Pikachu"); ok.ok(l.length > 1); const m = { cartas: { [l[0].id]: 3, [l[1].id]: 2, [base("Fire Energy")]: 55 } };
  ok.match(C.validarMazo(J, m).join(), /Pikachu/); ok.doesNotMatch(C.validarMazo(J, m).join(), /Fire Energy/); m.cartas[l[1].id] = 1; ok.equal(C.caben(J, m, l[0]), 0); ok.equal(C.caben(J, m, porId[base("Fire Energy")]), Infinity);
});
test("crear mazo por tipo: siempre legal y con Pokémon del tipo", () => {
  for (const f of J.facciones.map(f => f.id)) { const m = C.completarMazo(J, { id: "q", nombre: "q", cartas: {} }, [f]); ok.deepEqual(C.validarMazo(J, m), [], f); ok.ok(Object.keys(m.cartas).filter(k => porId[k].tipo === "criatura" && porId[k].faccion === f).length >= 2, f); }
});
test("sobres: cada expansión da los suyos", () => { for (const e of K.ediciones(J)) { const s = K.abrirSobre(J, Math.random, e); ok.equal(s.length, K.tamano(J)); ok.ok(s.every(i => porId[i].edicion === e)); } });

test("los ataques piden Energía de su tipo", () => {
  const P = mesa("Pikachu", "Chansey"); P.une(P.a, "Fire Energy", 2); P.combate(); ok.deepEqual(M.ataquesDe(P, P.a).map(a => a.puede), [true, false]);
  P.a.energias.pop(); P.une(P.a, "Lightning Energy"); ok.deepEqual(M.ataquesDe(P, P.a).map(a => a.puede), [true, true]);
});
test("debilidad dobla y resistencia resta 30", () => {
  let P = mesa("Hitmonchan", "Pikachu"); P.une(P.a, "Fighting Energy"); const v = vida(P, 1, P.b); ok.equal(v, 40); P.ataca(0); ok.ok(!P.E.js[1].mesa.includes(P.b), "20 x 2 lo deja KO"); 
  P = mesa("Hitmonchan", "Charizard"); P.une(P.a, "Fighting Energy", 3); P.ataca(1); ok.equal(vida(P, 1, P.b), 110);
});
test("KO: toma un premio y el rival elige quién sale", () => {
  const P = mesa("Hitmonchan", "Pikachu"); P.une(P.a, "Fighting Energy"); P.pon(1, "Charmander"); const n = P.E.js[0].premios.length, m = P.E.js[0].mano.length; P.ataca(0);
  ok.equal(P.E.js[0].premios.length, n - 1); ok.equal(P.E.js[0].mano.length, m + 1); ok.equal(P.E.pendiente.t, "promover"); ok.equal(M.decide(P), 1);
});
test("una Energía por turno; Double Colorless vale dos", () => {
  const P = mesa("Pikachu", "Chansey"); P.lanza("Double Colorless Energy", { objetivo: P.a.uid }); const e = P.pon(0, "Lightning Energy", "mano"); ok.ok(M.jugable(P, e)); P.combate(); ok.equal(M.ataquesDe(P, P.a)[0].puede, true);
});
test("evoluciona por nombre, conserva daño y Energía y cura estados", () => {
  const P = mesa("Charmander", "Chansey"); P.une(P.a, "Fire Energy", 2); P.a.dano = 20; P.a.est = { s: "dormido" }; const c = P.pon(0, "Charmeleon", "mano"); P.haz({ t: "jugar", uid: c.uid, objetivo: P.a.uid });
  const x = M.laActiva(P, 0); ok.equal(M.carta(P, x).nombre, "Charmeleon"); ok.equal(vida(P, 0, x), 60); ok.equal(x.energias.length, 2); ok.ok(!x.est || !x.est.s);
});
test("retirarse descarta Energía y solo si alcanza", () => {
  const P = mesa("Charmander", "Chansey"); ok.equal(M.puedeRetirar(P), false); P.une(P.a, "Fire Energy", 2); ok.equal(M.puedeRetirar(P), true); const o = P.E.js[0].mesa[1]; P.haz({ t: "retirar", uid: o.uid }); ok.equal(M.laActiva(P, 0).uid, o.uid); ok.equal(P.a.energias.length, 1);
});
test("dormido y paralizado ni atacan ni se retiran", () => {
  for (const s of ["dormido", "paralizado"]) { const P = mesa("Charmander", "Chansey"); P.une(P.a, "Fire Energy", 2); P.a.est = { s }; ok.equal(M.puedeRetirar(P), false, s); P.a.est = { s }; ok.ok(!M.ataquesDe(P, P.a).some(a => a.puede), s); }
});
test("veneno: 10 entre turnos hasta que se cure o vaya a la banca", () => {
  const P = mesa("Charmander", "Chansey"); P.b.est = { v: 10 }; const v = vida(P, 1, P.b); while (P.E.activo === 0) P.haz({ t: "pasar" }); ok.equal(vida(P, 1, P.b), v - 10);
});
test("la moneda decide: Poison Sting envenena con cara y con cruz no", () => {
  for (const cara of [true, false]) { const P = conCara(cara, s => { const P = mesa("Weedle", "Chansey"); P.une(P.a, "Grass Energy"); P.combate(); P.E.rng = s * 7919; P.E.ev.length = 0; P.haz({ t: "atacar", uid: P.a.uid, k: 0 }); return { P, ev: [...P.E.ev] }; }); ok.equal(!!(P.b.est && P.b.est.v), cara); }
});
test("entrenadores: Bill, Professor Oak y Potion", () => {
  let P = mesa("Charmander", "Chansey"); P.lanza("Bill"); ok.equal(P.E.js[0].mano.length, 2); P.lanza("Professor Oak"); ok.equal(P.E.js[0].mano.length, 7); ok.ok(P.E.js[0].cementerio.length >= 4);
  P = mesa("Charmander", "Chansey"); P.a.dano = 30; P.lanza("Potion"); if (P.E.pendiente) { ok.equal(P.E.pendiente.modo, "paso"); P.haz({ t: "elegir", uid: P.a.uid }); } ok.equal(vida(P, 0, P.a), 40);
});
test("Computer Search: descarta dos, elige del mazo y el rival no ve las opciones", () => {
  const P = mesa("Charmander", "Chansey"); for (const n of ["Potion", "Switch", "Bill"]) P.pon(0, n, "mano"); P.lanza("Computer Search"); let n = 0, visto = false;
  while (P.E.pendiente && n++ < 9) { const v = M.vista(P, 1); JSON.parse(JSON.stringify(v)); if (P.E.pendiente.ops.length > 5) { visto = true; ok.ok(!v.pendiente.ops || !v.pendiente.ops.some(o => porId[o.c])); } P.haz({ t: "elegir", uid: P.E.pendiente.ops[0].uid }); }
  ok.ok(visto); ok.equal(P.E.js[0].mano.length, 2);
});
test("poder Rain Dance: une Agua de la mano sin gastar la Energía del turno", () => {
  const P = mesa("Blastoise", "Chansey"); for (let i = 0; i < 3; i++) P.pon(0, "Water Energy", "mano");
  for (let v = 0; v < 2; v++) { P.haz({ t: "activar", uid: P.a.uid, k: M.activables(P, P.a)[0].k }); for (let n = 0; P.E.pendiente && n < 5; n++) { const o = P.E.pendiente.ops; P.haz({ t: "elegir", uid: (o.find(x => x.uid === P.a.uid) || o[0]).uid }); } }
  ok.equal(P.a.energias.length, 2); ok.equal(M.jugable(P, P.E.js[0].mano[0]), "");
});
test("pierde quien no puede robar", () => { const P = mesa("Charmander", "Chansey"); P.E.js[1].mazo = []; while (P.E.activo === 0 && P.E.ganador === null) P.haz({ t: "pasar" }); ok.equal(P.E.ganador, 0); });

test("con la moneda al final: moneda con todo boca abajo, volteo y después el robo", () => {
  const F = C.normalizar({ ...J, reglas: { ...J.reglas, monedaInicio: false } }), P = M.crear(F, F.mazos[0], F.mazos[1], { semilla: 11, empieza: 1 }), haz = () => ok.equal(M.aplicar(P, M.acciones(P)[0]), ""), tapada = () => ok.ok([0, 1].every(j => M.vista(P, j).js[1 - j].mesa.every(i => i.c === "?"))); let bancas = 0;
  while (P.E.pendiente.t !== "moneda") { const p = P.E.pendiente; ok.equal(M.vista(P, 1 - p.j).primero, 0); tapada(); if (p.t === "banca" && M.acciones(P)[0].t === "banca") bancas++; haz(); }
  ok.ok(bancas > 0); ok.deepEqual(P.E.js.map(K => K.premios.length), [6, 6]); ok.ok(!P.E.log.some(t => /empieza/.test(t))); ok.equal(M.vista(P, 0).primero, 0); tapada(); const m = P.E.js.map(K => [K.mazo.length, K.mano.length]), igual = () => ok.deepEqual(P.E.js.map(K => [K.mazo.length, K.mano.length]), m);
  ok.notEqual(M.aplicar(P, { t: "pasar" }), ""); haz(); ok.equal(P.E.pendiente.t, "voltear"); ok.equal(M.vista(P, 0).primero, 1); tapada(); igual(); haz(); ok.equal(P.E.pendiente.t, "empezar"); ok.ok(M.vista(P, 0).js[1].mesa.every(i => i.c !== "?")); igual(); ok.equal(P.E.turno, 0);
  haz(); ok.equal(P.E.turno, 1); ok.equal(P.E.activo, 1); ok.deepEqual(P.E.js.map(K => K.mazo.length), [m[0][0], m[1][0] - 1]);
});
test("inicio: 8 cartas, 6 premios, activo y banca boca abajo, moneda, elección, volteo y robo", () => {
  const caras = [0, 0]; for (let s = 1; s <= 40; s++) for (const primero of [true, false]) {
    const P = M.crear(J, J.mazos[0], J.mazos[1], { semilla: s }), haz = a => ok.equal(M.aplicar(P, a || M.acciones(P)[0]), ""), orden = [], tapada = () => ok.ok([0, 1].every(j => M.vista(P, j).js[1 - j].mesa.every(i => i.c === "?")));
    ok.ok(P.E.js.every(K => K.mano.length === 8 && K.premios.length === 6 && K.mazo.length === 46));
    while (P.E.pendiente.t !== "moneda") { orden.push(P.E.pendiente.t); tapada(); haz(); } ok.ok(orden.filter(t => t === "inicial").length === 2);
    haz(); const g = P.E.pendiente.j; caras[g]++; ok.equal(P.E.pendiente.t, "orden"); tapada(); haz({ t: "orden", primero }); ok.equal(P.E.pendiente.t, "voltear"); tapada(); const e = primero ? g : 1 - g, m = P.E.js.map(K => K.mazo.length);
    haz(); ok.equal(P.E.pendiente.t, "empezar"); haz(); ok.equal(P.E.activo, e); ok.equal(P.E.turno, 1); ok.equal(P.E.js[e].mazo.length, m[e] - 1); ok.equal(P.E.js[1 - e].mazo.length, m[1 - e]);
  } ok.ok(caras[0] > 20 && caras[1] > 20);
});
test("moneda al principio: quien gana elige y recién entonces se reparte", () => {
  const F = C.normalizar({ ...J, reglas: { ...J.reglas, monedaInicio: true } }), caras = [0, 0]; for (let s = 1; s <= 40; s++) for (const primero of [true, false]) {
    const P = M.crear(F, F.mazos[0], F.mazos[1], { semilla: s }), haz = a => ok.equal(M.aplicar(P, a || M.acciones(P)[0]), "");
    ok.equal(P.E.pendiente.t, "moneda"); ok.ok(P.E.js.every(K => K.mazo.length === 60 && !K.mano.length && !K.premios.length)); haz(); const g = P.E.pendiente.j; caras[g]++; ok.equal(P.E.pendiente.t, "orden"); ok.notEqual(M.aplicar(P, { t: "orden" }), ""); ok.ok(P.E.js.every(K => K.mazo.length === 60));
    haz({ t: "orden", primero }); const e = primero ? g : 1 - g; ok.equal(M.vista(P, 0).primero, e); ok.ok(P.E.js.every(K => K.mano.length === 8 && K.premios.length === 6 && K.mazo.length === 46)); while (P.E.pendiente.t !== "voltear") { ok.ok(M.vista(P, 0).js[1].mesa.every(i => i.c === "?")); ok.notEqual(P.E.pendiente.t, "moneda"); haz(); }
    const m = P.E.js.map(K => K.mazo.length); haz(); ok.equal(P.E.pendiente.t, "empezar"); haz(); ok.equal(P.E.activo, e); ok.equal(P.E.js[e].mazo.length, m[e] - 1); ok.equal(P.E.js[1 - e].mazo.length, m[1 - e]);
  } ok.ok(caras[0] > 20 && caras[1] > 20);
});
test("el reparto se cuenta: manos sin básicos enseñadas y nada de la mano que se queda", () => {
  let con = 0; for (let s = 1; s < 120; s++) {
    const P = M.crear(J, J.mazos[3], J.mazos[5], { semilla: s, empieza: 0 }), e = P.E.ev.find(x => x.t === "reparte"); ok.deepEqual(e.manos, [8, 8]); ok.deepEqual(e.repite.map(l => l.length), P.E.js.map(K => K.cambios)); con += e.repite.flat().length;
    for (const m of e.repite.flat()) { ok.equal(m.length, 8); ok.ok(m.every(c => porId[c].tipo !== "criatura" || porId[c].evolucionaDe)); } ok.deepEqual(Object.keys(e).sort(), ["manos", "repite", "t"]);
  } ok.ok(con > 5);
});
test("repetir la mano: el rival puede robar hasta dos por cada vez de más", () => {
  let visto = 0; for (let s = 1; s < 200 && visto < 5; s++) { const P = M.crear(J, J.mazos[3], J.mazos[5], { semilla: s, empieza: s % 2 }), [a, b] = P.E.js.map(K => K.cambios); if (a === b) { ok.ok(!P.E.js.some(K => K.extras)); continue; }
    const j = a > b ? 1 : 0, n = 2 * Math.abs(a - b); visto++; while (P.E.pendiente.j !== j) M.aplicar(P, M.acciones(P)[0]); ok.equal(P.E.pendiente.t, "extras"); ok.equal(M.acciones(P).length, n + 1); const m = P.E.js[j].mano.length; ok.equal(M.aplicar(P, { t: "robar", n: n + 1 }) !== "", true); ok.equal(M.aplicar(P, { t: "robar", n: 1 }), ""); ok.equal(P.E.js[j].mano.length, m + 1); } ok.equal(visto, 5);
});
test("se retira cuantas veces pueda pagar", () => {
  const P = mesa("Charmander", "Chansey"), o = P.E.js[0].mesa[1]; P.une(P.a, "Fire Energy", 2); P.une(o, "Fire Energy", 2); P.haz({ t: "retirar", uid: o.uid }); ok.equal(M.laActiva(P, 0).uid, o.uid); P.haz({ t: "retirar", uid: P.a.uid }); ok.equal(M.laActiva(P, 0).uid, P.a.uid);
});
test("confundido: con cruz se hace 20, y su propia debilidad cuenta", () => {
  const P = conCara(false, s => { const P = mesa("Abra", "Chansey"); P.a.dano = -20; P.une(P.a, "Psychic Energy", 2); P.combate(); P.a.est = { s: "confundido" }; P.E.rng = s * 7919; P.E.ev.length = 0; P.haz({ t: "atacar", uid: P.a.uid, k: 0 }); return { P, ev: P.E.ev.filter(e => e.t === "moneda").slice(0, 1) }; });
  ok.equal(P.a.dano, 20, "Abra es débil a Psíquico: 40"); ok.equal(vida(P, 1, P.b), M.vidaMax(P, 1, P.b));
});
test("al retirarse o pagar un ataque, el jugador elige qué Energía descarta", () => {
  let P = mesa("Charmander", "Chansey"), o = P.E.js[0].mesa[1]; P.une(P.a, "Fire Energy"); P.une(P.a, "Water Energy"); const agua = P.a.energias[1]; P.haz({ t: "retirar", uid: o.uid }); ok.equal(P.E.pendiente.ops.length, 2); P.haz({ t: "elegir", uid: agua.uid }); ok.deepEqual(P.a.energias.map(e => porId[e.c].nombre), ["Fire Energy"]); ok.equal(M.laActiva(P, 0).uid, o.uid); ok.equal(M.fase(P).tipo, "principal");
  P = mesa("Charizard", "Chansey"); P.une(P.a, "Fire Energy", 3); P.une(P.a, "Double Colorless Energy"); P.ataca(0); ok.equal(P.E.pendiente.t, "elegir"); P.haz({ t: "elegir", uid: P.a.energias[3].uid }); ok.equal(P.a.energias.length + (P.E.pendiente ? 1 : 0) > 0, true); ok.equal(vida(P, 1, P.b), 20);
});
test("un veneno nuevo reemplaza al anterior", () => {
  const P = mesa("Charmander", "Chansey"), c = J.cartas.find(c => c.nombre === "Gloom" && c.ataques[0].nombre === "Poisonpowder"), k = 0, a = c.ataques[0]; P.a.c = c.id;
  for (const e of ["Fire", "Water", "Grass", "Lightning", "Psychic", "Fighting"]) P.une(P.a, e + " Energy", 3); P.b.est = { v: 20 }; P.ataca(k); ok.equal(P.b.est.v, 10, c.nombre + " " + a.nombre);
});
test("Machamp devuelve 10 aunque el ataque lo deje KO", () => {
  const P = mesa("Charmander", "Machamp"); P.a.c = base("Hitmonchan"); P.une(P.a, "Fighting Energy"); P.pon(1, "Chansey"); P.b.dano = J.cartas.find(c => c.id === P.b.c).vida - 10; const v = vida(P, 0, P.a); P.ataca(0); ok.equal(vida(P, 0, P.a), v - 10);
});
test("las reducciones del atacante se restan después de la debilidad", () => {
  const P = mesa("Hitmonchan", "Chansey"); P.une(P.a, "Fighting Energy"); P.a.efs = [{ r: "debil_golpe", n: 10, hasta: 99 }]; const v = vida(P, 1, P.b); P.ataca(0); ok.equal(vida(P, 1, P.b), v - 30, "20 x 2 - 10");
});
test("Peek mira una carta, Shift copia un tipo y Clairvoyance abre la mano rival", () => {
  const con = (n, k) => { const P = mesa("Charmander", "Chansey"), c = J.cartas.find(c => c.poderes.some(p => p.nombre === n)).id; P.a.c = c; P.a.dano = 0; return P; };
  let P = con("Peek"); P.pon(1, "Bill", "mano"); P.haz({ t: "activar", uid: P.a.uid, k: 0 }); ok.equal(P.E.pendiente.ops.length, 5); P.E.ev.length = 0; P.haz({ t: "elegir", uid: -9003 }); const v = P.E.ev.find(e => e.t === "ver"); ok.equal(v.j, 0); ok.equal(v.cs.length, 1); ok.equal(M.activables(P, P.a).length, 0);
  P = con("Shift"); P.b.c = base("Charizard"); P.haz({ t: "activar", uid: P.a.uid, k: 0 }); if (P.E.pendiente) P.haz({ t: "elegir", uid: P.b.uid }); ok.equal(M.carta(P, P.a).faccion, "fuego"); ok.notEqual(porId[P.a.c].faccion, "fuego");
  P = con("Clairvoyance"); P.pon(1, "Bill", "mano"); P.pon(0, "Bill", "mano"); ok.notEqual(M.vista(P, 0).js[1].mano[0].c, "?"); ok.equal(M.vista(P, 1).js[0].mano[0].c, "?"); P.a.est = { s: "dormido" }; ok.equal(M.vista(P, 0).js[1].mano[0].c, "?");
});
test("si ambos ganan a la vez hay muerte súbita a un premio", () => {
  const P = mesa("Charmander", "Chansey"); for (const S of P.E.js) S.mesa = S.mesa.filter(i => i.activa); P.a.dano = 40; P.b.dano = 110; P.b.est = { v: 10 }; P.a.est = { v: 10 }; while (P.E.turno && !P.E.subitas && P.E.ganador === null) P.haz({ t: "pasar" });
  ok.equal(P.E.subitas, 1); ok.equal(P.E.ganador, null); while (P.E.pendiente.t !== "moneda") P.haz(M.acciones(P)[0]); P.haz({ t: "lanzar" }); P.haz({ t: "orden", primero: true }); ok.deepEqual(P.E.js.map(K => K.premios.length), [1, 1]); let n = 0; while (P.E.ganador === null && n++ < 4000) M.aplicar(P, IA.elegir(P)); ok.notEqual(P.E.ganador, null);
});

test("IA contra IA: termina, es reproducible y no pierde ni duplica cartas", () => {
  const juega = (a, b, s) => { const P = M.crear(J, J.mazos[a], J.mazos[b], { semilla: s }); let n = 0;
    while (P.E.ganador === null && n++ < 4000) { ok.equal(M.aplicar(P, IA.elegir(P)), ""); const u = []; const ve = i => { u.push(i.uid); for (const z of ["energias", "debajo", "armas"]) (i[z] || []).forEach(ve); };
      for (const S of P.E.js) for (const z of ["mazo", "mano", "cementerio", "premios", "reliquias", "mesa"]) S[z].forEach(ve); if (P.E.guion?.carta) ve(P.E.guion.carta); ok.equal(u.length, 120); ok.equal(new Set(u).size, 120); }
    ok.notEqual(P.E.ganador, null); return [P.E.ganador, P.E.turno, P.E.log.length]; };
  for (let g = 0; g < 10; g++) juega(g * 3 % 29, (g * 7 + 1) % 29, g + 1); ok.deepEqual(juega(0, 1, 9), juega(0, 1, 9));
});
