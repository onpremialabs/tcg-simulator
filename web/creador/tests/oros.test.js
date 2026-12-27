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
