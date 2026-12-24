"use strict";
/* Sobres, colección y guía. Sirven para cualquier juego: salen de sus cartas y sus reglas. */
(function (g) {
  const C = typeof module === "object" ? require("./catalogo.js") : g.Catalogo, TAM = 6;
  const deSobre = juego => juego.cartas.filter(c => c.tipo !== "recurso");
  /* Seis cartas distintas mientras alcancen; la última es rara o épica si el juego tiene alguna. */
  function abrirSobre(juego, azar = Math.random, edicion = "") {
    const todas = deSobre(juego).filter(c => !edicion || c.edicion === edicion); if (!todas.length) return [];
    const r = [], saca = l => { const libres = l.filter(c => !r.includes(c)), q = libres.length ? libres : l; r.push(q[Math.floor(azar() * q.length)]); }, de = k => todas.filter(c => c.rareza === k);
    const com = de("comun"), rar = de("rara"), epi = de("epica"), base = com.length ? com : todas;
    for (let i = 0; i < TAM - 1; i++) saca(rar.length && azar() < .12 ? rar : base);
    const alta = epi.length && (!rar.length || azar() < .25) ? epi : rar; saca(alta.length ? alta : todas); return r.map(c => c.id);
  }
  const VACIA = () => ({ cartas: {}, sobres: 1, dia: "", ganadas: 0 });
  function leer(o, hoy) {
    const v = VACIA(); if (o && typeof o === "object") { for (const [k, n] of Object.entries(o.cartas || {})) if (Number.isInteger(n) && n > 0) v.cartas[k] = Math.min(n, 9999); if (Number.isInteger(o.sobres) && o.sobres >= 0) v.sobres = Math.min(o.sobres, 999); if (typeof o.dia === "string") v.dia = o.dia; if (Number.isInteger(o.ganadas)) v.ganadas = Math.max(0, o.ganadas); }
    if (hoy && v.dia !== hoy) { if (v.dia) v.sobres++; v.dia = hoy; } return v;
  }
  const sumar = (col, ids) => { const nuevas = []; for (const i of ids) { if (!col.cartas[i]) nuevas.push(i); col.cartas[i] = (col.cartas[i] || 0) + 1; } return nuevas; };
  const ediciones = juego => [...new Set(juego.cartas.map(c => c.edicion).filter(Boolean))];
  const progreso = (juego, col, edicion) => { const t = deSobre(juego).filter(c => !edicion || c.edicion === edicion); return { tengo: t.filter(c => col.cartas[c.id]).length, total: t.length }; };

  const pl = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  /* La guía se redacta desde las reglas: al cambiarlas, cambia sola. */
  function guia(juego) {
    const r = juego.reglas, act = r.combate === "activa", cri = "criatura", rec = r.nombreRecurso, s = [];
    const mata = act ? " También ganas si el rival se queda sin criaturas en mesa." : "";
    s.push({ t: "Cómo se gana", p: [r.vida === "premios" ? `Cada jugador aparta ${pl(r.premios, "premio", "premios")}. Tomas uno por cada criatura rival que derrotas y gana quien los toma todos.${mata}` : r.vida === "mazo" ? "Tu mazo es tu vida: cada punto de daño bota una carta. Pierde quien se queda sin mazo." : `Empiezas con ${pl(r.puntosVida, "punto", "puntos")} de vida. Pierde quien llega a cero.`,
      ...(r.vida === "puntos" ? [r.sinCartas === "pierde" ? "Si tienes que robar y no quedan cartas, pierdes." : "Si no quedan cartas para robar, recibes cada vez más daño."] : [])] });
    s.push({ t: "Tu mazo", p: [`${r.tamanoMazo} cartas, con hasta ${pl(r.copias, "copia", "copias")} ${r.copiasPorNombre ? "de cada nombre" : "de cada una"}${r.recursoSinLimite && juego.cartas.some(c => c.tipo === "recurso") ? ". Las cartas de recurso no tienen ese límite" : ""}. Empiezas con ${r.manoInicial} en la mano${r.extraSegundo ? ` y quien va segundo roba ${r.extraSegundo} más` : ""}.`, ...(r.recursoDelMazo ? [`Una carta de ${r.nombreRecurso} de tu mazo empieza ya en juego.`] : []), ...(r.bancaInicial ? ["Una moneda decide quién empieza. Luego cada uno coloca boca abajo su activo y hasta cinco básicos en la banca."] : []), ...(r.extraMulligan ? [`Si no tienes ningún básico, repites la mano y el rival puede robar hasta ${r.extraMulligan} por cada vez.`] : []), ...(r.muerteSubita ? ["Si los dos ganan a la vez, se juega de nuevo a un solo premio."] : []), ...(r.mulligan ? ["Si tu mano no te gusta, puedes barajarla y robar una carta menos."] : []), ...(juego.palabras.some(p => p.regla === "unica") ? ["De las cartas únicas solo puedes llevar una."] : [])] });
    s.push({ t: "Tu turno", l: juego.fases.map(f => [f.nombre, f.tipo === "robar" ? `Robas ${pl(r.robo, "carta", "cartas")}${r.primeroRoba ? "" : ", salvo el primer turno de quien empieza"}.` : C.FASES[f.tipo].ayuda]) });
    s.push({ t: "Pagar cartas", p: [r.recurso === "automatico" ? `Cada turno ganas un punto de ${rec}, hasta ${r.recursoMaximo}. Con él pagas el coste de las cartas.` : r.recurso === "cartas" ? `Una vez por turno bajas una carta de recurso, que da ${rec} para pagar las demás${r.recursoPrimero ? ". Debe ser lo primero que juegues en el turno" : ""}.` : r.recurso === "unidas" ? `Una vez por turno unes una carta de ${rec} a una de tus criaturas. Los ataques piden cierta cantidad unida, que no se gasta.` : "Las cartas se juegan sin coste.",
      ...(r.invocaciones ? [`Puedes jugar ${pl(r.invocaciones, cri, "criaturas")} por turno.`] : []), ...(r.tributos ? ["Las criaturas de nivel 5 y 6 piden sacrificar una de las tuyas; desde nivel 7, dos."] : []), ...(juego.cartas.some(c => c.evolucionaDe) ? ["Las evoluciones se juegan sobre la criatura que indican."] : [])] });
    s.push({ t: "Combate", p: [act ? "Solo pelea tu criatura activa, con uno de sus ataques, y atacar termina el turno. Las demás esperan en la banca. Para cambiarla pagas su retirada." : r.combate === "bloqueo" ? "Eliges qué criaturas atacan al rival y él decide cuáles bloquean." : r.directo === "sin_criaturas" ? "Cada criatura ataca a una rival. Solo puedes atacar al jugador si no tiene criaturas." : "Cada criatura ataca a otra criatura o directamente al rival.",
      ...(act ? (juego.cartas.some(c => c.debil) ? ["Si el atacante es de la facción a la que el rival es débil, hace el doble de daño."] : []).concat(juego.cartas.some(c => c.resiste) ? ["Si es del tipo que resiste, el ataque hace 30 menos."] : [], juego.cartas.some(c => c.ataques.some(a => a.pide)) ? ["Cada ataque pide Energías de ciertos tipos; las «de cualquiera» valen de todos.", "Dormido y paralizado no atacan ni se retiran. Puedes retirarte varias veces por turno si pagas cada una. Al dormido lo despierta una cara entre turnos; el paralizado se recupera al final de su turno.", "Confundido lanza una moneda para atacar: con cruz se hace 20 de daño, y su propia debilidad cuenta. El veneno hace daño entre turnos. Irse a la banca o evolucionar cura todos los estados.", "Un Pokémon no evoluciona en el turno en que entra ni en el primer turno de cada jugador."] : []) : [r.choque === "comparacion" ? "Se comparan las fuerzas: la menor muere y, si empatan, mueren ambas." : r.choque === "posicion" ? "En ataque se comparan los ataques y la diferencia daña al perdedor. Contra una en defensa se compara ataque con defensa, y su dueño no recibe daño." : "Las dos criaturas se dañan a la vez según su fuerza."]), ...(r.excedente && r.combate === "bloqueo" ? ["Si gana el atacante, la diferencia la recibe el jugador defensor. Un atacante sin bloquear hace su fuerza completa."] : []), ...(r.guerra ? ["Después de los bloqueos, ambos pueden jugar talismanes por turnos, empezando por quien defiende, hasta que los dos pasen."] : []), ...(juego.cartas.some(c => c.tipo === "arma") ? ["Las armas se ponen sobre una criatura, una por portador salvo que la carta diga otra cosa, y caen con ella."] : []), ...(r.primeroAtaca ? [] : ["Quien empieza no ataca en su primer turno."])] });
    const ps = juego.palabras.filter(p => juego.cartas.some(c => c.palabras.includes(p.id))); if (ps.length) s.push({ t: "Palabras clave", l: ps.map(p => [p.nombre, p.regla ? C.REGLAS_PALABRA[p.regla] + "." : p.habilidades.map(h => C.textoHabilidad(juego, h)).join(" ")]) });
    return s;
  }
  g.Coleccion = { TAM, abrirSobre, ediciones, leer, sumar, progreso, guia, deSobre }; if (typeof module === "object") module.exports = g.Coleccion;
})(globalThis);
