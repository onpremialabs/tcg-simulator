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
  const base = (uid, c) => ({ uid, c, modF: 0, temF: 0, dano: 0, agotada: false, mareo: true, barrera: false, mudo: false });
  const nueva = (P, c) => base(++P.E.uid, c);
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
  /* Con premios, lo que "queda" a un jugador son los premios que le faltan al rival. */
  const vidaJug = (P, j) => ({ mazo: () => jug(P, j).mazo.length, premios: () => jug(P, 1 - j).premios.length, puntos: () => jug(P, j).vida })[P.juego.reglas.vida]();
  const activa = P => P.juego.reglas.combate === "activa", laActiva = (P, j) => jug(P, j).mesa.find(i => i.activa);
  function cumple(P, j, h) {
    const J = jug(P, j);
    if (h.si === "faccion") return J.mesa.filter(i => carta(P, i).faccion === h.siFaccion).length >= h.siN;
    if (h.si === "mesa") return J.mesa.length >= h.siN;
    if (h.si === "vida_baja") return vidaJug(P, j) <= h.siN;
    if (h.si === "mano_vacia") return !J.mano.length;
    return true;
  }
  const buscar = (P, uid) => { for (const j of [0, 1]) for (const z of ["mesa", "reliquias", "mano", "trampas"]) { const i = P.E.js[j][z].find(x => x.uid === uid); if (i) return { j, z, i }; } return null; };

  function crear(juego, mazoA, mazoB, op = {}) {
    const r = juego.reglas;
    const P = preparar(juego, { rng: (op.semilla ?? Math.floor(Math.random() * 2 ** 31)) | 0, uid: 0, turno: 0, activo: 0, fase: -1, pendiente: null, ganador: null, log: [], ev: [], js: [] });
    const E = P.E;
    for (const [k, m] of [mazoA, mazoB].entries()) {
      const mazo = [];
      for (const [c, n] of Object.entries(m.cartas)) if (P.idx[c]) for (let i = 0; i < n; i++) mazo.push(c);
      /* Se numeran ya barajadas: el número no delata qué carta es. */
      barajar(E, mazo); mazo.forEach((c, i) => mazo[i] = nueva(P, c));
      E.js.push({ nombre: (op.nombres || ["Tú", "La IA"])[k], vida: r.puntosVida, mazo, mano: [], mesa: [], reliquias: [], trampas: [], premios: [], cementerio: [], recurso: r.recursoInicial, recursoMax: r.recursoInicial, bajo: false, invocadas: 0, retiro: false, perdio: false, fatiga: 0 });
    }
    E.primero = E.activo = op.empieza ?? (azar(E) < .5 ? 0 : 1);
    E.js.forEach((J, j) => J.mano.push(...J.mazo.splice(-(r.manoInicial + (j === E.primero ? 0 : r.extraSegundo)))));
    if (r.combate === "activa") {
      for (const J of E.js) {
        const total = J.mano.length; if (![...J.mano, ...J.mazo].some(i => basica(P, i))) throw new Error("Un mazo no lleva criaturas básicas.");
        while (!J.mano.some(i => basica(P, i))) { J.mazo.push(...J.mano.splice(0)); barajar(E, J.mazo); J.mano.push(...J.mazo.splice(-total)); }
      }
    }
    if (r.vida === "premios") for (const J of E.js) J.premios.push(...J.mazo.splice(-Math.min(r.premios, Math.max(1, J.mazo.length - 1))));
    if (r.combate === "activa") E.pendiente = { t: "inicial", j: E.primero }; else empezarTurno(P);
    return P;
  }
  const basica = (P, i) => carta(P, i).tipo === "criatura" && !carta(P, i).evolucionaDe;
  function preparar(juego, E) {
    return { juego, E, idx: Object.fromEntries(juego.cartas.map(c => [c.id, c])), pal: Object.fromEntries(juego.palabras.map(p => [p.id, p])) };
  }
  function clonar(P) {
    const E = P.E, z = a => a.map(i => ({ ...i }));
    return { ...P, E: { ...E, log: [], ev: [], pendiente: E.pendiente && { ...E.pendiente }, js: E.js.map(J => ({ ...J, mazo: J.mazo.slice(), cementerio: J.cementerio.slice(), mano: z(J.mano), mesa: z(J.mesa), reliquias: z(J.reliquias), trampas: z(J.trampas), premios: J.premios.slice() })) } };
  }

  /* --- Operaciones --- */
  function perder(P, js) { if (P.E.ganador === null) { P.E.ganador = js.length > 1 ? -1 : 1 - js[0]; ev(P, "fin", {}); log(P, P.E.ganador < 0 ? "Empate." : `${nombreJ(P, P.E.ganador)} gana la partida.`); } }
  function moler(P, j, n) { const J = jug(P, j), k = Math.min(n, J.mazo.length); for (let i = 0; i < k; i++) J.cementerio.push(J.mazo.pop()); return k; }
  function danarJugador(P, j, n) {
    if (n <= 0) return 0;
    if (P.juego.reglas.vida === "premios") return 0;
    if (P.juego.reglas.vida === "mazo") moler(P, j, n); else jug(P, j).vida -= n;
    ev(P, "dano", { j, n }); log(P, `${nombreJ(P, j)} recibe ${n} de daño.`);
    return n;
  }
  function curarJugador(P, j, n) {
    const J = jug(P, j); let k = 0;
    if (P.juego.reglas.vida === "mazo") for (; k < n && J.cementerio.length; k++) J.mazo.unshift(limpia(J.cementerio.pop()));
    else if (P.juego.reglas.vida === "puntos") { k = Math.max(0, Math.min(n, P.juego.reglas.puntosVida - J.vida)); J.vida += k; }
    if (k) ev(P, "cura", { j, n: k });
  }
  const limpia = i => base(i.uid, i.c);
  const restos = i => [limpia(i), ...(i.energias || []).map(e => base(e.uid, e.c)), ...(i.debajo || [])];
  function robar(P, j, n) {
    const J = jug(P, j);
    for (let i = 0; i < n; i++) {
      if (J.mazo.length) { const c = { ...J.mazo.pop() }; J.mano.push(c); ev(P, "robo", { j, uid: c.uid }); }
      else if (P.juego.reglas.sinCartas === "pierde" || P.juego.reglas.vida === "premios") { if (!J.perdio) log(P, `${nombreJ(P, j)} no puede robar.`); J.perdio = true; }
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
    i.barrera = tiene(P, i, "barrera"); i.mareo = !tiene(P, i, "prisa"); i.agotada = false; i.nueva = true;
    J.mesa.push(i); ev(P, "entra", { uid: i.uid, j }); return true;
  }
  /* Muertes en cadena y fin de partida. */
  function comprobar(P) {
    for (let v = 0; v < 30; v++) {
      const m = [];
      for (const j of [0, 1]) for (const i of jug(P, j).mesa) if (i.muere || (P.juego.reglas.choque === "posicion" ? i.dano > 0 : true) && vidaDe(P, j, i) <= 0) m.push([j, i, habs(P, i)]);
      if (!m.length) break;
      for (const [j, i] of m) { const J = jug(P, j); J.mesa.splice(J.mesa.indexOf(i), 1); delete i.muere; J.cementerio.push(...restos(i)); ev(P, "muere", { uid: i.uid, j });
        const K = jug(P, 1 - j); if (P.juego.reglas.vida === "premios" && K.premios.length) { const p = K.premios.pop(); K.mano.push(p); ev(P, "premio", { j: 1 - j, uid: p.uid }); } log(P, `${carta(P, i).nombre} muere.`); }
      for (const [j, i, hs] of m) for (const h of hs) if (h.cuando === "al_morir" && P.E.ganador === null) resolver(P, j, i, h);
    }
    const ko = P.E.turno ? [0, 1].filter(j => vidaJug(P, j) <= 0 || jug(P, j).perdio || (activa(P) && !jug(P, j).mesa.length)) : [];
    if (ko.length) perder(P, ko);
  }
  const filtro = (P, h) => i => (!h.faccion || carta(P, i).faccion === h.faccion) && (h.tope === undefined || fuerza(P, P.E.js[0].mesa.includes(i) ? 0 : 1, i) <= h.tope);
  function candidatos(P, j, h, fuente) {
    const f = filtro(P, h);
    const mias = jug(P, j).mesa.filter(i => i !== fuente && f(i)), suyas = jug(P, 1 - j).mesa.filter(i => f(i) && !tiene(P, i, "inmune"));
    const u = a => a.map(i => i.uid);
    return { criatura_rival: u(suyas), criatura_propia: u(mias), criatura: u([...suyas, ...mias]), cualquiera: [...u(suyas), "rival"] }[h.objetivo] || [];
  }
  function resolver(P, j, fuente, h, elegido) {
    if (!cumple(P, j, h)) return;
    const o = h.objetivo, J = jug(P, j), R = jug(P, 1 - j);
    const f = filtro(P, h);
    let blancos = [], aJug = null;
    if (o === "rival") aJug = 1 - j; else if (o === "propio") aJug = j;
    else if (o === "si_misma") blancos = J.mesa.includes(fuente) ? [[j, fuente]] : [];
    else if (o === "todas_rivales") blancos = R.mesa.filter(f).map(i => [1 - j, i]);
    else if (o === "todas_propias") blancos = J.mesa.filter(f).map(i => [j, i]);
    else if (o === "azar_rival") { const a = R.mesa.filter(f); if (a.length) blancos = [[1 - j, a[Math.floor(azar(P.E) * a.length)]]]; }
    else if (o === "causante") { const b = buscar(P, elegido); if (!b || b.z !== "mesa" || !f(b.i) || tiene(P, b.i, "inmune")) return; blancos = [[b.j, b.i]]; }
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
      case "devolver": blancos.forEach(([k, i]) => { const K = jug(P, k); K.mesa.splice(K.mesa.indexOf(i), 1); const [yo, ...otras] = restos(i); K.mano.push(yo); K.cementerio.push(...otras); ev(P, "vuelve", { uid: i.uid }); }); break;
      case "silenciar": blancos.forEach(([, i]) => { i.mudo = true; i.barrera = false; ev(P, "barrera", { uid: i.uid }); }); break;
      case "recurso": J.recurso += n; break;
      case "detener": P.E.detenido = true; break;
      case "invocar": if (P.idx[h.carta] && P.idx[h.carta].tipo === "criatura") for (let k = 0; k < n; k++) entrar(P, j, nueva(P, h.carta)); break;
    }
  }
  function disparar(P, j, i, cuando, elegido) {
    for (const h of habs(P, i)) { if (P.E.ganador !== null) return; if (h.cuando === cuando) resolver(P, j, i, h, elegido); }
  }
  function dispararMesa(P, j, cuando) { const J = jug(P, j); for (const i of [...J.reliquias, ...J.mesa]) if (J.mesa.includes(i) || J.reliquias.includes(i)) disparar(P, j, i, cuando); comprobar(P); }

  /* El rival cae en la primera trampa que le corresponda. */
  function trampas(P, d, cuando, causa) {
    const J = jug(P, d), t = J.trampas.find(i => habs(P, i).some(h => h.cuando === cuando && cumple(P, d, h) && (h.objetivo !== "causante" || (b => b && b.z === "mesa" && filtro(P, h)(b.i) && !tiene(P, b.i, "inmune"))(buscar(P, causa)))));
    if (!t || P.E.ganador !== null) return;
    J.trampas.splice(J.trampas.indexOf(t), 1); log(P, `${J.nombre} activa la trampa ${carta(P, t).nombre}.`); ev(P, "trampa", { uid: t.uid, j: d, c: t.c });
    disparar(P, d, t, cuando, causa); J.cementerio.push(limpia(t)); comprobar(P);
  }
  /* Con criatura activa: si a alguien le falta, la elige (o entra sola si es la única). */
  function promocion(P, sigue) {
    if (!activa(P)) return false;
    while (P.E.ganador === null) {
      const j = [P.E.activo, 1 - P.E.activo].find(j => jug(P, j).mesa.length && !laActiva(P, j)); if (j === undefined) return false;
      if (jug(P, j).mesa.length > 1) { P.E.pendiente = { t: "promover", j, sigue }; return true; }
      jug(P, j).mesa[0].activa = true;
    }
    return false;
  }

  /* --- Turno --- */
  const PREVIA = { tipo: "previa", nombre: "Preparación" }, fase = P => P.juego.fases[P.E.fase] || PREVIA;
  function empezarTurno(P) {
    const E = P.E; E.turno++; E.fase = -1;
    if (E.turno > P.juego.reglas.limiteTurnos) { E.ganador = -1; ev(P, "fin", {}); log(P, "Se alcanzó el límite de turnos: empate."); return; }
    const J = jug(P, E.activo); J.bajo = J.retiro = false; J.invocadas = 0; [...J.mesa, ...J.reliquias].forEach(i => i.mareo = i.nueva = i.usada = i.movida = false);
    log(P, `Turno ${E.turno}: ${J.nombre}.`); ev(P, "turno", { j: E.activo });
    dispararMesa(P, E.activo, "inicio_turno");
    avanzar(P);
  }
  function avanzar(P) {
    const E = P.E, r = P.juego.reglas;
    while (E.ganador === null) {
      if (promocion(P, true)) return;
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
  const atacantes = P => activa(P) ? jug(P, P.E.activo).mesa.filter(i => i.activa && !i.agotada && ataquesDe(P, i).some(a => a.puede))
    : jug(P, P.E.activo).mesa.filter(i => !i.mareo && !i.agotada && !i.defensa && fuerza(P, P.E.activo, i) > 0);
  function ataquesDe(P, i) {
    const c = carta(P, i), en = i.energias || [], pr = en.filter(e => P.idx[e.c].faccion === c.faccion).length, r = P.juego.reglas;
    return i.mudo ? [] : c.ataques.map((a, k) => ({ a, k, puede: r.recurso === "unidas" ? en.length >= a.coste && pr >= a.propias : r.recurso === "ninguno" || a.coste <= jug(P, P.E.activo).recurso }));
  }
  function atacarActiva(P, j, x, a) {
    const d = 1 - j, y = laActiva(P, d), E = P.E; x.agotada = true; if (P.juego.reglas.recurso !== "unidas" && P.juego.reglas.recurso !== "ninguno") jug(P, j).recurso -= a.coste;
    log(P, `${carta(P, x).nombre} usa ${a.nombre}.`); if (y) ev(P, "ataque", { uid: x.uid, a: y.uid });
    E.detenido = false; trampas(P, d, "rival_ataca", x.uid); disparar(P, j, x, "al_atacar"); comprobar(P);
    if (E.ganador === null && !E.detenido && jug(P, j).mesa.includes(x) && y && jug(P, d).mesa.includes(y)) {
      let n = a.dano ? Math.max(0, a.dano + fuerza(P, j, x) - carta(P, x).fuerza) : 0; const deb = n && carta(P, y).debil && carta(P, y).debil === carta(P, x).faccion; if (deb) { n *= 2; log(P, "Es su debilidad: daño doble."); }
      const h = danarCriatura(P, d, y, n); if (h && tiene(P, x, "letal")) y.muere = true; if (h && tiene(P, x, "drenar")) x.dano = Math.max(0, x.dano - h);
      if (a.hab) resolver(P, j, x, a.hab); comprobar(P);
    }
    if (E.ganador === null) avanzar(P);
  }
  function blancosDe(P, i) {
    const R = jug(P, 1 - P.E.activo).mesa, g = tiene(P, i, "esquiva") ? [] : R.filter(x => tiene(P, x, "guardian"));
    return g.length ? g.map(x => x.uid) : P.juego.reglas.directo === "sin_criaturas" && R.length && !tiene(P, i, "esquiva") ? R.map(x => x.uid) : [...R.map(x => x.uid), "rival"];
  }
  function golpeJugador(P, a, i, n) { const d = danarJugador(P, 1 - a, n); if (d && tiene(P, i, "drenar")) curarJugador(P, a, d); }
  function choque(P, a, x, y) {
    const d = 1 - a, fx = fuerza(P, a, x), fy = fuerza(P, d, y), r = P.juego.reglas;
    log(P, `${carta(P, x).nombre} (${fx}) contra ${carta(P, y).nombre} (${fy}).`);
    let sobra;
    if (r.choque === "posicion") {
      const def = y.defensa ? Math.max(0, vidaDe(P, d, y)) : fy; sobra = fx - def;
      if (sobra > 0 || tiene(P, x, "letal")) destruir(P, y);
      if (sobra < 0) { danarJugador(P, a, -sobra); if (!y.defensa) destruir(P, x); }
      if (sobra === 0 && !y.defensa) { destruir(P, y); destruir(P, x); }
      if (tiene(P, y, "letal")) destruir(P, x);
      if (sobra > 0 && (!y.defensa || r.excedente || tiene(P, x, "arrollar"))) golpeJugador(P, a, x, sobra);
      return;
    }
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
  const basesDe = (P, j, c) => jug(P, j).mesa.filter(i => i.c === c.evolucionaDe && !i.nueva && P.E.turno > 2);
  const pagar = (P, c) => C.sinCoste(P.juego.reglas) ? 0 : c.coste;
  const debiles = (P, j, n) => [...jug(P, j).mesa].sort((a, b) => fuerza(P, j, a) + vidaMax(P, j, a) - fuerza(P, j, b) - vidaMax(P, j, b)).slice(0, n).map(i => i.uid);
  const puedePosicion = (P, i) => P.juego.reglas.choque === "posicion" && !P.E.pendiente && P.E.ganador === null && fase(P).tipo === "principal" && jug(P, P.E.activo).mesa.includes(i) && !i.nueva && !i.movida && !i.agotada;
  const puedeRetirar = P => { if (!activa(P) || P.E.pendiente || P.E.ganador !== null || fase(P).tipo !== "principal") return false; const J = jug(P, P.E.activo), x = laActiva(P, P.E.activo); return !!x && J.mesa.length > 1 && !J.retiro && (x.energias || []).length >= (P.juego.reglas.recurso === "unidas" ? carta(P, x).retirada : 0); };
  const eleccion = (P, j, i, cuando) => habs(P, i).find(h => h.cuando === cuando && C.ELEGIBLES.includes(h.objetivo) && cumple(P, j, h) && candidatos(P, j, h, i).length);
  function jugable(P, i) {
    const E = P.E, J = jug(P, E.activo), c = carta(P, i), r = P.juego.reglas;
    if (E.pendiente || E.ganador !== null || fase(P).tipo !== "principal") return "Solo en la fase principal";
    if (c.tipo === "recurso") return r.recurso !== "cartas" && r.recurso !== "unidas" ? "Este juego no usa cartas de recurso" : J.bajo ? "Ya bajaste un recurso este turno" : r.recurso === "unidas" && !J.mesa.length ? "Necesitas una criatura a la que unirlo" : "";
    if (pagar(P, c) > J.recurso) return `Cuesta ${c.coste} y tienes ${J.recurso}`;
    if (c.tipo === "trampa" && J.trampas.length >= 5) return "No te caben más trampas";
    if (c.tipo === "criatura") {
      if (r.invocaciones && J.invocadas >= r.invocaciones) return r.invocaciones === 1 ? "Ya invocaste este turno" : "Ya hiciste tus invocaciones del turno";
      const t = C.tributosDe(r, c); if (c.evolucionaDe) { if (!basesDe(P, E.activo, c).length) return `Evoluciona de ${P.idx[c.evolucionaDe].nombre}, que debe llevar un turno en mesa`; }
      else if (J.mesa.length < t) return `Necesita ${t} ${t === 1 ? "tributo" : "tributos"}`; else if (J.mesa.length - t >= r.maxMesa) return "Tu mesa está llena";
    }
    if (c.tipo === "hechizo") { const hs = habs(P, i).filter(h => h.cuando === "al_entrar" && cumple(P, E.activo, h)); if (!hs.some(h => !C.ELEGIBLES.includes(h.objetivo) || candidatos(P, E.activo, h, i).length)) return "No hay objetivo válido"; }
    return "";
  }
  function objetivosJugar(P, i) { const c = carta(P, i); if (c.tipo === "recurso" && P.juego.reglas.recurso === "unidas") return jug(P, P.E.activo).mesa.map(x => x.uid); if (c.evolucionaDe) return basesDe(P, P.E.activo, c).map(x => x.uid); if (c.tipo === "trampa") return null; const h = eleccion(P, P.E.activo, i, "al_entrar"); return h ? candidatos(P, P.E.activo, h, i) : null; }
  function activables(P, i) {
    const E = P.E, J = jug(P, E.activo);
    if (E.pendiente || E.ganador !== null || fase(P).tipo !== "principal" || i.usada || (!C.sinCoste(P.juego.reglas) && (i.agotada || (J.mesa.includes(i) && i.mareo)))) return [];
    return habs(P, i).map((h, k) => ({ h, k })).filter(({ h }) => h.cuando === "activada" && pagar(P, h) <= J.recurso && cumple(P, E.activo, h) && (!C.ELEGIBLES.includes(h.objetivo) || candidatos(P, E.activo, h, i).length))
      .map(({ h, k }) => ({ k, h, objetivos: C.ELEGIBLES.includes(h.objetivo) ? candidatos(P, E.activo, h, i) : null }));
  }
  function acciones(P) {
    const E = P.E, r = []; if (E.ganador !== null) return r;
    if (E.pendiente) {
      if (E.pendiente.t === "descartar") return jug(P, E.pendiente.j).mano.map(i => ({ t: "descartar", uid: i.uid }));
      if (E.pendiente.t === "promover") return jug(P, E.pendiente.j).mesa.map(i => ({ t: "promover", uid: i.uid }));
      if (E.pendiente.t === "inicial") return jug(P, E.pendiente.j).mano.filter(i => basica(P, i)).map(i => ({ t: "inicial", uid: i.uid }));
      return [{ t: "bloquear", pares: {} }];
    }
    const J = jug(P, E.activo);
    if (fase(P).tipo === "principal") {
      for (const i of J.mano) if (!jugable(P, i)) { const o = objetivosJugar(P, i); const pos = P.juego.reglas.choque === "posicion" && carta(P, i).tipo === "criatura" ? [false, true] : [false]; for (const x of o || [undefined]) for (const d of pos) { const a = { t: "jugar", uid: i.uid }; if (x !== undefined) a.objetivo = x; if (d) a.defensa = true; r.push(a); } }
      for (const i of J.mesa) if (puedePosicion(P, i)) r.push({ t: "posicion", uid: i.uid });
      if (puedeRetirar(P)) for (const i of J.mesa) if (!i.activa) r.push({ t: "retirar", uid: i.uid });
      for (const i of [...J.mesa, ...J.reliquias]) for (const a of activables(P, i)) if (a.objetivos) for (const x of a.objetivos) r.push({ t: "activar", uid: i.uid, k: a.k, objetivo: x }); else r.push({ t: "activar", uid: i.uid, k: a.k });
    } else if (fase(P).tipo === "combate") {
      const at = atacantes(P);
      if (activa(P)) { for (const i of at) for (const x of ataquesDe(P, i)) if (x.puede) r.push({ t: "atacar", uid: i.uid, k: x.k }); }
      else if (P.juego.reglas.combate === "directo") for (const i of at) for (const x of blancosDe(P, i)) r.push({ t: "atacar", uid: i.uid, objetivo: x });
      else if (at.length) r.push({ t: "atacar", uids: at.map(i => i.uid) });
    }
    r.push({ t: "pasar" });
    return r;
  }
  function puedeBloquear(P, uAt, i) { const x = jug(P, P.E.activo).mesa.find(z => z.uid === uAt); return !!x && !i.agotada && !tiene(P, x, "esquiva"); }
  /* Quien debe decidir ahora. */
  const decide = P => P.E.pendiente ? P.E.pendiente.j : P.E.activo;

  /* Aplica una acción. Devuelve "" o el motivo por el que no es legal. */
  function aplicar(P, a) { const e = ejecutar(P, a); if (!e && P.E.ganador === null && !P.E.pendiente && P.E.turno) promocion(P, false); return e; }
  function ejecutar(P, a) {
    const E = P.E; if (E.ganador !== null) return "La partida terminó";
    if (E.pendiente) {
      const p = E.pendiente;
      if (p.t === "descartar") {
        const J = jug(P, p.j), k = J.mano.findIndex(i => i.uid === a.uid); if (a.t !== "descartar" || k < 0) return "Debes descartar una carta";
        const i = J.mano.splice(k, 1)[0]; J.cementerio.push(i); ev(P, "descarta", { uid: i.uid, j: p.j }); log(P, `${J.nombre} descarta ${carta(P, i).nombre}.`);
        if (J.mano.length <= P.juego.reglas.limiteMano) { E.pendiente = null; avanzar(P); }
        return "";
      }
      if (p.t === "promover") { const i = jug(P, p.j).mesa.find(i => i.uid === a.uid); if (a.t !== "promover" || !i) return "Elige una criatura de tu banca"; i.activa = true; E.pendiente = null; log(P, `${nombreJ(P, p.j)} adelanta a ${carta(P, i).nombre}.`); if (p.sigue) avanzar(P); return ""; }
      if (p.t === "inicial") {
        const J = jug(P, p.j), i = J.mano.find(i => i.uid === a.uid); if (a.t !== "inicial" || !i || !basica(P, i)) return "Elige una criatura básica de tu mano";
        J.mano.splice(J.mano.indexOf(i), 1); entrar(P, p.j, i); i.activa = true; log(P, `${J.nombre} empieza con ${carta(P, i).nombre}.`);
        if (p.j === E.primero) E.pendiente = { t: "inicial", j: 1 - p.j }; else { E.pendiente = null; empezarTurno(P); } return "";
      }
      if (a.t !== "bloquear" || !a.pares || typeof a.pares !== "object") return "Falta decidir los bloqueos";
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
      const c = carta(P, i), nt = C.tributosDe(P.juego.reglas, c), tr = nt && !c.evolucionaDe ? Array.isArray(a.tributos) ? a.tributos : debiles(P, j, nt) : [];
      if (tr.length !== (c.evolucionaDe ? 0 : nt) || new Set(tr).size !== tr.length || tr.some(u => !J.mesa.some(x => x.uid === u))) return `Elige ${nt} ${nt === 1 ? "tributo" : "tributos"}`;
      J.mano.splice(J.mano.indexOf(i), 1);
      if (c.tipo === "recurso" && P.juego.reglas.recurso === "unidas") { const b = J.mesa.find(x => x.uid === a.objetivo); J.bajo = true; b.energias = [...(b.energias || []), { uid: i.uid, c: i.c }]; ev(P, "une", { uid: b.uid }); log(P, `${J.nombre} une ${c.nombre} a ${carta(P, b).nombre}.`); return ""; }
      if (c.tipo === "recurso") { J.bajo = true; J.recursoMax = Math.min(P.juego.reglas.recursoMaximo, J.recursoMax + 1); J.recurso++; ev(P, "recurso", { uid: i.uid, j }); log(P, `${J.nombre} baja ${c.nombre}.`); disparar(P, j, i, "al_entrar", a.objetivo); comprobar(P); return ""; }
      J.recurso -= pagar(P, c);
      if (c.tipo === "trampa") { J.trampas.push(i); log(P, `${J.nombre} coloca una trampa.`); ev(P, "coloca", { uid: i.uid, j }); return ""; }
      log(P, `${J.nombre} juega ${c.nombre}.`);
      if (c.tipo === "criatura") {
        J.invocadas++;
        if (c.evolucionaDe) { const b = J.mesa.find(x => x.uid === a.objetivo); J.mesa[J.mesa.indexOf(b)] = Object.assign(i, { energias: b.energias, debajo: [...(b.debajo || []), limpia(b)], dano: b.dano, activa: b.activa, agotada: b.agotada, mareo: b.mareo, nueva: true, barrera: tiene(P, i, "barrera") }); ev(P, "evoluciona", { uid: i.uid, de: b.uid, j }); }
        else { for (const u of tr) { const b = J.mesa.find(x => x.uid === u); J.mesa.splice(J.mesa.indexOf(b), 1); J.cementerio.push(...restos(b)); ev(P, "muere", { uid: u, j }); } entrar(P, j, i); if (a.defensa && P.juego.reglas.choque === "posicion") i.defensa = true; }
      } else if (c.tipo === "reliquia") { i.mareo = false; J.reliquias.push(i); ev(P, "entra", { uid: i.uid, j }); } else ev(P, "hechizo", { uid: i.uid, j });
      disparar(P, j, i, "al_entrar", a.objetivo);
      if (c.tipo === "criatura" && J.mesa.includes(i)) trampas(P, 1 - j, "rival_invoca", i.uid);
      if (c.tipo === "hechizo") J.cementerio.push(limpia(i));
      comprobar(P); return "";
    }
    if (a.t === "activar") {
      const i = [...J.mesa, ...J.reliquias].find(x => x.uid === a.uid), z = i && activables(P, i).find(x => x.k === a.k);
      if (!z) return "No puedes activar esa habilidad"; if (z.objetivos && !z.objetivos.includes(a.objetivo)) return "Elige un objetivo válido";
      J.recurso -= pagar(P, z.h); if (C.sinCoste(P.juego.reglas)) i.usada = true; else i.agotada = true; log(P, `${J.nombre} activa ${carta(P, i).nombre}.`); resolver(P, j, i, z.h, a.objetivo); comprobar(P); return "";
    }
    if (a.t === "posicion") { const i = J.mesa.find(x => x.uid === a.uid); if (!i || !puedePosicion(P, i)) return "No puede cambiar de posición ahora"; i.defensa = !i.defensa; i.movida = true; log(P, `${carta(P, i).nombre} pasa a ${i.defensa ? "defensa" : "ataque"}.`); return ""; }
    if (a.t === "retirar") {
      const i = J.mesa.find(x => x.uid === a.uid), x = laActiva(P, j); if (!puedeRetirar(P) || !i || i.activa) return "No puedes retirarte";
      const n = P.juego.reglas.recurso === "unidas" ? carta(P, x).retirada : 0, en = x.energias || []; J.cementerio.push(...en.slice(0, n).map(e => base(e.uid, e.c))); x.energias = en.slice(n); x.activa = false; i.activa = true; J.retiro = true; log(P, `${carta(P, x).nombre} se retira y entra ${carta(P, i).nombre}.`); return "";
    }
    if (a.t === "atacar" && activa(P)) { const x = fase(P).tipo === "combate" && atacantes(P).find(i => i.uid === a.uid), q = x && ataquesDe(P, x).find(z => z.k === a.k); if (!q || !q.puede) return "Ese ataque no se puede usar"; atacarActiva(P, j, x, q.a); return ""; }
    if (a.t === "atacar") {
      if (fase(P).tipo !== "combate") return "No estás en combate";
      const at = atacantes(P), us = Array.isArray(a.uids) ? a.uids : [a.uid];
      if (!us.length || new Set(us).size !== us.length || us.some(u => !at.some(i => i.uid === u))) return "Esa criatura no puede atacar";
      if (P.juego.reglas.combate === "directo") {
        if (us.length > 1) return "Ataca con una criatura a la vez";
        const x = at.find(i => i.uid === us[0]); if (!blancosDe(P, x).includes(a.objetivo)) return "Ese objetivo no es válido";
        x.agotada = true; ev(P, "ataque", { uid: x.uid, a: a.objetivo }); E.detenido = false; trampas(P, 1 - j, "rival_ataca", x.uid); if (J.mesa.includes(x)) disparar(P, j, x, "al_atacar"); comprobar(P);
        if (E.ganador === null && !E.detenido && J.mesa.includes(x)) { const y = jug(P, 1 - j).mesa.find(i => i.uid === a.objetivo); if (a.objetivo === "rival") golpeJugador(P, j, x, fuerza(P, j, x)); else if (y) choque(P, j, x, y); comprobar(P); }
        if (E.ganador === null && !atacantes(P).length) avanzar(P);
        return "";
      }
      for (const u of us) { const x = J.mesa.find(i => i.uid === u); if (!x) continue; x.agotada = true; disparar(P, j, x, "al_atacar"); }
      comprobar(P); if (E.ganador !== null) return "";
      E.detenido = false; trampas(P, 1 - j, "rival_ataca", us[0]); if (E.ganador !== null) return "";
      const v = us.filter((u, k) => J.mesa.some(i => i.uid === u) && !(k === 0 && E.detenido)); log(P, `${J.nombre} ataca con ${v.length}.`);
      if (!v.length) { avanzar(P); return ""; }
      E.pendiente = { t: "bloquear", j: 1 - j, atacantes: v };
      if (!v.some(u => jug(P, 1 - j).mesa.some(i => puedeBloquear(P, u, i)))) resolverBloqueo(P, {});
      return "";
    }
    return "Acción desconocida";
  }
  /* Lo que un jugador puede saber del estado: se envía al otro navegador. "?" es una carta oculta. */
  function vista(P, j) {
    const E = P.E, q = i => ({ uid: i.uid, c: "?" });
    return { ...E, rng: 0, log: [], ev: [], js: E.js.map((J, k) => ({ ...J, mazo: J.mazo.length, premios: J.premios.length, mano: k === j ? J.mano : J.mano.map(q), trampas: k === j ? J.trampas : J.trampas.map(q) })) };
  }
  const OCULTA = { id: "?", nombre: "Carta oculta", tipo: "hechizo", coste: 0, fuerza: 0, vida: 1, faccion: "", rareza: "comun", palabras: [], habilidades: [], ataques: [], ambiente: "", motivo: "luna", semilla: 1, evolucionaDe: "", debil: "" };
  function deVista(juego, v) {
    const P = preparar(juego, { ...v, js: v.js.map((J, k) => ({ ...J, mazo: Array.from({ length: J.mazo }, (_, i) => ({ uid: -1 - i - k * 1000, c: "?" })), premios: Array.from({ length: J.premios }, (_, i) => ({ uid: -5001 - i - k * 1000, c: "?" })) })) });
    P.idx["?"] = OCULTA; return P;
  }
  const api = { crear, vista, deVista, preparar, clonar, acciones, aplicar, decide, fase, fuerza, vidaDe, vidaMax, vidaJug, jugable, objetivosJugar, activables, atacantes, blancosDe, puedeBloquear, ataquesDe, laActiva, basica, puedePosicion, puedeRetirar, tiene, carta, buscar, habs };
  g.Motor = api; if (typeof module === "object") module.exports = api;
})(globalThis);
