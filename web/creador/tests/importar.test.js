"use strict";
const test = require("node:test"), ok = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const I = require("../importar.js"), C = require("../catalogo.js"), IA = require("../ia.js");
const juega = j => { for (const m of j.mazos) ok.deepEqual(C.validarMazo(j, m), [], m.nombre); for (let s = 0; s < 6; s++) IA.partida(j, j.mazos[0], j.mazos[1] || j.mazos[0], { semilla: s }); };
test("reglas en texto parten de un estilo y avisan de lo que no entienden", () => {
  const { juego: j, informe } = I.reglas("Estilo: Pokémon\nNombre: Mi liga\nPremios: 4\nMazo: 40 cartas\nCopias: 900\nFases: Vigilia (principal), Batalla\nLos dragones vuelan en luna llena");
  ok.equal(j.nombre, "Mi liga"); ok.equal(j.reglas.premios, 4); ok.equal(j.reglas.combate, "activa"); ok.equal(j.reglas.tamanoMazo, 40); ok.equal(j.reglas.copias, 10); ok.equal(j.fases[0].nombre, "Vigilia"); ok.equal(informe.length, 2);
});
test("8.000 puntos y palabras clave con nombre propio", () => { const { juego: j } = I.reglas("vida: 8.000\npalabras clave: Furia, Muralla = guardián"); ok.equal(j.reglas.puntosVida, 8000); ok.deepEqual(j.palabras.map(p => p.regla), ["prisa", "guardian"]); });
test("ejemplos incluidos: reglas y cartas se leen sin avisos y se juegan", () => {
  const r = I.reglas(I.REGLAS_EJEMPLO); ok.deepEqual(r.informe, []); const x = I.cartas(r.juego, I.csv(I.CARTAS_EJEMPLO), "reemplazar"); ok.equal(x.pend, 0); const c = x.juego.cartas.find(c => c.nombre === "Maga del faro"); ok.deepEqual([c.fuerza, c.vida, c.habilidades[0].efecto], [1200, 1500, "robar"]); ok.equal(x.juego.cartas.find(c => c.nombre === "Tormenta").habilidades[0].efecto, "destruir"); juega(x.juego);
});
test("CSV: comillas, separadores y actualización de una carta existente", () => {
  ok.deepEqual(I.csv('a;b\n"x;""y""";2'), [["a", "b"], ['x;"y"', "2"]]); const r = require("./juegos.js").find(p => p.id === "arcano").crear(), n = r.cartas.length, x = I.cartas(r, I.csv("nombre\tatk\tdef\nWyverno rojo\t2100\t900"), "agregar"); ok.equal(x.juego.cartas.length, n); ok.equal(x.act, 1); ok.equal(x.juego.cartas.find(c => c.nombre === "Wyverno rojo").fuerza, 2100);
});
test("estilo Pokémon desde lista: ataques, evolución y energías creadas", () => {
  const x = I.cartas(I.reglas("estilo: pokemon\nmazo: 30").juego, I.csv("nombre,tipo,ps,elemento,ataques,evoluciona de,debilidad\nLumi,Básico,60,Luz,Destello 1 20; Rayo 2 40,,Sombra\nLumirex,Fase 1,110,Luz,Alba 3 90,Lumi,Sombra\nUmbro,Básico,70,Sombra,Garra 1 20,,Luz\nNocto,Básico,60,Sombra,Eco 1 20,,Luz\nAura,Básico,60,Luz,Pulso 1 20,,Sombra\nFosco,Básico,60,Sombra,Bruma 1 20,,Luz"), "reemplazar"), j = x.juego, l = j.cartas.find(c => c.nombre === "Lumirex"); ok.equal(l.evolucionaDe, j.cartas.find(c => c.nombre === "Lumi").id); ok.equal(l.ataques[0].dano, 90); ok.equal(j.cartas.filter(c => c.tipo === "recurso").length, 2);
});
test("planilla y manifiesto del motor Python", () => {
  const D = path.join(__dirname, "datos/"), m = I.reglas(fs.readFileSync(D + "duelo_rapido.json", "utf8")); ok.equal(m.juego.reglas.tamanoMazo, 30); const x = I.cartas(m.juego, I.csv(fs.readFileSync(D + "cartas/plantilla_cartas.csv", "utf8")), "reemplazar"), j = x.juego; ok.equal(x.total, 14); ok.equal(j.cartas.find(c => c.nombre === "Purga Rápida").habilidades[0].tope, 3); ok.equal(j.cartas.find(c => c.nombre === "Estandarte Autómata").habilidades[0].cuando, "continua"); juega(j);
});
test("Excel real de las cartas VK: se lee entero, se juega e informa lo pendiente", async () => {
  const f = await I.xlsx(fs.readFileSync(path.join(__dirname, "datos/plantilla_cartas.xlsx"))), x = I.cartas(I.reglas("estilo: mitos y leyendas").juego, f, "reemplazar"); ok.equal(x.total, 223); console.log(`   VK: ${x.conHab} con habilidad o palabra ejecutable, ${x.pend} con texto pendiente`); ok.ok(x.pend > 0 && x.juego.cartas.some(c => c.pendiente)); juega(x.juego);
});
test("frases condicionales no se ejecutan a medias", () => { for (const t of ["Roba una carta por cada Dragón que controles.", "Si controlas 4 Héroes, roba 2 cartas.", "Puedes robar 2 cartas."]) ok.equal(I.frase(t, "hechizo"), null, t); ok.equal(I.frase("Paga 2 Oros - Destruye un Aliado objetivo.", "criatura").coste, 2); });
test("lista sin títulos da un error claro", () => ok.throws(() => I.cartas(I.reglas("").juego, I.csv("Lobo,3,2"), "agregar"), /títulos/));
test("solo quedan dos juegos y las bases traen reglas, no cartas", () => {
  const PL = require("../plantillas.js"); ok.deepEqual(PL.map(p => p.nombre), ["Mitos y Leyendas", "Pokémon"]);
  for (const b of PL.bases) { const j = I.reglas("", b.id).juego; ok.equal(j.cartas.length + j.mazos.length, 0, b.id); const x = I.cartas(j, I.csv("nombre,tipo,coste,fuerza,vida\n" + Array.from({ length: 24 }, (_, i) => `Bicho ${i},criatura,${1 + i % 3},${2 + i % 3},${30 + i}`).join("\n")), "reemplazar"); ok.deepEqual(C.revisar(x.juego).filter(p => p.grave), [], b.id); juega(x.juego); }
});

test("el ejemplo de juego propio se carga entero, sin avisos ni texto pendiente", () => {
  const D = path.join(__dirname, "../../../ejemplos/mi_juego/"), leer = f => fs.readFileSync(D + f, "utf8");
  const r = I.reglas(leer("juego.txt"));
  ok.deepEqual(r.informe, []);
  const x = I.cartas(r.juego, I.csv(leer("cartas.csv")), "reemplazar");
  ok.equal(x.total, 11); ok.equal(x.pend, 0); ok.equal(x.juego.reglas.tamanoMazo, 40);
});

test("añadir una carta a un juego grande no avisa de cartas omitidas", () => {
  const PL = require("../plantillas.js"), J = PL.find(t => t.id === "primera").crear();
  const x = I.cartas(J, I.csv("nombre,tipo,coste,fuerza\nCarta Nueva,Aliado,2,3"), "agregar");
  ok.equal(x.juego.cartas.length, J.cartas.length + 1);
  ok.ok(!x.informe.some(l => /Solo caben/.test(l)), x.informe.join(" | "));
});
