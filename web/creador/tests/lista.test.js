"use strict";
/* Mazos en texto plano y moneda inicial. */
const test = require("node:test"), ok = require("node:assert/strict");
const PL = require("./juegos.js"), C = require("../catalogo.js"), M = require("../motor.js"), IA = require("../ia.js"), L = require("../lista.js");
const c = (id, nombre, edicion, x = {}) => ({ id, nombre, edicion, tipo: "criatura", coste: 1, fuerza: 1, vida: 1, ...x });
const base = PL.find(p => p.id === "mitos").crear(), J = C.normalizar({ ...base, mazos: [], cartas: [c("a1_1", "Zorro Azul", "Alba"), c("a1_2", "Búho Sabio", "Alba"), c("a1_3", "Zorro Azul", "Alba", { vida: 5 }), c("b2_1", "Zorro Azul", "Bosque Negro", { vida: 3 }), c("b2_7", "Búho Sabio", "Bosque Negro"), c("b2_8", "Prueba #1", "Bosque Negro"), c("b2_9", "Prueba #2", "Bosque Negro"), c("b2_10", "Zorro", "Bosque Negro")] });
const lee = t => L.leer(J, t), uno = t => { const r = lee(t); ok.equal(r.lineas.length, 1, t + " " + JSON.stringify(r)); return [r.lineas[0].n, r.lineas[0].id]; };
test("cantidad en cualquiera de las formas habituales", () => { for (const t of ["3 Buho sabio", "3x Búho Sabio", "3 x Búho Sabio", "x3 Búho Sabio", "Búho Sabio x3", "Búho Sabio, 3", "Búho Sabio (3)", "* 3 Búho Sabio", "3\tBúho Sabio", "3;Búho Sabio"]) ok.deepEqual(uno(t), [3, "a1_2"], t); ok.deepEqual(uno("Búho Sabio"), [1, "a1_2"]); });
test("edición y número eligen la versión; si falta, se ofrecen las distintas", () => {
  for (const t of ["2 Zorro Azul (Bosque Negro 1)", "2 Zorro Azul BN 1", "2 Zorro Azul [Bosque Negro]", "2 Zorro Azul b2 1", "2 Zorro Azul - Bosque Negro #1 holo"]) ok.deepEqual(uno(t), [2, "b2_1"], t); ok.deepEqual(uno("2 Zorro Azul Alba 3"), [2, "a1_3"]);
  ok.deepEqual(lee("2 Zorro Azul").lineas[0].ops, ["a1_1", "a1_3", "b2_1"]); ok.equal(lee("2 Búho Sabio").lineas[0].ops.length, 1, "dos impresiones iguales no se preguntan"); ok.equal(lee("2 Zorro Azul\n4 Prueba #1 BN").lineas[0].id, "b2_1", "sigue la edición de la lista"); ok.match(lee("2 Zorro Azul PAL 58").lineas[0].nota, /PAL/);
});
test("nombres con número, títulos, comentarios y nombre del mazo", () => {
  ok.deepEqual(uno("4 Prueba #2"), [4, "b2_9"]); const r = lee("Mi Bosque\n\nCriaturas (6)\n2 Zorro\n// nota\n# otra\n4 Prueba #1\n\nTotal Cards: 6"); ok.equal(r.nombre, "Mi Bosque"); ok.deepEqual(L.cartas(r), { b2_10: 2, b2_8: 4 }); ok.deepEqual(r.dudas, []);
  ok.equal(lee("Mazo: Hola\n1 Zorro").nombre, "Hola"); ok.deepEqual(L.cartas(lee("2 Zorro, 3 Búho Sabio; 1 Prueba 1")), { b2_10: 2, a1_2: 3, b2_8: 1 }); ok.deepEqual(L.cartas(lee("2 Zorro\n1 Zorro")), { b2_10: 3 });
});
test("lo mal escrito se corrige avisando; lo desconocido queda como duda", () => { const r = lee("2 Buho Savio\n3 Dragón Imposible\n1 Prueba #3"); ok.equal(r.lineas[0].id, "a1_2"); ok.match(r.lineas[0].nota, /Búho Sabio/); ok.deepEqual(r.dudas.map(d => d.n), [3, 1]); ok.deepEqual(r.dudas[1].ops, ["b2_8", "b2_9"], "si hay dos parecidas, elige la persona"); ok.deepEqual(L.cartas(r), { a1_2: 2 }); for (const t of ["", null, "\n\n", "{}[]", "0 Zorro", "9".repeat(30000)]) lee(t); });
test("escribir y leer devuelve el mismo mazo en todos los juegos", () => { let n = 0; for (const p of PL) { const j = C.normalizar(p.crear()); for (const m of j.mazos) { const r = L.leer(j, L.escribir(j, m)); ok.deepEqual(r.dudas, [], m.nombre); ok.deepEqual(L.cartas(r), m.cartas, m.nombre); ok.equal(r.nombre, m.nombre); n++; } } ok.ok(n > 30); });
test("caben más de 40 mazos y se recuerda cuáles son propios", () => { const j = C.normalizar({ ...J, mazos: Array.from({ length: 60 }, (_, i) => ({ id: "q" + i, nombre: "q" + i, cartas: { a1_1: 1 }, mio: i > 50 })) }); ok.equal(j.mazos.length, 60); ok.equal(j.mazos.filter(m => m.mio).length, 9); });
test("la moneda inicial es solo de los juegos con activo y banca", () => { for (const p of PL) { const j = p.crear(), l = j.mazos; if (l.length < 2 || C.validarMazo(j, l[0]).length) continue; const P = M.crear(j, l[0], l[1], { semilla: 3 }); let n = 0, s = 0; while (!P.E.turno && n++ < 60) { ok.equal(M.aplicar(P, IA.elegir(P)), "", p.id); s += P.E.ev.splice(0).filter(e => e.t === "sorteo").length; } ok.equal(s, j.reglas.bancaInicial ? 1 : 0, p.id); } });
test("el reverso propio y la revisión de reglas sobreviven al guardado", () => { const im = "data:image/png;base64,AAAA", j = C.normalizar({ ...J, imagenes: { i_1: im }, tema: { ...J.tema, reverso: "i_1" }, revision: 2 }), k = C.normalizar(JSON.parse(JSON.stringify(j))); ok.equal(k.tema.reverso, "i_1"); ok.equal(k.imagenes.i_1, im); ok.equal(k.revision, 2); ok.ok(!("reverso" in C.normalizar({ ...J, tema: { reverso: "falta" } }).tema)); });

test("imágenes por lote: se asignan por nombre o por número dentro de la edición", () => {
  const I = require("../importar.js"), l = [c("es001", "Hotei"), c("es002", "Hoori"), c("es130", "Técnica de Un Dedo"), c("es004", "47 Ronin")];
  ok.deepEqual(I.porEdicion(l, ["hotei.JPG", "2.png", "130 tecnica de un dedo.webp", "47 Ronin.jpg", "otra.png", "99.jpg"]), { es001: 0, es002: 1, es130: 2, es004: 3 });
});
