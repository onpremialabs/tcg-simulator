"use strict";
/* Sobres, colección y guía. Sirven para cualquier juego: salen de sus cartas y sus reglas. */
(function (g) {
  const C = typeof module === "object" ? require("./catalogo.js") : g.Catalogo, TAM = 6;
  const energia = c => c.tipo === "recurso" && !c.da && !c.especial && !c.pendiente && !c.habilidades.length;
  /* Las ediciones de Mitos y Leyendas usan la escala Real, Cortesana, Vasalla y Oro. */
  const EDICIONES_MYL = new Set(["El Reto", "Mundo Gótico", "La Ira del Nahual", "Ragnarok", "El Reto: Extensión", "Mundo Gótico: Extensión", "La Cofradía", "Espíritu de Dragón"]), mito = juego => juego.reglas.recurso === "cartas" && juego.cartas.some(c => EDICIONES_MYL.has(c.edicion));
  const deSobre = juego => mito(juego) ? juego.cartas : juego.cartas.filter(c => !energia(c));
  /* Números de las infrecuentes en cada expansión; el catálogo solo separa comunes, raras y holográficas. */
  const INFRECUENTES = {
    base1: "23-42,80-90,96",
    base2: "33-48",
    base3: "31-45,58",
    base4: "33-64,109-117,124",
    base5: "32-48,73-77,81-82",
    gym1: "35-60,105-120",
    gym2: "31-59,111-123",
    neo1: "26-52,91-98",
    neo2: "37-52,72-74",
    neo3: "28-40,60-63",
    neo4: "31-60,97-103",
  };
  const infre = {}; const infrecuente = c => { const m = /^([a-z]+\d)_(\d+)$/.exec(c.id); if (!m || !INFRECUENTES[m[1]] || c.rareza !== "comun") return false; infre[m[1]] ||= INFRECUENTES[m[1]].split(",").map(x => x.split("-").map(Number)); return infre[m[1]].some(([a, b = a]) => +m[2] >= a && +m[2] <= b); };
  const rareza = c => EDICIONES_MYL.has(c.edicion) ? energia(c) ? "Oro" : { epica: "Real", rara: "Cortesana", comun: "Vasalla" }[c.rareza] : energia(c) ? "Energía" : c.rareza === "epica" ? "Rara holográfica" : c.rareza === "rara" ? "Rara" : infrecuente(c) ? "Infrecuente" : "Común";
  const clasico = juego => juego.reglas.recurso === "unidas" && juego.cartas.some(infrecuente);
  /* La colección completa, de la primera a la última según el número impreso de cada edición. Un juego subido usa el orden de su listado. */
  const numero = c => { const m = c.edicion && /(\d+)$/.exec(c.id); return m ? +m[1] : 0; };
  const album = (juego, edicion) => { const eds = ediciones(juego), l = clasico(juego) || mito(juego) ? juego.cartas : deSobre(juego); return l.filter(c => !edicion || c.edicion === edicion).map((c, i) => [c, i]).sort(([a, i], [b, k]) => eds.indexOf(a.edicion) - eds.indexOf(b.edicion) || numero(a) - numero(b) || i - k).map(x => x[0]); };
  /* Cuántas cartas trae: 11 en los sobres clásicos, 6 en los demás juegos. */
  const tamano = juego => clasico(juego) || mito(juego) ? 11 : TAM;
  function abrirSobre(juego, azar = Math.random, edicion = "") {
    if ((clasico(juego) || mito(juego)) && !edicion) { const l = ediciones(juego); edicion = l[Math.floor(azar() * l.length)]; }
    const todas = deSobre(juego).filter(c => !edicion || c.edicion === edicion); if (!todas.length) return [];
    const r = [], saca = l => { const libres = l.filter(c => !r.includes(c)), q = libres.length ? libres : l; r.push(q[Math.floor(azar() * q.length)]); }, de = k => todas.filter(c => c.rareza === k);
    const com = de("comun"), rar = de("rara"), epi = de("epica"), base = com.length ? com : todas;
    /* Clásico: 7 comunes (2 son Energías básicas si la expansión las trae), 3 infrecuentes y 1 rara, holográfica en uno de cada tres. La rara sale al final. */
    if (clasico(juego) && com.some(infrecuente)) {
      const en = juego.cartas.filter(c => energia(c) && c.edicion === edicion), inf = com.filter(infrecuente), cor = com.filter(c => !infrecuente(c));
      for (let i = 0; i < 7; i++) saca(en.length && i < 2 ? en : cor); for (let i = 0; i < 3; i++) saca(inf);
      const holo = epi.length && (!rar.length || azar() < 1 / 3); saca(holo ? epi : rar.length ? rar : todas); return r.map(c => c.id);
    }
    /* Las promos no tienen rarezas: 11 cartas distintas al azar. */
    if (clasico(juego) && edicion === "Promos") { for (let i = 0; i < 11; i++) saca(todas); return r.map(c => c.id); }
    /* Mitos y Leyendas: 6 Vasallas, 1 Oro sin habilidad, 3 Cortesanas y 1 Real al final. */
    if (mito(juego)) {
      /* Las extensiones no traen Oros: el suyo es de la edición base. */
      const base = edicion.split(":")[0], pr = todas.filter(energia), oro = pr.length ? pr : juego.cartas.filter(c => energia(c) && c.edicion === base), vas = com.filter(c => !energia(c)), o = (...l) => l.find(x => x.length) || todas;
      for (let i = 0; i < 6; i++) saca(o(vas)); saca(o(oro, vas)); for (let i = 0; i < 3; i++) saca(o(rar, vas)); saca(o(epi, rar)); return r.map(c => c.id);
    }
    for (let i = 0; i < TAM - 1; i++) saca(rar.length && azar() < .12 ? rar : base);
    const alta = epi.length && (!rar.length || azar() < .25) ? epi : rar; saca(alta.length ? alta : todas); return r.map(c => c.id);
  }
  const VACIA = () => ({ cartas: {}, sobres: 1, dia: "", ganadas: 0, perdidas: 0, monedas: 0, inv: {}, mazos: [], inicio: false, racha: 0, logros: [], premios: [], jugador: "", gimnasio: "", medallas: [] });
  function leer(o, hoy) {
    const v = VACIA(); if (o && typeof o === "object") { for (const [k, n] of Object.entries(o.cartas || {})) if (Number.isInteger(n) && n > 0) v.cartas[k] = Math.min(n, 9999); if (Number.isInteger(o.sobres) && o.sobres >= 0) v.sobres = Math.min(o.sobres, 999); if (typeof o.dia === "string") v.dia = o.dia; if (Number.isInteger(o.ganadas)) v.ganadas = Math.max(0, o.ganadas); if (Number.isInteger(o.perdidas)) v.perdidas = Math.max(0, o.perdidas); if (Number.isInteger(o.monedas) && o.monedas >= 0) v.monedas = Math.min(o.monedas, 1e12); for (const [k, n] of Object.entries(o.inv || {})) if (typeof k === "string" && Number.isInteger(n) && n > 0) v.inv[k.slice(0, 30)] = Math.min(n, 9999); if (Array.isArray(o.mazos)) v.mazos = [...new Set(o.mazos.filter(x => typeof x === "string"))].slice(0, 200); if (o.inicio === true) v.inicio = true;
      const txt = (x, n) => typeof x === "string" ? x.slice(0, n) : "", lista = x => Array.isArray(x) ? x.slice(0, 100) : [];
      if (Number.isInteger(o.racha) && o.racha > 0) v.racha = o.racha; v.logros = lista(o.logros).filter(x => typeof x === "string"); v.premios = lista(o.premios).filter(x => ["mazo", "caja", "sobres100", "coleccion"].includes(x)); v.jugador = txt(o.jugador, 40); v.gimnasio = txt(o.gimnasio, 30); v.medallas = lista(o.medallas).filter(m => m && typeof m.de === "string" && typeof m.gimnasio === "string").map(m => ({ de: m.de.slice(0, 40), gimnasio: m.gimnasio.slice(0, 30) })); }
    if (hoy && v.dia !== hoy) { if (v.dia) v.sobres++; v.dia = hoy; } return v;
  }
  const sumar = (col, ids) => { const nuevas = []; for (const i of ids) { if (!col.cartas[i]) nuevas.push(i); col.cartas[i] = (col.cartas[i] || 0) + 1; } return nuevas; };
  /* Un mazo solo con lo que salió en los sobres, sin pasar de las copias que se tienen. Los recursos básicos son libres. */
  function armarMazo(juego, col) {
    const r = juego.reglas, m = {}, porId = Object.fromEntries(juego.cartas.map(c => [c.id, c])), mias = deSobre(juego).filter(c => col.cartas[c.id] && !(energia(c) && juego.reglas.recurso === "cartas")), nombres = new Set(mias.map(c => c.nombre)), cri = c => c.tipo === "criatura";
    const total = () => Object.values(m).reduce((a, b) => a + b, 0), pon = (c, tope) => { while (total() < tope && (m[c.id] || 0) < (energia(c) ? Infinity : col.cartas[c.id]) && C.caben(juego, { cartas: m }, c) > 0) m[c.id] = (m[c.id] || 0) + 1; };
    const peso = {}, neutra = juego.facciones[0].id; for (const c of mias) if (cri(c) && c.faccion !== neutra) peso[c.faccion] = (peso[c.faccion] || 0) + Math.min(col.cartas[c.id], r.copias); const fs = Object.keys(peso).sort((a, b) => peso[b] - peso[a]).slice(0, 2);
    const linea = c => { for (let b = c, k = 0; b && b.evolucionaDe && k < 4; k++) { b = porId[b.evolucionaDe]; if (!b || !nombres.has(b.nombre)) return false; } return true; };
    const nota = c => (fs[0] === c.faccion ? 4 : fs[1] === c.faccion ? 3 : c.faccion === neutra || !cri(c) ? 2 : 0) + (c.pendiente ? -2 : 0) + (cri(c) && !c.evolucionaDe ? 1.5 : 0) - Math.abs(c.coste - 2.5) * .2;
    const rec = juego.cartas.filter(energia), hay = (r.recurso === "cartas" || r.recurso === "unidas") && rec.length, tope = r.tamanoMazo - (hay ? Math.round(r.tamanoMazo * (r.recurso === "unidas" ? .4 : .32)) : 0);
    for (const c of mias.filter(linea).sort((a, b) => nota(b) - nota(a))) pon(c, tope);
    if (hay) { const suyos = rec.filter(c => fs.includes(c.faccion)), l = suyos.length ? suyos : rec, unicos = l.filter((c, i) => l.findIndex(x => x.nombre === c.nombre) === i), quiero = r.recurso === "unidas" ? r.tamanoMazo : Math.min(r.tamanoMazo, total() + r.tamanoMazo - tope); for (let v = 0; v < r.tamanoMazo && total() < quiero; v++) for (const c of unicos) pon(c, Math.min(quiero, total() + 1)); }
    return m;
  }
  const ediciones = juego => [...new Set(juego.cartas.map(c => c.edicion).filter(Boolean))];
  const progreso = (juego, col, edicion) => { const t = album(juego, edicion); return { tengo: t.filter(c => col.cartas[c.id]).length, total: t.length }; };

  const pl = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  /* La guía se redacta desde las reglas: al cambiarlas, cambia sola. */
  function guia(juego) {
    const r = juego.reglas, act = r.combate === "activa", cri = "criatura", rec = r.nombreRecurso, s = [];
    const mata = act ? " También ganas si el rival se queda sin criaturas en mesa." : "";
    s.push({ t: "Cómo se gana", p: [r.vida === "premios" ? `Cada jugador aparta ${pl(r.premios, "premio", "premios")}. Tomas uno por cada criatura rival que derrotas y gana quien los toma todos.${mata}` : r.vida === "mazo" ? "Tu mazo es tu vida: cada punto de daño bota una carta. Pierde quien se queda sin mazo." : `Empiezas con ${pl(r.puntosVida, "punto", "puntos")} de vida. Pierde quien llega a cero.`,
      ...(r.vida === "puntos" ? [r.sinCartas === "pierde" ? "Si tienes que robar y no quedan cartas, pierdes." : "Si no quedan cartas para robar, recibes cada vez más daño."] : [])] });
    s.push({ t: "Tu mazo", p: [`${r.tamanoMazo} cartas, con hasta ${pl(r.copias, "copia", "copias")} ${r.copiasPorNombre ? "de cada nombre" : "de cada una"}${r.recursoSinLimite && juego.cartas.some(c => c.tipo === "recurso") ? ". Las cartas de recurso no tienen ese límite" : ""}. Empiezas con ${r.manoInicial} en la mano${r.extraSegundo ? ` y quien va segundo roba ${r.extraSegundo} más` : ""}.`, ...(r.recursoDelMazo ? [`Una carta de ${r.nombreRecurso} de tu mazo empieza ya en juego.`] : []), ...(r.bancaInicial ? [`${r.monedaInicio ? "Primero se lanza la moneda y quien gana elige si va primero o segundo. Después cada uno roba" : "Cada uno roba"} ${r.manoInicial} cartas${r.vida === "premios" ? `, aparta ${r.premios} premios boca abajo` : ""} y coloca boca abajo su activo y hasta ${r.maxMesa - 1} básicos en la banca.${r.monedaInicio ? "" : " Entonces se lanza la moneda y quien gana elige si va primero o segundo."} Se voltean todas las cartas y quien empieza roba.`] : []), ...(r.extraMulligan ? [`Si no tienes ningún básico, repites la mano y el rival puede robar hasta ${r.extraMulligan} por cada vez.`] : []), ...(r.muerteSubita ? ["Si los dos ganan a la vez, se juega de nuevo a un solo premio."] : []), ...(r.mulligan ? ["Si tu mano no te gusta, puedes barajarla y robar una carta menos."] : []), ...(juego.palabras.some(p => p.regla === "unica") ? ["De las cartas únicas solo puedes llevar una."] : [])] });
    s.push({ t: "Tu turno", l: juego.fases.map(f => [f.nombre, f.tipo === "robar" ? `Robas ${pl(r.robo, "carta", "cartas")}${r.primeroRoba ? "" : ", salvo el primer turno de quien empieza"}.` : C.FASES[f.tipo].ayuda]) });
    s.push({ t: "Pagar cartas", p: [r.recurso === "automatico" ? `Cada turno ganas un punto de ${rec}, hasta ${r.recursoMaximo}. Con él pagas el coste de las cartas.` : r.recurso === "cartas" ? `Una vez por turno bajas una carta de recurso, que da ${rec} para pagar las demás${r.recursoPrimero ? ". Debe ser lo primero que juegues en el turno" : ""}.` : r.recurso === "unidas" ? `Una vez por turno unes una carta de ${rec} a una de tus criaturas. Los ataques piden cierta cantidad unida, que no se gasta.` : "Las cartas se juegan sin coste.",
      ...(r.invocaciones ? [`Puedes jugar ${pl(r.invocaciones, cri, "criaturas")} por turno.`] : []), ...(r.tributos ? ["Las criaturas de nivel 5 y 6 piden sacrificar una de las tuyas; desde nivel 7, dos."] : []), ...(juego.cartas.some(c => c.evolucionaDe) ? ["Las evoluciones se juegan sobre la criatura que indican."] : [])] });
    s.push({ t: "Combate", p: [act ? "Solo pelea tu criatura activa, con uno de sus ataques, y atacar termina el turno. Las demás esperan en la banca. Para cambiarla pagas su retirada." : r.combate === "bloqueo" ? "Eliges qué criaturas atacan al rival y él decide cuáles bloquean." : r.directo === "sin_criaturas" ? "Cada criatura ataca a una rival. Solo puedes atacar al jugador si no tiene criaturas." : "Cada criatura ataca a otra criatura o directamente al rival.",
      ...(act ? (juego.cartas.some(c => c.debil) ? ["Si el atacante es de la facción a la que el rival es débil, hace el doble de daño."] : []).concat(juego.cartas.some(c => c.resiste) ? ["Si es del tipo que resiste, el ataque hace 30 menos."] : [], juego.cartas.some(c => c.ataques.some(a => a.pide)) ? ["Cada ataque pide Energías de ciertos tipos; las «de cualquiera» valen de todos.", "Dormido y paralizado no atacan ni se retiran. Puedes retirarte varias veces por turno si pagas cada una. Al dormido lo despierta una cara entre turnos; el paralizado se recupera al final de su turno.", "Confundido lanza una moneda para atacar: con cruz se hace 20 de daño, y su propia debilidad cuenta. El veneno hace daño entre turnos. Irse a la banca o evolucionar cura todos los estados.", "Un Pokémon no evoluciona en el turno en que entra ni en el primer turno de cada jugador."] : []) : [r.choque === "comparacion" ? "Se comparan las fuerzas: la menor muere y, si empatan, mueren ambas." : r.choque === "posicion" ? "En ataque se comparan los ataques y la diferencia daña al perdedor. Contra una en defensa se compara ataque con defensa, y su dueño no recibe daño." : "Las dos criaturas se dañan a la vez según su fuerza."]), ...(r.excedente && r.combate === "bloqueo" ? ["Si gana el atacante, la diferencia la recibe el jugador defensor. Un atacante sin bloquear hace su fuerza completa."] : []), ...(r.guerra ? ["Después de los bloqueos, ambos pueden jugar talismanes por turnos, empezando por quien defiende, hasta que los dos pasen."] : []), ...(juego.cartas.some(c => c.tipo === "arma") ? ["Las armas se ponen sobre una criatura, una por portador salvo que la carta diga otra cosa, y caen con ella."] : []), ...(r.primeroAtaca ? [] : ["Quien empieza no ataca en su primer turno."])] });
    const ps = juego.palabras.filter(p => juego.cartas.some(c => c.palabras.includes(p.id))); if (ps.length) s.push({ t: "Palabras clave", l: ps.map(p => [p.nombre, p.regla ? C.REGLAS_PALABRA[p.regla] + "." : p.habilidades.map(h => C.textoHabilidad(juego, h)).join(" ")]) });
    return s;
  }
  g.Coleccion = { TAM, album, numero, tamano, mito, rareza, infrecuente, abrirSobre, armarMazo, ediciones, leer, sumar, progreso, guia, deSobre }; if (typeof module === "object") module.exports = g.Coleccion;
})(globalThis);
