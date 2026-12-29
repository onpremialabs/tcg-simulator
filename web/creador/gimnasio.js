"use strict";
/* Pasos y reglas propias de Gym Heroes y Gym Challenge: acertijos, cartas boca abajo, estadios con moneda,
   ataques copiados y cartas unidas que no son herramientas. Amplía pasos.js y sigue sus mismas normas:
   un paso pide todas sus decisiones antes de cambiar nada. Sin DOM. */
(function (g) {
  /* Lo que se resuelve antes del golpe. */
  const ANTES = ["ninja", "vermilion", "caridad", "copiar", "repetir"];
  const SOLOS = ["relevo", "acertijo", "perfume", "tratado", "recordar", "plan", "voltear", "cambiar_mano", "apartar", "tirar_libre", "refluir", "duelo", "canje", "blaine", "giovanni", "deseo", "control", "recuperar", "aroma",
    "recoger_varios", "contadores", "volcar", "ayuda", "poner_arriba", "falsa_caridad", "reanimar", "amnesia", "disfraz"];
  /* Cartas de Gym que se unen a un Pokémon sin contar como herramienta. */
  const AJENAS = new Set(["caridad", "esp", "ninja", "proteccion"]);
  const TEXTO = {
    relevo: () => "pones un básico de tu mano como activo y el anterior pasa a tu banca",
    acertijo: s => `pones boca abajo una carta ${s.n === 2 ? "" : "de Pokémon "}de tu mano y el rival adivina ${{ 1: "cuánto mide ese Pokémon", 2: "si es Energía, Entrenador o Pokémon", 3: "qué Pokémon es por el nombre de un ataque" }[s.n]} entre varias opciones: si acierta roba ${s.q}; si falla, robas ${s.q}`,
    perfume: () => "miras la mano rival y pones en su banca los básicos que quieras",
    tratado: () => "el rival elige: cada jugador toma un premio suyo, o tú robas una carta", recordar: () => "este turno tu activo puede usar los ataques de las cartas que tiene debajo, pagando su coste",
    plan: () => "pones una carta de tu mano boca abajo en tu banca como si fuera un básico; al voltearse, si no es un Pokémon básico, se descarta con todo", voltear: () => "se voltea",
    cambiar_mano: () => "descartas las cartas que quieras de tu mano y robas otras tantas", apartar: () => "el rival aparta su mano boca abajo hasta el final de su próximo turno", tirar_libre: () => "descartas las cartas que quieras de tu mano",
    refluir: () => "devuelves a tu mano las Energías que quieras de tus Pokémon", duelo: () => "juegan a piedra, papel o tijera: quien gana baraja su mano en su mazo y roba 5", canje: () => "barajas tu descarte en tu mazo y descartas esa misma cantidad de arriba",
    blaine: () => "este turno puedes unir 2 Energías Fuego a un Pokémon tuyo con «Blaine» en vez de la Energía normal", giovanni: () => "este turno, un Pokémon tuyo con «Giovanni» puede evolucionar aunque acabe de jugarse o evolucionar",
    deseo: () => "miras un premio tuyo; si el rival acepta, lo cambias por una carta de tu mano, y si no, robas una carta", control: () => "usas un Entrenador del descarte rival como si estuviera en tu mano; se queda en su descarte",
    recuperar: s => `devuelves a tu mano una Energía básica de un Pokémon tuyo con «${s.con}»`, aroma: s => `descartas una Energía de un Pokémon tuyo con «${s.con}» para curarle los estados`,
    recoger_varios: () => "devuelves a tu mano los Pokémon que quieras con sus cartas (al menos uno se queda)", contadores: s => `pones ${s.n} de daño en cada Pokémon rival que ya tenga daño`, volcar: () => "pasas 10 de daño de cada Pokémon tuyo dañado al defensor",
    ayuda: () => "quitas contadores de daño a un Pokémon rival y robas una carta por cada uno", poner_arriba: s => `pones hasta ${s.n} cartas de tu mano encima de tu mazo`, falsa_caridad: () => "miras la carta superior del mazo rival: si es Entrenador se descarta; si no, va a su mano",
    reanimar: () => "un Pokémon básico de cualquier descarte va a la banca de su dueño con la mitad de su vida", amnesia: () => "eliges un ataque del defensor: no puede usarlo en el próximo turno rival",
    copiar: s => s.a === "debajo" ? "usa un ataque de su Pokémon básico o de su Evolución anterior sin pagar su coste" : s.a === "ultimo" ? "copia el ataque que usó el defensor en el último turno sin pagar su coste" : `copia un ataque ${s.a === "rivales" ? "de un Pokémon rival" : "del defensor"} sin pagar su coste`, disfraz: () => "una vez por turno le unes una Evolución de tu mano y pasa a ser ese Pokémon, sin su Poder; también puedes descartarla. Se pierde si queda dormido, confundido o paralizado",
  };
  const metros = l => `${Math.floor(l / 12)}'${l % 12}" (${(l * .0254).toFixed(1).replace(".", ",")} m)`;

  function crear(K) {
    const { M, jug, carta, ev, log, barajar, limpia, laActiva, nom, ladoDe, enMesa, llevaEf, poder, estadio, elige, eligeMesa, eligeVarias, eligeEnergias, unidades, soltarEnergias, saca, casa, hueco, banca, frente, herir, golpear, cara, intocable, recoger, cumple, HACER, jugableCarta, plato } = K;
    const opcion = (P, g, titulo, l, x = {}) => { const u = elige(P, g, { ops: l.map((txt, k) => ({ uid: -9101 - k, c: "?", txt })), titulo, ...x }); return u === null ? -1 : -9101 - u; };
    const algunas = (P, g, l, q, titulo, x) => eligeVarias(P, g, l, q, titulo, x).filter(Boolean);
    const lleva = (P, i, u) => (i.armas || []).find(a => P.idx[a.c].util === u), suyo = (P, i, n) => nom(P, i).includes(n);
    const tomaPremio = (P, k) => { const K2 = jug(P, k), p = K2.premios.pop(); if (p) { K2.mano.push(p); ev(P, "premio", { j: k, uid: p.uid }); } };
    const revuelve = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return (n ^ n >>> 15) >>> 0; };
    /* Tres señuelos fijos para la misma carta y turno: el paso se repite y las opciones no pueden cambiar. */
    function senuelos(P, i, l) { const s = [], r = l.slice(); for (let k = 1; k <= 3 && r.length; k++) s.push(r.splice(revuelve(i.uid * 31 + P.E.turno * 977 + k) % r.length, 1)[0]); return s; }
    const pokes = P => P.pokes ||= Object.values(P.idx).filter(c => c.tipo === "criatura" && !c.fosil && c.id !== "?" && c.id !== "?t");

    /* --- Carta boca abajo en la mesa (Lt. Surge's Secret Plan) --- */
    /* Se voltea en cuanto importa qué es. Devuelve false si no era un básico y se descartó. */
    function destapar(P, i) {
      if (!i || !i.tapada) return true; const j = ladoDe(P, i), c = P.idx[i.c]; delete i.tapada; ev(P, "destapa", { uid: i.uid, c: i.c }); log(P, `Se voltea la carta de ${jug(P, j).nombre}: ${c.nombre}.`);
      if (c.tipo === "criatura" && !c.fosil && !c.evolucionaDe) return true;
      const J = jug(P, j); J.mesa.splice(J.mesa.indexOf(i), 1); M.soltar(P, j, i); J.cementerio.push(...M.restos(i)); ev(P, "muere", { uid: i.uid, j }); log(P, "No es un Pokémon básico: se descarta."); return false;
    }
    /* --- Shapeshift --- */
    function desdisfrazar(P, i) { if (!i.como) return; const j = ladoDe(P, i), k = (i.debajo || []).findLastIndex(b => b.c === i.como); if (k >= 0) { jug(P, j).cementerio.push(limpia(i.debajo[k])); i.debajo = i.debajo.filter((_, q) => q !== k); } delete i.como; log(P, `${nom(P, i)} recupera su forma.`); }

    /* --- Ataques disponibles: los suyos y los que copia. Cada uno con una clave estable. --- */
    function ataquesEn(P, i) {
      const l = carta(P, i).ataques.map((a, k) => ({ a, k })), suma = c => P.idx[c].ataques.forEach((a, k) => { const q = c + ":" + k; if (!l.some(x => x.k === q)) l.push({ a, k: q }); });
      if (llevaEf(i, "recuerdo").length) for (const b of i.debajo || []) if (b.c !== i.como) suma(b.c);
      if (P.poderes && poder(P, i, "psylink")) { const j = ladoDe(P, i); if (j >= 0) for (const o of jug(P, j).mesa) if (o !== i && !o.tapada && carta(P, o).faccion === "psiquico" && !carta(P, o).fosil) suma(o.como || o.c); }
      if (P.poderes && poder(P, i, "mimic") && i.activa) { const y = laActiva(P, 1 - ladoDe(P, i)); if (y && !y.tapada) suma(carta(P, y).id); }
      if (P.poderes && (i.debajo || []).length && P.E.js.some(J => J.mesa.some(o => poder(P, o, "prehistoric_memory")))) for (const b of i.debajo) if (b.c !== i.como) suma(b.c);
      return l;
    }

    /* --- Cartas de Entrenador que cambian según el estadio --- */
    const esQuitar = c => /^(Super )?Energy Removal$/.test(c.nombre);
    const pasosDe = (P, j, c) => estadio(P) === "sin_quitar" && esQuitar(c) ? [{ e: "descartar", n: 2 }, ...c.pasos] : c.pasos;
    const impide = (P, j, i, c) => estadio(P) === "sin_quitar" && esQuitar(c) && jug(P, j).mano.filter(q => q !== i).length < 2 ? "No Removal Gym: hay que descartar 2 cartas" : "";
    const caotica = (P, c) => estadio(P) === "caos" && c.tipo !== "recurso" && !c.estadio && (c.tipo !== "criatura" || c.fosil);

    /* --- Energía doble de Blaine --- */
    const fuegoB = c => c.tipo === "recurso" && c.faccion === "fuego" && !c.da;
    const segunda = (P, j, c) => { const b = jug(P, j).blaine; return b && b.t === P.E.turno && b.u && fuegoB(c) && enMesa(P, b.u) ? b.u : 0; };
    function trasUnir(P, j, i, c, eraNormal) { const J = jug(P, j), b = J.blaine; if (!b || b.t !== P.E.turno) return; J.blaine = { t: b.t, u: eraNormal && !b.u && fuegoB(c) && suyo(P, i, "Blaine") ? i.uid : 0, fin: !eraNormal }; }

    const libreDeEvolucionar = (P, i) => i.libreEvo === P.E.turno;
    function alEvolucionar(P, b, i) { const j = ladoDe(P, i), J = jug(P, j); if (b.libreEvo) i.libreEvo = b.libreEvo; if (J.blaine && J.blaine.u === b.uid) J.blaine = { ...J.blaine, u: i.uid }; if (estadio(P) === "viridian" && /Giovanni/.test(P.idx[b.c].nombre) && i.dano > 0) { const n = Math.min(20, i.dano); i.dano -= n; ev(P, "cura", { uid: i.uid, n }); log(P, `Viridian City Gym cura ${n} a ${nom(P, i)}.`); } }
    /* Rocket's Minefield Gym: contadores de daño, no daño de ataque. */
    function mina(P, i) { plato(P, i); if (estadio(P) !== "minas" || i.activa) return; if (cara(P)) return; i.dano += 20; ev(P, "dano", { uid: i.uid, n: 20 }); log(P, `Una mina hace 20 a ${nom(P, i)}.`); }

    /* --- Defensas que preguntan --- */
    function guarda(P, y) { const G = P.E.guion, k = ladoDe(P, y); if (G && P.poderes && k >= 0 && !y.activa && jug(P, k).mesa.some(o => o !== y && !o.activa && poder(P, o, "bench_guard"))) G.guarda = [...(G.guarda || []), y.uid]; }
    const repite = (P, g, s, c, z) => { g.pila.unshift({ e: "repetir", s, c, z }); };
    const puedeRepetir = (P, g) => { const x = enMesa(P, g.x); return g.tipo === "ataque" && !g.repetido && !!x && !!lleva(P, x, "esp"); };
    const protegida = (P, g, i) => ladoDe(P, i) !== g.j && ((g.tipo === "ataque" || g.tipo === "carta") && !!lleva(P, i, "proteccion") || g.tipo !== "estadio" && P.poderes && /^Unown/.test(nom(P, i)) && ladoDe(P, i) >= 0 && jug(P, ladoDe(P, i)).mesa.some(o => poder(P, o, "keep")));
    /* Pasos que las cartas en juego añaden a un ataque. */
    function antesDe(P, j, x, y) { return y && lleva(P, y, "ninja") && banca(P, 1 - j).length ? [{ e: "ninja" }] : []; }
    function despuesDe(P, j, x) { return [...(estadio(P) === "vermilion" && suyo(P, x, "Lt. Surge") ? [{ e: "vermilion" }] : []), ...(lleva(P, x, "caridad") ? [{ e: "caridad" }] : [])]; }
    function alCambiar(P, x) { const n = lleva(P, x, "ninja"); if (n) M.quitar(P, n.uid); for (const J of P.E.js) for (const i of J.mesa) if ((i.efs || []).some(e => e.u === x.uid)) i.efs = i.efs.filter(e => e.u !== x.uid); }
    function entreTurnos(P) {
      for (const [j, J] of P.E.js.entries()) {
        if (J.apartada && J.apartadaHasta <= P.E.turno) { J.mano.push(...J.apartada); delete J.apartada; delete J.apartadaHasta; log(P, `${J.nombre} recupera su mano.`); }
        for (const i of J.mesa) for (const a of (i.armas || []).slice()) { const u = P.idx[a.c].util; if (u === "esp") M.quitar(P, a.uid); if (u === "caridad" && i.dano < M.vidaMax(P, j, i)) { i.armas = i.armas.filter(b => b !== a); if (!i.armas.length) delete i.armas; const D = jug(P, a.de ?? j); D.mano.push(limpia(a)); ev(P, "robo", { j: a.de ?? j, uid: a.uid }); log(P, `${P.idx[a.c].nombre} vuelve a la mano de ${D.nombre}.`); } }
      }
    }

    const hacer = {
      /* --- Entrenadores --- */
      relevo(P, g) { const J = jug(P, g.j); if (!hueco(P, g.j)) return; const [c] = algunas(P, g, J.mano.filter(casa(P, { t: "basica" })), 1, "Elige el básico que pasa al frente"); if (!c) return; const i = limpia(saca(P, g.j, "mano", c.uid)); M.entrar(P, g.j, i); frente(P, g.j, i); },
      acertijo(P, g, s) {
        const j = g.j, R = 1 - j, J = jug(P, j), poke = casa(P, { t: "pokemon" }), l = J.mano.filter(i => s.n === 2 || poke(i) && (s.n === 1 ? P.idx[i.c].largo : P.idx[i.c].ataques.length)); const [i] = algunas(P, g, l, 1, "Elige la carta que pones boca abajo"); if (!i) return; const c = P.idx[i.c]; let ops, bien, titulo;
        if (s.n === 1) { const dif = [...new Set(pokes(P).map(c => c.largo).filter(Boolean))].filter(x => x !== c.largo).sort((a, b) => Math.abs(a - c.largo) - Math.abs(b - c.largo)).slice(0, 9), v = [c.largo, ...senuelos(P, i, dif)].sort((a, b) => a - b); ops = v.map(metros); bien = v.indexOf(c.largo); titulo = `La carta es ${c.nombre}. ¿Cuánto mide?`; }
        else if (s.n === 2) { ops = ["Energía", "Entrenador", "Pokémon"]; bien = casa(P, { t: "energia" })(i) ? 0 : poke(i) ? 2 : 1; titulo = "¿Qué es la carta boca abajo?"; }
        else { const k = c.ataques.length < 2 ? 0 : opcion(P, g, "Elige el ataque que nombras", c.ataques.map(a => a.nombre)), a = c.ataques[k], otros = f => [...new Set(pokes(P).filter(f).map(c => c.nombre))].filter(n => !pokes(P).some(c => c.nombre === n && c.ataques.some(b => b.nombre === a.nombre))); const cerca = otros(o => o.faccion === c.faccion && o.edicion === c.edicion), v = [c.nombre, ...senuelos(P, i, cerca.length > 3 ? cerca : otros(o => o.faccion === c.faccion))].sort(); ops = v; bien = v.indexOf(c.nombre); titulo = `¿Qué Pokémon tiene el ataque ${a.nombre}?`; }
        const u = opcion(P, g, titulo, ops, { j: R, azar: true }), acierta = u === bien, q = acierta ? R : j; ev(P, "ver", { j: R, titulo: acierta ? "Acertaste. La carta era" : `No era ${ops[u]}. La carta era`, cs: [i.c] });
        log(P, `${jug(P, R).nombre} dice «${ops[u]}» y ${acierta ? "acierta" : "falla"}: era ${c.nombre}.`); M.robar(P, q, Math.min(s.q, jug(P, q).mazo.length)); log(P, `${jug(P, q).nombre} roba ${s.q} cartas.`);
      },
      perfume(P, g) { const R = 1 - g.j, l = jug(P, R).mano.filter(casa(P, { t: "basica" })), v = algunas(P, g, l, Math.min(l.length, M.maxMesa(P) - jug(P, R).mesa.length), "Básicos rivales que van a su banca", { libre: true, mal: true }); for (const i of v) { M.entrar(P, R, limpia(saca(P, R, "mano", i.uid))); log(P, `${P.idx[i.c].nombre} va a la banca de ${jug(P, R).nombre}.`); } },
      tratado(P, g) { const R = 1 - g.j, y = jug(P, g.j).nombre, u = opcion(P, g, "Elige una de las dos", ["Cada uno toma un premio", `${y === "Tú" ? "El rival" : y} roba una carta`], { j: R }); if (u === 0) { log(P, "Cada jugador toma uno de sus premios."); /* Los propios: quien los toma es quien los tiene apartados. */ tomaPremio(P, g.j); tomaPremio(P, R); } else M.robar(P, g.j, Math.min(1, jug(P, g.j).mazo.length)); },
      recordar(P, g) { const i = laActiva(P, g.j); i.efs = [...(i.efs || []), { r: "recuerdo", hasta: P.E.turno }]; ev(P, "mejora", { uid: i.uid, n: 0 }); },
      plan(P, g) { const J = jug(P, g.j); if (!hueco(P, g.j)) return; const [c] = algunas(P, g, J.mano, 1, "Elige la carta que va boca abajo a tu banca"); if (!c) return; const i = limpia(saca(P, g.j, "mano", c.uid)); i.tapada = true; M.entrar(P, g.j, i); log(P, `${J.nombre} pone una carta boca abajo en su banca.`); mina(P, i); },
      voltear(P, g) { destapar(P, enMesa(P, g.x)); },
      cambiar_mano(P, g) { hacer.tirar_libre(P, g, {}); M.robar(P, g.j, Math.min(g.pagadas, jug(P, g.j).mazo.length)); },
      tirar_libre(P, g) { const J = jug(P, g.j), v = algunas(P, g, J.mano, J.mano.length, "Elige qué descartas", { libre: true, mal: true }); for (const i of v) { J.cementerio.push(limpia(saca(P, g.j, "mano", i.uid))); ev(P, "descarta", { uid: i.uid, j: g.j }); } g.pagadas = v.length; log(P, `${J.nombre} descarta ${v.length} ${v.length === 1 ? "carta" : "cartas"}.`); },
      apartar(P, g) { const R = jug(P, 1 - g.j); R.apartada = [...(R.apartada || []), ...R.mano.splice(0)]; R.apartadaHasta = P.E.turno + 1; log(P, `${R.nombre} aparta su mano boca abajo hasta el final de su próximo turno.`); },
      refluir(P, g) { const l = jug(P, g.j).mesa.filter(i => (i.energias || []).length).map(i => [i, algunas(P, g, i.energias, i.energias.length, `Energías de ${nom(P, i)} que vuelven a tu mano`, { libre: true })]); for (const [i, v] of l) if (v.length) { soltarEnergias(P, g.j, i, v, "mano"); log(P, `${v.length === 1 ? "Una Energía" : v.length + " Energías"} de ${nom(P, i)} ${v.length === 1 ? "vuelve" : "vuelven"} a la mano.`); } },
      duelo(P, g) {
        const T = ["Piedra", "Papel", "Tijera"]; let a = 0, b = 0, n = 0; do { const t = n ? `Empate a ${T[a].toLowerCase()}. Otra vez` : "Piedra, papel o tijera"; a = opcion(P, g, t, T, { azar: true }); b = opcion(P, g, t, T, { j: 1 - g.j, azar: true }); } while (a === b && ++n < 30); if (a === b) return;
        const w = (a - b + 3) % 3 === 1 ? g.j : 1 - g.j, W = jug(P, w); log(P, `${jug(P, g.j).nombre}: ${T[a].toLowerCase()}. ${jug(P, 1 - g.j).nombre}: ${T[b].toLowerCase()}. Gana ${W.nombre}.`); W.mazo.push(...W.mano.splice(0).map(limpia)); barajar(P.E, W.mazo); M.robar(P, w, Math.min(5, W.mazo.length));
      },
      canje(P, g) { const J = jug(P, g.j), n = J.cementerio.length; J.mazo.push(...J.cementerio.splice(0).map(limpia)); barajar(P.E, J.mazo); M.moler(P, g.j, n); log(P, `${J.nombre} cambia ${n} cartas de su descarte.`); },
      blaine(P, g) { const J = jug(P, g.j); if (!J.blaine || J.blaine.t !== P.E.turno) J.blaine = { t: P.E.turno, u: 0 }; },
      giovanni(P, g) { const i = eligeMesa(P, g, jug(P, g.j).mesa.filter(i => suyo(P, i, "Giovanni")), "Elige quién puede evolucionar este turno"); if (i) i.libreEvo = P.E.turno; },
      deseo(P, g) {
        const J = jug(P, g.j); if (g.premio === undefined) { const k = opcion(P, g, "Elige qué premio miras", J.premios.map((_, k) => `Premio ${k + 1}`)); if (k < 0) return; g.premio = k; ev(P, "ver", { j: g.j, titulo: `Tu premio ${k + 1}`, cs: [J.premios[k].c] }); log(P, `${J.nombre} mira uno de sus premios.`); g.pila.unshift({ e: "deseo" }); return; }
        if (g.trato === undefined) { g.trato = opcion(P, g, `¿Dejas que ${J.nombre === "Tú" ? "el rival" : J.nombre} cambie ese premio por una carta de su mano?`, ["Sí, que lo cambie", "No, que robe una carta"], { j: 1 - g.j }) === 0; g.pila.unshift({ e: "deseo" }); return; }
        if (!g.trato) { log(P, "El cambio se rechaza."); M.robar(P, g.j, Math.min(1, J.mazo.length)); return; } const [c] = algunas(P, g, J.mano, 1, "Elige qué dejas como premio", { mal: true }); if (!c) return;
        const p = J.premios[g.premio]; J.premios[g.premio] = limpia(saca(P, g.j, "mano", c.uid)); J.mano.push(limpia(p)); ev(P, "robo", { j: g.j, uid: p.uid }); log(P, `${J.nombre} cambia el premio por una carta de su mano.`);
      },
      control(P, g) {
        const R = jug(P, 1 - g.j), l = R.cementerio.filter(i => { const c = P.idx[i.c]; return c.tipo === "hechizo" && c.pasos.length && !jugableCarta(P, g.j, i); }), [i] = algunas(P, g, l, 1, "Elige el Entrenador que usas"); if (!i) { log(P, "No hay ningún Entrenador que se pueda usar."); return; } log(P, `${jug(P, g.j).nombre} usa ${P.idx[i.c].nombre} del descarte rival.`); g.pila.unshift(...pasosDe(P, g.j, P.idx[i.c]));
      },
      /* --- Estadios --- */
      recuperar(P, g, s) { const b = casa(P, { t: "energia_basica" }), i = eligeMesa(P, g, jug(P, g.j).mesa.filter(i => suyo(P, i, s.con) && (i.energias || []).some(b)), "Elige de quién vuelve la Energía"); if (!i) return; const v = algunas(P, g, i.energias.filter(b), 1, "Elige la Energía que vuelve a tu mano"); soltarEnergias(P, g.j, i, v, "mano"); log(P, `Una Energía de ${nom(P, i)} vuelve a la mano.`); },
      aroma(P, g, s) { const i = eligeMesa(P, g, jug(P, g.j).mesa.filter(i => suyo(P, i, s.con) && i.est && (i.energias || []).length), "Elige a quién curar"); if (!i) return; soltarEnergias(P, g.j, i, eligeEnergias(P, g, i, 1)); delete i.est; log(P, `${nom(P, i)} se cura de sus estados.`); },
      estrecho(P, g) { const v = [1 - g.j, g.j].filter(k => banca(P, k).length > 4).map(k => [k, eligeMesa(P, g, banca(P, k), "Narrow Gym: elige quién vuelve a tu mano", { j: k, mal: true })]); for (const [k, i] of v) if (i) recoger(P, k, i, "mano"); },
      caos(P, g, s) { if (cara(P)) { g.pila.unshift({ e: "usar", o: s.o }); return; } log(P, `Chaos Gym: ${jug(P, g.j).nombre} no puede jugar ${P.idx[g.carta.c].nombre}.`); g.pila.unshift({ e: "ofrecer" }); },
      ofrecer(P, g) {
        const R = 1 - g.j, c = P.idx[g.carta.c], i = g.carta; if (jugableCarta(P, R, i) || c.tipo === "arma" && !M.portadores(P, R, c).length || c.tipo === "criatura" && !hueco(P, R)) return; if (opcion(P, g, `¿Usas tú ${c.nombre}?`, ["Sí, la uso", "No"], { j: R }) !== 0) return;
        g.dueno = g.j; g.j = R; g.y = (laActiva(P, 1 - R) || {}).uid || 0; log(P, `${jug(P, R).nombre} la usa en su lugar.`); g.pila.unshift({ e: "usar" });
      },
      usar(P, g, s) {
        const c = P.idx[g.carta.c], d = g.dueno ?? g.j; if (c.tipo === "hechizo") { g.pila.unshift(...pasosDe(P, g.j, c)); return; }
        if (c.tipo === "arma") { const l = M.portadores(P, g.j, c), b = s.o ? enMesa(P, s.o) : eligeMesa(P, g, l.map(u => enMesa(P, u)), `Elige a quién unes ${c.nombre}`); if (!b) return; b.armas = [...(b.armas || []), { ...limpia(g.carta), de: d }]; g.carta = null; ev(P, "une", { uid: b.uid }); return; }
        if (c.tipo === "reliquia") { M.ponerEstadio(P, g.j, limpia(g.carta)); g.carta = null; if (c.estadio === "estrecho") g.pila.unshift({ e: "estrecho" }); return; }
        const i = limpia(g.carta); if (d !== g.j) i.de = d; if (M.entrar(P, g.j, i)) { g.carta = null; mina(P, i); }
      },
      vermilion(P, g) { if (opcion(P, g, "Vermilion City Gym: con cara, 10 más de daño; con cruz, 10 a tu Pokémon", ["Lanzar la moneda", "No lanzarla"]) !== 0) return; if (cara(P)) g.mas10 = (g.mas10 || 0) + 10; else g.luego.push({ e: "danar", a: "yo", n: 10, sea: true }); },
      /* --- Cartas unidas --- */
      ninja(P, g) { const R = 1 - g.j, i = eligeMesa(P, g, banca(P, R), "Te atacan. ¿Cambias tu activo?", { j: R, libre: true }); if (i && frente(P, R, i)) g.y = i.uid; },
      caridad(P, g) {
        const x = enMesa(P, g.x), y = enMesa(P, g.y); if (!x || !y || g.fallo || !g.n) return; const Q = M.clonar(P), n = golpear(Q, enMesa(Q, g.x), enMesa(Q, g.y), g.n, { w: g.w !== false, r: g.r !== false, puro: !!g.puro, directo: true, mas: g.mas10 }); if (n < 10) return;
        const t = Math.min(39, Math.floor(n / 10)), k = opcion(P, g, `Charity: el ataque haría ${n}. ¿Cuánto daño haces?`, Array.from({ length: t + 1 }, (_, k) => String(n - k * 10))); g.menos = k * 10;
      },
      repetir(P, g, s) {
        const m = s.s.e === "moneda", u = opcion(P, g, `${m ? s.c ? "Salió cara" : "Salió cruz" : `Salieron ${s.c} ${s.c === 1 ? "cara" : "caras"} y ${s.z} ${s.z === 1 ? "cruz" : "cruces"}`}. ¿Lanzas de nuevo?`, ["Quedármelo", "Lanzar de nuevo"]);
        if (u === 1) { g.repetido = true; g.pila.unshift(s.s); } else HACER[s.s.e](P, g, s.s, [s.c, s.z]);
      },
      /* --- Ataques --- */
      recoger_varios(P, g) { const l = jug(P, g.j).mesa, v = []; for (let k = 0; k < l.length - 1; k++) { const i = eligeMesa(P, g, l.filter(i => !v.includes(i)), "Elige quién vuelve a tu mano", { libre: true, mal: true }); if (!i) break; v.push(i); } for (const i of v) recoger(P, g.j, i, "mano"); },
      contadores(P, g, s) { for (const i of jug(P, 1 - g.j).mesa.slice()) if (i.dano > 0 && !intocable(P, g, i)) herir(P, i, s.n); },
      volcar(P, g) { const y = enMesa(P, g.y); if (!y || intocable(P, g, y)) return; let n = 0; for (const i of jug(P, g.j).mesa) if (i.dano > 0) { const q = Math.min(10, i.dano); i.dano -= q; n += 10; ev(P, "cura", { uid: i.uid, n: q }); } herir(P, y, n); },
      ayuda(P, g) { const i = eligeMesa(P, g, jug(P, 1 - g.j).mesa.filter(i => i.dano > 0 && !intocable(P, g, i)), "Elige a qué Pokémon rival curas"); if (!i) return; const n = Math.ceil(i.dano / 10), k = opcion(P, g, "¿Cuántos contadores quitas? Robas uno por cada uno", Array.from({ length: Math.min(n, 30) + 1 }, (_, k) => String(k))); const q = Math.min(i.dano, k * 10); i.dano -= q; if (q) ev(P, "cura", { uid: i.uid, n: q }); M.robar(P, g.j, Math.min(k, jug(P, g.j).mazo.length)); log(P, `${nom(P, i)} cura ${q} y ${jug(P, g.j).nombre} roba ${k}.`); },
      poner_arriba(P, g, s) { const J = jug(P, g.j), v = algunas(P, g, J.mano, Math.min(s.n, J.mano.length), "Elige qué va encima de tu mazo", { libre: true, mal: true }); for (const i of v) { J.mazo.push(limpia(saca(P, g.j, "mano", i.uid))); ev(P, "descarta", { uid: i.uid, j: g.j }); } g.pagadas = v.length; },
      falsa_caridad(P, g) { const R = jug(P, 1 - g.j), i = R.mazo[R.mazo.length - 1]; if (!i) return; const c = P.idx[i.c], t = casa(P, { t: "entrenador" })(i); ev(P, "ver", { j: g.j, titulo: "La primera carta del mazo rival", cs: [i.c] }); R.mazo.pop(); if (t) { R.cementerio.push(limpia(i)); log(P, `${c.nombre} va al descarte de ${R.nombre}.`); } else { R.mano.push(limpia(i)); ev(P, "robo", { j: 1 - g.j, uid: i.uid }); log(P, `${R.nombre} se queda la carta en su mano.`); } },
      reanimar(P, g) { const b = casa(P, { t: "basica" }), l = [g.j, 1 - g.j].filter(k => hueco(P, k)).flatMap(k => jug(P, k).cementerio.filter(b)), [i] = algunas(P, g, l, 1, "Elige un básico de cualquier descarte"); if (!i) return; const k = jug(P, g.j).cementerio.includes(i) ? g.j : 1 - g.j, c = limpia(saca(P, k, "cementerio", i.uid)); M.entrar(P, k, c); c.dano = Math.floor(P.idx[c.c].vida / 20) * 10; log(P, `${P.idx[c.c].nombre} vuelve a la banca de ${jug(P, k).nombre}.`); },
      amnesia(P, g) { const y = enMesa(P, g.y); if (!y || intocable(P, g, y)) return; const l = ataquesEn(P, y); if (!l.length) return; const q = l[opcion(P, g, "Elige qué ataque no podrá usar", l.map(x => x.a.nombre))]; if (!q) return; y.efs = [...(y.efs || []), { r: "sin_ataque", k: q.k, desde: P.E.turno + 1, hasta: P.E.turno + 1 }]; log(P, `${nom(P, y)} olvida ${q.a.nombre} por un turno.`); },
      copiar(P, g, s) {
        const R = 1 - g.j, sirve = a => !a.x && !/"copiar"/.test(JSON.stringify(a.pasos)) && (!a.si || cumple(P, g, a.si)) && (!a.banca || hueco(P, g.j)), de = i => ataquesEn(P, i).map(x => x.a).filter(sirve); const x = enMesa(P, g.x), u = x && (enMesa(P, g.y) || {}).ultimo, propio = s.a === "debajo" ? (x && x.debajo || []).flatMap(b => P.idx[b.c].ataques) : s.a === "ultimo" ? u && u.a && u.t === P.E.turno - 1 && !x.nueva ? [(P.idx[u.a.split(":")[0]] || { ataques: [] }).ataques[+u.a.split(":")[1]]].filter(Boolean) : [] : null; const y = propio ? null : s.a === "rivales" ? eligeMesa(P, g, jug(P, R).mesa.filter(i => de(i).length), "Elige de quién copias el ataque") : enMesa(P, g.y), l = propio ? propio.filter(sirve) : y ? de(y) : [];
        if (!l.length) { log(P, "No hay ningún ataque que copiar."); return; } const a = l[opcion(P, g, "Elige el ataque que copias", l.map(a => `${a.nombre}${a.cifra ? ": " + a.cifra : ""}`))]; if (!a) return;
        g.n = a.dano; g.a = { coste: a.coste, pide: a.pide || {} }; log(P, `Copia ${a.nombre}.`); g.pila.unshift(...a.pasos.filter(p => s.todo || p.e !== "pagar" || p.libre || p.por));
      },
      /* --- Poderes --- */
      huir(P, g) { const y = enMesa(P, g.y), R = 1 - g.j; if (!y || !y.activa) return; const i = eligeMesa(P, g, banca(P, R), `Flee: ¿quién sustituye a ${nom(P, y)}?`, { j: R, libre: true }); if (!i || !frente(P, R, i)) return; y.efs = [...(y.efs || []), { r: "escudo", hasta: P.E.turno }]; g.y = 0; },
      guardia(P, g, s) { const y = enMesa(P, s.u), k = y ? ladoDe(P, y) : -1; if (k < 0) return; const o = eligeMesa(P, g, jug(P, k).mesa.filter(o => o !== y && !o.activa && poder(P, o, "bench_guard")), `Bench Guard: ¿quién recibe 10 del daño de ${nom(P, y)}?`, { j: k, libre: true }); if (o) { const q = Math.min(10, y.dano); y.dano -= q; ev(P, "cura", { uid: y.uid, n: q }); herir(P, o, q); } },
      disfraz(P, g) {
        const x = enMesa(P, g.x), J = jug(P, g.j); if (!x) return; if (x.como) { desdisfrazar(P, x); return; } const [c] = algunas(P, g, J.mano.filter(casa(P, { t: "evolucion" })), 1, "Elige en qué se convierte"); if (!c) return; x.debajo = [...(x.debajo || []), limpia(saca(P, g.j, "mano", c.uid))]; const antes = nom(P, x); x.como = c.c; x.disf = P.E.turno; ev(P, "une", { uid: x.uid }); log(P, `${antes} se convierte en ${P.idx[c.c].nombre}.`);
      },
    };
    const otra = (J, i) => J.mano.some(q => q !== i), sirve = {
      relevo: (P, j, i) => hueco(P, j) && jug(P, j).mano.some(casa(P, { t: "basica" })), acertijo: (P, j, i, s) => jug(P, j).mano.some(q => q !== i && (s.n === 2 || casa(P, { t: "pokemon" })(q) && (s.n === 1 ? P.idx[q.c].largo : P.idx[q.c].ataques.length))),
      perfume: (P, j) => hueco(P, 1 - j) && jug(P, 1 - j).mano.length > 0, recordar: (P, j) => !!(laActiva(P, j) || {}).debajo, plan: (P, j, i) => hueco(P, j) && otra(jug(P, j), i), cambiar_mano: (P, j, i) => otra(jug(P, j), i), tirar_libre: (P, j, i) => otra(jug(P, j), i),
      refluir: (P, j) => jug(P, j).mesa.some(q => (q.energias || []).length), canje: (P, j) => jug(P, j).cementerio.length > 0, blaine: (P, j) => !jug(P, j).bajo && !(jug(P, j).blaine && jug(P, j).blaine.t === P.E.turno) && jug(P, j).mesa.some(q => suyo(P, q, "Blaine")),
      giovanni: (P, j) => jug(P, j).mesa.some(q => suyo(P, q, "Giovanni") && !libreDeEvolucionar(P, q)), deseo: (P, j) => jug(P, j).premios.length > 0, recuperar: (P, j, i, s) => jug(P, j).mesa.some(q => suyo(P, q, s.con) && (q.energias || []).some(casa(P, { t: "energia_basica" }))),
      aroma: (P, j, i, s) => jug(P, j).mesa.some(q => suyo(P, q, s.con) && q.est && (q.energias || []).length), disfraz: (P, j, i) => !!i.como || i.disf !== P.E.turno && jug(P, j).mano.some(casa(P, { t: "evolucion" })),
    };
    return { opcion, algunas, tomaPremio, hacer, sirve, destapar, desdisfrazar, ataquesEn, pasosDe, impide, caotica, segunda, trasUnir, libreDeEvolucionar, alEvolucionar, mina, guarda, repite, puedeRepetir, protegida, antesDe, despuesDe, alCambiar, entreTurnos };
  }
  const api = { ANTES, PASOS: [...ANTES, ...SOLOS], AJENAS, TEXTO, crear };
  g.Gimnasio = api; if (typeof module === "object") module.exports = api;
})(globalThis);
