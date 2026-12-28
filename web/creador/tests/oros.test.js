"use strict";
/* Cada Oro recuerda si está en la reserva o pagado. */
const test = require("node:test"), ok = require("node:assert/strict");
const M = require("../motor.js"), PL = require("../plantillas.js");
const J = PL.find(t => t.id === "primera").crear();

test("un Oro nuevo entra a la reserva y los gastados siguen en pagados hasta recuperarse", () => {
  const P = M.crear(J, J.mazos[0], J.mazos[1], { semilla: 4, empieza: 0 }), K = P.E.js[0];
  const oro = n => ({ uid: n, c: J.cartas.find(c => c.tipo === "recurso").id }), ids = l => l.map(i => i.uid);
  K.recursos = [oro(1), oro(2), oro(3)]; K.recurso = K.recursoMax = 3;
  ok.deepEqual(M.orosDe(P, 0).map(ids), [[1, 2, 3], []]);
  K.recurso = 1; // paga dos
  ok.deepEqual(M.orosDe(P, 0).map(ids), [[3], [1, 2]]);
  K.recursos.push(oro(4)); K.recurso = 2; K.recursoMax = 4; // baja un Oro
  ok.deepEqual(M.orosDe(P, 0).map(ids), [[3, 4], [1, 2]]);
  K.recurso = 3; // recupera uno
  ok.deepEqual(M.orosDe(P, 0).map(ids), [[1, 3, 4], [2]]);
  K.recurso = 4; // agrupación
  ok.deepEqual(M.orosDe(P, 0).map(ids), [[1, 2, 3, 4], []]);
});

/* Partida en la vigilia del jugador 0 con los Oros indicados en cada lado. */
function mesa(mios, suyos) {
  const P = M.crear(J, J.mazos[0], J.mazos[1], { semilla: 4, empieza: 0 }); let u = 5000;
  P.haz = a => ok.equal(M.aplicar(P, a), ""); P.haz({ t: "mantener" }); P.haz({ t: "mantener" });
  const liso = J.cartas.find(c => c.tipo === "recurso" && !c.habilidades.length).id;
  P.nueva = c => ({ uid: ++u, c, modF: 0, temF: 0, dano: 0, agotada: false, mareo: false, barrera: false, mudo: false });
  [mios, suyos].forEach((l, k) => { const K = P.E.js[k]; K.mano = []; K.mesa = []; K.reliquias = []; K.recursos = l.map(c => ({ uid: ++u, c: c || liso, ...(c ? { vivo: true } : {}) })); K.recurso = K.recursoMax = l.length; K.jugadas = 3; });
  P.lanza = c => { const i = P.nueva(c); P.E.js[0].mano.push(i); P.haz({ t: "jugar", uid: i.uid }); return i; };
  return P;
}
const oros = (P, j) => M.orosDe(P, j).map(l => l.length);

test("Falsa Cautiva: su dueño elige cuál de sus Oros destruir", () => {
  const P = mesa([null, "es233"], []);
  P.lanza("mu078");
  ok.equal(P.E.pendiente.modo, "destruir_oro");
  ok.equal(P.E.pendiente.j, 0);
  const elegido = P.E.pendiente.ops.find(o => o.c === "es233");
  P.haz({ t: "elegir", uid: elegido.uid });
  ok.deepEqual(P.E.js[0].recursos.map(i => i.c).includes("es233"), false);
  ok.equal(P.E.js[0].recursoMax, 1);
});

test("Inti: elige dos entre todos los Oros del rival, también los pagados", () => {
  const P = mesa([null, null, null, null], [null, null, null, "es233"]);
  P.E.js[1].recurso = 2; // el rival tiene dos pagados
  M.orosDe(P, 1);
  P.lanza("ir067");
  ok.deepEqual(P.E.pendiente.ops.map(o => o.nota).sort(), ["En reserva", "Pagado", "Pagado"]); // los iguales en el mismo estado van juntos
  for (let k = 0; k < 2; k++) P.haz({ t: "elegir", uid: P.E.pendiente.ops.find(o => o.nota === "Pagado").uid });
  ok.deepEqual(oros(P, 1), [2, 0]);
  ok.equal(P.E.js[1].recurso, 2);
  ok.equal(P.E.js[1].recursoMax, 2);
});

test("destruir un Oro de la reserva no devuelve los pagados", () => {
  const P = mesa([null, null, null], [null, null, null, null]);
  P.E.js[1].recurso = 3;
  M.orosDe(P, 1);
  P.lanza("es132"); // Kayakujutsu destruye uno
  if (P.E.pendiente && P.E.pendiente.modo === "destruir_oro") P.haz({ t: "elegir", uid: P.E.pendiente.ops.find(o => o.nota === "En reserva").uid });
  ok.deepEqual(oros(P, 1), [2, 1]);
});

test("Yasakani vuelve solo: otro Oro pagado sigue pagado", () => {
  const P = mesa([null, "es233", null], []), K = P.E.js[0];
  K.recurso = 1; // paga dos, y Yasakani es de los primeros en gastarse
  const pagados = M.orosDe(P, 0)[1].map(i => i.c);
  ok.ok(pagados.includes("es233"));
  const t = P.E.turno;
  for (let n = 0; P.E.turno === t && n < 30; n++) P.haz(P.E.pendiente && P.E.pendiente.t === "elegir" ? { t: "elegir", uid: P.E.pendiente.ops[0].uid } : { t: "pasar" });
  const [reserva, gastados] = M.orosDe(P, 0);
  ok.ok(reserva.some(i => i.c === "es233"));
  ok.equal(gastados.length, 1);
});
