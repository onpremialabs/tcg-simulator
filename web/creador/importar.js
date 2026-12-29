"use strict";
/* Lee reglas y listados de cartas en texto, CSV, Excel o JSON. Sin DOM. Todo lo que no entiende lo informa. */
(function (g) {
  const C = g.Catalogo || require("./catalogo.js"), PL = g.Plantillas || require("./plantillas.js");
  const llano = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const NUM = { un: 1, una: 1, uno: 1, a: 1, an: 1, one: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };
  const entero = s => { const m = String(s ?? "").replace(/(\d)[.,\s](?=\d{3}\b)/g, "$1").match(/\d+/); return m ? +m[0] : null; };
  const siNo = s => /^(si|sí|yes|true|1|x)\b/i.test(String(s).trim());

  /* --- Tablas: CSV con coma, punto y coma o tabulador, comillas incluidas --- */
  function csv(t) {
    t = t.replace(/^\ufeff/, ""); const l1 = t.split(/\r?\n/).find(l => l.trim()) || "", sep = ["\t", ";", ","].map(s => [l1.split(s).length, s]).sort((a, b) => b[0] - a[0])[0][1];
    const R = []; let f = [], c = "", q = false;
    for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"' && !c.trim()) { q = true; c = ""; } else if (x === sep) { f.push(c); c = ""; } else if (x === "\n") { f.push(c); R.push(f); f = []; c = ""; } else if (x !== "\r") c += x; }
    f.push(c); R.push(f); return R.map(f => f.map(c => c.trim())).filter(f => f.some(Boolean));
  }
  /* Primera hoja de un .xlsx: ZIP + XML, con el descompresor del navegador. */
  async function xlsx(buf) {
    const b = new Uint8Array(buf), d = new DataView(b.buffer, b.byteOffset, b.byteLength), dec = new TextDecoder(); let e = b.length - 22; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error("El archivo no es un Excel .xlsx válido.");
    const F = {}; let p = d.getUint32(e + 16, true); for (let i = d.getUint16(e + 10, true); i > 0; i--) { const n = d.getUint16(p + 28, true), x = d.getUint16(p + 30, true), k = d.getUint16(p + 32, true); F[dec.decode(b.subarray(p + 46, p + 46 + n))] = [d.getUint32(p + 42, true), d.getUint32(p + 20, true), d.getUint16(p + 10, true)]; p += 46 + n + x + k; }
    const leer = async n => { if (!F[n]) return ""; const [o, t, m] = F[n], i = o + 30 + d.getUint16(o + 26, true) + d.getUint16(o + 28, true), z = b.subarray(i, i + t); if (!m) return dec.decode(z); return new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text(); };
    const ent = s => s.replace(/&(lt|gt|quot|apos|amp|#x?[\da-f]+);/gi, (_, x) => ({ lt: "<", gt: ">", quot: '"', apos: "'", amp: "&" })[x] || String.fromCodePoint(x[1] === "x" ? parseInt(x.slice(2), 16) : +x.slice(1))), textos = x => [...x.matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map(m => ent(m[1])).join("");
    const hoja = Object.keys(F).filter(n => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort((a, b) => a.length - b.length || a.localeCompare(b))[0]; if (!hoja) throw new Error("El Excel no tiene hojas.");
    const comp = [...(await leer("xl/sharedStrings.xml")).matchAll(/<(?:\w+:)?si>([\s\S]*?)<\/(?:\w+:)?si>/g)].map(m => textos(m[1])), R = [];
    for (const f of (await leer(hoja)).matchAll(/<(?:\w+:)?row[^>]*>([\s\S]*?)<\/(?:\w+:)?row>/g)) { const r = []; for (const c of f[1].matchAll(/<(?:\w+:)?c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) { const ref = (c[1].match(/r="([A-Z]+)/) || [])[1], t = (c[1].match(/t="(\w+)"/) || [])[1], v = ((c[2] || "").match(/<(?:\w+:)?v>([\s\S]*?)<\/(?:\w+:)?v>/) || [])[1], k = ref ? [...ref].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1 : r.length; r[k] = t === "s" ? comp[+v] ?? "" : t === "inlineStr" ? textos(c[2] || "") : ent(v || ""); } R.push(Array.from(r, x => String(x ?? "").trim())); }
    return R.filter(f => f.some(Boolean));
  }

  /* --- Reglas en texto: una por línea, "clave: valor" --- */
  const BASES = { mitos: ["mitos", "myl", "mitos y leyendas", "cronicas"], liga: ["pokemon", "liga"], arcano: ["yugioh", "yu-gi-oh", "yugi", "jugi", "arcano", "yu gi oh"], duelo: ["duelo rapido", "energia", "magic", "hearthstone"], blanco: ["cero", "blanco", "nuevo", "ninguna"] };
  const base = v => Object.entries(BASES).find(([, a]) => a.some(x => llano(v).includes(x)))?.[0];
  const elige = (v, t) => { const l = llano(v); for (const [k, r] of Object.entries(t)) if (r.test(l)) return k; return null; };
  const FASE = { enderezar: /endere|agrupa|mantenim|espera|recarga|inicio|standby/, robar: /rob|draw/, combate: /combat|batalla|ataque|asalto|battle/, final: /final|cierre|end|entre turnos/, principal: /princip|vigilia|main|prepara|taller/ };
  const EN_LISTA = v => v.split(/[,;|]/).map(x => x.trim()).filter(Boolean);
  const COLORES = ["#c4542f", "#2f7fb0", "#3d8a4f", "#c79a2c", "#7a4a8f", "#4f7a7a", "#b04a72", "#5c6f8f", "#8a6a3a", "#5a5aa8", "#8f3b3b", "#6b7a80"];
  const nr = (k, ...no) => (v, j) => { const n = entero(v); if (n === null) return "falta un número"; const [a, b] = C.LIMITES[k]; j.reglas[k] = Math.min(b, Math.max(a, n)); if (n < a || n > b) return `se ajustó a ${j.reglas[k]} (el rango es ${a} a ${b})`; };
  const op = (k, t) => (v, j) => { const x = elige(v, t); if (!x) return `no reconozco «${v}»; usa ${Object.keys(t).map(q => q.replace("_", " ")).join(", ")}`; j.reglas[k] = x; };
  const bo = k => (v, j) => { j.reglas[k] = siNo(v); };
  const CLAVES = [
    [/^(nombre|juego|titulo)$/, (v, j) => { j.nombre = v; }], [/^descripcion$/, (v, j) => { j.descripcion = v; }],
    [/^(vida|puntos de vida|vidas|lp|victoria|como se gana)$/, (v, j) => { const l = llano(v), n = entero(v); if (/premio/.test(l)) { j.reglas.vida = "premios"; if (n) j.reglas.premios = Math.min(12, n); } else if (/mazo|castillo|deck/.test(l)) j.reglas.vida = "mazo"; else if (n) { j.reglas.vida = "puntos"; j.reglas.puntosVida = Math.min(20000, n); } else return "usa un número, «mazo» o «premios»"; }],
    [/^premios$/, (v, j) => { j.reglas.vida = "premios"; return nr("premios")(v, j); }],
    [/^(mazo|tamano (del )?mazo|cartas por mazo|deck)$/, nr("tamanoMazo")], [/^(copias|copias (maximas|por carta))$/, nr("copias")], [/^mano inicial$/, nr("manoInicial")], [/^limite (de )?mano$/, nr("limiteMano")], [/^(robo|robo por turno|cartas por turno)$/, nr("robo")], [/^(extra(s)? (del )?segundo|cartas extra (del )?segundo)$/, nr("extraSegundo")],
    [/^(recurso|recursos|pago|como se paga)$/, op("recurso", { ninguno: /ningun|sin |gratis|no hay/, unidas: /unid|une|energias? (a|en)|pokemon/, automatico: /automat|crece|solo|mana/, cartas: /carta|oro|tierra/ })],
    [/^nombre (del )?recurso$/, (v, j) => { j.reglas.nombreRecurso = v; }], [/^recurso inicial$/, nr("recursoInicial")], [/^recurso maximo$/, nr("recursoMaximo")],
    [/^combate$/, op("combate", { bloqueo: /bloque/, activa: /activ|banca/, directo: /direct/ })], [/^choque$/, op("choque", { posicion: /posicion|defensa/, comparacion: /compar|mayor|fuerte/, dano: /dano|vida/ })],
    [/^ataque al jugador$/, op("directo", { sin_criaturas: /sin/, siempre: /siempre/ })], [/^(excedente|dano excedente)$/, bo("excedente")], [/^heridas permanentes$/, bo("danoPersiste")], [/^(primero|quien empieza) ataca$/, bo("primeroAtaca")], [/^(primero|quien empieza) roba$/, bo("primeroRoba")],
    [/^(invocaciones|invocaciones por turno)$/, nr("invocaciones")], [/^tributos$/, bo("tributos")], [/^sin cartas$/, op("sinCartas", { pierde: /pierd|derrota/, dano: /dano/ })], [/^(criaturas|criaturas por lado|mesa|banca)$/, nr("maxMesa")], [/^limite (de )?turnos$/, nr("limiteTurnos")],
    [/^fases$/, (v, j) => { const f = EN_LISTA(v).map(x => { const m = x.match(/^(.*?)\s*[(=]\s*([^)]*)\)?$/), t = elige(m ? m[2] : x, FASE); return t && { tipo: t, nombre: m ? m[1] : x }; }); if (!f.length || f.some(x => !x)) return "cada fase debe ser de un tipo conocido, por ejemplo «Vigilia (principal)»"; j.fases = f; }],
    [/^(facciones|razas|tipos|elementos)$/, (v, j) => { j.facciones = EN_LISTA(v).map((n, i) => ({ id: idde(n, "f"), nombre: n, color: COLORES[i % COLORES.length] })); }],
    [/^(palabras|palabras clave|habilidades)$/, (v, j) => { const no = []; j.palabras = EN_LISTA(v).map(x => { const [n, r] = x.split("=").map(s => s.trim()), regla = reglaDe(r ?? n); if (!regla) no.push(n); return { id: idde(n, "p"), nombre: n, regla, habilidades: [] }; }); if (no.length) return `sin regla que las ejecute: ${no.join(", ")}`; }],
  ];
  const idde = (n, p) => (p + "_" + llano(n).replace(/[^a-z0-9]+/g, "_")).slice(0, 50);
  const reglaDe = t => elige(t || "", { esquiva: /esquiv|imbloque|evasi|volar|sigilo|ataque directo/, guardian: /guardian|provoca|taunt/, barrera: /barrera|escudo|blinda/, drenar: /dren|vincul|chupa/, letal: /letal|toque mortal|veneno/, arrollar: /arroll|perfor|pisote|trample/, inmune: /inmun|intoca|indemne/, prisa: /prisa|furia|celerid|veloz|haste/ }) || "";
  /* Juego vacío con las reglas de una base: las cartas y sus razas las trae el listado. */
  const nuevo = id => { const j = PL.bases.find(p => p.id === id).crear(); j.id = C.id("j"); j.facciones = [{ id: "f_neutral", nombre: "Neutral", color: COLORES[11] }]; return j; };
  /* Manifiesto del motor Python: juegos/<id>/juego.json */
  function manifiesto(o) {
    const j = nuevo("mitos"); j.nombre = o.nombre || "Juego importado"; j.descripcion = o.descripcion || ""; const r = j.reglas, inf = [];
    for (const [a, b] of [["tamano_mazo", "tamanoMazo"], ["copias_maximas", "copias"], ["mano_inicial", "manoInicial"], ["limite_mano", "limiteMano"], ["limite_turnos", "limiteTurnos"]]) if (Number.isInteger(o[a])) { const [x, y] = C.LIMITES[b]; r[b] = Math.min(y, Math.max(x, o[a])); if (r[b] !== o[a]) inf.push(`${a}: se ajustó a ${r[b]}`); }
    if (o.recurso) r.nombreRecurso = o.recurso; if (Array.isArray(o.palabras_clave)) j.palabras = o.palabras_clave.map(n => ({ id: idde(n, "p"), nombre: String(n)[0].toUpperCase() + String(n).slice(1), regla: reglaDe(n), habilidades: [] })); const no = j.palabras.filter(p => !p.regla).map(p => p.nombre); if (no.length) inf.push("Palabras sin regla equivalente aquí: " + no.join(", ")); if (o.arbol) inf.push("El árbol de habilidades del perfil no existe en la web."); return { juego: j, informe: inf };
  }
  /* Devuelve {juego, informe}. El juego nace de una base y cada línea cambia una regla. */
  function reglas(texto, idBase) {
    const t = texto.trim();
    if (t.startsWith("{")) { let o; try { o = JSON.parse(t); } catch { throw new Error("Las reglas parecen JSON, pero no se pueden leer."); } if (o.reglas && Array.isArray(o.cartas)) return { juego: C.normalizar(o), informe: [] }; if (o.nombre) return manifiesto(o); throw new Error("Ese JSON no es un juego."); }
    const l = t.split(/\r?\n/).map(x => x.replace(/^[\s*•#>-]+/, "").replace(/\*\*/g, "")).filter(x => x.trim()), par = l.map(x => x.match(/^([^:=]{2,40})[:=]\s*(.+)$/)), b = par.find(m => m && /^(base|estilo|parecido a|basado en)$/.test(llano(m[1]))), informe = []; let id = idBase || "blanco";
    if (b) { const x = base(b[2]); if (x) id = x; else informe.push(`Base: no reconozco «${b[2]}»`); }
    const j = nuevo(id); let ok = 0;
    l.forEach((x, i) => { const m = par[i]; if (m === b && m) return; const f = m && CLAVES.find(([r]) => r.test(llano(m[1]))); if (!f) return informe.push(`No entendí: «${x.slice(0, 90)}»`); const e = f[1](m[2].trim(), j); if (e) informe.push(`${m[1].trim()}: ${e}`); if (!e || /ajust|sin regla/.test(e)) ok++; });
    return { juego: C.normalizar(j), informe, leidas: ok };
  }

  /* --- Cartas --- */
  const COL = { archivo: /^(nombre de archivo.*|archivo|imagen|image|file)$/, nombre: /^(nombre( de la carta)?|carta|name|card name)$/, tipo: /^(tipo|type|clase|card type)$/, coste: /^(coste|costo|cost|nivel|level|mana|estrellas)$/, fuerza: /^(fuerza|ataque|atk|attack|poder|ofensiva)$/, vida: /^(vida|defensa|def|ps|hp|resistencia|defense|salud)$/, faccion: /^(raza|faccion|elemento|atributo|color|race|tipo de energia|energia|race\/type)$/, rareza: /^(rareza|frecuencia( \/ rareza)?|rarity)$/, habilidad: /^(habilidad(es)?|efecto|texto|desc|effect|ability|text)$/, ambiente: /^(descripcion.*|ambientacion|flavor.*|ambiente)$/, palabras: /^(palabras( clave)?|keywords)$/, evolucionaDe: /^(evoluciona de|evolucion de|evolves ?from|preevolucion)$/, debil: /^(debilidad|debil|weakness)$/, retirada: /^(retirada|retreat|coste de retirada)$/, ataques: /^(ataques|attacks)$/, copias: /^(copias|cantidad|qty|quantity)$/, mazo: /^mazo$/ };
  const TIPO = { recurso: /^(oro|recurso|energia|tierra|land|energy|mana)/, trampa: /trampa|trap/, reliquia: /totem|reliquia|artefacto|encantamiento|continua|campo|estadio|monumento/, hechizo: /talisman|hechizo|magia|magica|spell|conjuro|instantaneo|entrenador|objeto|partidario|arma|equipo|trainer|sorcery/, criatura: /aliado|criatura|monstruo|monster|pokemon|personaje|unidad|creature|basico|fase/ };
  /* Sintaxis del proyecto: disparador:efecto(n); … */
  const PROY = { robar: ["robar"], recuperar: ["curar", "propio"], botar_rival: ["moler"], remover_castillo: ["moler"], descartar_rival: ["descartar"], ganar_fuerza: ["potenciar", "si_misma"], potenciar: ["potenciar", "criatura_propia"], debilitar: ["debilitar", "criatura_rival"], destruir_debil: ["destruir", "criatura_rival", 1], remover_debil: ["destruir", "criatura_rival", 1], desterrar_debil: ["destruir", "criatura_rival", 1], destruir_objetivo: ["destruir", "criatura_rival"], desterrar_objetivo: ["destruir", "criatura_rival"], rebote: ["devolver", "criatura_rival"], buscar: ["robar"], curar: ["curar", "propio"], danar: ["danar", "cualquiera"], destruir: ["destruir", "criatura_rival"], devolver: ["devolver", "criatura_rival"], descartar: ["descartar"], moler: ["moler"], silenciar: ["silenciar", "criatura_rival"], detener: ["detener"], recurso: ["recurso"] };
  const DISP = { al_entrar: "al_entrar", al_jugar: "al_entrar", al_atacar: "al_atacar", al_morir: "al_morir", activada: "activada", continua: "continua", inicio_turno: "inicio_turno", fin_turno: "fin_turno", rival_ataca: "rival_ataca", rival_invoca: "rival_invoca" };
  function codigo(p) {
    const m = p.trim().match(/^(\w+)(?:\((\d+)\))?\s*:\s*(\w+)(?:\(([^)]*)\))?$/); if (!m || !DISP[m[1]]) return null; if (m[1] === "continua") return m[3] === "fuerza_aliados" || m[3] === "potenciar" ? { cuando: "continua", efecto: "potenciar", n: entero(m[4]) || 1, objetivo: "todas_propias", _raza: (m[4] || "").match(/raza\s*=\s*([^,]+)/)?.[1] } : null;
    const x = PROY[m[3]]; if (!x) return null; const ar = (m[4] || "").split(",").map(s => s.trim()), n = entero(ar[0]) ?? 1, ob = ar.find(a => Object.hasOwn(C.OBJETIVOS, a)), h = { cuando: DISP[m[1]], efecto: x[0], n, objetivo: ob || x[1] || "" }; if (x[2]) h.tope = n; if (h.cuando === "activada") h.coste = m[2] ? +m[2] : 1; return h;
  }
  /* Frases en español: solo las que el motor ejecuta tal cual. El resto se devuelve como pendiente. */
  function frase(f, tipo) {
    const l = llano(f), N = "(\\d+|un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)", nu = s => NUM[s] ?? +s; let cuando = tipo === "hechizo" ? "al_entrar" : "", coste, cu = l;
    const act = l.match(new RegExp("^(?:una vez por turno, )?paga " + N + " [a-z]+ ?[-:,–]\\s*(.+)$")); if (act) { cuando = "activada"; coste = nu(act[1]); cu = act[2]; }
    else for (const [r, k] of [[/^(cuando|si) (esta carta |[^,]{2,40} )?(entra|entre|entren|juegues|es jugad)[^,]*, /, "al_entrar"], [/^(cuando|cada vez que) (esta carta |[^,]{2,40} )?(ataca|ataque|declares? un ataque)[^,]*, /, "al_atacar"], [/^cuando (esta carta |[^,]{2,40} )?(muere|muera|salga del juego|sale del juego|sea destruid|es destruid)[^,]*, /, "al_morir"], [/^al (comienzo|inicio) de tu (turno|agrupacion|fase de agrupacion)[^,]*, /, "inicio_turno"], [/^al (final de tu turno|comienzo de tu fase final|final de tu fase final)[^,]*, /, "fin_turno"], [/^cuando (el rival|tu oponente|un monstruo del rival)[^,]*ata(ca|que)[^,]*, /, "rival_ataca"], [/^cuando (el rival|tu oponente)[^,]*(juega|juegue|invoca|invoque)[^,]*, /, "rival_invoca"]]) { const m = l.match(r); if (m) { cuando = k; cu = l.slice(m[0].length); break; } }
    if (/por cada|cada vez|\bsi\b|puedes|hasta|excepto|en vez|elige|igual a|tantas|equivalente/.test(cu)) return null; cu = cu.replace(/\.$/, "").trim(); const cr = "(?:aliado|criatura|monstruo|carta)", R = (s, h) => { const m = cu.match(new RegExp("^" + s + "$")); return m ? h(m) : null; };
    const x = R("(?:tu |el jugador objetivo )?robas? " + N + " cartas?", m => ({ efecto: "robar", n: nu(m[1]) }))
      || R("(?:el jugador objetivo|tu oponente|el rival|el oponente|un oponente) (?:bota|remueve|pone) (?:las |la )?" + N + "?\\s*(?:primeras? )?cartas?(?: de su (?:castillo|mazo))?", m => ({ efecto: "moler", n: m[1] ? nu(m[1]) : 1 }))
      || R("(?:el jugador objetivo|tu oponente|el rival|un oponente) descarta " + N + " cartas?(?: al azar)?(?: de su mano)?", m => ({ efecto: "descartar", n: nu(m[1]) }))
      || R("destruye (?:un |una |el |la |al )?" + cr + "(?: rival)?(?: objetivo)?", () => ({ efecto: "destruir", objetivo: "criatura_rival" }))
      || R("destruye (?:un |una |el |la )?" + cr + "(?: objetivo)? de fuerza " + N + " o menos", m => ({ efecto: "destruir", objetivo: "criatura_rival", tope: nu(m[1]) }))
      || R("destruye todos los (?:aliados|monstruos) (?:rivales|del rival|de tu oponente)", () => ({ efecto: "destruir", objetivo: "todas_rivales" }))
      || R("(?:devuelve|regresa|sube) (?:un |una |el |la )?" + cr + "(?: rival)?(?: objetivo)? a (?:la|su) mano(?: de su dueno)?", () => ({ efecto: "devolver", objetivo: "criatura_rival" }))
      || R("(?:gana|esta carta gana) " + N + " (?:a la|de) fuerza", m => ({ efecto: "potenciar", n: nu(m[1]), objetivo: "si_misma" }))
      || R("(?:el |un )?" + cr + " objetivo gana " + N + " (?:a la|de) fuerza", m => ({ efecto: "potenciar", n: nu(m[1]), objetivo: "criatura_propia" }))
      || R("(?:el |un )?" + cr + " objetivo pierde " + N + " (?:a la|de) fuerza", m => ({ efecto: "debilitar", n: nu(m[1]), objetivo: "criatura_rival" }))
      || R("(?:los |tus )?(?:aliados|criaturas|monstruos)(?: que controlas)? ganan " + N + " (?:a la|de) fuerza", m => ({ efecto: "potenciar", n: nu(m[1]), objetivo: "todas_propias", _cont: 1 }))
      || R("(?:recuperas?|ganas?|cura) " + N + " (?:puntos )?(?:de )?vida", m => ({ efecto: "curar", n: nu(m[1]), objetivo: "propio" })) || R("(?:inflige|haz|hace|infliges) " + N + " (?:puntos )?de dano(?: al (?:rival|oponente|jugador objetivo)| a tu oponente)?", m => ({ efecto: "danar", n: nu(m[1]), objetivo: "rival" })) || R("(?:detiene|niega|anula) el ataque", () => ({ efecto: "detener" }));
    if (!x) return null; if (!cuando) { if (!x._cont || tipo === "hechizo") return null; cuando = "continua"; } delete x._cont; return { cuando, n: 1, ...x, ...(coste !== undefined ? { coste } : {}) };
  }
  /* "Chispazo 1 10; Mordisco 2 30": nombre, coste, daño */
  const ataques = t => String(t || "").split(/[;|]/).map(a => a.trim().match(/^(.+?)[\s:(]+(\d+)(?:\s*(?:energias?|e))?[\s):,-]+(\d+)/i)).filter(Boolean).map(m => ({ nombre: m[1].trim(), coste: +m[2], dano: +m[3], propias: Math.min(1, +m[2]) }));
  /* Mezcla las filas en el juego. modo: "agregar" o "reemplazar". */
  function cartas(juego, filas, modo) {
    const inf = []; let iC = filas.findIndex(f => f.some(c => COL.nombre.test(llano(c)))); if (iC < 0 || iC > 5) throw new Error("Falta la fila de títulos. Debe haber al menos una columna «nombre».");
    const cab = filas[iC].map(llano), ix = {}; for (const [k, r] of Object.entries(COL)) { const i = cab.findIndex(c => r.test(c)); if (i >= 0) ix[k] = i; }
    const j = { ...structuredClone({ ...juego, imagenes: {} }), imagenes: { ...juego.imagenes } }, viejas = new Map(modo === "reemplazar" ? [] : j.cartas.map(c => [llano(c.nombre), c])); if (modo === "reemplazar") { j.cartas = []; j.mazos = []; }
    const fac = n => { const l = llano(n); let f = j.facciones.find(f => llano(f.nombre) === l); if (!f && l) { if (j.facciones.length >= 12) return j.facciones[0].id; f = { id: idde(n, "f"), nombre: n.slice(0, 30), color: COLORES[j.facciones.length % COLORES.length] }; j.facciones.push(f); } return f ? f.id : null; };
    if (modo === "reemplazar" && ix.faccion !== undefined && filas.slice(iC + 1).some(f => f[ix.faccion])) j.facciones = [];
    const pal = p => { const l = llano(p), x = j.palabras.find(q => llano(q.nombre) === l); if (x) return x.id; const r = l.split(" ").length <= 2 && reglaDe(l); if (!r) return null; const y = { id: idde(p, "p"), nombre: p[0].toUpperCase() + p.slice(1), regla: r, habilidades: [] }; j.palabras.push(y); return y.id; };
    const mapaM = {}, nuevas = [], M = Object.keys(C.MOTIVOS); let act = 0, pend = 0;
    for (const f of filas.slice(iC + 1)) {
      const v = k => ix[k] === undefined ? "" : f[ix[k]] || "", nombre = v("nombre").slice(0, 40); if (!nombre) continue; const tt = llano(v("tipo")); let tipo = tt ? elige(tt, TIPO) : v("fuerza") || v("ataques") ? "criatura" : "hechizo"; if (!tipo) { inf.push(`${nombre}: no conozco el tipo «${v("tipo")}» y quedó como criatura`); tipo = "criatura"; }
      const esc = juego.reglas.combate === "activa", fz = entero(v("fuerza")), vi = entero(v("vida")), previa = viejas.get(llano(nombre)), h = [...nombre].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99991, 7), c = previa || { id: C.id("c"), semilla: h, motivo: M[h % M.length] };
      Object.assign(c, { nombre, tipo, coste: entero(v("coste")) ?? c.coste ?? 0, fuerza: fz ?? c.fuerza ?? 0, vida: vi ?? c.vida ?? Math.max(1, fz ?? 1), faccion: fac(v("faccion")) || c.faccion || j.facciones[0]?.id || fac("Neutral"), palabras: [], habilidades: [], ambiente: v("ambiente").slice(0, 160) || c.ambiente || "", debil: v("debil") ? fac(v("debil")) : c.debil || "", retirada: entero(v("retirada")) ?? c.retirada ?? 1, _de: v("evolucionaDe"), _ar: v("archivo"), ataques: ix.ataques !== undefined && v("ataques") ? ataques(v("ataques")) : c.ataques || [] });
      if (esc && tipo === "criatura" && !c.ataques.length && fz) c.ataques = [{ nombre: "Golpe", coste: 1, propias: 0, dano: fz }];
      const ra = llano(v("rareza")); c.rareza = /epic|ultra|legend|secret|^ur|^sp|mega/.test(ra) || ra === "real" && juego.reglas.recurso === "cartas" ? "epica" : /rar|^r$|^sr|cortesano|real/.test(ra) ? "rara" : c.rareza || "comun";
      const no = []; for (const p of v("palabras").split(/[,;]/).map(s => s.trim()).filter(Boolean)) { const i = pal(p); i ? c.palabras.push(i) : no.push(p); }
      const hab = v("habilidad"); if (/^\w+(\(\d+\))?\s*:\s*\w+/.test(hab.trim()) || /;\s*\w+:\w+/.test(hab)) for (const p of hab.split(";").map(s => s.trim()).filter(Boolean)) { const x = codigo(p) || null; if (x) { if (x._raza) x.faccion = fac(x._raza.trim()); delete x._raza; c.habilidades.push(x); } else { const i = pal(p); i ? c.palabras.push(i) : no.push(p); } }
      else for (const s of hab.replace(/\s*\([^()]*\)\.?/g, "").split(/(?<=\.)\s+/).map(s => s.trim()).filter(Boolean)) { const x = frase(s, tipo); if (x) { c.habilidades.push(x); continue; } if (s.length < 90 && !/\d/.test(s)) { const ps = s.replace(/\.$/, "").split(/,| y /).map(q => q.trim()).filter(Boolean), id = ps.map(q => q.split(" ").length <= 2 ? pal(q) : null); if (id.some(Boolean)) { id.forEach((q, i) => q ? c.palabras.push(q) : no.push(ps[i])); continue; } } no.push(s); }
      if (/^arma|^equipo/.test(tt)) { if (fz) c.habilidades.unshift({ cuando: "al_entrar", efecto: "potenciar", n: fz, objetivo: "criatura_propia" }); if (!previa) inf.push(`${nombre}: las armas se juegan aquí como un refuerzo permanente a una criatura`); }
      if (tipo === "trampa") c.habilidades.forEach(x => { if (!x.cuando.startsWith("rival_")) x.cuando = "rival_ataca"; });
      if (c.habilidades.length > 4) no.push(`${c.habilidades.length - 4} habilidades de más`); c.pendiente = no.join(" ").slice(0, 700); if (no.length) pend++; if (previa) act++; else { j.cartas.push(c); viejas.set(llano(nombre), c); } nuevas.push(c);
      const cp = entero(v("copias")); if (cp) (mapaM[v("mazo") || "Mazo importado"] ||= {})[c.id] = cp;
    }
    if (!nuevas.length) throw new Error("La lista no tiene ninguna carta."); for (const c of nuevas) { const b = c._de && j.cartas.find(x => llano(x.nombre) === llano(c._de)); if (c._de && !b) inf.push(`${c.nombre}: no encuentro la carta de la que evoluciona, «${c._de}»`); c.evolucionaDe = b ? b.id : c.evolucionaDe || ""; delete c._de; }
    const archivos = Object.fromEntries(nuevas.map(c => [c.id, [c._ar, c.nombre].filter(Boolean)])); nuevas.forEach(c => delete c._ar);
    const r = j.reglas; if ((r.recurso === "cartas" || r.recurso === "unidas") && !j.cartas.some(c => c.tipo === "recurso")) { for (const f of r.recurso === "unidas" ? j.facciones.slice(0, 12) : j.facciones.slice(0, 1)) j.cartas.unshift({ id: C.id("c"), nombre: r.recurso === "unidas" ? `${r.nombreRecurso} ${f.nombre}` : r.nombreRecurso, tipo: "recurso", coste: 0, faccion: f.id, motivo: "cristal", semilla: 3 }); inf.push(`La lista no traía recursos: se crearon cartas de ${r.nombreRecurso}.`); }
    for (const [n, q] of Object.entries(mapaM)) j.mazos.push({ id: C.id("m"), nombre: n, cartas: q }); const J = C.normalizar(j);
    if (j.cartas.length > J.cartas.length) inf.push(`Solo caben ${J.cartas.length} cartas; se omitieron ${j.cartas.length - J.cartas.length}.`);
    if (!J.mazos.length) { const us = J.facciones.filter(f => J.cartas.some(c => c.faccion === f.id && c.tipo === "criatura")).map(f => f.id); for (const k of [0, 1]) J.mazos.push(C.completarMazo(J, { id: C.id("m"), nombre: "Mazo " + "AB"[k], cartas: {} }, us.filter((_, i) => i % 2 === k))); inf.push("Se armaron dos mazos automáticos para poder jugar."); }
    if (pend) inf.unshift(`${pend} de ${nuevas.length} cartas tienen texto que el motor todavía no ejecuta. Se ve en cada carta como «Texto pendiente».`);
    return { juego: J, informe: inf, archivos, total: nuevas.length, nuevas: nuevas.length - act, act, conHab: nuevas.filter(c => c.habilidades.length || c.palabras.length).length, pend };
  }
  const REGLAS_EJEMPLO = `Estilo: Yu-Gi-Oh
Nombre: Mi duelo
Vida: 8000
Mazo: 40
Copias: 3
Mano inicial: 5
Límite de mano: 6
Invocaciones por turno: 1
Tributos: sí
Fases: Robo, Principal 1 (principal), Batalla, Principal 2 (principal), Final, Espera (enderezar)
Facciones: Dragón, Guerrero, Hechicero`;
  const CARTAS_EJEMPLO = `nombre,tipo,nivel,ataque,defensa,raza,habilidad
Dragón de ceniza,Monstruo,4,1800,1200,Dragón,
Cría de brasa,Monstruo,3,1300,1000,Dragón,
Sierpe del risco,Monstruo,4,1600,1700,Dragón,
Dragón del trueno,Monstruo,6,2400,1900,Dragón,
Vigía del puente,Monstruo,3,900,2000,Guerrero,
Lancera gris,Monstruo,4,1700,1100,Guerrero,
Espadachín errante,Monstruo,4,1900,700,Guerrero,
Capitán de la torre,Monstruo,5,2200,1600,Guerrero,
Maga del faro,Monstruo,3,1200,1500,Hechicero,"Cuando entra en juego, roba una carta."
Vidente de sal,Monstruo,4,1500,1400,Hechicero,
Aprendiz de niebla,Monstruo,2,1000,1200,Hechicero,
Archimaga del eclipse,Monstruo,7,2600,2100,Hechicero,
Tormenta,Magia,0,,,Hechicero,Destruye un monstruo objetivo.
Mapa antiguo,Magia,0,,,Guerrero,Roba 2 cartas.
Lluvia de brasas,Magia,0,,,Dragón,Inflige 500 puntos de daño al rival.
Muro de lanzas,Trampa,0,,,Guerrero,"Cuando tu oponente ataca, detiene el ataque."`;
  /* Empareja imágenes con cartas por el nombre del archivo. */
  const sinExt = s => llano(String(s).split(/[\\/]/).pop().replace(/\.[a-z0-9]{2,5}$/i, "")).replace(/[^a-z0-9]+/g, " ").trim();
  function emparejar(archivos, nombres) { const m = new Map(nombres.map((n, i) => [sinExt(n), i])), r = {}; for (const [id, l] of Object.entries(archivos)) { const k = l.map(sinExt).find(x => m.has(x)); if (k !== undefined) r[id] = m.get(k); } return r; }
  /* Imágenes para las cartas de una edición: por nombre de archivo («Hotei.jpg») o por su número («12.jpg», «012 Hotei.png»). */
  function porEdicion(cartas, nombres) {
    const r = {}, num = c => { const m = /(\d+)$/.exec(c.id); return m ? +m[1] : 0; }, nom = new Map(cartas.map(c => [sinExt(c.nombre), c])), nu = new Map(cartas.map(c => [num(c), c]));
    nombres.forEach((n, i) => { const k = sinExt(n), m = /^(\d+)( .*)?$/.exec(k), c = nom.get(k) || m && (nom.get((m[2] || "").trim()) || !m[2] && nu.get(+m[1])); if (c && !(c.id in r)) r[c.id] = i; }); return r;
  }
  const api = { emparejar, porEdicion, csv, xlsx, reglas, cartas, frase, codigo, REGLAS_EJEMPLO, CARTAS_EJEMPLO, claves: () => CLAVES.length }; g.Importar = api; if (typeof module === "object") module.exports = api;
})(globalThis);
