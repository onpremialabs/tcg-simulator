"use strict";
/* Pasos y reglas de las cartas que necesitan algo más que los pasos comunes: Neo Genesis a Neo Destiny y las que
   quedaban de Base, Fossil y Team Rocket (Ditto, Buzzap, cartas de premio a la vista, decisiones de los dos jugadores).
   Amplía pasos.js con sus mismas normas: un paso pide todas sus decisiones antes de cambiar nada. Sin DOM. */
(function (g) {
  const ANTES = ["puedes", "llamas", "mas_fin", "arrancar_antes"];
  const SOLOS = ["cada_uno", "uno", "arcade", "voltear_premio", "reto", "involucionar", "digger", "expall", "huevo", "premios_vista", "ver_premios", "rehacer_premios", "ver_premio", "ordenar", "reordenar", "campos", "personalidad", "trampilla", "mente", "buzzap", "convertir", "brote", "mirada", "aullido", "repartir",
    "estadio_basura", "sumergir", "veloz", "relevo_energia", "marcar", "cambia_tipo", "corriente", "llamar", "bomba", "pasar_rival", "canto", "toque", "arrancar", "incinera", "reflejo", "fulminar", "provocar", "besar", "reciclar", "fijar", "cuantas", "control_energia", "quemar", "pintar", "pararrayos", "rayo_marcado", "escapa", "purificar"];
  const nEn = (n, u, v) => `${n} ${n === 1 ? u : v}`, sitio = s => s.z === "basura" ? "su descarte" : s.arriba ? `las ${s.arriba} primeras cartas de su mazo` : "su mazo";
  const QUE = { basica: "Pokémon básico", pokemon: "Pokémon", herramienta: "herramienta", energia_basica: "Energía básica", poke_energia: "Pokémon o Energía básica" };
  const TEXTO = {
    puedes: (s, frase) => `${s.a === "rival" ? "si el rival quiere" : "si quieres"}: ${frase(s.si)}`, llamas: () => "descartas las Energías Fuego que quieras de tus Pokémon", mas_fin: s => `suma ${s.n} de daño al final`, arrancar_antes: () => "antes del daño descarta los Entrenadores unidos al defensor",
    cada_uno: s => `primero el rival y luego tú, cada uno puede tomar ${s.exacto ? `${s.q} cartas (o todas, si tiene menos) de ` : s.q > 1 ? `hasta ${s.q} cartas de ` : "1 carta de "}${sitio(s)}${s.f && QUE[s.f.t] ? ` (${QUE[s.f.t]})` : ""} y ${((s.q > 1 ? ["ponerlas", "barajarlas"] : ["ponerla", "barajarla"])[s.d === "mazo" ? 1 : 0] + { mano: " en su mano", banca: " en su banca", mazo: " en su mazo" }[s.d])}`,
    arcade: () => "muestras las 3 primeras cartas de tu mazo: si 2 o más tienen el mismo nombre, van a tu mano; el resto se baraja", voltear_premio: () => "eliges un premio rival boca abajo y adivinas si es Energía, Entrenador o Pokémon; queda a la vista y, si aciertas, robas 2",
    reto: () => "si el rival acepta, cada uno pone en su banca los básicos de su mazo que quiera; si no, robas 2", involucionar: s => s.a === "rival" ? "eliges un Pokémon rival evolucionado y lanzas una moneda: con cara pierde su última Evolución, que se baraja en su mazo" : s.d === "mano" ? "la última Evolución de un Pokémon tuyo vuelve a tu mano" : "un Pokémon tuyo vuelve a la fase que elijas, descarta sus Evoluciones y se cura de sus estados",
    digger: () => "por turnos, empezando por ti, cada jugador lanza una moneda hasta que salga cruz: el activo de quien la saque recibe 10", huevo: () => "pones en tu banca, de tu mano o de tu mazo, una Evolución de Mysterious Fossil como si fuera un básico", premios_vista: () => "todos los premios quedan boca arriba el resto de la partida",
    ver_premios: () => "miras los premios rivales", rehacer_premios: () => "el rival baraja sus premios en su mazo y aparta otros tantos", ver_premio: () => "miras un premio tuyo", ordenar: s => `miras las ${s.n} primeras cartas ${s.a === "cualquiera" ? "del mazo de cualquier jugador" : "de tu mazo"} y las ordenas como quieras`,
    campos: () => "lanzas una moneda por 1 o 2 Pokémon tuyos que puedan evolucionar: por cada cara buscas una Evolución suya y va a tu mano", personalidad: () => "el rival adivina si una Evolución de tu mano es «Light», «Dark» o ninguna: si acierta roba 3; si falla, robas 3", trampilla: () => "cambias un premio tuyo por la primera carta de tu mazo",
    buzzap: () => "este Pokémon queda KO y se une a otro tuyo como 2 Energías del tipo que elijas", convertir: () => "una Energía básica de un Pokémon tuyo vale como otro tipo hasta el final del turno", mirada: () => "un Pokémon de la banca rival pierde su Poder este turno",
    aullido: () => "botas 5 cartas de tu mazo y unes las Energías Fuego que salgan a tus Pokémon Fuego", estadio_basura: () => "pones en juego un Estadio de tu descarte", sumergir: () => "este Pokémon es de Agua hasta el final del turno", veloz: () => "los ataques no hacen nada a tus Pokémon con «Unown» en el próximo turno rival",
    relevo_energia: () => "pasas sus Energías Planta a un Pokémon Planta de tu banca y cambias con él", marcar: () => "si el defensor no lleva marca Char, se la pones: tras cada turno, una cruz le hace 20 de daño", cambia_tipo: s => s.q === "debil" ? "si el defensor tiene debilidad, puedes cambiarla por otro tipo" : "la resistencia de este Pokémon pasa a ser del tipo que elijas",
    corriente: s => `eliges un tipo: ${s.n} de daño a cada Pokémon rival con Energía de ese tipo`, llamar: () => "pones en la banca rival un básico de su mano y pasa a ser el defensor", bomba: () => "repartes todas sus Energías entre tu banca; sin banca, se descartan", pasar_rival: s => `pasas una Energía${s.f && s.f.t ? " básica" : ""} del defensor a un Pokémon de la banca rival`,
    canto: s => s.l ? `evolucionas desde tu mazo a los ${s.l.join(" y ")} que quieras` : "primero el rival y luego tú, cada uno puede evolucionar un Pokémon suyo desde su mazo", toque: () => "cambias con uno de tu banca, que no puede quedar en ningún estado mientras siga activo",
    arrancar: s => s.z === "elige" ? "un Entrenador unido a un Pokémon rival se baraja en su mazo" : "se descartan todos los Entrenadores unidos a los Pokémon rivales", incinera: () => "muestra la primera carta del mazo rival: si es Entrenador, se descarta", reflejo: () => "si atacaron a este Pokémon en el último turno, el defensor sufre el mismo resultado",
    fulminar: () => "el defensor queda KO", provocar: s => s.a === "yo" ? "el rival pone en tu banca los básicos de tu mano que quiera" : "pones en la banca rival los básicos de su mano que quieras", besar: () => "una Energía especial de un Pokémon rival se baraja en su mazo", reciclar: () => "barajas en tu mazo las Energías Agua de tu descarte",
    fijar: s => `${s.n} de daño a un Pokémon rival sin debilidad ni resistencia; si tiene Poder, lo pierde hasta el final del próximo turno rival`,
  };
  Object.assign(TEXTO, {
    cuantas: s => `${s.a === "rival" ? "el rival roba" : "robas"} hasta 5 cartas`, control_energia: () => "pasas una Energía básica de un Pokémon rival a otro", quemar: () => "el defensor queda quemado: tras cada turno, una cruz le hace 20 de daño",
    pintar: () => "eliges el tipo que pasa a tener el defensor", pararrayos: () => "pones una marca de pararrayos en un Pokémon rival", rayo_marcado: () => "20 de daño a cada Pokémon rival marcado en la banca", escapa: () => "con cara, se baraja en el mazo", purificar: () => "descarta una de sus Energías",
  });
  const EFECTO = { resiste: () => "no cae por ataques: queda con 10 HP", pilar: () => "evita el daño de los ataques a tu banca mientras siga activo", espejo: () => "evita con una cara cada daño de un ataque y hace 20 al atacante", secrecion: () => "envenena al activo rival y hace 10 a cada Pokémon de su banca si un ataque lo daña",
    lazo: () => "deja KO al Pokémon que lo deje KO", amarrado: () => "no puede retirarse ni cambiarse por ningún efecto", no_evoluciona: () => "no puede evolucionar jugando cartas", persecucion: () => "recibe 10 de daño si intenta retirarse", veneno_unir: () => "queda envenenado si le unen una Energía", retiro_caro: n => `paga ${n} más para retirarse`, caras_seguras: () => "convierte en cara toda cruz de ese ataque" };
  const COND = { evolucionado: () => "algún Pokémon evolucionó este turno", vara: () => "el defensor tiene la marca de pararrayos", oscuro: () => "el defensor es Oscuridad o lleva «Dark» en el nombre", bebe: () => "el defensor es un Pokémon bebé", sigo: () => "este Pokémon sigue en pie", banca_libre: () => "hay sitio en tu banca", cancion: () => "el defensor está dormido y recibió Night Eyes en tu turno anterior" };
  const POR = { tipos_basicas: () => "por cada tipo de Energía básica que lleve" };

  function crear(K) {
    const { M, Y, jug, carta, ev, log, barajar, limpia, base, laActiva, nom, ladoDe, enMesa, llevaEf, poder, algun, estadio, elige, eligeMesa, eligeVarias, unidades, cuenta, da, soltarEnergias, unir, saca, casa, hueco, banca, frente, herir, golpear, cara, intocable, recoger, estado, HACER } = K, { opcion, algunas } = Y;
    const mal = i => !!(i.est && i.est.s), raso = (P, i) => P.idx[i.como || i.c], conPoder = (c, k) => c.poderes.some(p => p.k === k);
    const huecos = (P, j) => M.maxMesa(P) - jug(P, j).mesa.length, tipos = P => P.juego.facciones.filter(f => f.id !== "incoloro");
    const pide = (P, g, titulo, j = g.j) => opcion(P, g, titulo, ["Sí", "No"], { j }) === 0;
    const eligeTipo = (P, g, titulo, l = tipos(P)) => { const k = opcion(P, g, titulo, l.map(f => f.nombre)); return k < 0 ? "" : l[k].id; };
    const agrega = (i, ...e) => { i.efs = [...(i.efs || []), ...e]; };
    /* ¿Un efecto que depende de quien lo puso sigue en pie? */
    const vigente = (P, i, r) => llevaEf(i, r).some(e => !e.mientras || (laActiva(P, 1 - ladoDe(P, i)) || {}).uid === e.u);
    const roba = (P, j, n) => M.robar(P, j, Math.min(n, jug(P, j).mazo.length));
    /* Allergic Pollen: ni ataques ni Poderes tocan los descartes. */
    const polen = (P, g) => (g.tipo === "ataque" || g.tipo === "poder") && P.poderes && P.E.js.some((_, k) => algun(P, k, "allergic_pollen"));
    const viento = P => P.poderes && P.E.js.some(J => J.mesa.some(i => i.activa && poder(P, i, "miraculous_wind")));
    /* Lo que hace una Energía especial, salvo que Miraculous Wind la apague. */
    const NADA = {}, espec = (P, e) => P.idx[e.c].da && viento(P) ? NADA : P.idx[e.c];
    const legendario = (P, g, i) => !!g && g.tipo === "carta" && !!i && !!i.activa && !!poder(P, i, "legendary_body");
    const sujeta = (P, x) => vigente(P, x, "amarrado") || legendario(P, P.E.guion, x);

    /* --- Ditto: la misma carta que el defensor --- */
    const ditto = (P, i) => conPoder(P.idx[i.c], "transform");
    function copia(P, i) {
      if (!ditto(P, i) || mal(i) || llevaEf(i, "sin_poder").length || P.E.sinPoderes >= P.E.turno) return null; const j = ladoDe(P, i); if (j < 0) return null;
      if (P.E.js.some(J => J.mesa.some(o => o !== i && !o.tapada && conPoder(raso(P, o), "toxic_gas") && !mal(o)))) return null;
      const y = P.E.js[1 - j].mesa.find(o => o.activa); if (!y || y.tapada) return null; const c = raso(P, y); return c.id === "?" || conPoder(c, "transform") ? null : { ...c, poderes: P.idx[i.c].poderes };
    }
    /* Si acaba de caer el rival, Ditto aguarda al siguiente antes de medir su vida. */
    const aguarda = (P, j, i) => !!P.transforma && i.activa && ditto(P, i) && !laActiva(P, 1 - j) && jug(P, 1 - j).mesa.length > 0 && !mal(i) && i.dano < 200;

    /* --- Quitar evoluciones --- */
    /* Deja a i en la carta número n de las que tiene debajo; las de encima van a la zona d. */
    function involucionar(P, i, n, d) {
      const j = ladoDe(P, i), J = jug(P, j); Y.desdisfrazar(P, i); const l = [...(i.debajo || []), limpia(i)], b = l[n], fuera = l.slice(n + 1), viejo = nom(P, i); if (!b || !fuera.length) return i;
      const v = Object.assign(base(b.uid, b.c), { energias: i.energias, dano: i.dano, activa: i.activa, agotada: i.agotada, mareo: i.mareo, nueva: true, ...(n ? { debajo: l.slice(0, n) } : {}), ...(i.armas ? { armas: i.armas } : {}), ...(i.char ? { char: true } : {}), ...(i.de !== undefined ? { de: i.de } : {}) });
      J.mesa[J.mesa.indexOf(i)] = v; jug(P, i.de ?? j)[d].push(...fuera); if (d === "mazo") barajar(P.E, jug(P, i.de ?? j).mazo); ev(P, "evoluciona", { uid: v.uid, de: i.uid, j }); log(P, `${viejo} vuelve a ser ${nom(P, v)}.`); const G = P.E.guion; if (G) { if (G.x === i.uid) G.x = v.uid; if (G.y === i.uid) G.y = v.uid; } return v;
    }
    const evoluciona = (P, k, i, c) => { const G = P.E.guion, n = limpia(saca(P, k, "mazo", c.uid)); M.evolucionar(P, k, i, n); if (G) { if (G.x === i.uid) G.x = n.uid; if (G.y === i.uid) G.y = n.uid; } log(P, `${P.idx[i.c].nombre} evoluciona a ${nom(P, n)}.`); };

    /* --- Ganchos --- */
    const mentes = (P, j) => P.poderes ? jug(P, j).mesa.filter(i => poder(P, i, "mind_games")).length : 0;
    /* Lo que ocurre al unir una Energía y necesita monedas o decisiones. */
    function alUnir(P, j, i, e, deMano) {
      if (!P.poderes || M.vidaDe(P, j, i) <= 0) return []; const l = [];
      if (deMano && poder(P, i, "pure_body") && da(P, i, e, "agua")) l.push({ e: "purificar", u: i.uid }); if (poder(P, i, "energy_evolution")) l.push({ e: "moneda", si: [{ e: "brote", u: i.uid, en: e.uid }] }); if (deMano && poder(P, i, "lightning_burst") && da(P, i, e, "rayo") && banca(P, 1 - j).length) l.push({ e: "atrapar", quien: "rival" }); return l;
    }
    function plato(P, i) { if (!P.poderes || i.activa || i.tapada) return; for (const J of P.E.js) for (const o of J.mesa) if (o.activa && poder(P, o, "hot_plate")) { log(P, `Hot Plate quema a ${nom(P, i)}.`); herir(P, i, 10); } }
    /* Magcargo pasa a la banca y le deja una Energía Fuego a quien lo releva. */
    function relevo(P, x, i, magma) { if (!magma) return; const e = (x.energias || []).filter(e => da(P, x, e, "fuego")).sort((a, b) => (P.idx[a.c].da ? 1 : 0) - (P.idx[b.c].da ? 1 : 0))[0]; if (!e) return; x.energias = x.energias.filter(o => o !== e); unir(P, ladoDe(P, i), i, e); log(P, `Magma Pool: ${nom(P, i)} recibe una Energía Fuego.`); }
    const extraUnown = (P, j, x, a) => {
      if (!P.poderes || a.nombre !== "Hidden Power" || !/^Unown/.test(nom(P, x))) return []; const l = [], m = jug(P, j).mesa, ira = Math.max(0, ...m.filter(i => poder(P, i, "anger")).map(i => Math.ceil(i.dano / 10)));
      if (ira) l.push({ e: "mas", n: 10 * ira }); if (poder(P, x, "perform") && x.golpe && x.golpe.activo && x.golpe.t === P.E.turno - 1) l.push({ e: "mas", n: x.golpe.n }); if (m.some(i => poder(P, i, "xxxxx"))) l.push({ e: "monedas", hasta: true, mas: 10 }); return l;
    };
    /* Al terminar un ataque, antes de retirar a los caídos. Devuelve el paso que falte por decidir. */
    function alCaer(P, g) {
      if (g.tipo !== "ataque") return null; const R = 1 - g.j, caidos = jug(P, R).mesa.filter(i => M.vidaDe(P, R, i) <= 0 && !aguarda(P, R, i)); if (!caidos.length) return null;
      for (const y of caidos) if (!(g.caidos || []).includes(y.uid)) { g.caidos = [...(g.caidos || []), y.uid]; const x = enMesa(P, g.x); if (!x) continue;
        if (llevaEf(y, "lazo").length) { x.muere = true; log(P, `${nom(P, y)} arrastra consigo a ${nom(P, x)}.`); }
        if (poder(P, y, "final_beam") && cara(P)) { log(P, `Final Beam de ${nom(P, y)}.`); golpear(P, y, x, 20 * cuenta(P, y, "agua")); } }
      const y = caidos.find(i => i.activa), b = casa(P, { t: "energia_basica" }); if (!y || !(y.energias || []).some(b)) return null; const o = jug(P, R).mesa.find(o => !caidos.includes(o) && !(g.exp || []).includes(o.uid) && (o.armas || []).some(a => P.idx[a.c].util === "expall")); if (!o) return null; g.exp = [...(g.exp || []), o.uid]; return { e: "expall", u: o.uid, de: y.uid };
    }
    const sinHerramientas = P => { if (P.poderes) for (const J of P.E.js) for (const i of J.mesa) if (i.activa && i.armas && poder(P, i, "legendary_body")) for (const a of i.armas.slice()) M.quitar(P, a.uid); };
    function tentar(P, R, x) { /* El activo x intenta retirarse. */ const y = laActiva(P, R); if (y && poder(P, y, "chase") && cara(P)) { log(P, `${nom(P, y)} persigue a ${nom(P, x)}.`); golpear(P, y, x, 10); } const n = llevaEf(x, "persecucion").length; if (n) herir(P, x, 10 * n); return M.vidaDe(P, 1 - R, x) > 0; }

    function cumple(P, g, c) {
      const x = enMesa(P, g.x), y = enMesa(P, g.y);
      return { evolucionado: () => P.E.evo === P.E.turno, vara: () => !!y && !!y.vara, oscuro: () => !!y && (carta(P, y).faccion === "oscuridad" || /Dark/.test(nom(P, y))), bebe: () => !!y && !!carta(P, y).bebe, banca_libre: () => hueco(P, g.j), sigo: () => !!x && M.vidaDe(P, g.j, x) > 0, cancion: () => !!y && !!y.est && y.est.s === "dormido" && !!g.previo && g.previo.n === "Night Eyes" && g.previo.t === P.E.turno - 2 }[c.k]?.() || false;
    }
    const veces = (P, g, p) => { const x = enMesa(P, g.x); return p.k === "tipos_basicas" && x ? new Set((x.energias || []).filter(casa(P, { t: "energia_basica" })).map(e => P.idx[e.c].faccion)).size : 0; };
    const claseDe = (P, i) => { const c = P.idx[i.c]; return c.tipo === "recurso" ? 0 : casa(P, { t: "pokemon" })(i) ? 2 : 1; };
    const aBanca = (P, k, c, x = {}) => { const i = Object.assign(limpia(c), x); M.entrar(P, k, i); log(P, `${P.idx[i.c].nombre} va a la banca de ${jug(P, k).nombre}.`); return i; };
    const deLinea = (P, c, n) => { for (let q = 0; c && c.evolucionaDe && q < 4; q++) { c = P.idx[c.evolucionaDe]; if (c && c.nombre === n) return true; } return false; };
    const sabeEvolucionar = (P, n) => { const m = P.lineas ||= new Set(Object.values(P.idx).filter(c => c.evolucionaDe && P.idx[c.evolucionaDe]).map(c => P.idx[c.evolucionaDe].nombre)); return m.has(n); };
    const fosiles = P => i => { const c = P.idx[i.c]; return c.tipo === "criatura" && !!c.evolucionaDe && !!P.idx[c.evolucionaDe] && P.idx[c.evolucionaDe].nombre === "Mysterious Fossil"; };
    const armasDe = (P, j) => jug(P, j).mesa.flatMap(i => (i.armas || []).map(a => ({ i, a })));
    function sueltaArma(P, j, i, a, d) { i.armas = i.armas.filter(b => b !== a); if (!i.armas.length) delete i.armas; const D = jug(P, a.de ?? j); D[d].push(limpia(a)); if (d === "mazo") barajar(P.E, D.mazo); ev(P, "muere", { uid: a.uid, j }); log(P, `${P.idx[a.c].nombre} ${d === "mazo" ? "se baraja en el mazo de" : "va al descarte de"} ${D.nombre}.`); }

    const hacer = {
      /* --- Decisiones generales --- */
      puedes(P, g, s) { g.pila.unshift(...((pide(P, g, s.txt, s.a === "rival" ? 1 - g.j : g.j) ? s.si : s.no) || [])); }, mas_fin(P, g, s) { g.mas10 = (g.mas10 || 0) + s.n; },
      cada_uno(P, g, s) { g.pila.unshift({ ...s, e: "uno", a: "rival" }, { ...s, e: "uno", a: "yo" }); },
      uno(P, g, s) {
        const k = s.a === "rival" ? 1 - g.j : g.j, J = jug(P, k), bas = s.z === "basura"; if (bas && s.d === "mano" && estadio(P) === "torre") { log(P, "Pokémon Tower deja las cartas en el descarte."); return; } if (bas && polen(P, g)) { log(P, "Allergic Pollen protege los descartes."); return; } const l = (bas ? J.cementerio : s.arriba ? J.mazo.slice(-s.arriba) : J.mazo).filter(casa(P, s.f)); let q = Math.min(s.q || 1, Math.max(1, l.length)); if (s.d === "banca") q = Math.min(q, huecos(P, k)); if (q <= 0) return;
        const v = s.exacto ? !l.length || !pide(P, g, `¿Barajas ${nEn(Math.min(s.q, l.length), "carta", "cartas")} de tu descarte en tu mazo?`, k) ? [] : l.length <= s.q ? l : algunas(P, g, l, s.q, "Elige qué vuelve al mazo", { j: k }) : algunas(P, g, l, q, `Elige ${bas ? "de tu descarte" : "de tu mazo"}`, { libre: true, j: k });
        for (const i of v) { const c = limpia(saca(P, k, bas ? "cementerio" : "mazo", i.uid)); if (s.d === "banca") aBanca(P, k, c); else { J[s.d].push(c); if (s.d === "mano") ev(P, "robo", { j: k, uid: c.uid }); log(P, `${J.nombre} ${s.d === "mano" ? "toma" : "devuelve al mazo"} ${P.idx[c.c].nombre}.`); } } if (!bas || s.d === "mazo" && v.length) barajar(P.E, J.mazo);
      },
      /* --- Entrenadores --- */
      arcade(P, g) { const J = jug(P, g.j); barajar(P.E, J.mazo); const l = J.mazo.slice(-3).reverse(), n = i => P.idx[i.c].nombre, v = l.filter(i => l.filter(o => n(o) === n(i)).length > 1); for (const k of [g.j, 1 - g.j]) ev(P, "ver", { j: k, titulo: v.length ? `Arcade Game: ${n(v[0])} se repite` : "Arcade Game: ninguna se repite", cs: l.map(i => i.c) }); log(P, `Salen ${l.map(n).join(", ")}.`); for (const i of v) { J.mano.push(limpia(saca(P, g.j, "mazo", i.uid))); ev(P, "robo", { j: g.j, uid: i.uid }); } barajar(P.E, J.mazo); },
      voltear_premio(P, g) {
        const R = jug(P, 1 - g.j), l = R.premios.map((p, k) => [p, k]).filter(([p]) => !M.premioVisto(P, p)); if (!l.length) return; const k = opcion(P, g, "Elige un premio rival", l.map(([, k]) => `Premio ${k + 1}`), { azar: true }), T = ["Energía", "Entrenador", "Pokémon"], u = opcion(P, g, "¿Qué es ese premio?", T, { azar: true }); if (k < 0 || u < 0) return;
        const q = l[k][1], p = R.premios[q] = { ...R.premios[q], visto: true }, bien = claseDe(P, p) === u; for (const j of [0, 1]) ev(P, "ver", { j, titulo: bien ? "Acertó. El premio es" : `No era ${T[u]}. El premio es`, cs: [p.c] }); log(P, `${jug(P, g.j).nombre} dice «${T[u]}»: el premio es ${P.idx[p.c].nombre}.`); if (bien) roba(P, g.j, 2);
      },
      reto(P, g) {
        const R = 1 - g.j, js = [g.j, R]; if (js.every(k => huecos(P, k) <= 0) || !pide(P, g, "¿Aceptas el desafío? Cada uno llena su banca", R)) { log(P, "No hay desafío."); return roba(P, g.j, 2); } log(P, `${jug(P, R).nombre} acepta el desafío.`.replace("Tú acepta", "Aceptas")); g.pila.unshift({ e: "reto_2" });
      },
      reto_2(P, g) { const js = [g.j, 1 - g.j], v = js.map(k => { const l = jug(P, k).mazo.filter(casa(P, { t: "basica" })), q = Math.min(huecos(P, k), Math.max(1, l.length)); return q > 0 ? algunas(P, g, l, q, "Básicos que van boca abajo a tu banca", { libre: true, j: k }) : []; }); js.forEach((k, n) => { for (const i of v[n]) aBanca(P, k, saca(P, k, "mazo", i.uid)); barajar(P.E, jug(P, k).mazo); }); },
      involucionar(P, g, s) {
        if (s.a === "cualquiera") { const l = P.E.js.flatMap(J => J.mesa).filter(i => (i.debajo || []).length && !intocable(P, g, i)), o = eligeMesa(P, g, l, "Elige qué Pokémon pierde su Evolución"); if (o) involucionar(P, o, o.debajo.filter(b => b.c !== o.como).length - 1, "mano"); return; }
        const k = s.a === "rival" ? 1 - g.j : g.j, i = eligeMesa(P, g, jug(P, k).mesa.filter(i => (i.debajo || []).length && !intocable(P, g, i)), "Elige qué Pokémon pierde su Evolución", { mal: k === g.j }); if (!i) return; const l = i.debajo.filter(b => b.c !== i.como), n = l.length - 1;
        if (s.a === "rival") { if (cara(P)) involucionar(P, i, n, "mazo"); return; } const q = s.d === "mano" || n < 1 ? n : opcion(P, g, "¿Hasta qué fase vuelve?", l.map(b => P.idx[b.c].nombre)); if (q >= 0) involucionar(P, i, q, s.d === "mano" ? "mano" : "cementerio");
      },
      digger(P, g) { for (let k = g.j, n = 0; n < 60; n++, k = 1 - k) if (!cara(P)) { const i = laActiva(P, k); log(P, `La cruz le toca a ${jug(P, k).nombre}.`); if (i && !intocable(P, g, i)) herir(P, i, 10); return; } },
      expall(P, g, s) { const y = enMesa(P, s.de), o = enMesa(P, s.u), k = 1 - g.j; if (!y || !o) return; const a = (o.armas || []).find(a => P.idx[a.c].util === "expall"), [e] = algunas(P, g, y.energias.filter(casa(P, { t: "energia_basica" })), 1, `EXP.ALL: Energía de ${nom(P, y)} para ${nom(P, o)}`, { j: k, libre: true }); if (!e || !a) return; y.energias = y.energias.filter(q => q.uid !== e.uid); unir(P, k, o, e); M.quitar(P, a.uid); log(P, `${nom(P, o)} recoge una Energía de ${nom(P, y)}.`); },
      huevo(P, g) { const J = jug(P, g.j), f = fosiles(P); if (!hueco(P, g.j)) return; const mano = J.mano.some(f) && opcion(P, g, "¿De dónde sale el fósil?", ["Del mazo", "De la mano"]) === 1, z = mano ? "mano" : "mazo", [c] = algunas(P, g, J[z].filter(f), 1, "Elige el Pokémon", { libre: !mano }); if (c) { const i = aBanca(P, g.j, saca(P, g.j, z, c.uid), { basico: true }); if (mano) Y.mina(P, i); } if (!mano) barajar(P.E, J.mazo); },
      premios_vista(P) { P.E.premiosVista = true; log(P, "Todos los premios quedan boca arriba."); },
      ver_premios(P, g) { const R = jug(P, 1 - g.j); ev(P, "ver", { j: g.j, titulo: "Premios de " + R.nombre, cs: R.premios.map(i => i.c) }); log(P, `${jug(P, g.j).nombre} mira los premios de ${R.nombre}.`); },
      rehacer_premios(P, g) { const R = jug(P, 1 - g.j), n = R.premios.length; R.mazo.push(...R.premios.splice(0).map(limpia)); barajar(P.E, R.mazo); R.premios.push(...R.mazo.splice(-n).map(limpia)); log(P, `${R.nombre} baraja sus premios y aparta ${n} nuevos.`); },
      ver_premio(P, g) { const J = jug(P, g.j), k = opcion(P, g, "Elige qué premio miras", J.premios.map((_, k) => `Premio ${k + 1}`)); if (k < 0) return; ev(P, "ver", { j: g.j, titulo: `Tu premio ${k + 1}`, cs: [J.premios[k].c] }); log(P, `${J.nombre} mira uno de sus premios.`); },
      ordenar(P, g, s) { const k = s.a === "cualquiera" && opcion(P, g, "¿Qué mazo miras?", ["Tu mazo", "El mazo rival"]) === 1 ? 1 - g.j : g.j; ev(P, "ver", { j: g.j, titulo: "Próximas cartas de " + jug(P, k).nombre, cs: jug(P, k).mazo.slice(-s.n).reverse().map(i => i.c) }); g.pila.unshift({ e: "reordenar", k, n: s.n }); },
      reordenar(P, g, s) { const Z = jug(P, s.k).mazo, l = Z.slice(-s.n).reverse(), v = l.length > 1 ? algunas(P, g, l, l.length - 1, "Elige cuál se roba antes", { libre: true, mal: s.k !== g.j }) : []; Z.splice(-l.length, l.length, ...[...v, ...l.filter(i => !v.includes(i))].reverse()); log(P, `${jug(P, g.j).nombre} ordena ${nEn(l.length, "carta", "cartas")} de un mazo.`); },
      campos(P, g) {
        const l = jug(P, g.j).mesa.filter(i => !carta(P, i).bebe && !i.tapada && sabeEvolucionar(P, nom(P, i))), a = eligeMesa(P, g, l, "Elige un Pokémon que pueda evolucionar"); if (!a) return; const b = l.length > 1 ? eligeMesa(P, g, l.filter(i => i !== a), "Elige otro si quieres", { libre: true }) : null;
        g.pila.unshift(...[a, b].filter(Boolean).filter(() => cara(P)).map(i => ({ e: "buscar", f: { t: "evolucion", linea: nom(P, i) }, q: 1, d: "mano" })));
      },
      personalidad(P, g) {
        const J = jug(P, g.j), R = 1 - g.j, [i] = algunas(P, g, J.mano.filter(casa(P, { t: "evolucion" })), 1, "Elige la Evolución que pones boca abajo"); if (!i) return; const T = ["Light", "Dark", "Ninguna de las dos"], n = P.idx[i.c].nombre, u = opcion(P, g, "¿Qué lleva en el nombre la carta boca abajo?", T, { j: R, azar: true }), bien = u === (/Light/.test(n) ? 0 : /Dark/.test(n) ? 1 : 2);
        for (const j of [0, 1]) ev(P, "ver", { j, titulo: bien ? "Acertó. La carta era" : `No era «${T[u]}». La carta era`, cs: [i.c] }); log(P, `${jug(P, R).nombre} dice «${T[u]}» y ${bien ? "acierta" : "falla"}: era ${n}.`); const w = bien ? R : g.j; roba(P, w, 3); log(P, `${jug(P, w).nombre} roba 3 cartas.`);
      },
      /* --- Promos --- */
      cuantas(P, g, s) { const k = s.a === "rival" ? 1 - g.j : g.j, n = opcion(P, g, "¿Cuántas cartas robas?", ["Ninguna", "1", "2", "3", "4", "5"], { j: k }); if (n > 0) { roba(P, k, n); log(P, `${jug(P, k).nombre} roba ${n}.`); } },
      control_energia(P, g) {
        const R = 1 - g.j, m = jug(P, R).mesa, b = casa(P, { t: "energia_basica" }); if (m.length < 2) return; const i = eligeMesa(P, g, m.filter(i => (i.energias || []).some(b) && !intocable(P, g, i)), "Elige de quién sale la Energía", { mal: true }); if (!i) return;
        const [e] = algunas(P, g, i.energias.filter(b), 1, "Elige la Energía"), d = e && eligeMesa(P, g, m.filter(o => o !== i && !intocable(P, g, o) && !llevaEf(o, "sin_energia").length), "Elige quién la recibe", { mal: true }); if (!d) return; i.energias = i.energias.filter(o => o !== e); unir(P, R, d, e); log(P, `${P.idx[e.c].nombre} pasa a ${nom(P, d)}.`);
      },
      quemar(P, g) { const y = enMesa(P, g.y); if (y && !intocable(P, g, y) && M.vidaDe(P, 1 - g.j, y) > 0) { y.quema = true; log(P, `${nom(P, y)} queda quemado.`); } },
      pintar(P, g) { const y = enMesa(P, g.y); if (!y || intocable(P, g, y)) return; const f = eligeTipo(P, g, "Elige el tipo del defensor"); if (f) { y.fac = f; delete y.facT; log(P, `${nom(P, y)} cambia de tipo.`); } },
      pararrayos(P, g) { const i = eligeMesa(P, g, jug(P, 1 - g.j).mesa.filter(i => !i.vara && !intocable(P, g, i)), "Elige quién recibe la marca"); if (i) { i.vara = true; log(P, `${nom(P, i)} queda marcado con Lightning Rod.`); } },
      rayo_marcado(P, g) { const x = enMesa(P, g.x); if (x) for (const i of banca(P, 1 - g.j).filter(i => i.vara && !intocable(P, g, i))) golpear(P, x, i, 20); },
      escapa(P, g) { const R = 1 - g.j, y = enMesa(P, g.y); if (!y || !poder(P, y, "bolt") || M.vidaDe(P, R, y) <= 0 || !cara(P)) return; log(P, `${nom(P, y)} escapa con Bolt.`); recoger(P, R, y, "mazo"); },
      purificar(P, g, s) { const i = enMesa(P, s.u); if (!i || !(i.energias || []).length) return; const [e] = algunas(P, g, i.energias, 1, "Pure Body: elige la Energía que descartas", { mal: true }); if (e) soltarEnergias(P, g.j, i, [e]); },
      /* --- Poderes --- */
      mente(P, g, s) {
        const R = 1 - g.j, c = P.idx[g.carta.c]; if (pide(P, g, `Mind Games: ¿lanzas para anular ${c.nombre}?`, R) && cara(P)) { jug(P, g.j).mazo.push(limpia(g.carta)); g.carta = null; g.pila = []; log(P, `${c.nombre} no hace nada y vuelve encima del mazo.`); return; }
        g.pila.unshift(s.q > 1 ? { ...s, q: s.q - 1 } : Y.caotica(P, c) ? { e: "caos", o: s.o } : { e: "usar", o: s.o });
      },
      trampilla(P, g) { const J = jug(P, g.j); if (!J.mazo.length) return; const k = opcion(P, g, "Elige qué premio cambias", J.premios.map((p, k) => `Premio ${k + 1}${M.premioVisto(P, p) ? ": " + P.idx[p.c].nombre : ""}`)); if (k < 0) return; const p = J.premios[k]; J.premios[k] = limpia(J.mazo.pop()); J.mazo.push(limpia(p)); log(P, `${J.nombre} cambia un premio por la primera carta de su mazo.`); },
      buzzap(P, g) {
        const x = enMesa(P, g.x), J = jug(P, g.j); if (!x) return; const f = eligeTipo(P, g, "¿Qué Energía dará?", P.juego.facciones), b = eligeMesa(P, g, J.mesa.filter(i => i !== x && !llevaEf(i, "sin_energia").length), "Elige a quién se une"); if (!f || !b) return;
        const c = P.idx[x.c]; J.mesa.splice(J.mesa.indexOf(x), 1); M.soltar(P, g.j, x); J.cementerio.push(...M.restos(x).slice(1)); ev(P, "muere", { uid: x.uid, j: g.j }); Y.tomaPremio(P, 1 - g.j); b.energias = [...(b.energias || []), { uid: x.uid, c: x.c, da: [f, f] }]; ev(P, "une", { uid: b.uid }); log(P, `${c.nombre} estalla y da 2 Energías ${tiposNombre(P, f)} a ${nom(P, b)}.`);
      },
      convertir(P, g) { const b = casa(P, { t: "energia_basica" }), i = eligeMesa(P, g, jug(P, g.j).mesa.filter(i => (i.energias || []).some(b)), "Elige quién lleva la Energía"); if (!i) return; const [e] = algunas(P, g, i.energias.filter(b), 1, "Elige la Energía"), f = eligeTipo(P, g, "¿Qué tipo será?", P.juego.facciones); if (!e || !f) return; i.energias = i.energias.map(q => q.uid === e.uid ? { ...q, conv: { f, t: P.E.turno, u: g.x } } : q); log(P, `Una Energía de ${nom(P, i)} vale como ${tiposNombre(P, f)} este turno.`); },
      brote(P, g, s) { const i = enMesa(P, s.u), J = jug(P, g.j), e = i && (i.energias || []).find(e => e.uid === s.en); if (!e) return; const [c] = algunas(P, g, J.mazo.filter(casa(P, { t: "evolucion", de: nom(P, i) })).filter(c => da(P, i, e, P.idx[c.c].faccion)), 1, "Elige en qué evoluciona", { libre: true }); if (c) evoluciona(P, g.j, i, c); barajar(P.E, J.mazo); },
      mirada(P, g) { const i = eligeMesa(P, g, banca(P, 1 - g.j).filter(i => carta(P, i).poderes.length && !i.tapada), "Elige qué Poder se apaga"); if (i) { agrega(i, { r: "sin_poder", hasta: P.E.turno, enBanca: true }); log(P, `${nom(P, i)} pierde su Poder este turno.`); } },
      aullido(P, g) { const J = jug(P, g.j), q = M.moler(P, g.j, 5), us = J.cementerio.slice(-q).filter(casa(P, { t: "energia", f: "fuego" })).map(i => i.uid); log(P, `${J.nombre} bota ${q} de su mazo.`); if (q && us.length && !polen(P, g)) g.pila.unshift({ e: "repartir", us, f: "fuego" }); },
      repartir(P, g, s) { const J = jug(P, g.j), v = s.us.map((u, k) => [u, eligeMesa(P, g, J.mesa.filter(i => carta(P, i).faccion === s.f && !llevaEf(i, "sin_energia").length), `¿A quién unes la Energía ${k + 1} de ${s.us.length}?`)]); for (const [u, i] of v) if (i) { unir(P, g.j, i, saca(P, g.j, "cementerio", u)); log(P, `${J.nombre} une una Energía a ${nom(P, i)}.`); } },
      estadio_basura(P, g) { if (polen(P, g)) { log(P, "Allergic Pollen protege los descartes."); return; } const J = jug(P, g.j), [c] = algunas(P, g, J.cementerio.filter(i => P.idx[i.c].estadio), 1, "Elige el Estadio"); if (!c) return; const i = limpia(saca(P, g.j, "cementerio", c.uid)); M.ponerEstadio(P, g.j, i); log(P, `${P.idx[i.c].nombre} vuelve al juego.`); if (P.idx[i.c].estadio === "estrecho") g.pila.unshift({ e: "estrecho" }); },
      sumergir(P, g) { const x = enMesa(P, g.x); if (x) { x.fac = "agua"; x.facT = P.E.turno; log(P, `${nom(P, x)} pasa a ser de Agua.`); } },
      veloz(P, g) { jug(P, g.j).veloz = P.E.turno; if (cara(P)) for (const i of jug(P, g.j).mesa) if (/^Unown/.test(nom(P, i))) agrega(i, { r: "escudo", hasta: P.E.turno + 1, queda: true }); },
      /* --- Ataques --- */
      llamas(P, g) { const v = jug(P, g.j).mesa.map(i => [i, (i.energias || []).filter(e => da(P, i, e, "fuego"))]).filter(([, l]) => l.length).map(([i, l]) => [i, algunas(P, g, l, l.length, `Energías Fuego de ${nom(P, i)} que descartas`, { libre: true, mal: true })]); g.pagadas = 0; for (const [i, l] of v) if (l.length) { g.pagadas += l.length; soltarEnergias(P, g.j, i, l); } },
      relevo_energia(P, g, s) { const x = enMesa(P, g.x), b = x && eligeMesa(P, g, banca(P, g.j).filter(i => carta(P, i).faccion === s.f), "Elige quién releva a este Pokémon"); if (!b) return; const l = (x.energias || []).filter(e => da(P, x, e, s.f)); x.energias = (x.energias || []).filter(e => !l.includes(e)); for (const e of l) unir(P, g.j, b, e); frente(P, g.j, b); },
      marcar(P, g) { const y = enMesa(P, g.y); if (y && !y.char && !intocable(P, g, y) && M.vidaDe(P, 1 - g.j, y) > 0 && cara(P)) { y.char = true; log(P, `${nom(P, y)} queda marcado con Char.`); } },
      cambia_tipo(P, g, s) { const deb = s.q === "debil", i = enMesa(P, deb ? g.y : g.x); if (!i || deb && (!carta(P, i).debil || intocable(P, g, i))) return; const f = eligeTipo(P, g, deb ? "Nueva debilidad del defensor" : "Nueva resistencia de este Pokémon"); if (!f) return; i[deb ? "deb" : "res"] = f; log(P, `${deb ? "La debilidad" : "La resistencia"} de ${nom(P, i)} pasa a ser ${tiposNombre(P, f)}.`); },
      corriente(P, g, s) { const R = jug(P, 1 - g.j).mesa, l = tipos(P).filter(f => R.some(i => (i.energias || []).some(e => da(P, i, e, f.id)))), f = l.length ? eligeTipo(P, g, "Elige un tipo de Energía", l) : "", x = enMesa(P, g.x); if (f && x) for (const i of R.slice()) if ((i.energias || []).some(e => da(P, i, e, f))) golpear(P, x, i, s.n, { w: false, r: false }); },
      llamar(P, g) { const R = 1 - g.j; if (!hueco(P, R)) return; const [c] = algunas(P, g, jug(P, R).mano.filter(casa(P, { t: "basica" })), 1, "Elige el básico rival que sale"); if (!c) return; const i = aBanca(P, R, saca(P, R, "mano", c.uid)), y = laActiva(P, R); if ((!y || !intocable(P, g, y)) && frente(P, R, i)) g.y = i.uid; },
      bomba(P, g) { const x = enMesa(P, g.x); if (!x || !(x.energias || []).length) return; const l = x.energias.slice(), b = banca(P, g.j); if (!b.length) return soltarEnergias(P, g.j, x, l); const v = l.map((e, k) => [e, eligeMesa(P, g, b, `¿A quién va ${P.idx[e.c].nombre}? (${k + 1} de ${l.length})`)]); x.energias = []; for (const [e, i] of v) if (i) unir(P, g.j, i, e); log(P, `${nom(P, x)} reparte sus Energías.`); },
      pasar_rival(P, g, s) { const R = 1 - g.j, y = enMesa(P, g.y); if (!y || intocable(P, g, y) || !banca(P, R).length) return; const [e] = algunas(P, g, (y.energias || []).filter(casa(P, s.f)), 1, "Elige la Energía que se mueve"), b = e && eligeMesa(P, g, banca(P, R), "Elige quién la recibe", { mal: true }); if (!b) return; y.energias = y.energias.filter(q => q.uid !== e.uid); unir(P, R, b, e); log(P, `Pasa Energía de ${nom(P, y)} a ${nom(P, b)}.`); },
      canto(P, g, s) {
        if (!s.l && !s.a) { g.pila.unshift({ e: "canto", a: "rival" }, { e: "canto", a: "yo" }); return; } const k = s.a === "rival" ? 1 - g.j : g.j, J = jug(P, k), v = [], usadas = () => v.map(x => x[1]), de = i => J.mazo.filter(c => !usadas().includes(c) && casa(P, { t: "evolucion", de: nom(P, i) })(c));
        for (let q = 0; q < (s.l ? 6 : 1); q++) { const l = J.mesa.filter(i => !i.tapada && !i.como && (!s.l || s.l.includes(nom(P, i))) && !v.some(x => x[0] === i) && de(i).length), i = l.length ? eligeMesa(P, g, l, "Elige a quién evolucionar", { libre: true, j: k }) : null; if (!i) break; const [c] = algunas(P, g, de(i), 1, "Elige la Evolución", { j: k }); if (!c) break; v.push([i, c]); }
        for (const [i, c] of v) evoluciona(P, k, i, c); barajar(P.E, J.mazo);
      },
      toque(P, g) { const b = eligeMesa(P, g, banca(P, g.j), "Elige quién pasa al frente"); if (b && frente(P, g.j, b)) agrega(b, { r: "sin_estados", hasta: 1e9 }); },
      arrancar(P, g, s) { const R = 1 - g.j, l = armasDe(P, R).filter(({ i }) => !intocable(P, g, i)); if (s.z !== "elige") { for (const { i, a } of l) sueltaArma(P, R, i, a, "cementerio"); return; } const u = elige(P, g, { ops: l.map(({ a }) => ({ uid: a.uid, c: a.c })), titulo: "Elige qué Entrenador le quitas" }), q = l.find(({ a }) => a.uid === u); if (q) sueltaArma(P, R, q.i, q.a, "mazo"); },
      arrancar_antes(P, g) { const y = enMesa(P, g.y); if (y && !intocable(P, g, y)) for (const a of (y.armas || []).slice()) sueltaArma(P, 1 - g.j, y, a, "cementerio"); },
      incinera(P, g) { const R = jug(P, 1 - g.j), i = R.mazo[R.mazo.length - 1]; if (!i) return; for (const j of [0, 1]) ev(P, "ver", { j, titulo: "La primera carta del mazo de " + R.nombre, cs: [i.c] }); log(P, `La primera carta de ${R.nombre} es ${P.idx[i.c].nombre}.`); if (claseDe(P, i) === 1) { R.mazo.pop(); R.cementerio.push(limpia(i)); } },
      reflejo(P, g) {
        const x = enMesa(P, g.x), y = enMesa(P, g.y), t = P.E.turno - 1; if (!x || !y) return; const n = x.golpe && x.golpe.t === t ? x.golpe.n : 0, r = x.recibio && x.recibio.t === t ? x.recibio : { l: [], q: 0 }; if (!n && !r.l.length && !r.q) { log(P, "No hay ningún ataque que devolver."); return; }
        g.h = golpear(P, x, y, n, { w: false, r: false }); if (intocable(P, g, y) || M.vidaDe(P, 1 - g.j, y) <= 0) return; for (const [s, v] of r.l) estado(P, y, s, v); if (r.q) g.pila.unshift({ e: "quitar", n: r.q });
      },
      fulminar(P, g) { const y = enMesa(P, g.y); if (y && !intocable(P, g, y)) { y.muere = true; log(P, `${nom(P, y)} no resiste la canción.`); } },
      provocar(P, g, s) { const k = s.a === "yo" ? g.j : 1 - g.j, l = jug(P, k).mano.filter(casa(P, { t: "basica" })), v = algunas(P, g, l, Math.min(l.length, huecos(P, k)), "Básicos que van a su banca", { libre: true, mal: true, j: 1 - k }); for (const i of v) aBanca(P, k, saca(P, k, "mano", i.uid)); },
      besar(P, g) { const R = 1 - g.j, f = e => P.idx[e.c].tipo === "recurso" && !!P.idx[e.c].da, i = eligeMesa(P, g, jug(P, R).mesa.filter(i => (i.energias || []).some(f) && !intocable(P, g, i)), "Elige quién pierde la Energía especial"); if (!i) return; const l = algunas(P, g, i.energias.filter(f), 1, "Elige la Energía especial"); soltarEnergias(P, R, i, l, "mazo"); barajar(P.E, jug(P, R).mazo); log(P, `${nom(P, i)} pierde una Energía especial.`); },
      reciclar(P, g, s) { if (polen(P, g)) return; const J = jug(P, g.j), l = J.cementerio.filter(casa(P, s.f)); for (const i of l) J.mazo.push(limpia(saca(P, g.j, "cementerio", i.uid))); barajar(P.E, J.mazo); if (l.length) log(P, `${J.nombre} baraja ${nEn(l.length, "Energía", "Energías")} en su mazo.`); },
      fijar(P, g, s) { const x = enMesa(P, g.x), i = eligeMesa(P, g, jug(P, 1 - g.j).mesa, "Elige a quién miras fijamente"); if (!i || !x) return; const toca = intocable(P, g, i); golpear(P, x, i, s.n, { w: false, r: false }); if (!toca && ladoDe(P, i) >= 0 && carta(P, i).poderes.length) agrega(i, { r: "sin_poder", hasta: P.E.turno + 1 }); },
    };
    const tiposNombre = (P, f) => (P.juego.facciones.find(x => x.id === f) || {}).nombre || f;
    const sirve = {
      voltear_premio: (P, j) => jug(P, 1 - j).premios.some(p => !M.premioVisto(P, p)), involucionar: (P, j) => jug(P, j).mesa.some(i => (i.debajo || []).length && !legendario(P, { tipo: "carta" }, i)), huevo: (P, j) => hueco(P, j), premios_vista: P => !P.E.premiosVista, ver_premios: (P, j) => jug(P, 1 - j).premios.length > 0, ver_premio: (P, j) => jug(P, j).premios.length > 0, ordenar: (P, j) => jug(P, j).mazo.length > 1,
      campos: (P, j) => jug(P, j).mesa.some(i => !carta(P, i).bebe && !i.tapada && sabeEvolucionar(P, nom(P, i))), personalidad: (P, j) => jug(P, j).mano.some(casa(P, { t: "evolucion" })), cada_uno: (P, j, i, s) => s.d !== "banca" || hueco(P, 0) || hueco(P, 1), arcade: (P, j) => jug(P, j).mazo.length > 0,
      trampilla: (P, j) => jug(P, j).premios.length > 0 && jug(P, j).mazo.length > 0, buzzap: (P, j) => jug(P, j).mesa.length > 1, convertir: (P, j) => jug(P, j).mesa.some(i => (i.energias || []).some(casa(P, { t: "energia_basica" }))), mirada: (P, j) => banca(P, 1 - j).some(i => carta(P, i).poderes.length && !i.tapada), estadio_basura: (P, j) => jug(P, j).cementerio.some(i => P.idx[i.c].estadio),
      sumergir: (P, j, i) => carta(P, i).faccion !== "agua", veloz: (P, j) => jug(P, j).veloz !== P.E.turno,
    };
    return { hacer, sirve, cumple, veces, copia, ditto, aguarda, vigente, polen, viento, espec, legendario, sujeta, mentes, alUnir, plato, relevo, extraUnown, alCaer, sinHerramientas, tentar, deLinea };
  }
  const api = { ANTES, PASOS: [...ANTES, ...SOLOS, "reto_2"], TEXTO, EFECTO, COND, POR, crear };
  g.Neo = api; if (typeof module === "object") module.exports = api;
})(globalThis);
