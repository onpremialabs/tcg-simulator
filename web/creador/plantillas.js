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
  function blanco() {
    const j = C.normalizar({ nombre: "Mi juego", descripcion: "", tema: { mesa: "#23407a", borde: "#ff8a5c", dorso: "#141f3d" }, reglas: { tamanoMazo: 28, copias: 4, manoInicial: 4, extraSegundo: 2 },
      facciones: [{ id: "sol", nombre: "Sol", color: "#d9822b" }, { id: "sombra", nombre: "Sombra", color: "#5a4a8a" }], palabras: palabras({ prisa: "Prisa", guardian: "Guardián" }),
      cartas: [k("a", "Recluta", "criatura", 1, 1, 2, "sol", "espada"), k("b", "Escudera", "criatura", 2, 2, 3, "sol", "torre", ["guardian"]), k("c", "Jinete", "criatura", 3, 3, 2, "sol", "volcan", ["prisa"]), k("d", "Acechador", "criatura", 2, 3, 1, "sombra", "luna"), k("e", "Bestia", "criatura", 4, 4, 5, "sombra", "bosque"), k("f", "Fuego breve", "hechizo", 2, 0, 1, "sol", "llama", [], [h(E, "danar", 2, "cualquiera")]), k("g", "Lectura", "hechizo", 2, 0, 1, "sombra", "ojo", [], [h(E, "robar", 2)])] });
    j.mazos = [mazo(j, "Mazo A", ["sol"]), mazo(j, "Mazo B", ["sombra"])];
    return j;
  }
  const api = [
    { id: "mitos", nombre: "Mitos del Sur", texto: "El mazo es tu vida, se paga con cartas de Oro y se bloquea.", crear: mitos },
    { id: "duelo", nombre: "Duelo Rápido", texto: "20 puntos, energía automática y ataque directo.", crear: duelo },
    { id: "blanco", nombre: "Empezar de cero", texto: "Siete cartas simples para cambiarlo todo.", crear: blanco },
  ];
  g.Plantillas = api; if (typeof module === "object") module.exports = api;
})(globalThis);
