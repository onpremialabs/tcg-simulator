"use strict";
/* Juegos de partida. Solo datos: el motor no conoce ninguno de ellos. */
(function (g) {
  const C = g.Catalogo || require("./catalogo.js");
  const palabras = n => Object.entries(n).map(([regla, nombre]) => ({ id: regla, nombre, regla, habilidades: [] }));
  const fases = (...a) => a.map(([tipo, nombre]) => ({ tipo, nombre }));

  /* Mitos y Leyendas, Primera Era: cartas reales de El Reto a Espíritu de Dragón y reglas del manual oficial. */
  const m = (oro, l) => { const r = {}; l.trim().split(/\s+/).forEach(x => { const [i, n] = x.split("*"); r[i] = +n || 3; }); let q = 50 - Object.values(r).reduce((a, b) => a + b, 0); for (let i = 0; q > 0; i++, q--) { const o = oro[i % oro.length]; r[o] = (r[o] || 0) + 1; } return r; };
  /* Motivo de la ilustración generada, para las cartas que aún no llevan imagen. */
  const MOT = { arma: ["espada"], recurso: ["cristal", "torre", "bosque"], reliquia: ["torre", "ojo", "engranaje", "cristal"], hechizo: ["llama", "ola", "cristal", "ojo", "luna"], kami: ["volcan", "ola", "luna", "bosque", "llama"], xian: ["bosque", "ola", "ojo", "volcan"], criaturas: ["serpiente", "espectro", "ojo", "bosque"], campeon: ["torre", "espada", "volcan", "barco"], criatura: ["luna", "bosque", "volcan", "espectro", "serpiente"] };
  const motivo = (c, i) => { const l = MOT[c.t === "criatura" && MOT[c.r] ? c.r : c.t]; return l[i % l.length]; };
  function primera() {
    const datos = g.PrimeraEra || (typeof require === "function" ? require("./primera_era.js") : []);
    const oros = p => datos.filter(c => c.t === "recurso" && c.id.startsWith(p) && !c.x).map(c => c.id).slice(0, 6);
    return C.normalizar({
      id: "primera_era", nombre: "Mitos y Leyendas", descripcion: "De El Reto a Espíritu de Dragón: 1005 cartas en ocho ediciones. Tu mazo es tu castillo y pierdes cuando se vacía.",
      tema: { mesa: "#2b1c14", borde: "#e2b04a", dorso: "#3a1410" }, tipos: { criatura: "Aliado", hechizo: "Talismán", reliquia: "Tótem", recurso: "Oro" }, galeria: true,
      reglas: { vida: "mazo", tamanoMazo: 50, copias: 3, manoInicial: 8, limiteMano: 8, robo: 1, recurso: "cartas", nombreRecurso: "Oro", recursoInicial: 1, recursoMaximo: 20, combate: "bloqueo", choque: "comparacion", excedente: true, maxMesa: 10, limiteTurnos: 150, primeroRoba: true, primeroAtaca: true, guerra: true, mulligan: true, recursoDelMazo: true, recursoPrimero: true, fuerzaCero: true, activarAgota: false, recursoSinLimite: false },
      fases: fases(["enderezar", "Agrupación"], ["principal", "Vigilia"], ["combate", "Batalla Mitológica"], ["final", "Fase final"], ["robar", "Robar"]),
      facciones: [["neutral", "Sin raza", "#8a7a62"], ["vampiro", "Vampiro", "#8f2338"], ["cazador", "Cazador", "#5f6f3a"], ["licantropo", "Licántropo", "#7a5230"], ["chaman", "Chamán", "#2f8f86"], ["guerrero", "Guerrero", "#c4622f"], ["bestia", "Bestia", "#3d8a4f"], ["dios", "Dios", "#c79a2c"], ["abominacion", "Abominación", "#5a4a8f"], ["barbaro", "Bárbaro", "#2f6fb0"], ["caballero", "Caballero", "#6d7f92"], ["dragon", "Dragón", "#b0302a"], ["kami", "Kami", "#c2447a"], ["xian", "Xian", "#3a8f8a"], ["criaturas", "Criatura", "#6b7f2f"], ["campeon", "Campeón", "#a8641f"]].map(([id, nombre, color]) => ({ id, nombre, color })),
      palabras: palabras({ esquiva: "Imbloqueable", prisa: "Ataque inmediato", solo_bloquea: "Solo bloquea", debe_atacar: "Debe atacar", vuelve: "Vuelve a la defensa", caza: "Bloquea imbloqueables", porta2: "Dos armas", quieta: "Inmóvil", unica: "Carta única", sin_limite: "Sin límite de copias",
        bloquea2: "Bloquea a dos", bloquea2p: "Bloquea a dos por 1 Oro", bloquea_todos: "Bloquea a varios", debe_ser_bloqueada: "Debe ser bloqueado", porta_todas: "Armas sin límite", inmune_hechizos: "Inmune a Talismanes", firme: "No anulable", fiel: "No cambia de controlador", intocable: "Protegido de Aliados", absorbe: "Recibe todo el daño" }),
      cartas: datos.map((c, i) => ({ id: c.id, nombre: c.n, tipo: c.t, coste: c.c || 0, fuerza: c.f || 0, vida: 1, faccion: c.r || "neutral", sub: c.s, rareza: c.z || "comun", palabras: c.p || [], habilidades: c.h || [], pendiente: c.x || "", ambiente: c.a || "", imagen: c.i, completa: true, edicion: c.e, enRival: c.enRival, motivo: motivo(c, i), semilla: i + 1 })),
      mazos: [
        ["reto", "Leyendas de El Reto", "el", "el014 el099*2 el027*2 el138 el120 el098 el157*2 el142 el147 el083 el046 el031*2 el168*2 el114*2"],
        ["vampiros", "Vampiros (Mundo Gótico)", "mu", "mu072 mu150 mu154 mu161*2 mu149 mu084 mu071 mu078*2 mu073 mu146 mu019 mu030*1 mu128*2"],
        ["cazadores", "Cazadores (Mundo Gótico)", "mu", "mu092 mu094*2 mu096 mu174 mu095 mu110 mu098 mu097*2 mu091*3 mu099*2 mu031*1 mu033*1 mu030*1 mu019 mu029*1 mu141*2"],
        ["chamanes", "Chamanes (Ira del Nahual)", "ir", "ir055*2 ir056*2 ir058*1 ir060 ir068*2 ir052 ir053*2 ir062 ir067 ir064*2 ir099*2 ir025*2 ir034*2 ir038*2 ir007*1 ir002*2"],
        ["guerreros", "Guerreros (Ira del Nahual)", "ir", "ir071 ir077*2 ir080*2 ir102 ir074 ir094*2 ir075 ir089 ir091*2 ir096*2 ir046 ir038 ir002 ir011*1"],
        ["dioses", "Dioses (Ragnarok)", "ra", "ra097*2 ra105 ra090*2 ra091 ra065 ra015 ra101 ra100*2 ra063*2 ra102*2 ra040 ra087*2 ra083*2 ra085*1 ra050*1"],
        ["barbaros", "Bárbaros (Ragnarok)", "ra", "ra033*2 ra035*2 ra074*2 ra030*1 ra036 ra090 ra106 ra101 ra110 ra097*2 ra040*1 ra075 ra039*2 ra083*2 ra078*1"],
        ["abominaciones", "Abominaciones (Ragnarok)", "ra", "ra072 ra018 ra073 ra108*2 ra109 ra066*2 ra021*2 ra026 ra071 ra040*2 ra075*2 ra083*2 ra006*1 ra085*2"],
      ].map(([id, nombre, p, l]) => ({ id, nombre, cartas: m(oros(p), l) })),
    });
  }
  function pokemon() {
    const d = g.Pokemon || (typeof require === "function" ? require("./pokemon.js") : { cartas: [], mazos: [] });
    const ataque = a => ({ nombre: a.n, coste: a.c, pide: a.pide, dano: a.d, cifra: a.s ? (a.v || a.d) + a.s : a.d || "", pasos: a.p || [], ...(a.x ? { x: a.x } : {}), ...(a.si ? { si: a.si } : {}), ...(a.b ? { banca: true } : {}) });
    return C.normalizar({
      id: "pokemon", nombre: "Pokémon", descripcion: "De Base Set a Neo Destiny: 1070 cartas. Un Pokémon activo pelea, los demás esperan en la banca. Toma tus seis premios.",
      tema: { mesa: "#1f4f8f", borde: "#ffcb05", dorso: "#23407a" }, tipos: { criatura: "Pokémon", hechizo: "Entrenador", reliquia: "Estadio", arma: "Herramienta", recurso: "Energía" }, galeria: true,
      reglas: { vida: "premios", premios: 6, tamanoMazo: 60, copias: 4, copiasPorNombre: true, recursoSinLimite: true, manoInicial: 8, limiteMano: 60, recurso: "unidas", nombreRecurso: "Energía", combate: "activa", choque: "dano", maxMesa: 6, sinCartas: "pierde", primeroRoba: true, primeroAtaca: true, limiteTurnos: 200, bancaInicial: true, monedaInicio: false, extraMulligan: 2, muerteSubita: true },
      fases: fases(["enderezar", "Inicio"], ["robar", "Robo"], ["principal", "Preparación"], ["combate", "Ataque"], ["final", "Entre turnos"]),
      facciones: [["incoloro", "Incoloro", "#b9b3a4"], ["fuego", "Fuego", "#d9502b"], ["agua", "Agua", "#2f86d1"], ["planta", "Planta", "#4c9a3c"], ["rayo", "Rayo", "#e8bd24"], ["psiquico", "Psíquico", "#8d4fa3"], ["lucha", "Lucha", "#a8552c"], ["oscuridad", "Oscuridad", "#3b4654"], ["metal", "Metal", "#8796a3"]].map(([id, nombre, color]) => ({ id, nombre, color })),
      palabras: palabras({ unica: "Carta única" }),
      cartas: d.cartas.map((c, i) => ({ id: c.id, nombre: c.n, tipo: c.t, coste: 0, fuerza: 0, vida: c.v || 1, faccion: c.f, rareza: c.z, evolucionaDe: c.de || "", debil: c.w || "", resiste: c.k, retirada: c.r || 0, ataques: (c.a || []).map(ataque), poderes: c.p || [], pasos: c.s || [], palabras: c.u ? ["unica"] : [], pendiente: c.x || "", ambiente: c.g || "", imagen: c.i, completa: true, edicion: c.e, bebe: c.bebe, ...(c.o || {}), motivo: "luna", semilla: i + 1 })),
      mazos: d.mazos,
    });
  }
  const api = [
    { id: "primera", nombre: "Mitos y Leyendas", estilo: "Ocho ediciones", texto: "1005 cartas, de El Reto a Espíritu de Dragón, con las reglas del manual.", crear: primera },
    { id: "pokemon", nombre: "Pokémon", estilo: "Base Set a Neo Destiny", texto: "1070 cartas reales de las once primeras expansiones, con sus mazos temáticos.", crear: pokemon },
  ];
  /* Puntos de partida para crear un juego subiendo reglas y cartas: solo reglas, sin cartas ni mazos. */
  api.bases = [
    { id: "mitos", nombre: "Castillo y Oros, como Mitos y Leyendas", crear: () => C.normalizar({ nombre: "Mi juego", tema: { mesa: "#0b4a50", borde: "#ffc247", dorso: "#0a2b33" },
      reglas: { vida: "mazo", tamanoMazo: 50, copias: 3, manoInicial: 7, limiteMano: 8, recurso: "cartas", nombreRecurso: "Oro", recursoInicial: 1, recursoMaximo: 12, combate: "bloqueo", choque: "comparacion", excedente: true, maxMesa: 6 },
      fases: fases(["enderezar", "Agrupación"], ["robar", "Robo"], ["principal", "Vigilia"], ["combate", "Batalla"], ["final", "Fase final"]),
      facciones: [{ id: "bestia", nombre: "Bestia", color: "#c4542f" }, { id: "espiritu", nombre: "Espíritu", color: "#2f8fb0" }, { id: "brujo", nombre: "Brujo", color: "#7a4a8f" }, { id: "serpiente", nombre: "Serpiente", color: "#3d8a4f" }, { id: "tierra", nombre: "Tierra", color: "#c79a2c" }],
      palabras: palabras({ prisa: "Furia", esquiva: "Sigilo", barrera: "Amuleto", letal: "Mal de ojo", drenar: "Chupasangre", inmune: "Sagrada" }) }) },
    { id: "duelo", nombre: "Recurso que crece solo, como Hearthstone", crear: () => C.normalizar({ nombre: "Mi juego", tema: { mesa: "#7a2433", borde: "#ffd166", dorso: "#2a1020" },
      reglas: { vida: "puntos", puntosVida: 20, tamanoMazo: 30, copias: 2, manoInicial: 4, extraSegundo: 3, limiteMano: 8, recurso: "automatico", nombreRecurso: "Chispa", recursoMaximo: 8, combate: "directo", choque: "dano", danoPersiste: true, maxMesa: 6 },
      fases: fases(["enderezar", "Recarga"], ["robar", "Robo"], ["principal", "Taller"], ["combate", "Asalto"], ["principal", "Segundo taller"], ["final", "Cierre"]),
      facciones: [{ id: "automata", nombre: "Autómata", color: "#b8722c" }, { id: "fantasma", nombre: "Fantasma", color: "#3f7f9e" }, { id: "alquimia", nombre: "Alquimia", color: "#8a3b7a" }],
      palabras: palabras({ prisa: "Veloz", guardian: "Guardián", barrera: "Blindaje", letal: "Ácido", drenar: "Sifón", arrollar: "Arrolla", esquiva: "Etéreo" }) }) },
    { id: "liga", nombre: "Activa y banca, como Pokémon", crear: () => C.normalizar({ nombre: "Mi juego", tema: { mesa: "#1f5fa8", borde: "#ffd23f", dorso: "#c9342c" },
      reglas: { vida: "premios", premios: 6, tamanoMazo: 60, copias: 4, manoInicial: 7, limiteMano: 12, recurso: "unidas", nombreRecurso: "Energía", combate: "activa", choque: "dano", maxMesa: 6, sinCartas: "pierde", primeroRoba: true, limiteTurnos: 200 },
      fases: fases(["enderezar", "Inicio"], ["robar", "Robo"], ["principal", "Preparación"], ["combate", "Ataque"], ["final", "Entre turnos"]),
      facciones: [{ id: "fuego", nombre: "Fuego", color: "#d9482b" }, { id: "agua", nombre: "Agua", color: "#2f7fc4" }, { id: "planta", nombre: "Planta", color: "#3f9148" }, { id: "rayo", nombre: "Rayo", color: "#d9a514" }] }) },
    { id: "arcano", nombre: "Puntos y tributos, como Yu-Gi-Oh", crear: () => C.normalizar({ nombre: "Mi juego", tema: { mesa: "#4a2c6e", borde: "#f2a65a", dorso: "#7a3b16" },
      reglas: { vida: "puntos", puntosVida: 8000, tamanoMazo: 40, copias: 3, manoInicial: 5, limiteMano: 6, recurso: "ninguno", nombreRecurso: "Nivel", combate: "directo", choque: "posicion", directo: "sin_criaturas", invocaciones: 1, tributos: true, sinCartas: "pierde", maxMesa: 5, primeroRoba: false, limiteTurnos: 200 },
      fases: fases(["enderezar", "Espera"], ["robar", "Robo"], ["principal", "Principal 1"], ["combate", "Batalla"], ["principal", "Principal 2"], ["final", "Final"]),
      facciones: [{ id: "dragon", nombre: "Dragón", color: "#c23b3b" }, { id: "guerrero", nombre: "Guerrero", color: "#b8842f" }, { id: "hechicero", nombre: "Hechicero", color: "#6b4fc0" }, { id: "no_muerto", nombre: "No muerto", color: "#4f7a6a" }],
      palabras: palabras({ arrollar: "Perforar", barrera: "Escudo rúnico", inmune: "Intocable", esquiva: "Ataque directo" }) }) },
    { id: "blanco", nombre: "Reglas básicas", crear: () => C.normalizar({ nombre: "Mi juego", tema: { mesa: "#23407a", borde: "#ff8a5c", dorso: "#141f3d" },
      reglas: { tamanoMazo: 28, copias: 4, manoInicial: 4, extraSegundo: 2 },
      facciones: [{ id: "sol", nombre: "Sol", color: "#d9822b" }, { id: "sombra", nombre: "Sombra", color: "#5a4a8a" }],
      palabras: palabras({ prisa: "Prisa", guardian: "Guardián" }) }) },
  ];
  g.Plantillas = api; if (typeof module === "object") module.exports = api;
})(globalThis);
