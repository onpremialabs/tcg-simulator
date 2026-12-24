"use strict";
/* Vocabulario del creador: todo lo que una definición de juego puede usar. Sin DOM. */
(function (g) {
  const TIPOS = { criatura: "Criatura", hechizo: "Hechizo", reliquia: "Reliquia", trampa: "Trampa", recurso: "Recurso" };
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
  };
  const DISPARADORES = {
    al_entrar: "Al jugarse", al_atacar: "Al atacar", al_morir: "Al morir",
    inicio_turno: "Al inicio de tu turno", fin_turno: "Al final de tu turno",
    activada: "Activada (pagando)", continua: "Continua",
    rival_ataca: "Trampa: cuando el rival ataca", rival_invoca: "Trampa: cuando el rival juega una criatura",
  };
  const OBJETIVOS = {
    criatura_rival: "una criatura rival", criatura_propia: "una criatura tuya", criatura: "una criatura",
    cualquiera: "una criatura o el rival", rival: "el rival", propio: "tú", si_misma: "esta carta",
    todas_rivales: "todas las criaturas rivales", todas_propias: "todas tus criaturas",
    azar_rival: "una criatura rival al azar", causante: "la criatura que activó la trampa",
  };
  const ELEGIBLES = ["criatura_rival", "criatura_propia", "criatura", "cualquiera"];
  const CRIATURAS = ["criatura_rival", "criatura_propia", "criatura", "si_misma", "todas_rivales", "todas_propias", "azar_rival", "causante"];
  /* obj: objetivos admitidos; [] = no necesita. txt recibe (n, objetivo, ctx). */
  const EFECTOS = {
    danar: { nombre: "Hacer daño", n: 1, obj: ["cualquiera", "criatura_rival", "criatura", "rival", "todas_rivales", "azar_rival", "causante", "propio"], txt: (n, o) => `hace ${n} de daño a ${o === "propio" ? "ti" : OBJETIVOS[o]}` },
    curar: { nombre: "Curar", n: 1, obj: ["propio", "criatura_propia", "todas_propias", "si_misma"], txt: (n, o) => o === "propio" ? `recuperas ${n} de vida` : `cura ${n} a ${OBJETIVOS[o]}` },
    robar: { nombre: "Robar cartas", n: 1, obj: [], txt: n => `robas ${n} ${n === 1 ? "carta" : "cartas"}` },
    descartar: { nombre: "El rival descarta", n: 1, obj: [], txt: n => `el rival descarta ${n} ${n === 1 ? "carta" : "cartas"} al azar` },
    moler: { nombre: "Botar del mazo rival", n: 1, obj: [], txt: n => `el rival bota ${n} ${n === 1 ? "carta" : "cartas"} de su mazo` },
    potenciar: { nombre: "Potenciar", n: 1, obj: ["criatura_propia", "si_misma", "todas_propias", "criatura"], txt: (n, o) => `${OBJETIVOS[o]} ${o === "todas_propias" ? "ganan" : "gana"} +${n} de fuerza` },
    debilitar: { nombre: "Debilitar", n: 1, obj: ["criatura_rival", "todas_rivales", "azar_rival", "criatura", "causante"], txt: (n, o) => `${OBJETIVOS[o]} ${o === "todas_rivales" ? "pierden" : "pierde"} ${n} de fuerza` },
    destruir: { nombre: "Destruir", n: 0, obj: ["criatura_rival", "criatura", "criatura_propia", "todas_rivales", "azar_rival", "causante", "si_misma"], txt: (n, o) => `destruye ${o.startsWith("todas") ? "" : "a "}${OBJETIVOS[o]}`.replace("  ", " ") },
    devolver: { nombre: "Devolver a la mano", n: 0, obj: ["criatura_rival", "criatura", "criatura_propia", "azar_rival", "causante"], txt: (n, o) => `devuelve ${OBJETIVOS[o]} a la mano de su dueño` },
    silenciar: { nombre: "Silenciar", n: 0, obj: ["criatura_rival", "criatura", "todas_rivales", "azar_rival", "causante"], txt: (n, o) => `${OBJETIVOS[o]} ${o === "todas_rivales" ? "pierden" : "pierde"} sus palabras clave y habilidades` },
    recurso: { nombre: "Ganar recurso", n: 1, obj: [], txt: (n, o, x) => `ganas ${n} de ${x.juego.reglas.nombreRecurso} este turno` },
    detener: { nombre: "Detener el ataque", n: 0, obj: [], txt: () => "detiene el ataque" },
    invocar: { nombre: "Invocar criatura", n: 1, obj: [], carta: true, txt: (n, o, x) => `invoca ${n === 1 ? "" : n + " × "}${(x.juego.cartas.find(c => c.id === x.hab.carta) || {}).nombre || "(elige una criatura)"}` },
  };
  const CONDICIONES = {
    "": "Siempre", faccion: "Si controlas criaturas de una facción", mesa: "Si controlas criaturas",
    vida_baja: "Si tu vida es baja", mano_vacia: "Si no tienes cartas en la mano",
  };
  const MOTIVOS = { volcan: "Volcán", luna: "Luna", ola: "Ola", barco: "Barco", bosque: "Bosque", ojo: "Ojo", serpiente: "Serpiente", llama: "Llama", cristal: "Cristal", torre: "Torre", engranaje: "Engranaje", espectro: "Espectro", espada: "Espada" };

  const REGLAS = {
    vida: "puntos", puntosVida: 20, tamanoMazo: 30, copias: 3, manoInicial: 5, limiteMano: 8, extraSegundo: 0, robo: 1,
    premios: 6, sinCartas: "dano", invocaciones: 0, tributos: false, directo: "siempre",
    primeroRoba: false, primeroAtaca: false, recurso: "automatico", nombreRecurso: "Energía",
    recursoInicial: 0, recursoMaximo: 10, combate: "directo", choque: "dano", excedente: false,
    danoPersiste: true, maxMesa: 6, limiteTurnos: 80,
  };
  const LIMITES = { premios: [1, 12], invocaciones: [0, 5], puntosVida: [1, 20000], tamanoMazo: [10, 100], copias: [1, 10], manoInicial: [1, 10], limiteMano: [1, 12], robo: [0, 5], extraSegundo: [0, 5], recursoInicial: [0, 10], recursoMaximo: [1, 20], maxMesa: [1, 7], limiteTurnos: [10, 300] };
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
    if (cuando === "continua" && efecto !== "potenciar") cuando = "al_entrar";
    const r = { cuando, efecto, n: ef.n ? ent(h.n, 1, efecto === "invocar" ? 7 : ["robar", "descartar", "moler", "recurso"].includes(efecto) ? 20 : 9999, 1) : 0, objetivo: ef.obj.includes(h.objetivo) ? h.objetivo : ef.obj[0] || "" };
    if (cuando === "continua") r.objetivo = "todas_propias";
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
    const cartas = lista(j.cartas).slice(0, 400).map(c => ({
      id: unico(c.id, "c"), nombre: cad(c.nombre, 40, "Sin nombre"), tipo: clave(c.tipo, TIPOS, "criatura"),
      coste: ent(c.coste, 0, 20, 1), fuerza: ent(c.fuerza, 0, 9999, 1), vida: ent(c.vida, 0, 9999, 1),
      evolucionaDe: cad(c.evolucionaDe, 60, ""), debil: facciones.some(f => f.id === c.debil) ? c.debil : "", retirada: ent(c.retirada, 0, 9, 1),
      ataques: lista(c.ataques).slice(0, 3).map(a => { const x = { nombre: cad(a.nombre, 30, "Ataque"), coste: ent(a.coste, 0, 12, 1), propias: ent(a.propias, 0, 12, 0), dano: ent(a.dano, 0, 9999, 10), hab: a.hab && typeof a.hab === "object" ? { ...normHabilidad(a.hab), cuando: "al_atacar" } : null }; x.propias = Math.min(x.propias, x.coste); return x; }),
      pendiente: cad(c.pendiente, 700, ""),
      faccion: facciones.some(f => f.id === c.faccion) ? c.faccion : facciones[0].id,
      rareza: clave(c.rareza, RAREZAS, "comun"),
      palabras: Array.isArray(c.palabras) ? [...new Set(c.palabras)].filter(p => palabras.some(x => x.id === p)) : [],
      habilidades: lista(c.habilidades).slice(0, 4).map(normHabilidad),
      ambiente: cad(c.ambiente, 160, ""), motivo: clave(c.motivo, MOTIVOS, "luna"), semilla: ent(c.semilla, 0, 1e6, 1),
      imagen: cad(c.imagen, 60, ""), completa: c.completa === true,
    }));
    for (const c of cartas) { const b = cartas.find(x => x.id === c.evolucionaDe); if (c.tipo !== "criatura" || !b || b === c || b.tipo !== "criatura") c.evolucionaDe = ""; }
    if (reglas.combate === "activa" && reglas.choque !== "dano") reglas.choque = "dano";
    const tiposCarta = Object.fromEntries(cartas.map(c => [c.id, c]));
    const mazos = lista(j.mazos).slice(0, 40).map(m => {
      const n = {};
      for (const [k, v] of Object.entries(m.cartas || {})) if (Object.hasOwn(tiposCarta, k)) { const x = ent(v, 0, 100, 0); if (x) n[k] = x; }
      return { id: unico(m.id, "m"), nombre: cad(m.nombre, 40, "Mazo"), cartas: n };
    });
    let fases = lista(j.fases).filter(f => Object.hasOwn(FASES, f.tipo)).slice(0, 12).map(f => ({ tipo: f.tipo, nombre: cad(f.nombre, 24, FASES[f.tipo].nombre) }));
    if (!fases.length) fases = ["enderezar", "robar", "principal", "combate", "final"].map(t => ({ tipo: t, nombre: FASES[t].nombre }));
    const imagenes = {};
    for (const [k, v] of Object.entries(j.imagenes || {})) if (/^[\w-]{1,60}$/.test(k) && typeof v === "string" && /^data:image\/(png|jpeg|webp);base64,[\w+/=]+$/.test(v)) imagenes[k] = v;
    const t = j.tema || {};
    return {
      formato: "taller-tcg/1", id: cad(j.id, 60, "") || id("j"), nombre: cad(j.nombre, 50, "Juego sin nombre"), descripcion: cad(j.descripcion, 300, ""),
      tema: { mesa: color(t.mesa, "#0b4a50"), borde: color(t.borde, "#ff6a48"), dorso: color(t.dorso, "#0a2b33") },
      reglas, fases, facciones, palabras, cartas, mazos, imagenes,
    };
  }
  const copiasDe = (juego, c) => c.tipo === "recurso" ? Infinity : juego.reglas.copias;
  function validarMazo(juego, m) {
    const e = [], total = Object.values(m.cartas).reduce((a, b) => a + b, 0);
    if (total !== juego.reglas.tamanoMazo) e.push(`tiene ${total} cartas y el juego pide ${juego.reglas.tamanoMazo}`);
    for (const [k, n] of Object.entries(m.cartas)) { const c = juego.cartas.find(x => x.id === k); if (c && n > copiasDe(juego, c)) e.push(`lleva ${n} copias de «${c.nombre}» y el máximo es ${juego.reglas.copias}`); }
    if (juego.reglas.combate === "activa" && !juego.cartas.some(c => m.cartas[c.id] && c.tipo === "criatura" && !c.evolucionaDe)) e.push("no lleva ninguna criatura básica con la que empezar");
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
      if (r.combate === "activa" && c.tipo === "criatura" && !c.ataques.length) add(false, c.nombre, "no tiene ataques");
      if (c.tipo === "trampa" && !c.habilidades.some(h => h.cuando.startsWith("rival_"))) add(false, c.nombre, "es una trampa que nada activa");
      if (c.tipo === "hechizo" && !c.habilidades.some(h => h.cuando === "al_entrar")) add(false, c.nombre, "es un hechizo sin habilidad «Al jugarse»: no hace nada");
      if (r.recurso === "automatico" && c.tipo !== "recurso" && c.coste > r.recursoMaximo) add(false, c.nombre, `cuesta ${c.coste} y el recurso llega como máximo a ${r.recursoMaximo}`);
      for (const h of c.habilidades) if (h.efecto === "invocar" && !juego.cartas.some(x => x.id === h.carta && x.tipo === "criatura")) add(false, c.nombre, "invoca una criatura que no existe");
    }
    for (const m of juego.mazos) for (const e of validarMazo(juego, m)) add(false, `Mazo ${m.nombre}`, e);
    return p;
  }
  function textoHabilidad(juego, h) {
    const f = i => (juego.facciones.find(x => x.id === i) || {}).nombre || "?";
    let t = EFECTOS[h.efecto].txt(h.n, h.objetivo, { juego, hab: h });
    if (h.faccion) t += ` (solo ${f(h.faccion)})`;
    if (h.tope !== undefined) t += ` (de fuerza ${h.tope} o menos)`;
    const si = { faccion: `si controlas ${h.siN} o más de ${f(h.siFaccion)}, `, mesa: `si controlas ${h.siN} o más criaturas, `, vida_baja: `si tu vida es ${h.siN} o menos, `, mano_vacia: "si no tienes cartas en la mano, " }[h.si] || "";
    const pre = { al_entrar: "", activada: sinCoste(juego.reglas) ? "Una vez por turno: " : `${h.coste} de ${juego.reglas.nombreRecurso}: `, rival_ataca: "Cuando el rival ataca, ", rival_invoca: "Cuando el rival juega una criatura, ", continua: "" }[h.cuando] ?? DISPARADORES[h.cuando] + ", ";
    const s = pre + si + t;
    return s[0].toUpperCase() + s.slice(1) + ".";
  }
  /* Completa un mazo hasta el tamaño del juego, con curva de coste razonable. */
  function completarMazo(juego, mazo, facciones) {
    const r = juego.reglas, m = { ...mazo, cartas: { ...mazo.cartas } };
    const total = () => Object.values(m.cartas).reduce((a, b) => a + b, 0);
    const todos = juego.cartas.filter(c => c.tipo === "recurso"), suyos = todos.filter(c => (facciones || []).includes(c.faccion)), rec = suyos.length ? suyos : todos;
    if ((r.recurso === "cartas" || r.recurso === "unidas") && rec.length) {
      const ya = rec.reduce((a, c) => a + (m.cartas[c.id] || 0), 0), quiero = Math.round(r.tamanoMazo * .36);
      for (let i = ya; i < quiero && total() < r.tamanoMazo; i++) { const c = rec[i % rec.length]; m.cartas[c.id] = (m.cartas[c.id] || 0) + 1; }
    }
    const orden = juego.cartas.filter(c => c.tipo !== "recurso").sort((a, b) => ((facciones || []).includes(b.faccion) - (facciones || []).includes(a.faccion)) || (Math.abs(a.coste - 2.6) - Math.abs(b.coste - 2.6)));
    for (let v = 0; v < r.copias; v++) for (const c of orden) { if (total() >= r.tamanoMazo) return m; if ((m.cartas[c.id] || 0) <= v) m.cartas[c.id] = (m.cartas[c.id] || 0) + 1; }
    return m;
  }
  const api = { TIPOS, RAREZAS, FASES, REGLAS_PALABRA, DISPARADORES, OBJETIVOS, ELEGIBLES, CRIATURAS, EFECTOS, CONDICIONES, MOTIVOS, REGLAS, LIMITES, OPCIONES, id, normalizar, normHabilidad, revisar, validarMazo, copiasDe, sinCoste, tributosDe, textoHabilidad, completarMazo };
  g.Catalogo = api; if (typeof module === "object") module.exports = api;
})(globalThis);
