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
    return 1 + f * k * 1.1 + v * k * .7 + (i.mudo ? 0 : c.palabras.length * .7 + c.habilidades.filter(h => h.cuando !== "al_entrar").length) + (i.barrera ? 1 : 0) + (i.armas || []).length * .8 + (i.condena ? -2 - f * k * .8 : 0) + (i.efs || []).reduce((a, e) => a + (e.r ? (["esquiva", "vuelve", "caza", "prisa"].includes(e.r) ? .3 : -.45) * f * k : 0), 0) - (P.juego.reglas.fuerzaCero && !f ? .6 : 0);
  }
  function evaluar(P, j) {
    const E = P.E; if (E.ganador !== null) return E.ganador === j ? 1e6 : E.ganador < 0 ? -2e3 : -1e6;
    const vt = P.juego.reglas.vida, mazo = vt === "mazo", k0 = P.esc ||= escala(P), s = k => {
      const J = E.js[k], v = vt === "premios" ? M.vidaJug(P, k) * 14 : mazo ? M.vidaJug(P, k) : M.vidaJug(P, k) * k0;
      return J.mesa.reduce((a, i) => a + valorCriatura(P, k, i), 0) + J.reliquias.length * 2.5 + J.trampas.length * 2.2 + Math.min(J.mano.length, P.juego.reglas.limiteMano) * 1.3
        + v * (mazo ? .55 : .6) - (v < 10 ? (10 - v) * .9 : 0) + Math.min(J.recursoMax, 7) * 1.6 + Math.max(0, J.recursoMax - 7) * .5 - (J.helado ? J.recursoMax * .6 : 0) - (J.sinRobo ? 1.3 : 0) + (J.escudo ? E.js[1 - k].mesa.reduce((a, i) => a + (i.mareo ? 0 : M.fuerza(P, 1 - k, i)), 0) * .3 : 0);
    };
    return s(j) - s(1 - j);
  }
  const probar = (P, a) => { const Q = M.clonar(P); const R = Q.E.js[1 - M.decide(P)]; R.trampas = []; R.mano = R.mano.map(i => ({ ...i, c: "?" })); return M.aplicar(Q, a) ? null : Q; };
  /* Resuelve lo que quede en el aire para poder valorar la posición. */
  const tasar = (P, o) => { if (o.uid === "rival") return 9; const c = P.idx[o.c]; return c.coste * 1.2 + c.fuerza + (c.tipo === "recurso" ? 2 : 0); };
  function asentar(Q) {
    for (let n = 0; Q.E.ganador === null && Q.E.pendiente && n < 40; n++) {
      const p = Q.E.pendiente; let a;
      if (p.t === "elegir") { const l = [...p.ops].sort((x, y) => tasar(Q, y) - tasar(Q, x)), mia = p.modo === "descartar"; a = { t: "elegir", uid: (mia ? l[l.length - 1] : l[0]).uid }; }
      else if (p.t === "guerra" || p.t === "responder") a = { t: "pasar" }; else break;
      if (M.aplicar(Q, a)) break;
    }
    return Q;
  }
  function bloqueos(P) {
    const p = P.E.pendiente, pares = {}; let mejor = evaluar(asentar(probar(P, { t: "bloquear", pares })), p.j);
    const libres = () => P.E.js[p.j].mesa.filter(i => !Object.values(pares).includes(i.uid));
    for (const u of p.atacantes) {
      let q = null;
      for (const b of libres()) { const Q = M.puedeBloquear(P, u, b) && probar(P, { t: "bloquear", pares: { ...pares, [u]: b.uid } }); if (Q) { const v = evaluar(asentar(Q), p.j); if (v > mejor + .01) { mejor = v; q = b.uid; } } }
      if (q) pares[u] = q;
    }
    return { t: "bloquear", pares };
  }
  const trasBloqueo = Q => { if (Q.E.pendiente && Q.E.pendiente.t === "bloquear") M.aplicar(Q, bloqueos(Q)); return asentar(Q); };
  function ataqueGrupo(P, j) {
    /* Parte de no atacar y suma atacantes mientras la posición mejore; prueba también el ataque total. */
    const at = M.atacantes(P).sort((a, b) => M.fuerza(P, j, b) - M.fuerza(P, j, a)).map(i => i.uid);
    const val = us => { const Q = probar(P, { t: "atacar", uids: us }); return Q ? evaluar(trasBloqueo(Q), j) : -Infinity; };
    const deben = M.obligadas(P).map(i => i.uid); let mejor = deben.length ? val(deben) : evaluar(P, j), sel = deben;
    for (const u of at) if (!sel.includes(u)) { const v = val([...sel, u]); if (v > mejor) { mejor = v; sel = [...sel, u]; } }
    const todo = at.length > 1 ? val(at) : -Infinity; if (todo > mejor) sel = at;
    return sel.length ? { t: "atacar", uids: sel } : { t: "pasar" };
  }
  function elegir(P) {
    const E = P.E, j = M.decide(P);
    if (E.pendiente && E.pendiente.t === "bloquear") return bloqueos(P);
    const pt = E.pendiente && E.pendiente.t;
    if (pt === "mulligan") { const J = E.js[j], n = J.mano.filter(i => M.carta(P, i).tipo === "recurso").length; return { t: J.mano.length > 6 && (n < 2 || n > 5) ? "cambiar" : "mantener" }; }
    if (pt === "guerra" || pt === "responder" || pt === "elegir") {
      let mejor = -Infinity, sel = null;
      for (const a of M.acciones(P).slice(0, 40).reverse()) { const Q = probar(P, a); if (!Q) continue; const v = evaluar(asentar(Q), j) - (a.t === "pasar" ? 0 : pt === "elegir" ? -.01 : .6); if (v > mejor) { mejor = v; sel = a; } }
      return sel || { t: "pasar" };
    }
    if (E.pendiente && E.pendiente.t !== "descartar") return M.acciones(P).map(a => { const Q = probar(P, a); return [Q ? evaluar(Q, j) : -Infinity, a]; }).sort((a, b) => b[0] - a[0])[0][1];
    if (E.pendiente) return { t: "descartar", uid: [...E.js[j].mano].sort((a, b) => M.carta(P, b).coste - M.carta(P, a).coste)[0].uid };
    if (M.fase(P).tipo === "combate" && P.juego.reglas.combate === "bloqueo") return ataqueGrupo(P, j);
    const todas = M.acciones(P), oro = P.juego.reglas.recursoPrimero && todas.find(a => a.t === "jugar" && M.carta(P, M.buscar(P, a.uid).i).tipo === "recurso"); if (oro) return oro;
    let mejor = evaluar(P, j) + .05, sel = { t: "pasar" }; const vistas = new Set();
    for (const a of todas) {
      if (a.t === "jugar") { const c = M.buscar(P, a.uid).i.c + "|" + a.objetivo + "|" + a.defensa; if (vistas.has(c)) continue; vistas.add(c); }
      if (a.t === "pasar") continue; const Q = probar(P, a); if (!Q) continue;
      /* Gastar una carta ya cuesta: que el efecto lo compense. */
      const v = evaluar(asentar(Q), j) + (a.t === "jugar" && M.carta(P, M.buscar(P, a.uid).i).tipo !== "hechizo" ? .8 : 0);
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
