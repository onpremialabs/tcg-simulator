"use strict";
/* Vocabulario del creador: todo lo que una definición de juego puede usar. Sin DOM. */
(function (g) {
  const G = g.Pasos || require("./pasos.js");
  const TIPOS = { criatura: "Criatura", hechizo: "Hechizo", reliquia: "Reliquia", arma: "Arma", trampa: "Trampa", recurso: "Recurso" };
  const RAREZAS = { comun: "Común", rara: "Rara", epica: "Épica" };
  const FASES = {
    enderezar: { nombre: "Enderezar", ayuda: "Tus criaturas y tu recurso quedan listos." },
    robar: { nombre: "Robar", ayuda: "Robas las cartas del turno." },
    principal: { nombre: "Principal", ayuda: "Juegas cartas y activas habilidades." },
    combate: { nombre: "Combate", ayuda: "Atacas." },
    final: { nombre: "Final", ayuda: "Efectos de fin de turno y límite de mano." },
  };
  const REGLAS_PALABRA = {
    "": "Sin regla propia, solo sus habilidades",
    prisa: "Puede atacar el turno en que entra",
    esquiva: "No puede ser bloqueada y pasa de largo a los guardianes",
    guardian: "En ataque directo, el rival debe atacarla primero",
    barrera: "Ignora el primer daño o golpe que reciba",
    drenar: "El daño que hace en combate cura a su dueño",
    letal: "Destruye a la criatura con la que combate",
    arrollar: "El daño sobrante pasa al jugador",
    inmune: "El rival no puede elegirla como objetivo",
    solo_bloquea: "No puede atacar", no_bloquea: "No puede bloquear", debe_atacar: "Ataca siempre que pueda",
    vuelve: "Después de atacar vuelve a la defensa y puede bloquear", caza: "Puede bloquear a las que no pueden ser bloqueadas",
    sin_dano: "No daña al jugador", porta2: "Puede llevar un arma más", unica: "Solo una copia por mazo", quieta: "No puede atacar ni bloquear", sin_limite: "Puedes llevar todas las copias que quieras",
  };
  const DISPARADORES = {
    al_entrar: "Al jugarse", al_atacar: "Al atacar", al_morir: "Al morir",
    inicio_turno: "Al inicio de tu turno", fin_turno: "Al final de tu turno",
    activada: "Activada (pagando)", continua: "Continua",
    rival_ataca: "Trampa: cuando el rival ataca", rival_invoca: "Trampa: cuando el rival juega una criatura",
    requisito: "Para jugarla", al_bloquear: "Al bloquear", al_ser_bloqueada: "Al ser bloqueada", sin_bloqueo: "Al atacar sin ser bloqueada",
    al_danar: "Al dañar al jugador rival", responder: "Respuesta: cuando el rival juega una carta",
  };
  const OBJETIVOS = {
    criatura_rival: "una criatura rival", criatura_propia: "una criatura tuya", criatura: "una criatura",
    cualquiera: "una criatura o el rival", rival: "el rival", propio: "tú", si_misma: "esta carta",
    todas_rivales: "todas las criaturas rivales", todas_propias: "todas tus criaturas",
    azar_rival: "una criatura rival al azar", causante: "la criatura que activó la trampa",
    todas: "todas las criaturas", ambos: "cada jugador", arma: "un arma", arma_rival: "un arma rival", reliquia: "un permanente", reliquia_rival: "un permanente rival",
    apoyo: "un arma o permanente", carta_rival: "una carta rival en juego", todo: "todas las cartas en juego",
  };
  const APOYO = ["arma", "arma_rival", "reliquia", "reliquia_rival", "apoyo", "carta_rival"], ELEGIBLES = ["criatura_rival", "criatura_propia", "criatura", "cualquiera", ...APOYO];
  const CRIATURAS = ["criatura_rival", "criatura_propia", "criatura", "si_misma", "todas_rivales", "todas_propias", "azar_rival", "causante", "todas"];
  const jugadorDe = (o, a, b, c) => o === "propio" ? a : o === "ambos" ? c : b;
  /* obj: objetivos admitidos; [] = no necesita. txt recibe (n, objetivo, ctx). */
  const EFECTOS = {
    danar: { nombre: "Hacer daño", n: 1, obj: ["cualquiera", "criatura_rival", "criatura", "rival", "todas_rivales", "azar_rival", "causante", "propio", "todas"], txt: (n, o) => `hace ${n} de daño a ${o === "propio" ? "ti" : OBJETIVOS[o]}` },
    curar: { nombre: "Curar", n: 1, obj: ["propio", "criatura_propia", "todas_propias", "si_misma"], txt: (n, o) => o === "propio" ? `recuperas ${n} de vida` : `cura ${n} a ${OBJETIVOS[o]}` },
    robar: { nombre: "Robar cartas", n: 1, obj: ["propio", "rival", "ambos"], txt: (n, o) => `${o === "rival" ? "el rival roba" : o === "ambos" ? "cada jugador roba" : "robas"} ${n} ${n === 1 ? "carta" : "cartas"}` },
    descartar: { nombre: "Descartar", n: 1, obj: ["rival", "propio", "ambos"], txt: (n, o, x) => `${jugadorDe(o, "descartas", "el rival descarta", "cada jugador descarta")} ${n >= 20 ? "toda la mano" : `${n} ${n === 1 ? "carta" : "cartas"}${x && (x.hab.azar || o === "rival" && !x.hab.elige) ? " al azar" : ""}`}` },
    moler: { nombre: "Botar del mazo", n: 1, obj: ["rival", "propio", "ambos"], txt: (n, o) => `${jugadorDe(o, "botas", "el rival bota", "cada jugador bota")} ${n} ${n === 1 ? "carta" : "cartas"} de ${o === "propio" ? "tu" : "su"} mazo` },
    potenciar: { nombre: "Potenciar", n: 1, obj: ["criatura_propia", "si_misma", "todas_propias", "criatura", "todas", "criatura_rival", "todas_rivales"], txt: (n, o) => `${OBJETIVOS[o]} ${o.startsWith("todas") ? "ganan" : "gana"} +${n} de fuerza` },
    debilitar: { nombre: "Debilitar", n: 1, obj: ["criatura_rival", "todas_rivales", "azar_rival", "criatura", "causante", "si_misma", "todas"], txt: (n, o) => n >= 9999 ? `${OBJETIVOS[o]} ${o.startsWith("todas") ? "quedan" : "queda"} con fuerza 0` : `${OBJETIVOS[o]} ${o.startsWith("todas") ? "pierden" : "pierde"} ${n} de fuerza` },
    destruir: { nombre: "Destruir", n: 0, obj: ["criatura_rival", "criatura", "criatura_propia", "todas_rivales", "azar_rival", "causante", "si_misma", "todas", "todas_propias", ...APOYO, "todo"], txt: (n, o) => `destruye ${o.startsWith("tod") || APOYO.includes(o) ? "" : "a "}${OBJETIVOS[o]}`.replace("  ", " ") },
    devolver: { nombre: "Devolver a la mano", n: 0, obj: ["criatura_rival", "criatura", "criatura_propia", "azar_rival", "causante", "si_misma", "carta_rival", "todas"], txt: (n, o) => `devuelve ${OBJETIVOS[o]} a la mano de su dueño` },
    silenciar: { nombre: "Silenciar", n: 0, obj: ["criatura_rival", "criatura", "todas_rivales", "azar_rival", "causante", "todas"], txt: (n, o) => `${OBJETIVOS[o]} ${o.startsWith("todas") ? "pierden" : "pierde"} sus palabras clave y habilidades` },
    recurso: { nombre: "Ganar recurso", n: 1, obj: [], txt: (n, o, x) => `ganas ${n} de ${x.juego.reglas.nombreRecurso} este turno${x.hab.clase || x.hab.faccion ? " para pagar cartas" : ""}` },
    otorgar: { nombre: "Dar una regla", n: 0, obj: ["criatura_propia", "criatura_rival", "criatura", "si_misma", "todas_propias", "todas_rivales", "todas", "causante"], regla: true, txt: (n, o, x) => `${OBJETIVOS[o]}: ${(REGLAS_PALABRA[x.hab.regla] || "").toLowerCase()}` },
    evadir: { nombre: "No la bloquea una facción", n: 0, obj: ["si_misma"], txt: (n, o, x) => x.hab.salvo ? "solo puede ser bloqueada por cierta facción" : "no puede ser bloqueada por cierta facción" },
    nada: { nombre: "Solo la condición", n: 0, obj: [], txt: () => "puede jugarse" },
    coste: { nombre: "Cambiar costes", n: 1, obj: ["propio", "rival", "ambos", "si_misma"], txt: (n, o, x) => `${o === "si_misma" ? "las armas que lleve cuestan" : jugadorDe(o, "tus cartas cuestan", "las cartas del rival cuestan", "las cartas cuestan")} ${n} ${x.hab.menos ? "menos" : "más"}` },
    doblar: { nombre: "Doblar la fuerza", n: 0, obj: ["criatura_propia", "criatura", "todas_propias", "si_misma"], txt: (n, o) => `${OBJETIVOS[o]} ${o.startsWith("todas") ? "doblan" : "dobla"} su fuerza` },
    condenar: { nombre: "Destruir al final del turno", n: 0, obj: ["si_misma", "criatura_propia", "criatura_rival", "criatura"], txt: (n, o) => `${OBJETIVOS[o]} se destruye al final del turno` },
    barajar: { nombre: "Barajar en su mazo", n: 0, obj: ["criatura_rival", "criatura", "si_misma"], txt: (n, o) => `baraja ${OBJETIVOS[o]} en el mazo de su dueño` },
    buscar: { nombre: "Buscar cartas", n: 1, obj: ["propio", "rival"], busca: true, txt: (n, o, x) => textoBuscar(n, o, x) },
    ver_mano: { nombre: "Ver la mano", n: 0, obj: ["rival"], txt: () => "miras la mano del rival" },
    ver_mazo: { nombre: "Mirar cartas del mazo", n: 1, obj: ["propio", "rival"], txt: (n, o) => `miras ${n === 1 ? "la carta superior" : `las ${n} cartas superiores`} del mazo ${o === "propio" ? "propio" : "rival"}` },
    recurso_fijo: { nombre: "Poner un recurso del mazo", n: 1, obj: [], txt: (n, o, x) => `pones en juego ${n} ${n === 1 ? "carta" : "cartas"} de ${x.juego.reglas.nombreRecurso} de tu mazo` },
    quitar_recurso: { nombre: "Destruir recursos", n: 1, obj: ["rival", "propio"], txt: (n, o, x) => `${o === "propio" ? "destruyes" : "el rival pierde"} ${n} de ${o === "propio" ? "tus " : ""}${x.juego.reglas.nombreRecurso} en juego` },
    helar: { nombre: "Bloquear recursos", n: 0, obj: ["rival"], txt: (n, o, x) => `el rival no puede usar su ${x.juego.reglas.nombreRecurso} en su próximo turno` },
    sin_robo: { nombre: "Impedir el robo", n: 0, obj: ["rival"], txt: () => "el rival no roba en su próximo turno" },
    escudo: { nombre: "Evitar el daño", n: 0, obj: [], txt: () => "no recibes daño este turno" },
    turno_extra: { nombre: "Turno extra", n: 0, obj: [], txt: () => "juegas otro turno después de este" },
    renovar: { nombre: "Cambiar la mano", n: 0, obj: ["propio", "ambos"], txt: (n, o) => `${o === "ambos" ? "cada jugador baraja su mano en su mazo y roba" : "barajas tu mano en tu mazo y robas"} la misma cantidad` },
    llenar: { nombre: "Robar hasta tener", n: 1, obj: ["propio", "ambos"], txt: (n, o) => `${o === "ambos" ? "cada jugador roba" : "robas"} hasta tener ${n} cartas` },
    controlar: { nombre: "Tomar el control", n: 0, obj: ["criatura_rival"], txt: () => "tomas el control de una criatura rival" },
    anular: { nombre: "Anular la carta", n: 0, obj: [], txt: () => "anula esa carta" },
    detener: { nombre: "Detener el ataque", n: 0, obj: [], txt: () => "detiene el ataque" },
    invocar: { nombre: "Invocar criatura", n: 1, obj: [], carta: true, txt: (n, o, x) => `invoca ${n === 1 ? "" : n + " × "}${(x.juego.cartas.find(c => c.id === x.hab.carta) || {}).nombre || "(elige una criatura)"}` },
  };
  /* Para multiplicar un efecto: "por cada…" */
  const POR = {
    "": "Una vez", criaturas_propias: "por cada criatura tuya", criaturas_rivales: "por cada criatura rival", criaturas: "por cada criatura en juego", copias: "por cada otra copia tuya en juego",
    reliquias: "por cada permanente tuyo", armas: "por cada arma tuya", recursos: "por cada recurso tuyo", recursos_rival: "por cada recurso rival", mano: "por cada carta de tu mano", mano_rival: "por cada carta de la mano rival", recursos_cementerio: "por cada recurso en tu cementerio",
  };
  const ZONAS = { mazo: "mazo", cementerio: "cementerio" }, DESTINOS = { mano: "a la mano", mesa: "en juego", mazo: "barajada en el mazo", cementerio: "al cementerio" }, DURA = { 0: "Permanente", 1: "Este turno", 2: "Hasta el final del próximo turno" };
  const CLASES = { "": "carta", criatura: "criatura", hechizo: "hechizo", arma: "arma", reliquia: "permanente", recurso: "recurso", apoyo: "arma, permanente o hechizo" };
  const deClase = (clase, tipo) => !clase || clase === tipo || (clase === "apoyo" && ["arma", "reliquia", "hechizo"].includes(tipo));
  function textoBuscar(n, o, x) {
    const h = x.hab, f = (x.juego.facciones.find(z => z.id === h.faccion) || {}).nombre, nm = (x.juego.cartas.find(z => z.id === h.carta) || {}).nombre, su = o === "rival";
    return `${h.azar ? "tomas al azar" : "buscas"} ${n} ${nm ? `«${nm}»` : (CLASES[h.clase || ""] + (n > 1 ? "s" : ""))}${f ? " de " + f : ""}${h.tope !== undefined ? ` de fuerza ${h.tope} o menos` : ""}${h.costeMax !== undefined ? ` de coste ${h.costeMax} o menos` : ""} en ${su ? "el" : "tu"} ${ZONAS[h.zona]}${su ? " rival" : ""} y va ${h.destino === "mano" ? "a tu mano" : h.destino === "mesa" ? "a tu mesa" : h.destino === "mazo" ? "barajada al mazo" : "al cementerio"}`;
  }
  const CONDICIONES = {
    "": "Siempre", faccion: "Si controlas criaturas de una facción", mesa: "Si controlas criaturas",
    vida_baja: "Si tu vida es baja", mano_vacia: "Si no tienes cartas en la mano", primera: "Si es la primera carta que juegas en la partida", menos_criaturas: "Si tienes menos criaturas que el rival", mas_recursos: "Si tienes más recursos que el rival", menos_mano: "Si el rival tiene menos cartas en la mano", mazo_bajo: "Si te quedan pocas cartas en el mazo", armada: "Si lleva un arma",
  };
  const MOTIVOS = { volcan: "Volcán", luna: "Luna", ola: "Ola", barco: "Barco", bosque: "Bosque", ojo: "Ojo", serpiente: "Serpiente", llama: "Llama", cristal: "Cristal", torre: "Torre", engranaje: "Engranaje", espectro: "Espectro", espada: "Espada" };

  const REGLAS = {
    vida: "puntos", puntosVida: 20, tamanoMazo: 30, copias: 3, manoInicial: 5, limiteMano: 8, extraSegundo: 0, robo: 1,
    premios: 6, sinCartas: "dano", invocaciones: 0, tributos: false, directo: "siempre",
    primeroRoba: false, primeroAtaca: false, recurso: "automatico", nombreRecurso: "Energía",
    recursoInicial: 0, recursoMaximo: 10, combate: "directo", choque: "dano", excedente: false,
    danoPersiste: true, maxMesa: 6, limiteTurnos: 80,
    guerra: false, mulligan: false, recursoDelMazo: false, recursoPrimero: false, fuerzaCero: false, activarAgota: true, recursoSinLimite: true, copiasPorNombre: false, bancaInicial: false, monedaInicio: false, extraMulligan: 0, muerteSubita: false,
  };
  const LIMITES = { premios: [1, 12], invocaciones: [0, 5], puntosVida: [1, 20000], tamanoMazo: [10, 100], copias: [1, 10], manoInicial: [1, 10], limiteMano: [1, 60], robo: [0, 5], extraSegundo: [0, 5], extraMulligan: [0, 4], recursoInicial: [0, 10], recursoMaximo: [1, 20], maxMesa: [1, 12], limiteTurnos: [10, 300] };
  const OPCIONES = { vida: ["puntos", "mazo", "premios"], recurso: ["automatico", "cartas", "unidas", "ninguno"], combate: ["directo", "bloqueo", "activa"], choque: ["dano", "comparacion", "posicion"], sinCartas: ["dano", "pierde"], directo: ["siempre", "sin_criaturas"] };

  const id = p => p + "_" + Math.random().toString(36).slice(2, 9);
  const ent = (v, a, b, d) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
  const cad = (v, max, d) => typeof v === "string" ? v.slice(0, max) : d;
  const color = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
  const lista = v => Array.isArray(v) ? v.filter(x => x && typeof x === "object") : [];
  const clave = (v, tabla, d) => typeof v === "string" && Object.hasOwn(tabla, v) ? v : d;

  function normHabilidad(h) {
    const efecto = clave(h.efecto, EFECTOS, "robar"), ef = EFECTOS[efecto];
    let cuando = clave(h.cuando, DISPARADORES, "al_entrar");
    if (cuando === "continua" && !["potenciar", "debilitar", "otorgar", "evadir", "coste"].includes(efecto)) cuando = "al_entrar"; if (["evadir", "coste"].includes(efecto)) cuando = "continua"; if ((cuando === "responder") !== (efecto === "anular")) cuando = efecto === "anular" ? "responder" : "al_entrar";
    const r = { cuando, efecto, n: ef.n ? ent(h.n, 1, efecto === "invocar" ? 7 : ["robar", "descartar", "moler", "recurso"].includes(efecto) ? 20 : 9999, 1) : 0, objetivo: ef.obj.includes(h.objetivo) ? h.objetivo : ef.obj[0] || "" };
    if (cuando === "continua" && !["si_misma", "todas_propias", "todas_rivales", "todas", "propio", "rival", "ambos"].includes(r.objetivo)) r.objetivo = "todas_propias";
    if (ef.regla) r.regla = Object.hasOwn(REGLAS_PALABRA, h.regla) && h.regla ? h.regla : "esquiva";
    if (h.por && Object.hasOwn(POR, h.por)) { r.por = h.por; if (typeof h.porFaccion === "string" && h.porFaccion) r.porFaccion = h.porFaccion.slice(0, 60); }
    if (h.dura) r.dura = ent(h.dura, 0, 2, 0); if (["ataque", "defensa"].includes(h.en)) r.en = h.en; if (h.clase && Object.hasOwn(CLASES, h.clase)) r.clase = h.clase;
    for (const k of ["armada", "salvo", "menos", "azar", "elige", "otras", "condena"]) if (h[k] === true) r[k] = true;
    if (cuando === "activada") { if (h.sacrifica === true) r.sacrifica = true; for (const k of ["pagaMano", "pagaMazo", "pagaRecurso"]) if (h[k]) r[k] = ent(h[k], 0, 20, 0); }
    for (const k of ["piso", "costeMax"]) if (Number.isFinite(h[k])) r[k] = ent(h[k], 0, 9999, 0);
    if (ef.busca) { r.zona = clave(h.zona, ZONAS, "mazo"); r.destino = clave(h.destino, DESTINOS, "mano"); if (h.carta) r.carta = cad(h.carta, 60, ""); }
    if (cuando === "activada") r.coste = ent(h.coste, 0, 20, 1);
    if (ef.carta) r.carta = cad(h.carta, 60, "");
    if (typeof h.faccion === "string" && h.faccion) r.faccion = h.faccion.slice(0, 60);
    if (h.tope !== undefined && h.tope !== "" && h.tope !== null) r.tope = ent(h.tope, 0, 9999, 0);
    r.si = clave(h.si, CONDICIONES, "");
    if (r.si) { r.siN = ent(h.siN, 1, 9999, 1); r.siFaccion = cad(h.siFaccion, 60, ""); }
    return r;
  }
  /* Rellena, acota y descarta lo desconocido. Nunca lanza con un objeto. */
  function normalizar(j) {
    if (!j || typeof j !== "object" || Array.isArray(j)) throw new Error("El archivo no contiene un juego.");
    const reglas = {}, r0 = j.reglas || {};
    for (const [k, d] of Object.entries(REGLAS)) {
      if (LIMITES[k]) reglas[k] = ent(r0[k], ...LIMITES[k], d);
      else if (OPCIONES[k]) reglas[k] = OPCIONES[k].includes(r0[k]) ? r0[k] : d;
      else if (typeof d === "boolean") reglas[k] = typeof r0[k] === "boolean" ? r0[k] : d;
      else reglas[k] = cad(r0[k], 24, d);
    }
    const vistos = new Set();
    const unico = (v, p) => { let i = typeof v === "string" && /^[\w-]{1,60}$/.test(v) && !vistos.has(v) ? v : id(p); vistos.add(i); return i; };
    const facciones = lista(j.facciones).slice(0, 12).map(f => ({ id: unico(f.id, "f"), nombre: cad(f.nombre, 30, "Facción"), color: color(f.color, "#777777") }));
    if (!facciones.length) facciones.push({ id: unico("neutral", "f"), nombre: "Neutral", color: "#6b7a80" });
    const palabras = lista(j.palabras).slice(0, 40).map(p => ({ id: unico(p.id, "p"), nombre: cad(p.nombre, 30, "Palabra"), regla: clave(p.regla, REGLAS_PALABRA, ""), habilidades: lista(p.habilidades).slice(0, 4).map(normHabilidad) }));
    const cartas = lista(j.cartas).slice(0, 1500).map(c => ({
      id: unico(c.id, "c"), nombre: cad(c.nombre, 40, "Sin nombre"), tipo: clave(c.tipo, TIPOS, "criatura"),
      coste: ent(c.coste, 0, 20, 1), fuerza: ent(c.fuerza, 0, 9999, 1), vida: ent(c.vida, 0, 9999, 1),
      evolucionaDe: cad(c.evolucionaDe, 60, ""), debil: facciones.some(f => f.id === c.debil) ? c.debil : "", retirada: ent(c.retirada, 0, 9, 1),
      ataques: lista(c.ataques).slice(0, 4).map(a => { const x = { nombre: cad(a.nombre, 30, "Ataque"), coste: ent(a.coste, 0, 12, 1), propias: ent(a.propias, 0, 12, 0), dano: ent(a.dano, 0, 9999, 10), hab: a.hab && typeof a.hab === "object" ? { ...normHabilidad(a.hab), cuando: "al_atacar" } : null }; x.propias = Math.min(x.propias, x.coste);
        if (a.pide && typeof a.pide === "object") { x.pide = Object.fromEntries(Object.entries(a.pide).filter(([f]) => facciones.some(z => z.id === f)).map(([f, n]) => [f, ent(n, 0, 12, 1)])); x.pasos = G.limpiar(a.pasos); if (a.cifra) x.cifra = cad(String(a.cifra), 6, ""); if (a.x) x.x = cad(a.x, 700, ""); if (a.si && typeof a.si === "object") x.si = G.limpiar([{ e: "si", c: a.si }])[0].c; if (a.banca === true) x.banca = true; } return x; }),
      pasos: G.limpiar(c.pasos), poderes: lista(c.poderes).slice(0, 2).map(p => ({ k: cad(p.k, 40, ""), nombre: cad(p.nombre, 40, "Poder"), texto: cad(p.texto, 300, ""), pasos: G.limpiar(p.pasos), ...Object.fromEntries(["activo", "alJugar", "siempre", "no_nuevo"].filter(q => p[q] === true).map(q => [q, true])), ...(p.veces === "libre" ? { veces: "libre" } : {}), ...(p.si && typeof p.si === "object" ? { si: G.limpiar([{ e: "si", c: p.si }])[0].c } : {}) })),
      ...(facciones.some(f => f.id === c.resiste) ? { resiste: c.resiste } : {}), ...(Array.isArray(c.da) ? { da: c.da.filter(f => f === "*" || facciones.some(z => z.id === f)).slice(0, 4) } : {}), ...Object.fromEntries(["fosil", "bebe", "reciclable", "fugaz", "soloActivo"].filter(q => c[q] === true).map(q => [q, true])), ...Object.fromEntries(["alUnir", "especial", "util", "estadio"].filter(q => typeof c[q] === "string" && c[q]).map(q => [q, c[q].slice(0, 30)])), ...(Array.isArray(c.soloEn) ? { soloEn: c.soloEn.slice(0, 4).map(n => cad(n, 30, "")) } : {}), ...(Number.isFinite(c.largo) ? { largo: ent(c.largo, 1, 2000, 1) } : {}), ...(Number.isFinite(c.maxMano) ? { maxMano: ent(c.maxMano, 0, 60, 0) } : {}),
      pendiente: cad(c.pendiente, 700, ""),
      faccion: facciones.some(f => f.id === c.faccion) ? c.faccion : facciones[0].id,
      rareza: clave(c.rareza, RAREZAS, "comun"),
      palabras: Array.isArray(c.palabras) ? [...new Set(c.palabras)].filter(p => palabras.some(x => x.id === p)) : [],
      habilidades: lista(c.habilidades).slice(0, 4).map(normHabilidad),
      ambiente: cad(c.ambiente, 160, ""), motivo: clave(c.motivo, MOTIVOS, "luna"), semilla: ent(c.semilla, 0, 1e6, 1),
      imagen: cad(c.imagen, 60, ""), ...(c.enRival === true ? { enRival: true } : {}), ...(typeof c.portador === "string" && c.portador ? { portador: c.portador.slice(0, 60) } : {}), ...(c.edicion ? { edicion: cad(c.edicion, 30, "") } : {}), completa: c.completa === true,
    }));
    for (const c of cartas) { const b = cartas.find(x => x.id === c.evolucionaDe); if (c.tipo !== "criatura" || !b || b === c || b.tipo !== "criatura") c.evolucionaDe = ""; }
    if (reglas.combate === "activa" && reglas.choque !== "dano") reglas.choque = "dano";
    const tiposCarta = Object.fromEntries(cartas.map(c => [c.id, c]));
    const mazos = lista(j.mazos).slice(0, 200).map(m => {
      const n = {};
      for (const [k, v] of Object.entries(m.cartas || {})) if (Object.hasOwn(tiposCarta, k)) { const x = ent(v, 0, 100, 0); if (x) n[k] = x; }
      return { id: unico(m.id, "m"), nombre: cad(m.nombre, 40, "Mazo"), cartas: n, ...(m.mio ? { mio: true } : {}) };
    });
    let fases = lista(j.fases).filter(f => Object.hasOwn(FASES, f.tipo)).slice(0, 12).map(f => ({ tipo: f.tipo, nombre: cad(f.nombre, 24, FASES[f.tipo].nombre) }));
    if (!fases.length) fases = ["enderezar", "robar", "principal", "combate", "final"].map(t => ({ tipo: t, nombre: FASES[t].nombre }));
    const imagenes = {};
    for (const [k, v] of Object.entries(j.imagenes || {})) if (/^[\w-]{1,60}$/.test(k) && typeof v === "string" && /^data:image\/(png|jpeg|webp);base64,[\w+/=]+$/.test(v)) imagenes[k] = v;
    const t = j.tema || {};
    return {
      formato: "taller-tcg/1", id: cad(j.id, 60, "") || id("j"), nombre: cad(j.nombre, 50, "Juego sin nombre"), descripcion: cad(j.descripcion, 300, ""),
      tema: { mesa: color(t.mesa, "#0b4a50"), borde: color(t.borde, "#ff6a48"), dorso: color(t.dorso, "#0a2b33"), ...(typeof t.reverso === "string" && Object.hasOwn(imagenes, t.reverso) ? { reverso: t.reverso } : {}), ...(lista(t.sobres).length ? { sobres: lista(t.sobres).slice(0, 40).filter(s => s && typeof s.k === "string" && Object.hasOwn(imagenes, s.k)).map(s => ({ e: cad(s.e, 30, ""), k: s.k })) } : {}) },
      reglas, fases, facciones, palabras, cartas, mazos, imagenes,
      ...(j.tipos && typeof j.tipos === "object" ? { tipos: Object.fromEntries(Object.entries(j.tipos).filter(([k, v]) => Object.hasOwn(TIPOS, k) && typeof v === "string").map(([k, v]) => [k, v.slice(0, 20)])) } : {}),
      ...(j.galeria === true ? { galeria: true } : {}), ...(ent(j.revision, 0, 999, 0) ? { revision: ent(j.revision, 0, 999, 0) } : {}),
    };
  }
  const conRegla = (juego, c, r) => c.palabras.some(p => (juego.palabras.find(q => q.id === p) || {}).regla === r);
  const nombreTipo = (juego, t) => (juego.tipos || {})[t] || TIPOS[t];
  const copiasDe = (juego, c) => c.tipo === "recurso" && juego.reglas.recursoSinLimite && !c.da || conRegla(juego, c, "sin_limite") ? Infinity : conRegla(juego, c, "unica") ? 1 : juego.reglas.copias;
  /* Cuántas más de esta carta caben en el mazo, contando las que se llaman igual si la regla lo pide. */
  const caben = (juego, m, c) => copiasDe(juego, c) - (juego.reglas.copiasPorNombre ? juego.cartas.reduce((a, x) => a + (x.nombre === c.nombre ? m.cartas[x.id] || 0 : 0), 0) : m.cartas[c.id] || 0);
  function validarMazo(juego, m) {
    const e = [], total = Object.values(m.cartas).reduce((a, b) => a + b, 0);
    if (total !== juego.reglas.tamanoMazo) e.push(`tiene ${total} cartas y el juego pide ${juego.reglas.tamanoMazo}`);
    for (const [k, n] of Object.entries(m.cartas)) { const c = juego.cartas.find(x => x.id === k); if (c && n > copiasDe(juego, c)) e.push(`lleva ${n} copias de «${c.nombre}» y ${copiasDe(juego, c) === 1 && juego.reglas.copias > 1 ? "es carta única" : "el máximo es " + copiasDe(juego, c)}`); }
    if (juego.reglas.copiasPorNombre) { const por = {}; for (const [k, n] of Object.entries(m.cartas)) { const c = juego.cartas.find(x => x.id === k); if (c && copiasDe(juego, c) !== Infinity) (por[c.nombre] ||= { n: 0, v: 0, t: copiasDe(juego, c) }).n += n, por[c.nombre].v++; } for (const [k, x] of Object.entries(por)) if (x.v > 1 && x.n > x.t) e.push(`lleva ${x.n} cartas llamadas «${k}» y el máximo es ${x.t}`); }
    if (juego.reglas.combate === "activa" && !juego.cartas.some(c => m.cartas[c.id] && c.tipo === "criatura" && !c.evolucionaDe && !c.fosil)) e.push("no lleva ninguna criatura básica con la que empezar");
    return e;
  }
  const sinCoste = r => r.recurso === "unidas" || r.recurso === "ninguno";
  const tributosDe = (r, c) => r.tributos && c.tipo === "criatura" ? c.coste >= 7 ? 2 : c.coste >= 5 ? 1 : 0 : 0;
  /* Problemas de diseño: {grave, donde, msg} */
  function revisar(juego) {
    const p = [], r = juego.reglas, tiene = t => juego.fases.some(f => f.tipo === t);
    const add = (grave, donde, msg) => p.push({ grave, donde, msg });
    for (const t of ["enderezar", "principal", "final"]) if (!tiene(t)) add(true, "Fases", `falta una fase de tipo «${FASES[t].nombre}»`);
    if (!tiene("combate")) add(false, "Fases", "sin fase de combate, las criaturas nunca atacan");
    if (!tiene("robar") && r.robo) add(false, "Fases", "sin fase de robo, nadie roba cartas");
    if (r.manoInicial >= r.tamanoMazo) add(true, "Mano inicial", "debe ser menor que el tamaño del mazo");
    if (r.manoInicial > r.limiteMano) add(false, "Mano inicial", "supera el límite de mano: se descarta en el primer turno");
    if ((r.recurso === "cartas" || r.recurso === "unidas") && !juego.cartas.some(c => c.tipo === "recurso")) add(true, "Recurso", "se paga con cartas de recurso, pero no existe ninguna");
    if (!juego.cartas.some(c => c.tipo === "criatura")) add(true, "Cartas", "hace falta al menos una criatura");
    if (r.recurso === "unidas" && r.combate !== "activa") add(false, "Recurso", "los recursos unidos solo pagan ataques en el combate con criatura activa");
    for (const c of juego.cartas) {
      if (r.combate === "activa" && c.tipo === "criatura" && !c.ataques.length && !c.fosil && !c.poderes.length) add(false, c.nombre, "no tiene ataques");
      if (c.tipo === "trampa" && !c.habilidades.some(h => h.cuando.startsWith("rival_"))) add(false, c.nombre, "es una trampa que nada activa");
      if (c.tipo === "hechizo" && !c.habilidades.some(h => h.cuando === "al_entrar" || h.cuando === "responder")) c.pendiente || c.pasos.length || add(false, c.nombre, "es un hechizo sin habilidad «Al jugarse»: no hace nada");
      if (r.recurso === "automatico" && c.tipo !== "recurso" && c.coste > r.recursoMaximo) add(false, c.nombre, `cuesta ${c.coste} y el recurso llega como máximo a ${r.recursoMaximo}`);
      for (const h of c.habilidades) if (h.efecto === "invocar" && !juego.cartas.some(x => x.id === h.carta && x.tipo === "criatura")) add(false, c.nombre, "invoca una criatura que no existe");
    }
    for (const m of juego.mazos) for (const e of validarMazo(juego, m)) add(false, `Mazo ${m.nombre}`, e);
    return p;
  }
  function textoHabilidad(juego, h) {
    const f = i => (juego.facciones.find(x => x.id === i) || {}).nombre || "?";
    let t = EFECTOS[h.efecto].txt(h.n, h.objetivo, { juego, hab: h });
    if (h.por) t += ` ${POR[h.por]}${h.porFaccion ? " de " + f(h.porFaccion) : ""}`; if (h.dura) t += h.dura === 1 ? " por el turno" : " hasta el final del próximo turno"; if (h.en) t += h.en === "ataque" ? " al atacar" : " al bloquear"; if (h.armada) t += " (solo con arma)"; if (h.otras) t += " (menos esta)"; if (h.condena) t += ", y se destruye al final del turno"; if (h.piso !== undefined) t += ` (de fuerza ${h.piso} o más)`; if (h.efecto !== "buscar" && h.clase) t += ` (solo ${CLASES[h.clase]})`;
    if (h.efecto === "buscar") ; else if (h.faccion) t += ` (solo ${f(h.faccion)})`;
    if (h.tope !== undefined && h.efecto !== "buscar") t += ` (de fuerza ${h.tope} o menos)`;
    const si = { faccion: `si controlas ${h.siN} o más de ${f(h.siFaccion)}, `, mesa: `si controlas ${h.siN} o más criaturas, `, vida_baja: `si tu vida es ${h.siN} o menos, `, mano_vacia: "si no tienes cartas en la mano, ", primera: "si es tu primera carta de la partida, ", menos_criaturas: "si tienes menos criaturas que el rival, ", mas_recursos: "si tienes más recursos que el rival, ", menos_mano: "si el rival tiene menos cartas en la mano, ", mazo_bajo: `si te quedan menos de ${h.siN} cartas en el mazo, `, armada: "si lleva un arma, " }[h.si] || "";
    const pre = { al_entrar: "", activada: sinCoste(juego.reglas) ? "Una vez por turno: " : [h.coste || !(h.sacrifica || h.pagaMano || h.pagaMazo || h.pagaRecurso) ? `${h.coste} de ${juego.reglas.nombreRecurso}` : "", h.sacrifica ? "destruye esta carta" : "", h.pagaMano ? `descarta ${h.pagaMano}` : "", h.pagaMazo ? `bota ${h.pagaMazo} de tu mazo` : "", h.pagaRecurso ? `destruye ${h.pagaRecurso} de tus ${juego.reglas.nombreRecurso}` : ""].filter(Boolean).join(", ") + ": ", rival_ataca: "Cuando el rival ataca, ", rival_invoca: "Cuando el rival juega una criatura, ", continua: "" }[h.cuando] ?? DISPARADORES[h.cuando] + ", ";
    const s = pre + si + t;
    return s[0].toUpperCase() + s.slice(1) + ".";
  }
  /* Completa un mazo hasta el tamaño del juego, con curva de coste razonable. */
  /* Con un catálogo grande no basta el coste: respeta raza y edición, reparte por tipo y evita cartas cuya habilidad no se ejecuta. */
  function completarGrande(juego, mazo, facciones, edicion) {
    const r = juego.reglas, m = { ...mazo, cartas: { ...mazo.cartas } }, ya = juego.cartas.filter(c => m.cartas[c.id]), base = juego.facciones[0].id;
    const moda = l => { const n = {}; l.forEach(x => n[x] = (n[x] || 0) + 1); return Object.keys(n).sort((a, b) => n[b] - n[a])[0]; };
    const fs = (facciones || []).length ? facciones : [moda(ya.filter(c => c.tipo === "criatura" && c.faccion !== base).map(c => c.faccion)) || base], ed = edicion || moda(ya.map(c => c.edicion).filter(Boolean)) || "";
    const total = () => Object.values(m.cartas).reduce((a, b) => a + b, 0), cuantas = f => juego.cartas.reduce((a, c) => a + (f(c) ? m.cartas[c.id] || 0 : 0), 0);
    const ajena = c => [...c.habilidades].some(h => h.faccion && !fs.includes(h.faccion) && ["criatura_propia", "todas_propias", "propio", ""].includes(h.objetivo) || h.si === "faccion" && !fs.includes(h.siFaccion));
    const vale = c => (c.tipo === "criatura" ? c.fuerza * 1.2 - Math.abs(c.coste - 2.5) * .7 : 1.5 - Math.abs(c.coste - 2) * .4) + (c.habilidades.length ? 1 : 0) + c.palabras.length * .6 - (c.palabras.some(p => ["solo_bloquea", "quieta"].includes(p)) ? 2 : 0) + (fs.includes(c.faccion) ? 4 : c.faccion === base ? 0 : -3) + (ed && c.edicion === ed ? 2 : ed ? -2 : 0);
    let todo = false;
    const lista = f => juego.cartas.filter(c => f(c) && (todo || !c.pendiente && !ajena(c) && !c.enRival)).sort((a, b) => vale(b) - vale(a));
    const llena = (f, hasta, max = r.copias) => { for (const c of lista(f)) while (total() < r.tamanoMazo && cuantas(f) < hasta && (m.cartas[c.id] || 0) < Math.min(max, copiasDe(juego, c))) m.cartas[c.id] = (m.cartas[c.id] || 0) + 1; };
    const n = p => Math.round(r.tamanoMazo * p), t = x => c => c.tipo === x;
    if (r.recurso === "cartas") llena(t("recurso"), n(.32));
    const cri = t("criatura"); llena(c => cri(c) && c.coste <= 2, n(.2)); llena(c => cri(c) && c.coste >= 5, n(.06), 2); llena(cri, n(.5));
    llena(t("arma"), n(.04), 1); llena(t("reliquia"), n(.04), 1); llena(t("hechizo"), n(.2), 2); llena(cri, r.tamanoMazo); llena(c => c.tipo !== "recurso", r.tamanoMazo);
    todo = true; if (r.recurso === "cartas") llena(t("recurso"), n(.32)); llena(cri, r.tamanoMazo); llena(() => true, r.tamanoMazo); return m;
  }
  /* Energías unidas: líneas evolutivas enteras de uno o dos tipos, entrenadores que se ejecutan y el resto energía. */
  function completarUnidas(juego, mazo, facciones, edicion) {
    const r = juego.reglas, m = { ...mazo, cartas: { ...mazo.cartas } }, porId = Object.fromEntries(juego.cartas.map(c => [c.id, c])), gris = juego.facciones[0].id, basicas = juego.cartas.filter(c => c.tipo === "recurso" && !c.da);
    const total = () => Object.values(m.cartas).reduce((a, b) => a + b, 0), suma = f => Object.entries(m.cartas).reduce((a, [k, n]) => a + (f(porId[k]) ? n : 0), 0), llamadas = c => juego.reglas.copiasPorNombre ? suma(x => x.nombre === c.nombre) : m.cartas[c.id] || 0;
    const pon = (c, n) => { while (n-- > 0 && total() < r.tamanoMazo && llamadas(c) < copiasDe(juego, c)) m.cartas[c.id] = (m.cartas[c.id] || 0) + 1; };
    const hayE = new Set(basicas.map(c => c.faccion)), votos = {}; for (const [k, n] of Object.entries(m.cartas)) { const c = porId[k]; if (c.tipo === "criatura") for (const a of c.ataques) for (const [f, q] of Object.entries(a.pide || {})) votos[f] = (votos[f] || 0) + q * n; }
    let fs = (facciones || []).filter(f => hayE.has(f)); if (!fs.length) fs = Object.keys(votos).filter(f => hayE.has(f)).sort((a, b) => votos[b] - votos[a]).slice(0, 2); if (!fs.length) fs = [(basicas[0] || { faccion: gris }).faccion]; fs = fs.slice(0, 2);
    /* Tipos cuya energía es especial (Oscuridad, Metal): van sus cuatro copias y un tipo compañero que sí tiene básica. */
    const raro = (facciones || []).find(f => !hayE.has(f) && juego.cartas.some(c => c.especial && c.faccion === f)), suE = raro && juego.cartas.find(c => c.especial && c.faccion === raro);
    if (raro) { const v = {}; for (const c of juego.cartas) if (c.tipo === "criatura" && c.faccion === raro) for (const a of c.ataques) for (const f of Object.keys(a.pide || {})) if (hayE.has(f)) v[f] = (v[f] || 0) + 1; fs = [raro, (facciones || []).find(f => hayE.has(f)) || Object.keys(v).sort((a, b) => v[b] - v[a])[0] || fs[0]]; pon(suE, copiasDe(juego, suE) - llamadas(suE)); }
    const paga = c => c.ataques.every(a => Object.keys(a.pide || {}).every(f => fs.includes(f))), util = c => !c.pendiente && !c.fosil && (c.ataques.length && c.ataques.some(a => !a.x && G.esperado(a) > 0)) && paga(c) && (fs.includes(c.faccion) || c.faccion === gris);
    const nota = c => Math.max(0, ...c.ataques.filter(a => !a.x).map(a => G.esperado(a) / (a.coste + 1.2))) + c.vida / 12 + (c.poderes || []).filter(p => p.k).length * 2 + (fs.includes(c.faccion) ? 3 : 0);
    const linea = c => { const l = [c]; let b = c; while (b.evolucionaDe) { const n = porId[b.evolucionaDe].nombre; b = juego.cartas.filter(x => x.nombre === n && (!edicion || x.edicion === edicion || x.id === l[l.length - 1].evolucionaDe)).sort((x, y) => (m.cartas[y.id] || 0) - (m.cartas[x.id] || 0) || (y.edicion === c.edicion) - (x.edicion === c.edicion) || nota(y) - nota(x))[0]; l.push(b); if (b.fosil) return null; } return l.reverse(); };
    const pide = (facciones || []).find(f => !hayE.has(f)), propia = c => +(!!pide && c.faccion === pide), cri = c => c.tipo === "criatura", quiero = Math.round(r.tamanoMazo * .37), suya = c => !edicion || c.edicion === edicion;
    /* Primero, lo que falta para que evolucione lo que ya está. */
    for (const [k, n] of Object.entries(m.cartas)) { const c = porId[k]; if (c && c.evolucionaDe) { const l = linea(c); if (l) l.slice(0, -1).forEach((b, i) => pon(b, Math.max(0, Math.min(4, n + l.length - 1 - i) - suma(x => x.nombre === b.nombre)))); } }
    const punta = juego.cartas.filter(c => cri(c) && c.evolucionaDe && util(c)).sort((a, b) => propia(b) - propia(a) || suya(b) - suya(a) || nota(b) - nota(a)), vistos = new Set(Object.keys(m.cartas).map(k => porId[k].nombre)); let lineas = 0;
    for (const c of punta) { if (lineas >= 2 || suma(cri) >= quiero - 6) break; const l = linea(c); if (!l || l.some(b => vistos.has(b.nombre)) || !l.slice(0, -1).every(paga)) continue; const n = l.length === 3 ? [4, 3, 2] : [4, 3]; l.forEach((b, i) => { pon(b, n[i]); vistos.add(b.nombre); }); lineas++; }
    for (const c of juego.cartas.filter(c => cri(c) && !c.evolucionaDe && util(c)).sort((a, b) => propia(b) - propia(a) || suya(b) - suya(a) || nota(b) - nota(a))) { if (suma(cri) >= quiero) break; if (vistos.has(c.nombre)) continue; pon(c, Math.min(c.vida > 60 ? 3 : 2, quiero - suma(cri))); vistos.add(c.nombre); }
    const pasos = c => JSON.stringify(c.pasos), valor = c => (c.maxMano !== undefined ? -4 : 0) + (pasos(c).includes('"robar"') ? 4 : 0) + (/"buscar"/.test(pasos(c)) ? 2 : 0) + (/"(atrapar|quitar|mas_dano)"/.test(pasos(c)) ? 3 : 0) + (/"(curar_a|cambiar)"/.test(pasos(c)) ? 2 : 0) - (/"(moneda|monedas)"/.test(pasos(c)) ? 2 : 0) - (/"(rival|sin_cartas|con|descartar|mano_a_mazo|adjuntar)"/.test(pasos(c)) ? 1.5 : 0);
    const apoyo = c => c.tipo === "hechizo" && !c.pendiente && (c.pasos.length || c.habilidades.length), tope = Math.round(r.tamanoMazo * .23), nombres = new Set(); for (const c of juego.cartas.filter(apoyo).sort((a, b) => suya(b) - suya(a) || valor(b) - valor(a))) { if (suma(x => x.tipo !== "criatura" && x.tipo !== "recurso") >= tope) break; if (nombres.has(c.nombre) || suma(x => x.nombre === c.nombre)) continue; nombres.add(c.nombre); pon(c, Math.min(valor(c) >= 4 ? 3 : 2, tope - suma(x => x.tipo !== "criatura" && x.tipo !== "recurso"))); }
    const e = fs.map(f => basicas.find(c => c.faccion === f && c.edicion === edicion) || basicas.find(c => c.faccion === f)).filter(Boolean); for (let i = 0; total() < r.tamanoMazo && e.length && i < 200; i++) pon(e[i % e.length], 1); return m;
  }
  function completarMazo(juego, mazo, facciones, edicion) {
    if (juego.cartas.length > 80 && juego.reglas.recurso === "unidas") return completarUnidas(juego, mazo, facciones, edicion);
    if (juego.cartas.length > 80) return completarGrande(juego, mazo, facciones, edicion);
    const r = juego.reglas, m = { ...mazo, cartas: { ...mazo.cartas } };
    const total = () => Object.values(m.cartas).reduce((a, b) => a + b, 0);
    const todos = juego.cartas.filter(c => c.tipo === "recurso"), suyos = todos.filter(c => (facciones || []).includes(c.faccion)), rec = suyos.length ? suyos : todos;
    if ((r.recurso === "cartas" || r.recurso === "unidas") && rec.length) {
      const ya = rec.reduce((a, c) => a + (m.cartas[c.id] || 0), 0), quiero = Math.round(r.tamanoMazo * .36);
      for (let i = ya; i < quiero && total() < r.tamanoMazo; i++) { const c = rec[i % rec.length]; m.cartas[c.id] = (m.cartas[c.id] || 0) + 1; }
    }
    const orden = juego.cartas.filter(c => c.tipo !== "recurso").sort((a, b) => ((facciones || []).includes(b.faccion) - (facciones || []).includes(a.faccion)) || (Math.abs(a.coste - 2.6) - Math.abs(b.coste - 2.6)));
    for (let v = 0; v < r.copias; v++) for (const c of orden) { if (total() >= r.tamanoMazo) return m; if ((m.cartas[c.id] || 0) <= v && v < copiasDe(juego, c)) m.cartas[c.id] = (m.cartas[c.id] || 0) + 1; }
    return m;
  }
  const api = { TIPOS, RAREZAS, FASES, REGLAS_PALABRA, DISPARADORES, OBJETIVOS, ELEGIBLES, CRIATURAS, EFECTOS, CONDICIONES, MOTIVOS, REGLAS, LIMITES, OPCIONES, POR, ZONAS, DESTINOS, DURA, CLASES, APOYO, deClase, nombreTipo, caben, id, normalizar, normHabilidad, revisar, validarMazo, copiasDe, sinCoste, tributosDe, textoHabilidad, completarMazo };
  g.Catalogo = api; if (typeof module === "object") module.exports = api;
})(globalThis);
