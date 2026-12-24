"use strict";
/* Motor de reglas: puro, sin DOM. P = {juego, idx, E}; E es serializable. */
(function (g) {
  const C = g.Catalogo || require("./catalogo.js");
  const azar = E => { let t = (E.rng = (E.rng + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const barajar = (E, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(azar(E) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } };
  const carta = (P, i) => P.idx[i.c];
  const jug = (P, j) => P.E.js[j];
  const nombreJ = (P, j) => P.E.js[j].nombre;
  const ev = (P, t, d) => P.E.ev.push({ t, ...d });
  const log = (P, m) => P.E.log.push(m);
  const nueva = (P, c) => ({ uid: ++P.E.uid, c, modF: 0, temF: 0, dano: 0, agotada: false, mareo: true, barrera: false, mudo: false });
  const reglasDe = (P, i) => i.mudo ? [] : carta(P, i).palabras.map(p => P.pal[p]).filter(Boolean);
  const tiene = (P, i, r) => reglasDe(P, i).some(p => p.regla === r);
  const habs = (P, i) => i.mudo ? [] : [...carta(P, i).habilidades, ...reglasDe(P, i).flatMap(p => p.habilidades)];

  function fuerza(P, j, i) {
    let f = carta(P, i).fuerza + i.modF + i.temF;
    const J = jug(P, j);
    for (const o of [...J.mesa, ...J.reliquias]) if (o !== i) for (const h of habs(P, o))
      if (h.cuando === "continua" && (!h.faccion || h.faccion === carta(P, i).faccion) && cumple(P, j, h)) f += h.n;
    return Math.max(0, f);
  }
  const compara = P => P.juego.reglas.choque === "comparacion";
  const vidaMax = (P, j, i) => compara(P) ? fuerza(P, j, i) : carta(P, i).vida;
  const vidaDe = (P, j, i) => vidaMax(P, j, i) - i.dano;
  const vidaJug = (P, j) => P.juego.reglas.vida === "mazo" ? jug(P, j).mazo.length : jug(P, j).vida;
  function cumple(P, j, h) {
    const J = jug(P, j);
    if (h.si === "faccion") return J.mesa.filter(i => carta(P, i).faccion === h.siFaccion).length >= h.siN;
    if (h.si === "mesa") return J.mesa.length >= h.siN;
    if (h.si === "vida_baja") return vidaJug(P, j) <= h.siN;
    if (h.si === "mano_vacia") return !J.mano.length;
    return true;
  }
  const buscar = (P, uid) => { for (const j of [0, 1]) for (const z of ["mesa", "reliquias", "mano"]) { const i = P.E.js[j][z].find(x => x.uid === uid); if (i) return { j, z, i }; } return null; };

  function crear(juego, mazoA, mazoB, op = {}) {
    const r = juego.reglas;
    const P = preparar(juego, { rng: (op.semilla ?? Math.floor(Math.random() * 2 ** 31)) | 0, uid: 0, turno: 0, activo: 0, fase: -1, pendiente: null, ganador: null, log: [], ev: [], js: [] });
    const E = P.E;
    for (const [k, m] of [mazoA, mazoB].entries()) {
      const mazo = [];
      for (const [c, n] of Object.entries(m.cartas)) if (P.idx[c]) for (let i = 0; i < n; i++) mazo.push(nueva(P, c));
      barajar(E, mazo);
      E.js.push({ nombre: (op.nombres || ["Tú", "La IA"])[k], vida: r.puntosVida, mazo, mano: [], mesa: [], reliquias: [], cementerio: [], recurso: r.recursoInicial, recursoMax: r.recursoInicial, bajo: false, fatiga: 0 });
    }
    E.primero = E.activo = op.empieza ?? (azar(E) < .5 ? 0 : 1);
    E.js.forEach((J, j) => J.mano.push(...J.mazo.splice(-(r.manoInicial + (j === E.primero ? 0 : r.extraSegundo)))));
    empezarTurno(P);
    return P;
  }
  function preparar(juego, E) {
    return { juego, E, idx: Object.fromEntries(juego.cartas.map(c => [c.id, c])), pal: Object.fromEntries(juego.palabras.map(p => [p.id, p])) };
  }
  function clonar(P) {
    const E = P.E, z = a => a.map(i => ({ ...i }));
    return { ...P, E: { ...E, log: [], ev: [], pendiente: E.pendiente && { ...E.pendiente }, js: E.js.map(J => ({ ...J, mazo: J.mazo.slice(), cementerio: J.cementerio.slice(), mano: z(J.mano), mesa: z(J.mesa), reliquias: z(J.reliquias) })) } };
  }

  /* --- Operaciones --- */
  function perder(P, js) { if (P.E.ganador === null) { P.E.ganador = js.length > 1 ? -1 : 1 - js[0]; ev(P, "fin", {}); log(P, P.E.ganador < 0 ? "Empate." : `${nombreJ(P, P.E.ganador)} gana la partida.`); } }
  function moler(P, j, n) { const J = jug(P, j), k = Math.min(n, J.mazo.length); for (let i = 0; i < k; i++) J.cementerio.push(J.mazo.pop()); return k; }
  function danarJugador(P, j, n) {
    if (n <= 0) return 0;
    if (P.juego.reglas.vida === "mazo") moler(P, j, n); else jug(P, j).vida -= n;
    ev(P, "dano", { j, n }); log(P, `${nombreJ(P, j)} recibe ${n} de daño.`);
    return n;
  }
  function curarJugador(P, j, n) {
    const J = jug(P, j); let k = 0;
    if (P.juego.reglas.vida === "mazo") for (; k < n && J.cementerio.length; k++) J.mazo.unshift(limpia(J.cementerio.pop()));
    else { k = Math.max(0, Math.min(n, P.juego.reglas.puntosVida - J.vida)); J.vida += k; }
    if (k) ev(P, "cura", { j, n: k });
  }
  const limpia = i => ({ ...i, modF: 0, temF: 0, dano: 0, agotada: false, mareo: true, barrera: false, mudo: false });
  function robar(P, j, n) {
    const J = jug(P, j);
    for (let i = 0; i < n; i++) {
      if (J.mazo.length) { const c = { ...J.mazo.pop() }; J.mano.push(c); ev(P, "robo", { j, uid: c.uid }); }
      else if (P.juego.reglas.vida === "puntos") { J.fatiga++; log(P, `${nombreJ(P, j)} no tiene cartas que robar.`); danarJugador(P, j, J.fatiga); }
    }
  }
  function danarCriatura(P, j, i, n) {
    if (n <= 0) return 0;
    if (i.barrera) { i.barrera = false; ev(P, "barrera", { uid: i.uid }); return 0; }
    i.dano += n; ev(P, "dano", { uid: i.uid, n }); return n;
  }
  function destruir(P, i) { if (i.barrera) { i.barrera = false; ev(P, "barrera", { uid: i.uid }); } else i.muere = true; }
  function entrar(P, j, i) {
    const J = jug(P, j); if (J.mesa.length >= P.juego.reglas.maxMesa) return false;
    i.barrera = tiene(P, i, "barrera"); i.mareo = !tiene(P, i, "prisa"); i.agotada = false;
    J.mesa.push(i); ev(P, "entra", { uid: i.uid, j }); return true;
  }
  /* Muertes en cadena y fin de partida. */
  function comprobar(P) {
    for (let v = 0; v < 30; v++) {
      const m = [];
      for (const j of [0, 1]) for (const i of jug(P, j).mesa) if (i.muere || vidaDe(P, j, i) <= 0) m.push([j, i, habs(P, i)]);
      if (!m.length) break;
      for (const [j, i] of m) { const J = jug(P, j); J.mesa.splice(J.mesa.indexOf(i), 1); delete i.muere; J.cementerio.push(limpia(i)); ev(P, "muere", { uid: i.uid, j }); log(P, `${carta(P, i).nombre} muere.`); }
      for (const [j, i, hs] of m) for (const h of hs) if (h.cuando === "al_morir" && P.E.ganador === null) resolver(P, j, i, h);
    }
    const ko = [0, 1].filter(j => vidaJug(P, j) <= 0);
    if (ko.length) perder(P, ko);
  }
  function candidatos(P, j, h, fuente) {
    const f = i => !h.faccion || carta(P, i).faccion === h.faccion;
    const mias = jug(P, j).mesa.filter(i => i !== fuente && f(i)), suyas = jug(P, 1 - j).mesa.filter(i => f(i) && !tiene(P, i, "inmune"));
    const u = a => a.map(i => i.uid);
    return { criatura_rival: u(suyas), criatura_propia: u(mias), criatura: u([...suyas, ...mias]), cualquiera: [...u(suyas), "rival"] }[h.objetivo] || [];
  }
  function resolver(P, j, fuente, h, elegido) {
    if (!cumple(P, j, h)) return;
    const o = h.objetivo, J = jug(P, j), R = jug(P, 1 - j);
    const f = i => !h.faccion || carta(P, i).faccion === h.faccion;
    let blancos = [], aJug = null;
    if (o === "rival") aJug = 1 - j; else if (o === "propio") aJug = j;
    else if (o === "si_misma") blancos = J.mesa.includes(fuente) ? [[j, fuente]] : [];
    else if (o === "todas_rivales") blancos = R.mesa.filter(f).map(i => [1 - j, i]);
    else if (o === "todas_propias") blancos = J.mesa.filter(f).map(i => [j, i]);
    else if (o === "azar_rival") { const a = R.mesa.filter(f); if (a.length) blancos = [[1 - j, a[Math.floor(azar(P.E) * a.length)]]]; }
    else if (o) {
      const c = candidatos(P, j, h, fuente); if (!c.length) return;
      const x = c.includes(elegido) ? elegido : c[Math.floor(azar(P.E) * c.length)];
      if (x === "rival") aJug = 1 - j; else { const b = buscar(P, x); blancos = [[b.j, b.i]]; }
    }
    if (fuente) ev(P, "habilidad", { uid: fuente.uid, a: blancos.map(b => b[1].uid), j: aJug });
    const n = h.n;
    switch (h.efecto) {
      case "danar": if (aJug !== null) danarJugador(P, aJug, n); blancos.forEach(([k, i]) => danarCriatura(P, k, i, n)); break;
      case "curar": if (aJug !== null) curarJugador(P, aJug, n); blancos.forEach(([, i]) => { i.dano = Math.max(0, i.dano - n); ev(P, "cura", { uid: i.uid, n }); }); break;
      case "robar": robar(P, j, n); break;
      case "descartar": for (let k = 0; k < n && R.mano.length; k++) { const i = R.mano.splice(Math.floor(azar(P.E) * R.mano.length), 1)[0]; R.cementerio.push(i); ev(P, "descarta", { uid: i.uid, j: 1 - j }); log(P, `${nombreJ(P, 1 - j)} descarta ${carta(P, i).nombre}.`); } break;
      case "moler": { const k = moler(P, 1 - j, n); if (k) { ev(P, "dano", { j: 1 - j, n: k }); log(P, `${nombreJ(P, 1 - j)} bota ${k} de su mazo.`); } break; }
      case "potenciar": blancos.forEach(([, i]) => { i.modF += n; ev(P, "mejora", { uid: i.uid, n }); }); break;
      case "debilitar": blancos.forEach(([, i]) => { i.modF -= n; ev(P, "dano", { uid: i.uid, n }); }); break;
      case "destruir": blancos.forEach(([, i]) => destruir(P, i)); break;
      case "devolver": blancos.forEach(([k, i]) => { const K = jug(P, k); K.mesa.splice(K.mesa.indexOf(i), 1); K.mano.push(limpia(i)); ev(P, "vuelve", { uid: i.uid }); }); break;
      case "silenciar": blancos.forEach(([, i]) => { i.mudo = true; i.barrera = false; ev(P, "barrera", { uid: i.uid }); }); break;
      case "recurso": J.recurso += n; break;
      case "invocar": if (P.idx[h.carta] && P.idx[h.carta].tipo === "criatura") for (let k = 0; k < n; k++) entrar(P, j, nueva(P, h.carta)); break;
    }
  }
  function disparar(P, j, i, cuando, elegido) {
    for (const h of habs(P, i)) { if (P.E.ganador !== null) return; if (h.cuando === cuando) resolver(P, j, i, h, elegido); }
  }
  function dispararMesa(P, j, cuando) { const J = jug(P, j); for (const i of [...J.reliquias, ...J.mesa]) if (J.mesa.includes(i) || J.reliquias.includes(i)) disparar(P, j, i, cuando); comprobar(P); }

  /* --- Turno --- */
  const fase = P => P.juego.fases[P.E.fase];
  function empezarTurno(P) {
    const E = P.E; E.turno++; E.fase = -1;
    if (E.turno > P.juego.reglas.limiteTurnos) { E.ganador = -1; ev(P, "fin", {}); log(P, "Se alcanzó el límite de turnos: empate."); return; }
    const J = jug(P, E.activo); J.bajo = false; J.mesa.forEach(i => i.mareo = false);
    log(P, `Turno ${E.turno}: ${J.nombre}.`); ev(P, "turno", { j: E.activo });
    dispararMesa(P, E.activo, "inicio_turno");
    avanzar(P);
  }
  function avanzar(P) {
    const E = P.E, r = P.juego.reglas;
    while (E.ganador === null) {
      E.fase++;
      if (E.fase >= P.juego.fases.length) { terminarTurno(P); return; }
      const t = fase(P).tipo, J = jug(P, E.activo);
      if (t === "enderezar") { J.mesa.forEach(i => i.agotada = false); if (r.recurso === "automatico") J.recursoMax = Math.min(r.recursoMaximo, J.recursoMax + 1); J.recurso = J.recursoMax; }
      else if (t === "robar") { if (E.turno > 1 || r.primeroRoba) { robar(P, E.activo, r.robo); comprobar(P); } }
      else if (t === "principal") return;
      else if (t === "combate") { if ((E.turno > 1 || r.primeroAtaca) && atacantes(P).length) return; }
      else if (t === "final") { dispararMesa(P, E.activo, "fin_turno"); if (E.ganador === null && J.mano.length > r.limiteMano) { E.pendiente = { t: "descartar", j: E.activo }; return; } }
    }
  }
  function terminarTurno(P) {
    const E = P.E, r = P.juego.reglas;
    for (const J of E.js) for (const i of J.mesa) { i.temF = 0; if (compara(P) || !r.danoPersiste) i.dano = 0; }
    comprobar(P); if (E.ganador !== null) return;
    E.activo = 1 - E.activo; empezarTurno(P);
  }

  /* --- Combate --- */
  const atacantes = P => jug(P, P.E.activo).mesa.filter(i => !i.mareo && !i.agotada && fuerza(P, P.E.activo, i) > 0);
  function blancosDe(P, i) {
    const R = jug(P, 1 - P.E.activo).mesa, g = tiene(P, i, "esquiva") ? [] : R.filter(x => tiene(P, x, "guardian"));
    return g.length ? g.map(x => x.uid) : [...R.map(x => x.uid), "rival"];
  }
  function golpeJugador(P, a, i, n) { const d = danarJugador(P, 1 - a, n); if (d && tiene(P, i, "drenar")) curarJugador(P, a, d); }
  function choque(P, a, x, y) {
    const d = 1 - a, fx = fuerza(P, a, x), fy = fuerza(P, d, y), r = P.juego.reglas;
    log(P, `${carta(P, x).nombre} (${fx}) contra ${carta(P, y).nombre} (${fy}).`);
    let sobra;
    if (compara(P)) {
      sobra = fx - fy;
      if (fx >= fy || tiene(P, x, "letal")) destruir(P, y);
      if (fy >= fx || tiene(P, y, "letal")) destruir(P, x);
    } else {
      sobra = fx - vidaDe(P, d, y);
      const dy = danarCriatura(P, d, y, fx), dx = danarCriatura(P, a, x, fy);
      if (dy && tiene(P, x, "letal")) y.muere = true; if (dx && tiene(P, y, "letal")) x.muere = true;
      if (dy && tiene(P, x, "drenar")) curarJugador(P, a, dy); if (dx && tiene(P, y, "drenar")) curarJugador(P, d, dx);
    }
    if (sobra > 0 && (r.excedente || tiene(P, x, "arrollar"))) golpeJugador(P, a, x, sobra);
  }
  function resolverBloqueo(P, pares) {
    const E = P.E, a = E.activo, lista = E.pendiente.atacantes; E.pendiente = null;
    for (const u of lista) {
      const x = jug(P, a).mesa.find(i => i.uid === u); if (!x || E.ganador !== null) continue;
      const y = jug(P, 1 - a).mesa.find(i => i.uid === pares[u]);
      ev(P, "ataque", { uid: u, a: y ? y.uid : "rival" });
      if (y) choque(P, a, x, y); else golpeJugador(P, a, x, fuerza(P, a, x));
      comprobar(P);
    }
    if (E.ganador === null) avanzar(P);
  }

  /* --- Acciones --- */
  const eleccion = (P, j, i, cuando) => habs(P, i).find(h => h.cuando === cuando && C.ELEGIBLES.includes(h.objetivo) && cumple(P, j, h) && candidatos(P, j, h, i).length);
  function jugable(P, i) {
    const E = P.E, J = jug(P, E.activo), c = carta(P, i), r = P.juego.reglas;
    if (E.pendiente || E.ganador !== null || fase(P).tipo !== "principal") return "Solo en la fase principal";
    if (c.tipo === "recurso") return r.recurso !== "cartas" ? "Este juego no usa cartas de recurso" : J.bajo ? "Ya bajaste un recurso este turno" : "";
    if (c.coste > J.recurso) return `Cuesta ${c.coste} y tienes ${J.recurso}`;
    if (c.tipo === "criatura" && J.mesa.length >= r.maxMesa) return "Tu mesa está llena";
    if (c.tipo === "hechizo") { const hs = habs(P, i).filter(h => h.cuando === "al_entrar" && cumple(P, E.activo, h)); if (!hs.some(h => !C.ELEGIBLES.includes(h.objetivo) || candidatos(P, E.activo, h, i).length)) return "No hay objetivo válido"; }
    return "";
  }
  function objetivosJugar(P, i) { const h = eleccion(P, P.E.activo, i, "al_entrar"); return h ? candidatos(P, P.E.activo, h, i) : null; }
  function activables(P, i) {
    const E = P.E, J = jug(P, E.activo);
    if (E.pendiente || E.ganador !== null || fase(P).tipo !== "principal" || i.agotada || (J.mesa.includes(i) && i.mareo)) return [];
    return habs(P, i).map((h, k) => ({ h, k })).filter(({ h }) => h.cuando === "activada" && h.coste <= J.recurso && cumple(P, E.activo, h) && (!C.ELEGIBLES.includes(h.objetivo) || candidatos(P, E.activo, h, i).length))
      .map(({ h, k }) => ({ k, h, objetivos: C.ELEGIBLES.includes(h.objetivo) ? candidatos(P, E.activo, h, i) : null }));
  }
  function acciones(P) {
    const E = P.E, r = []; if (E.ganador !== null) return r;
    if (E.pendiente) {
      if (E.pendiente.t === "descartar") return jug(P, E.pendiente.j).mano.map(i => ({ t: "descartar", uid: i.uid }));
      return [{ t: "bloquear", pares: {} }];
    }
    const J = jug(P, E.activo);
    if (fase(P).tipo === "principal") {
      for (const i of J.mano) if (!jugable(P, i)) { const o = objetivosJugar(P, i); if (o) for (const x of o) r.push({ t: "jugar", uid: i.uid, objetivo: x }); else r.push({ t: "jugar", uid: i.uid }); }
      for (const i of [...J.mesa, ...J.reliquias]) for (const a of activables(P, i)) if (a.objetivos) for (const x of a.objetivos) r.push({ t: "activar", uid: i.uid, k: a.k, objetivo: x }); else r.push({ t: "activar", uid: i.uid, k: a.k });
    } else if (fase(P).tipo === "combate") {
      const at = atacantes(P);
      if (P.juego.reglas.combate === "directo") for (const i of at) for (const x of blancosDe(P, i)) r.push({ t: "atacar", uid: i.uid, objetivo: x });
      else if (at.length) r.push({ t: "atacar", uids: at.map(i => i.uid) });
    }
    r.push({ t: "pasar" });
    return r;
  }
  function puedeBloquear(P, uAt, i) { const x = jug(P, P.E.activo).mesa.find(z => z.uid === uAt); return !!x && !i.agotada && !tiene(P, x, "esquiva"); }
  /* Quien debe decidir ahora. */
  const decide = P => P.E.pendiente ? P.E.pendiente.j : P.E.activo;

  /* Aplica una acción. Devuelve "" o el motivo por el que no es legal. */
  function aplicar(P, a) {
    const E = P.E; if (E.ganador !== null) return "La partida terminó";
    if (E.pendiente) {
      const p = E.pendiente;
      if (p.t === "descartar") {
        const J = jug(P, p.j), k = J.mano.findIndex(i => i.uid === a.uid); if (a.t !== "descartar" || k < 0) return "Debes descartar una carta";
        const i = J.mano.splice(k, 1)[0]; J.cementerio.push(i); ev(P, "descarta", { uid: i.uid, j: p.j }); log(P, `${J.nombre} descarta ${carta(P, i).nombre}.`);
        if (J.mano.length <= P.juego.reglas.limiteMano) { E.pendiente = null; avanzar(P); }
        return "";
      }
      if (a.t !== "bloquear") return "Falta decidir los bloqueos";
      const usados = Object.values(a.pares), D = jug(P, p.j);
      if (new Set(usados).size !== usados.length) return "Cada criatura bloquea a un solo atacante";
      for (const [u, b] of Object.entries(a.pares)) { const i = D.mesa.find(x => x.uid === b); if (!p.atacantes.includes(+u) || !i || !puedeBloquear(P, +u, i)) return "Bloqueo no permitido"; }
      resolverBloqueo(P, a.pares); return "";
    }
    const j = E.activo, J = jug(P, j);
    if (a.t === "pasar") { avanzar(P); return ""; }
    if (a.t === "jugar") {
      const i = J.mano.find(x => x.uid === a.uid); if (!i) return "La carta no está en tu mano";
      const no = jugable(P, i); if (no) return no;
      const ob = objetivosJugar(P, i); if (ob && !ob.includes(a.objetivo)) return "Elige un objetivo válido";
      const c = carta(P, i); J.mano.splice(J.mano.indexOf(i), 1);
      if (c.tipo === "recurso") { J.bajo = true; J.recursoMax = Math.min(P.juego.reglas.recursoMaximo, J.recursoMax + 1); J.recurso++; ev(P, "recurso", { uid: i.uid, j }); log(P, `${J.nombre} baja ${c.nombre}.`); disparar(P, j, i, "al_entrar", a.objetivo); comprobar(P); return ""; }
      J.recurso -= c.coste; log(P, `${J.nombre} juega ${c.nombre}.`);
      if (c.tipo === "criatura") entrar(P, j, i); else if (c.tipo === "reliquia") { i.mareo = false; J.reliquias.push(i); ev(P, "entra", { uid: i.uid, j }); } else ev(P, "hechizo", { uid: i.uid, j });
      disparar(P, j, i, "al_entrar", a.objetivo);
      if (c.tipo === "hechizo") J.cementerio.push(limpia(i));
      comprobar(P); return "";
    }
    if (a.t === "activar") {
      const i = [...J.mesa, ...J.reliquias].find(x => x.uid === a.uid), z = i && activables(P, i).find(x => x.k === a.k);
      if (!z) return "No puedes activar esa habilidad"; if (z.objetivos && !z.objetivos.includes(a.objetivo)) return "Elige un objetivo válido";
      J.recurso -= z.h.coste; i.agotada = true; log(P, `${J.nombre} activa ${carta(P, i).nombre}.`); resolver(P, j, i, z.h, a.objetivo); comprobar(P); return "";
    }
    if (a.t === "atacar") {
      if (fase(P).tipo !== "combate") return "No estás en combate";
      const at = atacantes(P), us = a.uids || [a.uid];
      if (!us.length || new Set(us).size !== us.length || us.some(u => !at.some(i => i.uid === u))) return "Esa criatura no puede atacar";
      if (P.juego.reglas.combate === "directo") {
        if (us.length > 1) return "Ataca con una criatura a la vez";
        const x = at.find(i => i.uid === us[0]); if (!blancosDe(P, x).includes(a.objetivo)) return "Ese objetivo no es válido";
        x.agotada = true; ev(P, "ataque", { uid: x.uid, a: a.objetivo }); disparar(P, j, x, "al_atacar"); comprobar(P);
        if (E.ganador === null && J.mesa.includes(x)) { const y = jug(P, 1 - j).mesa.find(i => i.uid === a.objetivo); if (a.objetivo === "rival") golpeJugador(P, j, x, fuerza(P, j, x)); else if (y) choque(P, j, x, y); comprobar(P); }
        if (E.ganador === null && !atacantes(P).length) avanzar(P);
        return "";
      }
      for (const u of us) { const x = J.mesa.find(i => i.uid === u); if (!x) continue; x.agotada = true; disparar(P, j, x, "al_atacar"); }
      comprobar(P); if (E.ganador !== null) return "";
      const v = us.filter(u => J.mesa.some(i => i.uid === u)); log(P, `${J.nombre} ataca con ${v.length}.`);
      if (!v.length) { avanzar(P); return ""; }
      E.pendiente = { t: "bloquear", j: 1 - j, atacantes: v };
      if (!v.some(u => jug(P, 1 - j).mesa.some(i => puedeBloquear(P, u, i)))) resolverBloqueo(P, {});
      return "";
    }
    return "Acción desconocida";
  }
  const api = { crear, preparar, clonar, acciones, aplicar, decide, fase, fuerza, vidaDe, vidaMax, vidaJug, jugable, objetivosJugar, activables, atacantes, blancosDe, puedeBloquear, tiene, carta, buscar, habs };
  g.Motor = api; if (typeof module === "object") module.exports = api;
})(globalThis);
