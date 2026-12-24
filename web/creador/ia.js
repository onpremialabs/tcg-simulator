"use strict";
/* IA: prueba cada jugada legal en una copia y se queda con la que deja mejor posición.
   Valora solo tamaños de mano y mazo rivales, nunca su contenido. */
(function (g) {
  const M = g.Motor || require("./motor.js");
  /* Juegos con cifras en miles o en unidades se valoran igual. */
  const escala = P => { const l = P.juego.cartas.filter(c => c.tipo === "criatura").map(c => Math.max(P.juego.reglas.combate === "activa" ? 0 : c.fuerza, ...c.ataques.map(a => a.dano), 0)).filter(Boolean); return l.length ? 3 * l.length / l.reduce((a, b) => a + b, 0) : 1; };
  function valorCriatura(P, j, i) {
    const f = M.fuerza(P, j, i), v = Math.max(0, M.vidaDe(P, j, i)), c = M.carta(P, i), k = P.esc ||= escala(P);
    if (P.juego.reglas.combate === "activa") {
      const e = (i.energias || []).length, best = Math.max(0, ...M.ataquesDe(P, i).filter(a => a.puede).map(a => a.a.dano)), tope = Math.max(0, ...c.ataques.map(a => a.coste)), pot = Math.max(0, ...c.ataques.map(a => a.dano));
      return (2 + v * k * .8 + pot * k * .5 + Math.min(e, tope) * 1.1 + best * k * (i.activa ? 1.3 : .5)) + (i.activa ? .2 : 0);
    }
    if (P.juego.reglas.choque === "posicion") { const r = Math.max(0, ...P.E.js[1 - j].mesa.map(x => M.fuerza(P, 1 - j, x))), pel = i.defensa ? 0 : Math.max(0, r - f); return 1.5 + f * k * 1.3 + v * k * .3 - pel * k * .9 - (i.defensa && f >= r ? f * k * .35 : 0) - (i.defensa && v < r ? .4 : 0); }
    return 1 + f * k * 1.1 + v * k * .7 + (i.mudo ? 0 : c.palabras.length * .7 + c.habilidades.filter(h => h.cuando !== "al_entrar").length) + (i.barrera ? 1 : 0);
  }
  function evaluar(P, j) {
    const E = P.E; if (E.ganador !== null) return E.ganador === j ? 1e6 : E.ganador < 0 ? -2e3 : -1e6;
    const vt = P.juego.reglas.vida, mazo = vt === "mazo", k0 = P.esc ||= escala(P), s = k => {
      const J = E.js[k], v = vt === "premios" ? M.vidaJug(P, k) * 14 : mazo ? M.vidaJug(P, k) : M.vidaJug(P, k) * k0;
      return J.mesa.reduce((a, i) => a + valorCriatura(P, k, i), 0) + J.reliquias.length * 2.5 + J.trampas.length * 2.2 + Math.min(J.mano.length, P.juego.reglas.limiteMano) * 1.3
        + v * (mazo ? .55 : .6) - (v < 10 ? (10 - v) * .9 : 0) + J.recursoMax * 1.6;
    };
    return s(j) - s(1 - j);
  }
  const probar = (P, a) => { const Q = M.clonar(P); Q.E.js[1 - M.decide(P)].trampas = []; return M.aplicar(Q, a) ? null : Q; };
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
    if (E.pendiente && E.pendiente.t !== "descartar") return M.acciones(P).map(a => { const Q = probar(P, a); return [Q ? evaluar(Q, j) : -Infinity, a]; }).sort((a, b) => b[0] - a[0])[0][1];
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
