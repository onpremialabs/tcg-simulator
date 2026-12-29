"use strict";
/* De Neo Genesis a Neo Destiny, y lo que quedaba de Base, Fossil y Team Rocket: cada carta hace lo que dice su texto. */
const test = require("node:test"), ok = require("node:assert/strict");
const IA = require("../ia.js"), { J, M, porId, de, mesa } = require("./mesa.js");
const CH = "Chansey", PIKA = "Pikachu", KARP = "Magikarp", nombres = l => l.map(i => porId[i.c].nombre);
const arriba = (P, j, ...l) => l.reverse().map(n => P.pon(j, n, "mazo")).reverse(), basura = (P, j, ...l) => { P.E.js[j].cementerio = []; return l.map(n => P.pon(j, n, "cementerio")); };
const combate = P => { while (M.fase(P).tipo !== "combate") P.haz({ t: "pasar" }); return P; };
/* Un ataque con sus Energías y las monedas dadas. */
const ataque = (n, a, rival = CH, l) => { const P = mesa([n, a], rival).paga(a); P.ya = (m = l) => { combate(P); if (m) P.sale(m); P.ataca(a); return P; }; return P; };
const poder = (P, i, n) => { const p = M.activables(P, i).find(x => x.nombre === n); ok.ok(p, n); P.haz({ t: "activar", uid: i.uid, k: p.k }); }, puede = (P, i) => M.activables(P, i).length > 0;
const base = (n, a) => porId[de(n, a)].ataques.find(x => x.nombre === a).dano;

test("no queda ninguna carta, ataque ni poder sin ejecutar", () => { for (const c of J.cartas) { ok.equal(c.pendiente, "", c.nombre); for (const a of c.ataques) ok.ok(!a.x, c.nombre + " " + a.nombre); for (const p of c.poderes) ok.ok(p.k, c.nombre + " " + p.nombre); } });

/* --- Entrenadores --- */
test("Arcade Game: las que se repiten van a la mano", () => { for (const rep of [true, false]) { const P = mesa(CH, CH), Z = P.E.js[0].mazo; Z.length = 0; for (const n of rep ? ["Bill", "Bill", "Bill"] : ["Bill", "Switch", "Potion"]) P.pon(0, n, "mazo"); P.lanza("Arcade Game"); ok.equal(P.mano(0).length, rep ? 3 : 0); ok.equal(Z.length, rep ? 0 : 3); } });
test("Card-Flip Game: el premio queda a la vista de los dos y acertar da 2 cartas", () => {
  const P = mesa(CH, CH), p = P.E.js[1].premios[1]; P.lanza("Card-Flip Game"); P.di("Premio 2"); ok.ok(P.E.pendiente.azar); const c = porId[p.c]; P.di(c.tipo === "recurso" ? "Energía" : c.tipo === "criatura" ? "Pokémon" : "Entrenador"); ok.equal(P.mano(0).length, 2); for (const j of [0, 1]) { const V = M.deVista(J, JSON.parse(JSON.stringify(M.vista(P, j)))); ok.equal(V.E.js[1].premios[1].c, p.c); ok.equal(V.E.js[1].premios[0].c, "?"); }
});
test("Challenge!: aceptar llena las bancas; rechazar da 2 cartas", () => {
  let P = mesa(CH, CH); P.lanza("Challenge!"); ok.equal(P.E.pendiente.j, 1); P.di("No"); ok.equal(P.mano(0).length, 2);
  P = mesa(CH, CH); arriba(P, 0, PIKA); arriba(P, 1, PIKA); P.lanza("Challenge!"); P.di("Sí"); P.di("Pikachu"); P.no(); ok.equal(P.E.js[0].mesa.length, 1, "nadie ve la elección ajena"); ok.equal(P.E.pendiente.j, 1); P.di("Pikachu"); P.no(); ok.deepEqual(P.E.js.map(K => K.mesa.length), [2, 2]);
});
test("Devolution Spray y Hyper Devolution Spray", () => {
  const monta = () => { const P = mesa("Charizard", CH); P.a.debajo = [{ uid: 4001, c: de("Charmander") }, { uid: 4002, c: de("Charmeleon") }]; P.a.dano = 20; P.a.est = { s: "dormido" }; P.une(P.a, "Fire"); return P; };
  let P = monta(); P.lanza("Devolution Spray"); P.di("Charmander"); let a = M.laActiva(P, 0); ok.equal(porId[a.c].nombre, "Charmander"); ok.ok(!a.est && !a.debajo); ok.equal(a.dano, 20); ok.equal(a.energias.length, 1); ok.equal(nombres(P.E.js[0].cementerio).filter(n => /^Char(meleon|izard)$/.test(n)).length, 2);
  P = monta(); P.lanza("Hyper Devolution Spray"); a = M.laActiva(P, 0); ok.equal(porId[a.c].nombre, "Charmeleon"); ok.deepEqual(P.mano(0), ["Charizard"]); ok.notEqual(M.jugable(P, P.E.js[0].mano[0]), "", "no evoluciona el mismo turno");
});
test("Digger: la cruz le cuesta 10 al activo de quien la saca", () => { let P = mesa(CH, CH); P.sale([true, false]); P.lanza("Digger"); ok.deepEqual([P.a.dano, P.b.dano], [0, 10]); P = mesa(CH, CH); P.sale([true, true, false]); P.lanza("Digger"); ok.deepEqual([P.a.dano, P.b.dano], [10, 0]); });
test("EXP.ALL recoge una Energía básica del activo caído", () => {
  const P = mesa(CH, PIKA), o = P.pon(1, CH); P.une(P.a, "Water", 4); P.une(P.b, "Lightning", 2); o.armas = [{ uid: 4100, c: de("EXP.ALL"), de: 1 }]; P.ataca("Double-edge"); ok.equal(P.E.pendiente.j, 1); P.di("Lightning Energy"); ok.equal(o.energias.length, 1); ok.ok(!o.armas); ok.equal(M.laActiva(P, 1).uid, o.uid); ok.ok(P.E.js[1].cementerio.some(i => i.uid === 4100));
});
test("Fossil Egg pone una evolución de fósil como básico", () => {
  const f = J.cartas.find(c => c.evolucionaDe && porId[c.evolucionaDe].nombre === "Mysterious Fossil").nombre; let P = mesa(CH, CH); P.pon(0, f, "mano"); P.sale([true]); P.lanza("Fossil Egg"); P.di("De la mano"); const i = P.E.js[0].mesa[1]; ok.equal(porId[i.c].nombre, f); ok.equal(M.carta(P, i).evolucionaDe, "");
  P = mesa(CH, CH); P.sale([false]); P.lanza("Fossil Egg"); ok.equal(P.E.js[0].mesa.length, 1);
});
test("Here Comes Team Rocket!: todos los premios a la vista, también para el otro navegador", () => { const P = mesa(CH, CH); P.lanza("Here Comes Team Rocket!"); const V = M.deVista(J, JSON.parse(JSON.stringify(M.vista(P, 1)))); ok.deepEqual(V.E.js[0].premios.map(i => i.c), P.E.js[0].premios.map(i => i.c)); });
test("Impostor Professor Oak's Invention cambia los premios rivales", () => { const P = mesa(CH, CH), R = P.E.js[1], n = R.mazo.length; P.lanza("Impostor Professor Oak's Invention"); ok.equal(P.E.pendiente.j, 0); P.di("Sí"); ok.equal(R.premios.length, 6); ok.equal(R.mazo.length, n); });
test("Pokédex y New Pokédex ordenan las cinco de arriba", () => { for (const n of ["Pokédex", "New Pokédex"]) { const P = mesa(CH, CH), Z = P.E.js[0].mazo; Z.length = 0; for (const c of ["Bill", "Switch", "Potion", "Gust of Wind", PIKA]) P.pon(0, c, "mazo"); P.lanza(n); P.di("Potion"); P.di("Pikachu"); P.no(); ok.deepEqual(nombres(Z).slice(-2), ["Pikachu", "Potion"]); ok.equal(Z.length, 5); } });
test("Pokémon Breeder Fields busca también la Fase 2", () => { const P = mesa("Charmander", CH), Z = P.E.js[0].mazo; Z.length = 0; for (const n of ["Charizard", "Raichu", "Bill"]) P.pon(0, n, "mazo"); P.sale([true]); P.lanza("Pokémon Breeder Fields"); ok.deepEqual(P.ops(), ["Charizard"]); P.di("Charizard"); ok.deepEqual(P.mano(0), ["Charizard"]); });
test("Pokémon March: primero el rival", () => { const P = mesa(CH, CH); arriba(P, 0, PIKA); arriba(P, 1, PIKA); P.lanza("Pokémon March"); ok.equal(P.E.pendiente.j, 1); P.no(); ok.equal(P.E.pendiente.j, 0); P.di("Pikachu"); ok.deepEqual(P.E.js.map(K => K.mesa.length), [2, 1]); });
test("Pokémon Personality Test", () => { for (const [d, w] of [["Dark", 1], ["Light", 0]]) { const P = mesa(CH, CH); P.pon(0, "Dark Charizard", "mano"); P.lanza("Pokémon Personality Test"); ok.ok(P.E.pendiente.azar && P.E.pendiente.j === 1); P.di(d); ok.equal(P.mano(w).length, w ? 3 : 4); ok.ok(P.mano(0).includes("Dark Charizard")); } });
test("Time Capsule: cinco o todas, y no más Entrenadores", () => {
  const P = mesa(CH, CH); basura(P, 0, ...Array(6).fill("Fire Energy"), "Bill"); basura(P, 1, PIKA, "Double Colorless Energy"); P.lanza("Time Capsule"); ok.equal(P.E.pendiente.j, 1); P.di("Sí"); ok.deepEqual(nombres(P.E.js[1].cementerio), ["Double Colorless Energy"]); P.di("Sí"); while (P.E.pendiente) P.haz(M.acciones(P)[0]); ok.deepEqual(nombres(P.E.js[0].cementerio).sort(), ["Bill", "Fire Energy", "Time Capsule"]); ok.notEqual(M.jugable(P, P.pon(0, "Bill", "mano")), "");
});
test("Ecogym devuelve a su dueño las Energías no incoloras que descarta el otro", () => { const P = mesa(CH, CH); P.lanza("Ecogym"); P.une(P.b, "Fire"); P.lanza("Energy Removal"); ok.deepEqual(P.mano(1), ["Fire Energy"]); P.b.energias = [P.pon(1, "Double Colorless Energy", "mano")]; P.E.js[1].mano = []; P.lanza("Energy Removal"); ok.deepEqual(P.mano(1), []); });

/* --- Poderes --- */
test("Ditto es el defensor: ataques, vida, tipo y Energías de cualquier tipo", () => {
  const P = mesa(["Ditto", "Transform"], "Charizard"); ok.equal(M.vidaMax(P, 0, P.a), 120); ok.equal(M.carta(P, P.a).faccion, "fuego"); ok.deepEqual(M.carta(P, P.a).poderes.map(p => p.nombre), ["Transform"]); P.une(P.a, "Water", 4); P.ataca("Fire Spin"); ok.equal(P.b.dano, 100); ok.ok(P.a.energias.length < 4);
  P.a.est = { s: "dormido" }; ok.equal(M.carta(P, P.a).nombre, "Ditto"); P.a.est = null; const c = P.pon(0, PIKA); P.a.activa = false; c.activa = true; ok.equal(M.carta(P, P.a).nombre, "Ditto"); ok.equal(M.carta(mesa(["Ditto", "Transform"], ["Ditto", "Transform"]), P.a).nombre, "Ditto");
  const Q = mesa(["Ditto", "Transform"], "Charmander"); Q.a.nueva = false; ok.deepEqual(M.objetivosJugar(Q, Q.pon(0, "Charmeleon", "mano")), []); const R = mesa(["Ditto", "Transform"], "Charizard"); R.a.dano = 60; const s = R.pon(1, "Charizard"); R.pon(1, "Charizard"); R.b.dano = 110; R.une(R.a, "Fire", 4); R.ataca("Fire Spin"); ok.equal(R.E.pendiente.t, "promover"); R.haz({ t: "promover", uid: s.uid }); ok.ok(R.E.js[0].mesa.includes(R.a), "espera al siguiente defensor antes de medir su vida");
});
test("Buzzap: Electrode cae, da premio y vale por 2 Energías del tipo elegido", () => {
  const P = mesa(["Electrode", "Buzzap"], CH), o = P.pon(0, "Charmeleon"); P.une(P.a, "Lightning"); poder(P, P.a, "Buzzap"); P.di("Fuego"); ok.equal(P.E.js[1].premios.length, 5); ok.deepEqual(M.energiasDe(P, o), ["fuego", "fuego"]); ok.equal(M.laActiva(P, 0).uid, o.uid); ok.equal(o.energias.length, 1); ok.deepEqual(nombres(P.E.js[0].cementerio), ["Lightning Energy"]);
  P.turno(); P.lanza; P.pon(1, "Energy Removal", "mano"); P.haz({ t: "jugar", uid: P.E.js[1].mano.find(i => porId[i.c].nombre === "Energy Removal").uid }); ok.ok(nombres(P.E.js[0].cementerio).includes("Electrode")); ok.ok(P.E.js[0].cementerio.every(i => !i.da));
});
test("Allergic Pollen cierra los descartes a ataques y Poderes, no a Entrenadores", () => { const P = mesa(["Dark Porygon2", "Spatial Distortion"], ["Parasect", "Allergic Pollen"]); basura(P, 0, "Ecogym", "Fire Energy", "Fire Energy", "Fire Energy"); P.sale([true]); poder(P, P.a, "Spatial Distortion"); ok.equal(P.E.js[0].reliquias.length, 0); P.pon(0, "Bill", "mano"); P.lanza("Energy Retrieval"); while (P.E.pendiente) P.haz(M.acciones(P)[0]); ok.equal(P.mano(0).filter(n => n === "Fire Energy").length, 2); });
test("Cunning y Trickery", () => { let P = mesa(["Dark Slowking", "Cunning"], CH); P.sale([true]); poder(P, P.a, "Cunning"); P.di("Sí"); ok.ok(!P.E.pendiente); P = mesa(["Rattata", "Trickery"], CH); const [m] = arriba(P, 0, "Bill"), p = P.E.js[0].premios[2]; poder(P, P.a, "Trickery"); P.di("Premio 3"); ok.equal(P.E.js[0].premios[2].uid, m.uid); ok.equal(P.E.js[0].mazo.at(-1).uid, p.uid); ok.ok(!puede(P, P.a)); });
test("Deep Sleep pide dos caras para despertar", () => { for (const [l, d] of [[[true, false], true], [[true, true], false]]) { const P = mesa(CH, CH); P.pon(0, ["Dark Gengar", "Deep Sleep"]); P.b.est = { s: "dormido" }; P.sale(l); P.haz({ t: "pasar" }); ok.equal(!!P.b.est, d); } });
test("Energy Converter y Submerge duran un turno y se pierden con los estados", () => {
  let P = mesa(CH, CH), p = P.pon(0, ["Porygon2", "Energy Converter"]); P.une(P.a, "Water"); poder(P, p, "Energy Converter"); P.di("Fuego"); ok.deepEqual(M.energiasDe(P, P.a), ["fuego"]); p.est = { s: "dormido" }; ok.deepEqual(M.energiasDe(P, P.a), ["agua"]); delete p.est; P.turno(); ok.deepEqual(M.energiasDe(P, P.a), ["agua"]);
  P = mesa(["Lanturn", "Submerge"], CH); poder(P, P.a, "Submerge"); ok.equal(M.carta(P, P.a).faccion, "agua"); ok.ok(!puede(P, P.a)); P.a.est = { s: "dormido" }; ok.equal(M.carta(P, P.a).faccion, "rayo"); delete P.a.est; P.turno(); ok.equal(M.carta(P, P.a).faccion, "rayo");
});
test("Energy Evolution: con cara, la Evolución del tipo de esa Energía", () => { for (const c of [true, false]) { const P = mesa(["Eevee", "Energy Evolution"], CH); arriba(P, 0, "Vaporeon", "Flareon"); P.sale([c]); P.lanza("Fire Energy", { objetivo: P.a.uid }); if (c) { ok.deepEqual([...new Set(P.ops())].filter(n => n === "Vaporeon"), []); P.di("Flareon"); } const a = M.laActiva(P, 0); ok.equal(porId[a.c].nombre, c ? "Flareon" : "Eevee"); ok.equal(a.energias.length, 1); } });
test("Final Beam responde al caer; Destiny Bond arrastra", () => {
  let P = mesa(CH, ["Dark Gyarados", "Final Beam"]); P.pon(0, CH); P.pon(1, CH); P.une(P.a, "Water", 4); P.une(P.b, "Water", 2); combate(P); P.sale([true]); P.a.c = de("Charizard"); P.a.energias = []; P.une(P.a, "Fire", 4); P.sale([true]); P.ataca("Fire Spin"); while (P.E.pendiente && P.E.pendiente.modo === "paso") P.haz(M.acciones(P)[0]); ok.equal(P.a.dano, 80, "20 por 2 Aguas, y Charizard es débil al Agua");
  P = ataque("Gastly", "Destiny Bond"); P.pon(0, CH); P.pon(1, CH); P.ya(); ok.equal((P.a.energias || []).length, 1); P.une(P.b, "Water", 4); P.ataca("Double-edge", P.b); ok.ok(!P.E.js[0].mesa.includes(P.a)); ok.ok(!P.E.js[1].mesa.includes(P.b));
});
test("Frog Song: 40 más con cuatro ranas en juego", () => { const c = porId[de("Politoed", "Frog Song")], a = c.ataques.find(a => a.dano && !a.pasos.length) || c.ataques.find(a => a.pasos.some(s => s.e === "monedas")); for (const n of [2, 3]) { const P = mesa(["Politoed", "Frog Song"], CH).paga(a.nombre); for (let k = 0; k < n; k++) P.pon(k % 2, "Poliwag"); combate(P); P.sale([true, true, true]); P.ataca(a.nombre); P[n] = P.b.dano; test[n] = P.b.dano; } ok.equal(test[3] - test[2], 40); });
test("Gaze apaga un Poder de la banca rival hasta que sale o acaba el turno", () => { const P = mesa(["Igglybuff", "Gaze"], CH), v = P.pon(1, ["Aerodactyl", "Prehistoric Power"]), e = P.pon(0, "Raichu", "mano"), p = P.pon(0, PIKA); p.nueva = false; ok.deepEqual(M.objetivosJugar(P, e), []); poder(P, P.a, "Gaze"); ok.deepEqual(M.objetivosJugar(P, e), [p.uid]); P.lanza("Gust of Wind"); ok.ok(v.activa); ok.deepEqual(M.objetivosJugar(P, e), []); });
test("Gift y Tag Team al jugarlos de la mano", () => {
  let P = mesa(CH, CH), t = P.pon(0, "Togepi"); arriba(P, 1, "Gold Berry"); arriba(P, 0, "Focus Band", "Charity"); P.lanza("Light Togetic", { objetivo: t.uid }); ok.equal(P.E.pendiente.j, 1); P.di("Gold Berry"); ok.ok(!P.ops().includes("Charity")); P.di("Focus Band"); ok.deepEqual([P.mano(0), P.mano(1)], [["Focus Band"], ["Gold Berry"]]);
  P = mesa(CH, CH); P.a.dano = 50; t = P.pon(0, porId[porId[de("Light Machamp")].evolucionaDe].nombre); const m = P.lanza("Light Machamp", { objetivo: t.uid }); ok.equal(P.a.dano, 20); ok.equal(M.laActiva(P, 0).uid, m.uid);
});
test("Hot Plate quema a los básicos que llegan de la mano", () => { const P = mesa(CH, ["Dark Magcargo", "Hot Plate"]); ok.equal(P.lanza(PIKA).dano, 10); P.b.est = { s: "dormido" }; ok.equal(P.lanza(PIKA).dano, 0); });
test("Howl reparte las Energías Fuego de cinco cartas y termina el turno", () => { for (const si of [true, false]) { const P = mesa("Charmander", CH), n = P.E.js[0].cementerio.length; arriba(P, 0, "Fire Energy", "Bill", "Fire Energy", "Bill", "Bill"); const e = P.lanza(["Entei", "Howl"]); P.di(si ? "Sí" : "No"); if (si) { P.toca(e); P.toca(P.a); ok.equal(e.energias.length, 1); ok.equal(P.a.energias.length, 1); ok.equal(P.E.js[0].cementerio.length, n + 3); } ok.equal(P.E.activo, si ? 1 : 0); } });
test("Legendary Body: los Entrenadores no lo tocan; los ataques sí", () => {
  const P = mesa(CH, ["Raikou", "Legendary Body"]), o = P.pon(1, CH); P.une(P.b, "Lightning"); ok.notEqual(M.jugable(P, P.pon(0, "Gust of Wind", "mano")), ""); ok.notEqual(M.jugable(P, P.pon(0, "Energy Removal", "mano")), ""); P.sale([true]); P.lanza("Sleep!"); ok.ok(!P.b.est); P.b.activa = false; o.activa = true; P.lanza("Gust of Wind"); ok.ok(P.b.activa); P.b.armas = [{ uid: 4100, c: de("Focus Band"), de: 1 }]; P.lanza("Bill"); ok.ok(!P.b.armas, "al pasar al frente suelta la herramienta");
  const Q = mesa(["Raikou", "Legendary Body"], CH); Q.a.dano = 30; Q.pon(0, CH); for (const n of ["Potion", "Switch", "PlusPower"]) ok.notEqual(M.jugable(Q, Q.pon(0, n, "mano")), "", n); ok.deepEqual(M.objetivosJugar(Q, Q.pon(0, "Focus Band", "mano")), [Q.E.js[0].mesa[1].uid]);
});
test("Lightning Burst: el rival elige a su nuevo activo", () => { const P = mesa(["Raikou", "Lightning Burst"], CH), a = P.pon(1, PIKA); P.pon(1, PIKA); P.lanza("Lightning Energy", { objetivo: P.a.uid }); ok.equal(P.E.pendiente.j, 1); P.toca(a); ok.ok(a.activa); });
test("Magma Pool deja una Energía Fuego al relevo", () => { const P = mesa(["Magcargo", "Magma Pool"], CH), o = P.pon(0, CH); P.une(P.a, "Fire", 2); P.lanza("Switch"); ok.equal(o.energias.length, 1); ok.equal(P.a.energias.length, 1); });
test("Mimic y Prehistoric Memory suman ataques pagando su coste", () => {
  let P = mesa(["Sudowoodo", "Mimic"], "Charizard"); ok.ok(M.ataquesDe(P, P.a).find(x => x.a.nombre === "Fire Spin").no); P.une(P.a, "Fire", 4); P.ataca("Fire Spin"); ok.equal(P.b.dano, 70, "Charizard resiste a Lucha");
  P = mesa("Charmeleon", CH); P.a.debajo = [{ uid: 4001, c: de("Charmander") }]; ok.ok(!M.ataquesDe(P, P.a).some(x => x.a.nombre === "Scratch")); P.pon(1, ["Aerodactyl", "Prehistoric Memory"]); P.une(P.a, "Water"); P.ataca("Scratch"); ok.equal(P.b.dano, 10);
});
test("Mind Games: con cara el Entrenador vuelve encima del mazo sin hacer nada", () => {
  for (const [r, c, q] of [["Sí", true, 0], ["Sí", false, 2], ["No", null, 2]]) { const P = mesa(CH, CH); P.pon(1, ["Slowking", "Mind Games"]); if (c !== null) P.sale([c]); const b = P.lanza("Bill"); ok.equal(P.E.pendiente.j, 1); P.di(r); ok.equal(P.mano(0).length, q); ok.equal(P.E.js[0].mazo.at(-1).uid === b.uid, !q); }
  const P = mesa(CH, CH); P.pon(1, ["Slowking", "Mind Games"]); P.sale([false]); P.lanza("Focus Band", { objetivo: P.a.uid }); P.di("Sí"); ok.equal(P.a.armas.length, 1); P.lanza("Ecogym"); P.di("No"); ok.equal(P.E.js[0].reliquias.length, 1); P.lanza("Mysterious Fossil"); P.di("No"); ok.equal(P.E.js[0].mesa.length, 2);
});
test("Miraculous Wind apaga las Energías especiales", () => { const P = mesa(CH, ["Light Dragonite", "Miraculous Wind"]); P.une(P.a, "Rainbow"); P.une(P.a, "Double Colorless"); ok.deepEqual(M.energiasDe(P, P.a), ["incoloro", "incoloro", "incoloro"]); P.lanza("Rainbow Energy", { objetivo: P.a.uid }); ok.equal(P.a.dano, 0); P.b.est = { s: "dormido" }; ok.ok(M.energiasDe(P, P.a).includes("*")); });
test("Scare: los bebés rivales ni atacan ni usan Poderes", () => { const P = mesa(["Igglybuff", "Gaze"], ["Dark Feraligatr", "Scare"]); P.pon(1, ["Slowking", "Mind Games"]); P.une(P.a, "Water", 3); ok.ok(!puede(P, P.a)); ok.ok(M.ataquesDe(P, P.a).every(x => !x.puede)); P.b.est = { s: "dormido" }; ok.ok(puede(P, P.a)); });
test("Spatial Distortion recupera un Estadio", () => { const P = mesa(["Dark Porygon2", "Spatial Distortion"], CH); basura(P, 0, "Ecogym"); P.E.js[1].reliquias.push(P.pon(1, "Chaos Gym", "mazo")); P.E.js[1].mazo.pop(); P.sale([true]); poder(P, P.a, "Spatial Distortion"); ok.deepEqual(nombres(P.E.js[0].reliquias), ["Ecogym"]); ok.equal(P.E.js[1].reliquias.length, 0); });
test("Time Travel: con cara Celebi vuelve al mazo y no da premio", () => { for (const c of [true, false]) { const P = mesa(CH, ["Celebi", "Time Travel"]); P.pon(1, CH); P.une(P.a, "Water", 4); combate(P); P.sale([c]); P.ataca("Double-edge"); ok.ok(!P.E.js[1].mesa.includes(P.b)); ok.equal(P.E.js[0].premios.length, c ? 6 : 5); } });

test("Unown: Anger, Perform y XXXXX refuerzan Hidden Power", () => {
  const golpe = (n, prepara, l) => { const P = mesa(n, "Blastoise").paga("Hidden Power"); prepara(P); combate(P); if (l) P.sale(l); P.ataca("Hidden Power"); return P.b.dano; };
  ok.equal(golpe("Unown [B]", P => { P.pon(0, "Unown [A]").dano = 20; P.pon(0, "Unown [A]").dano = 10; }), 30); ok.equal(golpe("Unown [P]", P => { P.a.dano = 30; P.a.golpe = { n: 30, t: 4, activo: true }; }), 40); ok.equal(golpe("Unown [P]", P => { P.a.golpe = { n: 30, t: 2, activo: true }; }), 10); ok.equal(golpe("Unown [B]", P => P.pon(0, "Unown [X]"), [true, true, false]), 30);
});
test("Unown: Chase, Engage, Keep, Quicken, Search, Tell y Vanish", () => {
  let P = mesa("Charmander", "Unown [C]"), o = P.pon(0, CH); P.une(P.a, "Fire"); P.sale([true]); P.haz({ t: "retirar", uid: o.uid }); ok.equal(P.a.dano, 10); ok.ok(o.activa);
  P = mesa(CH, CH); P.pon(1, "Bill", "mano"); P.lanza("Unown [E]"); ok.equal(P.E.pendiente.j, 1); P.di("Sí"); P.di("No"); ok.deepEqual([P.mano(0).length, P.mano(1).length], [0, 4]);
  P = mesa(CH, "Unown [B]"); P.pon(1, "Unown [K]"); P.une(P.b, "Psychic"); ok.notEqual(M.jugable(P, P.pon(0, "Energy Removal", "mano")), "");
  P = mesa("Unown [Q]", CH); o = P.pon(0, "Unown [Q]"); P.sale([true]); poder(P, P.a, "[Quicken]"); ok.ok(!puede(P, o), "uno por turno"); P.turno(); P.une(P.b, "Water", 4); P.ataca("Double-edge", P.b); ok.equal(P.a.dano, 0); P.turno(); P.ataca("Double-edge", P.b); ok.equal(P.a.dano, 0 + (P.E.js[0].mesa.includes(P.a) ? 0 : 80));
  P = mesa("Unown [S]", CH); poder(P, P.a, "[Search]"); P.di("Premio 1"); ok.ok(P.E.ev.some(e => e.t === "ver" && e.j === 0 && e.cs[0] === P.E.js[0].premios[0].c)); P = mesa("Unown [T]", CH); P.sale([true]); poder(P, P.a, "[Tell]"); ok.deepEqual(P.E.ev.filter(e => e.t === "ver").map(e => e.j).sort(), [0, 1]);
  P = mesa(CH, CH); o = P.une(P.pon(0, "Unown [B]"), "Psychic"); P.pon(0, "Unown [V]"); P.sale([true]); P.lanza("Unown [V]"); P.di("Sí"); ok.deepEqual(P.mano(0), ["Unown [B]"]); ok.ok(nombres(P.E.js[0].cementerio).includes("Psychic Energy"));
});

/* --- Ataques --- */
test("lo que depende de haber hecho daño se decide después del golpe", () => { for (const [n, a] of J.cartas.flatMap(c => c.ataques.filter(a => a.pasos.some(s => s.e === "si" && s.c.k === "hirio" && s.si[0].e === "curar")).map(a => [c.nombre, a.nombre]))) { const P = ataque(n, a, "Blastoise"); P.a.dano = 20; P.ya(); ok.ok(P.b.dano > 0 && P.a.dano < 20, n + " " + a); } });
test("ataques con moneda y daño propio", () => {
  for (const [r, l, n] of [["No", null, 40], ["Sí", [true], 80], ["Sí", [false], 0]]) { const P = ataque("Lugia", "Aerowing", "Blastoise"); combate(P); if (l) P.sale(l); P.ataca("Aerowing"); P.di(r); ok.equal(P.b.dano, n); }
  for (const [riv, n] of [["Dark Charizard", 70], [CH, 100]]) ok.equal(ataque("Light Machamp", "Beatdown", riv, [true]).ya().b.dano, n, "Dark: 100 menos 30 de resistencia; Chansey: 50 por 2 de debilidad");
  let P = ataque("Pineco", "Burst", "Blastoise"), o = P.pon(1, CH); P.pon(0, CH); P.ya([true]); ok.deepEqual([P.b.dano, o.dano], [40 * (porId[P.b.c].debil === "planta" ? 2 : 1), 10]); ok.ok(!P.E.js[0].mesa.includes(P.a)); ok.equal(ataque("Pineco", "Burst", CH, [false]).ya().b.dano, 0);
  ok.equal(ataque("Dark Dugtrio", "Knock Down", "Blastoise", [false]).ya().b.dano, 40); ok.equal(ataque("Dark Dugtrio", "Knock Down", "Blastoise", [true]).ya().b.dano, 20);
  for (const [l, d] of [[[true, true], 20], [[true, false], 10], [[false], 0]]) { P = ataque("Dark Raichu", "Surprise Thunder"); o = P.pon(1, CH); P.ya(l); ok.equal(o.dano, d); }
  for (const [l, d] of [[[true, false, false], 80], [[true, true, false], 10], [[true, true, true], 100], [[false, false, false], 0]]) { P = ataque("Delibird", "Present"); P.b.dano = 40; P.ya(l); ok.equal(P.b.dano, d); }
});
test("ataques que mueven sus propias Energías", () => {
  let P = ataque("Ledian", "Baton Pass", "Blastoise"), o = P.pon(0, "Oddish"); P.pon(0, CH); P.une(P.a, "Fire"); P.ya(); ok.ok(o.activa); ok.equal(o.energias.length, 2); ok.equal(P.a.energias.length, 1);
  P = ataque("Light Azumarill", "Bubble Jump", CH, [true]); o = P.pon(0, CH); const n = P.a.energias.length; P.ya(); while (P.E.pendiente?.modo === "paso") P.haz(M.acciones(P)[0]); ok.equal(o.energias.length, 2); ok.equal(P.mano(0).length, n - 2 + 1);
  P = ataque("Dark Electrode", "Energy Bomb"); o = P.pon(0, CH); const q = P.pon(0, CH); P.ya(); P.toca(o); P.toca(q); ok.deepEqual([o, q, P.a].map(i => (i.energias || []).length), [1, 1, 0]); P = ataque("Dark Electrode", "Energy Bomb").ya(); ok.equal(P.a.energias.length, 0);
  for (const r of ["Sí", "No"]) { P = ataque("Raichu", "Lightning Strike", "Blastoise").ya(); P.di(r); ok.equal(P.b.dano || 160, r === "Sí" ? 160 : 80); ok.equal(P.a.energias.length, r === "Sí" ? 0 : 3); }
  P = ataque("Dark Typhlosion", "Rushing Flames"); o = P.une(P.pon(0, CH), "Fire", 2); combate(P); P.ataca("Rushing Flames"); P.sale([true, true, false]); P.di("Fire"); P.di("Fire"); P.di("Fire"); ok.equal(P.b.dano, 80); ok.equal((P.a.energias || []).length + o.energias.length, 0);
  P = mesa(["Dark Houndoom", "Dark Fire"], "Blastoise"); P.une(P.a, "Fire"); P.une(P.a, "Darkness", 2); P.ataca("Dark Fire"); ok.equal(P.b.dano, 30 + 20 + 10 + 10); ok.equal(P.a.energias.length, 2); P = ataque("Dark Houndoom", "Dark Fire", "Blastoise").ya(); ok.equal(P.b.dano, 30);
  P = mesa(["Shining Tyranitar", "Destructive Fire"], "Blastoise"); P.une(P.a, "Fire", 3); P.une(P.a, "Darkness"); P.une(P.b, "Water", 3); combate(P); P.sale([true, false, true]); P.ataca("Destructive Fire"); while (P.E.pendiente?.modo === "paso") P.haz(M.acciones(P)[0]); ok.deepEqual([P.a.energias.length, P.b.energias.length], [2, 1]);
});
test("ataques que unen Energías del mazo", () => {
  let P = ataque("Ampharos", "Attract Current", CH, [true, false, true]); arriba(P, 0, "Lightning Energy", "Lightning Energy"); P.ya(); while (P.E.pendiente?.modo === "paso") P.haz(M.acciones(P)[0]); ok.equal(P.a.energias.length, 3); P = ataque("Poliwhirl", "Belly Drum"); P.ya(); while (P.E.pendiente?.modo === "paso") P.haz(M.acciones(P)[0]); ok.equal(P.a.dano, 30); ok.equal(P.a.energias.length, 3); P = ataque("Poliwhirl", "Belly Drum"); P.a.dano = 40; P.pon(0, CH); P.ya(); ok.ok(!P.E.pendiente);
  P = ataque("Mareep", "Static Electricity"); P.pon(1, "Mareep"); arriba(P, 0, "Lightning Energy", "Lightning Energy", "Lightning Energy"); P.ya(); while (P.E.pendiente?.modo === "paso") P.haz(M.acciones(P)[0]); ok.equal(P.a.energias.length, 3); P = ataque("Ho-oh", "Stoke"); arriba(P, 0, "Fire Energy"); P.ya(); P.di("Fire"); ok.equal(P.a.energias.length, 2);
  P = ataque("Clefairy", "Squaredance"); P.pon(0, CH); arriba(P, 0, "Fire Energy", "Fire Energy", "Fire Energy", "Fire Energy"); P.ya([true, true, false]); while (P.E.pendiente?.modo === "paso") P.haz(M.acciones(P)[0]); ok.equal(P.mano(0).length, 2);
});
test("Char: la marca quema tras cada turno y sigue en la banca", () => { const P = ataque("Quilava", "Char", "Blastoise"), o = P.pon(1, CH); combate(P); P.sale([true, false]); P.ataca("Char"); ok.ok(P.b.char); ok.equal(P.b.dano, 50); P.b.activa = false; o.activa = true; P.sale([false]); P.haz({ t: "pasar" }); ok.equal(P.b.dano, 70); });
test("Conversion 1 y 2", () => { let P = ataque("Porygon", "Conversion 1").ya(); P.di("Sí"); P.di("Agua"); ok.equal(M.carta(P, P.b).debil, "agua"); const o = P.pon(1, CH); P.lanza; P.b.activa = true; P.turno(); P.lanza("Gust of Wind"); ok.equal(M.carta(P, P.b).debil, "lucha", "la banca lo deshace"); ok.ok(o.activa); P = ataque("Porygon", "Conversion 2").ya(); P.di("Fuego"); ok.equal(M.carta(P, P.a).resiste, "fuego"); });
test("ataques que reparten daño", () => {
  let P = ataque("Starmie", "Core Stream"), o = P.une(P.pon(1, CH), "Fire"), q = P.une(P.pon(1, CH), "Water"); P.une(P.b, "Fire"); P.ya(); ok.deepEqual(P.ops().sort(), ["Agua", "Fuego"]); P.di("Fuego"); ok.deepEqual([P.b.dano, o.dano, q.dano], [20, 20, 0]);
  P = ataque("Dark Tyranitar", "Fling Away", "Blastoise"); o = P.pon(1, CH); P.ya(); ok.deepEqual([P.b.dano, o.dano], [30, 30]); ok.equal(ataque("Dark Tyranitar", "Fling Away", "Blastoise").ya().b.dano, 50);
  P = ataque("Dark Weezing", "Mass Explosion", CH); o = P.pon(1, "Koffing"); q = P.pon(0, "Koffing"); P.ya(); ok.deepEqual([P.b.dano, o.dano, q.dano, P.a.dano], [60, 20, 20, 20]);
  P = ataque("Dark Arbok", "Stare", "Slowbro"); o = P.pon(1, ["Slowking", "Mind Games"]); P.ya(); P.toca(o); ok.equal(o.dano, 10); P.turno(); P.lanza("Bill"); ok.equal(P.E.pendiente?.j, 1, "el Poder ya volvió"); const Q = ataque("Dark Arbok", "Stare", ["Igglybuff", "Gaze"]); Q.sale; combate(Q); Q.sale([true]); Q.ataca("Stare"); Q.pon(0, "Alakazam"); ok.ok(!puede(Q, Q.b));
  P = ataque("Light Arcanine", "Gentle Flames", "Blastoise"); P.b.debajo = []; P.ya(); ok.equal(P.b.dano, 50); ok.equal(ataque("Light Arcanine", "Gentle Flames").ya().b.dano, 30); P = ataque("Light Arcanine", "Gentle Flames", "Pichu"); P.ya([true]); ok.equal(P.b.dano, 10);
  P = ataque("Ho-oh", "Rainbow Burn"); P.a.energias = []; for (const e of ["Fire", "Water", "Grass", "Rainbow"]) P.une(P.a, e); P.ya(); ok.equal(P.b.dano, 60); P = ataque("Feraligatr", "Riptide"); basura(P, 0, "Water Energy", "Water Energy", "Fire Energy"); P.ya(); ok.equal(P.b.dano, 30); ok.deepEqual(nombres(P.E.js[0].cementerio), ["Fire Energy"]); P = ataque("Dark Quilava", "Rushing Magma"); arriba(P, 0, "Fire Energy", "Bill", "Fire Energy", "Bill", "Bill"); P.ya(); ok.equal(P.b.dano, 40);
});
test("ataques que protegen en el turno rival", () => {
  let P = ataque("Phanpy", "Endure", "Blastoise", [true]).ya(); P.b.c = de(CH); P.une(P.b, "Water", 4); P.ataca("Double-edge", P.b); ok.equal(P.v(P.a), 10); P = ataque("Light Dewgong", "Ice Pillar"); let o = P.pon(0, CH); P.ya(); P.b.c = de("Dark Raichu"); P.b.energias = []; P.une(P.b, "Lightning", 3); combate(P); P.sale([true, true]); P.ataca("Surprise Thunder", P.b); ok.equal(o.dano, 0);
  for (const c of [true, false]) { P = ataque("Shining Mewtwo", "Reflect Shield").ya(); P.b.c = de(KARP); P.une(P.b, "Water"); combate(P); P.sale([c]); P.ataca("Tackle", P.b); ok.deepEqual([P.a.dano, P.b.dano], c ? [0, 20] : [10, 0]); }
  P = ataque("Kakuna", "Secrete Poison", KARP); o = P.pon(1, CH); P.ya(); P.une(P.b, "Water"); P.ataca("Tackle", P.b); ok.equal(P.b.est.v, 10); ok.equal(o.dano, 10); P = ataque("Umbreon", "Pursuit"); o = P.pon(1, CH); P.ya(); const d = P.b.dano; P.une(P.b, "Water"); P.haz({ t: "retirar", uid: o.uid }); ok.equal(P.b.dano, d + 10); ok.ok(o.activa);
});
test("ataques que atan al defensor", () => {
  const atado = P => { const o = P.pon(1, CH); P.une(P.b, "Water", 4); const s = P.pon(1, "Switch", "mano"); ok.ok(!M.puedeRetirar(P)); P.haz({ t: "jugar", uid: s.uid }); return !o.activa; }; ok.ok(atado(ataque("Croconaw", "Jaw Clamp").ya())); ok.ok(atado(ataque("Dark Ariados", "Poison Bind", "Blastoise", [true]).ya())); ok.ok(atado(ataque("Gloom", "Sticky Nectar", "Blastoise", [true]).ya()));
  let P = ataque("Murkrow", "Mean Look").ya(), o = P.pon(1, CH); P.une(P.b, "Water", 2); ok.ok(!M.puedeRetirar(P)); P.turno(); P.turno(); ok.ok(!M.puedeRetirar(P), "dura mientras siga activo"); P.turno(); P.pon(0, CH); P.lanza("Switch"); P.turno(); ok.ok(M.puedeRetirar(P)); ok.ok(o);
  P = ataque("Dark Octillery", "Tentacle Wrap", CH, [false]).ya(); P.pon(1, CH); P.une(P.b, "Water"); ok.ok(!M.puedeRetirar(P)); P.une(P.b, "Water"); ok.ok(M.puedeRetirar(P)); P = ataque("Dark Omastar", "Dark Tentacle", "Charmander"); P.b.c = de(PIKA); P.ya(); P.b.nueva = false; ok.deepEqual(M.objetivosJugar(P, P.pon(1, "Raichu", "mano")), []);
});
test("Triggered Poison y Lock-on", () => {
  let P = ataque("Crobat", "Triggered Poison").ya(); const e = P.pon(1, "Fire Energy", "mano"); P.haz({ t: "jugar", uid: e.uid, objetivo: P.b.uid }); ok.equal(P.b.est.v, 10);
  P = ataque("Magnemite", "Lock-on", "Blastoise").ya(); P.turno(); P.a.energias = []; P.paga("Electric Bolt"); combate(P); P.sale([false, false]); P.ataca("Electric Bolt"); ok.equal(P.b.dano, 50); ok.equal(P.b.est.s, "paralizado");
});
test("Eerie Howl, Provoke, Tusk Toss y Flash Touch", () => {
  let P = ataque("Dark Houndoom", "Eerie Howl"); P.pon(1, PIKA, "mano"); P.pon(1, "Bill", "mano"); P.ya(); ok.equal(porId[M.laActiva(P, 1).c].nombre, "Pikachu"); ok.equal(P.E.js[1].mesa.length, 2);
  P = ataque("Dark Ursaring", "Provoke"); P.pon(1, PIKA, "mano"); P.pon(0, KARP, "mano"); P.ya(); ok.equal(P.E.pendiente.j, 0); P.di("Pikachu"); ok.equal(P.E.pendiente.j, 1); P.di("Magikarp"); ok.deepEqual(P.E.js.map(K => K.mesa.length), [2, 2]);
  for (const c of [true, false]) { P = ataque("Dark Donphan", "Tusk Toss", "Blastoise"); const o = P.pon(1, CH); P.une(P.b, "Water"); P.ya([c]); ok.ok(o.activa); ok.equal(P.E.js[1].mesa.length, c ? 1 : 2); if (c) ok.ok(P.mano(1).includes("Blastoise") && P.mano(1).includes("Water Energy")); }
  P = ataque("Light Ledian", "Flash Touch"); const o = P.pon(0, CH); P.ya(); ok.ok(o.activa); const s = P.pon(1, "Sleep!", "mano"); P.sale([true]); P.haz({ t: "jugar", uid: s.uid }); ok.ok(!o.est);
});
test("Energías del rival: Energy Cycle, Magnetic Lines, Twister, Psykiss", () => {
  let P = ataque("Xatu", "Energy Cycle", "Blastoise", [true]), o = P.pon(1, CH); P.une(P.b, "Double Colorless"); P.ya(); ok.equal(o.energias.length, 1); P = ataque("Dark Magneton", "Magnetic Lines", "Charizard"); o = P.pon(1, CH); P.une(P.b, "Double Colorless"); P.une(P.b, "Fire"); P.ya(); ok.deepEqual(nombres(o.energias), ["Fire Energy"]);
  P = ataque("Kingdra", "Twister", "Blastoise"); P.une(P.b, "Fire", 3); P.ya([true, true]); ok.equal(P.b.energias.length, 1); ok.equal(ataque("Kingdra", "Twister", "Blastoise", [false, false]).ya().b.dano, 0); P = ataque("Smoochum", "Psykiss"); P.une(P.b, "Rainbow"); const n = P.E.js[1].mazo.length; P.ya([true]); ok.equal(P.b.energias.length, 0); ok.equal(P.E.js[1].mazo.length, n);
});
test("evolucionar y desandar con ataques", () => {
  let P = ataque("Light Wigglytuff", "Evolution Song"); const p = P.pon(0, PIKA); P.b.c = de("Charmander"); arriba(P, 1, "Charmeleon"); arriba(P, 0, "Raichu"); P.ya(); ok.equal(P.E.pendiente.j, 1); P.toca(P.b); if (P.ops().includes("Charmeleon")) P.di("Charmeleon"); ok.equal(porId[M.laActiva(P, 1).c].nombre, "Charmeleon"); P.toca(p); if (P.E.pendiente?.modo === "paso") P.di("Raichu"); ok.equal(porId[P.E.js[0].mesa[1].c].nombre, "Raichu");
  P = ataque("Jumpluff", "Evolutionary Spore"); const h = [P.pon(0, "Hoppip"), P.pon(0, "Hoppip")]; arriba(P, 0, "Skiploom", "Skiploom"); P.ya(); P.toca(h[0]); while (P.E.pendiente?.modo === "paso") P.haz(M.acciones(P)[0]); ok.deepEqual(nombres(P.E.js[0].mesa).sort(), ["Jumpluff", "Skiploom", "Skiploom"]);
  P = ataque("Dark Omastar", "Prehistoric Water", "Charmeleon"); P.b.debajo = [{ uid: 4001, c: de("Charmander") }]; P.b.dano = 60; P.pon(1, CH); P.ya([true]); ok.ok(nombres(P.E.js[1].mazo).includes("Charmeleon")); ok.ok(nombres(P.E.js[1].cementerio).includes("Charmander"), "con 60 de daño, Charmander cae"); ok.equal(P.E.js[0].premios.length, 5);
});
test("cada jugador elige: Fish Out, Mysterious Wing, Searchlight, Flipper Stroke, Gold Scale", () => {
  let P = ataque("Light Slowbro", "Fish Out"); basura(P, 1, PIKA, "Raichu", "Bill"); basura(P, 0, PIKA); P.ya(); ok.equal(P.E.pendiente.j, 1); P.di("Pikachu"); P.no(); P.no(); ok.deepEqual(nombres(P.E.js[1].cementerio), ["Raichu", "Bill"]); ok.equal(P.E.js[0].cementerio.length, 1);
  for (const [n, a, l] of [["Light Venomoth", "Mysterious Wing", null], ["Light Lanturn", "Searchlight", [true]]]) { P = ataque(n, a, CH, l); basura(P, 1, PIKA); basura(P, 0, PIKA); P.ya(); P.di("Pikachu"); P.di("Pikachu"); ok.deepEqual([P.mano(0), P.mano(1).slice(0, 1)], [["Pikachu"], ["Pikachu"]]); }
  P = ataque("Light Golduck", "Flipper Stroke"); arriba(P, 1, "Bill", "Bill", "Bill"); arriba(P, 0, "Fire Energy", "Bill", "Double Colorless Energy", "Water Energy"); P.ya(); ok.equal(P.E.pendiente.j, 0); ok.deepEqual(P.ops(), ["Fire Energy"]); P.di("Fire"); ok.deepEqual(P.mano(0), ["Fire Energy"]); P = ataque("Shining Magikarp", "Gold Scale").ya(); P.di("No"); P.di("Sí"); ok.deepEqual(P.E.js.map(K => K.mano.length), [2, 1]);
});
test("cartas unidas: Grab, Swipe y Plunder", () => {
  const con = P => { P.o = P.pon(1, CH); P.b.armas = [{ uid: 4100, c: de("Focus Band"), de: 1 }]; P.o.armas = [{ uid: 4101, c: de("Gold Berry"), de: 1 }]; return P; }; let P = con(ataque("Aipom", "Grab")).ya(); P.di("Gold Berry"); ok.ok(!P.o.armas && P.b.armas); ok.ok(P.E.js[1].mazo.concat(P.E.js[1].mano).some(i => i.uid === 4101)); P = con(ataque("Sneasel", "Swipe")).ya([true]); ok.ok(!P.o.armas && !P.b.armas); P = con(ataque("Houndour", "Plunder")); P.b.dano = 110; P.ya(); ok.ok(!P.E.js[1].mesa.includes(P.b), "Focus Band ya no estaba"); ok.ok(P.o.armas);
});
test("Mirror Move, Sketch, Genetic Memory y Perish Song", () => {
  for (const n of ["Pidgeotto", "Spearow"]) { const P = ataque(n, "Mirror Move"); P.a.golpe = { n: 30, t: 4, activo: true }; P.a.recibio = { t: 4, l: [["dormido", 0]], q: 0 }; P.ya(); ok.equal(P.b.dano, 30); } { const P = ataque("Spearow", "Mirror Move"); P.a.golpe = { n: 30, t: 2 }; P.ya(); ok.equal(P.b.dano, 0); }
  let P = mesa(CH, "Smeargle"); P.b.c = de("Smeargle", "Sketch"); P.une(P.a, "Water", 4); P.une(P.b, "Water", 2); P.pon(0, CH); P.b.efs = [{ r: "escudo", hasta: 5 }]; P.a.dano = 0; P.ataca("Double-edge"); ok.equal(P.a.dano, 80); P.b.nueva = false; P.ataca("Sketch", P.b); ok.ok(!P.E.js[0].mesa.includes(P.a), "Smeargle devuelve Double-edge");
  P = ataque("Kingdra", "Genetic Memory"); P.a.debajo = [{ uid: 4001, c: de("Horsea") }, { uid: 4002, c: de("Seadra") }]; P.ya(); ok.ok(P.E.pendiente || P.b.dano || P.E.activo === 1); P = ataque("Misdreavus", "Perish Song"); P.pon(1, CH); P.b.est = { s: "dormido" }; P.b.atacado = { n: "Night Eyes", t: 3 }; P.ya(); ok.ok(!P.E.js[1].mesa.includes(P.b)); P = ataque("Misdreavus", "Perish Song"); P.b.est = { s: "dormido" }; P.ya(); ok.ok(P.E.js[1].mesa.includes(P.b));
});
test("Pilfer, Return Home, Incinerate, Prophecy, Terrorize y Sweet Scent", () => {
  let P = ataque("Aipom", "Pilfer"); P.pon(0, CH); basura(P, 0, "Bill"); P.ya([true]); ok.ok(!P.E.js[0].mesa.includes(P.a)); ok.equal(P.E.js[0].cementerio.length, 0); P = ataque("Light Machoke", "Return Home"); P.pon(0, CH); P.ya(); ok.equal(P.E.js[0].mesa.length, 1); P = ataque("Dark Quilava", "Incinerate"); const [b] = arriba(P, 1, "Bill"); P.ya(); ok.ok(P.E.js[1].cementerio.some(i => i.uid === b.uid));
  for (const n of ["Xatu", "Hypno"]) { P = ataque(n, "Prophecy"); arriba(P, 1, "Bill", "Switch", "Potion"); P.ya(); P.di("El mazo rival"); P.di("Potion"); P.no(); ok.deepEqual(P.mano(1), ["Potion"]); } P = ataque("Stantler", "Terrorize").ya(); P.di("Double-edge"); P.une(P.b, "Water", 4); ok.ok(M.ataquesDe(P, P.b).find(x => x.a.nombre === "Double-edge").no); P = ataque("Stantler", "Terrorize", "Blastoise").ya(); ok.ok(!P.E.pendiente);
  P = ataque("Bayleef", "Sweet Scent"); P.a.dano = 30; P.b.dano = 30; P.ya([true]); ok.deepEqual([P.a.dano, P.b.dano], [10, 30]); P = ataque("Bayleef", "Sweet Scent"); P.a.dano = 30; P.b.dano = 30; P.ya([false]); ok.deepEqual([P.a.dano, P.b.dano], [30, 10]);
});

/* --- Metal Energy (reglas del formato Base a Neo) --- */
test("Metal Energy también reduce en 10 el daño propio de un ataque (recoil)", () => {
  const P = mesa("Chansey", "Chansey"); P.a.energias = [{ uid: 7001, c: de("Metal Energy") }]; P.paga("Double-edge"); combate(P); P.ataca("Double-edge");
  ok.equal(P.b.dano, 70, "al defensor"); ok.equal(P.a.dano, 70, "a sí mismo");
});
test("Metal Energy no reduce el daño de un Poder (Dark Golbat)", () => {
  const P = mesa("Zubat", "Chansey"); P.a.nueva = false; P.b.energias = [{ uid: 7002, c: de("Metal Energy") }];
  const g = P.pon(0, "Dark Golbat", "mano"); P.haz({ t: "jugar", uid: g.uid, objetivo: P.a.uid }); while (P.E.pendiente) P.haz(M.acciones(P)[0]);
  ok.equal(P.b.dano, 10);
});

/* --- Estadios y Herramientas de Neo que faltaban por cubrir --- */
test("Healing Field: con cara cura 20 al activo, una vez por turno", () => {
  const P = mesa(CH, CH); P.a.dano = 30; P.sale([true]); const s = P.lanza("Healing Field");
  ok.ok(puede(P, s)); poder(P, s, "Healing Field"); ok.equal(P.a.dano, 10); ok.ok(!puede(P, s), "una vez por turno");
  const Q = mesa(CH, CH); Q.a.dano = 30; Q.sale([false]); poder(Q, Q.lanza("Healing Field"), "Healing Field"); ok.equal(Q.a.dano, 30, "con cruz no cura");
});
test("Lucky Stadium: con cara roba una carta", () => {
  const P = mesa(CH, CH); P.sale([true]); const n = P.mano(0).length; poder(P, P.lanza("Lucky Stadium"), "Lucky Stadium"); ok.equal(P.mano(0).length, n + 1);
  const Q = mesa(CH, CH); Q.sale([false]); const m = Q.mano(0).length; poder(Q, Q.lanza("Lucky Stadium"), "Lucky Stadium"); ok.equal(Q.mano(0).length, m, "con cruz no roba");
});
test("Energy Stadium: con cara recupera una Energía básica del descarte", () => {
  const P = mesa(CH, CH); basura(P, 0, "Fire Energy"); P.sale([true]); poder(P, P.lanza("Energy Stadium"), "Energy Stadium"); while (P.E.pendiente) P.haz(M.acciones(P)[0]);
  ok.ok(P.mano(0).includes("Fire Energy")); ok.equal(P.E.js[0].cementerio.length, 0);
});
test("Radio Tower: mira el mazo sin cambiarlo, una vez por turno", () => {
  const P = mesa(CH, CH); const mazo = P.E.js[0].mazo.length, mano = P.mano(0).length; const s = P.lanza("Radio Tower");
  ok.ok(puede(P, s)); poder(P, s, "Radio Tower"); ok.equal(P.E.js[0].mazo.length, mazo); ok.equal(P.mano(0).length, mano); ok.ok(!puede(P, s), "una vez por turno");
});
test("Sprout Tower: los ataques de Pokémon incoloros hacen 30 menos", () => {
  const sin = mesa("Fearow", CH); sin.paga("Drill Peck"); combate(sin); sin.ataca("Drill Peck"); ok.equal(sin.b.dano, 40);
  const con = mesa("Fearow", CH); con.paga("Drill Peck"); con.lanza("Sprout Tower"); combate(con); con.ataca("Drill Peck"); ok.equal(con.b.dano, 10);
});
test("Broken Ground Gym: los básicos pagan una Energía más para retirarse", () => {
  const P = mesa("Rattata", CH); ok.equal(M.retirada(P, 0), 0); P.lanza("Broken Ground Gym"); ok.equal(M.retirada(P, 0), 1);
  const Q = mesa("Fearow", CH); const r = M.retirada(Q, 0); Q.lanza("Broken Ground Gym"); ok.equal(M.retirada(Q, 0), r, "las evoluciones no suben");
});
test("Rocket's Hideout: los Pokémon Oscuros ganan 20 de vida", () => {
  const P = mesa("Dark Gyarados", CH); const base = M.vidaMax(P, 0, P.a); P.lanza("Rocket's Hideout"); ok.equal(M.vidaMax(P, 0, P.a), base + 20);
});
test("Miracle Berry quita los estados del Pokémon y se descarta", () => {
  const P = mesa(CH, CH); P.a.armas = [{ uid: 4200, c: de("Miracle Berry"), de: 0 }]; P.a.est = { s: "confundido" }; P.turno();
  ok.ok(!P.a.est, "sin estados"); ok.ok(!P.a.armas, "se descarta"); ok.ok(P.E.js[0].cementerio.some(i => i.uid === 4200));
});
test("Balloon Berry: retirarse no cuesta Energía y la carta se descarta", () => {
  const P = mesa(CH, CH); const o = P.pon(0, PIKA); P.a.armas = [{ uid: 4300, c: de("Balloon Berry"), de: 0 }];
  ok.equal(M.retirada(P, 0), 0); P.haz({ t: "retirar", uid: o.uid }); ok.ok(o.activa); ok.ok(P.E.js[0].cementerio.some(i => i.uid === 4300));
});
test("Counterattack Claws: al recibir daño, con cara hace 20 al atacante y se descarta", () => {
  const P = mesa("Rattata", CH); P.b.armas = [{ uid: 4400, c: de("Counterattack Claws"), de: 1 }]; P.paga("Bite"); combate(P); P.sale([true]); P.ataca("Bite");
  ok.equal(P.a.dano, 20, "el atacante recibe 20"); ok.ok(!P.b.armas, "se descarta"); ok.ok(P.E.js[1].cementerio.some(i => i.uid === 4400));
});

test("IA contra IA con mazos al azar de Neo y Base: nada se rompe, se pierde ni se duplica", () => {
  const cs = J.cartas.filter(c => /^(Neo|Base|Fossil|Team)/.test(c.edicion)), poke = cs.filter(c => c.tipo === "criatura" && !c.fosil), ent = cs.filter(c => c.tipo !== "criatura" && c.tipo !== "recurso"), en = J.cartas.filter(c => c.tipo === "recurso" && !c.da && c.edicion === "Base Set");
  const mazo = s => { const n = {}; let q = 0; const mas = (c, k) => { n[c.id] = (n[c.id] || 0) + k; q += k; }; for (let k = 0; k < 6; k++) { const l = [poke[(s * 37 + k * 101) % poke.length]]; while (l[0].evolucionaDe) l.unshift(porId[l[0].evolucionaDe]); l.forEach((c, z) => mas(c, z ? 2 : 3)); } for (let k = 0; k < 14; k++) mas(ent[(s * 11 + k * 7) % ent.length], 1); for (let k = 0; q < 60; k++) mas(en[k % en.length], 1); return { cartas: n }; };
  for (let s = 0; s < 10; s++) { const P = M.crear(J, mazo(s), mazo(s + 53), { semilla: s + 1 }); let n = 0, tot = 0; const cuenta = () => { const u = [], ve = i => { u.push(i.uid); for (const z of ["energias", "debajo", "armas"]) (i[z] || []).forEach(ve); }; for (const K of P.E.js) for (const z of ["mazo", "mano", "cementerio", "premios", "reliquias", "mesa", "apartada"]) (K[z] || []).forEach(ve); if (P.E.guion?.carta) ve(P.E.guion.carta); return u; }; tot = cuenta().length;
    while (P.E.ganador === null && n++ < 3000) { const a = IA.elegir(P); ok.equal(M.aplicar(P, a), "", JSON.stringify(a)); const u = cuenta(); ok.equal(u.length, tot, P.E.log.slice(-4).join(" / ")); ok.equal(new Set(u).size, tot); } ok.notEqual(P.E.ganador, null); }
});

/* --- Reglas de los tipos de Entrenador --- */
test("Entrenadores normales: sin límite por turno y van al descarte", () => { const P = mesa(CH, CH); P.lanza("Bill"); P.lanza("Bill"); ok.deepEqual(nombres(P.E.js[0].cementerio), ["Bill", "Bill"]); });
test("Estadio: uno solo en juego, otro lo descarta y no se repite el mismo nombre", () => {
  const P = mesa(CH, CH); P.lanza("Sprout Tower"); ok.equal(M.jugable(P, P.pon(0, "Sprout Tower", "mano")), "Ya hay un Sprout Tower en juego");
  P.lanza("Ecogym"); ok.deepEqual(nombres(P.E.js[0].reliquias), ["Ecogym"]); ok.ok(nombres(P.E.js[0].cementerio).includes("Sprout Tower"));
});
test("Herramienta: una por Pokémon", () => { const P = mesa(CH, CH); P.lanza("Focus Band", { objetivo: P.a.uid }); const g = P.pon(0, "Gold Berry", "mano"); ok.equal(M.jugable(P, g), "Cada Pokémon lleva solo una Herramienta"); ok.deepEqual(M.objetivosJugar(P, g), []); P.pon(0, PIKA); ok.equal(M.jugable(P, g), ""); });
