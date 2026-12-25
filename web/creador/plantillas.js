"use strict";
/* Juegos de partida. Solo datos: el motor no conoce ninguno de ellos. */
(function (g) {
  const C = g.Catalogo || require("./catalogo.js");
  let s = 0;
  const h = (cuando, efecto, n, objetivo, x) => ({ cuando, efecto, n, objetivo, ...x });
  const k = (id, nombre, tipo, coste, fuerza, vida, faccion, motivo, palabras, habilidades, rareza, ambiente) => ({ id, nombre, tipo, coste, fuerza, vida, faccion, motivo, palabras: palabras || [], habilidades: habilidades || [], rareza: rareza || "comun", ambiente: ambiente || "", semilla: ++s * 37 });
  const E = "al_entrar";
  const palabras = n => Object.entries(n).map(([regla, nombre]) => ({ id: regla, nombre, regla, habilidades: [] }));
  const fases = (...a) => a.map(([tipo, nombre]) => ({ tipo, nombre }));

  /* Mitos y Leyendas, Primera Era: cartas reales de El Reto a Ragnarok y reglas del manual oficial. */
  const m = (oro, l) => { const r = {}; l.trim().split(/\s+/).forEach(x => { const [i, n] = x.split("*"); r[i] = +n || 3; }); let q = 50 - Object.values(r).reduce((a, b) => a + b, 0); for (let i = 0; q > 0; i++, q--) { const o = oro[i % oro.length]; r[o] = (r[o] || 0) + 1; } return r; };
  function primera() {
    const datos = g.PrimeraEra || (typeof require === "function" ? require("./primera_era.js") : []);
    const oros = p => datos.filter(c => c.t === "recurso" && c.id.startsWith(p) && !c.x).map(c => c.id).slice(0, 6);
    return C.normalizar({
      id: "primera_era", nombre: "Mitos y Leyendas", descripcion: "Primera Era, de El Reto a Ragnarok: 599 cartas. Tu mazo es tu castillo y pierdes cuando se vacía.",
      tema: { mesa: "#2b1c14", borde: "#e2b04a", dorso: "#3a1410" }, tipos: { criatura: "Aliado", hechizo: "Talismán", reliquia: "Tótem", recurso: "Oro" }, galeria: true,
      reglas: { vida: "mazo", tamanoMazo: 50, copias: 3, manoInicial: 8, limiteMano: 8, robo: 1, recurso: "cartas", nombreRecurso: "Oro", recursoInicial: 1, recursoMaximo: 20, combate: "bloqueo", choque: "comparacion", excedente: true, maxMesa: 10, limiteTurnos: 150, primeroRoba: true, primeroAtaca: true, guerra: true, mulligan: true, recursoDelMazo: true, recursoPrimero: true, fuerzaCero: true, activarAgota: false, recursoSinLimite: false },
      fases: fases(["enderezar", "Agrupación"], ["principal", "Vigilia"], ["combate", "Batalla Mitológica"], ["final", "Fase final"], ["robar", "Robar"]),
      facciones: [["neutral", "Sin raza", "#8a7a62"], ["vampiro", "Vampiro", "#8f2338"], ["cazador", "Cazador", "#5f6f3a"], ["licantropo", "Licántropo", "#7a5230"], ["chaman", "Chamán", "#2f8f86"], ["guerrero", "Guerrero", "#c4622f"], ["bestia", "Bestia", "#3d8a4f"], ["dios", "Dios", "#c79a2c"], ["abominacion", "Abominación", "#5a4a8f"], ["barbaro", "Bárbaro", "#2f6fb0"], ["caballero", "Caballero", "#6d7f92"], ["dragon", "Dragón", "#b0302a"]].map(([id, nombre, color]) => ({ id, nombre, color })),
      palabras: palabras({ esquiva: "Imbloqueable", prisa: "Ataque inmediato", solo_bloquea: "Solo bloquea", debe_atacar: "Debe atacar", vuelve: "Vuelve a la defensa", caza: "Bloquea imbloqueables", porta2: "Dos armas", quieta: "Inmóvil", unica: "Carta única", sin_limite: "Sin límite de copias" }),
      cartas: datos.map((c, i) => ({ id: c.id, nombre: c.n, tipo: c.t, coste: c.c || 0, fuerza: c.f || 0, vida: 1, faccion: c.r || "neutral", rareza: c.z || "comun", palabras: c.p || [], habilidades: c.h || [], pendiente: c.x || "", ambiente: c.a || "", imagen: c.i, completa: true, edicion: c.e, enRival: c.enRival, motivo: c.t === "arma" ? "espada" : c.t === "recurso" ? "cristal" : "luna", semilla: i + 1 })),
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
  function mitos() {
    const j = C.normalizar({
      id: "mitos_del_sur", nombre: "Mitos del Sur", descripcion: "Tu mazo es tu castillo: cada golpe bota cartas y pierdes cuando se vacía. Gana la criatura más fuerte y la diferencia daña al rival.",
      tema: { mesa: "#0b4a50", borde: "#ffc247", dorso: "#0a2b33" },
      reglas: { vida: "mazo", tamanoMazo: 50, copias: 3, manoInicial: 7, limiteMano: 8, recurso: "cartas", nombreRecurso: "Oro", recursoInicial: 1, recursoMaximo: 12, combate: "bloqueo", choque: "comparacion", excedente: true, maxMesa: 6 },
      fases: fases(["enderezar", "Agrupación"], ["robar", "Robo"], ["principal", "Vigilia"], ["combate", "Batalla"], ["final", "Fase final"]),
      facciones: [{ id: "bestia", nombre: "Bestia", color: "#c4542f" }, { id: "espiritu", nombre: "Espíritu", color: "#2f8fb0" }, { id: "brujo", nombre: "Brujo", color: "#7a4a8f" }, { id: "serpiente", nombre: "Serpiente", color: "#3d8a4f" }, { id: "tierra", nombre: "Tierra", color: "#c79a2c" }],
      palabras: palabras({ prisa: "Furia", esquiva: "Sigilo", barrera: "Amuleto", letal: "Mal de ojo", drenar: "Chupasangre", inmune: "Sagrada" }),
      cartas: [
        k("oro", "Oro", "recurso", 0, 0, 1, "tierra", "cristal", [], [], "comun", "Riqueza de la tierra."),
        k("cuero", "El Cuero", "criatura", 3, 4, 1, "bestia", "ola", [], [], "comun", "Se extiende sobre el lago como una manta."),
        k("colocolo", "Colo Colo", "criatura", 1, 1, 1, "bestia", "ojo", [], [h("al_morir", "robar", 1)], "comun", "Nace de un huevo de gallo."),
        k("alicanto", "Alicanto", "criatura", 2, 2, 1, "bestia", "cristal", [], [h(E, "robar", 1)], "rara", "Guía al minero honrado."),
        k("camahueto", "Camahueto", "criatura", 5, 5, 1, "bestia", "ola", [], [h("al_atacar", "potenciar", 1, "si_misma")], "rara", "Baja al mar rompiéndolo todo."),
        k("piuchen", "Piuchén", "criatura", 3, 3, 1, "bestia", "luna", ["drenar", "esquiva"], [], "rara", "Silba antes de morder."),
        k("guallipen", "Guallipén", "criatura", 2, 3, 1, "bestia", "bosque", [], [], "comun", "Mitad oveja, mitad ternero."),
        k("carbunclo", "Carbunclo", "criatura", 1, 1, 1, "bestia", "llama", ["prisa"], [], "comun", "Una luz que huye entre las piedras."),
        k("pincoya", "La Pincoya", "criatura", 2, 1, 1, "espiritu", "ola", [], [h(E, "curar", 3, "propio")], "rara", "Si baila mirando al mar, habrá abundancia."),
        k("anchimallen", "Anchimallén", "criatura", 2, 2, 1, "espiritu", "llama", ["prisa"], [], "comun", "Fuego pequeño que corre por el campo."),
        k("caleuche", "El Caleuche", "criatura", 6, 6, 1, "espiritu", "barco", ["esquiva"], [h(E, "devolver", 0, "criatura_rival")], "epica", "Navega iluminado bajo el agua."),
        k("pillan", "Pillán", "criatura", 5, 5, 1, "espiritu", "volcan", ["inmune"], [h("inicio_turno", "moler", 1)], "epica", "Vive en el volcán."),
        k("llorona", "Llorona", "criatura", 3, 2, 1, "espiritu", "espectro", ["barrera"], [h(E, "descartar", 1)], "comun", "Su llanto se oye junto al río."),
        k("trauco", "El Trauco", "criatura", 3, 3, 1, "brujo", "bosque", ["letal"], [], "rara", "Su mirada basta."),
        k("fiura", "La Fiura", "criatura", 2, 2, 1, "brujo", "bosque", [], [h(E, "debilitar", 1, "criatura_rival")], "comun", "Aliento que tuerce los huesos."),
        k("invunche", "Invunche", "criatura", 4, 5, 1, "brujo", "ojo", [], [h("al_morir", "moler", 2)], "rara", "Guarda la cueva de los brujos."),
        k("voladora", "La Voladora", "criatura", 2, 2, 1, "brujo", "luna", ["esquiva"], [], "comun", "Lleva recados convertida en bauda."),
        k("kalku", "Kalku", "criatura", 4, 3, 1, "brujo", "ojo", [], [h(E, "destruir", 0, "azar_rival")], "epica", "Heredó el oficio."),
        k("caicai", "Cai-Cai Vilu", "criatura", 7, 8, 1, "serpiente", "serpiente", [], [h(E, "moler", 4)], "epica", "Levantó las aguas."),
        k("trentren", "Tren-Tren Vilu", "criatura", 7, 7, 1, "serpiente", "serpiente", ["inmune"], [h(E, "curar", 5, "propio")], "epica", "Alzó los cerros para salvarlos."),
        k("culebron", "Culebrón", "criatura", 4, 5, 1, "serpiente", "serpiente", [], [], "comun", "Cuida entierros de plata."),
        k("basilisco", "Basilisco", "criatura", 3, 2, 1, "serpiente", "ojo", ["letal", "barrera"], [], "rara", "Cresta de gallo, cuerpo de culebra."),
        k("lampalagua", "Lampalagua", "criatura", 2, 2, 1, "serpiente", "ola", [], [h(E, "moler", 1)], "comun", "Se bebe los ríos."),
        k("machitun", "Machitún", "hechizo", 2, 0, 1, "tierra", "llama", [], [h(E, "curar", 5, "propio")], "comun", "El kultrún marca el paso."),
        k("nguillatun", "Nguillatún", "hechizo", 2, 0, 1, "tierra", "bosque", [], [h(E, "robar", 2)], "comun", "Rogativa de toda la comunidad."),
        k("maldicion", "Maldición", "hechizo", 3, 0, 1, "brujo", "ojo", [], [h(E, "destruir", 0, "criatura_rival")], "rara", "Nadie supo quién la echó."),
        k("maremoto", "Maremoto", "hechizo", 4, 0, 1, "serpiente", "ola", [], [h(E, "debilitar", 2, "todas_rivales")], "epica", "Primero el mar se recoge."),
        k("canelo", "Canelo sagrado", "reliquia", 3, 0, 1, "tierra", "bosque", [], [h("continua", "potenciar", 1, "todas_propias")], "rara", "El árbol de las machis."),
      ],
    });
    j.mazos = [mazo(j, "Bestias y espíritus", ["bestia", "espiritu", "tierra"]), mazo(j, "Brujos y serpientes", ["brujo", "serpiente", "tierra"])];
    return j;
  }
  function duelo() {
    const j = C.normalizar({
      id: "duelo_rapido", nombre: "Duelo Rápido", descripcion: "Partidas cortas a 20 puntos. La energía crece sola y cada criatura elige a quién ataca.",
      tema: { mesa: "#7a2433", borde: "#ffd166", dorso: "#2a1020" },
      reglas: { vida: "puntos", puntosVida: 20, tamanoMazo: 30, copias: 2, manoInicial: 4, extraSegundo: 3, limiteMano: 8, recurso: "automatico", nombreRecurso: "Chispa", recursoMaximo: 8, combate: "directo", choque: "dano", danoPersiste: true, maxMesa: 6 },
      fases: fases(["enderezar", "Recarga"], ["robar", "Robo"], ["principal", "Taller"], ["combate", "Asalto"], ["principal", "Segundo taller"], ["final", "Cierre"]),
      facciones: [{ id: "automata", nombre: "Autómata", color: "#b8722c" }, { id: "fantasma", nombre: "Fantasma", color: "#3f7f9e" }, { id: "alquimia", nombre: "Alquimia", color: "#8a3b7a" }],
      palabras: [...palabras({ prisa: "Veloz", guardian: "Guardián", barrera: "Blindaje", letal: "Ácido", drenar: "Sifón", arrollar: "Arrolla", esquiva: "Etéreo" }), { id: "chatarra", nombre: "Chatarra", regla: "", habilidades: [h("al_morir", "invocar", 1, "", { carta: "tuerca" })] }],
      cartas: [
        k("tuerca", "Tuerca viva", "criatura", 1, 1, 1, "automata", "engranaje", [], [], "comun", "Lo que sobra, camina."),
        k("centinela", "Centinela de bronce", "criatura", 2, 1, 4, "automata", "torre", ["guardian"], [], "comun", "No duerme, solo se oxida."),
        k("chispero", "Chispero veloz", "criatura", 1, 2, 1, "automata", "llama", ["prisa"], [], "comun"),
        k("forjador", "Forjador de chispas", "criatura", 3, 2, 3, "automata", "llama", [], [h("activada", "potenciar", 1, "criatura_propia", { coste: 1 })], "rara"),
        k("coloso", "Coloso de hierro", "criatura", 5, 5, 6, "automata", "torre", ["guardian"], [], "rara"),
        k("excavadora", "Excavadora", "criatura", 4, 5, 3, "automata", "engranaje", ["arrollar"], [], "comun"),
        k("armadillo", "Armadillo mecánico", "criatura", 3, 3, 2, "automata", "engranaje", ["chatarra", "barrera"], [], "rara"),
        k("titan", "Titán del ocaso", "criatura", 7, 7, 7, "automata", "volcan", ["arrollar", "chatarra"], [], "epica", "Su sombra llega antes."),
        k("vigia", "Vigía espectral", "criatura", 3, 2, 3, "fantasma", "espectro", [], [h(E, "robar", 1)], "comun"),
        k("asaltante", "Asaltante sombrío", "criatura", 2, 3, 2, "fantasma", "espada", [], [], "comun"),
        k("susurro", "Susurro", "criatura", 2, 2, 2, "fantasma", "espectro", ["esquiva"], [], "comun"),
        k("banshee", "Banshee", "criatura", 4, 3, 3, "fantasma", "luna", [], [h(E, "silenciar", 0, "criatura_rival")], "rara"),
        k("vampiro", "Conde pálido", "criatura", 5, 4, 5, "fantasma", "luna", ["drenar"], [], "epica"),
        k("eco", "Eco", "criatura", 1, 1, 2, "fantasma", "espectro", [], [h("al_morir", "robar", 1)], "comun"),
        k("homunculo", "Homúnculo", "criatura", 2, 2, 3, "alquimia", "cristal", [], [], "comun"),
        k("boticaria", "Boticaria", "criatura", 3, 2, 4, "alquimia", "cristal", [], [h("fin_turno", "curar", 1, "propio")], "rara"),
        k("limo", "Limo corrosivo", "criatura", 3, 1, 3, "alquimia", "ojo", ["letal"], [], "rara"),
        k("quimera", "Quimera", "criatura", 6, 5, 5, "alquimia", "serpiente", ["prisa"], [h(E, "danar", 2, "todas_rivales")], "epica"),
        k("descarga", "Descarga", "hechizo", 2, 0, 1, "automata", "llama", [], [h(E, "danar", 3, "cualquiera")], "comun"),
        k("purga", "Purga", "hechizo", 4, 0, 1, "alquimia", "volcan", [], [h(E, "destruir", 0, "criatura_rival")], "rara"),
        k("centella", "Centella doble", "hechizo", 3, 0, 1, "fantasma", "luna", [], [h(E, "robar", 2)], "comun"),
        k("tonico", "Tónico", "hechizo", 1, 0, 1, "alquimia", "cristal", [], [h(E, "curar", 4, "propio")], "comun"),
        k("estandarte", "Estandarte de cobre", "reliquia", 3, 0, 1, "automata", "espada", [], [h("continua", "potenciar", 1, "todas_propias")], "epica"),
        k("alambique", "Alambique", "reliquia", 2, 0, 1, "alquimia", "cristal", [], [h("activada", "danar", 1, "cualquiera", { coste: 2 })], "rara"),
      ],
    });
    j.mazos = [mazo(j, "Taller de autómatas", ["automata"]), mazo(j, "Niebla y veneno", ["fantasma", "alquimia"])];
    return j;
  }
  const mazo = (j, nombre, f) => C.completarMazo(j, { id: C.id("m"), nombre, cartas: {} }, f);
  /* Estilo Pokémon: criatura activa y banca, energías unidas, evoluciones, debilidad y premios. */
  function liga() {
    const at = (nombre, coste, propias, dano, hab) => ({ nombre, coste, propias, dano, hab: hab || null });
    const b = (id, nombre, faccion, motivo, ps, debil, retirada, ataques, de, rareza) => ({ ...k(id, nombre, "criatura", 0, 0, ps, faccion, motivo, [], [], rareza || (de ? "rara" : "comun")), debil, retirada, ataques, evolucionaDe: de || "" });
    const en = (id, n, f, m) => k(id, "Energía " + n, "recurso", 0, 0, 1, f, m), x = (id, n, f, m, ...hs) => k(id, n, "hechizo", 0, 0, 1, f, m, [], hs);
    const j = C.normalizar({
      id: "liga_de_bestias", nombre: "Liga de Bestias", descripcion: "Estilo Pokémon. Una criatura activa pelea y las demás esperan en la banca. Une energías para pagar ataques, evoluciona y toma los seis premios.",
      tema: { mesa: "#1f5fa8", borde: "#ffd23f", dorso: "#c9342c" },
      reglas: { vida: "premios", premios: 6, tamanoMazo: 60, copias: 4, manoInicial: 7, limiteMano: 12, recurso: "unidas", nombreRecurso: "Energía", combate: "activa", choque: "dano", maxMesa: 6, sinCartas: "pierde", primeroRoba: true, limiteTurnos: 200 },
      fases: fases(["enderezar", "Inicio"], ["robar", "Robo"], ["principal", "Preparación"], ["combate", "Ataque"], ["final", "Entre turnos"]),
      facciones: [{ id: "fuego", nombre: "Fuego", color: "#d9482b" }, { id: "agua", nombre: "Agua", color: "#2f7fc4" }, { id: "planta", nombre: "Planta", color: "#3f9148" }, { id: "rayo", nombre: "Rayo", color: "#d9a514" }],
      cartas: [
        en("e_fuego", "fuego", "fuego", "llama"), en("e_agua", "agua", "agua", "ola"), en("e_planta", "planta", "planta", "bosque"), en("e_rayo", "rayo", "rayo", "cristal"),
        b("brasin", "Brasín", "fuego", "llama", 60, "agua", 1, [at("Chispazo", 1, 1, 10), at("Mordisco tibio", 2, 1, 30)]),
        b("fogarro", "Fogarro", "fuego", "llama", 90, "agua", 2, [at("Llamarada", 2, 2, 50)], "brasin"),
        b("volcanteo", "Volcanteo", "fuego", "volcan", 130, "agua", 3, [at("Erupción", 4, 3, 110)], "fogarro", "epica"),
        b("cenizo", "Cenizo", "fuego", "espectro", 70, "agua", 1, [at("Tizne", 1, 0, 20), at("Rescoldo", 3, 2, 50)]),
        b("gotin", "Gotín", "agua", "ola", 60, "rayo", 1, [at("Salpicar", 1, 1, 10, h("al_atacar", "robar", 1)), at("Chorro", 2, 1, 30)]),
        b("marejo", "Marejo", "agua", "ola", 100, "rayo", 2, [at("Marea", 3, 2, 60)], "gotin"),
        b("buzarron", "Buzarrón", "agua", "ojo", 80, "rayo", 2, [at("Presión", 2, 1, 30), at("Hundir", 4, 2, 70)]),
        b("hielaco", "Hielaco", "agua", "cristal", 70, "rayo", 1, [at("Escarcha", 1, 1, 20)]),
        b("brotin", "Brotín", "planta", "bosque", 60, "fuego", 1, [at("Raicilla", 1, 1, 10, h("al_atacar", "curar", 10, "si_misma")), at("Hojazo", 2, 1, 30)]),
        b("matorro", "Matorro", "planta", "bosque", 90, "fuego", 2, [at("Enredadera", 2, 1, 40), at("Espinas", 3, 2, 60)], "brotin"),
        b("robledal", "Robledal", "planta", "torre", 140, "fuego", 4, [at("Aplastar", 4, 3, 100)], "matorro", "epica"),
        b("esporal", "Esporal", "planta", "ojo", 70, "fuego", 1, [at("Esporas", 1, 0, 20), at("Drenaje", 3, 2, 40, h("al_atacar", "curar", 20, "si_misma"))]),
        b("chispin", "Chispín", "rayo", "cristal", 50, "planta", 0, [at("Estática", 1, 1, 20), at("Descarga", 2, 2, 30)]),
        b("tronador", "Tronador", "rayo", "espada", 90, "planta", 1, [at("Trueno", 3, 2, 80)], "chispin"),
        b("voltiave", "Voltiave", "rayo", "luna", 70, "planta", 0, [at("Picada", 1, 0, 20), at("Relámpago", 3, 2, 50)]),
        b("imanudo", "Imanudo", "rayo", "engranaje", 80, "planta", 2, [at("Imán", 2, 1, 30), at("Sobrecarga", 4, 2, 80)]),
        x("profe", "Consejo del profesor", "rayo", "ojo", h(E, "robar", 3)), x("pocion", "Poción", "planta", "cristal", h(E, "curar", 30, "criatura_propia")),
        x("entrenar", "Entrenamiento", "fuego", "espada", h(E, "robar", 2)), x("gran_pocion", "Venda de hojas", "agua", "bosque", h(E, "curar", 20, "todas_propias")),
      ],
    });
    const m = (nombre, l) => ({ id: C.id("m"), nombre, cartas: l });
    j.mazos = [
      m("Brasas y hojas", { e_fuego: 11, e_planta: 11, brasin: 4, fogarro: 3, volcanteo: 2, cenizo: 3, brotin: 4, matorro: 3, robledal: 1, esporal: 3, profe: 4, entrenar: 4, pocion: 4, gran_pocion: 3 }),
      m("Mareas y truenos", { e_agua: 11, e_rayo: 11, gotin: 4, marejo: 3, buzarron: 2, hielaco: 3, chispin: 4, tronador: 3, voltiave: 3, imanudo: 1, profe: 4, entrenar: 4, pocion: 4, gran_pocion: 3 }),
    ];
    return j;
  }
  /* Estilo Yu-Gi-Oh: 8000 puntos, una invocación por turno, tributos por nivel, posiciones y trampas. */
  function arcano() {
    const m = (id, n, nivel, atk, def, f, mo, ps, hs, r) => k(id, n, "criatura", nivel, atk, def, f, mo, ps, hs, r), H = (id, n, f, mo, r, ...hs) => k(id, n, "hechizo", 0, 0, 1, f, mo, [], hs, r), T = (id, n, f, mo, r, ...hs) => k(id, n, "trampa", 0, 0, 1, f, mo, [], hs, r);
    const j = C.normalizar({
      id: "duelo_arcano", nombre: "Duelo Arcano", descripcion: "Estilo Yu-Gi-Oh. 8000 puntos, una invocación por turno, tributos para los niveles altos, posición de ataque o defensa y trampas boca abajo.",
      tema: { mesa: "#4a2c6e", borde: "#f2a65a", dorso: "#7a3b16" },
      reglas: { vida: "puntos", puntosVida: 8000, tamanoMazo: 40, copias: 3, manoInicial: 5, limiteMano: 6, recurso: "ninguno", nombreRecurso: "Nivel", combate: "directo", choque: "posicion", directo: "sin_criaturas", invocaciones: 1, tributos: true, sinCartas: "pierde", maxMesa: 5, primeroRoba: false, limiteTurnos: 200 },
      fases: fases(["enderezar", "Espera"], ["robar", "Robo"], ["principal", "Principal 1"], ["combate", "Batalla"], ["principal", "Principal 2"], ["final", "Final"]),
      facciones: [{ id: "dragon", nombre: "Dragón", color: "#c23b3b" }, { id: "guerrero", nombre: "Guerrero", color: "#b8842f" }, { id: "hechicero", nombre: "Hechicero", color: "#6b4fc0" }, { id: "no_muerto", nombre: "No muerto", color: "#4f7a6a" }],
      palabras: palabras({ arrollar: "Perforar", barrera: "Escudo rúnico", inmune: "Intocable", esquiva: "Ataque directo" }),
      cartas: [
        m("cria", "Cría de dragón", 3, 1400, 1200, "dragon", "llama"), m("wyverno", "Wyverno rojo", 4, 1900, 1200, "dragon", "volcan", ["arrollar"]), m("sierpe", "Sierpe de cobre", 4, 1600, 1800, "dragon", "serpiente", [], [h(E, "danar", 200, "rival")]),
        m("dracocorona", "Dragón de la corona", 6, 2400, 2000, "dragon", "volcan", [], [], "rara"), m("tirano", "Tirano del cielo rojo", 8, 3000, 2500, "dragon", "volcan", ["arrollar"], [], "epica"),
        m("escudero", "Escudero de hierro", 3, 800, 2000, "guerrero", "torre"), m("lancera", "Lancera del alba", 4, 1700, 1000, "guerrero", "espada", ["arrollar"]), m("duelista", "Duelista errante", 4, 1900, 600, "guerrero", "espada"),
        m("capitan", "Capitana del bastión", 5, 2200, 1800, "guerrero", "torre", [], [h(E, "potenciar", 300, "todas_propias")], "rara"),
        m("aprendiz", "Aprendiz arcano", 3, 1200, 1100, "hechicero", "ojo", [], [h(E, "robar", 1)]), m("oraculo", "Oráculo velado", 4, 1400, 1600, "hechicero", "ojo", [], [h("activada", "danar", 200, "rival", { coste: 0 })], "rara"), m("ilusion", "Ilusionista", 4, 1000, 1000, "hechicero", "luna", ["esquiva"]),
        m("archimago", "Archimago del eclipse", 7, 2600, 2100, "hechicero", "luna", ["inmune"], [h(E, "destruir", 0, "criatura_rival")], "epica"),
        m("esqueleto", "Esqueleto centinela", 2, 700, 1500, "no_muerto", "espectro", ["barrera"]), m("necrofago", "Necrófago", 4, 1600, 800, "no_muerto", "espectro", [], [h("al_morir", "danar", 200, "rival")]), m("liche", "Liche antiguo", 6, 2300, 1900, "no_muerto", "espectro", [], [h("inicio_turno", "danar", 200, "rival")], "rara"), m("banshi", "Dama del cementerio", 4, 1500, 1400, "no_muerto", "luna", [], [h(E, "debilitar", 400, "criatura_rival")]),
        H("rayo", "Fisura arcana", "hechicero", "cristal", "rara", h(E, "destruir", 0, "criatura_rival")), H("codicia", "Cofre de sabiduría", "hechicero", "ojo", "rara", h(E, "robar", 2)), H("filo", "Filo encantado", "guerrero", "espada", "comun", h(E, "potenciar", 500, "criatura_propia")), H("bola", "Bola de brasas", "dragon", "llama", "comun", h(E, "danar", 600, "rival")), H("curacion", "Cáliz de alivio", "hechicero", "cristal", "comun", h(E, "curar", 1000, "propio")),
        T("foso", "Foso oculto", "guerrero", "torre", "comun", h("rival_invoca", "destruir", 0, "causante")), T("espejo", "Muro de espejos", "hechicero", "cristal", "epica", h("rival_ataca", "destruir", 0, "todas_rivales"), h("rival_ataca", "detener", 0)), T("cadenas", "Cadenas del sepulcro", "no_muerto", "espectro", "comun", h("rival_ataca", "debilitar", 700, "causante")), T("bastion", "Bastión fugaz", "guerrero", "torre", "comun", h("rival_ataca", "detener", 0), h("rival_ataca", "curar", 500, "propio")),
      ],
    });
    const z = (nombre, cartas) => ({ id: C.id("m"), nombre, cartas }), comun = { rayo: 2, codicia: 2, filo: 2 };
    j.mazos = [
      z("Furia de dragones", { cria: 3, wyverno: 3, sierpe: 3, dracocorona: 2, tirano: 2, lancera: 3, duelista: 3, escudero: 1, capitan: 2, ...comun, rayo: 3, codicia: 3, bola: 1, foso: 3, bastion: 3, espejo: 2 }),
      z("Noche del sepulcro", { esqueleto: 3, necrofago: 3, banshi: 3, liche: 2, aprendiz: 3, oraculo: 3, ilusion: 3, archimago: 2, sierpe: 1, ...comun, curacion: 2, filo: 3, cadenas: 3, foso: 3, espejo: 2 }),
    ];
    for (const q of j.mazos) { let n = Object.values(q.cartas).reduce((a, b) => a + b, 0); if (n < 40) Object.assign(q, C.completarMazo(j, q)); }
    return j;
  }
  function blanco() {
    const j = C.normalizar({ nombre: "Mi juego", descripcion: "", tema: { mesa: "#23407a", borde: "#ff8a5c", dorso: "#141f3d" }, reglas: { tamanoMazo: 28, copias: 4, manoInicial: 4, extraSegundo: 2 },
      facciones: [{ id: "sol", nombre: "Sol", color: "#d9822b" }, { id: "sombra", nombre: "Sombra", color: "#5a4a8a" }], palabras: palabras({ prisa: "Prisa", guardian: "Guardián" }),
      cartas: [k("a", "Recluta", "criatura", 1, 1, 2, "sol", "espada"), k("b", "Escudera", "criatura", 2, 2, 3, "sol", "torre", ["guardian"]), k("c", "Jinete", "criatura", 3, 3, 2, "sol", "volcan", ["prisa"]), k("d", "Acechador", "criatura", 2, 3, 1, "sombra", "luna"), k("e", "Bestia", "criatura", 4, 4, 5, "sombra", "bosque"), k("f", "Fuego breve", "hechizo", 2, 0, 1, "sol", "llama", [], [h(E, "danar", 2, "cualquiera")]), k("g", "Lectura", "hechizo", 2, 0, 1, "sombra", "ojo", [], [h(E, "robar", 2)])] });
    j.mazos = [mazo(j, "Mazo A", ["sol"]), mazo(j, "Mazo B", ["sombra"])];
    return j;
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
    { id: "primera", nombre: "Mitos y Leyendas", estilo: "Primera Era", texto: "599 cartas reales, de El Reto a Ragnarok, con las reglas del manual.", crear: primera },
    { id: "pokemon", nombre: "Pokémon", estilo: "Base Set a Neo Destiny", texto: "1070 cartas reales de las once primeras expansiones, con sus mazos temáticos.", crear: pokemon },
    { id: "mitos", nombre: "Mitos del Sur", estilo: "castillo", texto: "El mazo es tu castillo, se paga con Oros y se bloquea.", crear: mitos },
    { id: "liga", nombre: "Liga de Bestias", estilo: "Pokémon", texto: "Activa y banca, energías, evoluciones y seis premios.", crear: liga },
    { id: "arcano", nombre: "Duelo Arcano", estilo: "Yu-Gi-Oh", texto: "8000 puntos, tributos, ataque o defensa y trampas.", crear: arcano },
    { id: "duelo", nombre: "Duelo Rápido", estilo: "energía automática", texto: "20 puntos, recurso que crece solo y ataque directo.", crear: duelo },
    { id: "blanco", nombre: "Empezar de cero", estilo: "", texto: "Siete cartas simples para cambiarlo todo.", crear: blanco },
  ];
  g.Plantillas = api; if (typeof module === "object") module.exports = api;
})(globalThis);
