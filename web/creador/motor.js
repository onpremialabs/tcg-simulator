"use strict";
/* Motor de reglas: puro, sin DOM. P = {juego, idx, E}; E es serializable. */
(function (g) {
  const C = g.Catalogo || require("./catalogo.js"), G0 = g.Pasos || require("./pasos.js"), L0 = g.Leyendas || require("./leyendas.js");
  const azar = E => { let t = (E.rng = (E.rng + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const barajar = (E, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(azar(E) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } };
  const OCULTA = { id: "?", nombre: "Carta oculta", tipo: "hechizo", coste: 0, fuerza: 0, vida: 1, faccion: "", rareza: "comun", palabras: [], habilidades: [], ataques: [], ambiente: "", motivo: "luna", semilla: 1, evolucionaDe: "", debil: "", retirada: 0, pasos: [], poderes: [] };
  /* Una carta puesta boca abajo en la banca se trata como un básico sin nada hasta que se voltea. */
  const TAPADA = { ...OCULTA, id: "?t", nombre: "Carta boca abajo", tipo: "criatura", vida: 40, poderes: [{ k: "voltear", nombre: "Voltear", texto: "", activo: true, siempre: true, pasos: [{ e: "voltear" }] }] };
  /* La carta tal como se comporta en la mesa: con el tipo copiado o convertida en otro Pokémon. */
  const carta = (P, i) => {
    if (i.tapada) return TAPADA; let c = P.idx[i.c]; if (i.como) c = { ...P.idx[i.como], poderes: c.poderes }; else if (P.transforma && i.activa) c = G.neo.copia(P, i) || c;
    const fac = i.fac && (i.facT === undefined || i.facT === P.E.turno && !(i.est && i.est.s)); return fac || i.deb || i.res || i.basico ? { ...c, ...(fac ? { faccion: i.fac } : {}), ...(i.deb ? { debil: i.deb } : {}), ...(i.res ? { resiste: i.res } : {}), ...(i.basico ? { evolucionaDe: "" } : {}) } : c;
  };
  const jug = (P, j) => P.E.js[j];
  const nombreJ = (P, j) => P.E.js[j].nombre;
  const ev = (P, t, d) => P.E.ev.push({ t, ...d });
  const log = (P, m) => P.E.log.push(m);
  const base = (uid, c) => ({ uid, c, modF: 0, temF: 0, dano: 0, agotada: false, mareo: true, barrera: false, mudo: false });
  const nueva = (P, c) => base(++P.E.uid, c);
  const calla = (P, i) => i.mudo || (P.E.mudas || P.callan.size) && L.callada(P, i);
  const reglasDe = (P, i) => calla(P, i) ? [] : carta(P, i).palabras.map(p => P.pal[p]).filter(Boolean);
  const propias = (P, i) => calla(P, i) ? [] : [...carta(P, i).habilidades, ...(i.presta || []).flatMap(p => P.idx[p.c].habilidades), ...reglasDe(P, i).flatMap(p => p.habilidades)];
  /* Las armas actúan a través de su portador. */
  const habs = (P, i) => i.armas ? [...propias(P, i), ...i.armas.flatMap(a => propias(P, a))] : propias(P, i);
  /* Los recursos con habilidad también cuentan como permanentes. */
  const vivos = J => J.recursos.filter(i => i.vivo), permanentes = J => [...J.mesa, ...J.reliquias, ...vivos(J)];
  /* Quien juega: el del turno o, en la guerra de hechizos, el que tenga la palabra. */
  const quien = P => P.E.pendiente && P.E.pendiente.t === "guerra" ? P.E.pendiente.j : P.E.activo;
  const deF = (P, l, f) => f ? l.filter(i => carta(P, i).faccion === f).length : l.length;
  function veces(P, j, h, i) {
    if (!h.por) return 1; const J = jug(P, j), R = jug(P, 1 - j), f = h.porFaccion;
    return ({ criaturas_propias: () => deF(P, J.mesa, f), criaturas_rivales: () => deF(P, R.mesa, f), criaturas: () => deF(P, J.mesa, f) + deF(P, R.mesa, f), copias: () => J.mesa.filter(x => x !== i && x.c === i.c).length, reliquias: () => J.reliquias.length, armas: () => J.mesa.reduce((a, x) => a + (x.armas || []).length, 0),
      recursos: () => J.recursoMax, recursos_rival: () => R.recursoMax, mano: () => J.mano.length, mano_rival: () => R.mano.length, recursos_cementerio: () => J.cementerio.filter(x => carta(P, x).tipo === "recurso").length }[h.por] || L.por(P, j, h, i) || (() => 0))();
  }
  const enLucha = (P, en, i) => { const c = P.E.combate; return !!c && (en !== "defensa" && c.at.includes(i.uid) || en !== "ataque" && Object.values(c.pares).includes(i.uid)); };
  /* ¿El efecto continuo h de la carta o (del jugador k) alcanza a la criatura i (del jugador j)? */
  function alcanza(P, k, o, h, j, i) {
    const b = h.objetivo; if (b === "si_misma" ? o !== i : b === "todas_rivales" ? k === j : b === "todas" ? false : k !== j || o === i) return false;
    if (h.faccion && h.efecto !== "evadir" && h.faccion !== carta(P, i).faccion || h.armada && !i.armas || h.elegida && o.elegida !== carta(P, i).nombre || h.mismoNombre && carta(P, o).nombre !== carta(P, i).nombre || h.aquien && carta(P, i).nombre !== h.aquien) return false;
    if (h.en && !enLucha(P, h.en, i) || (h.con || h.sub || h.desarmada) && !L.filtra(P, h, i)) return false;
    return cumple(P, k, h, o);
  }
  function continuas(P, j, i, efecto, f) { for (const k of [0, 1]) for (const o of permanentes(jug(P, k))) for (const h of habs(P, o)) if (h.cuando === "continua" && h.efecto === efecto && alcanza(P, k, o, h, j, i)) f(h, k, o); }
  const ladoDe = (P, i) => P.E.js[0].mesa.includes(i) ? 0 : P.E.js[1].mesa.includes(i) ? 1 : -1;
  function contar(P, i, r) {
    if (i.efs && i.efs.some(e => e.sin === r)) return 0;
    let n = reglasDe(P, i).filter(p => p.regla === r).length + (i.efs || []).filter(e => e.r === r).length + (i.armas || []).reduce((a, x) => a + reglasDe(P, x).filter(p => p.regla === r).length, 0);
    if (P.otorga && P.E.js) { const j = ladoDe(P, i); if (j >= 0) continuas(P, j, i, "otorgar", h => { if (h.regla === r) n++; }); }
    return n;
  }
  const tiene = (P, i, r) => contar(P, i, r) > 0;

  function fuerza(P, j, i) {
    let f = carta(P, i).fuerza; if (P.efectos.has("igualar")) continuas(P, j, i, "igualar", () => f = carta(P, i).coste);
    /* Ragnarok: los bonos pueden quedar anulados o restar. */
    const mas = v => { if (v <= 0 || !P.E.invertido && P.E.sinBonos !== P.E.turno) f += v; else if (P.E.sinBonos !== P.E.turno) f -= v; };
    mas(i.modF); mas(i.temF); for (const e of i.efs || []) mas(e.f || 0);
    if (P.continua) { continuas(P, j, i, "potenciar", (h, k, o) => mas(h.n * veces(P, k, h, o))); continuas(P, j, i, "debilitar", (h, k, o) => f -= h.n * veces(P, k, h, o)); }
    return Math.max(0, f);
  }
  const compara = P => P.juego.reglas.choque === "comparacion";
  const vidaMax = (P, j, i) => compara(P) ? fuerza(P, j, i) : carta(P, i).vida + (P.guiones ? G.vidaExtra(P, i) : 0);
  const vidaDe = (P, j, i) => vidaMax(P, j, i) - i.dano;
  /* Con premios, lo que "queda" a un jugador son los premios que le faltan al rival. */
  const vidaJug = (P, j) => ({ mazo: () => jug(P, j).mazo.length, premios: () => jug(P, 1 - j).premios.length, puntos: () => jug(P, j).vida })[P.juego.reglas.vida]();
  const activa = P => P.juego.reglas.combate === "activa", laActiva = (P, j) => jug(P, j).mesa.find(i => i.activa);
  function cumple(P, j, h, i) {
    if (!h.si) return true; if (h.siNo) return !cumple(P, j, { ...h, siNo: false }, i); const J = jug(P, j), R = jug(P, 1 - j);
    if (h.si === "primera") return (J.jugadas || 0) <= 1;
    if (h.si === "menos_criaturas") return J.mesa.length < R.mesa.length;
    if (h.si === "mas_recursos") return J.recursoMax > R.recursoMax;
    if (h.si === "menos_mano") return R.mano.length < J.mano.length;
    if (h.si === "mazo_bajo") return J.mazo.length < h.siN;
    if (h.si === "armada") return !!(i && i.armas);
    if (h.si === "faccion") return J.mesa.filter(i => carta(P, i).faccion === h.siFaccion).length >= h.siN;
    if (h.si === "mesa") return J.mesa.length >= h.siN;
    if (h.si === "vida_baja") return vidaJug(P, j) <= h.siN;
    if (h.si === "mano_vacia") return !J.mano.length;
    return L.si(P, j, h, i);
  }
  const buscar = (P, uid) => { for (const j of [0, 1]) for (const z of ["mesa", "reliquias", "mano", "trampas", "recursos"]) { const i = P.E.js[j][z].find(x => x.uid === uid); if (i) return { j, z, i }; } for (const j of [0, 1]) for (const en of P.E.js[j].mesa) { const i = (en.armas || []).find(x => x.uid === uid); if (i) return { j, z: "armas", i, en }; } return null; };

  function crear(juego, mazoA, mazoB, op = {}) {
    const r = juego.reglas;
    const P = preparar(juego, { rng: (op.semilla ?? Math.floor(Math.random() * 2 ** 31)) | 0, uid: 0, turno: 0, activo: 0, fase: -1, pendiente: null, espera: [], ganador: null, log: [], ev: [], js: [] });
    const E = P.E;
    for (const [k, m] of [mazoA, mazoB].entries()) {
      const mazo = [];
      for (const [c, n] of Object.entries(m.cartas)) if (P.idx[c]) for (let i = 0; i < n; i++) mazo.push(c);
      /* Se numeran ya barajadas: el número no delata qué carta es. */
      barajar(E, mazo); mazo.forEach((c, i) => mazo[i] = nueva(P, c));
      E.js.push({ nombre: (op.nombres || ["Tú", "La IA"])[k], vida: r.puntosVida, mazo, mano: [], mesa: [], reliquias: [], trampas: [], premios: [], cementerio: [], recurso: r.recursoInicial, recursoMax: r.recursoInicial, bajo: false, invocadas: 0, retiro: false, perdio: false, fatiga: 0, recursos: [], vales: [], jugadas: 0, turno: 0 });
      if (r.recursoDelMazo && !conPreparativos(r, op)) { const J = E.js[k], liso = J.mazo.findIndex(i => oroDeInicio(P.idx[i.c])), x = liso >= 0 ? liso : J.mazo.findIndex(i => P.idx[i.c].tipo === "recurso"); if (x >= 0) J.recursos.push(L.oro(P, J.mazo.splice(x, 1)[0])); }
    }
    E.primero = E.activo = op.empieza ?? (azar(E) < .5 ? 0 : 1);
    if (conPreparativos(r, op)) { E.preparativos = true; for (const J of E.js) J.recurso = J.recursoMax = 0; if (op.empieza === undefined) E.pendiente = { t: "sorteo", j: 0 }; else oroInicial(P, E.primero); return P; }
    E.sorteo = op.empieza === undefined; if (alInicio(r) && E.sorteo) sortear(P, r.premios); else repartir(P, r.premios); return P;
  }
  /* Preparativos de Mitos y Leyendas, paso a paso: sorteo, Oro inicial, barajar y cortar, y robar la mano. */
  const conPreparativos = (r, op) => !!(op.preparativos && r.mulligan && r.recursoDelMazo);
  const MANOS = ["piedra", "papel", "tijeras"], SORTEOS = ["dado", "moneda", ...MANOS];
  const oroDeInicio = c => c.tipo === "recurso" && (!c.habilidades.length || c.palabras.includes("oro_inicial"));
  function ganaSorteo(P, j, como) {
    const E = P.E; E.primero = E.activo = j; delete E.manoSorteo; ev(P, "preparativo", { txt: `${como} Empieza ${E.js[j].nombre}.` }); log(P, `${como} Empieza ${E.js[j].nombre}.`); oroInicial(P, j);
  }
  function sortearPrimero(P, j, con) {
    const E = P.E;
    if (con === "dado") { let a, b; do { a = 1 + Math.floor(azar(E) * 6); b = 1 + Math.floor(azar(E) * 6); } while (a === b); return ganaSorteo(P, a > b ? 0 : 1, `Dados: ${E.js[0].nombre} saca ${a} y ${E.js[1].nombre} saca ${b}.`); }
    if (con === "moneda") { const x = azar(E) < .5 ? 0 : 1; return ganaSorteo(P, x, `La moneda sale ${x ? "cruz" : "cara"}.`); }
    if (j === 0) { E.manoSorteo = con; E.pendiente = { t: "sorteo", j: 1, mano: true }; return; }
    const a = E.manoSorteo, d = (MANOS.indexOf(a) - MANOS.indexOf(con) + 3) % 3, como = `${E.js[0].nombre} saca ${a} y ${E.js[1].nombre} saca ${con}.`;
    if (!d) { delete E.manoSorteo; ev(P, "preparativo", { txt: `${como} Empate: otra vez.` }); log(P, `${como} Empate.`); E.pendiente = { t: "sorteo", j: 0 }; return; }
    ganaSorteo(P, d === 1 ? 0 : 1, como);
  }
  /* Cada uno busca en su mazo un Oro Inicial o sin habilidad. Solo se pregunta si hay dos o más distintos. */
  function oroInicial(P, j) {
    const E = P.E, J = E.js[j], vistos = new Set();
    let ops = J.mazo.filter(i => oroDeInicio(carta(P, i)) && !vistos.has(i.c) && vistos.add(i.c)).map(i => ({ uid: i.uid, c: i.c }));
    if (!ops.length) ops = J.mazo.filter(i => carta(P, i).tipo === "recurso").slice(0, 1);
    if (ops.length > 1) E.pendiente = { t: "oroInicial", j, ops }; else ponerOroInicial(P, j, ops.length ? ops[0].uid : 0);
  }
  function ponerOroInicial(P, j, uid) {
    const E = P.E, J = E.js[j], x = J.mazo.findIndex(i => i.uid === uid);
    if (x >= 0) { const i = J.mazo.splice(x, 1)[0]; J.recursos.push(L.oro(P, i)); log(P, `${J.nombre} empieza con ${carta(P, i).nombre} en su reserva.`); }
    J.recurso = J.recursoMax = P.juego.reglas.recursoInicial;
    if (j === E.primero) return oroInicial(P, 1 - j);
    for (const K of E.js) barajar(E, K.mazo);
    E.pendiente = { t: "cortar", j: E.primero };
  }
  /* Cada jugador corta el mazo del otro. */
  function cortar(P, j, donde) {
    const E = P.E, R = E.js[1 - j], k = Math.round(R.mazo.length * ({ arriba: .25, medio: .5, abajo: .75 })[donde]);
    R.mazo.unshift(...R.mazo.splice(R.mazo.length - k)); log(P, `${E.js[j].nombre} corta el mazo de ${R.nombre}.`);
    if (j === E.primero) { E.pendiente = { t: "cortar", j: 1 - j }; return; }
    E.pendiente = null; repartir(P, 0);
  }
  /* Moneda antes de repartir; si no, se lanza con todo ya boca abajo. En ambos casos quien la gana elige si va primero o segundo. */
  const alInicio = r => r.combate === "activa" && r.bancaInicial && r.monedaInicio;
  const sortear = (P, premios) => { Object.assign(P.E, { primero: 0, activo: 0, reparto: premios, pendiente: { t: "moneda", j: 0 } }); };
  function repartir(P, premios) {
    const E = P.E, juego = P.juego, r = juego.reglas;
    E.js.forEach((J, j) => J.mano.push(...J.mazo.splice(-(r.manoInicial + (j === E.primero ? 0 : r.extraSegundo)))));
    if (r.combate === "activa") {
      const manos = E.js.map(J => J.mano.length), repite = [[], []];
      for (const [j, J] of E.js.entries()) {
        const total = J.mano.length; J.cambios = 0; if (![...J.mano, ...J.mazo].some(i => basica(P, i))) throw new Error("Un mazo no lleva criaturas básicas.");
        while (!J.mano.some(i => basica(P, i))) { J.cambios++; repite[j].push(J.mano.map(i => i.c)); J.mazo.push(...J.mano.splice(0)); barajar(E, J.mazo); J.mano.push(...J.mazo.splice(-total)); }
      }
      /* Para mostrar el reparto. Las manos sin básicos se enseñan, como en la mesa. */
      ev(P, "reparte", { manos, repite });
      /* Si los dos repiten a la vez no hay compensación: solo cuentan las veces de más. */
      if (r.extraMulligan) for (const [j, J] of E.js.entries()) { const n = J.cambios - E.js[1 - j].cambios; if (J.cambios) log(P, `${J.nombre} no tenía ${C.nombreTipo(juego, "criatura")} básico y repitió la mano ${J.cambios === 1 ? "una vez" : J.cambios + " veces"}.`); if (n > 0) E.js[1 - j].extras = Math.min(n * r.extraMulligan, 20); }
    }
    ponerPremios(P, premios);
    if (r.combate === "activa") prepararMesa(P, r.bancaInicial ? 0 : E.primero); else if (r.mulligan) E.pendiente = { t: "mulligan", j: E.primero }; else empezarTurno(P);
  }
  const ponerPremios = (P, n) => { if (P.juego.reglas.vida === "premios") for (const J of P.E.js) J.premios.push(...J.mazo.splice(-Math.min(n, Math.max(1, J.mazo.length - 1)))); };
  /* Preparación de cada jugador: cartas por repeticiones ajenas, activa y, si la regla lo pide, banca boca abajo. */
  const prepararMesa = (P, j) => { P.E.pendiente = { t: jug(P, j).extras ? "extras" : "inicial", j }; };
  function preparada(P, j) {
    const E = P.E, r = P.juego.reglas, uno = r.bancaInicial ? 0 : E.primero; if (j === uno) return prepararMesa(P, 1 - j); E.pendiente = null; if (P.supuesta) return;
    if (r.bancaInicial) E.pendiente = { t: alInicio(r) ? "voltear" : "moneda", j: 0 }; else empezarTurno(P);
  }
  /* Arranque paso a paso: moneda (antes de repartir o con todo ya boca abajo, según la regla), volteo y, recién entonces, primer turno con su robo. */
  const ARRANQUE = {
    lanzar(P) {
      const E = P.E; if (E.sorteo) { const j = azar(E) < .5 ? 0 : 1; ev(P, "sorteo", { j, elige: true }); log(P, `La moneda sale ${j ? "cruz" : "cara"}: elige ${E.js[j].nombre}.`); E.pendiente = { t: "orden", j }; return; }
      ev(P, "sorteo", { j: E.primero }); log(P, `La moneda sale ${E.primero ? "cruz" : "cara"}: empieza ${E.js[E.primero].nombre}.`); E.pendiente = { t: "voltear", j: 0 };
    },
    voltear(P) { const E = P.E; E.volteadas = true; ev(P, "voltea", {}); E.js.forEach((J, k) => log(P, `${J.nombre} empieza con ${carta(P, laActiva(P, k)).nombre}${J.mesa.length > 1 ? " y en la banca " + J.mesa.filter(i => !i.activa).map(i => carta(P, i).nombre).join(", ") : ""}.`)); E.pendiente = { t: "empezar", j: 0 }; },
    empezar(P) { P.E.pendiente = null; empezarTurno(P); },
  }, PASO = { moneda: "lanzar", voltear: "voltear", empezar: "empezar" };
  /* Los dos ganan a la vez: se baraja todo y se juega de nuevo a un solo premio. */
  function muerteSubita(P) {
    const E = P.E, r = P.juego.reglas, l = [[], []]; E.subitas = (E.subitas || 0) + 1; ev(P, "subita", {}); log(P, "Los dos ganan a la vez: muerte súbita, a un solo premio.");
    E.js.forEach((J, j) => { const ve = i => { l[dueno(i, j)].push(i.c); for (const z of ["energias", "debajo", "armas"]) (i[z] || []).forEach(ve); }; for (const z of ["mazo", "mano", "mesa", "reliquias", "trampas", "premios", "cementerio", "apartada"]) (J[z] || []).forEach(ve); });
    Object.assign(E, { ganador: null, empate: false, turno: 0, volteadas: false, fase: -1, pendiente: null, espera: [], guion: null, extra: false, sigue: false, pila: null, premiosVista: false });
    E.js = E.js.map((J, j) => { barajar(E, l[j]); return { nombre: J.nombre, vida: r.puntosVida, mazo: l[j].map(c => nueva(P, c)), mano: [], mesa: [], reliquias: [], trampas: [], premios: [], cementerio: [], recurso: r.recursoInicial, recursoMax: r.recursoInicial, bajo: false, invocadas: 0, retiro: false, perdio: false, fatiga: 0, recursos: [], vales: [], jugadas: 0, turno: 0 }; });
    E.sorteo = true; if (alInicio(r)) return sortear(P, 1); E.primero = E.activo = azar(E) < .5 ? 0 : 1; repartir(P, 1);
  }
  const basica = (P, i) => carta(P, i).tipo === "criatura" && !carta(P, i).evolucionaDe && !carta(P, i).fosil;
  function preparar(juego, E) {
    const hondas = l => l.flatMap(h => [h, ...hondas(h.ops || []), ...hondas(h.luego || [])]), todas = hondas([...juego.cartas, ...juego.palabras].flatMap(c => c.habilidades)), hs = todas.filter(h => h.cuando === "continua");
    return { juego, E, efectos: new Set(todas.map(h => h.efecto)), disparos: new Set(todas.map(h => h.cuando)), callan: new Set(juego.cartas.filter(c => c.habilidades.some(h => h.efecto === "acalla")).map(c => c.id)), guiones: juego.cartas.some(c => c.pasos.length || c.poderes.length || c.ataques.some(a => a.pide)), poderes: juego.cartas.some(c => c.poderes.length), transforma: juego.cartas.some(c => c.poderes.some(p => p.k === "transform")), continua: hs.length > 0, otorga: hs.some(h => h.efecto === "otorgar"), encarece: hs.some(h => h.efecto === "coste"), idx: { "?": OCULTA, "?t": TAPADA, ...Object.fromEntries(juego.cartas.map(c => [c.id, c])) }, pal: Object.fromEntries(juego.palabras.map(p => [p.id, p])) };
  }
  function clonar(P) {
    const E = P.E, z = a => a.map(i => ({ ...i }));
    return { ...P, E: { ...E, log: [], ev: [], pendiente: E.pendiente && { ...E.pendiente }, guion: E.guion && { ...E.guion, pila: E.guion.pila.slice(), luego: E.guion.luego.slice(), sels: E.guion.sels.slice() }, espera: E.espera.slice(), pila: E.pila && { ...E.pila, i: { ...E.pila.i }, ...(E.pila.resp ? { resp: E.pila.resp.map(x => ({ ...x })) } : {}) }, js: E.js.map(J => ({ ...J, recursos: J.recursos.map(i => i.vivo ? { ...i } : i), vales: J.vales.map(v => ({ ...v })), mazo: J.mazo.slice(), cementerio: J.cementerio.slice(), mano: z(J.mano), mesa: z(J.mesa), reliquias: z(J.reliquias), trampas: z(J.trampas), premios: J.premios.slice() })) } };
  }

  /* --- Operaciones --- */
  function perder(P, js) { if (P.E.ganador === null) { P.E.ganador = js.length > 1 ? -1 : 1 - js[0]; if (js.length > 1 && P.juego.reglas.muerteSubita && !P.supuesta && (P.E.subitas || 0) < 5) { P.E.empate = true; return; } ev(P, "fin", {}); log(P, P.E.ganador < 0 ? "Empate." : `${nombreJ(P, P.E.ganador)} gana la partida.`); } }
  function moler(P, j, n) { const J = jug(P, j), k = Math.min(n, J.mazo.length); for (let i = 0; i < k; i++) J.cementerio.push(J.mazo.pop()); return k; }
  function danarJugador(P, j, n) {
    if (n <= 0) return 0;
    if (P.juego.reglas.vida === "premios" || jug(P, j).escudo || L.escudero(P, j, n)) return 0;
    if (P.juego.reglas.vida === "mazo") { jug(P, j).ultimo = moler(P, j, n); jug(P, j).golpes = (jug(P, j).golpes || 0) + n; } else jug(P, j).vida -= n;
    ev(P, "dano", { j, n }); log(P, `${nombreJ(P, j)} recibe ${n} de daño.`);
    return n;
  }
  function curarJugador(P, j, n) {
    const J = jug(P, j); let k = 0; if (L.vetado(P, j, "cementerio")) return;
    if (P.juego.reglas.vida === "mazo") for (; k < n && J.cementerio.length; k++) J.mazo.unshift(limpia(J.cementerio.pop()));
    else if (P.juego.reglas.vida === "puntos") { k = Math.max(0, Math.min(n, P.juego.reglas.puntosVida - J.vida)); J.vida += k; }
    if (k) ev(P, "cura", { j, n: k });
  }
  const limpia = i => base(i.uid, i.c);
  const restos = i => [limpia(i), ...(i.energias || []).map(e => base(e.uid, e.c)), ...(i.debajo || [])];
  /* Cada carta vuelve a su dueño, aunque la controle o la lleve el rival. */
  const dueno = (i, j) => i.de ?? j;
  const soltar = (P, j, i) => { for (const a of i.armas || []) jug(P, dueno(a, j)).cementerio.push(limpia(a)); };
  function sacar(P, j, i) { const hs = P.disparos.has("al_salir") ? habs(P, i).filter(h => h.cuando === "al_salir") : [], m = jug(P, j).mesa; m.splice(m.indexOf(i), 1); soltar(P, j, i); hs.forEach(h => resolver(P, j, i, h)); const [yo, ...otras] = restos(i); jug(P, dueno(i, j)).cementerio.push(...otras); return yo; }
  const premioVisto = (P, p) => !!P.E.premiosVista || !!p.visto;
  function ponerEstadio(P, j, i) { for (const K of P.E.js) for (const o of K.reliquias.filter(o => carta(P, o).estadio)) quitar(P, o.uid); i.mareo = false; jug(P, j).reliquias.push(i); ev(P, "entra", { uid: i.uid, j }); }
  /* Quita de la mesa un arma o un permanente. */
  function quitar(P, uid) {
    const b = buscar(P, uid); if (!b) return; if (b.z === "recursos") return L.quitarOro(P, b.j, uid); ev(P, "muere", { uid, j: b.j }); log(P, `${carta(P, b.i).nombre} sale del juego.`);
    if (b.z === "armas") { b.en.armas = b.en.armas.filter(a => a.uid !== uid); if (!b.en.armas.length) delete b.en.armas; } else { const l = jug(P, b.j)[b.z]; l.splice(l.indexOf(b.i), 1); }
    jug(P, dueno(b.i, b.j)).cementerio.push(limpia(b.i));
  }
  function quitarRecurso(P, j, n, deCriatura) { if (L.orosASalvo(P, j)) return; const J = jug(P, j), idos = []; let k = Math.min(n, J.recursoMax); for (let x = 0; x < k; x++) { let q = J.recursos.length - 1; if (deCriatura) while (q >= 0 && L.intocable(P, J.recursos[q])) q--; if (q < 0 && J.recursos.length) { k = x; break; } if (q < 0) { J.recursoMax = Math.max(0, J.recursoMax - 1); continue; } orosDe(P, j); const c = J.recursos.splice(q, 1)[0]; idos.push(c); J.cementerio.push(limpia(c)); descontar(J, c); } J.recurso = Math.max(0, Math.min(J.recurso, J.recursoMax)); if (k) log(P, `${J.nombre} pierde ${k} de ${P.juego.reglas.nombreRecurso}.`); for (const c of idos) disparar(P, j, c, "al_morir"); }
  /* Oros en reserva y pagados. Cada carta recuerda su estado: al gastar pasan los que llevan más tiempo en la
     reserva, y uno recién puesto entra siempre a la reserva. Vuelven cuando el total gastado baja. */
  function orosDe(P, j) {
    const J = jug(P, j), vale = i => 1 + (i.extra || 0), vuelve = i => +((P.idx[i.c] || {}).habilidades || []).some(h => h.efecto === "reagrupar"), gastado = Math.max(0, J.recursoMax - J.recurso);
    let n = J.recursos.reduce((a, i) => a + (i.pagado ? vale(i) : 0), 0);
    for (const i of J.recursos) if (i.pagado && n - vale(i) >= gastado) { delete i.pagado; n -= vale(i); }
    for (const i of J.recursos.filter(i => !i.pagado && vale(i) > 0).sort((a, b) => vuelve(b) - vuelve(a) || vale(a) - vale(b))) if (n < gastado) { i.pagado = true; n += vale(i); }
    return [J.recursos.filter(i => !i.pagado), J.recursos.filter(i => i.pagado)];
  }
  /* Un Oro que sale de la mesa: si estaba en la reserva se pierde su valor disponible; si estaba pagado, no. */
  function descontar(J, o) { const v = 1 + (o.extra || 0); if (!o.pagado) J.recurso -= v; J.recursoMax = Math.max(0, J.recursoMax - v); J.recurso = Math.max(0, Math.min(J.recurso, J.recursoMax)); }
  /* Lo que un recurso vale de más, hasta el máximo del juego. */
  function contarDoble(P, J, o) { if (!o.extra) return; if (o.extra > 0) o.extra = Math.max(0, Math.min(o.extra, P.juego.reglas.recursoMaximo - J.recursoMax)); else valeOro(P, J, o); J.recursoMax += o.extra; J.recurso = Math.max(0, J.recurso + o.extra); }
  /* El Oro restringido no suma al general: deja su parte apartada para lo que admite. */
  function valeOro(P, J, o) { for (const h of P.idx[o.c].habilidades) if (h.efecto === "oro_restringido") J.vales.push({ n: h.n, clase: h.clase }); }
  function ponerRecurso(P, j, i) { const J = jug(P, j); if (J.recursoMax < P.juego.reglas.recursoMaximo) J.recursoMax++; J.recurso++; const o = L.oro(P, i); contarDoble(P, J, o); J.recursos.push(o); ev(P, "recurso", { uid: i.uid, j }); }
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
  function destruir(P, i) { if ((P.origen === "hechizo" || P.origen === "reliquia" || P.origen === "arma") && tiene(P, i, "inmortal")) return; if (i.barrera) { i.barrera = false; ev(P, "barrera", { uid: i.uid }); } else i.muere = true; }
  const maxMesa = P => P.juego.reglas.maxMesa - (P.guiones && G.estadio(P) === "estrecho" ? 1 : 0);
  function entrar(P, j, i) {
    const J = jug(P, j); if (J.mesa.length >= maxMesa(P)) return false;
    J.mesa.push(i); J.aliados = (J.aliados || 0) + 1; if (J.aliados === 1) i.primero = true; i.barrera = tiene(P, i, "barrera"); i.mareo = !tiene(P, i, "prisa"); i.agotada = false; i.nueva = true; ev(P, "entra", { uid: i.uid, j }); L.avisa(P, j, i, "entra_otra"); return true;
  }
  /* Muertes en cadena y fin de partida. */
  function comprobar(P) {
    if (P.guiones) G.neo.sinHerramientas(P);
    if (P.guiones && P.poderes) for (const j of [0, 1]) for (const i of jug(P, j).mesa.slice()) if (vidaDe(P, j, i) === 10 && G.poder(P, i, "scram")) { log(P, `${carta(P, i).nombre} se escabulle.`); G.recoger(P, j, i, "mazo"); }
    for (let v = 0; v < 30; v++) {
      L.razas(P); if (P.efectos.has("salva") || P.efectos.has("aguanta") || P.efectos.has("valquiria")) for (const j of [0, 1]) for (const i of jug(P, j).mesa) if (i.muere) L.peligra(P, j, i);
      const m = [];
      for (const j of [0, 1]) for (const i of jug(P, j).mesa) if (i.muere || (P.juego.reglas.choque === "posicion" ? i.dano > 0 : !P.juego.reglas.fuerzaCero) && vidaDe(P, j, i) <= 0 && (i.muere || !P.guiones || !G.neo.aguarda(P, j, i))) m.push([j, i, habs(P, i)]);
      if (!m.length) break;
      const vengan = m.filter(([, i]) => i.por && tiene(P, i, "venganza")).map(([, i]) => i.por);
      if (P.efectos.has("revivir")) P.E.caidas = [...(P.E.caidas || []).filter(x => x.t === P.E.turno), ...m.map(([j, i]) => ({ uid: i.uid, j: dueno(i, j), t: P.E.turno }))];
      for (const [j, i] of m) { delete i.muere; const renace = P.guiones && P.poderes && G.poder(P, i, "rebirth"); jug(P, dueno(i, j))[renace ? "mano" : "cementerio"].push(sacar(P, j, i)); ev(P, "muere", { uid: i.uid, j });
        const K = jug(P, 1 - j); if (P.juego.reglas.vida === "premios" && K.premios.length && !carta(P, i).fosil) { const p = K.premios.pop(); K.mano.push(p); ev(P, "premio", { j: 1 - j, uid: p.uid }); } log(P, `${carta(P, i).nombre} muere${renace ? " y vuelve a la mano" : ""}.`); }
      for (const [j, i, hs] of m) for (const h of hs) if (h.cuando === "al_morir" && P.E.ganador === null) resolver(P, j, i, h);
      for (const [j, i] of m) L.avisa(P, j, i, "muere_otra");
      for (const [j, i] of m) if (i.porRival) L.perdio(P, j, "criatura");
      if (P.efectos.has("desterrar_muerto")) for (const [j, i] of m) L.alCaer(P, j, i);
      for (const u of vengan) { const b = buscar(P, u); if (b && b.z === "mesa") destruir(P, b.i); else if (b && (b.z === "reliquias" || b.z === "armas")) quitar(P, u); }
    }
    if (P.efectos.has("guardar_bajo")) L.guardadas(P);
    const ko = P.E.turno ? [0, 1].filter(j => vidaJug(P, j) <= 0 || jug(P, j).perdio || (activa(P) && !jug(P, j).mesa.length)) : [];
    if (ko.length) perder(P, ko);
  }
  const filtro = (P, h, fuente) => i => L.filtra(P, h, i, fuente) && (!h.faccion || carta(P, i).faccion === h.faccion) && (h.tope === undefined || fuerza(P, P.E.js[0].mesa.includes(i) ? 0 : 1, i) <= h.tope) && (h.piso === undefined || fuerza(P, P.E.js[0].mesa.includes(i) ? 0 : 1, i) >= h.piso) && (!h.armada || !!i.armas) && !i.muere
    && (!h.en || enLucha(P, h.en, i));
  function candidatos(P, j, h, fuente) {
    const f = filtro(P, h, fuente);
    const mias = jug(P, j).mesa.filter(i => i !== fuente && f(i)), suyas = jug(P, 1 - j).mesa.filter(i => f(i) && !tiene(P, i, "inmune"));
    const u = a => a.map(i => i.uid), ar = k => jug(P, k).mesa.flatMap(i => (i.armas || []).map(a => a.uid)), re = k => h.efecto === "destruir" && L.protegida(P, k) ? [] : u(jug(P, k).reliquias.filter(i => i !== fuente)), os = k => h.oros ? u(porCarta(jug(P, k).recursos.filter(i => i !== fuente && !(k !== j && fuente && (P.idx[fuente.c] || {}).tipo === "criatura" && L.intocable(P, i))))) : [], sin = l => h.distinta ? l.filter(u => !(P.E.elegidos || []).includes(u)) : l;
    if (C.APOYO.includes(h.objetivo)) return sin({ carta: () => [...u(suyas), ...re(1 - j), ...ar(1 - j), ...os(1 - j), ...u(mias), ...re(j), ...ar(j), ...os(j)], arma: () => [...ar(1 - j), ...ar(j)], arma_rival: () => ar(1 - j), reliquia: () => [...re(1 - j), ...re(j)], reliquia_rival: () => re(1 - j), apoyo: () => [...ar(1 - j), ...re(1 - j), ...ar(j), ...re(j)], carta_rival: () => [...u(suyas), ...re(1 - j), ...ar(1 - j), ...os(1 - j)] }[h.objetivo]());
    return { criatura_rival: u(suyas), criatura_propia: u(mias), criatura: u([...suyas, ...mias]), cualquiera: [...u(suyas), "rival"] }[h.objetivo] || [];
  }
  /* Cartas de una zona que cumplen lo que pide una búsqueda. */
  function hallar(P, j, h) {
    const k = h.objetivo === "rival" ? 1 - j : j, veda = L.vetado(P, k, "cementerio") && (k === j || L.vetado(P, j, "cementerio")), K = jug(P, k), l = (h.zona !== "cementerio" ? K.mazo : []).concat(h.zona !== "mazo" && !veda ? K.cementerio : []);
    return l.filter(i => { const c = carta(P, i); return C.deClase(h.clase, c.tipo) && (!h.carta || c.id === h.carta) && (!h.faccion || c.faccion === h.faccion) && (h.tope === undefined || c.tipo === "criatura" && c.fuerza <= h.tope) && (h.costeMax === undefined || c.coste <= h.costeMax) && (!h.gemelos || l.filter(x => x.c === i.c).length > 1); });
  }
  function llevar(P, j, h, uid) {
    const k = h.objetivo === "rival" ? 1 - j : j, zona = h.zona === "ambas" ? jug(P, k).mazo.some(i => i.uid === uid) ? "mazo" : "cementerio" : h.zona, l = jug(P, k)[zona], x = l.findIndex(i => i.uid === uid); if (x < 0) return;
    const i = limpia(l.splice(x, 1)[0]), c = carta(P, i), J = jug(P, j);
    if (h.destino === "mesa") {
      if (k !== j) i.de = k;
      if (c.tipo === "recurso") ponerRecurso(P, j, i); else if (c.tipo === "reliquia") { J.reliquias.push(i); ev(P, "entra", { uid, j }); }
      else if (c.tipo === "criatura" && entrar(P, j, i)) { if (h.condena) i.condena = true; disparar(P, j, i, "al_entrar"); } else jug(P, k).cementerio.push(limpia(i));
      log(P, `${J.nombre} pone en juego ${c.nombre}.`);
    } else if (h.destino === "mano") { J.mano.push(i); ev(P, "robo", { j, uid }); log(P, `${J.nombre} toma ${zona === "cementerio" ? c.nombre : "una carta"} y va a su mano.`); }
    else if (h.destino === "mazo") { jug(P, k).mazo.push(i); barajar(P.E, jug(P, k).mazo); log(P, `${c.nombre} se baraja en el mazo.`); }
    else if (h.destino === "destierro") L.desterrar(P, k, i);
    else { jug(P, k).cementerio.push(i); log(P, `${c.nombre} va al cementerio.`); }
  }
  /* Decisiones que quedan en cola hasta que termine lo que se está resolviendo. */
  const encolar = (P, j, modo, h, n, fuente, libre) => P.E.espera.push({ modo, j, h, n, fuente: fuente ? { uid: fuente.uid, c: fuente.c } : null, libre: !!libre });
  const porCarta = l => { const v = new Set(); return l.filter(i => !v.has(i.c) && v.add(i.c)); };
  /* La carta que causó la decisión, aunque ya no esté en juego. */
  const causa = (P, s) => s.fuente ? (buscar(P, s.fuente.uid) || {}).i || base(s.fuente.uid, s.fuente.c) : null;
  const opcionesDe = (P, s) => L.MODOS[s.modo] ? L.MODOS[s.modo].ops(P, s) : s.modo === "buscar" ? porCarta(hallar(P, s.j, s.h)).map(i => ({ uid: i.uid, c: i.c })) : s.modo === "descartar" ? jug(P, s.j).mano.filter(i => !i.bajo && C.deClase(s.h.clase, carta(P, i).tipo)).map(i => ({ uid: i.uid, c: i.c }))
    : candidatos(P, s.j, s.h, causa(P, s)).map(u => u === "rival" ? { uid: "rival" } : { uid: u, c: buscar(P, u).i.c });
  function presentar(P) {
    const E = P.E;
    while (E.ganador === null && E.espera.length && !(E.pendiente && E.pendiente.t === "elegir")) {
      const s = E.espera.shift(), ops = opcionesDe(P, s), M = L.MODOS[s.modo]; if (!ops.length) { if (M && M.pasa) { M.pasa(P, s); comprobar(P); } continue; }
      if (ops.length === 1 && !s.libre && s.n <= 1) { decidir(P, s, ops[0].uid); comprobar(P); continue; }
      E.pendiente = { t: "elegir", ...s, ops, antes: E.pendiente };
    }
  }
  function decidir(P, s, uid) {
    if (s.modo === "guiar") resolverBloqueo(P, { ...s.h.pares, [s.h.u]: uid }, true);
    else if (s.modo === "diezmo") { const J = jug(P, s.j), x = J.mesa.find(i => i.uid === uid); J.diezmos = (J.diezmoEn === P.E.turno ? J.diezmos : 0) + 1; J.diezmoEn = P.E.turno; if (x) destruir(P, x); }
    else if (L.MODOS[s.modo]) L.MODOS[s.modo].elige(P, s, uid);
    else if (s.modo === "buscar") { const K = jug(P, s.h.objetivo === "rival" ? 1 - s.j : s.j).mazo, x = s.h.gemelos && K.find(i => i.uid === uid), par = x && K.find(i => i.c === x.c && i.uid !== uid); const k = s.h.objetivo === "rival" ? 1 - s.j : s.j, c0 = s.h.todas && (K.find(i => i.uid === uid) || {}).c; llevar(P, s.j, s.h, uid); if (c0) for (const o of jug(P, k).mazo.filter(i => i.c === c0)) llevar(P, s.j, s.h, o.uid); if (par) llevar(P, s.j, s.h, par.uid); if (s.n > 1) P.E.espera.unshift({ ...s, n: s.n - 1 }); }
    else if (s.modo === "descartar") { const J = jug(P, s.j), k = J.mano.findIndex(i => i.uid === uid); if (k >= 0) tirar(P, s.j, J.mano[k]); if (s.n > 1) P.E.espera.unshift({ ...s, n: s.n - 1 }); }
    else resolver(P, s.j, causa(P, s), s.h, uid);
  }
  function tirar(P, j, i) { const J = jug(P, j); J.mano.splice(J.mano.indexOf(i), 1); J.cementerio.push(i); ev(P, "descarta", { uid: i.uid, j }); log(P, `${J.nombre} descarta ${carta(P, i).nombre}.`); }
  function descartarN(P, j, n, clase, elige, fuente) {
    const J = jug(P, j), l = J.mano.filter(i => !i.bajo && C.deClase(clase, carta(P, i).tipo));
    if (n >= l.length) l.forEach(i => tirar(P, j, i)); else if (elige) encolar(P, j, "descartar", { clase }, n, fuente); else for (let k = 0; k < n; k++) tirar(P, j, l.splice(Math.floor(azar(P.E) * l.length), 1)[0]);
  }
  const efimero = (P, i, h, e) => { i.efs = [...(i.efs || []), { ...e, hasta: h.dura ? P.E.turno + h.dura - 1 : 1e9 }]; };
  /* mismos: las cartas a las que afectó la habilidad de la que esta es continuación. */
  function callar(P, b, h) { const x = { ...b.i, mudo: true }; if (h.dura) x.mudoHasta = P.E.turno + h.dura - 1; else delete x.mudoHasta; if (b.z === "armas") b.en.armas = b.en.armas.map(a => a === b.i ? x : a); else { const l = jug(P, b.j)[b.z]; l[l.indexOf(b.i)] = x; } log(P, `${carta(P, b.i).nombre} pierde su habilidad.`); }
  function resolver(P, j, fuente, h, elegido, mismos) {
    const antes = P.origen; P.origen = fuente && (P.idx[fuente.c] || {}).tipo; try { resolverEfecto(P, j, fuente, h, elegido, mismos); } finally { P.origen = antes; }
  }
  function resolverEfecto(P, j, fuente, h, elegido, mismos) {
    if (h.deOtro) { j = 1 - j; h = { ...h, deOtro: false }; }
    if (!cumple(P, j, h, fuente)) return;
    const o = h.objetivo, J = jug(P, j), R = jug(P, 1 - j);
    const f = filtro(P, h, fuente), sigue = b => { for (const l of h.luego || []) if (P.E.ganador === null) resolver(P, j, fuente, l, undefined, b); };
    let blancos = [], aJug = null;
    if (o === "rival") aJug = 1 - j; else if (o === "propio") aJug = j; else if (o === "ambos") ; else if (o === "mismo") blancos = (mismos || []).filter(([k, i]) => jug(P, k).mesa.includes(i));
    else if (o === "todo") { for (const k of [0, 1]) { const K = jug(P, k); [...(L.protegida(P, k) ? [] : K.reliquias), ...K.mesa.flatMap(i => i.armas || [])].forEach(i => i !== fuente && quitar(P, i.uid)); K.mesa.forEach(i => f(i) && destruir(P, i)); quitarRecurso(P, k, 99); } return; }
    else if (o === "todas") blancos = [0, 1].flatMap(k => jug(P, k).mesa.filter(i => i !== fuente && f(i)).map(i => [k, i]));
    else if (o === "si_misma") blancos = J.mesa.includes(fuente) ? [[j, fuente]] : [];
    else if (o === "todas_rivales") blancos = R.mesa.filter(f).map(i => [1 - j, i]);
    else if (o === "todas_propias") blancos = J.mesa.filter(i => f(i) && !(h.otras && i === fuente)).map(i => [j, i]);
    else if (o === "azar_rival") { const a = R.mesa.filter(f); if (a.length) blancos = [[1 - j, a[Math.floor(azar(P.E) * a.length)]]]; }
    else if (o === "causante") { const b = buscar(P, elegido); if (!b || b.z !== "mesa" || !f(b.i) || tiene(P, b.i, "inmune")) return; blancos = [[b.j, b.i]]; }
    else if (o) {
      const c = candidatos(P, j, h, fuente); if (!c.length) return;
      if (!c.includes(elegido) && c.length > 1 && P.juego.reglas.guerra) return encolar(P, j, "objetivo", h, 1, fuente);
      const x = c.includes(elegido) ? elegido : c[Math.floor(azar(P.E) * c.length)]; P.E.elegidos = [...(P.E.elegidos || []), x];
      if (C.APOYO.includes(o)) { const b = buscar(P, x); if (b.z !== "mesa") { if (h.efecto === "devolver") { quitar(P, x); const K = jug(P, dueno(b.i, b.j)); K.mano.push(K.cementerio.pop()); } else if (h.efecto === "barajar") { quitar(P, x); const K = jug(P, dueno(b.i, b.j)); K.mazo.push(K.cementerio.pop()); barajar(P.E, K.mazo); } else if (h.efecto === "silenciar") callar(P, b, h); else { quitar(P, x); if (h.efecto === "destruir" && b.j !== j && b.z !== "recursos") L.perdio(P, b.j, b.z === "armas" ? "arma" : "reliquia"); } sigue([]); return; } blancos = [[b.j, b.i]]; }
      else if (x === "rival") aJug = 1 - j; else { const b = buscar(P, x); blancos = [[b.j, b.i]]; }
    }
    if (P.efectos.has("lazo") && h.efecto !== "lazo" && blancos.length) blancos = L.enlazar(P, blancos);
    if (fuente) ev(P, "habilidad", { uid: fuente.uid, a: blancos.map(b => b[1].uid), j: aJug });
    const n = h.n * veces(P, j, h, fuente || {}), js = o === "ambos" ? [j, 1 - j] : o === "propio" || !o && h.efecto === "robar" ? [j] : [1 - j]; if (!n && h.n) return;
    switch (h.efecto) {
      case "danar": if (aJug !== null) danarJugador(P, aJug, n); blancos.forEach(([k, i]) => danarCriatura(P, k, i, n)); break;
      case "curar": if (aJug !== null) curarJugador(P, aJug, n); blancos.forEach(([, i]) => { i.dano = Math.max(0, i.dano - n); ev(P, "cura", { uid: i.uid, n }); }); break;
      case "robar": js.forEach(k => robar(P, k, n)); break;
      case "descartar": js.forEach(k => descartarN(P, k, n + (h.cuando === "requisito" ? 0 : L.descarteExtra(P, k)), h.clase, h.elige || o && o !== "rival" && !h.azar, fuente)); break;
      case "moler": js.forEach(q => { const k = moler(P, q, n); if (k) { ev(P, "dano", { j: q, n: k }); log(P, `${nombreJ(P, q)} bota ${k} de su mazo.`); } }); break;
      case "potenciar": blancos.forEach(([, i]) => { if (h.dura) efimero(P, i, h, { f: n }); else i.modF += n; ev(P, "mejora", { uid: i.uid, n }); }); break;
      case "debilitar": blancos.forEach(([k, i]) => { const q = n >= 9999 ? fuerza(P, k, i) : n; if (h.dura) efimero(P, i, h, { f: -n }); else i.modF -= n; ev(P, "dano", { uid: i.uid, n: q }); }); break;
      case "destruir": blancos.forEach(([k, i]) => { destruir(P, i); if (fuente && i.muere && permanentes(jug(P, 1 - k)).some(x => x.uid === fuente.uid)) i.por = fuente.uid; if (i.muere && k !== j) i.porRival = true; }); break;
      case "devolver": blancos.forEach(([k, i]) => { jug(P, dueno(i, k)).mano.push(sacar(P, k, i)); ev(P, "vuelve", { uid: i.uid }); }); break;
      case "silenciar": blancos.forEach(([, i]) => { i.mudo = true; if (h.dura) i.mudoHasta = P.E.turno + h.dura - 1; else delete i.mudoHasta; i.barrera = false; ev(P, "barrera", { uid: i.uid }); }); break;
      case "recurso": if (L.vetado(P, j, "oros")) break; if (h.clase || h.faccion) J.vales.push({ n, clase: h.clase, faccion: h.faccion }); else J.recurso += n; break;
      case "otorgar": blancos.forEach(([, i]) => { efimero(P, i, h, { r: h.regla }); ev(P, "barrera", { uid: i.uid }); }); break;
      case "doblar": blancos.forEach(([k, i]) => { const q = fuerza(P, k, i); if (h.dura) efimero(P, i, h, { f: q }); else i.modF += q; ev(P, "mejora", { uid: i.uid, n: q }); }); break;
      case "condenar": blancos.forEach(([, i]) => i.condena = true); break;
      case "barajar": blancos.forEach(([k, i]) => { const K = jug(P, dueno(i, k)); K.mazo.push(sacar(P, k, i)); barajar(P.E, K.mazo); ev(P, "vuelve", { uid: i.uid }); }); break;
      case "buscar": { const l = hallar(P, j, h); if (!l.length) { log(P, `${J.nombre} no encuentra ninguna carta.`); break; } if (h.azar) { barajar(P.E, l); l.slice(0, n).forEach(i => llevar(P, j, h, i.uid)); } else if (h.carta) l.slice(0, n).forEach(i => llevar(P, j, h, i.uid)); else encolar(P, j, "buscar", h, n, fuente, true); break; }
      case "ver_mano": ev(P, "ver", { j, titulo: "Mano de " + R.nombre, cs: h.azar ? R.mano.length ? [R.mano[Math.floor(azar(P.E) * R.mano.length)].c] : [] : R.mano.map(i => i.c) }); log(P, `${J.nombre} mira ${h.azar ? "una carta de " : ""}la mano de ${R.nombre}.`); break;
      case "ver_mazo": { const K = o === "propio" ? J : R; ev(P, "ver", { j, titulo: "Próximas cartas de " + K.nombre, cs: K.mazo.slice(-n).reverse().map(i => i.c) }); log(P, `${J.nombre} mira el mazo de ${K.nombre}.`); break; }
      case "recurso_fijo": for (let k = 0; k < n; k++) { const x = J.mazo.findIndex(i => carta(P, i).tipo === "recurso"); if (x < 0) break; ponerRecurso(P, j, J.mazo.splice(x, 1)[0]); } barajar(P.E, J.mazo); break;
      case "quitar_recurso": js.forEach(k => { const deCriatura = k !== j && !!fuente && (P.idx[fuente.c] || {}).tipo === "criatura"; if (P.juego.reglas.recurso === "cartas" && jug(P, k).recursos.length > n && !L.orosASalvo(P, k)) L.pideOro(P, j, { de: k, deCriatura }, n, fuente); else quitarRecurso(P, k, n, deCriatura); }); break; // si hay de sobra, quien usa la habilidad elige cuáles
      case "helar": R.helado = true; break;
      case "sin_robo": R.sinRobo = true; break;
      case "escudo": J.escudo = true; break;
      case "turno_extra": P.E.extra = true; break;
      case "renovar": js.forEach(k => { const K = jug(P, k), q = K.mano.length; K.mazo.push(...K.mano.splice(0).map(limpia)); barajar(P.E, K.mazo); robar(P, k, q); }); break;
      case "llenar": js.forEach(k => robar(P, k, Math.max(0, n - jug(P, k).mano.length))); break;
      case "controlar": blancos.forEach(([k, i]) => { if (k === j || J.mesa.length >= P.juego.reglas.maxMesa || tiene(P, i, "fiel")) return; const K = jug(P, k); K.mesa.splice(K.mesa.indexOf(i), 1); i.de = dueno(i, k); i.mareo = true; J.mesa.push(i); ev(P, "entra", { uid: i.uid, j }); }); break;
      case "detener": P.E.detenido = true; if (P.E.combate && P.E.pendiente && P.E.pendiente.t === "guerra") { P.E.combate = { at: [], pares: {} }; log(P, "Se cancela el ataque."); } break;
      case "devolver_dano": { const q = R.ultimo || 0; if (q) R.mazo.push(...R.cementerio.splice(-q).reverse()); R.ultimo = 0; break; }
      case "invocar": if (P.idx[h.carta] && P.idx[h.carta].tipo === "criatura") for (let k = 0; k < n; k++) entrar(P, j, nueva(P, h.carta)); break;
      default: L.aplica(P, j, fuente, h, blancos, n);
    }
    if (h.luego) sigue(blancos);
  }
  function disparar(P, j, i, cuando, elegido) {
    for (const h of habs(P, i)) { if (P.E.ganador !== null) return; if (h.cuando === cuando) resolver(P, j, i, h, elegido); }
  }
  function dispararMesa(P, j, cuando) { const J = jug(P, j); for (const i of [...J.reliquias, ...J.mesa, ...vivos(J)]) if (J.mesa.includes(i) || J.reliquias.includes(i) || J.recursos.includes(i)) disparar(P, j, i, cuando); comprobar(P); }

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
      /* Si faltan los dos, repone primero quien jugará el próximo turno. */
      const uno = P.guiones && P.E.fase >= 0 ? 1 - P.E.activo : P.E.activo, j = [uno, 1 - uno].find(j => jug(P, j).mesa.length && !laActiva(P, j)); if (j === undefined) return false;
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
    const J = jug(P, E.activo); J.bajo = J.retiro = false; J.invocadas = 0; permanentes(J).forEach(i => i.mareo = i.nueva = i.usada = i.movida = false); permanentes(jug(P, 1 - E.activo)).forEach(i => i.usada = false); if (P.disparos.has("activada")) E.js.forEach(K => permanentes(K).forEach(i => { delete i.veces; delete i.copiado; })); E.js.forEach(K => K.turno = 0);
    log(P, `Turno ${E.turno}: ${J.nombre}.`); ev(P, "turno", { j: E.activo });
    dispararMesa(P, E.activo, "inicio_turno"); if (P.disparos.has("inicio_rival")) dispararMesa(P, 1 - E.activo, "inicio_rival");
    avanzar(P);
  }
  const limiteDe = (P, j) => P.juego.reglas.limiteMano + (P.efectos.has("mano_extra") ? permanentes(jug(P, j)).reduce((a, o) => a + habs(P, o).reduce((b, h) => b + (h.efecto === "mano_extra" ? h.n : 0), 0), 0) : 0) + (P.efectos.has("guardar_bajo") ? jug(P, j).mano.filter(i => i.bajo).length : 0);
  function avanzar(P) {
    const E = P.E, r = P.juego.reglas, fs = P.juego.fases;
    /* El límite de mano se revisa en la última fase que lo hace: la final o un robo posterior. */
    const cierra = t => { const u = fs.map(f => f.tipo).lastIndexOf(t); return u > fs.map(f => f.tipo).lastIndexOf("final") && u >= E.fase; };
    const excede = J => E.ganador === null && J.mano.length > limiteDe(P, E.activo) && !!(E.pendiente = { t: "descartar", j: E.activo });
    while (E.ganador === null) {
      if (E.espera.length) { E.sigue = true; return; }
      if (promocion(P, true)) return;
      E.fase++;
      if (E.fase >= P.juego.fases.length) { terminarTurno(P); return; }
      const t = fase(P).tipo, J = jug(P, E.activo);
      if (t === "enderezar") { J.mesa.forEach(i => { if (i.clavada) delete i.clavada; else i.agotada = false; }); if (r.recurso === "automatico") J.recursoMax = Math.min(r.recursoMaximo, J.recursoMax + 1); J.recurso = J.helado ? 0 : J.recursoMax; J.helado = false; if (P.efectos.has("oro_restringido")) J.recursos.forEach(o => valeOro(P, J, o)); if (P.disparos.has("tras_reagrupar")) dispararMesa(P, E.activo, "tras_reagrupar"); if (P.disparos.has("rival_reagrupa")) dispararMesa(P, 1 - E.activo, "rival_reagrupa"); }
      else if (t === "robar") { if (J.sinRobo) { J.sinRobo = false; log(P, `${J.nombre} no roba este turno.`); } else if (E.turno > 1 || r.primeroRoba) { robar(P, E.activo, L.robo(P, E.activo, r.robo)); comprobar(P); } if (cierra("robar") && excede(J)) return; }
      else if (t === "principal") { if (P.efectos.has("regreso")) L.regresos(P); return; }
      else if (t === "combate") { if ((E.turno > 1 || r.primeroAtaca) && atacantes(P).length) return; }
      else if (t === "final") { dispararMesa(P, E.activo, "fin_turno"); if (P.disparos.has("fin_cualquiera")) for (const k of [E.activo, 1 - E.activo]) dispararMesa(P, k, "fin_cualquiera"); if (!cierra("robar") && excede(J)) return; }
    }
  }
  function terminarTurno(P) {
    const E = P.E, r = P.juego.reglas; L.finales(P); if (E.ganador !== null) return;
    if (E.suicida && E.turno >= E.suicida.turno) { perder(P, [E.suicida.j]); return; }
    for (const J of E.js) for (const i of J.mesa) { i.temF = 0; if (i.condena) i.muere = true; if (i.duelo <= E.turno) { if (J === E.js[E.activo] && i.ataco !== E.turno) i.muere = true; if (J === E.js[E.activo]) delete i.duelo; } if (i.efs) { i.efs = i.efs.filter(e => e.hasta > E.turno); if (!i.efs.length) delete i.efs; } if (i.mudoHasta <= E.turno) { i.mudo = false; delete i.mudoHasta; } if (compara(P) || !r.danoPersiste) i.dano = 0; }
    if (P.efectos.has("silenciar") || P.efectos.has("callar_armas")) for (const J of E.js) { const habla = i => i.mudoHasta <= E.turno ? (({ mudoHasta, ...x }) => ({ ...x, mudo: false }))(i) : i; J.reliquias = J.reliquias.map(habla); J.recursos = J.recursos.map(habla); for (const i of J.mesa) if (i.armas) i.armas = i.armas.map(habla); }
    if (P.guiones) { G.entreTurnos(P); for (const J of E.js) for (const i of J.mesa) if (vidaDe(P, E.js.indexOf(J), i) <= 0) i.muere = true; }
    L.finTurno(P);
    for (const J of E.js) { J.escudo = false; J.vales = []; J.recurso = Math.min(J.recurso, J.recursoMax); }
    comprobar(P); if (E.ganador !== null) return;
    if (E.extra) E.extra = false; else E.activo = 1 - E.activo; empezarTurno(P);
  }

  /* --- Combate --- */
  const atacantes = P => activa(P) ? jug(P, P.E.activo).mesa.filter(i => i.activa && !i.agotada && ataquesDe(P, i).some(a => a.puede))
    : L.pueden(P, jug(P, P.E.activo).mesa.filter(i => (!i.mareo || tiene(P, i, "prisa")) && !i.agotada && !i.defensa && fuerza(P, P.E.activo, i) > 0 && !tiene(P, i, "solo_bloquea") && !tiene(P, i, "quieta")));
  const obligadas = P => P.juego.reglas.combate === "bloqueo" ? atacantes(P).filter(i => tiene(P, i, "debe_atacar") && !habs(P, i).some(h => h.efecto === "peaje" || h.efecto === "compania")) : [];
  function ataquesDe(P, i) {
    if (P.guiones) return G.gym.ataquesEn(P, i).map(({ a, k }) => { const no = G.traba(P, ladoDe(P, i), i, a, k); return { a, k, puede: !no, no }; });
    const c = carta(P, i), en = i.energias || [], pr = en.filter(e => P.idx[e.c].faccion === c.faccion).length, r = P.juego.reglas;
    return i.mudo ? [] : c.ataques.map((a, k) => ({ a, k, puede: r.recurso === "unidas" ? en.length >= a.coste && pr >= a.propias : r.recurso === "ninguno" || a.coste <= jug(P, P.E.activo).recurso }));
  }
  const G = G0.crear({ jug, carta, ev, log, azar, barajar, limpia, base, laActiva, vidaMax, vidaDe, robar, moler, entrar, clonar, maxMesa, portadores: (P, j, c) => portadores(P, j, c), restos, soltar, quitar, ponerEstadio: (P, j, i) => ponerEstadio(P, j, i), premioVisto, fase: P => fase(P),
    evolucionar: (P, j, i, c) => evolucionar(P, j, c, i),
    /* Al acabar un guion: un ataque cierra el turno; lo demás devuelve la palabra. */
    alTerminar(P, g) {
      const E = P.E; if (g.carta) { const i = g.carta; jug(P, g.dueno ?? g.j).cementerio.push(limpia(i)); } comprobar(P); if (E.ganador !== null) return;
      if (g.tipo === "ataque") avanzar(P); else if (g.finTurno && g.j === E.activo) { const u = P.juego.fases.map(f => f.tipo).lastIndexOf("final"); E.fase = u < 0 ? P.juego.fases.length - 1 : u - 1; avanzar(P); }
    } });
  const L = L0.crear({ jug, carta, habs, permanentes, tiene, contar, fuerza, cumple, log, ev, encolar, entrar, disparar, limpia, quitar, destruir, moler, robar, barajar, buscar, comprobar, resolver, tirar, veces, descartarN, efimero, puedeBloquear, orosDe, descontar });
  /* Pone la evolución c sobre b: hereda daño, energías y utensilios; los estados se van. */
  function evolucionar(P, j, i, b) {
    P.E.evo = P.E.turno; const J = jug(P, j); J.mesa[J.mesa.indexOf(b)] = Object.assign(i, { energias: b.energias, debajo: [...(b.debajo || []), limpia(b)], dano: b.dano, activa: b.activa, agotada: b.agotada, mareo: b.mareo, nueva: true, ...(b.armas ? { armas: b.armas } : {}), ...(b.char ? { char: true } : {}) }); i.barrera = tiene(P, i, "barrera"); ev(P, "evoluciona", { uid: i.uid, de: b.uid, j }); if (P.guiones) G.gym.alEvolucionar(P, b, i); return i;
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
  function golpeJugador(P, a, i, n) { if (tiene(P, i, "sin_dano")) return; const d = danarJugador(P, 1 - a, n); if (d && tiene(P, i, "drenar")) curarJugador(P, a, d); if (d) { P.E.golpe = d; disparar(P, a, i, "al_danar"); } }
  function choque(P, a, x, y) {
    const d = 1 - a, fx = tiene(P, x, "sin_dano") ? 0 : fuerza(P, a, x), fy = tiene(P, y, "sin_dano") ? 0 : fuerza(P, d, y), r = P.juego.reglas;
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
      const cae = (f, i, g) => f && f >= g * (tiene(P, i, "duro") ? 2 : 1) && !tiene(P, i, "ilesa");
      if (cae(fx, y, fy) || tiene(P, x, "letal")) { destruir(P, y); if (y.muere) { y.por = x.uid; y.porRival = true; } }
      if (cae(fy, x, fx) || tiene(P, y, "letal")) { destruir(P, x); if (x.muere) { x.por = y.uid; x.porRival = true; } }
    } else {
      sobra = fx - vidaDe(P, d, y);
      const dy = danarCriatura(P, d, y, fx), dx = danarCriatura(P, a, x, fy);
      if (dy && tiene(P, x, "letal")) y.muere = true; if (dx && tiene(P, y, "letal")) x.muere = true;
      if (dy && tiene(P, x, "drenar")) curarJugador(P, a, dy); if (dx && tiene(P, y, "drenar")) curarJugador(P, d, dx);
    }
    if (sobra > 0 && (r.excedente || tiene(P, x, "arrollar")) && !tiene(P, y, "absorbe")) golpeJugador(P, a, x, sobra);
  }
  /* Lo que le pasa al atacante que sobrevive. */
  function trasAtacar(P, j, i) {
    if (!jug(P, j).mesa.includes(i)) return;
    if (P.efectos.has("bono_tras_atacar")) for (const o of permanentes(jug(P, j))) for (const h of habs(P, o)) if (h.efecto === "bono_tras_atacar" && (!h.faccion || h.faccion === carta(P, i).faccion)) i.modF += h.n;
    if (tiene(P, i, "regresa")) { log(P, `${carta(P, i).nombre} vuelve a la mano.`); ev(P, "vuelve", { uid: i.uid }); jug(P, dueno(i, j)).mano.push(sacar(P, j, i)); } else if (tiene(P, i, "vuelve")) i.agotada = false;
  }
  /* Si el rival bloquea, el atacante escoge quién para a los que tienen esa regla. Deja la decisión pendiente. */
  function guiar(P, pares) {
    if (!Object.keys(pares).length) return false; const E = P.E, a = E.activo, usados = Object.values(pares);
    for (const u of E.pendiente.atacantes) {
      const x = jug(P, a).mesa.find(i => i.uid === u); if (!x || !tiene(P, x, "guia_bloqueo")) continue;
      const ops = jug(P, 1 - a).mesa.filter(b => (pares[u] === b.uid || !usados.includes(b.uid)) && puedeBloquear(P, u, b)).map(b => ({ uid: b.uid, c: b.c }));
      if (ops.length < 2) continue;
      E.pendiente = { t: "elegir", modo: "guiar", j: a, ops, h: { pares, u }, libre: false, titulo: `Elige quién bloquea a ${carta(P, x).nombre}`, antes: E.pendiente }; return true;
    }
    return false;
  }
  function resolverBloqueo(P, pares, guiado) {
    if (!guiado && guiar(P, pares)) return;
    const E = P.E, a = E.activo, d = 1 - a; E.combate = { at: E.pendiente.atacantes, pares }; E.pendiente = null; L.pagaBloqueos(P, d, pares);
    const en = (j, u, cuando, otro) => { const i = E.ganador === null && jug(P, j).mesa.find(x => x.uid === u); if (i) disparar(P, j, i, cuando, otro); };
    for (const u of E.combate.at) if (pares[u]) { en(d, pares[u], "al_bloquear", u); en(a, u, "al_ser_bloqueada", pares[u]); } else en(a, u, "sin_bloqueo");
    comprobar(P); if (E.ganador !== null) return;
    if (P.juego.reglas.guerra) turnoDeGuerra(P, E.combate.at.some(u => { const x = jug(P, a).mesa.find(i => i.uid === u); return x && tiene(P, x, "iniciativa"); }) ? a : d, 0); else asignar(P);
  }
  /* Guerra de hechizos: se alternan desde quien bloquea hasta que ambos pasan. Se salta a quien no puede jugar nada. */
  function turnoDeGuerra(P, j, pasos) {
    for (; pasos < 2; pasos++, j = 1 - j) { P.E.pendiente = { t: "guerra", j, pasos }; if (acciones(P).length > 1) return; }
    P.E.pendiente = null; asignar(P);
  }
  function asignar(P) {
    const E = P.E, a = E.activo, lista = E.combate.at, pares = E.combate.pares, hechos = new Set();
    for (const u of lista) {
      const x = jug(P, a).mesa.find(i => i.uid === u); if (!x || E.ganador !== null || hechos.has(u)) continue;
      const y = jug(P, 1 - a).mesa.find(i => i.uid === pares[u]);
      if (y && L.usos(pares, y.uid) > 1) {
        const xs = lista.filter(w => pares[w] === y.uid).map(w => jug(P, a).mesa.find(i => i.uid === w)).filter(Boolean); xs.forEach(i => hechos.add(i.uid));
        L.choqueMultiple(P, a, xs, y, (i, n) => { if (P.juego.reglas.excedente || tiene(P, i, "arrollar")) golpeJugador(P, a, i, n); }); comprobar(P); xs.forEach(i => trasAtacar(P, a, i)); continue;
      }
      ev(P, "ataque", { uid: u, a: y ? y.uid : "rival" });
      if (y) choque(P, a, x, y);
      else { let n = fuerza(P, a, x); if (E.limite && E.limite.turno === E.turno) { n = Math.min(n, E.limite.n); E.limite.n -= n; } golpeJugador(P, a, x, n); }
      comprobar(P); trasAtacar(P, a, x);
    }
    L.trasAtaque(P); comprobar(P); E.combate = null;
    if (E.ganador === null) avanzar(P);
  }

  /* --- Acciones --- */
  const basesDe = (P, j, c) => jug(P, j).mesa.filter(i => (i.c === c.evolucionaDe || carta(P, i).nombre === P.idx[c.evolucionaDe].nombre) && !i.tapada && !i.como && !(P.guiones && (G.neo.ditto(P, i) || (i.efs || []).some(e => e.r === "no_evoluciona"))) && (!i.nueva && P.E.turno > 2 || P.guiones && G.gym.libreDeEvolucionar(P, i)) && !(P.guiones && G.noEvoluciona(P)));
  const pagar = (P, c) => C.sinCoste(P.juego.reglas) ? 0 : c.coste;
  /* Coste real de jugar una carta: b es el portador si es un arma. */
  function costeDe(P, j, c, b) {
    let n = pagar(P, c); if (C.sinCoste(P.juego.reglas)) return n; if (c.tipo === "recurso") return P.encarece ? L.peajeOro(P, j) : n;
    if (P.efectos.has("gratis") && L.gratis(P, j, c)) return 0; if (P.efectos.has("abarata")) n = Math.max(0, n - L.abarata(P, j, c)); if (c.tipo === "criatura") n = Math.max(0, n - (jug(P, j).rebaja || 0)); if (!P.encarece) return n;
    for (const k of [0, 1]) for (const o of permanentes(jug(P, k))) for (const h of habs(P, o)) if (h.cuando === "continua" && h.efecto === "coste" && cumple(P, k, h, o)) {
      if (h.objetivo === "si_misma" ? c.tipo !== "arma" || o !== b : (h.objetivo === "propio" && k !== j || h.objetivo === "rival" && k === j || !C.deClase(h.clase, c.tipo) || h.faccion && h.faccion !== c.faccion || h.paraFaccion && (!b || carta(P, b).faccion !== h.paraFaccion))) continue;
      n += h.menos ? -h.n : h.n;
    }
    return Math.max(0, n);
  }
  const vale = (v, c) => v.clase !== "habilidad" && C.deClase(v.clase, c.tipo) && (!v.faccion || v.faccion === c.faccion);
  const disponible = (P, j, c) => jug(P, j).vales.reduce((a, v) => a + (vale(v, c) ? v.n : 0), jug(P, j).recurso);
  function gastar(P, j, c, n) { const J = jug(P, j); for (const v of J.vales) if (vale(v, c)) { const q = Math.min(v.n, n); v.n -= q; n -= q; } J.recurso -= n; }
  const portadores = (P, j, c) => [0, 1].flatMap(k => k !== j && !c.enRival ? [] : jug(P, k).mesa.filter(b => (!c.portador || carta(P, b).faccion === c.portador) && (k === j || !tiene(P, b, "inmune")) && (P.guiones ? G.porta(P, b, c) : (b.armas || []).length < 1 + contar(P, b, "porta2") || tiene(P, b, "porta_todas") || habs(P, b).some(h => h.efecto === "porta" && h.siCarta === c.id && b.armas.length < h.n && b.armas.every(a => a.c === c.id))) && costeDe(P, j, c, k === j ? b : null) <= disponible(P, j, c)).map(b => b.uid));
  /* Lo que hay que sacrificar para jugar la carta. */
  function requisito(P, j, i) {
    const J = jug(P, j); for (const h of habs(P, i)) if (h.cuando === "requisito") {
      if (!cumple(P, j, h, i)) return "No cumples la condición para jugarla";
      if (h.efecto === "descartar" && h.n < 20 && J.mano.length - 1 < h.n) return `Debes descartar ${h.n}`; if (h.efecto === "moler" && J.mazo.length <= h.n) return "No te quedan cartas que botar"; if (h.efecto === "quitar_recurso" && J.recursoMax < h.n) return `Debes destruir ${h.n} de ${P.juego.reglas.nombreRecurso}`;
    }
    return "";
  }
  const enDiezmo = (P, j) => P.efectos.has("diezmo") ? permanentes(jug(P, j)).filter(o => habs(P, o).some(h => h.efecto === "diezmo")).length : 0;
  const enMesa = (P, j, efecto) => P.efectos.has(efecto) ? permanentes(jug(P, j)).filter(o => !o.nueva && habs(P, o).some(h => h.efecto === efecto)).length : 0;
  const yaJugoHechizo = (P, j) => P.efectos.has("un_talisman") && jug(P, j).hechizoEn === P.E.turno && [0, 1].some(k => permanentes(jug(P, k)).some(o => habs(P, o).some(h => h.efecto === "un_talisman")));
  const oroExtra = (P, j) => jug(P, j).extraEn !== P.E.turno && enMesa(P, j, "oro_extra") > 0;
  /* Respuestas a lo que se acaba de jugar: cartas de la mano y habilidades de permanentes. */
  const respuesta = (P, i, tipo) => habs(P, i).find(h => L.responde(P, h, tipo));
  const anulan = (P, j, tipo) => [...(L.vetado(P, j, "hechizo") || yaJugoHechizo(P, j) ? [] : jug(P, j).mano.filter(i => respuesta(P, i, tipo) && respuesta(P, i, tipo).cuando === "responder" && i.veda !== P.E.turno && costeDe(P, j, carta(P, i)) <= disponible(P, j, carta(P, i)))),
    ...(!P.disparos.has("replica") || L.vetado(P, j, "habilidad") ? [] : permanentes(jug(P, j)).filter(i => { const h = respuesta(P, i, tipo); return h && h.cuando === "replica" && h.coste <= jug(P, j).recurso && (!h.pagaAliado || jug(P, j).mesa.length); }))];
  /* Quien ve anulada su carta puede salvarla si la anulación lo permite. */
  const rescate = (P, j) => { const l = P.E.pila && P.E.pila.resp || [], u = l[l.length - 1]; return u && u.j !== j && u.h.rescate && jug(P, j).mazo.length >= u.h.rescate ? u.h.rescate : 0; };
  const debiles = (P, j, n) => [...jug(P, j).mesa].sort((a, b) => fuerza(P, j, a) + vidaMax(P, j, a) - fuerza(P, j, b) - vidaMax(P, j, b)).slice(0, n).map(i => i.uid);
  const puedePosicion = (P, i) => P.juego.reglas.choque === "posicion" && !P.E.pendiente && P.E.ganador === null && fase(P).tipo === "principal" && jug(P, P.E.activo).mesa.includes(i) && !i.nueva && !i.movida && !i.agotada;
  const puedeRetirar = P => { if (!activa(P) || P.E.pendiente || P.E.ganador !== null || fase(P).tipo !== "principal") return false; const J = jug(P, P.E.activo), x = laActiva(P, P.E.activo); if (P.guiones) return !!x && J.mesa.length > 1 && !J.retiro && G.puedeRetirar(P, P.E.activo); return !!x && J.mesa.length > 1 && !J.retiro && (x.energias || []).length >= (P.juego.reglas.recurso === "unidas" ? carta(P, x).retirada : 0); };
  const eleccion = (P, j, i, cuando) => habs(P, i).find(h => h.cuando === cuando && C.ELEGIBLES.includes(h.objetivo) && cumple(P, j, h) && candidatos(P, j, h, i).length);
  function jugable(P, i) {
    const E = P.E, j = quien(P), J = jug(P, j), c = carta(P, i), r = P.juego.reglas, gu = E.pendiente && E.pendiente.t === "guerra";
    if (gu ? c.tipo !== "hechizo" : E.pendiente || E.ganador !== null || fase(P).tipo !== "principal") return gu ? "Ahora solo hechizos" : "Solo en la fase principal";
    if (c.tipo === "recurso" && (L.vetado(P, j, "recurso") || L.vetado(P, j, "oros"))) return `No puedes bajar ${r.nombreRecurso} ahora`;
    if (c.tipo === "recurso" && r.recurso === "cartas" && P.encarece && L.peajeOro(P, j) > J.recurso) return `Bajarlo cuesta ${L.peajeOro(P, j)} de ${r.nombreRecurso}`;
    if ((E.vetadas || []).some(v => v.j === j && v.n === c.nombre && (!v.mientras || E.js.some(K => K.mesa.some(x => x.uid === v.mientras))))) return "El rival te impide jugar más copias de esa carta";
    if (c.tipo === "hechizo" && L.vetado(P, j, "hechizo")) return "No puedes jugarla: algo en juego lo impide"; if (c.tipo === "hechizo" && yaJugoHechizo(P, j)) return "Solo un Talismán por turno"; if (i.veda === E.turno) return "No puede volver a jugarse este turno";
    if (c.tipo === "recurso" && requisito(P, j, i)) return requisito(P, j, i);
    if (c.tipo === "recurso") return r.recurso !== "cartas" && r.recurso !== "unidas" ? "Este juego no usa cartas de recurso" : J.bajo && !(P.guiones && G.gym.segunda(P, j, c)) && !oroExtra(P, j) ? "Ya bajaste un recurso este turno" : r.recursoPrimero && J.turno ? `${r.nombreRecurso}: solo antes de jugar otra carta` : r.recurso === "unidas" && !J.mesa.length ? "Necesitas una criatura a la que unirlo" : "";
    const rq = requisito(P, j, i); if (rq) return rq;
    /* Un Estadio no reemplaza a otro con su mismo nombre. */
    if (c.estadio && E.js.some(K => K.reliquias.some(o => carta(P, o).nombre === c.nombre))) return `Ya hay un ${c.nombre} en juego`;
    /* Gnomos Burlones: destruir un Aliado es la condición para que entre. */
    if (habs(P, i).some(h => h.exige) && !(objetivosJugar(P, i) || []).length) return "Necesitas un Aliado en juego que destruir";
    if (P.guiones && (c.tipo !== "criatura" || c.fosil)) { const no = G.jugableCarta(P, j, i); if (no) return no; if (c.tipo === "hechizo" || c.tipo === "reliquia") return ""; }
    if (c.tipo === "arma") return portadores(P, j, c).length ? "" : P.guiones && c.util && J.mesa.length && J.mesa.every(b => (b.armas || []).length) ? "Cada Pokémon lleva solo una Herramienta" : J.mesa.length || c.enRival ? "Nadie puede llevarla ahora" : "Necesitas una criatura que la lleve";
    const cu = costeDe(P, j, c); if (cu > disponible(P, j, c)) return `Cuesta ${cu} y tienes ${disponible(P, j, c)}`;
    if (c.tipo === "trampa" && J.trampas.length >= 5) return "No te caben más trampas";
    if (c.tipo === "criatura") {
      if (r.invocaciones && J.invocadas >= r.invocaciones) return r.invocaciones === 1 ? "Ya invocaste este turno" : "Ya hiciste tus invocaciones del turno";
      const t = C.tributosDe(r, c); if (c.evolucionaDe) { if (!basesDe(P, E.activo, c).length) return `Evoluciona de ${P.idx[c.evolucionaDe].nombre}, que debe llevar un turno en mesa`; }
      else if (J.mesa.length < t) return `Necesita ${t} ${t === 1 ? "tributo" : "tributos"}`; else if (J.mesa.length - t >= maxMesa(P)) return "Tu mesa está llena";
    }
    if (c.tipo === "hechizo") { const hs = habs(P, i).filter(h => h.cuando === "al_entrar" && cumple(P, j, h, i)); if (!hs.length && habs(P, i).some(h => h.cuando === "responder")) return "Se juega como respuesta a una carta del rival"; if (!hs.length && habs(P, i).some(h => h.efecto === "desterrar_muerto")) return "Se juega sola cuando un Aliado rival va al cementerio"; if (!hs.length && habs(P, i).some(h => h.efecto === "valquiria")) return "Se juega sola cuando van a destruir un Aliado tuyo"; if (!hs.some(h => !C.ELEGIBLES.includes(h.objetivo) || candidatos(P, j, h, i).length)) return !hs.length && c.pendiente ? "Su habilidad aún no está programada" : "No hay objetivo válido"; }
    return "";
  }
  function objetivosJugar(P, i) { const c = carta(P, i); if (c.tipo === "recurso" && P.juego.reglas.recurso === "unidas") { const J = jug(P, P.E.activo), u = P.guiones && J.bajo && G.gym.segunda(P, P.E.activo, c); return J.mesa.filter(x => G.recibe(P, x, c) && (!u || x.uid === u)).map(x => x.uid); } if (c.evolucionaDe) return basesDe(P, P.E.activo, c).map(x => x.uid); if (c.tipo === "trampa") return null; const j = quien(P); if (c.tipo === "arma") return portadores(P, j, c); const h = eleccion(P, j, i, "al_entrar"); return h ? candidatos(P, j, h, i) : null; }
  const ajenas = (P, j) => P.efectos.has("autodestruir") ? jug(P, 1 - j).reliquias.filter(o => habs(P, o).some(h => h.cualquiera)) : [];
  function activables(P, i) {
    if (P.guiones && carta(P, i).poderes.length) return G.activables(P, i).map(({ p, k }) => ({ k, h: { coste: 0, efecto: "nada" }, nombre: p.nombre, objetivos: null }));
    const E = P.E, j = quien(P), J = jug(P, j), gu = E.pendiente && E.pendiente.t === "guerra";
    if (!gu && (E.pendiente || fase(P).tipo !== "principal") || E.ganador !== null || !permanentes(J).includes(i) && !ajenas(P, j).includes(i) || P.efectos.has("prohibir") && L.vetado(P, j, "habilidad") || (!C.sinCoste(P.juego.reglas) && P.juego.reglas.activarAgota && (i.agotada || (J.mesa.includes(i) && i.mareo)))) return [];
    return habs(P, i).map((h, k) => ({ h, k })).filter(({ h }) => h.cuando === "activada" && (h.cualquiera || permanentes(J).includes(i)) && !(h.efecto === "prestar" && !h.porTurno ? i.copiado : i.usada) && pagar(P, h) <= L.saldoHab(P, j, i) && cumple(P, j, h, i) && !(h.pagaMano > J.mano.length) && !(h.pagaMazo >= J.mazo.length) && !(h.pagaRecurso > J.recursoMax) && (!C.ELEGIBLES.includes(h.objetivo) || candidatos(P, j, h, i).length))
      .map(({ h, k }) => ({ k, h, objetivos: C.ELEGIBLES.includes(h.objetivo) ? candidatos(P, j, h, i) : null }));
  }
  function acciones(P) {
    const E = P.E, r = []; if (E.ganador !== null) return r;
    if (E.pendiente) {
      if (E.pendiente.t === "descartar") return jug(P, E.pendiente.j).mano.filter(i => !i.bajo).map(i => ({ t: "descartar", uid: i.uid }));
      if (E.pendiente.t === "promover") return jug(P, E.pendiente.j).mesa.map(i => ({ t: "promover", uid: i.uid }));
      if (PASO[E.pendiente.t]) return [{ t: PASO[E.pendiente.t] }];
      if (E.pendiente.t === "sorteo") return (E.pendiente.mano ? MANOS : SORTEOS).map(con => ({ t: "sorteo", con }));
      if (E.pendiente.t === "oroInicial") return E.pendiente.ops.map(o => ({ t: "oroInicial", uid: o.uid }));
      if (E.pendiente.t === "cortar") return ["arriba", "medio", "abajo"].map(donde => ({ t: "cortar", donde }));
      if (E.pendiente.t === "orden") return [{ t: "orden", primero: true }, { t: "orden", primero: false }];
      if (E.pendiente.t === "extras") return Array.from({ length: jug(P, E.pendiente.j).extras + 1 }, (_, n) => ({ t: "robar", n }));
      if (E.pendiente.t === "banca") { const J = jug(P, E.pendiente.j); return [...(J.mesa.length < P.juego.reglas.maxMesa ? J.mano.filter(i => basica(P, i)).map(i => ({ t: "banca", uid: i.uid })) : []), { t: "pasar" }]; }
      if (E.pendiente.t === "inicial") return jug(P, E.pendiente.j).mano.filter(i => basica(P, i)).map(i => ({ t: "inicial", uid: i.uid }));
      if (E.pendiente.t === "elegir") return [...E.pendiente.ops.map(o => ({ t: "elegir", uid: o.uid })), ...(E.pendiente.libre ? [{ t: "pasar" }] : [])];
      if (E.pendiente.t === "mulligan") return [{ t: "mantener" }, ...(jug(P, E.pendiente.j).mano.length > 1 ? [{ t: "cambiar" }] : [])];
      if (E.pendiente.t === "responder") return [...anulan(P, E.pendiente.j, E.pendiente.tipo).map(i => ({ t: "jugar", uid: i.uid })), ...(rescate(P, E.pendiente.j) ? [{ t: "rescatar" }] : []), { t: "pasar" }];
      if (E.pendiente.t !== "guerra") return [{ t: "bloquear", pares: L.forzados(P) }];
    }
    const J = jug(P, quien(P));
    if (E.pendiente || fase(P).tipo === "principal") {
      for (const i of J.mano) if (!jugable(P, i)) { const o = objetivosJugar(P, i); const pos = P.juego.reglas.choque === "posicion" && carta(P, i).tipo === "criatura" ? [false, true] : [false]; for (const x of o || [undefined]) for (const d of pos) { const a = { t: "jugar", uid: i.uid }; if (x !== undefined) a.objetivo = x; if (d) a.defensa = true; r.push(a); } }
      for (const i of J.mesa) if (puedePosicion(P, i)) r.push({ t: "posicion", uid: i.uid });
      if (puedeRetirar(P)) for (const i of J.mesa) if (!i.activa) r.push({ t: "retirar", uid: i.uid });
      for (const i of [...J.mesa, ...J.reliquias, ...vivos(J), ...(P.guiones ? jug(P, 1 - quien(P)).reliquias : ajenas(P, quien(P)))]) for (const a of activables(P, i)) if (a.objetivos) for (const x of a.objetivos) r.push({ t: "activar", uid: i.uid, k: a.k, objetivo: x }); else r.push({ t: "activar", uid: i.uid, k: a.k });
    } else if (fase(P).tipo === "combate") {
      const at = atacantes(P);
      if (activa(P)) { for (const i of at) for (const x of ataquesDe(P, i)) if (x.puede) r.push({ t: "atacar", uid: i.uid, k: x.k }); }
      else if (P.juego.reglas.combate === "directo") for (const i of at) for (const x of blancosDe(P, i)) r.push({ t: "atacar", uid: i.uid, objetivo: x });
      else if (at.length) r.push({ t: "atacar", uids: at.map(i => i.uid) });
      if (obligadas(P).length) return r;
    }
    r.push({ t: "pasar" });
    return r;
  }
  function puedeBloquear(P, uAt, i) { const x = jug(P, P.E.activo).mesa.find(z => z.uid === uAt); if (!x || i.agotada || tiene(P, i, "no_bloquea") || tiene(P, i, "quieta") || tiene(P, x, "esquiva") && !tiene(P, i, "caza")) return false;
    return !L.excluye(P, x, i, 1 - P.E.activo) && !(!(x.efs || []).some(e => e.sin === "esquiva") && habs(P, x).some(h => h.efecto === "evadir" && (h.salvo ? carta(P, i).faccion !== h.faccion : carta(P, i).faccion === h.faccion))); }
  /* Quien debe decidir ahora. */
  const decide = P => P.E.pendiente ? P.E.pendiente.j : P.E.activo;

  /* Aplica una acción. Devuelve "" o el motivo por el que no es legal. */
  function aplicar(P, a) { const e = ejecutar(P, a); if (!e) { if (P.juego.reglas.recurso === "cartas") [0, 1].forEach(k => orosDe(P, k)); presentar(P); while (P.E.sigue && !P.E.pendiente && !P.E.espera.length && P.E.ganador === null) { P.E.sigue = false; avanzar(P); presentar(P); } } if (!e && P.E.empate) { muerteSubita(P); return e; } if (!e && P.E.ganador === null && !P.E.pendiente && P.E.turno) promocion(P, false); return e; }
  function ejecutar(P, a) {
    const E = P.E; if (E.ganador !== null) return "La partida terminó";
    if (E.pendiente) {
      const p = E.pendiente;
      if (p.t === "elegir" && p.modo === "paso") { const u = a.t === "pasar" && p.libre ? null : a.uid ?? a.objetivo; if (u !== null && (a.t !== "elegir" || !p.ops.some(o => o.uid === u))) return "Elige una de las opciones"; E.pendiente = null; E.guion.sels.push(u); G.correr(P); return ""; }
      if (p.t === "elegir") {
        if (a.t === "pasar" && p.libre) { E.pendiente = p.antes; const m = L.MODOS[p.modo]; if (m && m.pasa) { m.pasa(P, p); comprobar(P); } return ""; } const u = a.uid ?? a.objetivo; if (a.t !== "elegir" || !p.ops.some(o => o.uid === u)) return "Elige una de las opciones";
        E.pendiente = p.antes; decidir(P, p, u); comprobar(P); return "";
      }
      if (p.t === "sorteo") { if (a.t !== "sorteo" || !(p.mano ? MANOS : SORTEOS).includes(a.con)) return "Elige cómo sortear"; sortearPrimero(P, p.j, a.con); return ""; }
      if (p.t === "oroInicial") { if (a.t !== "oroInicial" || !p.ops.some(o => o.uid === a.uid)) return "Elige tu Oro inicial"; ponerOroInicial(P, p.j, a.uid); return ""; }
      if (p.t === "cortar") { if (a.t !== "cortar" || !["arriba", "medio", "abajo"].includes(a.donde)) return "Elige dónde cortar"; cortar(P, p.j, a.donde); return ""; }
      if (p.t === "mulligan") {
        const J = jug(P, p.j);
        if (a.t === "cambiar" && J.mano.length > 1) { const n = J.mano.length - 1; J.mazo.push(...J.mano.splice(0)); barajar(E, J.mazo); J.mano.push(...J.mazo.splice(-n)); log(P, `${J.nombre} cambia su mano por ${n} cartas.`); return ""; }
        if (a.t !== "mantener") return "Decide si te quedas la mano"; if (p.j === E.primero) E.pendiente = { t: "mulligan", j: 1 - p.j }; else { E.pendiente = null; empezarTurno(P); } return "";
      }
      if (p.t === "responder") {
        const q = E.pila, J = jug(P, p.j), r = rescate(P, p.j);
        if (a.t === "rescatar") { if (!r) return "No puedes salvar tu carta"; moler(P, p.j, r); ev(P, "dano", { j: p.j, n: r }); q.resp[q.resp.length - 1].salvada = true; log(P, `${J.nombre} bota ${r} para salvar su carta.`); }
        else if (a.t === "jugar") {
          const i = anulan(P, p.j, p.tipo).find(x => x.uid === a.uid); if (!i) return "Esa carta no puede responder";
          const c = carta(P, i), h = respuesta(P, i, p.tipo), mesa = h.cuando === "replica";
          if (mesa) { J.recurso -= h.coste; if (h.sacrifica) { if (J.mesa.includes(i)) i.muere = true; else quitar(P, i.uid); comprobar(P); } if (h.pagaAliado) encolar(P, p.j, "entregar", { clases: ["criatura"] }, 1, null); }
          else { gastar(P, p.j, c, costeDe(P, p.j, c)); L.gastaGratis(P, p.j, c); J.mano.splice(J.mano.indexOf(i), 1); L.finHechizo(P, p.j, i); J.turno++; J.hechizoEn = E.turno; }
          q.resp = [...(q.resp || []), { j: p.j, i: { uid: i.uid, c: i.c }, h }]; log(P, `${J.nombre} responde con ${c.nombre}.`); ev(P, "responde", { uid: i.uid, j: p.j, c: i.c });
          const tipo = mesa ? "habilidad" : "hechizo"; if (anulan(P, 1 - p.j, tipo).length || rescate(P, 1 - p.j)) { E.pendiente = { ...p, j: 1 - p.j, tipo, c: i.c, uid: i.uid }; return ""; }
        } else if (a.t !== "pasar") return "Responde o deja pasar";
        E.pila = null; E.pendiente = p.antes; let muda = null, anulada = false;
        for (const x of L.cadena(q)) if (x.h.efecto === "anular") anulada = true; else if (x.h.muda) muda = x.h; else resolver(P, x.j, base(x.i.uid, x.i.c), x.h);
        if (q.hab) { if (anulada || muda) { log(P, `La habilidad de ${carta(P, q.i).nombre} queda cancelada.`); const b = buscar(P, q.i.uid); if (muda && b && b.z !== "mano") callar(P, b, muda); } resolverHab(P, q.j, q.i.uid, q.hab, anulada || !!muda); }
        else if (anulada) { if (carta(P, q.i).tipo === "hechizo") L.finHechizo(P, q.j, q.i); else jug(P, q.j).cementerio.push(limpia(q.i)); log(P, `${carta(P, q.i).nombre} queda anulada.`); }
        else resolverCarta(P, q.j, q.i, q.a, muda);
        /* Shiro Amakusa: además de cancelar, devuelve al Aliado a su mazo. */
        const b2 = muda && muda.baraja && !anulada && buscar(P, q.i.uid); if (b2 && b2.z === "mesa") { const K = jug(P, dueno(b2.i, b2.j)); K.mazo.push(sacar(P, b2.j, b2.i)); barajar(E, K.mazo); ev(P, "vuelve", { uid: q.i.uid }); log(P, `${carta(P, q.i).nombre} se baraja en su mazo.`); }
        comprobar(P);
        return seguirGuerra(P);
      }
      if (p.t === "guerra") {
        if (a.t === "pasar") { turnoDeGuerra(P, 1 - p.j, p.pasos + 1); return ""; }
        if (a.t !== "jugar" && a.t !== "activar") return "Juega un hechizo o pasa";
        const e = a.t === "jugar" ? jugar(P, p.j, a) : activar(P, p.j, a); return e || seguirGuerra(P);
      }
      if (p.t === "descartar") {
        const J = jug(P, p.j), k = J.mano.findIndex(i => i.uid === a.uid); if (a.t !== "descartar" || k < 0 || J.mano[k].bajo) return "Debes descartar una carta";
        const i = J.mano.splice(k, 1)[0]; J.cementerio.push(i); ev(P, "descarta", { uid: i.uid, j: p.j }); log(P, `${J.nombre} descarta ${carta(P, i).nombre}.`);
        if (J.mano.length <= limiteDe(P, p.j)) { E.pendiente = null; avanzar(P); }
        return "";
      }
      if (p.t === "promover") { const i = jug(P, p.j).mesa.find(i => i.uid === a.uid); if (a.t !== "promover" || !i) return "Elige una criatura de tu banca"; i.activa = true; E.pendiente = null; log(P, `${nombreJ(P, p.j)} adelanta a ${carta(P, i).nombre}.`); if (P.transforma) comprobar(P); if (p.sigue && E.ganador === null) avanzar(P); return ""; }
      if (p.t === "orden") {
        if (a.t !== "orden" || typeof a.primero !== "boolean") return "Elige si vas primero o segundo"; E.primero = E.activo = a.primero ? p.j : 1 - p.j; E.pendiente = null; ev(P, "orden", { j: E.primero }); log(P, `${nombreJ(P, p.j)} elige ir ${a.primero ? "primero" : "segundo"}: empieza ${nombreJ(P, E.primero)}.`); if (E.js[0].mesa.length) E.pendiente = { t: "voltear", j: 0 }; else repartir(P, E.reparto); return "";
      }
      if (PASO[p.t]) { if (a.t !== PASO[p.t]) return "Falta lanzar la moneda"; ARRANQUE[a.t](P); return ""; }
      if (p.t === "inicial") {
        const J = jug(P, p.j), i = J.mano.find(i => i.uid === a.uid); if (a.t !== "inicial" || !i || !basica(P, i)) return "Elige una criatura básica de tu mano";
        J.mano.splice(J.mano.indexOf(i), 1); entrar(P, p.j, i); i.activa = true; if (!P.juego.reglas.bancaInicial) log(P, `${J.nombre} empieza con ${carta(P, i).nombre}.`);
        if (P.juego.reglas.bancaInicial && J.mano.some(i => basica(P, i))) E.pendiente = { t: "banca", j: p.j }; else preparada(P, p.j); return "";
      }
      if (p.t === "extras") { const J = jug(P, p.j); if (a.t !== "robar" || !Number.isInteger(a.n) || a.n < 0 || a.n > J.extras) return "Elige cuántas robar"; robar(P, p.j, Math.min(a.n, J.mazo.length)); if (a.n) log(P, `${J.nombre} roba ${a.n} por la mano repetida del rival.`); J.extras = 0; prepararMesa(P, p.j); return ""; }
      if (p.t === "banca") {
        const J = jug(P, p.j), i = J.mano.find(i => i.uid === a.uid); if (a.t === "pasar") { preparada(P, p.j); return ""; } if (a.t !== "banca" || !i || !basica(P, i) || J.mesa.length >= P.juego.reglas.maxMesa) return "Elige una criatura básica de tu mano";
        J.mano.splice(J.mano.indexOf(i), 1); entrar(P, p.j, i); if (J.mesa.length >= P.juego.reglas.maxMesa || !J.mano.some(i => basica(P, i))) preparada(P, p.j); return "";
      }
      if (a.t !== "bloquear" || !a.pares || typeof a.pares !== "object") return "Falta decidir los bloqueos";
      const D = jug(P, p.j);
      for (const i of D.mesa) { const n = L.usos(a.pares, i.uid); if (n > 1 && n > L.tope(P, i, p.j)) return L.tope(P, i, p.j) > 1 ? `${carta(P, i).nombre} bloquea como máximo a ${L.tope(P, i, p.j)}` : "Cada criatura bloquea a un solo atacante"; }
      for (const [u, b] of Object.entries(a.pares)) { const i = D.mesa.find(x => x.uid === b); if (!p.atacantes.includes(+u) || !i || !puedeBloquear(P, +u, i)) return "Bloqueo no permitido"; }
      const sin = L.falta(P, a.pares); if (sin) return `${carta(P, jug(P, E.activo).mesa.find(i => i.uid === sin)).nombre} debe ser bloqueada`;
      resolverBloqueo(P, a.pares); return "";
    }
    const j = E.activo, J = jug(P, j);
    if (a.t === "pasar") { if (fase(P).tipo === "combate" && obligadas(P).length) return `${carta(P, obligadas(P)[0]).nombre} debe atacar`; avanzar(P); return ""; }
    if (a.t === "jugar") return jugar(P, j, a);
    if (a.t === "activar") return activar(P, j, a);
    if (a.t === "posicion") { const i = J.mesa.find(x => x.uid === a.uid); if (!i || !puedePosicion(P, i)) return "No puede cambiar de posición ahora"; i.defensa = !i.defensa; i.movida = true; log(P, `${carta(P, i).nombre} pasa a ${i.defensa ? "defensa" : "ataque"}.`); return ""; }
    if (a.t === "retirar") {
      const i = J.mesa.find(x => x.uid === a.uid), x = laActiva(P, j); if (!puedeRetirar(P) || !i || i.activa) return "No puedes retirarte";
      if (P.guiones) { G.retirar(P, j, i); comprobar(P); return ""; }
      const n = P.juego.reglas.recurso === "unidas" ? carta(P, x).retirada : 0, en = x.energias || []; J.cementerio.push(...en.slice(0, n).map(e => base(e.uid, e.c))); x.energias = en.slice(n); x.activa = false; i.activa = true; J.retiro = true; log(P, `${carta(P, x).nombre} se retira y entra ${carta(P, i).nombre}.`); return "";
    }
    if (a.t === "atacar" && activa(P)) { const x = fase(P).tipo === "combate" && atacantes(P).find(i => i.uid === a.uid), q = x && ataquesDe(P, x).find(z => z.k === a.k); if (!q || !q.puede) return q && q.no || "Ese ataque no se puede usar"; if (P.guiones) { G.atacar(P, j, x, q.a, q.k); return ""; } atacarActiva(P, j, x, q.a); return ""; }
    if (a.t === "atacar") {
      if (fase(P).tipo !== "combate") return "No estás en combate";
      const at = atacantes(P), us = Array.isArray(a.uids) ? a.uids : [a.uid];
      if (!us.length || new Set(us).size !== us.length || us.some(u => !at.some(i => i.uid === u))) return "Esa criatura no puede atacar";
      const ob = obligadas(P).find(i => !us.includes(i.uid)); if (ob) return `${carta(P, ob).nombre} debe atacar`;
      if (at.some(i => us.includes(i.uid) && tiene(P, i, "arrastra"))) { const q = at.find(i => !us.includes(i.uid) && !habs(P, i).some(h => h.efecto === "peaje")); if (q) return `${carta(P, q).nombre} también debe atacar`; }
      const ve = us.map(u => at.find(i => i.uid === u)), nl = L.ataqueIlegal(P, ve); if (nl) return nl;
      const debe = enDiezmo(P, 1 - j);
      if (debe > (J.diezmoEn === E.turno ? J.diezmos : 0) && J.mesa.length) {
        E.pendiente = { t: "elegir", modo: "diezmo", j, ops: J.mesa.map(i => ({ uid: i.uid, c: i.c })), h: {}, libre: false, titulo: "Destruye una criatura tuya para poder atacar", antes: E.pendiente }; return "";
      }
      if (P.juego.reglas.combate === "directo") {
        if (us.length > 1) return "Ataca con una criatura a la vez";
        const x = at.find(i => i.uid === us[0]); if (!blancosDe(P, x).includes(a.objetivo)) return "Ese objetivo no es válido"; L.alDeclarar(P, j, ve);
        x.agotada = true; ev(P, "ataque", { uid: x.uid, a: a.objetivo }); E.detenido = false; trampas(P, 1 - j, "rival_ataca", x.uid); if (J.mesa.includes(x)) disparar(P, j, x, "al_atacar"); comprobar(P);
        if (E.ganador === null && !E.detenido && J.mesa.includes(x)) { const y = jug(P, 1 - j).mesa.find(i => i.uid === a.objetivo); if (a.objetivo === "rival") golpeJugador(P, j, x, fuerza(P, j, x)); else if (y) choque(P, j, x, y); comprobar(P); }
        if (E.ganador === null && !atacantes(P).length) avanzar(P);
        return "";
      }
      L.alDeclarar(P, j, ve); E.combate = { at: us, pares: {} };
      for (const u of us) { const x = J.mesa.find(i => i.uid === u); if (!x) continue; x.agotada = true; disparar(P, j, x, "al_atacar"); }
      comprobar(P); if (E.ganador !== null) return "";
      E.detenido = false; trampas(P, 1 - j, "rival_ataca", us[0]); if (E.ganador !== null) return "";
      const v = us.filter((u, k) => J.mesa.some(i => i.uid === u) && !(k === 0 && E.detenido)); log(P, `${J.nombre} ataca con ${v.length}.`);
      if (!v.length) { E.combate = null; avanzar(P); return ""; }
      E.pendiente = { t: "bloquear", j: 1 - j, atacantes: v }; E.combate = { at: v, pares: {} };
      if (!v.some(u => jug(P, 1 - j).mesa.some(i => puedeBloquear(P, u, i)))) resolverBloqueo(P, {});
      return "";
    }
    return "Acción desconocida";
  }

  /* Tras jugar algo en la guerra, la palabra pasa al otro cuando no quede nada por decidir. */
  function seguirGuerra(P) { const p = P.E.pendiente; if (p && p.t === "guerra" && P.E.ganador === null) turnoDeGuerra(P, 1 - p.j, 0); return ""; }
  function jugar(P, j, a) {
    const E = P.E, J = jug(P, j); E.elegidos = [];
    {
      const i = J.mano.find(x => x.uid === a.uid); if (!i) return "La carta no está en tu mano";
      const no = jugable(P, i); if (no) return no;
      const ob = objetivosJugar(P, i); if (ob && !ob.includes(a.objetivo)) return "Elige un objetivo válido";
      const c = carta(P, i), nt = C.tributosDe(P.juego.reglas, c), tr = nt && !c.evolucionaDe ? Array.isArray(a.tributos) ? a.tributos : debiles(P, j, nt) : [];
      if (tr.length !== (c.evolucionaDe ? 0 : nt) || new Set(tr).size !== tr.length || tr.some(u => !J.mesa.some(x => x.uid === u))) return `Elige ${nt} ${nt === 1 ? "tributo" : "tributos"}`;
      J.mano.splice(J.mano.indexOf(i), 1); delete i.bajo;
      if (c.tipo === "recurso" && P.juego.reglas.recurso === "unidas") { const b = J.mesa.find(x => x.uid === a.objetivo); const eraNormal = !J.bajo; J.bajo = true; if (P.guiones) { G.unir(P, j, b, i, true); G.gym.trasUnir(P, j, b, c, eraNormal); const l = G.neo.alUnir(P, j, b, i, true); if (l.length) { log(P, `${J.nombre} une ${c.nombre} a ${carta(P, b).nombre}.`); G.correrPasos(P, j, b, l, { tipo: "poder" }); return ""; } comprobar(P); } else { b.energias = [...(b.energias || []), { uid: i.uid, c: i.c }]; ev(P, "une", { uid: b.uid }); } log(P, `${J.nombre} une ${c.nombre} a ${carta(P, b).nombre}.`); return ""; }
      if (c.tipo === "recurso") { if (J.bajo) J.extraEn = E.turno; J.bajo = true; J.recursoMax = Math.min(P.juego.reglas.recursoMaximo, J.recursoMax + 1); J.recurso += 1 - (P.encarece ? L.peajeOro(P, j) : 0); { const o = L.oro(P, i); contarDoble(P, J, o); J.recursos.push(o); } ev(P, "recurso", { uid: i.uid, j }); log(P, `${J.nombre} baja ${c.nombre}.`); disparar(P, j, i, "al_entrar", a.objetivo); comprobar(P); return ""; }
      if (c.tipo === "hechizo") J.hechizoEn = E.turno; const b0 = c.tipo === "arma" && buscar(P, a.objetivo); gastar(P, j, c, costeDe(P, j, c, b0 && b0.j === j ? b0.i : null)); if (c.tipo === "criatura") J.rebaja = 0; const firme = L.gastaGratis(P, j, c) || L.firme(P, j, i); J.jugadas++; J.turno++;
      if (c.tipo === "trampa") { J.trampas.push(i); log(P, `${J.nombre} coloca una trampa.`); ev(P, "coloca", { uid: i.uid, j }); return ""; }
      log(P, `${J.nombre} juega ${c.nombre}.`);
      for (const h of propias(P, i)) if (h.cuando === "requisito" && h.efecto !== "nada") resolver(P, j, i, h);
      const caza = c.tipo === "hechizo" && L.trampa(P, j); if (caza && !firme) { log(P, `${c.nombre} queda anulada.`); L.finHechizo(P, j, i); return ""; }
      if (!firme) { E.pila = { i, j, a: { ...a, tributos: tr } }; if (anulan(P, 1 - j, c.tipo).length) { E.pendiente = { t: "responder", j: 1 - j, tipo: c.tipo, c: i.c, uid: i.uid, antes: E.pendiente }; return ""; } E.pila = null; }
      resolverCarta(P, j, i, { ...a, tributos: tr }); return "";
    }
  }
  function resolverCarta(P, j, i, a, muda) {
    const J = jug(P, j), c = carta(P, i), tr = a.tributos || []; if (muda) { i.mudo = true; if (muda.dura) i.mudoHasta = P.E.turno + muda.dura - 1; log(P, `${c.nombre} entra sin su habilidad.`); }
    {
      if (P.guiones && c.tipo !== "recurso" && (c.tipo !== "criatura" || c.fosil)) { const q = G.neo.mentes(P, 1 - j); if (q) { ev(P, "hechizo", { uid: i.uid, j }); G.correrPasos(P, j, null, [{ e: "mente", q, o: a.objetivo || 0 }], { tipo: "carta", carta: { uid: i.uid, c: i.c } }); return; } }
      if (P.guiones && G.gym.caotica(P, c)) { ev(P, "hechizo", { uid: i.uid, j }); G.correrPasos(P, j, null, [{ e: "caos", o: a.objetivo || 0 }], { tipo: "carta", carta: { uid: i.uid, c: i.c } }); return; }
      if (c.tipo === "arma") {
        const b = buscar(P, a.objetivo); if (!b || b.z !== "mesa") J.cementerio.push(limpia(i)); else { b.i.armas = [...(b.i.armas || []), { ...limpia(i), de: j, ...(muda ? { mudo: true, ...(i.mudoHasta ? { mudoHasta: i.mudoHasta } : {}) } : {}) }]; ev(P, "une", { uid: b.i.uid }); for (const h of propias(P, i)) if (h.cuando === "al_entrar") resolver(P, j, b.i, h); disparar(P, b.j, b.i, "al_armar"); }
        comprobar(P); return;
      }
      if (c.tipo === "criatura") {
        J.invocadas++;
        if (c.evolucionaDe) evolucionar(P, j, i, J.mesa.find(x => x.uid === a.objetivo));
        else { for (const u of tr) { const b = J.mesa.find(x => x.uid === u); J.mesa.splice(J.mesa.indexOf(b), 1); J.cementerio.push(...restos(b)); ev(P, "muere", { uid: u, j }); } entrar(P, j, i); if (a.defensa && P.juego.reglas.choque === "posicion") i.defensa = true; }
      } else if (c.tipo === "reliquia") { if (c.estadio) ponerEstadio(P, j, i); else { i.mareo = false; i.nueva = true; J.reliquias.push(i); ev(P, "entra", { uid: i.uid, j }); } } else ev(P, "hechizo", { uid: i.uid, j });
      if (P.guiones && c.tipo === "hechizo") { G.correrPasos(P, j, null, G.gym.pasosDe(P, j, c), { tipo: "carta", carta: { uid: i.uid, c: i.c } }); return; }
      if (P.guiones && c.estadio === "estrecho") { G.correrPasos(P, j, null, [{ e: "estrecho" }], { tipo: "poder" }); return; }
      if (P.guiones && c.tipo === "criatura" && !c.evolucionaDe) G.gym.mina(P, i);
      if (P.guiones && c.tipo === "criatura" && c.poderes.length && G.alJugar(P, j, i)) return;
      disparar(P, j, i, "al_entrar", a.objetivo);
      if (c.tipo === "criatura" && J.mesa.includes(i)) { trampas(P, 1 - j, "rival_invoca", i.uid); if (!P.guiones) L.aliadoJugado(P, j, i); }
      if (c.tipo === "hechizo") L.finHechizo(P, j, i);
      comprobar(P);
    }
  }
  function activar(P, j, a) {
    const J = jug(P, j), E = P.E; E.elegidos = [];
    if (P.guiones) { const q = [...J.mesa, ...J.reliquias, ...jug(P, 1 - j).reliquias].find(x => x.uid === a.uid); if (!q || !activables(P, q).some(x => x.k === a.k)) return "No puedes usar ese poder ahora"; G.activar(P, j, q, a.k); return ""; }
    const i = [...permanentes(J), ...ajenas(P, j)].find(x => x.uid === a.uid), z = i && activables(P, i).find(x => x.k === a.k);
    if (!z) return "No puedes activar esa habilidad"; if (z.objetivos && !z.objetivos.includes(a.objetivo)) return "Elige un objetivo válido";
    const h = z.h; L.pagarHab(P, j, i, pagar(P, h)); if (!C.sinCoste(P.juego.reglas) && P.juego.reglas.activarAgota) i.agotada = true; else if (h.efecto === "prestar" && !h.porTurno) i.copiado = true; else if (h.usos) { i.veces = (i.veces || 0) + 1; i.usada = i.veces >= h.usos; } else i.usada = true; log(P, `${J.nombre} activa ${carta(P, i).nombre}.`);
    if (h.pagaMazo) moler(P, j, h.pagaMazo); if (h.pagaRecurso) quitarRecurso(P, j, h.pagaRecurso); if (h.pagaMano) descartarN(P, j, h.pagaMano, "", true, i);
    /* Lo que se sacrifica es la carta que da la habilidad: el arma, no quien la lleva. */
    const hab = { h, objetivo: a.objetivo, sale: h.sacrifica ? ((i.armas || []).find(x => propias(P, x).includes(h) && !propias(P, i).includes(h)) || i).uid : 0 };
    E.pila = { i, j, hab }; if (P.disparos.has("replica") || P.efectos.has("silenciar")) if (anulan(P, 1 - j, "habilidad").length) { E.pendiente = { t: "responder", j: 1 - j, tipo: "habilidad", c: i.c, uid: i.uid, antes: E.pendiente }; return ""; }
    E.pila = null; resolverHab(P, j, i.uid, hab, false); return "";
  }
  function resolverHab(P, j, uid, hab, anulada) {
    const b = buscar(P, uid), i = b && b.i; if (i && !anulada) resolver(P, j, i, hab.h, hab.objetivo);
    const s = hab.sale && buscar(P, hab.sale); if (s) { if (s.z === "mesa") s.i.muere = true; else quitar(P, s.i.uid); } comprobar(P);
    if (s && hab.h.exilia) for (const k of [0, 1]) { const K = jug(P, k), x = K.cementerio.findIndex(c => c.uid === s.i.uid); if (x >= 0) L.desterrar(P, k, K.cementerio.splice(x, 1)[0]); }
  }
  /* Lo que un jugador puede saber del estado: se envía al otro navegador. "?" es una carta oculta. */
  const manoAbierta = (P, k) => !!P.E.js[k].abierta || P.efectos.has("descubre") && permanentes(jug(P, 1 - k)).some(o => habs(P, o).some(h => h.efecto === "descubre")) || !!P.guiones && G.manoAbierta(P, k);
  function vista(P, j) {
    const E = P.E, q = i => ({ uid: i.uid, c: "?" });
    const prep = E.pendiente && P.juego.reglas.bancaInicial && !E.turno && !E.volteadas;
    const p = E.pendiente, tapa = p && p.t === "elegir" && p.j !== j ? { ...p, ops: p.mesa ? p.ops : [], h: null } : p;
    return { ...E, manoSorteo: undefined, ...(prep && !alInicio(P.juego.reglas) && E.pendiente.t !== "voltear" ? { primero: 0, activo: 0 } : {}), pendiente: tapa, guion: null, espera: [], rng: 0, log: [], ev: [], js: E.js.map((J, k) => ({ ...J, mazo: J.mazo.length, premios: J.premios.length, ...(J.premios.some(p => premioVisto(P, p)) ? { vistos: J.premios.map(p => premioVisto(P, p) ? p.c : "") } : {}), mesa: prep && k !== j ? J.mesa.map(i => ({ ...q(i), activa: i.activa, modF: 0, temF: 0, dano: 0 })) : k !== j && J.mesa.some(i => i.tapada) ? J.mesa.map(i => i.tapada ? { ...i, c: "?" } : i) : J.mesa, ...(J.apartada ? { apartada: J.apartada.map(q) } : {}), mano: k === j || !prep && manoAbierta(P, k) ? J.mano : J.mano.map(q), trampas: k === j ? J.trampas : J.trampas.map(q) })) };
  }
  function deVista(juego, v) {
    const P = preparar(juego, { ...v, js: v.js.map((J, k) => ({ ...J, mazo: Array.from({ length: J.mazo }, (_, i) => ({ uid: -1 - i - k * 1000, c: "?" })), premios: Array.from({ length: J.premios }, (_, i) => (J.vistos && J.vistos[i] ? { uid: -5001 - i - k * 1000, c: J.vistos[i], visto: true } : { uid: -5001 - i - k * 1000, c: "?" })) })) });
    return P;
  }
  const api = { premioVisto, orosDe, energiasDe: (P, i) => G.todas(P, i), azar, manoAbierta, crear, vista, deVista, preparar, clonar, acciones, aplicar, decide, fase, fuerza, vidaDe, vidaMax, vidaJug, jugable, objetivosJugar, activables, atacantes, blancosDe, puedeBloquear, obligadas, costeDe, disponible, anulan, rescate, cabe: (P, pares, i) => L.cabe(P, pares, i), forzados: P => L.forzados(P), ataqueIlegal: (P, l) => L.ataqueIlegal(P, l), ataquesDe, laActiva, retirada: (P, j) => P.guiones ? G.retirada(P, j) : carta(P, laActiva(P, j)).retirada, estadio: P => G.estadio(P), basica, puedePosicion, puedeRetirar, tiene, carta, buscar, habs };
  g.Motor = api; if (typeof module === "object") module.exports = api;
})(globalThis);
