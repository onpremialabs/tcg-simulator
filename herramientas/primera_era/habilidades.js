"use strict";
/* Traducción de las cartas de Primera Era a datos del motor.
   Solo figuran las que se ejecutan enteras; las demás conservan su texto como pendiente. */
const E = "al_entrar", A = "al_atacar", M = "al_morir", X = "activada", K = "continua", D = "al_danar", B = "al_bloquear", BB = "al_ser_bloqueada", SB = "sin_bloqueo", Q = "requisito", IT = "inicio_turno", FT = "fin_turno";
const [va, ca, li, ch, gu, be, di, ab, ba, cb, dr] = ["vampiro", "cazador", "licantropo", "chaman", "guerrero", "bestia", "dios", "abominacion", "barbaro", "caballero", "dragon"];
const CR = "criatura_rival", CP = "criatura_propia", C = "criatura", TP = "todas_propias", TR = "todas_rivales", T = "todas", YO = "si_misma", R = "rival", P = "propio";
const T1 = { dura: 1 }, T2 = { dura: 2 };
const h = (cuando, efecto, n, objetivo, x) => ({ cuando, efecto, n: n || 0, objetivo: objetivo || "", ...x });
const busca = (cuando, destino, x, n = 1) => h(cuando, "buscar", n, P, { zona: "mazo", destino, ...x });
const recupera = (cuando, destino, x, n = 1) => h(cuando, "buscar", n, P, { zona: "cementerio", destino, ...x });
const pot = (cuando, n, o, x) => h(cuando, "potenciar", n, o, x), deb = (cuando, n, o, x) => h(cuando, "debilitar", n, o, x);
const da = (cuando, regla, o, x) => h(cuando, "otorgar", 0, o, { regla, ...x });
const mata = (cuando, o, x) => h(cuando, "destruir", 0, o, x);
const robar = (n, cuando = E, o = P) => h(cuando, "robar", n, o), moler = (n, o = R, cuando = E, x) => h(cuando, "moler", n, o, x), tirar = (n, o = R, cuando = E, x) => h(cuando, "descartar", n, o, x);
const oro = (n, x, cuando = E) => h(cuando, "recurso", n, "", x), sinOro = (n, o = R, cuando = E) => h(cuando, "quitar_recurso", n, o);
const por = (que, porFaccion, n = 1) => pot(K, n, YO, { por: que, ...(porFaccion ? { porFaccion } : {}) });
const evade = (faccion, salvo) => h(K, "evadir", 0, YO, { faccion, ...(salvo ? { salvo } : {}) });
const anula = clase => h("responder", "anular", 0, "", clase ? { clase } : {});
const armaBarata = n => h(K, "coste", n, YO, { menos: true, clase: "arma" });
const S0 = { coste: 0, sacrifica: true };
/* "YO" en carta se sustituye por el id de la propia carta. */
module.exports = {
  el001: [busca(E, "mano")], el005: [busca(X, "mesa", { clase: "recurso", ...S0 })], el006: [deb(E, 9999, CR, T1)], el007: [pot(A, 1, YO, T1)], el009: [pot(M, 1, CP)], el012: [pot(E, 1, TP, T1)],
  el014: [por("copias")], el015: [h(E, "ver_mano", 0, R)], el018: [moler(4, P, Q)], el020: [mata(E, C)], el027: [recupera(M, "mano", { carta: "YO" })], el028: [da(E, "no_bloquea", TR, T1)], el031: [pot(E, 3, CP, T1)],
  el034: [oro(1, S0, X)], el037: [da(X, "quieta", CR, { ...T1, coste: 0, pagaMazo: 2 })], el040: [pot(E, 3, CP)], el046: [mata(E, C), busca(E, "mano", { clase: "recurso" }, 2)], el048: [deb(IT, 1, YO)], el049: [evade(cb, true)],
  el053: [robar(1)], el054: [mata(E, CP)], el055: ["esquiva"], el058: [busca(E, "mano", { carta: "YO" })], el061: [robar(1)], el065: [tirar(2)], el067: [recupera(X, "mesa", { clase: "criatura", ...S0 })], el074: [da(E, "quieta", CR, T2)],
  el076: [da(X, "solo_bloquea", CR, { ...T2, coste: 3 })], el078: [tirar(1)], el080: [da(E, "solo_bloquea", TR, T2)], el083: [robar(1)], el085: [mata(E, TR, { piso: 4 })], el087: [sinOro(1)], el089: [h(E, "ver_mazo", 3, P)],
  el091: [recupera(E, "mano", { clase: "hechizo" })], el094: [pot(E, 3, CP, { ...T1, en: "defensa" })], el097: [deb(E, 1, TR, T1)], el099: ["esquiva"], el100: ["solo_bloquea"], el107: [pot(E, 1, T, { faccion: cb })], el108: [moler(2)],
  el109: [robar(2), tirar(1, P)], el110: [pot(E, 1, CP)], el112: [da(E, "no_bloquea", CR, T1)], el113: [recupera(E, "mano")], el114: [robar(6)], el115: [h(E, "ver_mazo", 1, R)], el117: [por("recursos")],
  el118: [busca(E, "mesa", { clase: "criatura", faccion: cb })], el120: ["esquiva"], el127: [sinOro(2, P, Q)], el131: [h(E, "ver_mano", 0, R), tirar(1, R, E, { clase: "recurso" })], el133: [busca(E, "mano", { faccion: dr })], el134: [h(E, "silenciar", 0, C, T1)],
  el136: [moler(1, P)], el138: ["debe_atacar"], el142: [oro(1)], el143: [h(E, "helar", 0, R)], el145: [h(E, "curar", 5, P)], el147: ["caza"], el149: [pot(E, 3, CP, { ...T1, faccion: va })], el150: [oro(2)], el151: [pot(A, 1, YO, T1)],
  el152: [h(E, "buscar", 1, R, { zona: "mazo", destino: "cementerio", faccion: dr })], el153: [tirar(1, "ambos", E, { clase: "hechizo" })], el154: [pot(A, 1, TP, { ...T1, en: "ataque", faccion: cb })], el157: [recupera(M, "mano", { carta: "YO" })],
  el159: [h(E, "sin_robo", 0, R)], el162: ["unica", anula()], el164: [da(E, "sin_dano", CR, { ...T1, en: "ataque" })], el168: [h(E, "barajar", 0, CR)], el171: [deb(BB, 1, "causante", T1)],

  mu001: [mata(E, CR, { en: "ataque" })], mu002: [mata(E, CR, { en: "defensa" })], mu003: [da(E, "solo_bloquea", CR, T2)], mu004: [mata(E, T, { faccion: va })], mu006: [mata(E, C, { faccion: va })], mu007: [tirar(1, "ambos", E, { azar: true })],
  mu010: [da(E, "debe_atacar", TR, T2)], mu012: ["unica", oro(1, { por: "recursos" })], mu013: [da(E, "sin_dano", CR, { ...T1, faccion: va, en: "ataque" })], mu014: [pot(E, 1, T, { ...T1, faccion: li })], mu015: [da(E, "sin_dano", T, { ...T1, faccion: va })],
  mu017: [mata(E, T)], mu018: [h(E, "doblar", 0, CP), h(E, "condenar", 0, CP)], mu019: [moler(3)], mu020: [da(E, "vuelve", TP, T1)], mu022: [sinOro(2)], mu023: [mata(E, C), da(E, "solo_bloquea", TR, T2)], mu024: [sinOro(1, P, Q), robar(1)],
  mu025: [h(E, "renovar", 0, P)], mu026: [h(E, "ver_mano", 0, R), tirar(20, R, E, { clase: "hechizo" })], mu027: [tirar(1, P, Q), h(E, "ver_mano", 0, R)], mu029: [h(E, "buscar", 1, R, { zona: "mazo", destino: "mesa", clase: "criatura" })], mu030: [mata(E, "apoyo")],
  mu031: ["esquiva"], mu032: ["vuelve"], mu033: [pot(K, 3, YO), h(A, "condenar", 0, YO)], mu036: ["quieta", { enRival: true }], mu037: [h(A, "condenar", 0, YO), { enRival: true }], mu038: [por("mano_rival")], mu040: [evade(va)],
  mu043: [da(X, "solo_bloquea", CR, { ...T2, faccion: va, coste: 1 })], mu044: [mata(X, "reliquia_rival", { coste: 2 })], mu045: [h(X, "devolver", 0, "carta_rival", { coste: 3 })], mu046: [oro(2, { coste: 0, pagaMano: 1 }, X)], mu047: [tirar(1, R, X, { coste: 3, elige: true })],
  mu049: [mata(X, "arma_rival", { coste: 1 })], mu050: [pot(K, 1, TP, { en: "defensa" })], mu052: [mata(D, "reliquia")], mu056: [busca(E, "mano", { faccion: li, clase: "criatura" })], mu060: [h(E, "ver_mazo", 1, R)],
  mu071: [pot(K, 1, TP, { faccion: va, en: "ataque" }), pot(K, 1, YO, { en: "ataque" })], mu072: ["prisa"], mu073: [da(X, "debe_atacar", CR, { ...T2, coste: 1 })], mu074: [h(A, "condenar", 0, YO), h(B, "condenar", 0, YO)], mu077: [por("criaturas", cb), evade(cb)],
  mu078: [sinOro(1, P)], mu079: [por("recursos_rival")], mu080: [busca(D, "mano", { faccion: va, clase: "criatura" })], mu081: [tirar(2, P, Q)], mu082: [sinOro(1, P, A), pot(A, 1, YO, T1)], mu084: [evade(cb)], mu085: [por("mano_rival")],
  mu091: [por("criaturas", ca)], mu092: ["porta2"], mu093: [deb(BB, 1, "causante", { ...T1, faccion: va })], mu094: ["solo_bloquea"], mu095: [moler(1)], mu096: [pot(A, 1, YO, T1)], mu097: [pot(SB, 1, YO, T1)], mu098: [h(B, "doblar", 0, YO, T1)], mu099: [h(E, "ver_mano", 0, R)],
  mu110: [sinOro(1, R, SB)], mu127: [h(K, "coste", 1, "ambos", { clase: "arma" })], mu128: [pot(K, 1, T, { faccion: va })], mu129: [pot(K, 1, T, { faccion: li })], mu132: [da(K, "no_bloquea", T, { armada: true })], mu135: [da(K, "solo_bloquea", T, { armada: true })],
  mu137: [busca(E, "mesa", { clase: "criatura", condena: true })], mu138: [moler(3)], mu140: [moler(1, R, E, { por: "mano_rival" })], mu141: [busca(E, "mano", { clase: "recurso" })], mu145: [oro(3, { clase: "arma" })], mu146: [oro(2, { faccion: va })], mu147: [oro(2, { faccion: li })],
  mu149: [sinOro(1)], mu150: [evade(cb)], mu154: [por("criaturas", va)], mu155: ["porta2"], mu159: [recupera(E, "mano", { clase: "recurso" }, 2)], mu161: ["prisa"], mu162: [tirar(1, P, FT)], mu164: [armaBarata(2)], mu166: ["esquiva", tirar(20, P)], mu167: ["porta2"],
  mu169: [evade(li, true)], mu170: ["solo_bloquea"], mu171: [mata(D, "reliquia_rival")], mu173: [oro(1, { ...S0, por: "criaturas_propias", porFaccion: li }, X)], mu174: [pot(E, 1, TP, { faccion: ca, otras: true })],

  ir002: [mata(E, CR)], ir003: [anula("arma")], ir004: [anula("reliquia")], ir005: [anula("hechizo")], ir006: [da(E, "esquiva", TP, T1)], ir007: [busca(E, "mano", { clase: "hechizo" })], ir008: [busca(E, "mano", { clase: "criatura" })], ir011: [tirar(2, R, E, { elige: true }), robar(1)],
  ir012: [h(E, "escudo", 0, "")], ir013: [anula("criatura")], ir014: [da(E, "esquiva", CP, T1)], ir015: [h(E, "doblar", 0, CP, T1)], ir016: [h(E, "curar", 5, P, { si: "mazo_bajo", siN: 5 })], ir017: [mata(E, C), mata(E, C), h(E, "turno_extra", 0, "")],
  ir018: [h(E, "buscar", 1, R, { zona: "mazo", destino: "mesa", clase: "criatura" })], ir019: [tirar(2, P, Q), busca(E, "mano", { clase: "recurso" }, 2)], ir022: [moler(1, R, E, { por: "criaturas_rivales" })], ir024: [da(E, "esquiva", T, { ...T1, armada: true })], ir025: [oro(2, { faccion: ch })],
  ir026: [oro(2, { clase: "apoyo" })], ir030: [h(E, "doblar", 0, CP, { ...T1, en: "defensa" })], ir032: [da(K, "esquiva", TP)], ir034: [h(K, "coste", 1, P, { faccion: ch, menos: true })], ir035: [h(K, "coste", 1, R)], ir037: [da(K, "porta2", TP)], ir038: [pot(K, 1, TP)],
  ir042: ["esquiva", pot(K, 3, YO)], ir043: ["caza"], ir045: [tirar(20, R, BB)], ir046: ["esquiva", pot(K, 1, YO)], ir047: [h(D, "recurso_fijo", 1, "")], ir048: [tirar(1, R, D)], ir049: [por("recursos")], ir050: ["esquiva"],
  ir051: [pot(M, 1, TP)], ir052: [mata(X, C, { tope: 1, coste: 1 })], ir053: [deb(X, 9999, CR, { ...T1, coste: 1 })], ir054: [por("reliquias")], ir055: [pot(M, 1, TP, { faccion: ch })], ir056: ["esquiva", tirar(1, P, Q)], ir057: ["caza"], ir058: ["esquiva", "unica", moler(2, P, Q)],
  ir059: [deb(X, 9999, CR, { ...T1, ...S0 })], ir060: [pot(B, 1, YO, T1)], ir061: [busca(D, "mano", { faccion: ch, clase: "criatura" })], ir062: [por("criaturas_propias", ch)], ir063: [moler(3)], ir064: [busca(E, "mesa", { clase: "reliquia" })], ir065: [armaBarata(20)],
  ir066: [h(X, "ver_mazo", 1, R, { coste: 1 })], ir067: [sinOro(2)], ir068: [recupera(E, "mano", { clase: "reliquia" })], ir070: [recupera(M, "mazo", {}, 3)], ir071: ["esquiva"], ir072: [por("criaturas", ch, 2)], ir073: ["porta2"], ir074: [da(K, "esquiva", YO, { armada: true })],
  ir075: ["prisa", "esquiva"], ir076: ["prisa", "esquiva", h(A, "condenar", 0, YO)], ir077: ["prisa"], ir078: [recupera(E, "mano", { clase: "reliquia" })], ir079: ["unica", tirar(20, P, Q)], ir080: [pot(A, 1, YO, T1)], ir081: [mata(X, "reliquia_rival", S0)], ir084: [evade(ch)], ir085: [armaBarata(1)],
  ir086: [por("armas")], ir087: [h(E, "ver_mano", 0, R)], ir088: ["porta2"], ir089: ["porta2"], ir091: [robar(4), tirar(2, P)], ir092: ["porta2"], ir093: [mata(E, "arma")], ir094: [pot(A, 1, YO, T1)], ir096: [mata(E, T, { tope: 2 })], ir100: ["solo_bloquea"], ir102: ["vuelve"],
  ir103: [pot(E, 1, TP, { faccion: be })], ir104: ["esquiva", da(K, "esquiva", TP, { faccion: be })], ir105: [pot(A, 1, YO, T1)], ir107: [pot(M, 2, CP, { faccion: be })], ir108: [busca(BB, "mano", { clase: "arma" })],

  ra001: [tirar(20), robar(4, E, R)], ra002: [h(E, "doblar", 0, TP, T1)], ra005: [mata(E, "todo"), moler(2)], ra006: [mata(E, "apoyo"), moler(1, P)], ra012: [recupera(E, "mazo", { faccion: di, clase: "criatura" })], ra014: [busca(X, "mesa", { faccion: di, tope: 4, coste: 4 })], ra015: [tirar(1, R, D)],
  ra016: [h(X, "curar", 5, P, { coste: 5 })], ra018: [busca(E, "mano", { clase: "recurso", si: "primera" }, 2)], ra021: ["prisa", da(K, "prisa", TP, { faccion: ab })], ra026: [pot(X, 1, TP, { ...S0, otras: true })], ra030: [mata(E, CR, { tope: 4 })], ra031: [mata(E, CR)],
  ra033: [pot(K, 2, TP, { faccion: ba }), pot(K, 2, YO)], ra035: ["vuelve", da(K, "vuelve", TP, { faccion: ba })], ra036: [busca(E, "mano", { faccion: di, clase: "criatura" })], ra039: [h(E, "devolver", 0, CR), robar(1)], ra040: [mata(E, CR, { piso: 4 })], ra042: [da(E, "vuelve", T, { ...T1, armada: true })],
  ra050: [tirar(1, R, E, { elige: true }), moler(1)], ra051: [tirar(20, "ambos"), robar(5, E, "ambos")], ra052: [h(E, "helar", 0, R)], ra056: [moler(1, R, IT)], ra061: [pot(K, 1, YO), h(E, "recurso_fijo", 1, ""), robar(1)], ra063: [recupera(E, "mazo", { faccion: di, tope: 3 })], ra065: [busca(M, "mano")],
  ra066: [recupera(E, "mazo", { costeMax: 3 })], ra069: [busca(E, "mano", { clase: "reliquia", si: "primera" })], ra071: [h(Q, "nada", 0, "", { si: "menos_criaturas" })], ra072: [busca(B, "mano", { clase: "recurso" })], ra073: [mata(E, "reliquia")], ra074: [mata(E, CR, { tope: 3 })],
  ra075: [h(E, "recurso_fijo", 1, "")], ra076: [h(E, "llenar", 8, "ambos")], ra077: [mata(E, "carta_rival"), robar(1)], ra078: [deb(E, 3, C)], ra079: [recupera(E, "mazo", {}, 3), robar(2)], ra083: [h(E, "ver_mano", 0, R), robar(1)], ra084: [mata(E, C, { armada: true })], ra085: [da(K, "vuelve", TP)],
  ra086: [mata(X, "carta_rival", { coste: 4 })], ra087: ["sin_limite", pot(K, 1, YO)], ra089: [pot(X, 1, YO, { coste: 0, pagaMano: 1 })], ra090: [recupera(E, "mazo", { faccion: di, tope: 1 })], ra091: [recupera(E, "mazo", { faccion: di, tope: 2 })], ra095: [por("recursos_cementerio")],
  ra096: [pot(X, 2, YO, { coste: 0, pagaRecurso: 1 })], ra097: [recupera(M, "mazo", { carta: "YO" })], ra103: [robar(1, X)].map(x => ({ ...x, coste: 1 })), ra105: [pot(X, 1, YO, { coste: 1 })], ra107: ["solo_bloquea"], ra108: [recupera(E, "mazo", { costeMax: 1 })], ra109: [recupera(E, "mazo", { costeMax: 2 })],
};
