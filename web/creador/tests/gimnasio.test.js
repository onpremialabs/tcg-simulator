"use strict";
/* Gym Heroes y Gym Challenge: cada carta hace lo que dice su texto. */
const test = require("node:test"), ok = require("node:assert/strict");
const C = require("../catalogo.js"), M = require("../motor.js"), IA = require("../ia.js"), PL = require("../plantillas.js");
const J = PL.find(t => t.id === "pokemon").crear(), porId = Object.fromEntries(J.cartas.map(c => [c.id, c]));
/* Carta por nombre; con ataque o poder, la versión que lo lleva. */
const de = (n, x) => { const l = J.cartas.filter(c => c.nombre === n && (!x || c.ataques.some(a => a.nombre === x) || c.poderes.some(p => p.nombre === x))); const c = l.find(c => c.edicion === "Base Set") || l[0]; ok.ok(c, n + " " + (x || "")); return c.id; };
const quien = n => Array.isArray(n) ? de(...n) : de(n), COLOR = { fuego: "Fire", agua: "Water", planta: "Grass", rayo: "Lightning", psiquico: "Psychic", lucha: "Fighting", incoloro: "Water" };

function mesa(a, b, semilla = 4) {
  const P = M.crear(J, J.mazos[0], J.mazos[1], { semilla, empieza: 0 }); let u = 5000; P.haz = x => ok.equal(M.aplicar(P, x), ""); while (P.E.pendiente) P.haz(M.acciones(P)[0]);
  const nuevo = c => ({ uid: ++u, c, modF: 0, temF: 0, dano: 0, agotada: false, mareo: false, barrera: false, mudo: false });
  P.pon = (j, n, z = "mesa", activa = false) => { const i = nuevo(quien(n)); if (activa) i.activa = true; P.E.js[j][z].push(i); return i; };
  P.une = (i, n, q = 1) => { while (q--) (i.energias ||= []).push(nuevo(de(n + " Energy"))); return i; };
  for (const S of P.E.js) { S.mano = []; S.mesa = []; } P.E.turno = 5; P.a = P.pon(0, a, "mesa", true); P.b = P.pon(1, b, "mesa", true);
  P.lanza = (n, x = {}) => { const i = P.pon(0, n, "mano"); P.haz({ t: "jugar", uid: i.uid, ...x }); return i; };
  P.ops = () => P.E.pendiente.ops.map(o => o.txt || porId[o.c]?.nombre || "?"); P.di = t => { const o = P.E.pendiente.ops.find(o => (o.txt || porId[o.c].nombre).startsWith(t)); ok.ok(o, `${t} en ${P.ops()}`); P.haz({ t: "elegir", uid: o.uid }); }; P.toca = i => P.haz({ t: "elegir", uid: i.uid }); P.no = () => P.haz({ t: "pasar" });
  P.ataca = (n, i = P.a) => { const c = M.carta(P, i); while (M.fase(P).tipo !== "combate") P.haz({ t: "pasar" }); const q = M.ataquesDe(P, i).find(x => x.a.nombre === n); ok.ok(q, n); ok.equal(q.no, "", c.nombre); P.haz({ t: "atacar", uid: i.uid, k: q.k }); };
  P.paga = n => { const a = M.carta(P, P.a).ataques.find(a => a.nombre === n); let q = 0; for (const [f, k] of Object.entries(a.pide || {})) { P.une(P.a, COLOR[f], k); q += k; } P.une(P.a, "Water", a.coste - q); return P; };
  P.turno = () => { const t = P.E.turno; for (let n = 0; P.E.turno === t && n < 9; n++) P.haz({ t: "pasar" }); }; P.v = i => M.vidaDe(P, M.buscar(P, i.uid).j, i); P.mano = j => P.E.js[j].mano.map(i => porId[i.c].nombre); P.sale = l => { P.E.rng = suerte(l); };
  return P;
}
/* Una semilla con la que las próximas monedas salen así (true es cara). */
const suertes = {}; function suerte(l) { const k = l.map(Number).join(""); return suertes[k] ??= (() => { for (let s = 1; s < 1e5; s++) { const Q = { rng: s }; if (l.every(c => (M.azar(Q) < .5) === c)) return s; } })(); }
const PIKA = "Pikachu", CH = "Chansey";

test("no queda ninguna carta de Gym sin ejecutar", () => {
  for (const c of J.cartas) if (/^Gym/.test(c.edicion)) { ok.equal(c.pendiente, "", c.nombre); for (const a of c.ataques) ok.ok(!a.x, c.nombre + " " + a.nombre); for (const p of c.poderes) ok.ok(p.k, c.nombre + " " + p.nombre); }
});

/* --- Entrenadores --- */
test("Lt. Surge pone un básico al frente y manda el activo a la banca", () => {
  const P = mesa(CH, CH), p = P.pon(0, PIKA, "mano"), i = P.lanza("Lt. Surge"); ok.equal(M.laActiva(P, 0).uid, p.uid); ok.ok(!P.a.activa); ok.ok(P.E.js[0].cementerio.some(c => c.uid === i.uid));
  const Q = mesa(CH, CH), s = Q.pon(0, "Lt. Surge", "mano"); ok.notEqual(M.jugable(Q, s), "", "sin básico en la mano no se juega");
});
test("los acertijos de Blaine: quien acierta o quien engaña, roba", () => {
  for (const [n, q, bien, mal] of [[1, 2, "1'4\"", null], [2, 2, "Pokémon", "Energía"], [3, 3, "Pikachu", null]]) for (const acierta of [true, false]) {
    const P = mesa(CH, CH); P.pon(0, PIKA, "mano"); P.lanza("Blaine's Quiz #" + n); if (n === 3 && P.E.pendiente.j === 0) P.haz(M.acciones(P)[0]); const p = P.E.pendiente; ok.equal(p.j, 1); ok.equal(p.ops.length, n === 2 ? 3 : 4); ok.ok(p.azar); ok.ok(!JSON.stringify(M.vista(P, 1).js[0].mano).includes(de(PIKA)));
    const r = p.ops.find(o => acierta === (n === 3 ? o.txt === "Pikachu" : o.txt.startsWith(bien))); ok.ok(r, P.ops().join()); P.haz({ t: "elegir", uid: r.uid }); ok.equal(P.mano(0).length, acierta ? 1 : 1 + q); ok.equal(P.mano(1).length, acierta ? q : 0); ok.ok(P.mano(0).includes("Pikachu"));
  }
});
test("Erika's Perfume y Secret Mission", () => {
  let P = mesa(CH, CH); P.pon(1, PIKA, "mano"); P.pon(1, "Bill", "mano"); P.pon(1, "Charmander", "mano"); P.lanza("Erika's Perfume"); ok.deepEqual(P.ops(), ["Pikachu", "Charmander"]); P.di("Pikachu"); P.no(); ok.equal(P.E.js[1].mesa.length, 2); ok.deepEqual(P.mano(1), ["Bill", "Charmander"]);
  P = mesa(CH, CH); for (const n of ["Bill", "Switch", "Potion"]) P.pon(0, n, "mano"); const m = P.E.js[0].mazo.length; P.lanza("Secret Mission"); P.di("Bill"); P.di("Switch"); P.no(); ok.equal(P.mano(0).length, 3); ok.ok(P.mano(0).includes("Potion")); ok.equal(P.E.js[0].mazo.length, m - 2);
});
test("Lt. Surge's Treaty: elige el rival", () => {
  let P = mesa(CH, CH); P.lanza("Lt. Surge's Treaty"); ok.equal(P.E.pendiente.j, 1); P.di("Cada uno"); ok.deepEqual(P.E.js.map(K => [K.premios.length, K.mano.length]), [[5, 1], [5, 1]]);
  P = mesa(CH, CH); P.lanza("Lt. Surge's Treaty"); P.haz({ t: "elegir", uid: P.E.pendiente.ops[1].uid }); ok.deepEqual(P.E.js.map(K => [K.premios.length, K.mano.length]), [[6, 1], [6, 0]]);
});
test("Recall: el activo usa un ataque de la carta que tiene debajo, pagándolo", () => {
  const P = mesa("Charmeleon", CH); P.a.debajo = [{ uid: 4001, c: de("Charmander") }]; P.lanza("Recall"); ok.ok(M.ataquesDe(P, P.a).find(x => x.a.nombre === "Scratch").no); P.une(P.a, "Water"); P.ataca("Scratch"); ok.equal(P.b.dano, 10);
  P.turno(); ok.ok(!M.ataquesDe(P, P.a).some(x => x.a.nombre === "Scratch"));
});
test("Tickling Machine: la mano rival queda apartada hasta el final de su turno; con cruz termina el tuyo", () => {
  let P = mesa(CH, CH); P.pon(1, "Bill", "mano"); P.pon(1, "Switch", "mano"); P.sale([true]); P.lanza("Tickling Machine"); ok.equal(P.mano(1).length, 0); ok.equal(P.E.js[1].apartada.length, 2); ok.ok([0, 1].every(j => M.vista(P, j).js[1].apartada.every(i => i.c === "?"))); P.turno(); ok.equal(P.mano(1).length, 1, "solo lo que roba"); P.turno(); ok.equal(P.mano(1).length, 3); ok.ok(!P.E.js[1].apartada);
  P = mesa(CH, CH); P.sale([false]); P.lanza("Tickling Machine"); ok.equal(P.E.activo, 1);
});
test("Blaine's Gamble, Trash Exchange y Energy Flow", () => {
  let P = mesa(CH, CH); for (const n of ["Bill", "Switch", "Potion"]) P.pon(0, n, "mano"); P.sale([true]); P.lanza("Blaine's Gamble"); P.di("Bill"); P.di("Switch"); P.no(); ok.equal(P.mano(0).length, 5);
  P = mesa(CH, CH); P.E.js[0].cementerio = []; for (let k = 0; k < 4; k++) P.pon(0, "Bill", "cementerio"); const m = P.E.js[0].mazo.length; P.lanza("Trash Exchange"); ok.equal(P.E.js[0].mazo.length, m); ok.equal(P.E.js[0].cementerio.length, 5);
  P = mesa(CH, CH); P.une(P.a, "Fire", 2); P.une(P.a, "Water"); const o = P.une(P.pon(0, PIKA), "Lightning"); P.lanza("Energy Flow"); P.di("Fire"); P.di("Water"); P.no(); P.no(); ok.deepEqual(P.mano(0), ["Fire Energy", "Water Energy"]); ok.equal(P.a.energias.length, 1); ok.equal(o.energias.length, 1);
});
test("Misty's Duel: gana la tijera al papel y el empate se repite sin que nadie vea la elección ajena", () => {
  const P = mesa(CH, CH); P.pon(0, "Bill", "mano"); P.pon(1, "Bill", "mano"); P.lanza("Misty's Duel"); P.di("Piedra"); ok.equal(P.E.pendiente.j, 1); ok.ok(!JSON.stringify(M.vista(P, 1)).includes("sels")); P.di("Piedra"); P.di("Papel"); P.di("Tijera"); ok.equal(P.mano(1).length, 5); ok.deepEqual(P.mano(0), ["Bill"]);
});
test("Blaine: dos Energías Fuego al mismo Pokémon «Blaine»", () => {
  const n = J.cartas.find(c => /^Blaine's/.test(c.nombre) && c.tipo === "criatura" && !c.evolucionaDe).nombre, P = mesa(n, CH), o = P.pon(0, CH); P.lanza("Blaine"); const f = [0, 1, 2].map(() => P.pon(0, "Fire Energy", "mano")), w = P.pon(0, "Water Energy", "mano"); P.haz({ t: "jugar", uid: f[0].uid, objetivo: P.a.uid }); ok.notEqual(M.jugable(P, w), ""); ok.deepEqual(M.objetivosJugar(P, f[1]), [P.a.uid]); ok.notEqual(M.aplicar(P, { t: "jugar", uid: f[1].uid, objetivo: o.uid }), "");
  P.haz({ t: "jugar", uid: f[1].uid, objetivo: P.a.uid }); ok.equal(P.a.energias.length, 2); ok.notEqual(M.jugable(P, f[2]), ""); ok.notEqual(M.jugable(P, P.pon(0, "Blaine", "mano")), "");
  const Q = mesa(n, CH); Q.lanza("Blaine"); const a = Q.pon(0, "Water Energy", "mano"), b = Q.pon(0, "Fire Energy", "mano"); Q.haz({ t: "jugar", uid: a.uid, objetivo: Q.a.uid }); ok.notEqual(M.jugable(Q, b), "", "la Energía normal es otra cosa");
});
test("Giovanni: evoluciona recién jugado y dos veces; Viridian City Gym cura 20 cada vez", () => {
  const P = mesa(CH, CH), g = P.pon(0, "Giovanni's Nidoran ♂".replace("♂", J.cartas.some(c => c.nombre === "Giovanni's Nidoran ♂") ? "♂" : "♂")); g.nueva = true; g.dano = 30; const a = P.pon(0, "Giovanni's Nidorino", "mano"), b = P.pon(0, "Giovanni's Nidoking", "mano"); ok.notEqual(M.jugable(P, a), ""); P.lanza("Viridian City Gym"); P.lanza("Giovanni");
  P.haz({ t: "jugar", uid: a.uid, objetivo: g.uid }); ok.equal(a.dano, 10); P.haz({ t: "jugar", uid: b.uid, objetivo: a.uid }); ok.equal(b.dano, 0); ok.equal(b.debajo.length, 2);
});
test("Lt. Surge's Secret Plan: boca abajo hasta que importa; si no es un básico se descarta", () => {
  for (const [n, vive] of [[PIKA, true], ["Bill", false]]) {
    const P = mesa(CH, CH), c = P.pon(0, n, "mano"); P.lanza("Lt. Surge's Secret Plan"); const i = P.E.js[0].mesa[1]; ok.equal(i.uid, c.uid); ok.equal(M.vista(P, 1).js[0].mesa[1].c, "?"); ok.notEqual(M.vista(P, 0).js[0].mesa[1].c, "?"); ok.ok(!P.E.log.some(t => t.includes(n) && /boca abajo/.test(t)));
    const k = M.activables(P, i)[0]; ok.equal(k.nombre, "Voltear"); P.haz({ t: "activar", uid: i.uid, k: k.k }); ok.equal(P.E.js[0].mesa.length, vive ? 2 : 1); ok.equal(P.E.js[1].premios.length, 6); if (vive) ok.equal(M.carta(P, i).nombre, n);
  }
  const P = mesa(CH, CH); P.pon(1, "Bill").tapada = true; const t = P.E.js[1].mesa[1]; P.b.activa = false; t.activa = true; P.une(P.a, "Water", 4); P.ataca("Double-edge"); ok.ok(!P.E.js[1].mesa.includes(t)); ok.equal(M.laActiva(P, 1).uid, P.b.uid); ok.equal(P.b.dano, 0);
});
test("Misty's Wish: el cambio de premio necesita permiso", () => {
  for (const si of [true, false]) { const P = mesa(CH, CH); P.pon(0, "Bill", "mano"); const p = P.E.js[0].premios[2]; P.lanza("Misty's Wish"); P.di("Premio 3"); ok.equal(P.E.pendiente.j, 1); P.di(si ? "Sí" : "No"); ok.equal(P.E.js[0].premios.length, 6); ok.equal(P.E.js[0].premios[2].uid === p.uid, !si); ok.equal(P.mano(0).length, si ? 1 : 2); if (si) ok.equal(P.E.js[0].mano[0].uid, p.uid); }
});
test("Sabrina's Psychic Control usa un Entrenador del descarte rival, que se queda allí", () => {
  const P = mesa(CH, CH), b = P.pon(1, "Bill", "cementerio"); P.pon(1, "Clefairy Doll", "cementerio"); P.pon(1, "Computer Search", "cementerio"); P.sale([true]); P.lanza("Sabrina's Psychic Control"); ok.equal(P.mano(0).length, 2, "Computer Search no se puede pagar: queda Bill"); ok.ok(P.E.js[1].cementerio.includes(b));
});

/* --- Cartas unidas --- */
test("Charity rebaja el daño y vuelve a la mano", () => {
  const P = mesa(CH, CH); P.une(P.a, "Water", 4); P.lanza("Charity", { objetivo: P.a.uid }); P.ataca("Double-edge"); ok.equal(P.ops()[0], "80"); P.di("30"); ok.equal(P.b.dano, 30); ok.deepEqual(P.mano(0), ["Charity"]); ok.ok(!P.a.armas);
});
test("Sabrina's ESP permite lanzar de nuevo una vez", () => {
  const P = mesa(["Sabrina's Abra", "Quick Attack"], "Blastoise").paga("Quick Attack"); P.lanza("Sabrina's ESP", { objetivo: P.a.uid }); while (M.fase(P).tipo !== "combate") P.haz({ t: "pasar" }); P.sale([false, true]); P.ataca("Quick Attack"); ok.match(P.E.pendiente.titulo, /cruz/); P.di("Lanzar"); ok.ok(!P.E.pendiente); ok.equal(P.b.dano, 30); ok.ok(!P.a.armas);
  const Q = mesa(["Sabrina's Mr. Mime", "Magic Darts"], "Blastoise").paga("Magic Darts"); Q.lanza("Sabrina's ESP", { objetivo: Q.a.uid }); while (M.fase(Q).tipo !== "combate") Q.haz({ t: "pasar" }); Q.sale([false, false, false, true, true, true]); Q.ataca("Magic Darts"); Q.di("Lanzar"); ok.equal(Q.b.dano, 30);
  ok.notEqual(M.jugable(mesaCon("Sabrina's ESP"), mesaCon.i), "");
});
function mesaCon(n) { const P = mesa(CH, CH); mesaCon.i = P.pon(0, n, "mano"); return P; }
test("Brock's Protection guarda las Energías; las otras siguen expuestas", () => {
  const P = mesa(CH, "Brock's Geodude"); P.une(P.b, "Fighting", 2); P.b.armas = [{ uid: 4100, c: de("Brock's Protection"), de: 1 }]; const r = P.pon(0, "Energy Removal", "mano"); ok.notEqual(M.jugable(P, r), ""); const o = P.une(P.pon(1, CH), "Fire"); P.haz({ t: "jugar", uid: r.uid }); ok.equal(o.energias.length, 0); ok.equal(P.b.energias.length, 2);
});
test("Koga's Ninja Trick cambia al activo antes del golpe y se descarta", () => {
  const P = mesa(CH, "Koga's Ditto"), o = P.pon(1, CH); P.une(P.a, "Water", 4); P.b.armas = [{ uid: 4100, c: de("Koga's Ninja Trick"), de: 1 }]; P.ataca("Double-edge"); ok.equal(P.E.pendiente.j, 1); P.toca(o); ok.equal(o.dano, 80); ok.equal(P.b.dano, 0); ok.ok(!P.b.armas); ok.ok(P.E.js[1].cementerio.some(c => c.uid === 4100));
});

/* --- Estadios --- */
test("No Removal Gym cobra dos cartas", () => {
  const P = mesa(CH, CH); P.une(P.b, "Fire"); P.lanza("No Removal Gym"); const r = P.pon(0, "Energy Removal", "mano"); P.pon(0, "Bill", "mano"); ok.match(M.jugable(P, r), /2 cartas/); P.pon(0, "Bill", "mano"); P.haz({ t: "jugar", uid: r.uid }); ok.equal(P.mano(0).length, 0); ok.equal(P.b.energias.length, 0);
});
test("Celadon y Saffron: Energía por estados, Energía a la mano cuantas veces quieras", () => {
  let P = mesa("Erika's Oddish", CH); P.une(P.a, "Grass", 2); P.a.est = { s: "paralizado", v: 10 }; let s = P.lanza("Celadon City Gym"); P.haz({ t: "activar", uid: s.uid, k: 0 }); ok.ok(!P.a.est); ok.equal(P.a.energias.length, 1); ok.equal(M.activables(P, s).length, 0);
  P = mesa("Sabrina's Abra", CH); P.une(P.a, "Psychic", 2); s = P.lanza("Saffron City Gym"); for (let k = 0; k < 2; k++) P.haz({ t: "activar", uid: s.uid, k: 0 }); ok.equal(P.mano(0).length, 2); ok.equal(M.activables(P, s).length, 0);
});
test("Vermilion City Gym: cara 10 más, cruz 10 al que ataca", () => {
  for (const c of [true, false]) { const P = mesa(["Lt. Surge's Rattata", "Quick Attack"], CH); P.a.c = de("Lt. Surge's Raticate", "Double-edge"); P.paga("Double-edge"); P.lanza("Vermilion City Gym"); while (M.fase(P).tipo !== "combate") P.haz({ t: "pasar" }); P.sale([c]); P.ataca("Double-edge"); P.di("Lanzar"); const a = porId[P.a.c].ataques.find(a => a.nombre === "Double-edge"); ok.equal(P.b.dano, a.dano + (c ? 10 : 0)); ok.equal(P.a.dano, 20 + (c ? 0 : 10)); }
});
test("Narrow Gym: devuelve uno cada uno, primero el rival, y no cabe un quinto", () => {
  const P = mesa(CH, CH); for (const j of [0, 1]) for (let k = 0; k < 5; k++) P.pon(j, PIKA); P.lanza("Narrow Gym"); ok.equal(P.E.pendiente.j, 1); P.haz(M.acciones(P)[0]); ok.equal(P.E.pendiente.j, 0); P.haz(M.acciones(P)[0]); ok.deepEqual(P.E.js.map(K => K.mesa.length), [5, 5]); ok.match(M.jugable(P, P.E.js[0].mano[0]), /llena/);
});
test("Chaos Gym: con cruz la usa el rival y la carta va al descarte de su dueño", () => {
  let P = mesa(CH, CH); P.lanza("Chaos Gym"); P.sale([false]); let b = P.lanza("Bill"); ok.equal(P.E.pendiente.j, 1); P.di("Sí"); ok.deepEqual(P.E.js.map(K => K.mano.length), [0, 2]); ok.ok(P.E.js[0].cementerio.some(i => i.uid === b.uid));
  P = mesa(CH, CH); P.lanza("Chaos Gym"); P.sale([true]); P.lanza("Bill"); ok.equal(P.mano(0).length, 2);
  P = mesa(CH, "Brock's Geodude"); P.lanza("Chaos Gym"); P.pon(0, "Brock's Geodude"); P.sale([false]); b = P.lanza("Brock's Protection", { objetivo: P.E.js[0].mesa[1].uid }); P.di("Sí"); ok.equal(P.b.armas[0].uid, b.uid); ok.equal(P.b.armas[0].de, 0);
  P = mesa(CH, CH); P.lanza("Chaos Gym"); P.sale([false]); P.lanza("Clefairy Doll"); P.di("No"); ok.deepEqual(P.E.js.map(K => K.mesa.length), [1, 1]);
});
test("Rocket's Minefield Gym: con cruz, dos contadores al básico que llega a la banca", () => { for (const c of [true, false]) { const P = mesa(CH, CH); P.lanza("Rocket's Minefield Gym"); P.sale([c]); ok.equal(P.lanza(PIKA).dano, c ? 0 : 20); } });

/* --- Poderes --- */
test("Bench Guard recibe 10 de lo que daña a la banca", () => {
  const P = mesa(CH, CH), o = P.pon(1, CH), r = P.pon(1, ["Brock's Rhydon", "Bench Guard"]); const sencillo = a => !a.x && a.pasos.length === 1 && a.pasos[0].e === "danar" && ["banca_rival", "bancas"].includes(a.pasos[0].a) && !a.pasos[0].f && !a.pasos[0].moneda, c = J.cartas.find(c => c.tipo === "criatura" && c.ataques.some(a => sencillo(a))), a = c.ataques.find(sencillo); P.a.c = c.id; P.paga(a.nombre); P.ataca(a.nombre); const n = a.pasos[0].n; ok.equal(P.E.pendiente.j, 1); P.toca(r); ok.equal(o.dano, n - 10); ok.equal(r.dano, n + 10);
});
test("Flee sale de la zona activa y se salva de lo demás", () => {
  const P = mesa("Charmander", ["Misty's Tentacruel", "Flee"]), o = P.pon(1, CH), c = J.cartas.find(c => c.tipo === "criatura" && c.ataques.some(a => a.dano && a.dano < 40 && a.pasos.length === 1 && a.pasos[0].e === "estado" && a.pasos[0].a === "rival" && !a.pasos[0].elige)), a = c.ataques.find(a => a.dano && a.pasos.length === 1 && a.pasos[0].e === "estado"); P.a.c = c.id; P.paga(a.nombre); P.ataca(a.nombre); P.toca(o); ok.ok(P.b.dano > 0); ok.ok(!P.b.est && !o.est); ok.equal(M.laActiva(P, 1).uid, o.uid);
});
test("Rebirth vuelve a la mano, salvo dormido; Scram se escabulle con 10 HP justos", () => {
  for (const est of [null, "dormido"]) { const P = mesa(CH, ["Rocket's Moltres", "Rebirth"]); P.pon(1, CH); if (est) P.b.est = { s: est }; P.une(P.a, "Water", 4); P.ataca("Double-edge"); ok.equal(P.mano(1).includes("Rocket's Moltres"), !est); }
  const P = mesa(CH, ["Brock's Primeape", "Scram"]), m = P.E.js[1].mazo.length; P.pon(1, CH); P.une(P.b, "Fighting"); P.b.dano = 60 - 10; P.a.c = de("Magikarp"); P.paga("Tackle"); P.ataca("Tackle"); ok.ok(!P.E.js[1].mesa.includes(P.b)); ok.equal(P.E.js[1].mazo.length, m + 2 - 1, "vuelven dos y roba una"); ok.equal(P.E.js[0].premios.length, 6);
});
test("Rebellion: dos cruces y Gyarados se va al mazo", () => {
  const P = mesa(["Misty's Gyarados", "Rebellion"], CH), n = porId[P.a.c].ataques[0].nombre; P.pon(0, CH); P.paga(n); while (M.fase(P).tipo !== "combate") P.haz({ t: "pasar" }); P.sale([false, false]); P.ataca(n); ok.ok(!P.E.js[0].mesa.includes(P.a)); ok.equal(P.b.dano, 0); ok.equal(M.laActiva(P, 0).c, de(CH));
});
test("Psylink copia los ataques de los Psíquicos propios con su coste", () => {
  const P = mesa(["Sabrina's Alakazam", "Psylink"], "Blastoise"), propios = M.ataquesDe(P, P.a).length, o = P.pon(0, ["Mewtwo", "Psychic"]); ok.ok(M.ataquesDe(P, P.a).length > propios); const q = M.ataquesDe(P, P.a).find(x => x.a.nombre === "Psychic" && typeof x.k === "string"); ok.ok(q.no); P.une(P.a, "Psychic", 4); P.ataca("Psychic"); ok.ok(P.b.dano >= 10); P.a.est = { s: "confundido" }; ok.equal(M.ataquesDe(P, P.a).length, propios); ok.ok(o);
});
test("Shapeshift: Ninetales se vuelve otro Pokémon, sin su Poder, y lo pierde al dormirse", () => {
  const P = mesa(["Brock's Ninetales", "Shapeshift"], CH), c = P.pon(0, "Charizard", "mano"), k = () => M.activables(P, P.a)[0].k; P.a.debajo = [{ uid: 4001, c: de("Brock's Vulpix") }]; P.haz({ t: "activar", uid: P.a.uid, k: k() }); ok.equal(M.carta(P, P.a).nombre, "Charizard"); ok.equal(M.vidaMax(P, 0, P.a), 120); ok.equal(M.carta(P, P.a).poderes[0].nombre, "Shapeshift"); ok.ok(M.ataquesDe(P, P.a).some(x => x.a.nombre === "Fire Spin"));
  const Q = M.clonar(P); P.haz({ t: "activar", uid: P.a.uid, k: k() }); ok.equal(M.carta(P, P.a).nombre, "Brock's Ninetales"); ok.ok(P.E.js[0].cementerio.some(i => i.uid === c.uid)); ok.equal(P.a.debajo.length, 1); ok.equal(M.activables(P, P.a).length, 0); ok.equal(Q.E.js[0].mesa[0].como, c.c);
});

/* --- Ataques --- */
test("ataques de defensa: Fire Wall, Shadow Images, Intimidate, Crystal Beam y Amnesia", () => {
  let P = mesa(["Rocket's Moltres", "Fire Wall"], CH).paga("Fire Wall"); P.pon(0, CH); P.ataca("Fire Wall"); P.une(P.b, "Water", 4); const v = P.b.dano; P.ataca("Double-edge", P.b); ok.equal(P.b.dano, v + 80 + 10, "su propio golpe y la respuesta aunque Moltres caiga");
  for (const c of [true, false]) { P = mesa(["Rocket's Scyther", "Shadow Images"], CH).paga("Shadow Images"); P.ataca("Shadow Images"); P.b.c = de("Magikarp"); P.une(P.b, "Water"); while (M.fase(P).tipo !== "combate") P.haz({ t: "pasar" }); P.sale([c]); P.ataca("Tackle", P.b); ok.equal(P.a.dano, c ? 10 : 0); ok.equal((P.a.efs || []).length, c ? 0 : 1); }
  P = mesa(["Giovanni's Nidoking", "Intimidate"], PIKA).paga("Intimidate"); P.pon(1, CH); P.ataca("Intimidate"); P.une(P.b, "Lightning", 2); ok.ok(M.ataquesDe(P, P.b).every(x => !x.puede)); P.turno(); P.turno(); ok.ok(M.ataquesDe(P, P.b).some(x => x.puede)); P = mesa(["Giovanni's Nidoking", "Intimidate"], CH).paga("Intimidate"); P.ataca("Intimidate"); ok.ok(!P.b.efs);
  P = mesa(["Misty's Tentacool", "Crystal Beam"], CH).paga("Crystal Beam"); while (M.fase(P).tipo !== "combate") P.haz({ t: "pasar" }); P.sale([true]); P.ataca("Crystal Beam"); const e = P.pon(1, "Fire Energy", "mano"), o = P.pon(1, CH); ok.deepEqual(M.objetivosJugar(P, e), [o.uid]);
  P = mesa(["Misty's Poliwag", "Amnesia"], CH).paga("Amnesia"); P.une(P.b, "Water", 4); P.ataca("Amnesia"); P.di("Double-edge"); ok.match(M.ataquesDe(P, P.b).find(x => x.a.nombre === "Double-edge").no, /todavía/); ok.equal(M.ataquesDe(P, P.b).find(x => x.a.nombre === "Scrunch").no, "");
});
test("ataques de daño con cuentas propias", () => {
  let P = mesa(["Blaine's Magmar", "Lava Burst"], CH).paga("Lava Burst"); const m = P.E.js[0].mazo; for (let k = 0; k < 3; k++) m.push({ uid: 4000 + k, c: de("Fire Energy") }); m.push({ uid: 4010, c: de("Bill") }, { uid: 4011, c: de("Bill") }); P.ataca("Lava Burst"); ok.equal(P.b.dano, 60);
  P = mesa(["Blaine's Charizard", "Roaring Flames"], CH); P.une(P.a, "Fire", 3); P.une(P.a, "Water"); P.ataca("Roaring Flames"); ok.equal(P.b.dano, 80); ok.equal(P.a.energias.length, 1);
  P = mesa(["Blaine's Charmeleon", "Bonfire"], CH).paga("Bonfire"); const o = P.pon(1, CH); while (M.fase(P).tipo !== "combate") P.haz({ t: "pasar" }); P.sale([true, false, true]); P.ataca("Bonfire"); ok.deepEqual([P.b.dano, o.dano, P.a.energias.length], [20, 20, 1]);
  P = mesa(["Giovanni's Nidoqueen", "Love Lariat"], CH).paga("Love Lariat"); P.pon(0, ["Giovanni's Nidoking", "Intimidate"]); while (M.fase(P).tipo !== "combate") P.haz({ t: "pasar" }); P.sale([true]); P.ataca("Love Lariat"); ok.equal(P.b.dano, 100);
  P = mesa(["Sabrina's Golduck", "Damage Shift"], CH).paga("Damage Shift"); const x = P.pon(0, CH); x.dano = 30; P.a.dano = 10; P.ataca("Damage Shift"); ok.deepEqual([x.dano, P.a.dano, P.b.dano], [20, 0, 20]);
  P = mesa(["Sabrina's Gengar", "Pain Amplifier"], CH).paga("Pain Amplifier"); const y = P.pon(1, CH), z = P.pon(1, CH); y.dano = 20; P.ataca("Pain Amplifier"); ok.deepEqual([y.dano, z.dano, P.b.dano], [30, 0, 0]);
  P = mesa(["Koga's Zubat", "Group Attack"], CH).paga("Group Attack"); for (let k = 0; k < 2; k++) P.E.js[0].mazo.push({ ...P.a, uid: 4000 + k, activa: false, energias: undefined }); P.ataca("Group Attack"); P.haz(M.acciones(P)[0]); if (P.E.pendiente) P.haz(M.acciones(P)[0]); ok.equal(P.E.js[0].mesa.length, 3); ok.equal(P.b.dano, 30);
});
test("Lie Low y después Earthdrill; Focus Energy y Double-edge; Giant Growth", () => {
  let P = mesa(["Brock's Dugtrio", "Earthdrill"], CH).paga("Earthdrill"); const no = () => M.ataquesDe(P, P.a).find(x => x.a.nombre === "Earthdrill").no; ok.ok(no()); P.ataca("Lie Low"); P.turno(); ok.equal(no(), ""); P.turno(); P.turno(); ok.ok(no());
  P = mesa(["Lt. Surge's Raticate", "Focus Energy"], CH).paga("Double-edge"); P.ataca("Focus Energy"); P.turno(); const a = porId[P.a.c].ataques.find(a => a.nombre === "Double-edge"); P.a.dano = 0; P.ataca("Double-edge"); ok.equal(P.b.dano, 2 * a.dano); ok.equal(P.a.dano, 40);
  P = mesa(["Koga's Ditto", "Giant Growth"], CH).paga("Giant Growth"); while (M.fase(P).tipo !== "combate") P.haz({ t: "pasar" }); P.sale([true]); P.ataca("Giant Growth"); ok.equal(M.vidaMax(P, 0, P.a), 80); P.turno(); P.une(P.a, "Water", 3); P.ataca("Pound"); ok.equal(P.b.dano, 30);
});
test("ataques sobre cartas: mano, mazo y descarte", () => {
  let P = mesa(["Erika's Clefable", "Fairy Power"], CH).paga("Fairy Power"); const o = P.une(P.pon(0, PIKA), "Lightning"); while (M.fase(P).tipo !== "combate") P.haz({ t: "pasar" }); P.sale([true]); P.ataca("Fairy Power"); P.toca(o); ok.equal(P.mano(0).length, 2); ok.equal(P.E.js[0].mesa.length, 1);
  P = mesa(["Misty's Tentacool", "Jellyfish Pod"], CH).paga("Jellyfish Pod"); P.E.js[0].mazo.push({ uid: 4001, c: de("Tentacool") }, { uid: 4002, c: de("Tentacruel") }); P.ataca("Jellyfish Pod"); P.di("Tentacool"); P.di("Tentacruel"); ok.equal(P.mano(0).length, 2);
  P = mesa(["Sabrina's Jynx", "Helping Hand"], CH).paga("Helping Hand"); P.b.dano = 40; P.ataca("Helping Hand"); P.di("3"); ok.equal(P.b.dano, 10); ok.equal(P.mano(0).length, 3);
  P = mesa(["Sabrina's Mr. Mime", "Sleight of Hand"], CH).paga("Sleight of Hand"); for (const n of ["Bill", "Switch"]) P.pon(0, n, "mano"); P.ataca("Sleight of Hand"); P.di("Bill"); P.di("Switch"); for (let k = 0; k < 2 && P.E.pendiente; k++) P.haz(M.acciones(P)[0]); ok.equal(P.mano(0).length, 2); ok.ok(P.mano(0).every(n => /Energy$/.test(n)));
  for (const [n, z] of [["Bill", "cementerio"], [PIKA, "mano"]]) { P = mesa(["Giovanni's Meowth", "False Charity"], CH).paga("False Charity"); P.E.js[1].mazo.push({ uid: 4001, c: de(n) }); while (M.fase(P).tipo !== "combate") P.haz({ t: "pasar" }); P.sale([true]); P.ataca("False Charity"); ok.ok(P.E.js[1][z].some(i => i.uid === 4001)); }
  P = mesa(["Koga's Pidgey", "Messenger"], CH).paga("Messenger"); P.pon(0, CH); P.ataca("Messenger"); ok.ok(!P.ops().includes("Koga's Pidgey")); P.haz(M.acciones(P)[0]); ok.equal(P.mano(0).length, 1); ok.ok(P.E.js[0].mazo.some(i => i.uid === P.a.uid));
  P = mesa(["Sabrina's Hypno", "Invigorate"], CH).paga("Invigorate"); P.pon(1, PIKA, "cementerio"); P.ataca("Invigorate"); ok.equal(P.E.js[1].mesa[1].dano, 20);
  P = mesa(["Blaine's Mankey", "Pranks"], CH).paga("Pranks"); const b = P.pon(1, "Bill", "cementerio"); while (M.fase(P).tipo !== "combate") P.haz({ t: "pasar" }); P.sale([true]); P.ataca("Pranks"); ok.equal(P.E.js[1].mano[0].uid, b.uid, "lo roba al empezar su turno");
  P = mesa(["Sabrina's Gastly", "Fade Out"], "Blastoise").paga("Fade Out"); P.pon(0, CH); P.a.armas = [{ uid: 4100, c: de("Sabrina's ESP"), de: 0 }]; P.ataca("Fade Out"); ok.equal(P.mano(0).length, 3); ok.ok(P.E.js[0].cementerio.some(i => i.uid === 4100)); ok.equal(P.b.dano, 30);
  P = mesa(["Sabrina's Jynx", "Good Morning"], CH).paga("Good Morning"); P.b.est = { s: "dormido" }; P.ataca("Good Morning"); ok.ok(!P.b.est);
});
test("Metronome y ESP copian el ataque del defensor sin su coste", () => {
  let P = mesa(["Clefairy", "Metronome"], CH).paga("Metronome"); P.ataca("Metronome"); P.di("Double-edge"); ok.equal(P.b.dano, 80); ok.ok(!P.E.js[0].mesa.includes(P.a), "Double-edge también hace 80 a Clefairy");
  P = mesa(["Clefairy", "Metronome"], ["Clefairy", "Metronome"]).paga("Metronome"); P.ataca("Metronome"); ok.equal(P.E.activo, 1, "copia Sing, no otro Metronome");
  for (const [l, f] of [[[true, false, false], P => ok.equal(P.mano(0).length, 1)], [[true, true, false], P => ok.equal(P.b.dano, 20)], [[true, true, true], P => { P.di("Double-edge"); ok.equal(P.b.dano, 80); }]]) { P = mesa(["Misty's Psyduck", "ESP"], CH).paga("ESP"); while (M.fase(P).tipo !== "combate") P.haz({ t: "pasar" }); P.sale(l); P.ataca("ESP"); f(P); }
});

test("IA contra IA con todas las cartas de Gym: nada se rompe, se pierde ni se duplica", () => {
  const gym = J.cartas.filter(c => /^Gym/.test(c.edicion)), bas = gym.filter(c => c.tipo === "criatura" && !c.evolucionaDe), ent = gym.filter(c => c.tipo !== "criatura" && c.tipo !== "recurso"), en = J.cartas.filter(c => c.tipo === "recurso" && c.edicion === "Base Set" && !c.da);
  const mazo = s => { const n = {}, mas = (c, q) => n[c.id] = Math.min(9, (n[c.id] || 0) + q); let q = 0; for (let k = 0; k < 6; k++) { const b = bas[(s * 7 + k * 13) % bas.length], e = gym.find(c => c.evolucionaDe === b.id), f = e && gym.find(c => c.evolucionaDe === e.id); mas(b, 3); q += 3; for (const x of [e, f]) if (x) { mas(x, 1); q++; } } for (let k = 0; k < 18; k++) { mas(ent[(s * 5 + k * 3) % ent.length], 1); q++; } for (let k = 0; q < 60; k++, q++) mas(en[k % en.length], 1); return { cartas: n }; };
  for (let s = 0; s < 14; s++) { const P = M.crear(J, mazo(s), mazo(s + 31), { semilla: s + 1 }), tot = P.E.js.reduce((a, K) => a + K.mazo.length + K.mano.length + K.premios.length, 0); let n = 0;
    while (P.E.ganador === null && n++ < 3000) { const a = IA.elegir(P); ok.equal(M.aplicar(P, a), "", JSON.stringify(a)); const u = [], ve = i => { u.push(i.uid); for (const z of ["energias", "debajo", "armas"]) (i[z] || []).forEach(ve); }; for (const K of P.E.js) for (const z of ["mazo", "mano", "cementerio", "premios", "reliquias", "mesa", "apartada"]) (K[z] || []).forEach(ve); if (P.E.guion?.carta) ve(P.E.guion.carta); ok.equal(u.length, tot, P.E.log.slice(-4).join(" / ")); ok.equal(new Set(u).size, tot); for (const j of [0, 1]) if (n % 9 === 0) M.deVista(J, JSON.parse(JSON.stringify(M.vista(P, j)))); }
    ok.notEqual(P.E.ganador, null); }
});
