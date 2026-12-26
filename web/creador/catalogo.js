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
    bloquea2: "Puede bloquear a una criatura más", bloquea2p: "Puede bloquear a una criatura más pagando 1", bloquea_todos: "Puede bloquear a varias criaturas hasta agotar su fuerza", debe_ser_bloqueada: "Si ataca, debe ser bloqueada",
    porta_todas: "Puede llevar cualquier cantidad de armas", oro_inicial: "Puede ser el Oro con el que empiezas", inmortal: "No la destruyen hechizos, armas ni permanentes", iniciativa: "Si ataca, tienes la primera acción de combate", inmune_hechizos: "Los hechizos no la afectan", firme: "No puede ser anulada", fiel: "No cambia de controlador", intocable: "Las habilidades de criaturas rivales no pueden destruirla",
    ilesa: "No recibe daño en combate", absorbe: "Al bloquear recibe todo el daño del atacante", arrastra: "Si ataca, también atacan todas las que puedan", duro: "En combate solo la destruye el doble de su fuerza", guia_bloqueo: "Si el rival bloquea, tú eliges quién la bloquea", regresa: "Después de atacar vuelve a la mano", venganza: "Si una carta rival la destruye, esa carta también se destruye", escudero: "Recibe el daño que iba a su dueño",
  };
  const DISPARADORES = {
    al_entrar: "Al jugarse", al_atacar: "Al atacar", al_morir: "Al morir",
    inicio_turno: "Al inicio de tu turno", fin_turno: "Al final de tu turno",
    activada: "Activada (pagando)", continua: "Continua",
    rival_ataca: "Trampa: cuando el rival ataca", rival_invoca: "Trampa: cuando el rival juega una criatura",
    requisito: "Para jugarla", al_bloquear: "Al bloquear", al_ser_bloqueada: "Al ser bloqueada", sin_bloqueo: "Al atacar sin ser bloqueada",
    al_danar: "Al dañar al jugador rival", responder: "Respuesta: cuando el rival juega una carta",
    replica: "Respuesta desde la mesa", tras_reagrupar: "Después de tu fase de enderezar", rival_reagrupa: "Después de que el rival enderece", inicio_rival: "Al inicio del turno rival", fin_cualquiera: "Al final de cada turno",
    entra_otra: "Cuando entra otra criatura tuya", muere_otra: "Cuando muere otra criatura", al_salir: "Al salir del juego", al_armar: "Cuando se le pone un arma",
  };
  const OBJETIVOS = {
    criatura_rival: "una criatura rival", criatura_propia: "una criatura tuya", criatura: "una criatura",
    cualquiera: "una criatura o el rival", rival: "el rival", propio: "tú", si_misma: "esta carta",
    todas_rivales: "todas las criaturas rivales", todas_propias: "todas tus criaturas",
    azar_rival: "una criatura rival al azar", causante: "la criatura que activó la trampa",
    todas: "todas las criaturas", ambos: "cada jugador", arma: "un arma", arma_rival: "un arma rival", reliquia: "un permanente", reliquia_rival: "un permanente rival",
    apoyo: "un arma o permanente", carta_rival: "una carta rival en juego", todo: "todas las cartas en juego", carta: "una carta en juego", mismo: "esa misma criatura",
  };
  const APOYO = ["arma", "arma_rival", "reliquia", "reliquia_rival", "apoyo", "carta_rival", "carta"], ELEGIBLES = ["criatura_rival", "criatura_propia", "criatura", "cualquiera", ...APOYO];
  const CRIATURAS = ["criatura_rival", "criatura_propia", "criatura", "si_misma", "todas_rivales", "todas_propias", "azar_rival", "causante", "todas", "mismo"];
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
    silenciar: { nombre: "Silenciar", n: 0, obj: ["criatura_rival", "criatura", "todas_rivales", "azar_rival", "causante", "todas", "carta"], txt: (n, o) => `${OBJETIVOS[o]} ${o.startsWith("todas") ? "pierden" : "pierde"} sus palabras clave y habilidades` },
    recurso: { nombre: "Ganar recurso", n: 1, obj: [], txt: (n, o, x) => `ganas ${n} de ${x.juego.reglas.nombreRecurso} este turno${x.hab.clase || x.hab.faccion ? " para pagar cartas" : ""}` },
    otorgar: { nombre: "Dar una regla", n: 0, obj: ["criatura_propia", "criatura_rival", "criatura", "si_misma", "todas_propias", "todas_rivales", "todas", "causante"], regla: true, txt: (n, o, x) => `${OBJETIVOS[o]}: ${(REGLAS_PALABRA[x.hab.regla] || "").toLowerCase()}` },
    evadir: { nombre: "No la bloquea una facción", n: 0, obj: ["si_misma"], txt: (n, o, x) => x.hab.salvo ? "solo puede ser bloqueada por cierta facción" : "no puede ser bloqueada por cierta facción" },
    nada: { nombre: "Solo la condición", n: 0, obj: [], txt: () => "puede jugarse" },
    coste: { nombre: "Cambiar costes", n: 1, obj: ["propio", "rival", "ambos", "si_misma"], txt: (n, o, x) => `${o === "si_misma" ? "las armas que lleve cuestan" : jugadorDe(o, "tus cartas cuestan", "las cartas del rival cuestan", "las cartas cuestan")} ${n} ${x.hab.menos ? "menos" : "más"}` },
    doblar: { nombre: "Doblar la fuerza", n: 0, obj: ["criatura_propia", "criatura", "todas_propias", "si_misma"], txt: (n, o) => `${OBJETIVOS[o]} ${o.startsWith("todas") ? "doblan" : "dobla"} su fuerza` },
    condenar: { nombre: "Destruir al final del turno", n: 0, obj: ["si_misma", "criatura_propia", "criatura_rival", "criatura"], txt: (n, o) => `${OBJETIVOS[o]} se destruye al final del turno` },
    barajar: { nombre: "Barajar en su mazo", n: 0, obj: ["criatura_rival", "criatura", "si_misma", "reliquia_rival"], txt: (n, o) => `baraja ${OBJETIVOS[o]} en el mazo de su dueño` },
    buscar: { nombre: "Buscar cartas", n: 1, obj: ["propio", "rival"], busca: true, txt: (n, o, x) => textoBuscar(n, o, x) },
    ver_mano: { nombre: "Ver la mano", n: 0, obj: ["rival"], txt: (n, o, x) => x.hab.azar ? "miras una carta al azar de la mano del rival" : "miras la mano del rival" },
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
    /* Efectos de leyendas.js. Los internos no se ofrecen en el editor: solo los usan cartas ya programadas. */
    elige: { nombre: "Elegir entre opciones", n: 0, obj: ["propio", "rival"], ops: true, txt: (n, o, x) => `${o === "rival" ? "el rival elige" : x.hab.libre ? "puedes elegir" : "eliges"}: ${(x.hab.ops || []).map(h => sinPunto(textoHabilidad(x.juego, { ...h, cuando: h.coste ? "activada" : "al_entrar" }))).join("; o ")}` },
    aplazar: { nombre: "Al final del turno", n: 0, obj: ["propio", "rival"], ops: true, txt: (n, o, x) => `al final ${o === "rival" ? "del próximo turno" : "de este turno"}, ${(x.hab.ops || []).map(h => sinPunto(textoHabilidad(x.juego, { ...h, cuando: "al_entrar" }))).join(" y ")}` },
    gratis: { nombre: "Próxima carta gratis", n: 0, obj: [], txt: (n, o, x) => `tu próxima carta ${x.hab.solo ? "" : "no cuesta nada"}${x.hab.firme ? `${x.hab.solo ? "" : " y "}no puede ser anulada` : ""}` },
    robo_extra: { nombre: "Robo extra al final", n: 1, obj: ["propio"], txt: n => `robas ${n} más en tu fase de robo` },
    robo: { nombre: "Cambiar el robo de turno", n: 1, obj: ["ambos", "propio", "rival"], continua: true, txt: (n, o, x) => x.hab.menos ? `${jugadorDe(o, "no robas", "el rival no roba", "nadie roba")} en su fase de robo` : `${jugadorDe(o, "robas", "el rival roba", "cada jugador roba")} ${n} más en su turno` },
    prohibir: { nombre: "Prohibir", n: 0, obj: ["rival", "ambos", "propio"], txt: (n, o, x) => `${jugadorDe(o, "no puedes", "el rival no puede", "nadie puede")} ${{ ataque: "atacar", hechizo: "jugar hechizos", habilidad: "usar habilidades", recurso: "bajar recursos", oros: "jugar, usar ni generar recursos", cementerio: "jugar con su cementerio" }[x.hab.clase] || "jugar"}` },
    ceder: { nombre: "Entregar al rival", n: 0, obj: ["criatura_propia", "si_misma"], txt: (n, o) => `${OBJETIVOS[o]} pasa a control del rival` },
    entregar: { nombre: "Perder cartas a elección de su dueño", n: 1, obj: ["rival", "propio"], txt: (n, o, x) => `${o === "rival" ? "el rival elige" : "eliges"} ${n} ${(x.hab.clases || []).map(k => CLASES[k]).join(" o ") || "carta"}${n > 1 ? "s" : ""} en juego${x.hab.masFuerza ? " con más fuerza que coste" : ""} y ${o === "rival" ? "destruye" : "destruyes"} lo elegido${x.hab.eco ? "; el rival hace lo mismo con una del mismo tipo" : ""}` },
    tributo: { nombre: "Pagar o perder criaturas", n: 1, obj: ["rival"], txt: n => `el rival paga ${n} por cada criatura que tenga o la destruye` },
    igualar: { nombre: "Fuerza igual al coste", n: 0, obj: ["criatura", "si_misma", "todas", "criatura_propia", "criatura_rival"], txt: (n, o) => `${OBJETIVOS[o]} ${o === "todas" ? "cambian" : "cambia"} su fuerza por su coste` },
    retroceder: { nombre: "Sacar del ataque", n: 0, obj: ["criatura_rival", "criatura", "todas_rivales"], txt: (n, o) => `${OBJETIVOS[o]} ${o.startsWith("todas") ? "vuelven" : "vuelve"} a la línea de defensa` },
    prestar: { nombre: "Copiar habilidades", n: 0, obj: [], txt: (n, o, x) => `copia la ${x.hab.copiaFuerza ? "fuerza y la " : ""}habilidad de ${x.hab.clase ? "un " + CLASES[x.hab.clase] + " tuyo" : "otra criatura"} en juego` },
    convertir: { nombre: "Convertirse en otra", n: 0, obj: [], txt: () => "entra en juego como otra criatura tuya" },
    raza: { nombre: "Cambiar la facción de todas", n: 0, obj: [], txt: () => "eliges una facción en juego: todas tus criaturas son de ella" },
    excluir: { nombre: "Elegir quién no la bloquea", n: 0, obj: [], txt: (n, o, x) => x.hab.clase === "nivel" ? "eliges una fuerza: las criaturas con esa fuerza no la bloquean" : "eliges una facción: sus criaturas no la bloquean" },
    nombrar: { nombre: "Nombrar una carta", n: 0, obj: ["ambos", "rival"], txt: (n, o) => o === "rival" ? "nombras una carta; el rival muestra su mano y la descarta si la tiene" : "nombras una carta: ella y sus copias pierden su habilidad por el resto de la partida" },
    superar: { nombre: "Superar al atacante", n: 1, obj: [], txt: n => `queda con ${n} más de fuerza que la criatura a la que bloquea` },
    reagrupar: { nombre: "Recuperar recurso pagado", n: 1, obj: [], txt: (n, o, x) => `recuperas ${n} de ${x.juego.reglas.nombreRecurso} ya pagado` },
    ordenar: { nombre: "Ordenar el mazo", n: 1, obj: ["propio", "rival"], txt: (n, o) => `miras las ${n} cartas superiores del mazo ${o === "rival" ? "rival" : "propio"} y las ordenas` },
    barajar_mazo: { nombre: "Barajar el mazo", n: 0, obj: ["propio", "rival"], txt: (n, o) => `se baraja ${o === "rival" ? "el mazo rival" : "tu mazo"}` },
    rebarajar: { nombre: "Barajar el cementerio en el mazo", n: 0, obj: [], txt: () => "barajas tu cementerio en tu mazo" },
    destapar: { nombre: "Destapar la primera carta", n: 0, obj: ["propio", "ambos"], txt: (n, o) => `${o === "ambos" ? "cada jugador destapa la primera carta de su mazo" : "destapas la primera carta de tu mazo"}: si es una criatura entra en juego; si no, va al cementerio` },
    botar_fuerza: { nombre: "Botar para ganar fuerza", n: 1, obj: ["propio"], txt: n => `bota hasta ${n} cartas de tu mazo y gana 1 de fuerza por cada una` },
    revivir: { nombre: "Recuperar las muertas del turno", n: 0, obj: [], txt: () => "las criaturas destruidas este turno vuelven al juego" },
    considera: { nombre: "Contar como de una facción", n: 0, obj: ["todas_propias", "si_misma"], continua: true, txt: (n, o) => `${o === "si_misma" ? "quien la lleve cuenta" : "todas tus criaturas cuentan"} como de esa facción` },
    robar_descartar: { nombre: "Robar de más y descartar", n: 1, obj: ["propio"], txt: n => `puedes robar hasta ${n} cartas más y descartas otras tantas` },
    al_mazo: { nombre: "Volver al mazo", n: 0, obj: [], txt: () => "vuelve barajada al mazo" },
    un_talisman: { nombre: "Un hechizo por turno", n: 0, obj: [], continua: true, txt: () => "cada jugador solo puede jugar un hechizo por turno" },
    callar_armas: { nombre: "Anular las armas", n: 0, obj: [], txt: () => "todas las armas en juego pierden su habilidad este turno" },
    oro_extra: { nombre: "Un recurso extra por turno", n: 0, obj: [], continua: true, txt: (n, o, x) => `desde tu próximo turno puedes bajar un ${x.juego.reglas.nombreRecurso} extra` },
    elegir_copias: { nombre: "Elegir una criatura y sus copias", n: 0, obj: ["criatura_propia", "criatura"], txt: () => "elige una criatura" },
    diezmo: { nombre: "Sacrificio para atacar", n: 0, obj: [], continua: true, txt: () => "antes de atacar, el rival debe destruir una criatura suya" },
    descubre: { nombre: "Ver la mano rival", n: 0, obj: [], continua: true, txt: () => "el rival juega con la mano descubierta" },
    a_muerte: { nombre: "Ganar o perder", n: 0, obj: [], txt: () => "si no ganas en ese turno, pierdes la partida" },
    devolver_oro: { nombre: "Devolver un recurso a la mano", n: 0, obj: ["propio", "ambos"], txt: (n, o, x) => `devuelve un ${x.juego.reglas.nombreRecurso} ${o === "ambos" ? "en juego" : "tuyo"} a la mano de su dueño` },
    canje: { nombre: "Canjear con el cementerio", n: 0, obj: [], txt: () => "cambia una criatura de tu cementerio por una que esté en juego" },
    autodestruir: { nombre: "Destruir esta carta", n: 0, obj: [], txt: () => "cualquier jugador puede destruir esta carta" },
    tras_ataque: { nombre: "Botar al atacante", n: 1, obj: [], continua: true, txt: n => `al final de cada ataque rival, este bota ${n} carta por cada criatura que atacó` },
    insignia: { nombre: "Elegir facción de quien la lleva", n: 0, obj: [], txt: () => "eliges la facción de quien la lleve" },
    devorar: { nombre: "Devorar a las tuyas", n: 0, obj: [], txt: () => "destruye todas tus otras criaturas y gana 1 de fuerza por cada una" },
    aguanta: { nombre: "Pagar para seguir", n: 1, obj: [], continua: true, txt: (n, o, x) => `si ${x.hab.deFaccion ? "una criatura tuya de esa facción" : "esta criatura"} va a ser destruida${x.hab.siempre ? "" : " en combate"}, puedes pagar ${n} ${x.hab.paga === "mano" ? "cartas de tu mano" : x.hab.paga === "mazo" ? "cartas de tu mazo" : x.juego.reglas.nombreRecurso} para que siga en juego` },
    copiar_talisman: { nombre: "Copiar un hechizo usado", n: 0, obj: [], txt: () => "copia la habilidad de un hechizo de tu cementerio" },
    reciclar: { nombre: "Barajar el cementerio", n: 1, obj: ["propio"], txt: (n, o, x) => `baraja ${n} cartas ${x.hab.arriba ? "de arriba" : "al azar"} de tu cementerio en tu mazo` },
    sobornar: { nombre: "Comprar al que entra", n: 0, obj: [], continua: true, txt: () => "cuando el rival juega una criatura, puedes pagar su coste y quedártela" },
    usurpar: { nombre: "Tomar la forma de una rival", n: 0, obj: ["criatura_rival"], txt: () => "se convierte en copia de una criatura rival, que vuelve barajada a su mazo" },
    armar_gratis: { nombre: "Armarse gratis", n: 0, obj: [], txt: () => "puedes ponerle un arma de tu mano sin pagarla" },
    bono_tras_atacar: { nombre: "Crecer al atacar", n: 1, obj: [], continua: true, txt: n => `después de atacar ganan +${n} de fuerza permanente` },
    regreso: { nombre: "Volver del cementerio", n: 2, obj: [], continua: true, txt: (n, o, x) => `desde tu cementerio puedes pagar ${n} ${x.juego.reglas.nombreRecurso}${x.hab.destruye ? ` y destruir una criatura de fuerza ${x.hab.destruye} o más` : ""} para ponerla en juego` },
    contar_raza: { nombre: "Elegir una facción rival", n: 0, obj: [], txt: () => "elige una facción" },
    rebaja_prox: { nombre: "Abaratar la próxima criatura", n: 1, obj: [], txt: n => `tu próxima criatura cuesta ${n} menos` },
    nidos: { nombre: "Buscar dos y perder una", n: 0, obj: [], txt: () => "busca dos cartas en tu mazo: el rival descarta una y la otra va a tu mano" },
    moler_hasta_oro: { nombre: "Botar hasta un recurso", n: 0, obj: ["rival"], txt: (n, o, x) => `el rival bota cartas de su mazo hasta que salga una de ${x.juego.reglas.nombreRecurso}` },
    invertir: { nombre: "Invertir los bonos", n: 0, obj: [], txt: () => "desde ahora los bonos de fuerza restan" },
    sin_bonos: { nombre: "Quitar los bonos", n: 0, obj: [], txt: () => "las criaturas pierden sus bonos de fuerza este turno" },
    valquiria: { nombre: "Salvar desde la mano", n: 0, obj: [], continua: true, txt: () => "juégala cuando destruyan una criatura tuya: sigue en juego y robas 1" },
    oros_a_salvo: { nombre: "Proteger los recursos", n: 0, obj: [], continua: true, txt: (n, o, x) => `tus cartas de ${x.juego.reglas.nombreRecurso} no pueden ser destruidas` },
    represalia: { nombre: "Represalia", n: 0, obj: [], continua: true, txt: () => "cada vez que el rival destruye una carta tuya, destruye una suya del mismo tipo" },
    peaje_aliado: { nombre: "Botar al invocar", n: 1, obj: [], continua: true, txt: n => `cuando el rival juega una criatura, bota ${n} carta de su mazo` },
    barajar_aliado: { nombre: "Barajar una criatura", n: 0, obj: ["rival"], txt: () => "el rival baraja en su mazo una criatura suya" },
    duelo: { nombre: "Retar a duelo", n: 0, obj: ["criatura_rival"], txt: () => "en su próximo turno debe atacarte; si no puede, se destruye" },
    mano_extra: { nombre: "Más mano", n: 1, obj: [], continua: true, txt: n => `puedes tener ${n} carta más en la mano` },
    oro_restringido: { nombre: "Recurso restringido", n: 2, obj: [], continua: true, txt: (n, o, x) => `cuenta como ${n} de ${x.juego.reglas.nombreRecurso}, solo para armas, permanentes y hechizos` },
    lazo: { nombre: "Unir sus suertes", n: 0, obj: ["criatura_rival"], txt: () => "elige una criatura rival: lo que un efecto le haga a una de las dos, le pasa también a la otra" },
    guardar_bajo: { nombre: "Guardar cartas debajo", n: 5, obj: ["propio"], txt: n => `pon hasta ${n} cartas de tu mano debajo: las juegas como si estuvieran en la mano` },
    desterrar_muerto: { nombre: "Desterrar al que cae", n: 0, obj: [], continua: true, txt: () => "juégala cuando una criatura rival vaya al cementerio: queda desterrada" },
    doblar_oro: { nombre: "Doble este turno", n: 2, obj: [], txt: (n, o, x) => `genera ${n} de ${x.juego.reglas.nombreRecurso} este turno` },
    vale_por: { nombre: "Cuenta como varios", n: 2, obj: [], continua: true, txt: (n, o, x) => `cuenta como ${n} de ${x.juego.reglas.nombreRecurso}` },
    sumar_coste: { nombre: "Sumar su coste", n: 0, obj: ["criatura", "criatura_propia"], txt: (n, o) => `${OBJETIVOS[o]} gana fuerza igual a su coste` },
    vetar_talisman: { nombre: "Vetar un hechizo", n: 0, obj: ["rival"], txt: () => "nombra un hechizo: el rival no podrá usarlo en esta partida (una vez por partida)" },
    limitar_ataque: { nombre: "Limitar el ataque", n: 4, obj: ["rival"], txt: n => `el ataque rival hace como máximo ${n} de daño y no se bloquea` },
    trueque: { nombre: "Intercambiar criaturas", n: 0, obj: ["criatura_propia"], txt: () => "cambias una criatura tuya por una rival" },
    vetar_copias: { nombre: "Vetar más copias", n: 0, obj: ["criatura_rival"], txt: () => "el rival no puede jugar más copias de una criatura suya en juego" },
    destapar_guardia: { nombre: "Permitir bloquearla", n: 0, obj: ["criatura", "criatura_rival", "criatura_propia"], txt: (n, o) => `${OBJETIVOS[o]} imbloqueable puede ser bloqueada este turno` },
    descubrir: { nombre: "Mano descubierta", n: 0, obj: ["rival"], txt: () => "el rival juega con la mano descubierta el resto de la partida" },
    secar: { nombre: "Gastar el recurso rival", n: 0, obj: ["rival"], txt: (n, o, x) => `el rival se queda sin ${x.juego.reglas.nombreRecurso} disponible este turno` },
    cambiar: { nombre: "Cambiar cartas de la mano", n: 1, obj: [], txt: (n, o, x) => `barajas en tu mazo ${n > 1 ? "hasta " : ""}${n} ${CLASES[x.hab.clase || ""]}${n > 1 ? "s" : ""} de tu mano y robas ${x.hab.robas || "la misma cantidad"}` },
    inari: { nombre: "Descartar para ganar su coste", n: 0, obj: [], txt: () => "descartas una carta y gana tanta fuerza como su coste por el turno" },
    poner: { nombre: "Poner en juego gratis", n: 0, obj: [], txt: (n, o, x) => `puedes poner en juego gratis una ${CLASES[x.hab.clase || ""]} de tu mano` },
    quitar_mano: { nombre: "Elegir qué descarta el rival", n: 0, obj: ["rival"], txt: (n, o, x) => `miras la mano rival y descartas una ${CLASES[x.hab.clase || ""]}` },
    oro_rival: { nombre: "Quitar un recurso rival a elección", n: 0, obj: ["rival"], txt: (n, o, x) => `${x.hab.destino === "mano" ? "devuelves a la mano" : "destruyes"} un ${x.juego.reglas.nombreRecurso} rival${x.hab.conHab ? " con habilidad" : ""} a elección` },
    kyudo: { nombre: "Robar tres y conservar una", n: 0, obj: [], txt: () => "robas tres cartas y las muestras; el rival destierra dos" },
    quita_bono: { nombre: "Cancelar bonos de fuerza", n: 0, obj: ["criatura_rival", "criatura"], txt: (n, o) => `${OBJETIVOS[o]} pierde los bonos de fuerza que ganó` },
    dobla_arma: { nombre: "Doblar la fuerza de su arma", n: 0, obj: ["criatura_propia"], txt: (n, o) => `duplica la fuerza que da el arma de ${OBJETIVOS[o]}` },
    anular_prox: { nombre: "Anular el próximo hechizo", n: 0, obj: ["ambos", "rival"], txt: (n, o) => `el próximo hechizo que ${o === "rival" ? "juegue el rival" : "se juegue"} este turno queda anulado` },
    guardar_prox: { nombre: "Conservar el próximo hechizo", n: 0, obj: [], txt: () => "tu próximo hechizo de este turno vuelve a tu mano después de usarse" },
    clavar: { nombre: "No se endereza", n: 0, obj: ["si_misma", "criatura_rival"], txt: (n, o) => `${OBJETIVOS[o]} no vuelve a la defensa en su próximo turno` },
    devolver_dano: { nombre: "Deshacer el daño", n: 0, obj: [], interno: true, txt: () => "el rival recupera las cartas de ese daño" },
    destierra_hechizos: { nombre: "Desterrar los hechizos usados", n: 0, obj: [], continua: true, txt: () => "los hechizos que se jueguen van al destierro" },
    protege_reliquias: { nombre: "Proteger tus permanentes", n: 0, obj: [], continua: true, txt: () => "tus permanentes no pueden ser destruidos" },
    firmes: { nombre: "Descartes y botes no anulables", n: 0, obj: [], continua: true, txt: () => "tus hechizos que descartan o botan cartas no pueden ser anulados" },
    descarte_extra: { nombre: "Descarte rival mayor", n: 1, obj: [], continua: true, txt: n => `cada vez que el rival descarta por un efecto, descarta ${n} más` },
    acalla: { nombre: "Callar cartas rivales", n: 0, obj: [], continua: true, txt: (n, o, x) => x.hab.clase === "recurso" ? `los ${x.juego.reglas.nombreRecurso}s rivales pierden sus habilidades` : `${(x.hab.nombres || []).join(" y ") || "esas cartas"} del rival pierden sus habilidades` },
    peaje: { nombre: "Pagar para atacar", n: 1, obj: [], continua: true, txt: (n, o, x) => `para atacar ${x.hab.clase === "mano" ? `descartas ${n}` : `pagas ${n} de ${x.juego.reglas.nombreRecurso}`}` },
    compania: { nombre: "Atacar acompañada", n: 1, obj: [], continua: true, txt: n => n === 1 ? "solo ataca si la acompaña otra" : `solo ataca si la acompañan otras ${n}` },
    abarata: { nombre: "Cuesta menos", n: 1, obj: [], continua: true, txt: n => `cuesta ${n} menos` },
    porta: { nombre: "Llevar varias copias de un arma", n: 1, obj: [], continua: true, txt: (n, o, x) => `puede llevar ${n} ${(x.juego.cartas.find(c => c.id === x.hab.siCarta) || {}).nombre || "armas iguales"}` },
    salva: { nombre: "Salvar a una criatura", n: 0, obj: [], continua: true, txt: () => "si una criatura tuya va a ser destruida, puedes destruir esta carta para salvarla" },
    invocar: { nombre: "Invocar criatura", n: 1, obj: [], carta: true, txt: (n, o, x) => `invoca ${n === 1 ? "" : n + " × "}${(x.juego.cartas.find(c => c.id === x.hab.carta) || {}).nombre || "(elige una criatura)"}` },
  };
  /* Para multiplicar un efecto: "por cada…" */
  const POR = {
    "": "Una vez", criaturas_propias: "por cada criatura tuya", criaturas_rivales: "por cada criatura rival", criaturas: "por cada criatura en juego", copias: "por cada otra copia tuya en juego",
    reliquias: "por cada permanente tuyo", armas: "por cada arma tuya", recursos: "por cada recurso tuyo", recursos_rival: "por cada recurso rival", mano: "por cada carta de tu mano", mano_rival: "por cada carta de la mano rival", recursos_cementerio: "por cada recurso en tu cementerio",
    max_fuerza: "por cada punto de fuerza de tu criatura más fuerte", fuerza: "por cada punto de fuerza de esta criatura", golpe: "por cada daño que acaba de hacer", raza_elegida: "por cada criatura rival de la facción elegida", atacantes: "por cada criatura que te está atacando", dano_recibido: "por cada daño recibido desde tu último turno", atacantes_previos: "por cada criatura que te atacó en el último turno", armas_todas: "por cada arma en juego", sub: "por cada una de su clase en juego",
  };
  const ZONAS = { mazo: "mazo", cementerio: "cementerio", ambas: "mazo o cementerio" }, DESTINOS = { mano: "a la mano", mesa: "en juego", mazo: "barajada en el mazo", cementerio: "al cementerio", destierro: "al destierro" }, DURA = { 0: "Permanente", 1: "Este turno", 2: "Hasta el final del próximo turno" };
  const CLASES = { "": "carta", criatura: "criatura", hechizo: "hechizo", arma: "arma", reliquia: "permanente", recurso: "recurso", apoyo: "arma, permanente o hechizo", equipo: "arma o permanente", no_recurso: "carta que no sea recurso", habilidad: "habilidad", ataque: "ataque", cementerio: "cementerio", oros: "uso de recursos", mano: "mano", nivel: "nivel de fuerza" };
  /* Las que no son clases de carta: solo sirven a prohibiciones y costes. */
  const NO_CARTA = ["habilidad", "ataque", "cementerio", "oros", "mano", "nivel"];
  const sinPunto = t => t.replace(/\.$/, "").replace(/^./, c => c.toLowerCase());
  const deClase = (clase, tipo) => !clase || clase === tipo || (clase === "apoyo" && ["arma", "reliquia", "hechizo"].includes(tipo)) || clase === "equipo" && ["arma", "reliquia"].includes(tipo) || clase === "no_recurso" && tipo !== "recurso";
  function textoBuscar(n, o, x) {
    const h = x.hab, f = (x.juego.facciones.find(z => z.id === h.faccion) || {}).nombre, nm = (x.juego.cartas.find(z => z.id === h.carta) || {}).nombre, su = o === "rival";
    return `${h.azar ? "tomas al azar" : "buscas"} ${h.gemelos ? "dos copias iguales de " : ""}${n} ${nm ? `«${nm}»` : (CLASES[h.clase || ""] + (n > 1 ? "s" : ""))}${f ? " de " + f : ""}${h.tope !== undefined ? ` de fuerza ${h.tope} o menos` : ""}${h.costeMax !== undefined ? ` de coste ${h.costeMax} o menos` : ""} en ${su ? "el" : "tu"} ${ZONAS[h.zona]}${su ? " rival" : ""} y ${n > 1 ? "van" : "va"} ${h.destino === "mano" ? "a tu mano" : h.destino === "mesa" ? "a tu mesa" : h.destino === "mazo" ? "barajada al mazo" : h.destino === "destierro" ? "al destierro" : "al cementerio"}`;
  }
  const CONDICIONES = {
    "": "Siempre", faccion: "Si controlas criaturas de una facción", mesa: "Si controlas criaturas",
    vida_baja: "Si tu vida es baja", mano_vacia: "Si no tienes cartas en la mano", primera: "Si es la primera carta que juegas en la partida", menos_criaturas: "Si tienes menos criaturas que el rival", mas_recursos: "Si tienes más recursos que el rival", menos_mano: "Si el rival tiene menos cartas en la mano", mazo_bajo: "Si te quedan pocas cartas en el mazo", armada: "Si lleva un arma",
    copias: "Si tienes varias copias en juego", misma_raza: "Si todas tus criaturas son de la misma facción", mezcla: "Si no todas tus criaturas son de una facción", ataco: "Si atacó este turno", rival_recursos: "Si el rival tiene más recursos que tú", batalla: "Si hay un combate en curso", defiendo: "Si te están atacando", bloquea: "Si está bloqueando", contra: "Si bloquea a una que no puede ser bloqueada",
    atacando: "Si está atacando", recien_llegado: "Si entró este turno", fue_primero: "Si fue tu primera criatura", fui_atacado: "Si te atacaron el turno anterior", rival_sin_oro: "Si el rival no tiene recurso libre", otro_oro: "Si tienes otro recurso en juego", primera_vez: "Si no la has usado antes", sin_otra: "Si no tienes otra criatura de cierta facción", en_juego: "Si hay cierta carta en juego", hay_raza: "Si hay en juego una criatura de cierta facción", soy_faccion: "Si es de cierta facción", lleva: "Si lleva cierta arma", sub: "Si es de cierta clase", es_carta: "Si es cierta carta", hay_rival: "Si el rival tiene criaturas", cartas_rival: "Si el rival tiene cartas en juego", desarmados: "Si los atacantes no llevan armas", jugo_poco: "Si el rival jugó pocas cartas",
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

  const CONTINUAS = ["potenciar", "debilitar", "otorgar", "evadir", "coste", "igualar", "prohibir", ...Object.keys(EFECTOS).filter(k => EFECTOS[k].continua)], SOLO_CONTINUA = ["evadir", "coste", ...Object.keys(EFECTOS).filter(k => EFECTOS[k].continua)];
  function normHabilidad(h, hondo = 0) {
    const efecto = clave(h.efecto, EFECTOS, "robar"), ef = EFECTOS[efecto];
    let cuando = clave(h.cuando, DISPARADORES, "al_entrar");
    if (cuando === "continua" && !CONTINUAS.includes(efecto)) cuando = "al_entrar"; if (SOLO_CONTINUA.includes(efecto)) cuando = "continua"; if (efecto === "anular" && cuando !== "replica") cuando = "responder"; if (cuando === "replica" && efecto !== "anular" && h.muda !== true) cuando = "al_entrar";
    const r = { cuando, efecto, n: ef.n ? ent(h.n, 1, efecto === "invocar" ? 7 : ["robar", "descartar", "moler", "recurso"].includes(efecto) ? 20 : 9999, 1) : 0, objetivo: ef.obj.includes(h.objetivo) ? h.objetivo : ef.obj[0] || "" };
    if (cuando === "continua" && !["si_misma", "todas_propias", "todas_rivales", "todas", "propio", "rival", "ambos", ""].includes(r.objetivo)) r.objetivo = "todas_propias"; if (h.objetivo === "mismo" && ef.obj.some(o => CRIATURAS.includes(o))) r.objetivo = "mismo";
    if (ef.regla) r.regla = Object.hasOwn(REGLAS_PALABRA, h.regla) && h.regla ? h.regla : "esquiva";
    if (h.por && Object.hasOwn(POR, h.por)) { r.por = h.por; if (typeof h.porFaccion === "string" && h.porFaccion) r.porFaccion = h.porFaccion.slice(0, 60); }
    if (h.dura) r.dura = ent(h.dura, 0, 2, 0); if (["ataque", "defensa", "batalla"].includes(h.en)) r.en = h.en; if (h.clase && Object.hasOwn(CLASES, h.clase)) r.clase = h.clase; if (h.aClase && Object.hasOwn(TIPOS, h.aClase)) r.aClase = h.aClase;
    for (const k of ["armada", "salvo", "menos", "azar", "elige", "otras", "condena", "siNo", "libre", "solo", "firme", "deOtro", "distinta", "desarmada", "nueva", "copiada", "masFuerza", "igual", "oros", "conHab", "eco", "copiaFuerza", "porTurno", "todas", "elegida", "mayor", "cualquiera", "atacaron", "siempre", "arriba", "baraja", "exige", "mismoNombre", "muda", "gemelos"]) if (h[k] === true) r[k] = true;
    if (typeof h.con === "string" && h.con && Object.hasOwn(REGLAS_PALABRA, h.con)) r.con = h.con; for (const k of ["sub", "siCarta", "deFaccion", "toca", "aquien", "paraFaccion", "paga"]) if (typeof h[k] === "string" && h[k]) r[k] = h[k].slice(0, 60); if (h.txt) r.txt = cad(h.txt, 200, "");
    for (const k of ["robas", "usos", "rescate", "destruye"]) if (h[k]) r[k] = ent(h[k], 1, 20, 1); if (Array.isArray(h.clases)) r.clases = h.clases.filter(k => typeof k === "string" && Object.hasOwn(CLASES, k)).slice(0, 5); if (Array.isArray(h.nombres)) r.nombres = h.nombres.slice(0, 6).map(n => cad(n, 40, ""));
    if (hondo < 2) { if (ef.ops) r.ops = lista(h.ops).slice(0, 4).map(o => normHabilidad(o, hondo + 1)); if (lista(h.luego).length) r.luego = lista(h.luego).slice(0, 3).map(o => normHabilidad(o, hondo + 1)); }
    if (hondo && h.coste) r.coste = ent(h.coste, 0, 20, 0); if (efecto === "oro_rival" && (h.destino === "mano" || h.destino === "mazo")) r.destino = h.destino;
    if (cuando === "replica") { if (h.sacrifica === true) r.sacrifica = true; if (h.pagaAliado) r.pagaAliado = 1; r.coste = ent(h.coste, 0, 20, 0); }
    if (cuando === "activada") { if (h.sacrifica === true) r.sacrifica = true; if (h.exilia === true) r.exilia = true; for (const k of ["pagaMano", "pagaMazo", "pagaRecurso"]) if (h[k]) r[k] = ent(h[k], 0, 20, 0); }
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
    const facciones = lista(j.facciones).slice(0, 24).map(f => ({ id: unico(f.id, "f"), nombre: cad(f.nombre, 30, "Facción"), color: color(f.color, "#777777") }));
    if (!facciones.length) facciones.push({ id: unico("neutral", "f"), nombre: "Neutral", color: "#6b7a80" });
    const palabras = lista(j.palabras).slice(0, 40).map(p => ({ id: unico(p.id, "p"), nombre: cad(p.nombre, 30, "Palabra"), regla: clave(p.regla, REGLAS_PALABRA, ""), habilidades: lista(p.habilidades).slice(0, 4).map(h => normHabilidad(h)) }));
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
      habilidades: lista(c.habilidades).slice(0, 4).map(h => normHabilidad(h)), ...(typeof c.sub === "string" && c.sub ? { sub: c.sub.slice(0, 30) } : {}),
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
  const oroDeInicio = c => c.tipo === "recurso" && (!c.habilidades.length || c.palabras.includes("oro_inicial"));
  function validarMazo(juego, m) {
    const e = [], total = Object.values(m.cartas).reduce((a, b) => a + b, 0);
    if (total !== juego.reglas.tamanoMazo) e.push(`tiene ${total} cartas y el juego pide ${juego.reglas.tamanoMazo}`);
    for (const [k, n] of Object.entries(m.cartas)) { const c = juego.cartas.find(x => x.id === k); if (c && n > copiasDe(juego, c)) e.push(`lleva ${n} copias de «${c.nombre}» y ${copiasDe(juego, c) === 1 && juego.reglas.copias > 1 ? "es carta única" : "el máximo es " + copiasDe(juego, c)}`); }
    if (juego.reglas.copiasPorNombre) { const por = {}; for (const [k, n] of Object.entries(m.cartas)) { const c = juego.cartas.find(x => x.id === k); if (c && copiasDe(juego, c) !== Infinity) (por[c.nombre] ||= { n: 0, v: 0, t: copiasDe(juego, c) }).n += n, por[c.nombre].v++; } for (const [k, x] of Object.entries(por)) if (x.v > 1 && x.n > x.t) e.push(`lleva ${x.n} cartas llamadas «${k}» y el máximo es ${x.t}`); }
    if (juego.reglas.recursoDelMazo && juego.reglas.mulligan && juego.cartas.some(oroDeInicio) && !juego.cartas.some(c => m.cartas[c.id] && oroDeInicio(c))) e.push(`no lleva ningún ${juego.reglas.nombreRecurso} inicial o sin habilidad para empezar`);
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
      if (c.tipo === "hechizo" && !c.habilidades.some(h => h.cuando === "al_entrar" || h.cuando === "responder" || h.efecto === "valquiria" || h.efecto === "desterrar_muerto")) c.pendiente || c.pasos.length || add(false, c.nombre, "es un hechizo sin habilidad «Al jugarse»: no hace nada");
      if (r.recurso === "automatico" && c.tipo !== "recurso" && c.coste > r.recursoMaximo) add(false, c.nombre, `cuesta ${c.coste} y el recurso llega como máximo a ${r.recursoMaximo}`);
      for (const h of c.habilidades) if (h.efecto === "invocar" && !juego.cartas.some(x => x.id === h.carta && x.tipo === "criatura")) add(false, c.nombre, "invoca una criatura que no existe");
    }
    for (const m of juego.mazos) for (const e of validarMazo(juego, m)) add(false, `Mazo ${m.nombre}`, e);
    return p;
  }
  function textoHabilidad(juego, h) {
    const f = i => (juego.facciones.find(x => x.id === i) || {}).nombre || "?", carta = i => (juego.cartas.find(x => x.id === i) || {}).nombre || "esa carta";
    if (h.txt) return h.txt; let t = EFECTOS[h.efecto].txt(h.n, h.objetivo, { juego, hab: h }); if (h.exige) t = "Solo entra si hay a quién destruir. " + t; const propioTexto = EFECTOS[h.efecto].continua || EFECTOS[h.efecto].ops || ["prohibir", "excluir", "entregar", "cambiar", "poner", "quitar_mano", "prestar"].includes(h.efecto);
    if (h.por) t += ` ${h.por === "sub" ? "por cada " + h.sub + " en juego" : POR[h.por]}${h.porFaccion ? " de " + f(h.porFaccion) : ""}`; if (h.dura) t += h.dura === 1 ? " por el turno" : " hasta el final del próximo turno"; if (h.en && h.efecto !== "retroceder") t += { ataque: " al atacar", defensa: " al bloquear", batalla: " (en combate)" }[h.en]; if (h.deFaccion) t += ` (cuando es ${f(h.deFaccion)})`; if (h.armada) t += " (solo con arma)"; if (h.otras) t += " (menos esta)"; if (h.condena) t += ", y se destruye al final del turno"; if (h.piso !== undefined) t += ` (de fuerza ${h.piso} o más)`; if (h.con) t += ` (solo con «${REGLAS_PALABRA[h.con].toLowerCase()}»)`; if (h.desarmada) t += " (sin arma)"; if (h.nueva) t += " (recién jugada)"; if (h.copiada) t += " (que sea copia)"; if (h.igual) t += " con su misma fuerza"; if (h.usos) t += ` (hasta ${h.usos} veces por turno)`; if (h.rescate) t += `, salvo que el rival bote ${h.rescate} de su mazo`; if (h.muda) t = (h.dura ? "cancela la habilidad de esa carta por el turno" : "esa carta entra sin su habilidad") + (h.baraja ? " y la baraja en su mazo" : ""); if (h.deOtro) t = "el rival: " + t;
    if (!propioTexto && h.efecto !== "buscar" && h.clase && !h.muda) t += ` (solo ${CLASES[h.clase]})`;
    if (h.efecto === "buscar") ; else if (h.faccion) t += ` (solo ${f(h.faccion)})`;
    if (h.tope !== undefined && h.efecto !== "buscar") t += ` (de fuerza ${h.tope} o menos)`;
    const si = { faccion: `si controlas ${h.siN} o más de ${f(h.siFaccion)}, `, mesa: `si controlas ${h.siN} o más criaturas, `, vida_baja: `si tu vida es ${h.siN} o menos, `, mano_vacia: "si no tienes cartas en la mano, ", primera: "si es tu primera carta de la partida, ", menos_criaturas: "si tienes menos criaturas que el rival, ", mas_recursos: "si tienes más recursos que el rival, ", menos_mano: "si el rival tiene menos cartas en la mano, ", mazo_bajo: `si te quedan menos de ${h.siN} cartas en el mazo, `, armada: "si lleva un arma, ",
      copias: `con ${h.siN} copias en juego, `, misma_raza: "si todas tus criaturas son de la misma facción, ", mezcla: `si alguna criatura tuya no es ${f(h.siFaccion)}, `, ataco: `si ${h.siNo ? "no " : ""}atacó este turno, `, rival_recursos: `si el rival tiene ${h.siN} recursos más que tú, `, batalla: "en combate, ", defiendo: "si te atacan, ", bloquea: "si está bloqueando, ", contra: "si bloquea a una que no puede ser bloqueada, ",
      lleva: `con ${h.siN} ${carta(h.siCarta)}, `, sub: `si es ${h.siCarta}, `, es_carta: `si es ${carta(h.siCarta)}, `, hay_rival: "si el rival tiene criaturas, ", cartas_rival: `si el rival tiene ${h.siN} cartas en juego, `, desarmados: "si ningún atacante lleva armas, ", jugo_poco: `si el rival jugó ${h.siN} cartas o menos, ` }[h.si] || "";
    if (h.luego) t += h.luego.map(l => "; " + sinPunto(textoHabilidad(juego, { ...l, cuando: "al_entrar" }))).join("");
    const pre = { al_entrar: "", activada: sinCoste(juego.reglas) ? "Una vez por turno: " : [h.coste || !(h.sacrifica || h.pagaMano || h.pagaMazo || h.pagaRecurso) ? `${h.coste} de ${juego.reglas.nombreRecurso}` : "", h.sacrifica ? h.exilia ? "destierra esta carta" : "destruye esta carta" : "", h.pagaMano ? `descarta ${h.pagaMano}` : "", h.pagaMazo ? `bota ${h.pagaMazo} de tu mazo` : "", h.pagaRecurso ? `destruye ${h.pagaRecurso} de tus ${juego.reglas.nombreRecurso}` : ""].filter(Boolean).join(", ") + ": ", rival_ataca: "Cuando el rival ataca, ", rival_invoca: "Cuando el rival juega una criatura, ", continua: "", replica: h.sacrifica ? "destruye esta carta en respuesta y " : h.pagaAliado ? "destruye una criatura tuya en respuesta y " : "" }[h.cuando] ?? DISPARADORES[h.cuando] + ", ";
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
    if (r.recursoDelMazo) llena(oroDeInicio, 1, 1);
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
  const api = { TIPOS, RAREZAS, FASES, REGLAS_PALABRA, DISPARADORES, OBJETIVOS, ELEGIBLES, CRIATURAS, EFECTOS, CONDICIONES, MOTIVOS, REGLAS, LIMITES, OPCIONES, POR, ZONAS, DESTINOS, DURA, CLASES, NO_CARTA, CONTINUAS, APOYO, deClase, nombreTipo, caben, id, normalizar, normHabilidad, revisar, validarMazo, copiasDe, sinCoste, tributosDe, textoHabilidad, completarMazo };
  g.Catalogo = api; if (typeof module === "object") module.exports = api;
})(globalThis);
