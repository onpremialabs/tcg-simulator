"use strict";
/* Mesa de pruebas de Pokémon: dos activos frente a frente y atajos para jugar cartas, atacar y elegir. */
const ok = require("node:assert/strict");
const M = require("../motor.js"), PL = require("../plantillas.js");
const J = PL.find(t => t.id === "pokemon").crear(), porId = Object.fromEntries(J.cartas.map(c => [c.id, c]));
/* Carta por nombre; con ataque o poder, la versión que lo lleva. */
const de = (n, x) => { const l = J.cartas.filter(c => c.nombre === n && (!x || c.ataques.some(a => a.nombre === x) || c.poderes.some(p => p.nombre === x))); const c = l.find(c => c.edicion === "Base Set") || l[0]; ok.ok(c, n + " " + (x || "")); return c.id; };
const quien = n => Array.isArray(n) ? de(...n) : de(n), COLOR = { fuego: "Fire", agua: "Water", planta: "Grass", rayo: "Lightning", psiquico: "Psychic", lucha: "Fighting", incoloro: "Water", oscuridad: "Darkness", metal: "Metal" };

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
module.exports = { J, M, porId, de, mesa, suerte };
