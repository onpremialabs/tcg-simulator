"use strict";
/* Mitos y Leyendas: reglas del manual y cartas reales. */
const test = require("node:test"), ok = require("node:assert/strict");
const C = require("../catalogo.js"), M = require("../motor.js"), IA = require("../ia.js"), PL = require("../plantillas.js");
const J = PL.find(t => t.id === "primera").crear();

/* Partida en la Vigilia del jugador 0, con las manos vacías y oro de sobra. */
function mesa() {
  const P = M.crear(J, J.mazos[0], J.mazos[1], { semilla: 4, empieza: 0 }); P.haz = a => ok.equal(M.aplicar(P, a), "");
  P.haz({ t: "mantener" }); P.haz({ t: "mantener" }); let u = 5000;
  for (const K of P.E.js) { K.mano = []; K.recurso = K.recursoMax = 9; K.jugadas = 3; }
  P.pon = (j, c, z = "mesa") => { const i = { uid: ++u, c, modF: 0, temF: 0, dano: 0, agotada: false, mareo: false, barrera: false, mudo: false }; P.E.js[j][z].push(i); return i; };
  P.lanza = (c, objetivo) => { const i = P.pon(0, c, "mano"); P.haz({ t: "jugar", uid: i.uid, objetivo }); return i; };
  return P;
}
const [YO, EL] = [0, 1], mazo = (P, j) => P.E.js[j].mazo.length;

test("catálogo: 1005 cartas de ocho ediciones y mazos legales", () => {
  ok.equal(J.cartas.length, 1005); const n = {}; J.cartas.forEach(c => n[c.edicion] = (n[c.edicion] || 0) + 1);
  ok.deepEqual(n, { "El Reto": 126, "El Reto: Extensión": 48, "Mundo Gótico": 126, "Mundo Gótico: Extensión": 48, "La Ira del Nahual": 126, Ragnarok: 125, "La Cofradía": 170, "Espíritu de Dragón": 236 });
  ok.ok(J.cartas.every(c => /^\w+\/\w+$/.test(c.imagen) || !c.imagen && /^(co|es)/.test(c.id))); for (const m of J.mazos) ok.deepEqual(C.validarMazo(J, m), [], m.nombre);
  /* Lo que no se ejecuta lo dice; nunca a medias. */
  ok.ok(J.cartas.every(c => !(c.pendiente && (c.habilidades.length || c.palabras.some(p => !/^(unica|sin_limite)$/.test(p))))));
});
test("copias: hasta tres de cada carta, oros incluidos, y una de las únicas", () => {
  const n = id => C.copiasDe(J, J.cartas.find(c => c.id === id)); for (const id of ["el004", "el002", "ir109", "mu071"]) ok.equal(n(id), 3, id);
  for (const id of ["el162", "ir058", "ir079", "mu011", "mu012", "mu139", "ra009", "ra017", "ra034"]) ok.equal(n(id), 1, id); ok.equal(n("ra087"), Infinity); /* su texto lo permite */
  const m = { cartas: { el002: 4, el162: 2 } }; ok.match(C.validarMazo(J, m).join(), /4 copias de «Espada Real» y el máximo es 3.*Walkirias» y es carta única/);
  for (const z of J.mazos) for (const [k, q] of Object.entries(z.cartas)) ok.ok(q <= n(k), z.nombre + " " + k);
});
test("galería: cada carta tiene su imagen en el archivo que indica", () => {
  const fs = require("fs"), dir = require("path").join(__dirname, "../galeria"); for (const f of fs.readdirSync(dir)) require("path").extname(f) === ".js" && !f.startsWith("pk_") && require(dir + "/" + f);
  ok.deepEqual(J.cartas.filter(c => c.imagen && !/^data:image\/webp;base64,/.test(Galeria[c.imagen] || "")).map(c => c.id), []); ok.equal(Object.keys(Galeria).length, 599);
});
test("inicio: ocho cartas, oro inicial fuera del mazo y cambio de mano por una menos", () => {
  const P = M.crear(J, J.mazos[0], J.mazos[1], { semilla: 1, empieza: 0 }), K = P.E.js[0]; ok.deepEqual([K.mano.length, K.recursos.length, K.mazo.length], [8, 1, 41]);
  ok.equal(M.aplicar(P, { t: "cambiar" }), ""); ok.equal(K.mano.length, 7); M.aplicar(P, { t: "mantener" }); ok.equal(M.decide(P), 1); M.aplicar(P, { t: "mantener" }); ok.equal(M.fase(P).nombre, "Vigilia"); ok.equal(K.mano.length, 7);
});
test("se roba al final del turno y ahí se revisa el límite de ocho", () => {
  const P = mesa(); for (let i = 0; i < 8; i++) P.pon(YO, "el004", "mano"); P.haz({ t: "pasar" }); ok.equal(P.E.pendiente.t, "descartar"); ok.equal(P.E.js[0].mano.length, 9); P.haz({ t: "descartar", uid: P.E.js[0].mano[0].uid }); ok.equal(P.E.activo, 1);
});
test("oro: solo al empezar la Vigilia y uno por turno", () => {
  const P = mesa(), a = P.pon(YO, "el002", "mano"), b = P.pon(YO, "el002", "mano"); P.haz({ t: "jugar", uid: a.uid }); ok.match(M.jugable(P, b), /Ya bajaste/);
  const Q = mesa(), c = Q.pon(YO, "el002", "mano"); Q.lanza("el003"); ok.match(M.jugable(Q, c), /antes de jugar/);
});
test("combate: la diferencia bota cartas; con empate mueren ambos sin daño", () => {
  for (const [bloquea, daño, quedan] of [["el003", 2, [1, 0]], ["el004", 0, [0, 0]], [null, 3, [1, 0]]]) {
    const P = mesa(), x = P.pon(YO, "el004"), y = bloquea && P.pon(EL, bloquea), n = mazo(P, EL); P.haz({ t: "pasar" }); P.haz({ t: "atacar", uids: [x.uid] }); if (y) P.haz({ t: "bloquear", pares: { [x.uid]: y.uid } });
    ok.equal(n - mazo(P, EL), daño); ok.deepEqual(P.E.js.map(K => K.mesa.length), quedan);
  }
});
test("guerra de talismanes: empieza quien bloquea y se alternan", () => {
  const P = mesa(), x = P.pon(YO, "el003"), y = P.pon(EL, "ra102"); P.pon(EL, "el031", "mano"); const t = P.pon(YO, "ra040", "mano"), n = mazo(P, EL);
  P.haz({ t: "pasar" }); P.haz({ t: "atacar", uids: [x.uid] }); P.haz({ t: "bloquear", pares: { [x.uid]: y.uid } }); ok.deepEqual([P.E.pendiente.t, P.E.pendiente.j], ["guerra", 1]);
  P.haz({ t: "pasar" }); ok.equal(P.E.pendiente.j, 0); P.haz({ t: "jugar", uid: t.uid, objetivo: y.uid }); while (P.E.pendiente && P.E.pendiente.t === "guerra") P.haz({ t: "pasar" });
  ok.equal(P.E.js[1].mesa.length, 0); ok.equal(P.E.js[0].mesa.length, 1); ok.equal(n - mazo(P, EL), 1); /* el ejemplo del manual: Nanna rompe la defensa y daña */
});
test("armas: van a un aliado, le dan su efecto y caen con él", () => {
  const P = mesa(), a = P.pon(YO, "el003"); P.lanza("ir046", a.uid); ok.equal(M.fuerza(P, 0, a), 2); ok.ok(M.tiene(P, a, "esquiva"));
  const b = P.pon(YO, "ir046", "mano"); ok.match(M.jugable(P, b), /Nadie puede/); P.pon(YO, "ir037", "reliquias"); ok.equal(M.jugable(P, b), "");
  P.lanza("ir002".replace("ir002", "el020"), a.uid); ok.ok(P.E.js[0].cementerio.some(i => i.c === "ir046"));
});
test("buscar: se elige del mazo, puede declinarse y el rival no ve las opciones", () => {
  const P = mesa(); P.lanza("el001"); const p = P.E.pendiente; ok.equal(p.t, "elegir"); ok.ok(p.ops.length > 3); ok.deepEqual(M.vista(P, 1).pendiente.ops, []);
  const n = mazo(P, YO); P.haz({ t: "elegir", uid: p.ops[0].uid }); ok.equal(mazo(P, YO), n - 1); ok.equal(P.E.js[0].mano[0].uid, p.ops[0].uid); P.lanza("el001"); P.haz({ t: "pasar" }); ok.equal(P.E.pendiente, null);
});
test("anular: el rival responde y otra anulación la contesta", () => {
  const P = mesa(); P.pon(EL, "el162", "mano"); const w = P.pon(YO, "ir005", "mano"), n = mazo(P, EL); P.lanza("mu019"); ok.deepEqual([P.E.pendiente.t, P.E.pendiente.j], ["responder", 1]);
  const Q = M.clonar(P); M.aplicar(Q, { t: "jugar", uid: Q.E.js[1].mano[0].uid }); ok.equal(Q.E.pendiente.j, 0); const R = M.clonar(Q); M.aplicar(Q, { t: "pasar" }); ok.equal(mazo(Q, EL), n); M.aplicar(R, { t: "jugar", uid: w.uid }); ok.equal(mazo(R, EL), n - 3);
});
test("razas y tótems: bonos continuos, costes y bloqueo restringido", () => {
  const P = mesa(), k = P.pon(YO, "mu071"), v = P.pon(YO, "mu072"); ok.equal(M.fuerza(P, 0, v), 1); P.pon(YO, "mu128", "reliquias"); ok.equal(M.fuerza(P, 0, v), 2); ok.equal(M.fuerza(P, 0, k), 5);
  P.pon(EL, "ir035", "reliquias"); ok.equal(M.costeDe(P, 0, P.idx.mu072), 3); const cab = P.pon(EL, "el107"), otro = P.pon(EL, "el004"), m = P.pon(YO, "mu084");
  ok.equal(M.puedeBloquear(P, m.uid, cab), false); ok.equal(M.puedeBloquear(P, m.uid, otro), true);
});
test("duración: «este turno» se acaba y «el próximo turno» alcanza al rival", () => {
  const P = mesa(), a = P.pon(YO, "el003"), r = P.pon(EL, "el004"); P.lanza("el031", a.uid); P.lanza("mu003", r.uid); ok.equal(M.fuerza(P, 0, a), 4); P.haz({ t: "pasar" }); while (P.E.activo === 0) P.haz({ t: "pasar" });
  ok.equal(M.fuerza(P, 0, a), 1); ok.deepEqual(M.atacantes(P), []); P.E.js[1].mano = []; while (P.E.activo === 1) M.aplicar(P, IA.elegir(P)); ok.equal(M.tiene(P, r, "solo_bloquea"), false);
});
test("control: el aliado tomado vuelve al cementerio de su dueño", () => {
  const P = mesa(); P.lanza("mu029"); const p = P.E.pendiente, o = p.ops.find(x => P.idx[x.c].fuerza <= 3); P.haz({ t: "elegir", uid: o.uid }); const i = P.E.js[0].mesa.find(x => x.uid === o.uid); ok.ok(i);
  if (P.E.pendiente) P.haz(M.acciones(P)[0]); P.lanza("el020", i.uid); ok.ok(P.E.js[1].cementerio.some(x => x.uid === o.uid));
});
test("mazo armado: para cada raza sale completo, legal y sin cartas pendientes", () => {
  for (const f of J.facciones) { const m = C.completarMazo(J, { id: "x", nombre: "x", cartas: {} }, [f.id]); ok.deepEqual(C.validarMazo(J, m), [], f.id); ok.ok(Object.keys(m.cartas).every(k => !J.cartas.find(c => c.id === k).pendiente)); ok.ok(Object.keys(m.cartas).some(k => J.cartas.find(c => c.id === k).faccion === f.id)); }
});
test("los ocho mazos se enfrentan entre sí sin jugadas ilegales ni cartas perdidas", () => {
  for (let a = 0; a < 8; a++) { const b = (a + 3) % 8, P = M.crear(J, J.mazos[a], J.mazos[b], { semilla: a }); let n = 0;
    while (P.E.ganador === null && n++ < 4000) { ok.equal(M.aplicar(P, IA.elegir(P)), ""); ok.equal(P.E.js.reduce((q, K) => q + K.mazo.length + K.mano.length + K.cementerio.length + K.recursos.length + K.reliquias.length + K.mesa.reduce((w, i) => w + 1 + (i.armas || []).length, 0), P.E.pila ? 1 : 0), 100); } ok.notEqual(P.E.ganador, null); }
});

test("ediciones nuevas: las reimpresiones iguales heredan habilidad e imagen y las demás no toman una ajena", () => {
  const co = J.cartas.filter(c => c.edicion === "La Cofradía"), viejas = J.cartas.filter(c => /^(el|mu|ir|ra)/.test(c.id)), con = co.filter(c => c.imagen); ok.equal(con.length, 58);
  for (const c of con) { const v = viejas.find(x => x.imagen === c.imagen); ok.equal(v.nombre, c.nombre); ok.deepEqual([c.coste, c.fuerza, c.tipo], [v.coste, v.fuerza, v.tipo], c.nombre); }
  ok.ok(J.cartas.filter(c => c.edicion === "Espíritu de Dragón").every(c => !c.imagen && !c.ambiente)); for (const f of ["kami", "xian", "criaturas", "campeon"]) ok.ok(J.cartas.filter(c => c.faccion === f).length > 20, f);
});
test("Espíritu de Dragón: razas, armas y buscas condicionadas", () => {
  const P = mesa(), a = P.pon(YO, "es019"), n = M.fuerza(P, 0, a); P.pon(YO, "es001"); ok.equal(M.fuerza(P, 0, a), n + 2); /* Bishamon: +1 por el otro Kami y +1 de Hotei */
  const Q = mesa(), x = Q.pon(YO, "es008"), y = Q.pon(EL, "es008"), f = M.fuerza(Q, 0, x); Q.lanza("es218", x.uid); ok.equal(M.fuerza(Q, 0, x), f + 2); Q.lanza("es206", y.uid); ok.equal(M.fuerza(Q, 1, y), Math.max(0, f - 3));
  const R = mesa(); ok.notEqual(M.jugable(R, R.pon(YO, "es153", "mano")), ""); R.pon(YO, "es040"); R.lanza("es153"); ok.equal(R.E.pendiente && R.E.pendiente.t, "elegir");
});
test("todas las habilidades nuevas se juegan sin errores contra la IA", () => {
  for (const pre of ["co", "es"]) for (let s = 0; s < 12; s++) {
    const l = J.cartas.filter(c => c.id.startsWith(pre) && (!c.pendiente || c.tipo === "recurso")), m = k => { const r = {}; let q = 0, i = s * 7 + k * 3; for (const c of l.filter(c => c.tipo === "recurso" && !c.habilidades.length).slice(0, 6)) { r[c.id] = 3; q += 3; } while (q < 50) { const c = l[(i++ * 13 + Math.floor(i / l.length)) % l.length]; if (c.tipo !== "recurso" && !r[c.id]) { r[c.id] = 1; q++; } } return { id: "m" + k, nombre: "M" + k, cartas: r }; };
    const P = M.crear(J, m(0), m(1), { semilla: s + 1, empieza: s % 2 }); let n = 0; while (P.E.ganador === null && n++ < 4000) ok.equal(M.aplicar(P, IA.elegir(P)), "");
    ok.notEqual(P.E.ganador, null, pre + s);
  }
});
