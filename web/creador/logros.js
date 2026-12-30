"use strict";
/* Premios, logros, gimnasios y medallas. Sin DOM: trabaja sobre la colección de coleccion.js. */
(function (g) {
  const VICTORIA = 10000, DERROTA = 1000, SOBRES_CAJA = 36, MEDALLAS_MAESTRO = 5, PARTIDAS_ENTRENADOR = 200;
  /* racha: victorias seguidas. partidas: combates jugados, ganados o perdidos. Cada logro se entrega una vez. */
  const LOGROS = [
    { id: "r3", racha: 3, monedas: 30000, premios: ["mazo"], texto: "1 mazo a elección y 30.000 monedas" },
    { id: "r5", racha: 5, monedas: 50000, sobres: 1, premios: ["mazo", "mazo"], texto: "2 mazos a elección, 1 sobre y 50.000 monedas" },
    { id: "r10", racha: 10, monedas: 100000, premios: ["caja"], texto: "1 caja de 36 sobres a elección y 100.000 monedas" },
    { id: "p25", partidas: 25, monedas: 250000, premios: ["caja", "caja"], texto: "2 cajas de 36 sobres a elección y 250.000 monedas" },
    { id: "r50", racha: 50, monedas: 500000, premios: ["sobres100"], texto: "100 sobres de una edición a elección y 500.000 monedas" },
    { id: "p100", partidas: 100, monedas: 1000000, premios: ["coleccion"], texto: "1 colección completa a elección y 1.000.000 de monedas" },
    { id: "p200", partidas: 200, monedas: 2000000, premios: ["coleccion", "coleccion", "coleccion"], texto: "3 colecciones completas a elección y 2.000.000 de monedas" },
  ];
  const nombre = l => l.racha ? `${l.racha} victorias seguidas` : `${l.partidas} combates jugados`;
  const partidas = col => col.ganadas + col.perdidas;
  /* El título y los gimnasios son solo de Pokémon. */
  const entrenador = (col, pokemon) => !!pokemon && partidas(col) >= PARTIDAS_ENTRENADOR;
  const maestro = (col, pokemon) => entrenador(col, pokemon) && new Set(col.medallas.map(m => m.de)).size >= MEDALLAS_MAESTRO;
  const multiplicador = (col, pokemon) => maestro(col, pokemon) ? 20 : entrenador(col, pokemon) ? 10 : 1;
  /* Lo que se cuenta de uno mismo al entrar a una sala. */
  const ficha = (col, pokemon) => ({ jugador: col.jugador, gimnasio: entrenador(col, pokemon) ? col.gimnasio || "Gimnasio sin nombre" : "", maestro: maestro(col, pokemon) });
  /* Un líder de todos los gimnasios solo combate contra quien también lo es. */
  const puedeRetar = (a, b) => !!(a && a.maestro) === !!(b && b.maestro);
  const sumarSobres = (col, ed, n) => { if (ed) col.inv[ed] = Math.min(9999, (col.inv[ed] || 0) + n); };
  /* Un sobre de regalo cae en una edición al azar (las Promos no). */
  const regalo = (col, ediciones, azar) => { const l = ediciones.filter(e => e !== "Promos"), ed = l[Math.floor(azar() * l.length)]; sumarSobres(col, ed, 1); return ed; };
  /* Cierra un combate. op: {gano, pokemon, ediciones, azar, rival: ficha de la otra persona en una sala} */
  function registrar(col, { gano, pokemon = false, ediciones = [], azar = Math.random, rival = null }) {
    const x = multiplicador(col, pokemon), monedas = gano ? VICTORIA * x : DERROTA, r = { monedas, sobres: [], logros: [], medalla: "" };
    if (gano) { col.ganadas++; col.racha++; r.sobres.push(regalo(col, ediciones, azar)); }
    else { col.perdidas++; col.racha = 0; }
    col.monedas += monedas;
    if (gano && pokemon && rival && rival.gimnasio && rival.jugador && rival.jugador !== col.jugador && !col.medallas.some(m => m.de === rival.jugador)) { col.medallas.push({ de: rival.jugador, gimnasio: rival.gimnasio }); r.medalla = rival.gimnasio; }
    for (const l of LOGROS) {
      if (col.logros.includes(l.id) || (l.racha ? col.racha < l.racha : partidas(col) < l.partidas)) continue;
      col.logros.push(l.id); col.monedas += l.monedas; col.premios.push(...l.premios); if (l.sobres) r.sobres.push(regalo(col, ediciones, azar)); r.logros.push(l);
    }
    r.sobres = r.sobres.filter(Boolean); return r;
  }
  /* Salir de un combate sin terminarlo no da premio y corta la racha. */
  const abandonar = col => { col.racha = 0; };
  /* Canjea un premio «a elección». eleccion: la edición, o las cartas del mazo o de la colección. */
  function reclamar(col, i, { edicion = "", cartas = [], mazo = "" }) {
    const t = col.premios[i];
    if (t === "caja" || t === "sobres100") { if (!edicion) return false; sumarSobres(col, edicion, t === "caja" ? SOBRES_CAJA : 100); }
    else if (t === "mazo" || t === "coleccion") { if (!cartas.length || t === "mazo" && (!mazo || col.mazos.includes(mazo))) return false; for (const c of cartas) col.cartas[c] = Math.min(9999, (col.cartas[c] || 0) + 1); if (mazo) col.mazos.push(mazo); }
    else return false;
    col.premios.splice(i, 1); return true;
  }
  const PREMIOS = { mazo: "Un mazo", caja: "Una caja de 36 sobres", sobres100: "100 sobres de una edición", coleccion: "Una colección completa" };
  const api = { VICTORIA, DERROTA, MEDALLAS_MAESTRO, PARTIDAS_ENTRENADOR, LOGROS, PREMIOS, nombre, partidas, entrenador, maestro, multiplicador, ficha, puedeRetar, registrar, abandonar, reclamar };
  g.Logros = api; if (typeof module === "object") module.exports = api;
})(globalThis);
