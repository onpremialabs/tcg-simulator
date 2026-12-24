"use strict";
/* IA: prueba cada jugada legal en una copia y se queda con la que deja mejor posición.
   Valora solo tamaños de mano y mazo rivales, nunca su contenido. */
(function (g) {
  const M = g.Motor || require("./motor.js");
  function valorCriatura(P, j, i) {
    const f = M.fuerza(P, j, i), v = Math.max(0, M.vidaDe(P, j, i)), c = M.carta(P, i);
    return 1 + f * 1.1 + v * .7 + (i.mudo ? 0 : c.palabras.length * .7 + c.habilidades.filter(h => h.cuando !== "al_entrar").length) + (i.barrera ? 1 : 0);
  }
  function evaluar(P, j) {
    const E = P.E; if (E.ganador !== null) return E.ganador === j ? 1e6 : E.ganador < 0 ? -2e3 : -1e6;
    const mazo = P.juego.reglas.vida === "mazo", s = k => {
      const J = E.js[k], v = M.vidaJug(P, k);
      return J.mesa.reduce((a, i) => a + valorCriatura(P, k, i), 0) + J.reliquias.length * 2.5 + Math.min(J.mano.length, P.juego.reglas.limiteMano) * 1.3
        + v * (mazo ? .55 : .6) - (v < 10 ? (10 - v) * .9 : 0) + J.recursoMax * 1.6;
    };
    return s(j) - s(1 - j);
  }
  const probar = (P, a) => { const Q = M.clonar(P); return M.aplicar(Q, a) ? null : Q; };
  function bloqueos(P) {
    const p = P.E.pendiente, pares = {}; let mejor = evaluar(probar(P, { t: "bloquear", pares }), p.j);
    const libres = () => P.E.js[p.j].mesa.filter(i => !Object.values(pares).includes(i.uid));
    for (const u of p.atacantes) {
      let q = null;
      for (const b of libres()) { const Q = M.puedeBloquear(P, u, b) && probar(P, { t: "bloquear", pares: { ...pares, [u]: b.uid } }); if (Q) { const v = evaluar(Q, p.j); if (v > mejor + .01) { mejor = v; q = b.uid; } } }
      if (q) pares[u] = q;
    }
    return { t: "bloquear", pares };
  }
  const trasBloqueo = Q => { if (Q.E.pendiente && Q.E.pendiente.t === "bloquear") M.aplicar(Q, bloqueos(Q)); return Q; };
  function ataqueGrupo(P, j) {
    /* Parte de no atacar y suma atacantes mientras la posición mejore; prueba también el ataque total. */
    const at = M.atacantes(P).sort((a, b) => M.fuerza(P, j, b) - M.fuerza(P, j, a)).map(i => i.uid);
    const val = us => { const Q = probar(P, { t: "atacar", uids: us }); return Q ? evaluar(trasBloqueo(Q), j) : -Infinity; };
    let mejor = evaluar(P, j), sel = [];
    for (const u of at) { const v = val([...sel, u]); if (v > mejor) { mejor = v; sel = [...sel, u]; } }
    const todo = at.length > 1 ? val(at) : -Infinity; if (todo > mejor) sel = at;
    return sel.length ? { t: "atacar", uids: sel } : { t: "pasar" };
  }
  function elegir(P) {
    const E = P.E, j = M.decide(P);
    if (E.pendiente && E.pendiente.t === "bloquear") return bloqueos(P);
    if (E.pendiente) return { t: "descartar", uid: [...E.js[j].mano].sort((a, b) => M.carta(P, b).coste - M.carta(P, a).coste)[0].uid };
    if (M.fase(P).tipo === "combate" && P.juego.reglas.combate === "bloqueo") return ataqueGrupo(P, j);
    let mejor = evaluar(P, j) + .05, sel = { t: "pasar" };
    for (const a of M.acciones(P)) {
      if (a.t === "pasar") continue; const Q = probar(P, a); if (!Q) continue;
      /* Gastar una carta ya cuesta: que el efecto lo compense. */
      const v = evaluar(Q, j) + (a.t === "jugar" && M.carta(P, M.buscar(P, a.uid).i).tipo !== "hechizo" ? .8 : 0);
      if (v > mejor) { mejor = v; sel = a; }
    }
    return sel;
  }
  /* Juega una partida entera; tope de pasos por seguridad. */
  function partida(juego, a, b, op) {
    const P = M.crear(juego, a, b, op); let n = 0;
    while (P.E.ganador === null && n++ < 6000) { const e = M.aplicar(P, elegir(P)); if (e) throw new Error("La IA eligió una jugada ilegal: " + e); P.E.ev.length = 0; }
    if (P.E.ganador === null) throw new Error("La partida no termina");
    return P;
  }
  const api = { elegir, evaluar, partida }; g.IA = api; if (typeof module === "object") module.exports = api;
})(globalThis);
