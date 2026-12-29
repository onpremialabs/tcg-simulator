"use strict";
/* IA: prueba cada jugada legal en una copia y se queda con la que deja mejor posición.
   Valora solo tamaños de mano y mazo rivales, nunca su contenido. */
(function (g) {
  const M = g.Motor || require("./motor.js"), G = g.Pasos || require("./pasos.js");
  /* Juegos con cifras en miles o en unidades se valoran igual. */
  const escala = P => { const l = P.juego.cartas.filter(c => c.tipo === "criatura").map(c => Math.max(P.juego.reglas.combate === "activa" ? 0 : c.fuerza, ...c.ataques.map(a => a.dano), 0)).filter(Boolean); return l.length ? 3 * l.length / l.reduce((a, b) => a + b, 0) : 1; };
  function valorCriatura(P, j, i) {
    const f = M.fuerza(P, j, i), v = Math.max(0, M.vidaDe(P, j, i)), c = M.carta(P, i), k = P.esc ||= escala(P);
    if (P.guiones) return valorGuion(P, i, v, c, k);
    if (P.juego.reglas.combate === "activa") {
      const e = (i.energias || []).length, best = Math.max(0, ...M.ataquesDe(P, i).filter(a => a.puede).map(a => a.a.dano)), tope = Math.max(0, ...c.ataques.map(a => a.coste)), pot = Math.max(0, ...c.ataques.map(a => a.dano));
      return (2 + v * k * .8 + pot * k * .5 + Math.min(e, tope) * 1.1 + best * k * (i.activa ? 1.3 : .5)) + (i.activa ? .2 : 0);
    }
    if (P.juego.reglas.choque === "posicion") { const r = Math.max(0, ...P.E.js[1 - j].mesa.map(x => M.fuerza(P, 1 - j, x))), pel = i.defensa ? 0 : Math.max(0, r - f); return 1.5 + f * k * 1.3 + v * k * .3 - pel * k * .9 - (i.defensa && f >= r ? f * k * .35 : 0) - (i.defensa && v < r ? .4 : 0); }
    return 1 + f * k * 1.1 + v * k * .7 + (i.mudo ? 0 : c.palabras.length * .7 + c.habilidades.filter(h => h.cuando !== "al_entrar").length) + (i.barrera ? 1 : 0) + (i.armas || []).length * .8 + (i.condena ? -2 - f * k * .8 : 0) + (i.efs || []).reduce((a, e) => a + (e.r ? (["esquiva", "vuelve", "caza", "prisa"].includes(e.r) ? .3 : -.45) * f * k : 0), 0) - (P.juego.reglas.fuerzaCero && !f ? .6 : 0);
  }
  /* Pokémon con guiones: vida, avance de sus ataques según la energía unida, estados y efectos. */
  const EF = { escudo: 3, sin_dano: 2.5, moneda_dano: 1.5, mitad: 1.2, umbral: 1, tapa: 1, reduce: .8, aguante: 1, contra: 1, contra_moneda: .6, sin_efectos: .4, base_de: 1.5, dobla: 1.5, debil_golpe: -.8, ciego: -2, no_ataca: -3, no_retira: -.4, herida: -.8, sin_poder: -1, sin_ataque: -.8, sin_energia: -.5, imagenes: 1.8, contra_ataque: .7, crecido: 1, no_ataca_a: -1.2, recuerdo: .1, sin_estados: .3, resiste: 1, pilar: .6, espejo: 1.2, secrecion: .7, lazo: 1, amarrado: -.4, no_evoluciona: -.3, persecucion: -.2, veneno_unir: -.5, retiro_caro: -.2, caras_seguras: 1.2 };
  function valorGuion(P, i, v, c, k) {
    let av = 0; for (const { a, puede } of M.ataquesDe(P, i)) { if (a.x) continue; const e = G.esperado(a) * k + (a.pasos.length ? .6 : 0), f = puede ? 1 : a.coste ? Math.min(.85, .2 + .65 * avance(P, i, a)) : .5; av = Math.max(av, e * f); }
    const e = i.est || {}, en = (i.energias || []).length, tope = Math.max(1, ...c.ataques.map(a => a.coste));
    return (c.fosil ? .8 : 2) + v * k * .75 + av * (i.activa ? 1.35 : 1) + Math.min(en, tope) * .35 + Math.max(0, en - tope) * .1 + c.poderes.filter(p => p.k && !p.alJugar).length * 1.2 + (c.evolucionaDe ? 1 : 0) + (i.armas || []).length * 1.6 - ({ dormido: 1.6, confundido: 1.8, paralizado: 2.6 }[e.s] || 0) - (e.v || 0) * k * 1.3 - (i.char ? 1.5 : 0) + (i.efs || []).reduce((a, x) => a + (EF[x.r] || 0), 0);
  }
  const avance = (P, i, a) => { const u = (i.energias || []).flatMap(e => e.da || P.idx[e.c].da || [P.idx[e.c].faccion]); let n = 0, resto = u.length; for (const [f, q] of Object.entries(a.pide || {})) { const t = Math.min(q, u.filter(x => x === f || x === "*").length); n += t; resto -= t; } const inc = a.coste - Object.values(a.pide || {}).reduce((x, y) => x + y, 0); return Math.min(1, (n + Math.min(inc, Math.max(0, resto))) / a.coste); };
  /* Lo que el activo puede hacerle ya al activo rival. */
  function amenaza(P, j, k) {
    const x = M.laActiva(P, j), y = M.laActiva(P, 1 - j); if (!x || !y) return 0; const cx = M.carta(P, x), cy = M.carta(P, y), v = M.vidaDe(P, 1 - j, y); let d = 0;
    for (const { a, puede } of M.ataquesDe(P, x)) if (puede) { let n = G.esperado(a); if (n && cy.debil === cx.faccion) n *= 2; if (cy.resiste === cx.faccion) n -= 30; if (n > 0) n += (x.efs || []).reduce((s, e) => s + (e.r === "mas_dano" && (!e.con || cx.nombre.includes(e.con)) ? e.n : 0), 0); d = Math.max(d, n); }
    return Math.min(d, v) * k * .6 + (d >= v ? 5 : 0);
  }
  /* Utilidad de una carta que se elige del mazo, el descarte o la mano. */
  function utilidad(P, j, o) {
    if (!P.guiones) return 0; const en = M.buscar(P, o.uid); if (en && en.z === "mesa") return valorCriatura(P, en.j, en.i) * .01; const c = P.idx[o.c], J = P.E.js[j]; if (!c) return 0; const nom = l => l.map(i => P.idx[i.c].nombre), de = c.evolucionaDe && P.idx[c.evolucionaDe].nombre;
    return .1 * (c.tipo === "criatura" ? de ? nom(J.mesa).includes(de) ? 9 : nom(J.mano).includes(de) ? 5 : 1.5 : J.mesa.length < 3 ? 7 : 3 : c.tipo === "recurso" ? J.mano.some(i => P.idx[i.c].tipo === "recurso") ? 2.5 : 8 : c.pendiente ? 0 : 4);
  }
  function evaluar(P, j) {
    const E = P.E; if (E.ganador !== null) return E.ganador === j ? 1e6 : E.ganador < 0 ? -2e3 : -1e6;
    const vt = P.juego.reglas.vida, mazo = vt === "mazo", k0 = P.esc ||= escala(P), s = k => {
      const J = E.js[k], v = vt === "premios" ? M.vidaJug(P, k) * 14 : mazo ? M.vidaJug(P, k) : M.vidaJug(P, k) * k0;
      return J.mesa.reduce((a, i) => a + valorCriatura(P, k, i), 0) + J.reliquias.length * 2.5 + J.trampas.length * 2.2 + Math.min(J.mano.length, P.juego.reglas.limiteMano) * 1.3
        + v * (mazo ? .55 : .6) - (v < 10 ? (10 - v) * .9 : 0) + Math.min(J.recursoMax, 7) * 1.6 + Math.max(0, J.recursoMax - 7) * .5 - (J.helado ? J.recursoMax * .6 : 0) - (J.sinRobo ? 1.3 : 0) + (J.escudo ? E.js[1 - k].mesa.reduce((a, i) => a + (i.mareo ? 0 : M.fuerza(P, 1 - k, i)), 0) * .3 : 0);
    };
    return s(j) - s(1 - j) + (P.guiones ? amenaza(P, j, k0) - amenaza(P, 1 - j, k0) * .8 - (E.js[j].mesa.length < 2 ? 4 : 0) + Math.min(0, E.js[j].mazo.length - 8) * .8 : 0);
  }
  const probar = (P, a) => { const Q = M.clonar(P); Q.supuesta = true; if (!Q.E.turno) Q.E.js[1 - M.decide(P)].mesa = []; const R = Q.E.js[1 - M.decide(P)]; R.trampas = []; R.mano = R.mano.map(i => ({ ...i, c: "?" })); R.mesa.forEach(i => { if (i.tapada) i.c = "?t"; }); return M.aplicar(Q, a) ? null : Q; };
  /* Resuelve lo que quede en el aire para poder valorar la posición. */
  /* Una jugada con azar se prueba con varias suertes: la IA no debe adivinar la moneda. */
  function esperar(P, a, fin) {
    const Q = probar(P, a); if (!Q) return -Infinity; const v = evaluar(asentar(Q), fin); if (!P.guiones || Q.E.rng === P.E.rng) return v;
    let s = 0; const N = 5; for (let k = 1; k <= N; k++) { const R = M.clonar(P); R.E.rng = (P.E.rng + k * 0x9E3779B1) | 0; const T = probar(R, a); s += T ? evaluar(asentar(T), fin) : v; } return s / N;
  }
  const tasar = (P, o) => { if (o.uid === "rival") return 9; const c = P.idx[o.c]; return !c ? 0 : c.coste * 1.2 + c.fuerza + (c.tipo === "recurso" ? 2 : 0); };
  /* Adivinanzas y piedra, papel o tijera: responde a la suerte, sin mirar la respuesta. */
  const aSuerte = P => { const l = M.acciones(P); return l[(Math.imul(P.E.rng ^ P.E.log.length * 977 ^ P.E.turno, 0x9E3779B1) >>> 8) % l.length]; };
  function asentar(Q) {
    for (let n = 0; Q.E.ganador === null && Q.E.pendiente && n < 40; n++) {
      const p = Q.E.pendiente; let a;
      if (p.azar) { if (M.aplicar(Q, aSuerte(Q))) break; continue; }
      if (p.t === "elegir" && p.modo === "paso") { const l = [...p.ops].sort((x, y) => utilidad(Q, p.j, y) - utilidad(Q, p.j, x)); if (M.aplicar(Q, { t: "elegir", uid: (p.mal ? l[l.length - 1] : l[0]).uid })) break; continue; }
      if (p.t === "promover") { const l = [...Q.E.js[p.j].mesa].sort((x, y) => valorCriatura(Q, p.j, y) - valorCriatura(Q, p.j, x)); if (!M.acciones(Q).some(x => l.length && x.uid === l[0].uid && !M.aplicar(Q, x))) break; continue; }
      if (p.t === "elegir") { const l = [...p.ops].sort((x, y) => tasar(Q, y) - tasar(Q, x)), mia = p.modo === "descartar"; a = { t: "elegir", uid: (mia ? l[l.length - 1] : l[0]).uid }; }
      else if (p.t === "guerra" || p.t === "responder") a = { t: "pasar" }; else break;
      if (M.aplicar(Q, a)) break;
    }
    return Q;
  }
  function bloqueos(P) {
    const p = P.E.pendiente, pares = M.forzados(P); let mejor = evaluar(asentar(probar(P, { t: "bloquear", pares })), p.j);
    const libres = () => P.E.js[p.j].mesa.filter(i => M.cabe(P, pares, i));
    for (const u of p.atacantes) {
      let q = null; if (pares[u]) continue;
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
    /* En los preparativos no hay nada que calcular: decide al azar, sin mirar lo que sacó el otro. */
    if (pt === "sorteo" || pt === "cortar" || pt === "oroInicial") { const l = M.acciones(P); return pt === "sorteo" && !E.pendiente.mano ? l[0] : l[Math.floor(Math.random() * l.length)]; }
    if (pt === "moneda" || pt === "voltear" || pt === "empezar") return M.acciones(P)[0];
    if (pt === "orden") return { t: "orden", primero: !!P.juego.reglas.primeroAtaca };
    if (pt === "extras") return { t: "robar", n: E.js[j].extras };
    if (pt === "elegir" && E.pendiente.azar) return aSuerte(P);
    if (pt === "guerra" || pt === "responder" || pt === "elegir") {
      let mejor = -Infinity, sel = null;
      for (const a of M.acciones(P).slice(0, 40).reverse()) { const p = E.pendiente, o = p.modo === "paso" && a.t !== "pasar" && p.ops.find(o => o.uid === a.uid), v = esperar(P, a, j) - (a.t === "pasar" ? 0 : pt === "elegir" ? -.01 : .6) + (o ? (p.mal ? -1 : 1) * utilidad(P, j, o) : 0); if (v > mejor) { mejor = v; sel = a; } }
      return sel || { t: "pasar" };
    }
    if (E.pendiente && E.pendiente.t !== "descartar") return M.acciones(P).map(a => { const Q = probar(P, a); return [Q ? evaluar(Q, j) : -Infinity, a]; }).sort((a, b) => b[0] - a[0])[0][1];
    if (E.pendiente) return { t: "descartar", uid: [...E.js[j].mano].sort((a, b) => M.carta(P, b).coste - M.carta(P, a).coste)[0].uid };
    if (M.fase(P).tipo === "combate" && P.juego.reglas.combate === "bloqueo") return ataqueGrupo(P, j);
    const todas = M.acciones(P), oro = P.juego.reglas.recursoPrimero && todas.find(a => a.t === "jugar" && M.carta(P, M.buscar(P, a.uid).i).tipo === "recurso"); if (oro) return oro;
    let mejor = (P.guiones && M.fase(P).tipo === "combate" ? esperar(P, { t: "pasar" }, j) : evaluar(P, j)) + .05, sel = { t: "pasar" }; const vistas = new Set();
    for (const a of todas) {
      if (a.t === "jugar") { const c = M.buscar(P, a.uid).i.c + "|" + a.objetivo + "|" + a.defensa; if (vistas.has(c)) continue; vistas.add(c); }
      if (a.t === "pasar") continue;
      /* Gastar una carta ya cuesta: que el efecto lo compense. */
      const v = esperar(P, a, j) - (P.guiones && a.t === "activar" ? .15 : 0) + (a.t === "jugar" && M.carta(P, M.buscar(P, a.uid).i).tipo !== "hechizo" ? .8 : 0);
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
