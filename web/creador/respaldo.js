"use strict";
/* Copia de seguridad del avance: colección, monedas, logros y mazos propios de cada juego. Sin DOM. */
(function (g) {
  const K = typeof module === "object" ? require("./coleccion.js") : g.Coleccion, APP = "tcg-simulator";
  const conAvance = c => !!c && (c.ganadas + c.perdidas > 0 || Object.keys(c.cartas || {}).length > 0);
  /* juegos: {idDelJuego: {col, mazos}} */
  const crear = (juegos, fecha) => JSON.stringify({ app: APP, v: 1, fecha, juegos });
  const texto = (x, n) => typeof x === "string" ? x.slice(0, n) : "";
  function mazo(m) {
    if (!m || typeof m !== "object" || !/^[\w-]{1,40}$/.test(m.id) || !m.cartas || typeof m.cartas !== "object") return null;
    return { id: m.id, nombre: texto(m.nombre, 40) || "Mi mazo", cartas: Object.fromEntries(Object.entries(m.cartas).filter(([k, n]) => k.length <= 40 && Number.isInteger(n) && n > 0 && n <= 999).slice(0, 200)), mio: true };
  }
  /* El archivo viene de fuera: solo entra lo que tiene la forma esperada. */
  function leer(t) {
    let o; try { o = JSON.parse(t); } catch { throw new Error("Ese archivo no es un respaldo."); }
    if (!o || o.app !== APP || !o.juegos || typeof o.juegos !== "object") throw new Error("Ese archivo no es un respaldo de TCG Simulator.");
    const juegos = {}; for (const [id, j] of Object.entries(o.juegos).slice(0, 50)) if (/^[\w-]{1,60}$/.test(id) && id !== "__proto__" && j) juegos[id] = { col: K.leer(j.col), mazos: (Array.isArray(j.mazos) ? j.mazos : []).slice(0, 200).map(mazo).filter(Boolean) };
    if (!Object.keys(juegos).length) throw new Error("El respaldo está vacío.");
    return { fecha: Number(o.fecha) || 0, juegos };
  }
  const api = { crear, leer, conAvance }; g.Respaldo = api; if (typeof module === "object") module.exports = api;
})(globalThis);
