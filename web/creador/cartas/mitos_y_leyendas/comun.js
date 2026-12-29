"use strict";
/* Traducción de las cartas de Primera Era a datos del motor.
   Solo figuran las que se ejecutan enteras; las demás conservan su texto como pendiente. */
const E = "al_entrar", A = "al_atacar", M = "al_morir", X = "activada", K = "continua", D = "al_danar", B = "al_bloquear", BB = "al_ser_bloqueada", SB = "sin_bloqueo", Q = "requisito", IT = "inicio_turno", FT = "fin_turno";
const [va, ca, li, ch, gu, be, di, ab, ba, cb, dr, km, xi, cr, cm] = ["vampiro", "cazador", "licantropo", "chaman", "guerrero", "bestia", "dios", "abominacion", "barbaro", "caballero", "dragon", "kami", "xian", "criaturas", "campeon"];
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
/* Ayudantes de las dos últimas ediciones. quieto: no fue atacante en ese turno. */
const quieto = { si: "ataco", siNo: true }, elige = (o, ops, cuando = E, x) => h(cuando, "elige", 0, o, { ops, ...x }), veda = (o, clase, x) => h(E, "prohibir", 0, o, { clase, ...x }), grupo = n => h(K, "compania", n);
const virtual = (n, clase, x) => h(X, "recurso", n, "", { coste: 0, clase, si: "batalla", ...x }), exilio = (n, clase) => h(E, "buscar", n, R, { zona: "mazo", destino: "destierro", ...(clase ? { clase } : {}) });
const dosKatanas = [h(K, "porta", 2, "", { siCarta: "es211" }), da(K, "esquiva", YO, { si: "lleva", siN: 2, siCarta: "es211" })];
/* "YO" en carta se sustituye por el id de la propia carta. */

module.exports = { E, A, M, X, K, D, B, BB, SB, Q, IT, FT, va, ca, li, ch, gu, be, di, ab, ba, cb, dr, km, xi, cr, cm, CR, CP, C, TP, TR, T, YO, R, P, T1, T2, h, busca, recupera, pot, deb, da, mata, robar, moler, tirar, oro, sinOro, por, evade, anula, armaBarata, S0, quieto, elige, veda, grupo, virtual, exilio, dosKatanas };
