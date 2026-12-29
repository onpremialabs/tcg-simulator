"use strict";
/* Suma al juego las cartas de los CSV de propias/ (ya convertidas en propias/datos.js). Manda el repositorio:
   las cartas «x_…» se añaden, se actualizan o se quitan según el CSV; lo demás no se toca. Sin DOM. */
(function (g) {
  const VACIO = { sumar: {}, juegos: {} }, PRIMERAS = { el001: "primera", base1_1: "pokemon" };
  const datos = () => g.PropiasDatos || VACIO, copia = x => JSON.parse(JSON.stringify(x));
  /* Juegos nuevos, con la misma forma que las plantillas. */
  const juegos = () => Object.entries(datos().juegos).map(([k, j]) => ({ id: "propio_" + k, nombre: j.nombre, estilo: "Juego propio", texto: `${j.cartas.length} cartas`, crear: () => copia(j) }));
  function poner(j) {
    const nuevo = datos().juegos[(/^base_propio_(.+)$/.exec(j.id || "") || [])[1]], p = nuevo || datos().sumar[PRIMERAS[j.cartas[0] && j.cartas[0].id]];
    if (!p) return j;
    const trae = copia(p), ids = new Set(trae.cartas.map(c => c.id));
    j.cartas = [...j.cartas.filter(c => !c.id.startsWith("x_")), ...trae.cartas];
    if (nuevo) for (const q of ["nombre", "reglas", "fases", "facciones", "palabras", "tema"]) j[q] = trae[q];
    else for (const q of ["facciones", "palabras"]) j[q] = [...j[q].filter(a => !trae[q].some(b => b.id === a.id)), ...trae[q]];
    Object.assign(j.imagenes, trae.imagenes);
    for (const m of j.mazos) for (const id of Object.keys(m.cartas)) if (id.startsWith("x_") && !ids.has(id)) delete m.cartas[id];
    j.mazos.push(...trae.mazos.filter(m => !j.mazos.some(a => a.id === m.id)));
    return j;
  }
  const api = { poner, juegos }; g.Propias = api; if (typeof module === "object") module.exports = api;
})(globalThis);
