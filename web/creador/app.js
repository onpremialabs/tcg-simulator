"use strict";
{
  const C = Catalogo, $ = i => document.getElementById(i), esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const copia = j => { const { imagenes, ...r } = j; return { ...structuredClone(r), imagenes: { ...imagenes } }; };
  let J, vista = "inicio", sel = null, mazoSel = null, editando = true, filtro = { q: "", tipo: "", fac: "" }, atras = [], alante = [], ultimo = {}, partida = null, lab = null, guardable = true;
  let red = null;
  const prep = { modo: "ia", a: 0, b: 1, empieza: "azar" };
  const VISTAS = { inicio: "Inicio", jugar: "Jugar", sobres: "Sobres", mazos: "Mazos", cartas: "Cartas", reglas: "Reglas", juego: "Juego" }, CREAR = ["cartas", "reglas", "juego"], K = Coleccion;
  let col = null, sobre = null, crear = "cartas";

  /* Capacidades de claude.ai; fuera de allí quedan en null y la página funciona igual. */
  const cap = {}; for (const n of ["room", "sample"]) if (window.claude?.use) window.claude.use(n).then(x => { cap[n] = x; if (n === "room" && vista === "jugar" && !red) pintar(); }).catch(() => { });

  /* --- Guardado: IndexedDB del navegador --- */
  const bd = () => new Promise((si, no) => { const r = indexedDB.open("taller-tcg", 1); r.onupgradeneeded = () => r.result.createObjectStore("juegos", { keyPath: "id" }); r.onsuccess = () => si(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error("bloqueada")); });
  const tx = async (modo, f) => { const d = await bd(); try { return await new Promise((si, no) => { const t = d.transaction("juegos", modo), r = f(t.objectStore("juegos")); t.oncomplete = () => si(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
  let reloj = 0;
  const podar = j => { const u = new Set(j.cartas.map(c => c.imagen)); return { ...j, imagenes: Object.fromEntries(Object.entries(j.imagenes).filter(([k]) => u.has(k))) }; };
  async function guardar() { clearTimeout(reloj); reloj = 0; const j = podar(J); try { await tx("readwrite", s => s.put({ id: j.id, nombre: j.nombre, fecha: Date.now(), juego: j })); try { localStorage.setItem("taller-ultimo", j.id); } catch { } if (!guardable) { guardable = true; } } catch { if (guardable) { guardable = false; nota("Este navegador no deja guardar aquí. Exporta el juego para no perderlo."); } } }
  const luego = () => { clearTimeout(reloj); reloj = setTimeout(guardar, 500); };
  addEventListener("pagehide", () => reloj && guardar()); document.addEventListener("visibilitychange", () => document.hidden && reloj && guardar());

  /* --- Colección de este navegador, una por juego --- */
  const hoy = () => new Date().toLocaleDateString("sv"), memoria = {};
  function colDe() { if (col?.id === J.id) return col; let o = memoria[J.id]; try { o = JSON.parse(localStorage.getItem("taller-col-" + J.id)) || o; } catch { } col = { id: J.id, ...K.leer(o, hoy()) }; colGuarda(); return col; }
  function colGuarda() { const { id, ...o } = col; memoria[id] = o; try { localStorage.setItem("taller-col-" + id, JSON.stringify(o)); } catch { } }
  const premio = gano => { if (!gano) return ""; const c = colDe(); c.sobres++; c.ganadas++; colGuarda(); return "Ganaste un sobre."; };

  /* --- Cambios con deshacer --- */
  function cambiar(f, clave = "") {
    const ah = Date.now(); if (!clave || ultimo.clave !== clave || ah - ultimo.t > 1500) { atras.push(copia(J)); if (atras.length > 80) atras.shift(); } ultimo = { clave, t: ah }; alante = []; f(J); luego(); botones();
  }
  const estructura = f => { cambiar(f); J = C.normalizar(J); pintar(); };
  function mover(de, a) { if (!de.length) return; a.push(copia(J)); J = de.pop(); ultimo = {}; luego(); pintar(); }
  const botones = () => { $("deshacer").disabled = !atras.length; $("rehacer").disabled = !alante.length; };
  let tn = 0; function nota(t) { $("nota").textContent = t; $("nota").classList.add("va"); clearTimeout(tn); tn = setTimeout(() => $("nota").classList.remove("va"), 3200); }

  /* --- Piezas de formulario. data-c es la ruta dentro del juego. --- */
  const idc = r => "f-" + r.replace(/\./g, "-"), leer = r => r.split(".").reduce((o, k) => o?.[k], J);
  const escribir = (r, v) => { const p = r.split("."), u = p.pop(); p.reduce((o, k) => o[k], J)[u] = v; };
  const texto = (r, t, max, x = "") => `<label class="c"><span>${t}</span><input id="${idc(r)}" data-c="${r}" maxlength="${max}" value="${esc(leer(r))}" autocomplete="off" ${x}></label>`;
  const area = (r, t, max) => `<label class="c"><span>${t}</span><textarea id="${idc(r)}" data-c="${r}" maxlength="${max}" rows="2">${esc(leer(r))}</textarea></label>`;
  const num = (r, t, a, b, ay = "") => `<div class="c"><span id="${idc(r)}-t">${t}</span><div class="paso"><button type="button" data-a="paso" data-r="${r}" data-d="-1" aria-label="Restar a ${esc(t)}">−</button><input id="${idc(r)}" type="number" inputmode="numeric" data-c="${r}" min="${a}" max="${b}" value="${leer(r)}" aria-labelledby="${idc(r)}-t"><button type="button" data-a="paso" data-r="${r}" data-d="1" aria-label="Sumar a ${esc(t)}">+</button></div>${ay ? `<small>${ay}</small>` : ""}</div>`;
  const opciones = (o, v) => Object.entries(o).map(([k, t]) => `<option value="${esc(k)}"${k === String(v) ? " selected" : ""}>${esc(t)}</option>`).join("");
  const elegir = (r, t, o) => `<label class="c"><span>${t}</span><select id="${idc(r)}" data-c="${r}">${opciones(o, leer(r))}</select></label>`;
  const marca = (r, t) => `<label class="t"><input type="checkbox" id="${idc(r)}" data-c="${r}"${leer(r) ? " checked" : ""}> <span>${t}</span></label>`;
  const radio = (r, t, o) => `<fieldset class="op"><legend>${t}</legend>${Object.entries(o).map(([k, [n, d]]) => `<label><input type="radio" name="${idc(r)}" id="${idc(r)}-${k}" data-c="${r}" value="${k}"${leer(r) === k ? " checked" : ""}><b>${n}</b><small>${d}</small></label>`).join("")}</fieldset>`;
  const bot = (a, t, x = "", c = "") => `<button type="button" data-a="${a}" class="${c}" ${x}>${t}</button>`;
  const facs = () => Object.fromEntries(J.facciones.map(f => [f.id, f.nombre]));

  function habilidades(r, tipo) {
    const l = leer(r); const cu = Object.fromEntries(Object.entries(C.DISPARADORES).filter(([k]) => tipo === "trampa" ? k.startsWith("rival_") : k.startsWith("rival_") ? false : tipo === "hechizo" || tipo === "recurso" ? k === "al_entrar" : tipo === "reliquia" ? !["al_atacar", "al_morir"].includes(k) : true));
    return l.map((h, i) => {
      const q = `${r}.${i}`, ef = C.EFECTOS[h.efecto], c = { ...cu }; if (!c[h.cuando]) c[h.cuando] = C.DISPARADORES[h.cuando] + " (aquí no actúa)";
      const cont = h.cuando === "continua", efs = Object.fromEntries(Object.entries(C.EFECTOS).filter(([k]) => !cont || k === "potenciar").map(([k, v]) => [k, v.nombre]));
      return `<div class="hab"><p class="frase" data-frase="${q}">${esc(C.textoHabilidad(J, h))}</p><div class="dos">${elegir(q + ".cuando", "Cuándo", c)}${elegir(q + ".efecto", "Efecto", efs)}
        ${ef.obj.length && !cont ? elegir(q + ".objetivo", "Objetivo", Object.fromEntries(ef.obj.map(o => [o, C.OBJETIVOS[o][0].toUpperCase() + C.OBJETIVOS[o].slice(1)]))) : ""}${ef.carta ? elegir(q + ".carta", "Criatura invocada", { "": "Elige una", ...Object.fromEntries(J.cartas.filter(x => x.tipo === "criatura").map(x => [x.id, x.nombre])) }) : ""}
        ${ef.n ? num(q + ".n", "Cantidad", 1, 9999) : ""}${h.cuando === "activada" ? num(q + ".coste", "Coste de activación", 0, 20) : ""}</div>
        <details${h.si || h.faccion ? " open" : ""}><summary>Condición y facción</summary><div class="dos">${elegir(q + ".si", "Condición", C.CONDICIONES)}${h.si && h.si !== "mano_vacia" ? num(q + ".siN", h.si === "vida_baja" ? "Vida igual o menor a" : "Cuántas", 1, 9999) : ""}${h.si === "faccion" ? elegir(q + ".siFaccion", "Facción que cuenta", { "": "Elige una", ...facs() }) : ""}
        ${ef.obj.some(o => C.CRIATURAS.includes(o)) ? `<label class="c"><span>Solo afecta a</span><select id="${idc(q)}-faccion" data-c="${q}.faccion">${opciones({ "": "Cualquier facción", ...facs() }, h.faccion || "")}</select></label><label class="c"><span>Solo con fuerza máxima</span><input id="${idc(q)}-tope" data-c="${q}.tope" data-op="1" type="number" inputmode="numeric" min="0" max="9999" placeholder="Sin límite" value="${h.tope ?? ""}"></label>` : ""}</div></details>
        <div>${bot("quitar", "Quitar habilidad", `data-r="${r}" data-i="${i}"`, "malo")}</div></div>`;
    }).join("") + (l.length < 4 ? `<div>${bot("masHab", "Añadir habilidad", `data-r="${r}"`)}</div>` : "");
  }

  /* --- Vistas --- */
  const visibles = () => { const q = filtro.q.trim().toLowerCase(); return J.cartas.filter(c => (!q || (c.nombre + " " + c.habilidades.map(h => C.textoHabilidad(J, h)).join(" ")).toLowerCase().includes(q)) && (!filtro.tipo || c.tipo === filtro.tipo) && (!filtro.fac || c.faccion === filtro.fac)).sort((a, b) => a.coste - b.coste || a.nombre.localeCompare(b.nombre)); };
  const rejilla = () => visibles().map(c => `<button type="button" data-a="carta" data-id="${c.id}" aria-pressed="${c.id === sel}" aria-label="${esc(c.nombre)}"><canvas data-mini="${c.id}"></canvas></button>`).join("") || "<p>Ninguna carta coincide.</p>";
  function ficha() {
    const i = J.cartas.findIndex(c => c.id === sel), c = J.cartas[i]; if (!c) return "<p>Elige una carta o crea una nueva.</p>"; const r = "cartas." + i, cri = c.tipo === "criatura", R = J.reglas, act = R.combate === "activa", conCoste = !C.sinCoste(R) || (R.tributos && cri);
    return `<div class="fila volver">${bot("todas", "Todas las cartas")}${bot("otra", "Anterior", 'data-d="-1"')}${bot("otra", "Siguiente", 'data-d="1"')}</div>
      ${texto(r + ".nombre", "Nombre", 40)}<div class="dos">${elegir(r + ".tipo", "Tipo", C.TIPOS)}${elegir(r + ".faccion", "Facción", facs())}${elegir(r + ".rareza", "Rareza", C.RAREZAS)}</div>
      ${c.tipo === "recurso" ? "" : `<div class="dos" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${conCoste ? num(r + ".coste", C.sinCoste(R) ? "Nivel" : "Coste", 0, 20) : ""}${cri ? (act ? "" : num(r + ".fuerza", R.choque === "posicion" ? "Ataque" : "Fuerza", 0, 9999)) + (R.choque !== "comparacion" ? num(r + ".vida", R.choque === "posicion" ? "Defensa" : "Vida", 0, 9999) : "") : ""}${act && cri ? num(r + ".retirada", "Energías para retirarse", 0, 9) : ""}</div>`}
      ${cri ? `<div class="dos">${elegir(r + ".evolucionaDe", "Evoluciona de", { "": "Es básica", ...Object.fromEntries(J.cartas.filter(x => x.tipo === "criatura" && x !== c).map(x => [x.id, x.nombre])) })}${act ? elegir(r + ".debil", "Debilidad (daño doble)", { "": "Ninguna", ...facs() }) : ""}</div>` : ""}
      ${act && cri ? `<div class="c"><span>Ataques</span><div style="display:grid;gap:10px">${c.ataques.map((a, k) => { const q = `${r}.ataques.${k}`; return `<div class="hab"><div class="dos">${texto(q + ".nombre", "Nombre del ataque", 30)}${num(q + ".dano", "Daño", 0, 9999)}${num(q + ".coste", "Energías", 0, 12)}${num(q + ".propias", "De su facción", 0, 12)}</div>${a.hab ? `<p class="frase" data-frase="${q}.hab">${esc(C.textoHabilidad(J, a.hab))}</p><div class="dos">${elegir(q + ".hab.efecto", "Efecto extra", Object.fromEntries(Object.entries(C.EFECTOS).map(([x, v]) => [x, v.nombre])))}${C.EFECTOS[a.hab.efecto].obj.length ? elegir(q + ".hab.objetivo", "Objetivo", Object.fromEntries(C.EFECTOS[a.hab.efecto].obj.map(o => [o, C.OBJETIVOS[o]]))) : ""}${C.EFECTOS[a.hab.efecto].n ? num(q + ".hab.n", "Cantidad", 1, 9999) : ""}</div>` : ""}<div class="fila">${bot("efectoAtaque", a.hab ? "Quitar efecto extra" : "Añadir efecto extra", `data-r="${q}"`)}${bot("quitar", "Quitar ataque", `data-r="${r}.ataques" data-i="${k}"`, "malo")}</div></div>`; }).join("")}${c.ataques.length < 3 ? `<div>${bot("masAtaque", "Añadir ataque", `data-r="${r}.ataques"`)}</div>` : ""}</div></div>` : ""}
      ${c.pendiente ? `<div class="c"><span>Texto pendiente</span><p class="hab" style="white-space:pre-wrap">${esc(c.pendiente)}</p><small>El importador no pudo convertir esto en una regla, así que no tiene efecto al jugar. Añade habilidades abajo y márcalo como resuelto.</small><div class="fila">${bot("resuelto", "Marcar como resuelto", `data-r="${r}"`)}</div></div>` : ""}
      ${cri ? `<div class="c"><span>Palabras clave</span><div class="fichas">${J.palabras.map(p => bot("palabra", esc(p.nombre), `data-r="${r}" data-id="${p.id}" aria-pressed="${c.palabras.includes(p.id)}" title="${esc(C.REGLAS_PALABRA[p.regla])}"`)).join("") || "<small>Crea palabras clave en Reglas.</small>"}</div><small>${c.palabras.map(x => J.palabras.find(p => p.id === x)).filter(Boolean).map(p => `<b>${esc(p.nombre)}</b>: ${esc(p.regla ? C.REGLAS_PALABRA[p.regla] : p.habilidades.map(h => C.textoHabilidad(J, h)).join(" "))}`).join("<br>")}</small></div>` : ""}
      <div class="c"><span>Habilidades</span><div style="display:grid;gap:10px">${habilidades(r + ".habilidades", c.tipo)}</div></div>
      <div class="c"><span>Ilustración</span><div class="dos">${c.imagen ? "" : elegir(r + ".motivo", "Motivo", C.MOTIVOS)}<div class="fila" style="align-self:end">${c.imagen ? bot("sinImagen", "Quitar imagen", `data-r="${r}"`) : bot("variar", "Variar paisaje", `data-r="${r}"`)}${bot("subir", c.imagen ? "Cambiar imagen" : "Subir imagen")}</div></div>${c.imagen ? marca(r + ".completa", "La imagen ya es la carta completa") : ""}</div>
      ${area(r + ".ambiente", "Texto de ambiente", 160)}<div class="fila">${bot("duplicar", "Duplicar carta")}${bot("borrarCarta", "Eliminar carta", "", "malo")}</div>`;
  }
  const portada = j => { const v = j.cartas.filter(c => c.tipo === "criatura"), o = { epica: 0, rara: 1, comun: 2 }; return [...v].sort((a, b) => o[a.rareza] - o[b.rareza]).slice(0, 3); };
  let muestras = null;
  const V = {
    inicio: () => {
      const c = colDe(), p = K.progreso(J, c), f = portada(J); muestras ||= Object.fromEntries(Plantillas.filter(t => t.estilo).map(t => [t.id, t.crear()]));
      return `<div class="hero"><div class="heroT"><h2>${esc(J.nombre)}</h2>${J.descripcion ? `<p>${esc(J.descripcion)}</p>` : ""}<div class="fila">${bot("yaJugar", "Jugar ahora", "", "fuerte gran")}${bot("enLinea", "Jugar en línea", "", "gran")}</div><div class="fila sec">${bot("guia", "Cómo se juega")}${bot("ir", c.sobres ? `Abrir ${c.sobres === 1 ? "un sobre" : c.sobres + " sobres"}` : "Mi colección", 'data-v="sobres"')}</div></div><div class="abanico n${f.length}" aria-hidden="true">${f.map(x => `<canvas data-mini="${x.id}"></canvas>`).join("")}</div></div>
        <div class="pag"><section><h2>Elige un juego</h2><div class="juegos">${Plantillas.filter(t => t.estilo).map(t => `<button type="button" data-a="base" data-id="${t.id}" ${J.id === "base_" + t.id ? 'aria-current="true"' : ""} style="--m:${muestras[t.id].tema.mesa}"><canvas data-muestra="${t.id}"></canvas><span><b>${t.nombre}</b><small>Estilo ${t.estilo}. ${t.texto}</small></span></button>`).join("")}</div></section>
        <section><h2>Haz el tuyo</h2><p>Sube tus reglas y tu lista de cartas, o cambia las de este juego. Lo que crees se juega aquí mismo, contra la IA o en línea.</p><div class="fila">${bot("importarTodo", "Subir reglas y cartas", "", "fuerte")}${bot("ir", "Editar este juego", 'data-v="cartas"')}</div></section>
        <section><h2>Tu colección</h2><p>${p.tengo} de ${p.total} cartas. ${c.ganadas ? `${c.ganadas} ${c.ganadas === 1 ? "partida ganada" : "partidas ganadas"}.` : "Gana partidas para conseguir sobres."}</p><progress max="${p.total || 1}" value="${p.tengo}" aria-label="Cartas conseguidas"></progress></section></div>`;
    },
    sobres: () => {
      const c = colDe(), p = K.progreso(J, c), l = [...K.deSobre(J)].sort((a, b) => !!c.cartas[b.id] - !!c.cartas[a.id] || a.nombre.localeCompare(b.nombre));
      const abierto = sobre && sobre.id === J.id ? `<div class="sobre">${sobre.ids.map((id, i) => { const x = J.cartas.find(q => q.id === id); return x ? `<button type="button" class="vuelta${sobre.vistas.has(i) ? " va" : ""} ${x.rareza}" data-a="voltear" data-i="${i}" aria-label="${sobre.vistas.has(i) ? esc(x.nombre) : "Carta " + (i + 1) + ", tócala para verla"}"><span><canvas data-dorso="1"></canvas><canvas data-mini="${id}"></canvas></span><small>${sobre.vistas.has(i) ? (sobre.nuevas.has(i) ? "Nueva" : `Tienes ${c.cartas[id]}`) : "&nbsp;"}</small></button>` : ""; }).join("")}</div>` : "";
      const listo = !abierto || sobre.vistas.size === sobre.ids.length;
      return `<div class="pag"><section><h2>Sobres</h2>${abierto}<p>${c.sobres ? `Tienes ${c.sobres} ${c.sobres === 1 ? "sobre" : "sobres"} de ${K.TAM} cartas, con una rara o épica asegurada.` : "No te quedan sobres. Recibes uno por cada victoria y otro cada día que vuelves."}</p><div class="fila">${listo ? bot("abrirSobre", abierto ? "Abrir otro" : "Abrir sobre", c.sobres ? "" : "disabled", "fuerte") : bot("voltearTodo", "Ver todas", "", "fuerte")}${c.sobres ? "" : bot("yaJugar", "Jugar para ganar uno", "", "fuerte")}</div></section>
        <section><h2>Colección</h2><p>${p.tengo} de ${p.total} cartas de ${esc(J.nombre)}. Se guarda en este navegador. Para armar mazos puedes usar todas, las tengas o no.</p><progress max="${p.total || 1}" value="${p.tengo}" aria-label="Cartas conseguidas"></progress><div class="rej col">${l.map(x => c.cartas[x.id] ? `<button type="button" data-a="verCarta" data-id="${x.id}" aria-label="${esc(x.nombre)}, tienes ${c.cartas[x.id]}"><canvas data-mini="${x.id}"></canvas><small>×${c.cartas[x.id]}</small></button>` : `<div class="falta"><canvas data-dorso="1"></canvas><small>${esc(x.nombre)}</small></div>`).join("")}</div></section></div>`;
    },
    cartas: () => `<div class="mesaEd${editando ? " ed" : ""}"><div class="indice"><div class="fila">${bot("nuevaCarta", "Nueva carta", "", "fuerte")}${bot("importarLista", "Importar lista")}<small id="cuenta">${J.cartas.length} cartas</small></div><input id="b-q" type="search" placeholder="Buscar por nombre o efecto" aria-label="Buscar carta" value="${esc(filtro.q)}"><div class="dos" style="grid-template-columns:1fr 1fr;gap:8px"><select id="b-tipo" aria-label="Tipo">${opciones({ "": "Todo tipo", ...C.TIPOS }, filtro.tipo)}</select><select id="b-fac" aria-label="Facción">${opciones({ "": "Toda facción", ...facs() }, filtro.fac)}</select></div><div class="rej" id="rejilla">${rejilla()}</div></div><div class="foco" id="foco"></div><div class="ficha">${ficha()}</div></div>`,
    reglas: () => { const r = J.reglas; return `<div class="pag"><section><h2>Cómo se gana</h2>${radio("reglas.vida", "Vida del jugador", { puntos: ["Puntos de vida", "Cada jugador tiene un marcador. Al llegar a cero pierde."], mazo: ["El mazo es la vida", "El daño bota cartas del mazo. Pierde quien lo vacía."], premios: ["Premios", "Tomas uno por cada criatura rival que derrotas. Gana quien los toma todos."] })}<div class="dos">${r.vida === "premios" ? num("reglas.premios", "Premios", 1, 12) : ""}${r.vida === "puntos" ? num("reglas.puntosVida", "Puntos de vida", 1, 20000) : ""}${num("reglas.limiteTurnos", "Límite de turnos", 10, 300, "Después es empate")}${r.vida === "puntos" ? elegir("reglas.sinCartas", "Si no puede robar", { dano: "Recibe daño creciente", pierde: "Pierde la partida" }) : ""}</div></section>
      <section><h2>Recurso</h2>${radio("reglas.recurso", "Cómo se paga", { automatico: ["Crece solo", "Cada turno tienes uno más, hasta el máximo."], cartas: ["Cartas de recurso", "Bajas una por turno desde la mano."], unidas: ["Unidas a criaturas", "Cada turno unes una energía y con ellas pagas los ataques."], ninguno: ["Sin coste", "Las cartas se juegan gratis."] })}<div class="dos">${r.recurso === "ninguno" ? "" : texto("reglas.nombreRecurso", "Nombre del recurso", 24)}${C.sinCoste(r) ? "" : num("reglas.recursoInicial", "Al empezar", 0, 10) + num("reglas.recursoMaximo", "Máximo", 1, 20)}${num("reglas.invocaciones", "Criaturas por turno", 0, 5, "0 es sin límite")}</div>${marca("reglas.tributos", "Los niveles altos piden tributos: uno desde 5, dos desde 7")}</section>
      <section><h2>Combate</h2>${radio("reglas.combate", "Quién decide los choques", { directo: ["Ataque directo", "Cada atacante elige su objetivo."], bloqueo: ["Con bloqueo", "Atacas al jugador y el rival decide quién bloquea."], activa: ["Activa y banca", "Solo pelea la criatura activa, con sus propios ataques."] })}${r.combate === "activa" ? "" : radio("reglas.choque", "Qué pasa al chocar", { dano: ["Fuerza contra vida", "Ambas se hacen daño a la vez."], comparacion: ["Gana la más fuerte", "La de menor fuerza muere. Con empate mueren ambas."], posicion: ["Ataque o defensa", "Cada criatura está en una posición. La diferencia entre ataques daña al dueño de la perdedora."] })}${r.combate === "directo" ? elegir("reglas.directo", "Atacar al jugador", { siempre: "Siempre se puede", sin_criaturas: "Solo si no tiene criaturas" }) : ""}${r.combate === "activa" ? "" : marca("reglas.excedente", "La diferencia daña siempre al jugador defensor")}${r.choque === "dano" ? marca("reglas.danoPersiste", "Las heridas duran entre turnos") : ""}${marca("reglas.primeroAtaca", "Quien empieza puede atacar en su primer turno")}<div class="dos">${num("reglas.maxMesa", r.combate === "activa" ? "Activa y banca, en total" : "Criaturas por lado", 1, 7)}</div></section>
      <section><h2>Mazo y mano</h2><div class="dos">${num("reglas.tamanoMazo", "Cartas por mazo", 10, 100)}${num("reglas.copias", "Copias por carta", 1, 10)}${num("reglas.manoInicial", "Mano inicial", 1, 10)}${num("reglas.limiteMano", "Límite de mano", 1, 12)}${num("reglas.robo", "Robo por turno", 0, 5)}${num("reglas.extraSegundo", "Cartas extra del segundo", 0, 5, "Compensa no empezar")}</div>${marca("reglas.primeroRoba", "Quien empieza roba en su primer turno")}</section>
      <section><h2>Fases del turno</h2><p>Ocurren en este orden. Puedes repetirlas, por ejemplo con dos fases principales.</p><div>${J.fases.map((f, i) => `<div class="fase"><label class="c"><small>${C.FASES[f.tipo].nombre}: ${C.FASES[f.tipo].ayuda}</small><input id="f-fases-${i}-nombre" data-c="fases.${i}.nombre" maxlength="24" value="${esc(f.nombre)}"></label><div class="fila">${bot("fase", "Subir", `data-i="${i}" data-d="-1" ${i ? "" : "disabled"}`)}${bot("fase", "Bajar", `data-i="${i}" data-d="1" ${i < J.fases.length - 1 ? "" : "disabled"}`)}${bot("quitar", "Quitar", `data-r="fases" data-i="${i}"`, "malo")}</div></div>`).join("")}</div><div class="fila">${Object.entries(C.FASES).map(([k, f]) => bot("masFase", "Añadir " + f.nombre.toLowerCase(), `data-t="${k}"`)).join("")}</div></section>
      <section><h2>Palabras clave</h2><p>Dales el nombre de tu mundo. Cada una puede tener una regla, habilidades o ambas.</p>${J.palabras.map((p, i) => `<details class="hab"><summary>${esc(p.nombre)}</summary><div class="dos">${texto(`palabras.${i}.nombre`, "Nombre", 30)}${elegir(`palabras.${i}.regla`, "Regla", C.REGLAS_PALABRA)}</div>${habilidades(`palabras.${i}.habilidades`, "criatura")}<div>${bot("quitar", "Quitar palabra", `data-r="palabras" data-i="${i}"`, "malo")}</div></details>`).join("")}<div>${bot("masPalabra", "Añadir palabra clave")}</div></section>
      <section><h2>Facciones</h2><div>${J.facciones.map((f, i) => `<div class="fac"><input type="color" id="f-facciones-${i}-color" data-c="facciones.${i}.color" value="${f.color}" aria-label="Color de ${esc(f.nombre)}"><input id="f-facciones-${i}-nombre" data-c="facciones.${i}.nombre" maxlength="30" value="${esc(f.nombre)}" aria-label="Nombre de la facción">${bot("quitar", "Quitar", `data-r="facciones" data-i="${i}" ${J.facciones.length < 2 ? "disabled" : ""}`, "malo")}</div>`).join("")}</div><div>${J.facciones.length < 12 ? bot("masFaccion", "Añadir facción") : ""}</div></section></div>`; },
    mazos: () => {
      const m = J.mazos.find(x => x.id === mazoSel) || J.mazos[0]; mazoSel = m?.id; const i = J.mazos.indexOf(m), cab = `<div class="fila">${J.mazos.map(x => bot("mazo", esc(x.nombre), `data-id="${x.id}" aria-pressed="${x === m}"`, x === m ? "fuerte" : "")).join("")}${bot("masMazo", "Nuevo mazo")}</div>`;
      if (!m) return `<div class="pag"><section><h2>Mazos</h2><p>Todavía no hay ninguno. Necesitas al menos uno para jugar.</p>${cab}</section></div>`;
      const n = Object.values(m.cartas).reduce((a, b) => a + b, 0), cv = Array(8).fill(0); for (const c of J.cartas) if (c.tipo !== "recurso") cv[Math.min(7, c.coste)] += m.cartas[c.id] || 0; const mx = Math.max(1, ...cv), er = C.validarMazo(J, m), l = [...J.cartas].sort((a, b) => a.coste - b.coste || a.nombre.localeCompare(b.nombre));
      return `<div class="pag"><section>${cab}<div class="dos" style="align-items:end">${texto(`mazos.${i}.nombre`, "Nombre del mazo", 40)}<div class="fila">${bot("completar", "Completar solo")}${bot("vaciar", "Vaciar")}${bot("quitar", "Eliminar", `data-r="mazos" data-i="${i}"`, "malo")}</div></div><h2>${n} de ${J.reglas.tamanoMazo} cartas</h2>${er.length ? `<ul class="prob">${er.map(e => `<li>El mazo ${esc(e)}.</li>`).join("")}</ul>` : ""}<div class="curva" role="img" aria-label="Cartas por coste: ${cv.map((x, k) => `${k}: ${x}`).join(", ")}">${cv.map((x, k) => `<div>${x || ""}<i style="height:${x / mx * 74}%"></i>${k === 7 ? "7+" : k}</div>`).join("")}</div><small>Cartas por coste, sin contar recursos</small></section>
        <section><div>${l.map(c => { const k = m.cartas[c.id] || 0; return `<div class="car"><canvas class="mini" data-mini="${c.id}"></canvas><div><b>${esc(c.nombre)}</b><small>${c.tipo === "recurso" ? "Recurso" : `Cuesta ${c.coste} · ${C.TIPOS[c.tipo]}${c.tipo === "criatura" ? ` ${c.fuerza}${J.reglas.choque === "dano" ? "/" + c.vida : ""}` : ""}`}</small></div><div class="paso" style="grid-template-columns:44px 30px 44px;align-items:center">${bot("copia", "−", `data-id="${c.id}" data-d="-1" aria-label="Quitar ${esc(c.nombre)}" ${k ? "" : "disabled"}`)}<b style="text-align:center">${k}</b>${bot("copia", "+", `data-id="${c.id}" data-d="1" aria-label="Añadir ${esc(c.nombre)}" ${k < C.copiasDe(J, c) ? "" : "disabled"}`)}</div></div>`; }).join("")}</div></section></div>`;
    },
    jugar: () => {
      const o = Object.fromEntries(J.mazos.map((m, i) => [i, m.nombre])), no = impide(); prep.a = Math.min(prep.a, Math.max(0, J.mazos.length - 1)); prep.b = Math.min(prep.b, Math.max(0, J.mazos.length - 1));
      const ops = (k, t, x) => `<fieldset class="op"><legend>${t}</legend>${Object.entries(x).map(([v, [n, d]]) => `<label><input type="radio" name="j-${k}" id="j-${k}-${v}" data-j="${k}" value="${v}"${prep[k] === v ? " checked" : ""}><b>${n}</b>${d ? `<small>${d}</small>` : ""}</label>`).join("")}</fieldset>`;
      const nA = prep.modo === "ia" || prep.modo === "linea" ? "Tu mazo" : prep.modo === "dos" ? "Mazo del jugador 1" : "Mazo de la IA 1", nB = prep.modo === "ia" ? "Mazo de la IA" : prep.modo === "dos" ? "Mazo del jugador 2" : "Mazo de la IA 2";
      const enL = prep.modo === "linea";
      return `<div class="pag"><section><h2>Jugar</h2>${ops("modo", "Modo", { ia: ["Contra la IA", ""], dos: ["Dos personas", "En el mismo dispositivo, por turnos."], linea: ["Otra persona en línea", "Cada quien en su navegador."], ver: ["IA contra IA", "Para mirar cómo se juega."] })}<div class="dos"><label class="c"><span>${nA}</span><select id="j-a" data-j="a">${opciones(o, prep.a)}</select></label>${enL ? "" : `<label class="c"><span>${nB}</span><select id="j-b" data-j="b">${opciones(o, prep.b)}</select></label>`}<label class="c"><span>Empieza</span><select id="j-empieza" data-j="empieza">${opciones({ azar: "Al azar", 0: "El primero", 1: "El segundo" }, prep.empieza)}</select></label></div>${no.length ? `<ul class="prob">${no.map(e => `<li class="g">${esc(e)}</li>`).join("")}</ul>` : ""}${enL ? panelRed(no.length) : `<div>${bot("jugar", "Empezar partida", no.length ? "disabled" : "", "fuerte")}</div>`}</section>
        <section><h2>Laboratorio de equilibrio</h2><p>La IA juega 200 partidas entre los dos mazos elegidos y mide qué pesa demasiado.</p><div>${lab?.va ? bot("parar", "Detener") : bot("simular", "Simular 200 partidas", no.length ? "disabled" : "")}</div><div id="lab">${informe()}</div></section></div>`;
    },
    juego: () => { const p = C.revisar(J); return `<div class="pag"><section><h2>Tu juego</h2><div class="dos">${texto("nombre", "Nombre", 50)}</div>${area("descripcion", "Descripción", 300)}<div class="fila">${[["mesa", "Mesa"], ["borde", "Acento"], ["dorso", "Dorso"]].map(([k, t]) => `<label class="t"><input type="color" id="f-tema-${k}" data-c="tema.${k}" value="${J.tema[k]}"> ${t}</label>`).join("")}</div></section>
      <section><h2>${p.length ? `${p.length} ${p.length === 1 ? "cosa" : "cosas"} por revisar` : "Listo para jugar"}</h2>${p.length ? `<ul class="prob">${p.sort((a, b) => b.grave - a.grave).slice(0, 30).map(x => `<li class="${x.grave ? "g" : ""}"><b>${esc(x.donde)}</b>: ${esc(x.msg)}</li>`).join("")}${p.length > 30 ? `<li>Y ${p.length - 30} más.</li>` : ""}</ul>` : `<p>${J.cartas.length} cartas, ${J.mazos.length} mazos y ninguna regla contradictoria.</p>`}</section>
      <section><h2>Compartir y respaldar</h2><p>El archivo JSON contiene todo el juego, imágenes incluidas.</p><div class="fila">${bot("exportar", "Exportar archivo", "", "fuerte")}${bot("copiar", "Copiar JSON")}${bot("importar", "Importar juego")}</div></section>
      <section><h2>Proyectos en este navegador</h2><div id="proyectos"><p>Cargando.</p></div></section><section><h2>Crear otro juego</h2><p>Sube tus reglas y tu listado de cartas, o parte de un juego que ya funciona.</p><div>${bot("importarTodo", "Subir reglas y cartas", "", "fuerte")}</div><div class="op">${Plantillas.map(t => `<button type="button" data-a="plantilla" data-id="${t.id}" style="text-align:left;padding:12px 14px"><b>${t.nombre}</b><small>${t.estilo ? `<b>Estilo ${t.estilo}.</b> ` : ""}${t.texto}</small></button>`).join("")}</div></section></div>`; },
  };
  /* --- En línea --- */
  function panelRed(mal) {
    if (red?.paso === "espera") return `<div class="hab"><h3>${esc(red.titulo)}</h3>${red.codigo ? `<label class="c"><span>${esc(red.pide)}</span><textarea id="red-cod" readonly rows="${red.codigo.length > 20 ? 3 : 1}" ${red.codigo.length > 20 ? "" : 'style="font-size:34px;font-weight:800;text-align:center;letter-spacing:.12em"'}>${esc(red.codigo)}</textarea></label><div class="fila">${bot("redCopiar", "Copiar código", "", "fuerte")}</div>` : ""}${red.vuelta ? `<label class="c"><span>Pega aquí el código que te devuelve</span><textarea id="red-vuelta" rows="3"></textarea></label><div class="fila">${bot("redAceptar", "Conectar", "", "fuerte")}</div>` : ""}${red.msg ? `<p role="status">${esc(red.msg)}</p>` : ""}<div>${bot("redCancelar", "Cancelar")}</div></div>`;
    if (red?.paso === "mazo") return `<div class="hab"><h3>Conectado a «${esc(red.juego.nombre)}»</h3><p>${esc(red.juego.descripcion)}</p><label class="c"><span>Tu mazo</span><select id="red-mazo">${opciones(Object.fromEntries(red.mazos.map((m, i) => [i, m.nombre])), 0)}</select></label><div class="fila">${bot("redListo", "Listo para jugar", "", "fuerte")}${bot("redCancelar", "Salir")}</div></div>`;
    if (!cap.room && (window.claude?.use || !Red.hayDirecto())) return `<p>El juego en línea no está disponible en esta vista. ${window.claude?.use ? "Necesitas haber iniciado sesión en claude.ai." : "Este navegador no permite conexiones directas."}</p>`;
    return `${red?.error ? `<ul class="prob"><li class="g">${esc(red.error)}</li></ul>` : ""}<div class="dos"><div class="hab"><h3>Crear sala</h3><p>Juegan con tu juego y tus cartas. La otra persona no necesita tenerlos.</p><div>${bot("redCrear", "Crear sala", mal ? "disabled" : "", "fuerte")}</div></div><div class="hab"><h3>Unirme</h3><label class="c"><span>Código de invitación</span><input id="red-unir" autocomplete="off" autocapitalize="none" spellcheck="false"></label><div>${bot("redUnir", "Unirme", "", "fuerte")}</div></div></div><small>${cap.room ? "La otra persona abre esta misma página con su cuenta de Claude. Debes haberla compartido con ella con permiso de colaborador." : "La conexión es directa entre los dos navegadores: se copia un código de ida y otro de vuelta."}</small>`;
  }
  const redPinta = x => { red = { ...red, ...x }; if (vista === "jugar" && !partida) pintar(); };
  const redFalla = e => { if (red?.enlace) red.enlace.cerrar(); red = { error: e?.message || "No se pudo conectar." }; if (vista === "jugar" && !partida) pintar(); };
  function redCortar() { const x = red; red = null; if (x?.abort) x.abort.abort(); if (x?.pc) x.pc.cerrar(); if (x?.enlace) x.enlace.cerrar(); }
  function abrirMesa(op) { $("partida").hidden = false; $("vista").inert = document.querySelector("header").inert = true; if (lab) lab.va = false; partida = new Partida($("partida"), { alFinal: ["ia", "anfitrion", "invitado"].includes(op.modo) ? premio : null, ...op, salir }); window.partidaActual = partida; }
  function comoAnfitrion(en) {
    const j = C.normalizar(J), mio = j.mazos[+prep.a], buenos = j.mazos.filter(m => !C.validarMazo(j, m).length), us = new Set(buenos.flatMap(m => Object.keys(m.cartas)).map(i => j.cartas.find(c => c.id === i)?.imagen)), env = { ...j, mazos: buenos, imagenes: Object.fromEntries(Object.entries(j.imagenes).filter(([k]) => us.has(k))) };
    red = { paso: "espera", titulo: "Conectados", msg: "Enviando el juego. La otra persona está eligiendo mazo.", enlace: en }; pintar(); en.alCerrar = t => redFalla(new Error(t)); en.enviar({ t: "juego", juego: env });
    en.escuchar(async m => { if (m.t !== "listo" || partida) return; const suyo = buenos[m.mazo]; if (!suyo) return; await Arte.cargar(j); en.alRecibir = null; abrirMesa({ juego: j, modo: "anfitrion", mazos: [mio, suyo], empieza: prep.empieza === "azar" ? undefined : +prep.empieza, enlace: en }); });
  }
  function comoInvitado(en) {
    red = { paso: "espera", titulo: "Conectados", msg: "Recibiendo el juego", enlace: en }; pintar(); en.alCerrar = t => redFalla(new Error(t)); en.alProgreso = p => { const x = document.querySelector("#vista [role=status]"); if (x) x.textContent = `Recibiendo el juego: ${Math.round(p * 100)} %`; };
    en.escuchar(async m => { if (m.t !== "juego") return; let j; try { j = C.normalizar(m.juego); } catch (e) { return redFalla(e); } if (!j.mazos.length) return redFalla(new Error("El juego recibido no trae mazos.")); await Arte.cargar(j); en.alRecibir = null; redPinta({ paso: "mazo", juego: j, mazos: j.mazos }); });
  }
  async function redCrear() {
    try {
      if (cap.room) { const ab = new AbortController(); red = { abort: ab }; const en = await Red.sala(cap.room, Red.codigo(), true, c => redPinta({ paso: "espera", titulo: "Sala creada", pide: "Pásale este código", codigo: c, msg: "Esperando a que se una" }), ab.signal); return comoAnfitrion(en); }
      red = { paso: "espera", titulo: "Preparando la invitación" }; pintar(); const pc = await Red.invitar(); if (!red) return pc.cerrar(); redPinta({ titulo: "Invitación lista", pide: "1. Envíale este código", codigo: pc.codigo, vuelta: true, pc });
    } catch (e) { if (red) redFalla(e); }
  }
  async function redUnir() {
    const c = $("red-unir").value.trim(); if (!c) return nota("Escribe el código que te enviaron.");
    try {
      if (cap.room) { if (!/^[a-z0-9]{4,8}$/i.test(c)) return nota("El código son cinco letras o números."); const ab = new AbortController(); red = { paso: "espera", titulo: "Buscando la sala", abort: ab }; pintar(); return comoInvitado(await Red.sala(cap.room, c, false, null, ab.signal)); }
      const pc = await Red.responder(c); red = { paso: "espera", titulo: "Casi listo", pide: "Devuélvele este código", codigo: pc.codigo, msg: "Se conecta en cuanto lo pegue", pc }; pintar(); comoInvitado(await pc.conectado);
    } catch (e) { redFalla(e); }
  }

  /* --- Importar reglas y listas --- */
  async function leerArchivo(f, clase) {
    if (/\.xlsx$/i.test(f.name)) { if (clase === "reglas") throw new Error("Las reglas van en texto, PDF o JSON; el Excel es para las cartas."); return { filas: await Importar.xlsx(await f.arrayBuffer()) }; } if (/\.xls$/i.test(f.name)) throw new Error("Guarda el Excel como .xlsx o CSV.");
    if (/\.pdf$/i.test(f.name)) return { texto: await leerPdf(await f.arrayBuffer()) }; return { texto: await f.text() };
  }
  async function leerPdf(b) {
    const u = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/"; if (!window.pdfjsLib) await new Promise((si, no) => { const s = document.createElement("script"); s.src = u + "pdf.min.js"; s.onload = si; s.onerror = () => no(new Error("No se pudo cargar el lector de PDF. Copia el texto y pégalo.")); document.head.append(s); });
    pdfjsLib.GlobalWorkerOptions.workerSrc = u + "pdf.worker.min.js"; const d = await pdfjsLib.getDocument({ data: b }).promise, o = []; for (let i = 1; i <= Math.min(d.numPages, 60); i++) { const c = await (await d.getPage(i)).getTextContent(); o.push(c.items.map(x => x.str + (x.hasEOL ? "\n" : "")).join("")); } const t = o.join("\n").trim(); if (!t) throw new Error("Ese PDF son imágenes, no texto."); return t;
  }
  const pideReglas = t => `Eres el conversor de un motor de juegos de cartas. Lee el manual y devuelve SOLO líneas «clave: valor», sin explicación. Omite lo que el manual no diga. Claves y valores admitidos:
Estilo: Pokémon | Yu-Gi-Oh | Mitos y Leyendas | Magic | cero (elige el más parecido)
Nombre: texto
Vida: número, «mazo» si se pierde al vaciar el mazo, o «premios»
Premios, Mazo, Copias, Mano inicial, Límite de mano, Robo por turno, Cartas extra del segundo, Recurso inicial, Recurso máximo, Invocaciones por turno, Criaturas por lado, Límite de turnos: número
Recurso: automático | cartas | unidas | ninguno
Nombre del recurso: texto
Combate: directo | bloqueo | activa
Choque: daño | comparación | posición
Ataque al jugador: siempre | sin criaturas
Excedente, Tributos, Primero ataca, Primero roba: sí | no
Sin cartas: pierde | daño
Fases: Nombre (tipo), … con tipo enderezar, robar, principal, combate o final
Facciones: lista separada por comas
Palabras clave: Nombre = regla, … con regla prisa, esquiva, guardián, barrera, drenar, letal, arrollar o inmune
Lo que sea importante y no quepa en estas claves, ponlo al final en líneas que empiecen por «No soportado:».

MANUAL:
${t.slice(0, 60000)}`;
  const pideCartas = t => `Convierte este listado de cartas a CSV con coma y comillas dobles. Devuelve SOLO el CSV. Primera fila: nombre,tipo,coste,fuerza,vida,raza,habilidad,palabras,descripcion,ataques,evoluciona de,debilidad,copias
tipo: Aliado, Talismán, Tótem, Trampa u Oro (criatura, hechizo, permanente, trampa, recurso). ataques: «Nombre coste daño; …» solo si la carta los trae.
habilidad: solo lo expresable como disparador:efecto(n[,objetivo]) separado por «;». Disparadores: al_entrar, al_atacar, al_morir, inicio_turno, fin_turno, activada(coste), continua, rival_ataca, rival_invoca. Efectos: ${Object.keys(C.EFECTOS).filter(x => x !== "invocar").join(", ")}. Objetivos: ${Object.keys(C.OBJETIVOS).join(", ")}.
Si una frase no se puede expresar con exactitud, añádela literal como otra parte separada por «;». No inventes cartas ni efectos.

LISTADO:
${t.slice(0, 40000)}`;
  const FMT = `<details><summary>Qué formato usar</summary><div style="display:grid;gap:10px"><p><b>Cartas:</b> Excel (.xlsx) o CSV con una fila de títulos. Solo «nombre» es obligatoria; también entiende tipo, coste o nivel, fuerza o ataque, vida, defensa o PS, raza o elemento, habilidad, descripción, rareza, ataques, evoluciona de, debilidad, copias y mazo.</p><p><b>Habilidades:</b> frases como «Cuando entra en juego, roba 2 cartas.» o código como <code>al_entrar:robar(2)</code>. Lo que el motor no sepa ejecutar queda anotado en la carta.</p></div></details>`;
  function importador(solo) {
    const zona = (k, t, ay, ej) => `<div class="c"><span>${t}</span><small>${ay}</small><textarea id="i-${k}" rows="5" aria-label="${t}"></textarea><div class="fila"><label class="arch">Elegir archivo<input type="file" id="i-${k}-a" accept="${k === "reglas" ? ".txt,.md,.json,.pdf" : ".xlsx,.csv,.tsv,.txt,.pdf"}"></label><button type="button" data-i="${ej}">Ver ejemplo</button>${cap.sample ? `<button type="button" data-i="ia-${k}">Convertir con Claude</button>` : ""}</div><small id="i-${k}-n"></small></div>`;
    dialogo(`<h2>${solo ? "Importar lista de cartas" : "Crear desde tus reglas y cartas"}</h2>${solo ? "" : `<label class="c"><span>Estilo de base</span><select id="i-base">${opciones(Object.fromEntries(Plantillas.map(t => [t.id, t.estilo ? `${t.estilo[0].toUpperCase() + t.estilo.slice(1)}` : t.nombre])), "mitos")}</select><small>Lo que tus reglas no digan se toma de aquí.</small></label>${zona("reglas", "Reglas", `Una por línea, como «Vida: 8000» o «Mazo: 40».${cap.sample ? " También puedes subir el manual y pulsar «Convertir con Claude»." : ""}`, "ej-reglas")}`}
      ${zona("cartas", solo ? "Listado" : "Listado de cartas", "Excel, CSV o texto pegado.", "ej-cartas")}${FMT}<div class="c"><span>Imágenes de las cartas (opcional)</span><small>Elige todas a la vez. Se asignan por nombre: el del archivo debe coincidir con la carta o con la columna «archivo».</small><div class="fila"><label class="arch">Elegir imágenes<input type="file" id="i-img" accept="image/*" multiple></label></div><label class="t"><input type="checkbox" id="i-comp"> <span>Las imágenes ya son la carta completa, con marco y texto</span></label><small id="i-img-n"></small></div><fieldset class="op"><legend>Cartas que ya existen</legend><label><input type="radio" name="i-modo" value="agregar"${solo ? " checked" : ""}><b>Añadir</b><small>Conserva las actuales y actualiza las del mismo nombre.</small></label><label><input type="radio" name="i-modo" value="reemplazar"${solo ? "" : " checked"}><b>Reemplazar</b><small>Usa solo las de tu listado.</small></label></fieldset>
      <p id="i-e" class="malo" role="alert"></p><div class="fila"><button class="fuerte" value="si">${solo ? "Importar" : "Crear juego"}</button><button value="no">Cancelar</button></div>`, d => {
      (async () => {
        const err = d.querySelector("#i-e"); err.textContent = "";
        try {
          const modo = d.querySelector("[name=i-modo]:checked").value, inf = []; let j = J;
          if (!solo) { const x = Importar.reglas(d.querySelector("#i-reglas").value, d.querySelector("#i-base").value); j = x.juego; inf.push(...x.informe); }
          const t = d.querySelector("#i-cartas").value.trim(), filas = t ? Importar.csv(t) : null; let R = null; if (filas) { R = Importar.cartas(j, filas, modo); j = R.juego; inf.push(...R.informe); } else if (solo) throw new Error("Elige un archivo o pega el listado.");
          for (const m of j.mazos) if (!solo && C.validarMazo(j, m).length) { const c = C.completarMazo(j, { ...m, cartas: R && modo === "reemplazar" && !R.informe.some(x => x.startsWith("Se armaron")) ? m.cartas : {} }); m.cartas = c.cartas; }
          const ims = [...d.querySelector("#i-img").files]; if (ims.length && R) {
            const em = Object.entries(Importar.emparejar(R.archivos, ims.map(f => f.name))), comp = d.querySelector("#i-comp").checked; let n = 0, mal = 0; j = { ...j, imagenes: { ...j.imagenes } };
            for (const [id, k] of em) { err.textContent = `Preparando imágenes: ${++n} de ${em.length}`; const c = j.cartas.find(c => c.id === id); if (!c) continue; try { const u = await reducir(ims[k], em.length > 60 ? 360 : 540), q = C.id("i"); j.imagenes[q] = u; c.imagen = q; c.completa = comp; } catch { mal++; } }
            err.textContent = ""; inf.unshift(`${em.length - mal} imágenes asignadas${ims.length > em.length ? `; ${ims.length - new Set(em.map(e => e[1])).size} no coinciden con ninguna carta` : ""}${mal ? `; ${mal} no se pudieron leer` : ""}.`);
          }
          await Arte.cargar(j); d.close(); if (solo) { cambiar(() => { }); J = j; mazoSel = null; editando = false; pintar(); } else { vista = "juego"; await abrir(j); }
          resumen(R, inf);
        } catch (e) { err.textContent = e.message; err.scrollIntoView({ block: "center" }); }
      })(); return false;
    });
    const d = $("dialogo"), an = (k, t) => { d.querySelector(`#i-${k}-n`).textContent = t; };
    for (const k of ["reglas", "cartas"]) { const a = d.querySelector(`#i-${k}-a`); if (a) a.onchange = async () => { const f = a.files[0]; if (!f) return; an(k, "Leyendo " + f.name); try { const x = await leerArchivo(f, k); d.querySelector("#i-" + k).value = x.filas ? x.filas.map(r => r.map(c => /[\t"\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c).join("\t")).join("\n") : x.texto; an(k, `${f.name}${x.filas ? `: ${x.filas.length - 1} filas` : ""}`); } catch (e) { an(k, e.message); } a.value = ""; }; }
    d.querySelectorAll("[data-i]").forEach(b => b.onclick = async () => {
      const k = b.dataset.i.split("-")[1], ta = d.querySelector("#i-" + k); if (b.dataset.i.startsWith("ej")) { if (ta.value.trim() && ta.value !== Importar.REGLAS_EJEMPLO && ta.value !== Importar.CARTAS_EJEMPLO) return an(k, "Borra el texto actual para ver el ejemplo."); ta.value = k === "reglas" ? Importar.REGLAS_EJEMPLO : Importar.CARTAS_EJEMPLO; if (k === "reglas") d.querySelector("#i-base").value = "arcano"; return; }
      const t = ta.value.trim(); if (!t) return an(k, "Primero pega el texto o elige un archivo."); b.disabled = true; an(k, "Claude está leyendo");
      try { const r = await cap.sample(k === "reglas" ? pideReglas(t) : pideCartas(t), { onText: x => an(k, `Convirtiendo: ${x.text.length} caracteres`) }); ta.value = r.text.replace(/^```\w*\n?|```$/gm, "").trim(); an(k, (r.truncated ? "La respuesta se cortó: importa por partes. " : "") + ((k === "reglas" ? t.length > 60000 : t.length > 40000) ? "El texto era muy largo y se leyó solo el principio. " : "") + "Revisa el resultado antes de crear."); } catch (e) { an(k, "Claude no pudo convertirlo: " + (e.message || e.code)); } b.disabled = false;
    });
  }
  function resumen(R, inf) { dialogo(`<h2>${R ? `${R.total} ${R.total === 1 ? "carta importada" : "cartas importadas"}` : "Juego creado"}</h2>${R ? `<p>${R.nuevas} nuevas y ${R.act} actualizadas. ${R.conHab} tienen habilidades o palabras clave que el motor ejecuta.</p>` : ""}${inf.length ? `<ul class="prob">${inf.slice(0, 40).map(x => `<li>${esc(x)}</li>`).join("")}</ul>${inf.length > 40 ? `<p>Y ${inf.length - 40} avisos más.</p>` : ""}` : "<p>Todo se entendió.</p>"}<div class="fila"><button class="fuerte" value="jugar">Ir a jugar</button><button value="no">Revisar</button></div>`, () => { vista = "jugar"; pintar(); }); }
  /* Gira las cartas sin repintar la página, para que se vea la animación. */
  function voltea(l) { l = l.filter(i => !sobre.vistas.has(i)); l.forEach((i, n) => { sobre.vistas.add(i); setTimeout(() => document.querySelector(`.vuelta[data-i="${i}"]`)?.classList.add("va"), n * 130); }); if (sobre.vistas.size === sobre.ids.length) setTimeout(() => vista === "sobres" && !partida && pintar(), 700 + l.length * 130); }
  const impide = () => { const e = C.revisar(J).filter(p => p.grave).map(p => `${p.donde}: ${p.msg}`); if (!J.mazos.length) e.push("Crea al menos un mazo."); for (const i of new Set(prep.modo === "linea" ? [+prep.a] : [+prep.a, +prep.b])) { const m = J.mazos[i]; if (m) for (const x of C.validarMazo(J, m)) e.push(`El mazo ${m.nombre} ${x}.`); } return e; };

  /* --- Pintado --- */
  let previa = null, lienzoP = null, giro = { x: 0, y: 0, act: false }, ver = 0;
  const obs = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { obs.unobserve(e.target); mini(e.target); } }, { rootMargin: "200px" });
  const mini = cv => { if (cv.dataset.dorso) return Arte.dorso(cv, J); if (cv.dataset.muestra) { const j = muestras[cv.dataset.muestra]; return Arte.dibujar(cv, j, portada(j)[0], { escala: .6 }); } const c = J.cartas.find(x => x.id === cv.dataset.mini); if (c) Arte.dibujar(cv, J, c, { escala: .6 }); };
  const minis = () => document.querySelectorAll("[data-mini],[data-dorso],[data-muestra]").forEach(c => obs.observe(c));
  function tema() {
    const s = document.documentElement.style, lum = c => { const [r, g, b] = Arte.hex(c).map(v => (v /= 255) <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
    s.setProperty("--mesa", J.tema.mesa); s.setProperty("--borde", J.tema.borde); s.setProperty("--sm", lum(J.tema.mesa) > .2 ? "#14191a" : "#fff"); s.setProperty("--sb", lum(J.tema.borde) > .2 ? "#1b1a17" : "#fff"); $("titulo").textContent = J.nombre || "Taller TCG";
  }
  function pintar() {
    const f = document.activeElement?.id, st = $("vista").scrollTop, ab = [...document.querySelectorAll("#vista details")].map(d => d.open), mismo = $("vista").dataset.v === vista, colF = document.querySelector(".ficha")?.scrollTop, colI = document.querySelector(".indice")?.scrollTop;
    if (!J.cartas.some(c => c.id === sel)) sel = (J.cartas.find(c => c.tipo === "criatura" && c.rareza === "epica") || J.cartas.find(c => c.tipo === "criatura") || J.cartas[0])?.id || null;
    const ed = CREAR.includes(vista); if (ed) crear = vista; tema(); $("nav").innerHTML = ["inicio", "jugar", "sobres", "mazos", "crear"].map(k => bot("ir", VISTAS[k] || "Crear", `data-v="${k === "crear" ? crear : k}" ${k === vista || (k === "crear" && ed) ? 'aria-current="page"' : ""}`)).join("");
    document.querySelector(".hist").hidden = !ed && vista !== "mazos"; $("sub").hidden = !ed; $("sub").innerHTML = CREAR.map(k => bot("ir", VISTAS[k], `data-v="${k}" ${k === vista ? 'aria-current="page"' : ""}`)).join("");
    $("vista").innerHTML = V[vista](); $("vista").dataset.v = vista; $("vista").scrollTop = mismo ? st : 0;
    if (mismo) { const d = document.querySelectorAll("#vista details"); if (d.length === ab.length) d.forEach((x, i) => x.open = ab[i] || x.open); const a = document.querySelector(".ficha"), b = document.querySelector(".indice"); if (a) a.scrollTop = colF; if (b) b.scrollTop = colI; }
    if (f && f !== "vista") $(f)?.focus({ preventScroll: true });
    minis(); botones(); if (vista === "cartas") ponerPrevia(); if (vista === "juego") proyectos();
  }
  function ponerPrevia() {
    const foco = $("foco"); if (!foco) return;
    if (!lienzoP) {
      lienzoP = document.createElement("canvas"); lienzoP.setAttribute("aria-label", "Vista 3D de la carta. Arrastra para girarla.");
      try { previa = new Escena(lienzoP, { vista: "carta", luz: [-1.5, 2], alRestaurar: () => mostrar(), antes: t => { const c = previa.cartas.get("p"); if (!c) return; if (!giro.act) { giro.x *= .94; giro.y *= .94; } c.d.ry = giro.x + Math.sin(t * .8) * .22; c.d.rx = giro.y + Math.cos(t * .6) * .1; previa.op.luz = [-1.5 + Math.sin(t * .8) * 2, 2]; } }); }
      catch { previa = null; }
      let o = null; lienzoP.onpointerdown = e => { o = [e.clientX, e.clientY, giro.x, giro.y]; giro.act = true; try { lienzoP.setPointerCapture(e.pointerId); } catch { } }; lienzoP.onpointermove = e => { if (o) { giro.x = o[2] + (e.clientX - o[0]) * .012; giro.y = Math.max(-1, Math.min(1, o[3] + (e.clientY - o[1]) * .008)); } }; lienzoP.onpointerup = lienzoP.onpointercancel = () => { o = null; giro.act = false; giro.x = Math.atan2(Math.sin(giro.x), Math.cos(giro.x)); };
    }
    foco.replaceChildren(lienzoP); mostrar();
  }
  function mostrar() {
    const c = J.cartas.find(x => x.id === sel); if (!lienzoP) return;
    if (!previa) { if (c) { Arte.dibujar(lienzoP, J, c, { escala: 2 }); lienzoP.style.objectFit = "contain"; } return; }
    if (!c) return previa.cartas.clear(); const a = "c" + ++ver, k = previa.cartas.get("p"), tex = previa.textura(a, cv => Arte.dibujar(cv, J, c, { escala: 2 })), dorso = previa.textura("d" + JSON.stringify(J.tema) + J.nombre[0], cv => Arte.dorso(cv, J));
    previa.poner("p", { tex, dorso, foil: { comun: 0, rara: .45, epica: 1 }[c.rareza], s: 1, x: 0, y: 0, z: 0, orden: 60, desde: { ry: 1.4, s: .8 } }); for (const [q, t] of previa.tex) if (t !== tex && t !== dorso) { previa.gl.deleteTexture(t); previa.tex.delete(q); } void k;
  }
  /* Tras escribir en un campo: refresca lo que depende sin perder el foco. */
  let rp = 0; const refrescar = r => { cancelAnimationFrame(rp); rp = requestAnimationFrame(() => { if (r.startsWith("tema") || r === "nombre") tema(); document.querySelectorAll("[data-frase]").forEach(p => { const h = leer(p.dataset.frase); if (h) p.textContent = C.textoHabilidad(J, h); }); if (vista === "cartas") { mostrar(); const m = document.querySelector(`[data-mini="${sel}"]`); if (m) mini(m); } }); };

  /* --- Laboratorio --- */
  function informe() {
    if (!lab || !lab.n) return ""; const { n, g, prim, tur, car } = lab, pc = x => Math.round(x * 100), mar = Math.round(98 / Math.sqrt(n)), dec = g[0] + g[1], a = dec ? pc(g[0] / dec) : 50, me = [...tur].sort((x, y) => x - y)[tur.length >> 1];
    const l = Object.entries(car).filter(([, v]) => v[1] >= n * .15).map(([k, v]) => [J.cartas.find(c => c.id === k), v[0] / v[1]]).filter(x => x[0]).sort((x, y) => y[1] - x[1]), ver = l.length > 10 ? [...l.slice(0, 5), ...l.slice(-5)] : l;
    const dif = Math.abs(a - 50), jui = lab.va ? "Simulando" : dif <= mar ? "Los mazos están parejos" : `${esc(lab.nom[a > 50 ? 0 : 1])} gana de más`;
    return `<div style="display:grid;gap:16px">${lab.va ? `<progress max="200" value="${n}"></progress>` : ""}<h3>${jui}</h3><div class="barra"><div style="width:${Math.min(82, Math.max(18, a))}%">${a} %</div><div>${100 - a} %</div></div><div class="fila" style="justify-content:space-between"><span>${esc(lab.nom[0])}</span><span>${esc(lab.nom[1])}</span></div><div class="cif"><div><b>${n}</b>partidas, margen ±${mar} puntos</div><div><b>${dec ? pc(prim / dec) : 0} %</b>gana quien empieza</div><div><b>${me}</b>turnos de mediana</div><div><b>${g[2]}</b>empates</div></div>
      ${ver.length && !lab.va ? `<h3>Victorias cuando se juega cada carta</h3><p>Las cinco más altas y las cinco más bajas. Muy por encima de 50 % sugiere una carta demasiado barata; las caras salen altas también porque aparecen en partidas largas.</p><div class="rend">${ver.map(([c, v]) => `<span>${esc(c.nombre)}</span><span><i style="width:${v * 100}%"></i></span><span>${pc(v)} %</span>`).join("")}</div>` : ""}</div>`;
  }
  function simular() {
    const j = C.normalizar(J), a = j.mazos[+prep.a], b = j.mazos[+prep.b], L = lab = { va: true, n: 0, g: [0, 0, 0], prim: 0, tur: [], car: {}, nom: [a.nombre, b.nombre] }; pintar(); let P = null, us = null;
    const paso = () => {
      if (lab !== L || !L.va) return; const t = performance.now();
      try {
        while (performance.now() - t < 24 && L.n < 200) {
          if (!P) { P = Motor.crear(j, a, b, { empieza: L.n % 2 }); us = [new Set(), new Set()]; }
          const x = IA.elegir(P), d = Motor.decide(P); if (x.t === "jugar") us[d].add(Motor.buscar(P, x.uid).i.c); const e = Motor.aplicar(P, x); if (e) throw new Error(e); P.E.ev.length = P.E.log.length = 0;
          const G = P.E.ganador; if (G !== null) { L.n++; L.g[G < 0 ? 2 : G]++; L.tur.push(P.E.turno); if (G >= 0) { if (G === P.E.primero) L.prim++; us.forEach((s, k) => s.forEach(c => { const v = L.car[c] ||= [0, 0]; v[1]++; if (k === G) v[0]++; })); } P = null; }
        }
      } catch (e) { L.va = false; nota("La simulación se detuvo: " + e.message); }
      if (L.n >= 200) L.va = false; if (vista === "jugar") { if (L.va) $("lab").innerHTML = informe(); else pintar(); } if (L.va) setTimeout(paso, 0);
    }; setTimeout(paso, 0);
  }

  /* --- Proyectos y archivos --- */
  async function abrir(j, ok) { if (reloj) await guardar(); J = C.normalizar(j); atras = []; alante = []; sel = mazoSel = lab = null; prep.a = 0; prep.b = 1; filtro = { q: "", tipo: "", fac: "" }; await Arte.cargar(J); luego(); pintar(); if (ok) nota(ok); }
  async function proyectos() { let l = []; try { l = await tx("readonly", s => s.getAll()); } catch { } const d = $("proyectos"); if (!d) return; d.innerHTML = l.sort((a, b) => b.fecha - a.fecha).map(p => `<div class="fase"><div><b>${esc(p.nombre)}</b><br><small>${new Date(p.fecha).toLocaleString("es")}</small></div><div class="fila">${p.id === J.id ? "<small>Abierto</small>" : bot("abrir", "Abrir", `data-id="${esc(p.id)}"`) + bot("borrarProy", "Eliminar", `data-id="${esc(p.id)}" data-n="${esc(p.nombre)}"`, "malo")}</div></div>`).join("") || "<p>Aún no hay ninguno guardado.</p>"; }
  const json = () => JSON.stringify(podar(C.normalizar(J)), null, 1);
  async function exportar() {
    const n = (J.nombre.normalize("NFD").replace(/[^\w ]/g, "").trim().replace(/ +/g, "_") || "juego").toLowerCase() + ".json", b = new Blob([json()], { type: "application/json" });
    if (window.claude?.use) { const d = await Promise.race([window.claude.use("downloads"), new Promise(f => setTimeout(f, 6000, null))]); if (!d) return nota("Aquí no se puede descargar. Usa «Copiar JSON»."); try { await d.save({ filename: n, data: b }); nota("Archivo exportado"); } catch { nota("No se guardó el archivo."); } return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function dialogo(h, f) { const d = $("dialogo"); d.innerHTML = `<form method="dialog">${h}</form>`; d.onclose = () => { d.onclose = null; }; d.querySelector("form").onsubmit = e => { e.preventDefault(); if (e.submitter?.value === "no" || f(d) !== false) d.close(); }; d.showModal(); d.scrollTop = 0; }
  const confirmar = (t, b, f) => dialogo(`<h2>${esc(t)}</h2><div class="fila"><button class="fuerte" value="si">${b}</button><button value="no">Cancelar</button></div>`, () => { f(); });
  function importar() {
    dialogo(`<h2>Importar juego</h2><p>Se abre como un proyecto nuevo. El actual queda guardado.</p><label class="c"><span>Archivo JSON</span><input type="file" id="imp-a" accept=".json,application/json"></label><label class="c"><span>O pega el contenido</span><textarea id="imp-t" rows="4"></textarea></label><p id="imp-e" class="malo" role="alert"></p><div class="fila"><button class="fuerte" value="si">Importar</button><button value="no">Cancelar</button></div>`, d => {
      (async () => { try { const f = d.querySelector("#imp-a").files[0], t = f ? await f.text() : d.querySelector("#imp-t").value; if (!t.trim()) throw new Error("Elige un archivo o pega el contenido."); let o; try { o = JSON.parse(t); } catch { throw new Error("El contenido no es JSON válido."); } if (!Array.isArray(o?.cartas) || !o.reglas) throw new Error("Ese archivo no es un juego de este creador: faltan «cartas» o «reglas»."); const j = C.normalizar(o); j.id = C.id("j"); d.close(); await abrir(j, "Juego importado"); } catch (e) { d.querySelector("#imp-e").textContent = e.message; } })(); return false;
    });
  }
  async function reducir(f, ancho) { const u = URL.createObjectURL(f); try { const m = new Image(); m.src = u; await m.decode(); const e = Math.min(1, ancho / m.width, ancho * 1.4 / m.height), cv = document.createElement("canvas"); cv.width = Math.max(1, m.width * e); cv.height = Math.max(1, m.height * e); const x = cv.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(m, 0, 0, cv.width, cv.height); return cv.toDataURL("image/jpeg", .82); } finally { URL.revokeObjectURL(u); } }
  function subir() {
    const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; const id = sel;
    i.onchange = async () => { const f = i.files[0]; if (!f) return; try { const k = C.id("i"), d = await reducir(f, 640); await Arte.cargar({ imagenes: { [k]: d } }); estructura(j => { const c = j.cartas.find(c => c.id === id); if (c) { j.imagenes[k] = d; c.imagen = k; } }); } catch { nota("No se pudo leer esa imagen."); } }; i.click();
  }

  /* --- Acciones --- */
  const A = {
    yaJugar: () => { prep.modo = "ia"; prep.empieza = "azar"; if (impide().length) { vista = "jugar"; return pintar(); } A.jugar(); },
    enLinea: () => { prep.modo = "linea"; vista = "jugar"; pintar(); },
    guia: () => dialogo(`<h2>Cómo se juega</h2>${K.guia(J).map(s => `<h3>${esc(s.t)}</h3>${(s.p || []).map(p => `<p>${esc(p)}</p>`).join("")}${s.l ? `<dl class="gl">${s.l.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl>` : ""}`).join("")}<div class="fila"><button class="fuerte" value="si">Jugar ahora</button><button value="no">Cerrar</button></div>`, () => { setTimeout(() => A.yaJugar()); }),
    base: async d => { const id = "base_" + d.id; if (J.id === id) return $("vista").scrollTo({ top: 0, behavior: "smooth" }); let p = null; try { p = await tx("readonly", s => s.get(id)); } catch { } await abrir(p ? p.juego : { ...Plantillas.find(t => t.id === d.id).crear(), id }); $("vista").scrollTop = 0; },
    abrirSobre: () => { const c = colDe(); if (!c.sobres) return; const ids = K.abrirSobre(J); if (!ids.length) return nota("Este juego aún no tiene cartas para los sobres."); c.sobres--; const tenia = { ...c.cartas }, nuevas = new Set(); ids.forEach((x, i) => { if (!tenia[x]) { nuevas.add(i); tenia[x] = 1; } }); K.sumar(c, ids); colGuarda(); sobre = { id: J.id, ids, nuevas, vistas: new Set() }; pintar(); $("vista").scrollTop = 0; },
    voltear: d => { const i = +d.i; if (sobre.vistas.has(i)) return A.verCarta({ id: sobre.ids[i] }); voltea([i]); }, voltearTodo: () => voltea(sobre.ids.map((_, i) => i)),
    verCarta: d => { const c = J.cartas.find(x => x.id === d.id); dialogo(`<canvas id="v-c" role="img" aria-label="${esc(c.nombre)}" style="width:min(100%,300px);justify-self:center;border-radius:14px"></canvas><h3>${esc(c.nombre)}</h3>${c.habilidades.map(h => `<p>${esc(C.textoHabilidad(J, h))}</p>`).join("")}<div class="fila"><button value="no">Cerrar</button></div>`, () => { }); Arte.dibujar($("v-c"), J, c); },
    ir: d => { if (d.v === "cartas" && vista === "cartas") editando = false; vista = d.v; pintar(); }, carta: d => { sel = d.id; editando = true; pintar(); const f = document.querySelector(".ficha"); if (f) f.scrollTop = 0; $("vista").scrollTop = 0; }, todas: () => { editando = false; pintar(); },
    otra: d => { const l = visibles(), i = l.findIndex(c => c.id === sel); if (l.length) sel = l[(i + +d.d + l.length) % l.length].id; pintar(); },
    paso: d => { const i = $(idc(d.r)), v0 = leer(d.r), sal = v0 >= 1000 ? 100 : v0 >= 100 || (v0 >= 20 && +i.max > 999) ? 10 : 1, v = Math.min(+i.max, Math.max(+i.min, v0 + +d.d * sal)); if (v === leer(d.r)) return; cambiar(() => escribir(d.r, v), d.r); i.value = v; refrescar(d.r); },
    nuevaCarta: () => { const id = C.id("c"); sel = id; editando = true; filtro = { q: "", tipo: "", fac: "" }; estructura(j => j.cartas.push({ id, nombre: "Carta nueva", tipo: "criatura", coste: 2, fuerza: 2, vida: 2, faccion: j.facciones[0].id, semilla: Math.floor(Math.random() * 9e5), motivo: Object.keys(C.MOTIVOS)[Math.floor(Math.random() * Object.keys(C.MOTIVOS).length)] })); const n = document.querySelector(".ficha input"); if (n) { n.focus({ preventScroll: true }); n.select(); } },
    duplicar: () => { const id = C.id("c"), c = J.cartas.find(c => c.id === sel); sel = id; estructura(j => j.cartas.push({ ...structuredClone(c), id, nombre: (c.nombre + " (copia)").slice(0, 40) })); nota("Carta duplicada"); },
    borrarCarta: () => { const id = sel; editando = false; estructura(j => j.cartas = j.cartas.filter(c => c.id !== id)); nota("Carta eliminada. Puedes deshacerlo."); },
    palabra: d => estructura(() => { const c = leer(d.r); c.palabras = c.palabras.includes(d.id) ? c.palabras.filter(x => x !== d.id) : [...c.palabras, d.id]; }),
    masHab: d => estructura(() => leer(d.r).push({ cuando: "al_entrar", efecto: "robar", n: 1 })), quitar: d => estructura(() => leer(d.r).splice(+d.i, 1)),
    variar: d => { cambiar(() => leer(d.r).semilla = Math.floor(Math.random() * 9e5)); refrescar(d.r); }, sinImagen: d => estructura(() => leer(d.r).imagen = ""), subir,
    fase: d => estructura(j => { const [f] = j.fases.splice(+d.i, 1); j.fases.splice(+d.i + +d.d, 0, f); }), masFase: d => estructura(j => { const f = { tipo: d.t, nombre: C.FASES[d.t].nombre }, k = j.fases.findIndex(x => x.tipo === "final"); j.fases.splice(k < 0 || d.t === "final" ? j.fases.length : k, 0, f); }),
    masPalabra: () => { estructura(j => j.palabras.push({ nombre: "Palabra nueva", regla: "", habilidades: [] })); const l = document.querySelectorAll("#vista details.hab"); const u = [...l].filter(x => x.querySelector('[data-r="palabras"]')).pop(); if (u) { u.open = true; u.querySelector("input").focus(); } },
    masFaccion: () => estructura(j => j.facciones.push({ nombre: "Facción nueva", color: "#4f7f8c" })),
    mazo: d => { mazoSel = d.id; pintar(); }, masMazo: () => { const id = C.id("m"); mazoSel = id; estructura(j => j.mazos.push({ id, nombre: "Mazo " + (j.mazos.length + 1), cartas: {} })); },
    copia: d => estructura(j => { const m = j.mazos.find(m => m.id === mazoSel); m.cartas[d.id] = Math.max(0, (m.cartas[d.id] || 0) + +d.d); }),
    completar: () => estructura(j => { const i = j.mazos.findIndex(m => m.id === mazoSel); j.mazos[i] = C.completarMazo(j, j.mazos[i]); }), vaciar: () => estructura(j => j.mazos.find(m => m.id === mazoSel).cartas = {}),
    jugar: async () => { if (impide().length) return; const j = C.normalizar(J); await Arte.cargar(j); abrirMesa({ juego: j, modo: prep.modo, mazos: [j.mazos[+prep.a], j.mazos[+prep.b]], empieza: prep.empieza === "azar" ? undefined : +prep.empieza }); },
    importarLista: () => importador(true), importarTodo: () => importador(false), redCrear, redUnir, redCancelar: () => { redCortar(); pintar(); },
    redCopiar: async () => { try { await navigator.clipboard.writeText(red.codigo); nota("Código copiado"); } catch { $("red-cod").select(); nota("Selecciona el texto y cópialo."); } },
    redAceptar: async () => { try { const f = red.pc.aceptar($("red-vuelta").value); redPinta({ vuelta: false, msg: "Conectando" }); comoAnfitrion(await f); } catch (e) { redFalla(e); } },
    redListo: () => { const i = +$("red-mazo").value, en = red.enlace; abrirMesa({ juego: red.juego, modo: "invitado", mazos: [], enlace: en }); en.enviar({ t: "listo", mazo: i }); },
    masAtaque: d => estructura(() => leer(d.r).push({ nombre: "Golpe", coste: 1, propias: 0, dano: 20 })), efectoAtaque: d => estructura(() => { const a = leer(d.r); a.hab = a.hab ? null : { cuando: "al_atacar", efecto: "robar", n: 1 }; }), resuelto: d => estructura(() => leer(d.r).pendiente = ""),
    simular, parar: () => { if (lab) lab.va = false; pintar(); }, exportar, importar,
    copiar: async () => { try { await navigator.clipboard.writeText(json()); nota("JSON copiado"); } catch { nota("El navegador no permitió copiar."); } },
    plantilla: d => abrir({ ...Plantillas.find(t => t.id === d.id).crear(), id: C.id("j") }, "Juego nuevo creado"), abrir: async d => { try { const p = await tx("readonly", s => s.get(d.id)); await abrir(p.juego); } catch { nota("No se pudo abrir ese proyecto."); } },
    borrarProy: d => confirmar(`¿Eliminar «${d.n}»? No se puede deshacer.`, "Eliminar", async () => { try { await tx("readwrite", s => s.delete(d.id)); } catch { } try { localStorage.removeItem("taller-col-" + d.id); } catch { } proyectos(); }),
  };
  function salir() { partida.cerrar(); partida = null; if (red) redCortar(); $("partida").hidden = true; $("vista").inert = document.querySelector("header").inert = false; if (["jugar", "inicio", "sobres"].includes(vista)) pintar(); }
  document.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) A[b.dataset.a](b.dataset); });
  $("deshacer").onclick = () => mover(atras, alante); $("rehacer").onclick = () => mover(alante, atras);
  addEventListener("keydown", e => { if (partida || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z" || /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) return; e.preventDefault(); e.shiftKey ? mover(alante, atras) : mover(atras, alante); });
  $("vista").addEventListener("input", e => {
    const t = e.target, r = t.dataset.c; if (t.id === "b-q") { filtro.q = t.value; $("rejilla").innerHTML = rejilla(); return minis(); }
    if (!r || t.tagName === "SELECT" || /radio|checkbox/.test(t.type)) return; if (t.type === "number") { if (t.dataset.op && t.value === "") { cambiar(() => escribir(r, undefined), r); return refrescar(r); } const v = Number(t.value); if (t.value === "" || !Number.isInteger(v) || v < +t.min || v > +t.max) return; cambiar(() => escribir(r, v), r); } else cambiar(() => escribir(r, t.value), r); refrescar(r);
  });
  $("vista").addEventListener("change", e => {
    const t = e.target, r = t.dataset.c; if (t.id === "b-tipo" || t.id === "b-fac") { filtro[t.id.slice(2)] = t.value; $("rejilla").innerHTML = rejilla(); return minis(); }
    if (t.dataset.j) { prep[t.dataset.j] = t.value; return pintar(); }
    if (!r) return; if (t.type === "number") { t.value = leer(r) ?? ""; return; } if (t.tagName === "SELECT" || t.type === "radio") estructura(() => escribir(r, t.value)); else if (t.type === "checkbox") estructura(() => escribir(r, t.checked));
  });

  /* --- Arranque --- */
  async function iniciar(d) {
    let j = null; try { if (d?.juego) j = C.normalizar(d.juego); } catch { }
    if (j) { vista = Object.hasOwn(VISTAS, d.vista) ? d.vista : vista; sel = d.sel; mazoSel = d.mazo; } else { try { const id = localStorage.getItem("taller-ultimo"), p = id && await tx("readonly", s => s.get(id)); if (p) j = C.normalizar(p.juego); } catch { } }
    if (!j) { j = Plantillas[0].crear(); j.id = "base_" + Plantillas[0].id; sel = "caleuche"; }
    J = j; const letras = ['600 30px "Grenze Gotisch"', '500 20px Grenze', '700 20px Grenze', 'italic 500 20px Grenze'];
    await Arte.cargar(J); pintar(); Promise.allSettled(letras.map(l => document.fonts.load(l, "aáñ"))).then(() => { if (vista === "cartas") mostrar(); minis(); });
  }
  const hot = window.claude?.hot; if (hot?.snapshot) hot.snapshot(() => ({ juego: podar(J), vista, sel, mazo: mazoSel }));
  if (hot?.ready) hot.ready(iniciar); else iniciar(hot?.data ?? {});
}
