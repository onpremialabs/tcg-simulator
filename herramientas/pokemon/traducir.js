"use strict";
/* Traduce el texto (inglés) de un ataque a pasos del motor. Devuelve null si queda algo sin entender:
   nunca se ejecuta un ataque a medias. */
const TIPO = { Colorless: "incoloro", Fire: "fuego", Water: "agua", Grass: "planta", Lightning: "rayo", Psychic: "psiquico", Fighting: "lucha", Darkness: "oscuridad", Metal: "metal" };
const T = "(Colorless|Fire|Water|Grass|Lightning|Psychic|Fighting|Darkness|Metal)", ES = { asleep: "dormido", confused: "confundido", paralyzed: "paralizado", poisoned: "veneno" };
const t = x => x ? TIPO[x[0].toUpperCase() + x.slice(1).toLowerCase()] : undefined, num = x => ({ a: 1, an: 1, one: 1, two: 2 })[String(x).toLowerCase()] ?? +x;
const est = s => s.toLowerCase().split(/,| and | or /).map(x => ES[x.trim()]).filter(Boolean), op = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
const D = "the defending pokémon", NT = "during your opponent's next turn";
const R = [];
const regla = (re, f) => R.push([new RegExp("^(?:" + re.replace(/#/g, "(\\d+)").replace(/\bDEF\b/g, D).replace(/\bNT\b/g, NT).replace(/\bTIPO\b/g, T).replace(/~/g, "~") + ")(?=$|[.;,\\s])", "i"), f]);

/* Daño */
regla("this attack does # damage plus # more damage for each damage counter on ~", (a, b) => [{ e: "mas", n: +b, por: { k: "cont", a: "yo" } }]);
regla("(?:this attack )?does # damage plus # (?:more )?damage for each damage counter on (~|DEF)", (a, b, q) => [{ e: "mas", n: +b, por: { k: "cont", a: q === "~" ? "yo" : "rival" } }]);
regla("(?:this attack )?does # damage plus # damage times the number of damage counters on ~", (a, b) => [{ e: "mas", n: +b, por: { k: "cont", a: "yo" } }]);
regla("(?:this attack )?does # damage times the number of damage counters on ~", a => [{ e: "mas", n: +a, por: { k: "cont", a: "yo" } }]);
regla("does # damage minus # damage for each damage counter on ~", (a, b) => [{ e: "mas", n: -b, por: { k: "cont", a: "yo" } }]);
regla("(?:this attack )?does # damage plus # more damage for each (?:TIPO )?energy attached to ~ but not used to pay for this attack(?:'s energy cost)?(?:\\. (?:you can't add more than # damage in this way|extra \\w+ energy after the #nd (?:doesn't|don't) count))?", (a, b, f, tope, m) => [{ e: "mas", n: +b, por: op({ k: "energia", a: "yo", f: t(f), sobra: true }), ...(tope || m ? { tope: tope ? +tope : m * b } : {}) }]);
regla("(?:this attack )?does # damage plus # (?:more )?damage for each energy (?:card )?attached to (?:DEF)", (a, b) => [{ e: "mas", n: +b, por: { k: "energia", a: "rival" } }]);
regla("does # damage times the number of energy attached to DEF", a => [{ e: "mas", n: +a, por: { k: "energia", a: "rival" } }]);
regla("(?:this attack )?does # damage plus # more damage for each special energy card attached to DEF", (a, b) => [{ e: "mas", n: +b, por: { k: "especial", a: "rival" } }]);
regla("(?:this attack )?does # damage plus # more damage for each of your benched pokémon", (a, b) => [{ e: "mas", n: +b, por: { k: "banca", a: "yo" } }]);
regla("(?:this attack )?does # damage plus # more damage for each ([^.]+?) (you have in play|on your bench)", (a, b, l, z) => [{ e: "mas", n: +b, por: { k: "nombre", l: nombres(l), z: /bench/i.test(z) ? "banca" : "mesa" } }]);
regla("does # damage times the number of ~s you have in play", a => [{ e: "mas", n: +a, por: { k: "nombre", l: ["~"], z: "mesa" } }]);
regla("does # damage times the total number of ([^.]+?) in play\\. then, this attack does # damage to each [^.]+\\. don't apply weakness and resistance", () => null);
regla("this attack does # damage plus # more damage for each fire energy (?:card )?(?:you )?discarded in this way", (a, b) => [{ e: "mas", n: +b, por: { k: "pagadas" } }]);
regla("this attack does # damage times the number of heads to DEF and # damage times the number of tails to ~", (a, b) => [{ e: "mas", n: +a, por: { k: "caras" } }, { e: "danar", a: "yo", n: +b, por: { k: "cruces" } }]);
regla("this attack does # damage times (?:the|then) number of heads(?: you get)?", a => [{ e: "mas", n: +a, por: { k: "caras" } }]);
regla("this attack does # damage plus # (?:more )?damage for each heads", (a, b) => [{ e: "mas", n: +b, por: { k: "caras" } }]);
regla("this attack does # damage for each fire energy card you discarded in this way", a => null);
regla("this attack does # damage plus # more damage(?: to DEF)?", (a, b) => [{ e: "mas", n: +b }]);
regla("this attack does # damage instead of #", a => [{ e: "base", n: +a }]);
regla("this attack does no damage(?: to DEF)?", () => [{ e: "base", n: 0 }]);
regla("this attack does nothing to DEF", () => [{ e: "base", n: 0 }]);
regla("this attack's base damage is # instead of #", a => [{ e: "base", n: +a }]);
regla("this attack's base damage is doubled", () => [{ e: "doble" }]);
regla("this attack does # damage plus ~ does # damage to itself", (a, b) => [{ e: "danar", a: "yo", n: +b }]);
regla("this attack does # damage plus # more damage and # damage to each of your opponent's benched pokémon", (a, b, c) => [{ e: "mas", n: +b }, { e: "danar", a: "banca_rival", n: +c }]);
regla("does damage(?: to DEF)? equal to half DEF's remaining hp", () => [{ e: "mas", n: 10, por: { k: "mitad", z: "MITAD" } }]);
regla("does # damage times the number of cards with ~ in their names that you have in play", a => [{ e: "mas", n: +a, por: { k: "nombre", con: "~" } }]);
regla("during your next turn, ~'s ([\\w' -]+?)(?: attack)?'s base damage is # instead of #", (q, n) => [{ e: "efecto", a: "yo", r: "base_de", con_n: q, n: +n, dura: 2 }]);
regla("during your next turn, ~'s ([\\w' -]+?)(?: attack)?'s base damage is doubled", q => [{ e: "efecto", a: "yo", r: "dobla", con_n: q, dura: 2 }]);
/* Daño a otros */
regla("if DEF isn't colorless, this attack does # damage to each benched pokémon of the same type as DEF", n => [{ e: "si", c: { k: "no_tipo", a: "rival", f: "incoloro" }, si: [{ e: "danar", a: "bancas", n: +n, mismo: true }] }]);
regla("for each of your opponent's benched pokémon, flip a coin\\. if heads, this attack does # damage to that pokémon\\. then, ~ does # damage times the number of tails to itself", (n, m) => [{ e: "danar", a: "banca_rival", n: +n, moneda: true }, { e: "danar", a: "yo", n: +m, por: { k: "cruces" } }]);
regla("you may discard (?:#|a) fire energy card attached to ~ when you use this attack\\. if you do and if your opponent has any benched pokémon, choose # of them and this attack does # damage to it", (_, q, n) => [{ e: "pagar", libre: true, tope: 1, f: "fuego" }, { e: "danar_a", z: "banca", n: +n, por: { k: "pagadas" } }]);
regla("if there is a stadium card in play, (?:you may )?discard it", () => [{ e: "sin_estadio" }]);
const FIN = "(?:\\. don't apply weakness and resistance(?: for this attack)?)?";
regla("(?:this attack )?(?:does|do) # damage to each (?:of your opponent's benched pokémon|benched pokémon on your opponent's side)", n => [{ e: "danar", a: "banca_rival", n: +n }]);
regla("(?:this attack )?does # damage to each of your own benched pokémon", n => [{ e: "danar", a: "banca_propia", n: +n }]);
regla("(?:this attack )?(?:does|do) # damage to each (?:benched pokémon|pokémon on each player's bench)", n => [{ e: "danar", a: "bancas", n: +n }]);
regla("does # damage to each player's bench", n => [{ e: "danar", a: "bancas", n: +n }]);
regla("does # damage to each pokémon that isn't TIPO on each player's bench", (n, f) => [{ e: "danar", a: "bancas", n: +n, no_f: t(f) }]);
regla("does # damage to each TIPO pokémon on your opponent's bench", (n, f) => [{ e: "danar", a: "banca_rival", n: +n, f: t(f) }]);
regla("(?:this attack )?does # damage to each of your opponent's pokémon" + FIN, n => [{ e: "danar", a: "rivales", n: +n }]);
regla("does # damage to each of your opponent's pokémon for each energy card attached to that pokémon" + FIN, n => [{ e: "danar", a: "rivales", n: +n, porCada: "*" }]);
regla("does # damage to each non-TIPO pokémon in play" + FIN, (n, f) => [{ e: "danar", a: "todos", n: +n, no_f: t(f) }]);
regla("does # damage to each pokémon in play that has a pokémon power" + FIN, n => [{ e: "danar", a: "todos", n: +n, poder: true }]);
regla("this attack does # damage to each other pokémon" + FIN, n => [{ e: "danar", a: "todos", n: +n, otros: true }]);
regla("for each benched pokémon in play, flip a coin\\. if heads, this attack does # damage to that pokémon", n => [{ e: "danar", a: "bancas", n: +n, moneda: true }]);
regla("for each pokémon in play, flip a coin\\. for each heads, this attack does # damage to that pokémon" + FIN, n => [{ e: "danar", a: "todos", n: +n, moneda: true }]);
regla("flip a coin for each of your opponent's pokémon\\. for each heads, this attack does # damage to that pokémon" + FIN + "\\. remove a number of damage counters from ~ equal to the damage dealt", n => [{ e: "danar", a: "rivales", n: +n, moneda: true }, { e: "curar", a: "yo", parte: 1 }]);
regla("(?:if your opponent has any benched pokémon, )?choose (?:up to )?# of (?:them|your opponent's benched pokémon)(?:,? and|\\.) this attack does # damage to (?:it|that pokémon|each of them)(?:\\. if your opponent has fewer than # benched pokémon, do (?:the|that) damage to each of them)?(?:\\. this attack can't be used if your opponent has no benched pokémon)?", (q, n) => [op({ e: "danar_a", z: "banca", n: +n, q: +q > 1 ? +q : undefined })]);
regla("if your opponent has any benched pokémon, choose # of them and flip a coin\\. if heads, this attack does # damage to that pokémon", (q, n) => [{ e: "moneda", si: [{ e: "danar_a", z: "banca", n: +n }] }]);
regla("choose # of your opponent's benched pokémon and flip a coin\\. if heads, this attack does # damage to that pokémon(?:\\. this attack can't be used if your opponent has no benched pokémon)?", (q, n) => [{ e: "moneda", si: [{ e: "danar_a", z: "banca", n: +n }] }]);
regla("choose # of your opponent's pokémon and flip a coin\\. if heads, this attack does # damage to that pokémon" + FIN, (q, n) => [{ e: "moneda", si: [{ e: "danar_a", n: +n }] }]);
regla("choose # of your opponent's pokémon and flip # coins\\. this attack does # damage times the number of heads to that pokémon" + FIN, (q, m, n) => [{ e: "danar_a", n: +n, monedas: +m }]);
regla("if your opponent has any benched pokémon, choose # of them\\. flip # coins\\. for each heads, this attack does # damage to that pokémon", (q, m, n) => [{ e: "danar_a", z: "banca", n: +n, monedas: +m }]);
regla("choose # of your opponent's pokémon\\. this attack does # damage to that pokémon\\. this attack's damage isn't affected by weakness, resistance, pokémon powers, or any other effects on DEF", (q, n) => [{ e: "danar_a", n: +n, puro: true }]);
regla("choose # of your opponent's pokémon\\. this attack does # damage for each TIPO energy card attached to ~" + FIN + "\\. you can't do more than # damage in this way", (q, n, f, m) => [{ e: "danar_a", n: +n, tope: +m, por: { k: "energia", a: "yo", f: t(f) } }]);
regla("choose # of your opponent's pokémon\\. this attack does # damage to that pokémon" + FIN + "(?:\\. if that pokémon has a pokémon power, that power stops working until the end of your opponent's next turn)", () => null);
regla("choose # of your opponent's pokémon\\. this attack does # damage to that pokémon" + FIN, (q, n) => [{ e: "danar_a", n: +n }]);
regla("if your opponent has any benched pokémon, choose # of them and this attack does # damage to that pokémon for each TIPO energy attached to ~", (q, n, f) => [{ e: "danar_a", z: "banca", n: +n, por: { k: "energia", a: "yo", f: t(f) } }]);
regla("if you have any benched pokémon, flip a coin\\. if tails,(?: choose # of your benched pokémon\\.)? this attack does # damage to (?:that pokémon|# of them)", (q, n) => [{ e: "moneda", no: [{ e: "danar_a", propio: true, n: +n }] }]);
regla("(?:~|it) does # damage to itself", n => [{ e: "danar", a: "yo", n: +n }]);
regla("does # damage to ~", n => [{ e: "danar", a: "yo", n: +n }]);
regla("~ does # damage times the number of tails to itself", n => [{ e: "danar", a: "yo", n: +n, por: { k: "cruces" } }]);
regla("~ does damage to itself equal to # times the number of TIPO energy cards attached to it", (n, f) => [{ e: "danar", a: "yo", n: +n, por: { k: "energia", a: "yo", f: t(f) } }]);
regla("this attack does # damage(?: to DEF)?", n => [{ e: "base", n: +n, dicho: true }]);
/* Estados */
const S = "((?:asleep|confused|paralyzed|poisoned)(?:(?:,| and|, and) (?:asleep|confused|paralyzed|poisoned))*)";
regla("DEF is now (?:either )?asleep, confused, paralyzed, or poisoned", () => [{ e: "estado", a: "rival", elige: true, s: ["paralizado", "confundido", "dormido", "veneno"] }]);
regla("DEF is now asleep, confused, or poisoned", () => [{ e: "estado", a: "rival", elige: true, s: ["confundido", "dormido", "veneno"] }]);
regla("choose whether DEF becomes asleep, confused, or paralyzed", () => [{ e: "estado", a: "rival", elige: true, s: ["paralizado", "confundido", "dormido"] }]);
regla("(?:DEF|the new defending pokémon|it) is (?:now|then) poisoned\\. (?:it now takes # poison damage instead of # after each player's turn|your opponent now puts # damage counters on it instead of # after each player's turn)", (a, b, c) => [{ e: "estado", a: "rival", s: ["veneno"], v: a ? +a : c * 10 }]);
regla("(?:DEF|the new defending pokémon|it) is now " + S, s => [{ e: "estado", a: "rival", s: est(s) }]);
regla("~ is now " + S, s => [{ e: "estado", a: "yo", s: est(s) }]);
regla("both DEF and ~ are now " + S, s => [{ e: "estado", a: "rival", s: est(s) }, { e: "estado", a: "yo", s: est(s) }]);
regla("if DEF was asleep, it is no longer asleep", () => [{ e: "limpiar", a: "rival", s: ["dormido"] }]);
regla("then, DEF is no longer asleep or confused", () => [{ e: "limpiar", a: "rival", s: ["dormido", "confundido"] }]);
/* Pagos */
const PAGO = "(?: in order to use this attack| or this attack does nothing)";
regla("discard (#|an?) (?:TIPO )?energy cards? attached to ~" + PAGO, (n, _, f) => [op({ e: "pagar", n: num(n), f: t(f) })]);
regla("discard all (?:TIPO )?energy cards attached to ~" + PAGO, f => [op({ e: "pagar", todo: true, f: t(f) })]);
regla("discard # TIPO energy card and # TIPO energy card attached to ~" + PAGO, (a, f, b, h) => [{ e: "pagar", n: +a, f: t(f) }, { e: "pagar", n: +b, f: t(h) }]);
regla("discard a TIPO energy card, a TIPO energy card, and a TIPO energy card attached to ~" + PAGO, (a, b, c) => [a, b, c].map(f => ({ e: "pagar", n: 1, f: t(f) })));
regla("discard all (?:TIPO )?energy cards attached to ~", f => [op({ e: "pagar", todo: true, f: t(f) })]);
regla("discard # energy cards? attached to ~", n => [{ e: "pagar", n: +n }]);
regla("you may discard any number of TIPO energy cards attached to ~ when you use this attack\\. if you do, discard that many cards from the top of your opponent's deck", f => [{ e: "pagar", libre: true, f: t(f) }, { e: "moler", a: "rival", n: 1, por: { k: "pagadas" } }]);
regla("you may discard any number of TIPO energy cards attached to ~ when you use this attack\\. if you do", f => [{ e: "pagar", libre: true, f: t(f) }]);
regla("return a TIPO energy card attached to ~ to your hand in order to use this attack", f => [{ e: "pagar", n: 1, f: t(f), mano: true }]);
regla("discard a fire energy card attached to ~ or this attack does nothing", () => [{ e: "pagar", n: 1, f: "fuego", falla: true }]);
regla("discard # of those (?:energy )?cards", n => [{ e: "pagar", n: +n, f: "fuego" }]);
regla("discard # energy cards? attached to ~ in order to draw up to # cards", (n, m) => [{ e: "pagar", n: +n }, { e: "robar", n: +m }]);
regla("discard a number of fire energy cards attached to ~ equal to the number of heads", () => [{ e: "pagar", n: 1, f: "fuego", por: { k: "caras" } }]);
regla("for each tails, discard # fire energy card from ~, if it has any", () => [{ e: "pagar", n: 1, f: "fuego", por: { k: "cruces" } }]);
/* Energías rivales */
regla("if DEF has any energy cards attached to it, choose # of them and discard it", n => [{ e: "quitar", n: +n }]);
regla("if DEF has any energy cards attached to it, flip a coin\\. if heads, choose # of those (?:energy )?cards and discard it", n => [{ e: "moneda", si: [{ e: "quitar", n: +n }] }]);
regla("choose # energy card attached to each of your opponent's pokémon that has any energy cards(?: attached to it)? and discard those energy cards", n => [{ e: "quitar", z: "cada", n: +n }]);
regla("choose # energy card attached to DEF, if any, and discard it", n => [{ e: "quitar", n: +n }]);
/* Curar */
regla("(?:if ~ has any damage counters on it, )?remove (#|a) (?:of those )?damage counters? from ~(?:\\. if (?:~|it) has fewer damage counters than that, remove all of them)?(?:, if it has any)?", n => [{ e: "curar", a: "yo", n: num(n) * 10 }]);
regla("if there are any damage counters on ~, remove # of them", n => [{ e: "curar", a: "yo", n: n * 10 }]);
regla("if ~ has any damage counters on it, flip a coin\\. if heads, remove # of those damage counters", n => [{ e: "moneda", si: [{ e: "curar", a: "yo", n: n * 10 }] }]);
regla("remove all damage counters from ~", () => [{ e: "curar", a: "yo", todo: true }]);
const HASTA = "(?:\\. if (?:~|it) has fewer damage counters than that, remove all of them)?";
regla("(?:after doing damage, |if ~ does damage to DEF, )?remove a number of damage counters from ~ equal to half the damage done to DEF" + HASTA, () => [{ e: "curar", a: "yo", parte: 2 }]);
regla("(?:after doing damage, )?remove a number of damage counters from ~ equal to the (?:amount of )?damage done to DEF" + HASTA, () => [{ e: "curar", a: "yo", parte: 1 }]);
regla("unless all damage from this attack is prevented, you may remove # damage counter from ~", n => [{ e: "si", c: { k: "hirio" }, si: [{ e: "curar", a: "yo", n: n * 10 }] }]);
regla("if this attack damages DEF, remove # damage counter from ~, if it has any", n => [{ e: "si", c: { k: "hirio" }, si: [{ e: "curar", a: "yo", n: n * 10 }] }]);
regla("if this attack damages DEF, DEF is now poisoned and you remove a number of damage counters from ~ equal to half that damage" + HASTA, () => [{ e: "si", c: { k: "hirio" }, si: [{ e: "estado", a: "rival", s: ["veneno"] }, { e: "curar", a: "yo", parte: 2 }] }]);
regla("either way, DEF is now poisoned", () => [{ e: "estado", a: "rival", s: ["veneno"] }]);
regla("remove # damage counters? from each of your pokémon(?: that has any(?: damage counters on it)?)?(?:\\. if a pokémon has fewer damage counters than the number of heads, remove all of them)?", n => [{ e: "todos_curan", n: n * 10 }]);
regla("you and your opponent remove # damage counter from each of your pokémon with damage counters on them", n => [{ e: "todos_curan", a: "todos", n: n * 10 }]);
regla("remove all damage counters from # of your pokémon", () => [{ e: "curar_a", todo: true }]);
regla("remove # damage counters times the number of heads from ~" + HASTA, n => [{ e: "curar", a: "yo", n: n * 10, por: { k: "caras" } }]);
regla("if you have any benched pokémon, flip a coin\\. if heads, remove all damage counters from # of your benched pokémon and discard all energy cards attached to it", () => [{ e: "moneda", si: [{ e: "curar_a", banca: true, todo: true, sin_energia: true }] }]);
/* Protección y trabas */
regla("(?:NT, )?prevent all effects of attacks, including damage, done to ~(?: NT)?", () => [{ e: "efecto", a: "yo", r: "escudo", dura: 1 }]);
regla("discard # TIPO energy card attached to ~ in order to prevent all effects of attacks, including damage, done to ~ NT", (n, f) => [{ e: "pagar", n: +n, f: t(f) }, { e: "efecto", a: "yo", r: "escudo", dura: 1 }]);
regla("prevent all damage done (?:by attacks )?to ~ NT", () => [{ e: "efecto", a: "yo", r: "sin_dano", dura: 1 }]);
regla("prevent all effects of attacks, other than damage, done to ~ NT", () => [{ e: "efecto", a: "yo", r: "sin_efectos", dura: 1 }]);
regla("all damage done (?:by attacks )?to ~ NT is reduced by #", n => [{ e: "efecto", a: "yo", r: "reduce", n: +n, dura: 1 }]);
regla("if DEF attacks ~ NT, any damage done (?:to ~|by the attack) is reduced by #", n => [{ e: "efecto", a: "rival", r: "debil_golpe", n: +n, dura: 1 }]);
regla("if DEF attacks NT, any damage it does is reduced by #", n => [{ e: "efecto", a: "rival", r: "debil_golpe", n: +n, dura: 1 }]);
regla("NT, whenever # or less damage is done to ~, prevent that damage", n => [{ e: "efecto", a: "yo", r: "umbral", n: +n, dura: 1 }]);
regla("NT, whenever # or more damage is done to ~, prevent that damage", n => [{ e: "efecto", a: "yo", r: "tapa", n: +n, dura: 1 }]);
regla("NT, whenever ~ takes damage, divide that damage in half", () => [{ e: "efecto", a: "yo", r: "mitad", dura: 1 }]);
regla("if ~ would be damaged by an attack NT, flip a coin\\. if heads, prevent that attack's damage done to ~", () => [{ e: "efecto", a: "yo", r: "moneda_dano", dura: 1 }]);
regla("if an attack would do damage to ~ NT, your opponent flips a coin\\. if tails, prevent all damage to ~ from that attack", () => [{ e: "efecto", a: "yo", r: "moneda_dano", dura: 1 }]);
regla("NT, ~ can't become asleep, confused, paralyzed, or poisoned", () => [{ e: "efecto", a: "yo", r: "sin_estados", dura: 1 }]);
regla("then if, NT, ~ would be knocked out by an attack, ~ isn't knocked out and its remaining hp become # instead", () => null);
regla("until the end of your next turn, if ~ would be knocked out by damage from an attack, flip a coin\\. if heads, ~ is not knocked out and its remaining hp become # instead", () => [{ e: "efecto", a: "yo", r: "aguante", dura: 2 }]);
regla("if DEF tries to attack NT, your opponent flips a coin\\. if tails, that attack does nothing", () => [{ e: "efecto", a: "rival", r: "ciego", dura: 1 }]);
regla("whenever DEF (?:tries to attack|attacks), your opponent flips a coin\\. if tails, that attack does nothing", () => [{ e: "efecto", a: "rival", r: "ciego" }]);
regla("DEF can't attack(?: ~)? NT", () => [{ e: "efecto", a: "rival", r: "no_ataca", dura: 1 }]);
regla("DEF can't attack", () => [{ e: "efecto", a: "rival", r: "no_ataca" }]);
regla("until the end of your opponent's next turn, DEF can't attack or retreat", () => [{ e: "efecto", a: "rival", r: "no_ataca", dura: 1 }, { e: "efecto", a: "rival", r: "no_retira", dura: 1 }]);
regla("DEF can't retreat NT", () => [{ e: "efecto", a: "rival", r: "no_retira", dura: 1 }]);
regla("DEF can't retreat during your next turn", () => [{ e: "efecto", a: "rival", r: "no_retira", dura: 2 }]);
regla("DEF can't retreat", () => [{ e: "efecto", a: "rival", r: "no_retira" }]);
regla("(either way, )?~ can't attack during your next turn", s => [{ e: "efecto", a: "yo", r: "no_ataca", dura: 2, ...(s ? { sea: true } : {}) }]);
regla("(?:~|you) can't use this attack during your next turn", () => [{ e: "efecto", a: "yo", r: "sin_ataque", dura: 2 }]);
regla("this attack can't be used during your next turn", () => [{ e: "efecto", a: "yo", r: "sin_ataque", dura: 2 }]);
regla("either way, you can't use this attack again as long as ~ stays in play", () => [{ e: "efecto", a: "yo", r: "sin_ataque", sea: true }]);
regla("if DEF attacks ~ during your next turn, any damage done by the attack is reduced by #", n => [{ e: "efecto", a: "rival", r: "debil_golpe", n: +n, dura: 1 }]);
regla("until the end of your next turn, if an attack damages DEF, that attack does # more damage to DEF", n => [{ e: "efecto", a: "rival", r: "herida", n: +n, dura: 2 }]);
regla("if an attack (?:does damage to|damages) ~ NT, flip a coin\\. if heads, ~ attacks DEF for an equal amount of damage", () => [{ e: "efecto", a: "yo", r: "contra_moneda", dura: 1 }]);
regla("if an attack (?:does damage to|damages) ~ NT, ~ attacks DEF for an equal amount of damage", () => [{ e: "efecto", a: "yo", r: "contra", dura: 1 }]);
regla("if an attack does damage to ~ NT, flip a coin\\. if heads, ~ attacks your opponent's active pokémon for double that amount of damage", () => [{ e: "efecto", a: "yo", r: "contra_moneda", m: 2, dura: 1 }]);
regla("if DEF has a pokémon power, that power stops working until the end of your next turn", () => [{ e: "efecto", a: "rival", r: "sin_poder", dura: 2 }]);
regla("your opponent can't play trainer cards during (?:his or her|their) next turn", () => [{ e: "sin_cartas", a: "rival" }]);
/* Peso del golpe */
regla("don't apply weakness (?:and|or) resistance for this attack", () => [{ e: "puro" }]);
regla("don't apply resistance(?: for this attack)?", () => [{ e: "puro", k: "r" }]);
regla("this attack's damage isn't affected by weakness, resistance, pokémon powers, or any other effects on DEF", () => [{ e: "puro", k: "todo" }]);
regla("this attack does nothing", () => [{ e: "fallar" }]);
/* Cambios */
const SUYO = "(?:he or she|he of she|they|your opponent)", LADO = "(?:do the damage before switching the pokémon\\.?)?";
regla("(?:if|and if) your opponent has any benched pokémon, " + SUYO + " chooses # of them and switches it with (?:DEF|his or her active pokémon, then, if you have any benched pokémon, you switch # of them with your active pokémon)", (a, b) => [{ e: "atrapar", quien: "rival" }, ...(b ? [{ e: "cambiar" }] : [])]);
regla("then, if your opponent has any benched pokémon, he or she chooses # of them and switches it with DEF", () => [{ e: "atrapar", quien: "rival" }]);
regla("if your opponent has any benched pokémon, (?:you may )?choose # of them and switch it with (?:DEF|his or her active pokémon)", () => [{ e: "atrapar" }]);
regla("before doing damage, choose # of your opponent's benched pokémon and switch it with (?:DEF|his or her active pokémon)\\.(?: do the damage to the new defending pokémon\\.)? this attack can't be used if your opponent has no benched pokémon", () => [{ e: "atrapar_antes", obliga: true }]);
regla("choose # of your opponent's benched pokémon and switch it with DEF(?:\\. this attack can't be used if your opponent has no benched pokémon)?", () => [{ e: "atrapar" }]);
regla("if this attack doesn't knock out DEF, and if there are any pokémon on your opponent's bench, choose # of them and switch it with DEF", () => [{ e: "atrapar" }]);
regla("unless this attack knocks out DEF, choose # of your opponent's benched pokémon and switch it with DEF", () => [{ e: "atrapar" }]);
regla("switch ~ with # of your benched pokémon", () => [{ e: "cambiar" }]);
regla("you may switch ~ with # of your benched pokémon", () => [{ e: "cambiar", libre: true }]);
regla("if you have any benched pokémon, flip a coin\\. if heads, switch ~ with # of your benched pokémon", () => [{ e: "moneda", si: [{ e: "cambiar" }] }]);
regla("draw a card\\. then, switch ~ with # of your benched pokémon\\. you can't use this attack if your bench is empty", () => [{ e: "robar", n: 1 }, { e: "cambiar" }]);
regla("unless this attack knocks out DEF, return DEF and all cards attached to it to your opponent's hand", () => [{ e: "devolver", a: "rival", d: "mano" }]);
regla("(?:shuffle ~ and all cards attached to it into your deck|shuffle ~ into your deck)", () => [{ e: "devolver", a: "yo", d: "mazo" }]);
regla("return ~ and all cards attached to it to your hand", () => [{ e: "devolver", a: "yo", d: "mano" }]);
regla("your opponent shuffles his or her active pokémon and all cards attached to it into his or her deck(?:\\. this attack can't be used if your opponent has no benched pokémon)?", () => [{ e: "rival_baraja" }]);
regla("then, your opponent shuffles his or her active pokémon and all cards attached to it into his or her deck", () => [{ e: "rival_baraja" }]);
regla("unless this attack knocks out DEF, flip # coins\\. if both of them are heads, your opponent shuffles his or her active pokémon and all cards attached to it into his or her deck", n => [{ e: "monedas", n: +n, casos: { c2: [{ e: "rival_baraja" }] } }]);
regla("switch the number of damage counters on ~ with the number of damage counters on DEF", () => [{ e: "intercambia" }]);
regla("put a number of damage counters on DEF so that its remaining hp are #", n => [{ e: "quedan", n: +n }]);
regla("put # damage counters? on DEF", n => [{ e: "danar", a: "rival", n: n * 10 }]);
regla("if your opponent has any benched pokémon, flip a coin\\. if heads, choose # of (?:them|your opponent's benched pokémon) and this attack does # damage to it", (q, n) => [{ e: "moneda", si: [{ e: "danar_a", z: "banca", n: +n }] }]);
regla("if your opponent has any benched pokémon, flip a coin\\. if heads, choose # of your opponent's benched pokémon and switch it with DEF\\. the new defending pokémon is now poisoned", () => [{ e: "moneda", si: [{ e: "si", c: { k: "banca", a: "rival" }, si: [{ e: "atrapar" }, { e: "estado", a: "rival", s: ["veneno"] }] }] }]);
regla("if your opponent has any benched pokémon, you may choose # of them and switch it with DEF\\. either way, DEF is now asleep", () => [{ e: "atrapar_antes", libre: true }, { e: "estado", a: "rival", s: ["dormido"] }]);
regla("remove # damage counters? from each benched pokémon with any damage counters on it", n => [{ e: "todos_curan", a: "todos", banca: true, n: n * 10 }]);
regla("remove a number of damage counters from # of your benched pokémon equal to the number of water energy cards attached to ~", () => [{ e: "curar_a", banca: true, n: 10, por: { k: "energia", a: "yo", f: "agua" } }]);
regla("all pokémon powers stop working until the end of (your|your opponent's) next turn", q => [{ e: "sin_poderes", n: /opp/i.test(q) ? 1 : 2 }]);
/* Cartas */
regla("look at a random card from your opponent's hand\\. your opponent shuffles that card into his or her deck", () => [{ e: "descartar", a: "rival", n: 1, azar: true, mazo: true }]);
regla("if you have a fire energy card in your discard pile, put it into your hand", () => [{ e: "buscar", z: "basura", f: { t: "energia_basica", f: "fuego" }, d: "mano" }]);
regla("attach up to # TIPO energy cards from your hand to # of your TIPO pokémon", (n, f, q, h) => [{ e: "adjuntar", z: "mano", a: "elige", q: +n, f: { f: t(f) }, para: { f: t(h) } }]);
regla("you may search your deck for a TIPO energy card and attach it to # of your TIPO pokémon", (f, q, h) => [{ e: "adjuntar", z: "mazo", a: "elige", f: { f: t(f) }, para: { f: t(h) } }]);
const YBARAJA = "(?:\\. shuffle your deck afterward|\\. then shuffle your deck)?", MUESTRA = "(?:\\. show (?:that card|it|those cards) to your opponent,?(?: then| and) put (?:it|them) into your hand)";
regla("(?:you may )?draw (#|a) cards?", n => [{ e: "robar", n: num(n) }]);
regla("your opponent may draw a card", () => [{ e: "robar", a: "rival", n: 1 }]);
regla("look at your opponent's hand", () => [{ e: "ver_mano" }]);
regla("look at your opponent's hand\\. if he or she has any trainer cards there, choose # of them\\. your opponent shuffles that card into his or her deck", () => [{ e: "ver_mano", quita: true, f: { t: "entrenador" } }]);
regla("shuffle your hand into your deck, then draw # cards", n => [{ e: "mano_a_mazo", a: "yo" }, { e: "robar", n: +n }]);
regla("shuffle your deck", () => [{ e: "barajar" }]); regla("shuffle your opponent's deck", () => [{ e: "barajar", a: "rival" }]);
regla("discard the top # cards (?:of|from) your deck(?:\\. if there are fewer than # cards in your deck, discard all of them)?", n => [{ e: "moler", a: "yo", n: +n }]);
regla("(?:then, )?(?:for each heads, )?(?:your opponent discards the top card from his or her deck|discard the top card from your opponent's deck)", () => [{ e: "moler", a: "rival", n: 1, por: { k: "caras" } }]);
regla("(?:you may )?search your deck for a basic pokémon (?:card )?named (~|[A-Z][^.]*?)(?: or (~|[A-Z][^.]*?))? and put it onto your bench" + YBARAJA, (a, b) => [{ e: "buscar", f: { t: "basica", l: [a, b].filter(Boolean) }, d: "banca", banca: 1 }]);
regla("(?:you may )?search your deck for a TIPO basic pokémon card and put it onto your bench" + YBARAJA, f => [{ e: "buscar", f: { t: "basica", f: t(f) }, d: "banca", banca: 1 }]);
regla("(?:you may )?search your deck for a basic pokémon (?:card )?with (\\w+) in its name and put it onto your bench" + YBARAJA, c => [{ e: "buscar", f: { t: "basica", con: c }, d: "banca", banca: 1 }]);
regla("(?:you may )?search your deck for a (basic|TIPO) energy card" + MUESTRA + YBARAJA, (b, f) => [{ e: "buscar", f: op({ t: "energia_basica", f: t(f) }), d: "mano" }]);
regla("(?:you may )?search your deck for a trainer card" + MUESTRA.replace(/^\(\?:\\\\\./, "(?:\\.") + YBARAJA, () => [{ e: "buscar", f: { t: "entrenador" }, d: "mano" }]);
regla("search your deck for a card named ([^.]+?)" + MUESTRA + YBARAJA, l => [{ e: "buscar", f: { l: nombres(l) }, d: "mano" }]);
regla("(?:you may )?search your deck for a TIPO energy card and attach it to ~" + YBARAJA, f => [{ e: "adjuntar", z: "mazo", f: { f: t(f) } }]);
regla("if you have any benched pokémon, search your deck for a TIPO energy card and attach it to # of them" + YBARAJA, f => [{ e: "adjuntar", z: "mazo", a: "elige", para: { banca: true }, f: { f: t(f) } }]);
regla("search your deck for (?:an evolution card|a card) named ([^.]+?) and put it on ~" + YBARAJA, l => [{ e: "evolucionar", l: nombres(l) }]);
regla("(?:then, )?search your deck for a card that evolves from ~ and attach that card to ~(?:\\. this counts as evolving ~)?" + YBARAJA, () => [{ e: "evolucionar" }]);
regla("search your deck for a card that evolves from # of your benched pokémon and put that card on that pokémon" + YBARAJA, () => [{ e: "evolucionar", banca: true }]);
regla("(?:if there are any TIPO energy cards in your discard pile, (?:attach|choose) # of them (?:to|and attach it to) ~)", (f, n) => [{ e: "adjuntar", z: "basura", q: +n, f: { f: t(f) } }]);
regla("take (?:up to )?# TIPO energy cards? from your discard pile and attach (?:them|it) to ~", (n, f) => [{ e: "adjuntar", z: "basura", q: +n, f: { f: t(f) } }]);
regla("you may attach up to # TIPO energy cards from your hand to ~", (n, f) => [{ e: "adjuntar", z: "mano", q: +n, f: { f: t(f) } }]);
regla("put up to # energy cards from your discard pile into your hand", n => [{ e: "buscar", z: "basura", libre: true, q: +n, f: { t: "energia" }, d: "mano" }]);
regla("put a trainer card from your discard pile into your hand", () => [{ e: "buscar", z: "basura", f: { t: "entrenador" }, d: "mano" }]);
regla("put a baby pokémon or a basic pokémon card from your discard pile onto your bench", () => [{ e: "buscar", z: "basura", f: { t: "basica" }, d: "banca", banca: 1 }]);
regla("put a baby pokémon or basic pokémon card from your opponent's discard pile onto his or her bench\\. put # damage counter on that pokémon", () => [{ e: "buscar", z: "basura_rival", f: { t: "basica" }, d: "banca_rival", dano10: true }]);
regla("take # TIPO energy cards? attached to ~ and attach it to # of your benched pokémon\\. if you have no benched pokémon, discard that energy card", (n, f) => [{ e: "mover", desde: "yo", q: +n, f: t(f) }]);

const nombres = s => s.split(/,? and\/or |,? and |,? or |, /).map(x => x.trim()).filter(Boolean);
/* Condiciones que abren la frase y valen para lo que sigue. */
const SI = [
  [/^if DEF (?:is|was) (asleep|confused|paralyzed|poisoned)(?: or (asleep|confused|paralyzed|poisoned))?, /, (a, b) => ({ k: "estado", a: "rival", s: [a, b].filter(Boolean).map(x => ES[x.toLowerCase()]) })],
  [/^if ~ is (asleep|confused|paralyzed|poisoned), /, a => ({ k: "estado", a: "yo", s: [ES[a.toLowerCase()]] })],
  [/^if DEF (?:already )?has any damage counters on it, /, () => ({ k: "danado", a: "rival" })], [/^if DEF has no damage counters on it, /, () => ({ k: "sano", a: "rival" })],
  [/^if DEF is (Fighting|Fire|Water|Grass|Lightning|Psychic|Metal|Darkness), /, f => ({ k: "tipo", a: "rival", f: t(f) })], [/^if there are more energy attached to DEF than to ~, /, () => ({ k: "mas_energia" })],
  [/^if an attack damaged ~ during your opponent's last turn, /, () => ({ k: "golpeado", a: "yo" })],
].map(([re, f]) => [new RegExp(re.source.replace(/DEF/g, D), "i"), f]);

function limpio(s, nombre) {
  let x = s.split(nombre).join("~").replace(/\s+/g, " ").replace(/’/g, "'").replace(/\. \(/g, ". (");
  /* Los paréntesis son recordatorios, salvo el de la banca llena. */
  const banca = /can't (?:use|play) this (?:attack|card) if your bench (?:is|if) full/i.test(x); x = x.replace(/\s*\([^()]*\)/g, "").replace(/\s+([.,;])/g, "$1").replace(/\.\s*\./g, ".").trim();
  x = x.replace(/\.? If (?:~|it|that Pokémon|the Pokémon) has fewer damage counters than (?:that|the number of heads), remove all of them/gi, ""); return { x: x.replace(/\s*You can't use this attack if your Bench is full\.?/i, ""), banca };
}
function clausula(s) {
  s = s.trim().replace(/[.;,]$/, "").replace(/^(?:then|and),? /i, ""); if (!s) return [];
  const p = frases(s, true); if (p) return p;
  for (const m of s.matchAll(/,? (?:and|then),? /g)) { const a = frases(s.slice(0, m.index), true), b = a && clausula(s.slice(m.index + m[0].length)); if (a && b) return [...a, ...b]; } return null;
}
/* Consume el texto regla a regla; null si sobra algo. */
function frases(s, sola) {
  let r = s.trim().replace(/flip a coins\./gi, "flip 3 coins."); const out = [];
  while (r) {
    let hecho = false, m;
    for (const re of [/^for each (?:of your opponent's benched|benched pokémon in play)[^.]+flip a coin/i, /^flip a coin for each of your opponent's pokémon/i, /^for each pokémon in play, flip/i]) if (re.test(r)) hecho = "ya";
    if (hecho) hecho = false; else
    if ((m = r.match(/^(?:your opponent |then )?flips? (a|\d+) coins?\. if (both|either|heads|tails|\d+ or both|exactly)/i)) || /^(?:then )?flip/i.test(r) || /^your opponent flips/i.test(r)) { const q = monedas(r); if (q) { out.push(...q[0]); r = q[1]; hecho = true; } }
    if (!hecho) for (const [re, f] of SI) if ((m = r.match(re))) {
      const resto = r.slice(m[0].length), no = resto.match(/^([^.]+)\. (?:if (?:not|it has any(?: damage counters on it)?|there aren't any), )([^.]+)(?:\.|$)/i), a = clausula(no ? no[1] : resto.split(". ")[0]), b = no ? clausula(no[2]) : []; if (!a || !b) return null;
      out.push({ e: "si", c: f(...m.slice(1)), si: a, ...(b.length ? { no: b } : {}) }); r = no ? resto.slice(no[0].length).trim() : resto.split(". ").slice(1).join(". "); hecho = true; break;
    }
    if (!hecho) { let mejor = null; for (const [re, f] of R) if ((m = r.match(re)) && (!mejor || m[0].length > mejor[0][0].length) && !(sola && !/^[.]?$/.test(r.slice(m[0].length).trim()) && !/^\. /.test(r.slice(m[0].length)))) mejor = [m, f]; if (!mejor) return null; const f = mejor[1]; m = mejor[0]; const p = f(...m.slice(1)); if (!p) return null; out.push(...p); r = r.slice(m[0].length).replace(/^[.;,]?\s*/, "").replace(/^(?:and|then),? /i, ""); hecho = true; }
    if (!hecho) return null;
  }
  /* "…remove all damage counters. (Then,) search your deck for a card that evolves…" cuelga de la cara. */
  for (let k = 0; k + 1 < out.length; k++) if (out[k].e === "moneda" && out[k].si && !out[k].no && out[k + 1].e === "evolucionar") out[k].si.push(...out.splice(k + 1, 1));
  return out;
}
const POR = [
  [/^a number of coins equal to the number of (?:(\w+) )?energy(?: cards)? attached to ~/i, f => ({ k: "energia", a: "yo", f: t(f) })], [/^a number of coins equal to the number of energy(?: cards)? attached to the defending pokémon/i, () => ({ k: "energia", a: "rival" })],
  [/^a number of coins equal to the number of energy cards attached to your opponent's pokémon/i, () => ({ k: "energia", a: "rivales" })], [/^a number of coins equal to the number of damage counters on (~|the defending pokémon)/i, q => ({ k: "cont", a: q === "~" ? "yo" : "rival" })],
  [/^a number of coins equal to the number of pokémon on his or her bench/i, () => ({ k: "banca", a: "rival" })], [/^a coin for each of your pokémon in play/i, () => ({ k: "mesa", a: "yo" })], [/^a number of coins equal to the number of ~s on your bench/i, () => ({ k: "nombre", l: ["~"], z: "banca" })],
  [/^a number of coins equal to the total number of (.+?) you have in play/i, l => ({ k: "nombre", l: nombres(l).map(n => n.replace(/s$/, "")), z: "mesa" })], [/^a coin for each energy attached to the defending pokémon/i, () => ({ k: "energia", a: "rival" })], [/^a number of coins equal to the number of lightning energy cards you discarded/i, () => ({ k: "pagadas" })],
];
/* "Flip…": devuelve [pasos, resto]. */
function monedas(r) {
  const rival = /^your opponent flips /i.test(r); let s = r.replace(/^(?:then )?(?:your opponent flips|flip) /i, ""), m;
  if ((m = s.match(/^a coin\. (?:if heads(?:,| and| then)?) ?/i))) {
    let x = s.slice(m[0].length), y; const corte = x.match(/^(.+?)(?:;|\.|,) if tails,? (.+?)(?:\.(?= |$)|$)/i); let si, no, resto;
    if (corte && !/\. if heads/i.test(corte[1])) { si = clausula(corte[1]) || frases(corte[1]); no = clausula(corte[2]); resto = x.slice(corte[0].length); /* la rama de cruz puede traer una frase más de efecto continuo */ }
    if (!si || !no) { y = x.split(/\.(?= |$)/); for (let n = Math.min(4, y.length); n >= 1; n--) { const a = y.slice(0, n).join(".").trim(); if (!a) continue; const c = n === 1 ? clausula(a) : frases(a); if (c && (n === 1 || depende(y.slice(1, n).join(".")))) { si = c; no = []; resto = y.slice(n).join("."); break; } } }
    if (!si || !no) return null; if (rival) [si, no] = [si, no]; return [[op({ e: "moneda", si, no: no.length ? no : undefined })], resto.trim()];
  }
  if ((m = s.match(/^a coin\. if tails, /i))) { const x = s.slice(m[0].length), y = x.split(/\.(?= |$)/), no = clausula(y[0]); return no ? [[{ e: "moneda", no }], y.slice(1).join(".").trim()] : null; }
  if ((m = s.match(/^a coin until you get tails\. /i))) return cola({ e: "monedas", hasta: true }, s.slice(m[0].length));
  if ((m = s.match(/^(\d+|a) coins?\. /i))) return cola({ e: "monedas", n: num(m[1]) }, s.slice(m[0].length), num(m[1]));
  for (const [re, f] of POR) if ((m = s.match(re))) { let x = s.slice(m[0].length).replace(/^\. /, ""), tope; const q = x.match(/\s*You can't flip more than (\d+) coins in this way\.?/i); if (q) { tope = +q[1]; x = x.replace(q[0], ""); } return cola(op({ e: "monedas", por: op(f(...m.slice(1))), tope }), x); }
  return null;
}
/* Frases que cuelgan de la cara anterior ("If … has fewer damage counters…", "Shuffle your deck afterward", "It now takes…"). */
const depende = s => /^\s*(?:if (?:~|it|that pokémon) has fewer|shuffle your deck afterward|it now takes|your opponent now puts|don't apply weakness|this counts as|show |if tails, that attack|this attack does \d+ damage to that pokémon|this attack can't be used|if (?:he or she|they) ha|your opponent shuffles|you can't use this attack)/i.test(s);
function cola(p, x, total) {
  let m;
  if ((m = x.match(/^this attack does (\d+) damage times (?:the|then) number of (heads|tails)(?: you get)?(?! to)\.?\s*(?=$|[A-Z~])/i))) { p.mas = m[2].toLowerCase() === "heads" ? +m[1] : +m[1]; x = x.slice(m[0].length); if ((m = x.match(/^if you get (\d+) or more heads, ([^.]+)\.?/i))) { const c = clausula(m[2]); if (!c) return null; p.casos = {}; for (let k = +m[1]; k <= (total || 12); k++) p.casos["c" + k] = c; x = x.slice(m[0].length); } return [[p], x.trim()]; }
  if ((m = x.match(/^this attack does \d+ damage plus (\d+) (?:more )?damage (?:for each|times the number of) heads\.?/i))) { p.mas = +m[1]; return [[p], x.slice(m[0].length).trim()]; }
  if (total) {
    const casos = {}; let hubo = false;
    for (let v = 0; v < 6; v++) {
      if ((m = x.match(/^if (both|both of them|either of them|either|all \d+|exactly \d+|only \d+|\d+ or both of them|\d+)(?: of them)?(?: is| are)? (heads|tails), ([^.]+)(?:\.\s*|$)/i))) {
        const q = m[1].toLowerCase(), k = +(q.match(/\d+/) || [0])[0], ks = /^both/.test(q) ? [total] : /^either|or both/.test(q) ? Array.from({ length: total }, (_, i) => i + 1) : /^all/.test(q) ? [k] : [k], c = clausula(m[3]); if (!c) return null;
        for (const z of ks) casos["c" + (m[2].toLowerCase() === "heads" ? z : total - z)] = c; x = x.slice(m[0].length); hubo = true; continue;
      } break;
    } if (hubo) return [[{ ...p, casos }], x.trim()];
  }
  if ((m = x.match(/^if you get (\d+) or more heads, ([^.]+)\.?/i))) { const c = clausula(m[2]); if (!c) return null; p.casos = {}; for (let k = +m[1]; k <= 12; k++) p.casos["c" + k] = c; return [[p], x.slice(m[0].length).trim()]; }
  if ((m = x.match(/^this attack does \d+ damage plus ((?:(?:, or )?\d+ more damage if (?:exactly|all) \d+ (?:is|are) heads)+)\.?$/i))) { p.casos = {}; for (const q of m[1].matchAll(/(\d+) more damage if (?:exactly|all) (\d+)/g)) p.casos["c" + q[2]] = [{ e: "mas", n: +q[1] }]; return [[p], ""]; }
  if ((m = x.match(/^for each heads, (your opponent discards the top card from his or her deck)\.?/i))) return [[p, { e: "moler", a: "rival", n: 1, por: { k: "caras" } }], x.slice(m[0].length).trim()];
  if ((m = x.match(/^for each heads, ([^.]+)\.?(.*)$/i))) { let c = clausula(m[1]); if (!c && /shuffle your deck/i.test(m[2])) c = null; if (c) return [[{ ...p, cada: c }], m[2].replace(/^\s*if a pokémon has fewer[^.]+\./i, "").trim()]; }
  const c = frases(x); return c ? [[p, ...c], ""] : null;
}
function traducir(s, nombre) {
  const { x, banca } = limpio(s, nombre), r = {}; let y = x, m;
  if ((m = y.match(/^You can't use this attack unless the Defending Pokémon is (Asleep|Confused)\.?\s*/i))) { r.si = { k: "estado", a: "rival", s: [ES[m[1].toLowerCase()]] }; y = y.slice(m[0].length); }
  if ((m = y.match(/^You can't use this attack unless ~ has (\d+) or more damage counters on it\.?\s*/i))) { r.si = { k: "contadores", a: "yo", n: +m[1] }; y = y.slice(m[0].length); }
  if ((m = y.match(/^This attack can't be used unless ~ and the Defending Pokémon have the same number of Energy cards attached to them\.?\s*/i)) || (m = y.match(/^If ~ and the Defending Pokémon have a different number of Energy cards attached to them, this attack does nothing\.?\s*/i))) { r.si = { k: "igual_energia" }; y = y.slice(m[0].length); }
  if ((m = y.match(/\s*This attack can't be used if ~ has no damage counters on it\.?/i))) { r.si = { k: "danado", a: "yo" }; y = y.replace(m[0], ""); }
  if ((m = y.match(/^Use this attack only if there are any Fire Energy cards attached to ~\.?\s*/i))) { r.si = { k: "tiene_energia", a: "yo", f: "fuego" }; y = y.slice(m[0].length); }
  const p = frases(y); if (!p) return null; const txt = JSON.stringify(p).replace("MITAD", /rounded down/.test(s) ? "abajo" : "arriba"); r.pasos = JSON.parse(txt.replace(/,"banca":1/g, "").split("~").join(nombre.replace(/"/g, ""))); if (banca || /"banca":1/.test(txt)) r.banca = true;
  if (/"obliga":true/.test(txt)) { r.si = { k: "banca", a: "rival" }; r.pasos = JSON.parse(JSON.stringify(r.pasos).replace(/,"obliga":true/g, "")); } return r;
}
module.exports = { traducir, TIPO, t };
