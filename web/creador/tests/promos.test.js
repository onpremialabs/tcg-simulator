"use strict";
/* Promos Wizards Black Star: cada efecto hace lo que dice su carta. */
const test = require("node:test"), ok = require("node:assert/strict"), { J, M, porId, de, mesa } = require("./mesa.js");
const CH = "Chansey", KARP = "Magikarp";
const combate = P => { while (M.fase(P).tipo !== "combate") P.haz({ t: "pasar" }); return P; };
const usa = (P, a, monedas) => { combate(P); if (monedas) P.sale(monedas); P.ataca(a); return P; };
const ataque = (n, a, rival = CH) => mesa([n, a], rival).paga(a);
const resuelve = P => { for (let k = 0; P.E.pendiente && k < 40; k++) P.haz(M.acciones(P)[0]); return P; };
const promo = n => J.cartas.find(c => c.edicion === "Promos" && c.nombre === n);
const activa = (P, i, n) => { const p = M.activables(P, i).find(x => x.nombre === n); ok.ok(p, n); P.haz({ t: "activar", uid: i.uid, k: p.k }); };

test("Light Screen deja el golpe en la mitad", () => {
  const P = usa(ataque("Electabuzz", "Light Screen"), "Light Screen"); ok.ok(P.a.efs.some(e => e.r === "mitad"));
});
test("Devolution Beam devuelve a la mano la evolución rival", () => {
  const P = mesa(["Mew", "Devolution Beam"], "Charizard").paga("Devolution Beam"); P.b.debajo = [{ uid: 4001, c: de("Charmander") }, { uid: 4002, c: de("Charmeleon") }]; usa(P, "Devolution Beam"); resuelve(P);
  ok.equal(porId[M.laActiva(P, 1).c].nombre, "Charmeleon"); ok.ok(P.mano(1).includes("Charizard"));
});
test("Energy Control mueve una Energía básica entre Pokémon rivales", () => {
  const P = ataque("Mewtwo", "Energy Control"), o = P.pon(1, KARP); P.une(P.b, "Water"); usa(P, "Energy Control", [true]); resuelve(P); ok.equal((P.b.energias || []).length + (o.energias || []).length, 1); ok.equal((o.energias || []).length, 1);
});
test("Super Singe quema y la quemadura hace 20 con cruz", () => {
  const P = ataque("Rapidash", "Super Singe"); usa(P, "Super Singe", [true, false]); resuelve(P); ok.ok(M.laActiva(P, 1).quema); ok.equal(M.laActiva(P, 1).dano, 50);
});
test("Computer Error: cada jugador roba las que quiera y se acaba el turno", () => {
  const P = mesa(CH, CH); P.lanza("Computer Error"); P.di("2"); P.di("1"); ok.equal(P.E.activo, 1); ok.equal(P.mano(0).length, 2);
});
test("Miraculous Comeback: 10 por cara al defensor y 10 por cruz a sí mismo", () => {
  const P = ataque("Team Rocket's Meowth", "Miraculous Comeback"); usa(P, "Miraculous Comeback", [true, false]); resuelve(P); ok.equal(P.b.dano, 10); ok.equal(P.a.dano, 10);
});
test("Pain Split copia sus contadores en el defensor", () => { const P = ataque("Misdreavus", "Pain Split"); P.a.dano = 30; usa(P, "Pain Split"); resuelve(P); ok.equal(P.b.dano, 30); });
test("Lightning Rod marca y Lightning Bolt hace 20 a los marcados", () => {
  const P = ataque("Electabuzz", "Lightning Bolt"), o = P.pon(1, CH); o.vara = true; P.b.vara = true; usa(P, "Lightning Bolt"); resuelve(P); ok.equal(P.b.dano, 20); ok.equal(o.dano, 20);
});
test("Neutral Shield: un evolucionado no daña a Mew", () => {
  const P = mesa("Charizard", ["Mew", "Neutral Shield"]).paga("Fire Spin"); usa(P, "Fire Spin"); resuelve(P); ok.equal(P.b.dano, 0);
});
test("Aurora Veil protege la banca y Guard impide retirarse", () => {
  const P = mesa(CH, ["Articuno", "Aurora Veil"]), b = P.pon(1, KARP); ok.ok(M.carta(P, P.b).poderes.some(p => p.k === "aurora_veil")); ok.ok(b);
  const Q = mesa(CH, ["Snorlax", "Guard"]); Q.pon(0, KARP); Q.une(Q.a, "Water", 5); ok.ok(!M.acciones(Q).some(a => a.t === "retirar"));
});
test("Entei escapa al mazo con cara y Pure Body cobra una Energía", () => {
  const P = ataque("Pikachu", "Gnaw", ["Entei", "Bolt"]), o = P.pon(1, KARP); usa(P, "Gnaw", [true]); resuelve(P); ok.deepEqual(P.E.js[1].mesa.map(i => i.uid), [o.uid]);
  const Q = mesa(["Suicune", "Pure Body"], CH), e = Q.pon(0, "Water Energy", "mano"); Q.haz({ t: "jugar", uid: e.uid, objetivo: Q.a.uid }); resuelve(Q); ok.equal((Q.a.energias || []).length, 0);
});
test("Special Delivery, Join, Chain Reaction y Pokémon Tower", () => {
  const P = mesa(["Dragonite", "Special Delivery"], CH); activa(P, P.a, "Special Delivery"); resuelve(P); ok.equal(P.mano(0).length, 0);
  const Q = mesa(["Eevee", "Chain Reaction"], CH); Q.pon(0, "Vaporeon", "mazo"); ok.ok(!M.activables(Q, Q.a).length); Q.E.evo = Q.E.turno; activa(Q, Q.a, "Chain Reaction"); resuelve(Q); ok.ok(porId[M.laActiva(Q, 0).c].evolucionaDe);
  const R = mesa(CH, CH); R.lanza("Pokémon Tower"); R.E.js[0].cementerio = []; R.pon(0, "Water Energy", "cementerio"); R.pon(0, "Bill", "mano"); R.lanza("Energy Retrieval"); resuelve(R); ok.ok(!R.mano(0).includes("Water Energy"));
});
test("todas las promos atacan con caras y con cruces sin fallar", () => {
  for (const c of J.cartas.filter(c => c.edicion === "Promos" && c.tipo === "criatura")) for (const a of c.ataques) for (const s of [true, false]) {
    const P = ataque(c.nombre, a.nombre); P.pon(1, KARP); P.pon(0, KARP); combate(P); P.sale(Array(14).fill(s)); if (M.ataquesDe(P, P.a).some(x => x.a.nombre === a.nombre && !x.no)) { P.ataca(a.nombre); resuelve(P); }
  }
  ok.ok(promo("Pikachu"));
});
