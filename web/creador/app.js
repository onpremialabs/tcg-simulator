"use strict";
{
  const C = Catalogo, $ = i => document.getElementById(i), esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const copia = j => { const { imagenes, ...r } = j; return { ...structuredClone(r), imagenes: { ...imagenes } }; };
  let J, vista = "inicio", sel = null, mazoSel = null, editando = true, filtro = { q: "", tipo: "", fac: "", ed: "" }, atras = [], alante = [], ultimo = {}, partida = null, lab = null, guardable = true;
  let cuantos = 1, red = null, edSobre = "", rival = "", sobreArte = Math.floor(Math.random() * 1e6);
  const prep = { modo: "ia", a: 0, b: 1, empieza: "azar" };
  const VISTAS = { portada: "Elegir juego", inicio: "Inicio", jugar: "Jugar", coleccion: "Colección", sobres: "Sobres", mazos: "Mazos", cartas: "Cartas", reglas: "Reglas", juego: "Juego" }, CREAR = ["cartas", "reglas", "juego"], K = Coleccion, L = Logros, PRECIO_SOBRE = 10000, PRECIO_MAZO = 50000;
  let col = null, sobre = null, crear = "cartas";

  /* Capacidades de claude.ai; fuera de allí quedan en null y la página funciona igual. */
  const cap = {}; for (const n of ["room", "sample"]) if (window.claude?.use) window.claude.use(n).then(x => { cap[n] = x; if (n === "room" && vista === "jugar" && !red) pintar(); }).catch(() => { });

  /* --- Guardado: IndexedDB del navegador --- */
  const bd = () => new Promise((si, no) => { const r = indexedDB.open("taller-tcg", 1); r.onupgradeneeded = () => r.result.createObjectStore("juegos", { keyPath: "id" }); r.onsuccess = () => si(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error("bloqueada")); });
  const tx = async (modo, f) => { const d = await bd(); try { return await new Promise((si, no) => { const t = d.transaction("juegos", modo), r = f(t.objectStore("juegos")); t.oncomplete = () => si(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
  let reloj = 0;
  const podar = j => { const u = new Set([...j.cartas.map(c => c.imagen), j.tema.reverso, ...(j.tema.sobres || []).map(s => s.k)]); return { ...j, imagenes: Object.fromEntries(Object.entries(j.imagenes).filter(([k]) => u.has(k))) }; };
  async function guardar() { clearTimeout(reloj); reloj = 0; const j = podar(J); try { await tx("readwrite", s => s.put({ id: j.id, nombre: j.nombre, fecha: Date.now(), juego: j })); try { localStorage.setItem("taller-ultimo", j.id); } catch { } if (!guardable) { guardable = true; } programarRespaldo(); } catch { if (guardable) { guardable = false; nota("Este navegador no deja guardar aquí. Exporta el juego para no perderlo."); } } }
  const luego = () => { clearTimeout(reloj); reloj = setTimeout(guardar, 500); };
  addEventListener("pagehide", () => reloj && guardar()); document.addEventListener("visibilitychange", () => document.hidden && reloj && guardar());

  /* --- Colección de este navegador, una por juego --- */
  const hoy = () => new Date().toLocaleDateString("sv"), memoria = {};
  function colDe() { if (col?.id === J.id) return col; let o = memoria[J.id]; try { o = JSON.parse(localStorage.getItem("taller-col-" + J.id)) || o; } catch { } col = { id: J.id, ...K.leer(o, hoy()) }; col.jugador ||= C.id("j"); colGuarda(); return col; }
  function colGuarda() { const { id, ...o } = col; memoria[id] = o; try { localStorage.setItem("taller-col-" + id, JSON.stringify(o)); } catch { } programarRespaldo(); }
  /* Al terminar un combate. Las reglas de premios están en logros.js. rival: la ficha de la otra persona en una sala. */
  const esPokemon = () => J.id === "base_pokemon", deFabrica = id => /^base_(primera|pokemon)$/.test(id), miles = n => n.toLocaleString("es");
  const premio = (gano, rival) => {
    const c = colDe(), r = L.registrar(c, { gano, pokemon: esPokemon(), ediciones: eds(), rival }); colGuarda();
    const s = r.sobres.length ? ` y ${r.sobres.map(e => "un sobre de " + e).join(" y ")}` : "";
    return `${gano ? "Ganaste" : "Recibiste"} ${miles(r.monedas)} monedas${s}.${r.medalla ? ` Te llevas la medalla de «${r.medalla}».` : ""}${r.logros.map(l => ` Logro: ${L.nombre(l)} (${l.texto}).`).join("")}${r.sobres.length || r.logros.length ? " Está todo en «Colección»." : ""}`;
  };

  /* --- Respaldo del avance. En la app de Android se copia solo a la carpeta Descargas, que no se borra al desinstalar. --- */
  let relojR = 0;
  function programarRespaldo() { if (!window.AndroidRespaldo) return; clearTimeout(relojR); relojR = setTimeout(async () => { try { const t = await juntar(); if (t) window.AndroidRespaldo.guardar(t); } catch { } }, 1500); }
  const propios = m => m.mio || /^m_/.test(m.id);
  async function juntar() {
    const juegos = {};
    for (const k of Object.keys(localStorage)) {
      if (!k.startsWith("taller-col-")) continue; const id = k.slice(11); let c; try { c = K.leer(JSON.parse(localStorage.getItem(k))); } catch { continue; }
      let j = J.id === id ? J : null; if (!j) try { j = (await tx("readonly", s => s.get(id)))?.juego; } catch { }
      const mazos = (j?.mazos || []).filter(propios); if (Respaldo.conAvance(c) || mazos.length) juegos[id] = { col: c, mazos };
    }
    return Object.keys(juegos).length ? Respaldo.crear(juegos, Date.now()) : "";
  }
  async function descargarRespaldo() {
    const t = await juntar(); if (!t) return nota("Todavía no hay avance que respaldar.");
    if (window.AndroidRespaldo) return nota(window.AndroidRespaldo.guardar(t) ? "Respaldo guardado en la carpeta Descargas." : "No se pudo guardar el respaldo. Necesita Android 10 o posterior.");
    const n = "tcg-simulator-respaldo.json", b = new Blob([t], { type: "application/json" });
    if (window.claude?.use) { const d = await Promise.race([window.claude.use("downloads"), new Promise(f => setTimeout(f, 6000, null))]); if (!d) return nota("Aquí no se puede descargar."); try { await d.save({ filename: n, data: b }); nota("Respaldo guardado"); } catch { nota("No se guardó el archivo."); } return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function restaurarRespaldo() {
    const i = document.createElement("input"); i.type = "file";
    i.onchange = async () => {
      const f = i.files[0]; if (!f) return; let r; try { if (f.size > 5e6) throw new Error("El archivo es demasiado grande."); r = Respaldo.leer(await f.text()); } catch (e) { return nota(e.message); }
      confirmar(`¿Restaurar el respaldo${r.fecha ? " del " + new Date(r.fecha).toLocaleString("es") : ""}? Reemplaza las monedas, cartas y logros de este dispositivo.`, "Restaurar", async () => {
        for (const [id, x] of Object.entries(r.juegos)) {
          memoria[id] = x.col; try { localStorage.setItem("taller-col-" + id, JSON.stringify(x.col)); } catch { return nota("No se pudo restaurar: no hay espacio."); }
          let j = J.id === id ? J : null; if (!j) try { j = (await tx("readonly", s => s.get(id)))?.juego; } catch { }
          if (!j && deFabrica(id)) { j = Plantillas.find(t => "base_" + t.id === id).crear(); j.id = id; }
          if (!j) continue; j.mazos = [...j.mazos.filter(m => !x.mazos.some(n => n.id === m.id)), ...x.mazos];
          if (j === J) luego(); else try { await tx("readwrite", s => s.put({ id, nombre: j.nombre, fecha: Date.now(), juego: podar(j) })); } catch { }
        }
        col = null; programarRespaldo(); pintar(); nota("Avance restaurado");
      });
    };
    i.click();
  }

  /* Elección inicial, gratis y por única vez: un mazo preconstruido (sus cartas pasan a la colección) o crear uno desde una lista. */
  function inicioMazo() {
    const pre = J.mazos.map((m, i) => [i, m]).filter(([, m]) => !esMio(m) && !C.validarMazo(J, m).length);
    dialogo(`<h2>Elige tu mazo inicial</h2><p>Gratis, una sola vez. El mazo y sus cartas quedan en tu colección y luego lo puedes editar. Para tener más mazos después, tendrás que comprarlos.</p><select id="ini-mazo" aria-label="Mazo inicial">${opciones({ ...Object.fromEntries(pre.map(([i, m]) => [i, m.nombre])), lista: "Crear uno desde una lista de cartas…" })}</select><div class="fila"><button class="fuerte" value="si">Elegir</button><button value="no">Cancelar</button></div>`, d => {
      const v = d.querySelector("#ini-mazo").value;
      if (v === "lista") { d.close(); vista = "mazos"; pintar(); A.masMazo(); return false; }
      const m = J.mazos[+v], c = colDe(); if (m) { if (!c.mazos.includes(m.id)) c.mazos.push(m.id); K.sumar(c, cartasDeMazo(m)); c.inicio = true; mazoSel = m.id; colGuarda(); d.close(); nota(`«${m.nombre}» es tu mazo. Sus cartas están en tu colección.`); setTimeout(() => A.yaJugar()); } return false;
    });
  }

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
  const filaReverso = () => `<div class="fila" style="align-items:center"><canvas data-dorso="1" style="width:72px;height:auto;border-radius:6px" role="img" aria-label="Reverso actual"></canvas>${bot("subirReverso", J.tema.reverso ? "Cambiar reverso" : "Subir reverso")}${J.tema.reverso && !/^(pk|myl)_reverso$/.test(J.tema.reverso) ? bot("sinReverso", "Volver al original") : ""}</div>`;
  /* Mazos en un selector: primero los propios. */
  const esMio = m => m.mio || !!J.galeria && /^m_/.test(m.id);
  /* Un mazo es tuyo si lo creaste (mio) o lo compraste/elegiste (en col.mazos). Sus cartas, en forma de lista. */
  const tieneMazo = m => esMio(m) || colDe().mazos.includes(m.id);
  const cartasDeMazo = m => Object.entries(m.cartas || {}).flatMap(([id, k]) => Array.from({ length: k }, () => id));
  /* Lo que se confirmó con «Guardar mazo», para saber si hubo cambios después. */
  let guardado = ""; const huella = m => m.id + m.nombre + JSON.stringify(Object.entries(m.cartas).filter(([, n]) => n).sort());
  const misMazos = sel => { const l = J.mazos.filter(esMio); return `<section><h2>Mis mazos guardados</h2>${l.length ? `<select id="m-mio" aria-label="Mazo guardado">${opciones(Object.fromEntries(l.map(x => [x.id, `${x.nombre} (${Object.values(x.cartas).reduce((a, b) => a + b, 0)} de ${J.reglas.tamanoMazo})`])), sel?.id)}</select>` : "<p>Todavía no tienes mazos propios. Crea uno, o cambia uno del juego y se guardará como copia tuya.</p>"}<div class="fila">${l.length ? bot("editarGuardado", "Editar", "", "fuerte") : ""}${bot("masMazo", "Importar mazo desde .txt", 'data-m="lista"')}</div></section>`; };
  const opMazos = (l, v) => { const f = q => l.filter(([, m]) => esMio(m) === q).map(([k, m]) => `<option value="${esc(k)}"${String(k) === String(v) ? " selected" : ""}>${esc(m.nombre)}</option>`).join(""), a = f(true), b = f(false); return a && b ? `<optgroup label="Mis mazos">${a}</optgroup><optgroup label="Del juego">${b}</optgroup>` : a + b; };
  /* Mazos para la máquina: los del juego, otros que mezclan ediciones y, al final, los de quien juega. */
  const mezclas = () => { if (!J.galeria || eds().length < 2) return []; const n = {}; for (const c of J.cartas) if (c.tipo === "criatura" && !c.pendiente) n[c.faccion] = (n[c.faccion] || 0) + 1; return J.facciones.slice(1).filter(f => n[f.id] >= 12).map(f => ["x_" + f.id, f.nombre]); };
  const deMezcla = v => { const f = J.facciones.find(f => "x_" + f.id === v), m = f && C.completarMazo(J, { id: "x", nombre: f.nombre, cartas: {} }, [f.id]); return m && !C.validarMazo(J, m).length ? m : null; };
  /* La edición de un mazo: la que dice su nombre y, si no, la de la mayoría de sus cartas. */
  const edMazo = m => { const d = (/\(([^()]+)\)$/.exec(m.nombre) || [])[1]; if (eds().includes(d)) return d; const n = {}; for (const c of J.cartas) if (m.cartas[c.id]) n[c.edicion] = (n[c.edicion] || 0) + m.cartas[c.id]; return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || ""; };
  function opRivales(i, v, ed = "") {
    const buenos = J.mazos.map((m, q) => [q, m]).filter(([q, m]) => q !== i && !C.validarMazo(J, m).length && (!ed || esMio(m) || edMazo(m) === ed)), gr = (t, l) => l.length ? `<optgroup label="${t}">${l.map(([k, n]) => `<option value="${esc(k)}"${String(k) === String(v) ? " selected" : ""}>${esc(n)}</option>`).join("")}</optgroup>` : "", de = q => buenos.filter(([, m]) => esMio(m) === q).map(([k, m]) => [k, m.nombre]);
    return gr("Mazos de la máquina", [...de(false), ["azar", "Sorpresa: uno al azar"]]) + gr("Mezclan varias ediciones", mezclas()) + gr("Mis mazos", [...de(true), [i, "El mismo que uso yo"]]);
  }
  /* El mazo que se está armando. Los del juego no se tocan: al cambiarlos se guarda una copia propia. */
  function editable(j) {
    const m = j.mazos.find(m => m.id === mazoSel); if (!J.galeria || esMio(m)) return m;
    const c = { ...m, id: C.id("m"), nombre: ("Mi " + m.nombre).slice(0, 40), cartas: { ...m.cartas }, mio: true }; j.mazos.push(c); if (arriba.k) arriba.k = arriba.k.replace(mazoSel, c.id); mazoSel = c.id; nota(`Tus cambios se guardan en «${c.nombre}»`); return c;
  }
  const bot = (a, t, x = "", c = "") => `<button type="button" data-a="${a}" class="${c}" ${x}>${t}</button>`;
  const facs = () => Object.fromEntries(J.facciones.map(f => [f.id, f.nombre]));

  function habilidades(r, tipo) {
    const l = leer(r); const cu = Object.fromEntries(Object.entries(C.DISPARADORES).filter(([k]) => tipo === "trampa" ? k.startsWith("rival_") : k.startsWith("rival_") ? false : tipo === "hechizo" || tipo === "recurso" ? k === "al_entrar" : tipo === "reliquia" ? !["al_atacar", "al_morir", "al_bloquear", "al_ser_bloqueada", "sin_bloqueo", "al_danar"].includes(k) : true)); if (tipo === "hechizo") Object.assign(cu, { requisito: C.DISPARADORES.requisito, responder: C.DISPARADORES.responder });
    return l.map((h, i) => {
      const q = `${r}.${i}`, ef = C.EFECTOS[h.efecto], c = { ...cu }; if (!c[h.cuando]) c[h.cuando] = C.DISPARADORES[h.cuando] + " (aquí no actúa)";
      const cont = h.cuando === "continua", efs = Object.fromEntries(Object.entries(C.EFECTOS).filter(([k]) => !cont || C.CONTINUAS.includes(k)).filter(([k, v]) => k === h.efecto || !v.interno && !v.ops).map(([k, v]) => [k, v.nombre]));
      return `<div class="hab"><p class="frase" data-frase="${q}">${esc(C.textoHabilidad(J, h))}</p><div class="dos">${elegir(q + ".cuando", "Cuándo", c)}${elegir(q + ".efecto", "Efecto", efs)}
        ${ef.obj.length && (!cont || h.efecto !== "evadir") ? elegir(q + ".objetivo", "Objetivo", Object.fromEntries(ef.obj.filter(o => !cont || ["si_misma", "todas_propias", "todas_rivales", "todas", "propio", "rival", "ambos"].includes(o)).map(o => [o, C.OBJETIVOS[o][0].toUpperCase() + C.OBJETIVOS[o].slice(1)]))) : ""}${ef.regla ? elegir(q + ".regla", "Regla que da", Object.fromEntries(Object.entries(C.REGLAS_PALABRA).filter(([k]) => k && k !== "unica" && k !== "sin_limite"))) : ""}${ef.busca ? elegir(q + ".zona", "Dónde", C.ZONAS) + elegir(q + ".destino", "Va", C.DESTINOS) : ""}${ef.busca || ["recurso", "coste", "anular", "descartar"].includes(h.efecto) ? `<label class="c"><span>Clase de carta</span><select id="${idc(q)}-clase" data-c="${q}.clase">${opciones(Object.fromEntries([...Object.entries(C.CLASES).filter(([k]) => k === h.clase || !C.NO_CARTA.includes(k)), ["", "Cualquiera"]]), h.clase || "")}</select></label>` : ""}${["potenciar", "debilitar", "otorgar", "doblar", "silenciar"].includes(h.efecto) && !cont ? `<label class="c"><span>Duración</span><select id="${idc(q)}-dura" data-c="${q}.dura">${opciones(C.DURA, h.dura || 0)}</select></label>` : ""}${ef.carta ? elegir(q + ".carta", "Criatura invocada", { "": "Elige una", ...Object.fromEntries(J.cartas.filter(x => x.tipo === "criatura").map(x => [x.id, x.nombre])) }) : ""}
        ${ef.n ? num(q + ".n", "Cantidad", 1, 9999) : ""}${h.cuando === "activada" ? num(q + ".coste", "Coste de activación", 0, 20) : ""}</div>
        <details${h.si || h.faccion ? " open" : ""}><summary>Condición y facción</summary><div class="dos">${elegir(q + ".si", "Condición", C.CONDICIONES)}${h.si && h.si !== "mano_vacia" ? num(q + ".siN", h.si === "vida_baja" ? "Vida igual o menor a" : "Cuántas", 1, 9999) : ""}${h.si === "faccion" ? elegir(q + ".siFaccion", "Facción que cuenta", { "": "Elige una", ...facs() }) : ""}
        ${ef.busca || h.efecto === "evadir" || ef.obj.some(o => C.CRIATURAS.includes(o)) ? `<label class="c"><span>Solo afecta a</span><select id="${idc(q)}-faccion" data-c="${q}.faccion">${opciones({ "": "Cualquier facción", ...facs() }, h.faccion || "")}</select></label><label class="c"><span>Solo con fuerza máxima</span><input id="${idc(q)}-tope" data-c="${q}.tope" data-op="1" type="number" inputmode="numeric" min="0" max="9999" placeholder="Sin límite" value="${h.tope ?? ""}"></label>` : ""}</div></details>
        <div>${bot("quitar", "Quitar habilidad", `data-r="${r}" data-i="${i}"`, "malo")}</div></div>`;
    }).join("") + (l.length < 4 ? `<div>${bot("masHab", "Añadir habilidad", `data-r="${r}"`)}</div>` : "");
  }

  /* --- Vistas --- */
  /* Cartas que ya estaban en el mazo al abrirlo: se listan primero sin saltar al sumar copias. */
  let arriba = {}, tope = 60; const eds = () => K.ediciones(J), selEd = (id, v, todo) => eds().length > 1 ? `<select id="${id}" aria-label="Edición">${opciones({ ...(todo ? { "": todo } : {}), ...Object.fromEntries(eds().map(e => [e, e])) }, v)}</select>` : "";
  const tipos = () => Object.fromEntries(Object.keys(C.TIPOS).map(t => [t, C.nombreTipo(J, t)]));
  /* 1 básica, 2 primera evolución, 3 segunda. */
  const etapa = c => { let n = 1; for (let x = c; x && x.evolucionaDe && n < 3; n++) x = J.cartas.find(y => y.id === x.evolucionaDe); return n; };
  /* Filtros a la vista para armar mazos: por tipo de carta y, en juegos de energías, por tipo de energía y etapa. */
  const chip = (k, v, t, n, col) => `<button type="button" data-a="filtra" data-k="${k}" data-v="${esc(v)}" aria-pressed="${(filtro[k] || "") === v}">${col ? `<i style="background:${col}"></i>` : ""}${esc(t)}${n === undefined ? "" : ` <small>${n}</small>`}</button>`;
  /* Mitos y Leyendas: la rareza impresa. Los Oros corrientes no son Vasallos, son «Oro». */
  const conRareza = (c, r) => !r || c.rareza === r && !(r === "comun" && c.tipo === "recurso");
  const fichasRareza = () => K.mito(J) ? `<div class="fichas" role="group" aria-label="Rareza">${[["", "Toda rareza"], ["epica", "Reales"], ["rara", "Cortesanos"], ["comun", "Vasallos"]].map(([v, t]) => chip("rar", v, t, v ? J.cartas.filter(c => (!filtro.ed || c.edicion === filtro.ed) && (!filtro.tipo || c.tipo === filtro.tipo) && conRareza(c, v)).length : undefined)).join("")}</div>` : "";
  function filtrosMazo() {
    const cu = {}, ed = J.cartas.filter(c => !filtro.ed || c.edicion === filtro.ed); for (const c of ed) cu[c.tipo] = (cu[c.tipo] || 0) + 1;
    const ts = Object.entries(tipos()).filter(([k]) => J.cartas.some(c => c.tipo === k)), ene = C.sinCoste(J.reglas), poke = J.reglas.recurso === "unidas", una = !filtro.tipo || filtro.tipo === "criatura", evo = una && J.cartas.some(c => c.evolucionaDe);
    return `<div class="fichas" role="group" aria-label="Qué cartas ver">${chip("mio", "", "Todas las cartas")}${chip("mio", "1", "En mi mazo")}</div><div class="fichas" role="group" aria-label="Tipo de carta">${chip("tipo", "", "Todo tipo", ed.length)}${ts.map(([k, t]) => chip("tipo", k, t, cu[k] || 0)).join("")}</div>${fichasRareza()}${poke && (una || filtro.tipo === "recurso") ? `<div class="fichas corre" role="group" aria-label="Tipo de energía">${chip("fac", "", "Todos")}${J.facciones.map(f => chip("fac", f.id, f.nombre, undefined, f.color)).join("")}</div>` : ""}${evo ? `<div class="fichas" role="group" aria-label="Etapa">${[["", "Toda etapa"], ["1", "Básicos"], ["2", "Etapa 1"], ["3", "Etapa 2"]].map(([v, t]) => chip("etapa", v, t)).join("")}</div>` : ""}${ene && poke ? selEd("m-ed", filtro.ed, "Toda edición") : `<div class="dos" style="grid-template-columns:1fr 1fr;gap:8px">${una ? `<select id="m-fac" aria-label="Facción">${opciones({ "": J.tipos ? "Toda raza" : "Toda facción", ...facs() }, filtro.fac)}</select>` : ""}${selEd("m-ed", filtro.ed, "Toda edición")}</div>`}`;
  }
  const composicion = m => { const t = {}, e = new Set(); for (const c of J.cartas) if (m.cartas[c.id]) { t[c.tipo] = (t[c.tipo] || 0) + m.cartas[c.id]; if (c.edicion) e.add(c.edicion); } return Object.entries(tipos()).filter(([k]) => t[k]).map(([k, n]) => `${esc(n)}: ${t[k]}`).join(" · ") + (e.size > 1 ? `. De ${e.size} ediciones` : ""); };
  /* Cuántas copias: se elige el número directamente, hasta lo que permite la regla. */
  const cantidad = (m, c, k) => { const tope = Math.min(k + Math.max(0, C.caben(J, m, c)), Math.max(k, J.reglas.tamanoMazo)); return `<select data-cuantas="${c.id}" aria-label="Copias de ${esc(c.nombre)}">${Array.from({ length: tope + 1 }, (_, n) => `<option${n === k ? " selected" : ""}>${n}</option>`).join("")}</select>`; };
  const visibles = () => { const q = filtro.q.trim().toLowerCase(); return J.cartas.filter(c => (!q || (c.nombre + " " + c.habilidades.map(h => C.textoHabilidad(J, h)).join(" ") + " " + c.pendiente).toLowerCase().includes(q)) && (!filtro.tipo || c.tipo === filtro.tipo) && (!filtro.fac || c.faccion === filtro.fac) && (vista !== "mazos" || conRareza(c, filtro.rar)) && (!filtro.ed || c.edicion === filtro.ed) && (!filtro.etapa || c.tipo === "criatura" && etapa(c) === +filtro.etapa)).sort((a, b) => a.coste - b.coste || a.nombre.localeCompare(b.nombre)); };
  const rejilla = () => visibles().map(c => `<button type="button" data-a="carta" data-id="${c.id}" aria-pressed="${c.id === sel}" aria-label="${esc(c.nombre)}"><canvas data-mini="${c.id}"></canvas></button>`).join("") || "<p>Ninguna carta coincide.</p>";
  function ficha() {
    const i = J.cartas.findIndex(c => c.id === sel), c = J.cartas[i]; if (!c) return "<p>Elige una carta o crea una nueva.</p>"; const r = "cartas." + i, cri = c.tipo === "criatura", R = J.reglas, act = R.combate === "activa", conCoste = !C.sinCoste(R) || (R.tributos && cri);
    return `<div class="fila volver">${bot("todas", "Todas las cartas")}${bot("otra", "Anterior", 'data-d="-1"')}${bot("otra", "Siguiente", 'data-d="1"')}</div>
      ${texto(r + ".nombre", "Nombre", 40)}<div class="dos">${elegir(r + ".tipo", "Tipo", tipos())}${elegir(r + ".faccion", "Facción", facs())}${elegir(r + ".rareza", "Rareza", C.RAREZAS)}</div>
      ${c.tipo === "recurso" ? "" : `<div class="dos" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${conCoste ? num(r + ".coste", C.sinCoste(R) ? "Nivel" : "Coste", 0, 20) : ""}${cri ? (act ? "" : num(r + ".fuerza", R.choque === "posicion" ? "Ataque" : "Fuerza", 0, 9999)) + (R.choque !== "comparacion" ? num(r + ".vida", R.choque === "posicion" ? "Defensa" : "Vida", 0, 9999) : "") : ""}${act && cri ? num(r + ".retirada", "Energías para retirarse", 0, 9) : ""}</div>`}
      ${cri ? `<div class="dos">${elegir(r + ".evolucionaDe", "Evoluciona de", { "": "Es básica", ...Object.fromEntries(J.cartas.filter(x => x.tipo === "criatura" && x !== c).map(x => [x.id, x.nombre])) })}${act ? elegir(r + ".debil", "Debilidad (daño doble)", { "": "Ninguna", ...facs() }) : ""}</div>` : ""}
      ${act && cri ? `<div class="c"><span>Ataques</span><div style="display:grid;gap:10px">${c.ataques.map((a, k) => { const q = `${r}.ataques.${k}`; return `<div class="hab"><div class="dos">${texto(q + ".nombre", "Nombre del ataque", 30)}${num(q + ".dano", "Daño", 0, 9999)}${num(q + ".coste", "Energías", 0, 12)}${num(q + ".propias", "De su facción", 0, 12)}</div>${a.hab ? `<p class="frase" data-frase="${q}.hab">${esc(C.textoHabilidad(J, a.hab))}</p><div class="dos">${elegir(q + ".hab.efecto", "Efecto extra", Object.fromEntries(Object.entries(C.EFECTOS).map(([x, v]) => [x, v.nombre])))}${C.EFECTOS[a.hab.efecto].obj.length ? elegir(q + ".hab.objetivo", "Objetivo", Object.fromEntries(C.EFECTOS[a.hab.efecto].obj.map(o => [o, C.OBJETIVOS[o]]))) : ""}${C.EFECTOS[a.hab.efecto].n ? num(q + ".hab.n", "Cantidad", 1, 9999) : ""}</div>` : ""}<div class="fila">${bot("efectoAtaque", a.hab ? "Quitar efecto extra" : "Añadir efecto extra", `data-r="${q}"`)}${bot("quitar", "Quitar ataque", `data-r="${r}.ataques" data-i="${k}"`, "malo")}</div></div>`; }).join("")}${c.ataques.length < 3 ? `<div>${bot("masAtaque", "Añadir ataque", `data-r="${r}.ataques"`)}</div>` : ""}</div></div>` : ""}
      ${c.pendiente ? `<div class="c"><span>Texto pendiente</span><p class="hab" style="white-space:pre-wrap">${esc(c.pendiente)}</p><small>El importador no pudo convertir esto en una regla, así que no tiene efecto al jugar. Añade habilidades abajo y márcalo como resuelto.</small><div class="fila">${bot("resuelto", "Marcar como resuelto", `data-r="${r}"`)}</div></div>` : ""}
      ${cri ? `<div class="c"><span>Palabras clave</span><div class="fichas">${J.palabras.map(p => bot("palabra", esc(p.nombre), `data-r="${r}" data-id="${p.id}" aria-pressed="${c.palabras.includes(p.id)}" title="${esc(C.REGLAS_PALABRA[p.regla])}"`)).join("") || "<small>Crea palabras clave en Reglas.</small>"}</div><small>${c.palabras.map(x => J.palabras.find(p => p.id === x)).filter(Boolean).map(p => `<b>${esc(p.nombre)}</b>: ${esc(p.regla ? C.REGLAS_PALABRA[p.regla] : p.habilidades.map(h => C.textoHabilidad(J, h)).join(" "))}`).join("<br>")}</small></div>` : ""}
      <div class="c"><span>Habilidades</span><div style="display:grid;gap:10px">${habilidades(r + ".habilidades", c.tipo)}</div></div>
      <div class="c"><span>Ilustración</span><div class="dos"><div class="fila" style="align-self:end">${c.imagen ? bot("sinImagen", "Quitar imagen", `data-r="${r}"`) : ""}${bot("subir", c.imagen ? "Cambiar imagen" : "Subir imagen")}</div></div>${c.imagen ? marca(r + ".completa", "La imagen ya es la carta completa") : ""}</div>
      ${area(r + ".ambiente", "Texto de ambiente", 160)}<div class="fila">${bot("duplicar", "Duplicar carta")}${bot("borrarCarta", "Eliminar carta", "", "malo")}</div>`;
  }
  /* Los juegos de fábrica y los de la carpeta propias/. */
  const elegibles = () => [...Plantillas, ...Propias.juegos()];
  const portada = j => { const v = j.cartas.filter(c => c.tipo === "criatura" && (!j.galeria || !j.mazos[0] || j.mazos[0].cartas[c.id])), o = { epica: 0, rara: 1, comun: 2 }; return [...v].sort((a, b) => o[a.rareza] - o[b.rareza]).slice(0, 3); };
  let muestras = null;
  const premiosHtml = c => c.premios.length ? `<section><h2>Premios por elegir</h2><select id="col-premio" aria-label="Premio">${opciones(Object.fromEntries(c.premios.map((t, i) => [i, L.PREMIOS[t]])))}</select><div class="fila">${bot("reclamar", "Elegir premio", "", "fuerte")}</div></section>` : "";
  function logrosHtml(c) {
    const n = L.partidas(c), pk = esPokemon(), medallas = c.medallas.length;
    const lista = `<section><h2>Logros</h2><p>Racha: <b>${c.racha}</b> victorias seguidas · <b>${n}</b> combates jugados.</p><ul>${L.LOGROS.map(l => `<li>${c.logros.includes(l.id) ? "✓ " : ""}<b>${L.nombre(l)}</b>: ${l.texto}${c.logros.includes(l.id) ? "" : ` <small>(${l.racha ? Math.min(c.racha, l.racha) : Math.min(n, l.partidas)}/${l.racha || l.partidas})</small>`}</li>`).join("")}</ul></section>`;
    if (!pk) return lista;
    const titulo = L.maestro(c, pk) ? "Líder de todos los gimnasios" : L.entrenador(c, pk) ? "Entrenador Pokémon y líder de gimnasio" : "";
    return lista + `<section><h2>Gimnasios y medallas</h2>${titulo ? `<p><b>${titulo}</b> · tus victorias pagan x${L.multiplicador(c, pk)}.</p><label class="c"><span>Nombre de tu gimnasio</span><input id="g-nom" maxlength="30" value="${esc(c.gimnasio)}"></label><div class="fila">${bot("gimnasio", "Guardar nombre", "", "fuerte")}</div>` : `<p>Al llegar a ${L.PARTIDAS_ENTRENADOR} combates serás Entrenador Pokémon: monedas x10 y tu propio gimnasio. Llevas ${n}.</p>`}<p>Medallas: <b>${medallas}</b> de ${L.MEDALLAS_MAESTRO}. ${medallas ? esc(c.medallas.map(m => m.gimnasio).join(", ")) + "." : "Se ganan venciendo en una sala a un líder de gimnasio."}</p></section>`;
  }
  const V = {
    /* Lo primero: qué se quiere simular. Lo que no se elige no aparece después. */
    portada: () => {
      muestras ||= Object.fromEntries(elegibles().map(t => [t.id, t.crear()])); const tarjeta = t => `<button type="button" data-a="elegir" data-id="${t.id}" style="--m:${muestras[t.id].tema.mesa}"><canvas data-muestra="${t.id}"></canvas><span><b>${t.nombre}</b><small>${t.estilo}. ${t.texto}</small></span></button>`;
      return `<div class="pag"><section><h2>¿Qué quieres simular?</h2><div class="juegos">${["pokemon", "primera"].map(id => tarjeta(elegibles().find(t => t.id === id))).join("")}${elegibles().filter(t => t.id.startsWith("propio_")).map(tarjeta).join("")}</div></section>
        <section><h2>Crear un juego nuevo</h2><p>Sube las reglas y el listado de cartas. Se juega aquí mismo, contra la IA o en línea.</p><div id="mios"></div><div class="fila">${bot("importarTodo", "Crear nuevo juego", "", "fuerte")}</div></section>
        <section><h2>Tu avance</h2><p>¿Vienes de reinstalar la app o cambiaste de teléfono?</p><div class="fila">${bot("restaurar", "Restaurar un respaldo")}</div></section></div>`;
    },
    inicio: () => {
      const c = colDe(), p = K.progreso(J, c), f = portada(J);
      return `<div class="hero"><div class="heroT"><h2>${esc(J.nombre)}</h2>${J.descripcion ? `<p>${esc(J.descripcion)}</p>` : ""}<div class="fila">${bot("yaJugar", "Jugar offline", "", "fuerte gran")}${bot("enLinea", "Jugar online", "", "gran")}</div></div><div class="abanico n${f.length}" aria-hidden="true">${f.map(x => `<canvas data-mini="${x.id}"></canvas>`).join("")}</div></div>
        <div class="pag">
        <section><h2>Tu colección</h2><p>${p.tengo} de ${p.total} cartas · <b>${c.monedas.toLocaleString("es")} monedas</b>.${c.ganadas ? ` ${c.ganadas} ${c.ganadas === 1 ? "partida ganada" : "partidas ganadas"}.` : ""}</p><progress max="${p.total || 1}" value="${p.tengo}" aria-label="Cartas conseguidas"></progress></section></div>`;
    },
    sobres: () => {
      const c = colDe(), ed = eds().includes(edSobre) ? edSobre : edSobre = eds()[0] || "", p = K.progreso(J, c, ed), l = K.album(J, ed), num = x => K.numero(x) ? K.numero(x) + ". " : "";
      const suyo = sobre && sobre.id === J.id ? sobre : null, n = K.tamano(J), carta = i => J.cartas.find(q => q.id === suyo.ids[i]), clas = n === 11;
      const comprar = bot("comprarSobre", `Comprar sobre (${miles(PRECIO_SOBRE)})`), sonido = `<label class="t"><input type="checkbox" id="s-son" data-a="sonido"${Efectos.suena ? " checked" : ""}> <span>Sonido</span></label>`;
      let cuerpo = "", pie = `${suyo ? "" : `<select id="s-n" aria-label="Cuántos sobres">${opciones({ 1: "1 sobre", 10: "10 sobres", 100: "100 sobres" }, cuantos)}</select>`}${bot("abrirSobre", suyo ? "Abrir otro" : "Abrir", "", "fuerte")}${comprar}`;
      if (suyo?.paso === "cerrado") { cuerpo = `<button type="button" class="paquete" data-a="rasgar" aria-label="Rasgar el sobre"><span class="luz"></span><span class="dentro"><canvas data-dorso="1"></canvas></span><canvas class="bolsa" data-sobre="1"></canvas><canvas class="tira" data-sobre="1"></canvas></button><p class="centro">Desliza el dedo por la parte de arriba, o toca el sobre, para rasgarlo.</p>`; pie = ""; }
      else if (suyo?.paso === "pila") { const x = carta(suyo.k), ult = suyo.k === suyo.ids.length - 1, tapada = ult && !suyo.vistas.has(suyo.k); cuerpo = `<button type="button" class="turno vuelta ${tapada ? "tapada " : "va "}${x.rareza}" data-a="siguiente" aria-label="${tapada ? "Última carta: toca para voltearla" : esc(x.nombre) + ". Toca para seguir"}"><span><canvas data-dorso="1"></canvas><canvas data-mini="${x.id}" data-grande="1"></canvas>${x.rareza === "epica" ? "<i></i>" : ""}</span>${ult ? `<b class="aura"></b>` : ""}</button><p class="centro" role="status"><b>${tapada ? "La última carta" : esc(x.nombre)}</b><br>${suyo.k + 1} de ${suyo.ids.length}${tapada ? ". Toca para voltearla" : ` · ${rar(x)}${suyo.nuevas.has(suyo.k) ? " · Nueva" : ""}`}</p>`; pie = bot("verSobre", "Ver todas"); }
      else if (suyo && suyo.ids.length > 200) {
        /* Muchos sobres: cada carta una vez, con cuántas salieron, de la más rara a la más común. */
        const cu = {}, nue = new Set(), tot = {}; suyo.ids.forEach((id, i) => { cu[id] = (cu[id] || 0) + 1; if (suyo.nuevas.has(i)) nue.add(id); }); const o = { epica: 0, rara: 1, comun: 2 }, xs = J.cartas.filter(x => cu[x.id]).sort((a, b) => o[a.rareza] - o[b.rareza] || K.infrecuente(b) - K.infrecuente(a) || (a.tipo === "recurso") - (b.tipo === "recurso") || cu[a.id] - cu[b.id]); for (const x of xs) tot[rar(x)] = (tot[rar(x)] || 0) + cu[x.id];
        cuerpo = `<p role="status"><b>${suyo.ids.length / n} sobres, ${suyo.ids.length} cartas.</b> ${xs.length} distintas y ${nue.size} nuevas.<br>${Object.entries(tot).map(([k, v]) => `${k}: ${v}`).join(" · ")}</p><div class="sobre">${xs.map(x => `<button type="button" class="vuelta va ${x.rareza}" data-a="verCarta" data-id="${x.id}" aria-label="${esc(x.nombre)}, ${rar(x)}, salieron ${cu[x.id]}"><span><canvas data-dorso="1"></canvas><canvas data-mini="${x.id}"></canvas></span><small>×${cu[x.id]} · ${rar(x)}${nue.has(x.id) ? " · Nueva" : ""}</small></button>`).join("")}</div>`;
      }
      else if (suyo) cuerpo = `<div class="sobre">${suyo.ids.map((id, i) => { const x = carta(i); return x ? `<button type="button" class="vuelta va ${x.rareza}" data-a="verCarta" data-id="${id}" aria-label="${esc(x.nombre)}, ${rar(x)}"><span><canvas data-dorso="1"></canvas><canvas data-mini="${id}"></canvas></span><small>${rar(x)}${suyo.nuevas.has(i) ? " · Nueva" : ""}</small></button>` : ""; }).join("")}</div>`;
      else cuerpo = `<div class="paquete quieto"><canvas class="bolsa" data-sobre="1"></canvas></div>`;
      const propio = (J.tema.sobres || []).some(s => s.e === ed);
      return `<div class="pag"><section><h2>Sobres</h2>${suyo ? "" : `<p class="centro">Tienes <b>${c.inv[ed] || 0}</b> ${(c.inv[ed] || 0) === 1 ? "sobre" : "sobres"} de ${esc(ed)} · <b>${c.monedas.toLocaleString("es")}</b> monedas</p>`}${ed && eds().length > 1 && !["cerrado", "pila"].includes(suyo?.paso) ? `<label class="c"><span>Edición</span>${selEd("s-ed", ed)}</label>` : ""}${cuerpo}<div class="fila centro">${pie}</div>${suyo?.paso === "todas" ? "" : sonido}${suyo ? "" : `<p>${ed === "Promos" ? "Sobre de promos: 11 cartas distintas al azar de las 53." : K.mito(J) ? "Cada sobre trae 11 cartas: 6 Vasallas, 1 Oro sin habilidad, 3 Cortesanas y 1 Real." : clas ? "Cada sobre trae 11 cartas: 7 comunes, 3 infrecuentes y 1 rara, que es holográfica más o menos en uno de cada tres. En las expansiones con Energías básicas, 2 de las comunes son Energías." : `Cada sobre trae ${n} cartas, con una rara o épica asegurada.`} Abre los que quieras.</p>`}</section>${J.galeria || suyo ? "" : `<section><h2>Imagen del sobre</h2><div class="fila">${bot("subirSobre", propio ? "Cambiar imagen" : "Poner mi imagen", "", "fuerte")}${propio ? bot("sinSobre", "Volver al original") : ""}</div></section>`}
        <section><h2>Colección</h2><p>${p.tengo} de ${p.total} cartas de ${esc(ed || J.nombre)}. Se guarda en este navegador. Para armar mazos puedes usar todas, las tengas o no.</p><progress max="${p.total || 1}" value="${p.tengo}" aria-label="Cartas conseguidas"></progress><div class="rej col">${l.map(x => c.cartas[x.id] ? `<button type="button" data-a="verCarta" data-id="${x.id}" aria-label="${esc(x.nombre)}, tienes ${c.cartas[x.id]}"><canvas data-mini="${x.id}"></canvas><small>${num(x)}${esc(x.nombre)} ×${c.cartas[x.id]}</small></button>` : `<div class="falta"><canvas data-dorso="1"></canvas><small>${num(x)}${esc(x.nombre)}</small></div>`).join("")}</div></section></div>`;
    },
    coleccion: () => {
      const c = colDe(), todo = K.album(J), total = todo.length, tengo = todo.filter(x => c.cartas[x.id]).length;
      const mios = J.mazos.filter(m => tieneMazo(m) && (!esMio(m) || Object.values(m.cartas).some(n => n))), tienda = J.mazos.filter(m => !tieneMazo(m) && !C.validarMazo(J, m).length);
      const invTot = Object.values(c.inv || {}).reduce((a, b) => a + b, 0), q = (filtro.q || "").toLowerCase();
      const cartas = todo.filter(x => c.cartas[x.id] && (!filtro.ed || x.edicion === filtro.ed) && (!filtro.tipo || x.tipo === filtro.tipo) && (!filtro.rar || x.rareza === filtro.rar) && (!q || x.nombre.toLowerCase().includes(q)));
      const num = x => K.numero(x) ? K.numero(x) + ". " : "";
      return `<div class="pag">
        <section><h2>Tu colección</h2><p><b>${c.monedas.toLocaleString("es")}</b> monedas · ${c.ganadas} ${c.ganadas === 1 ? "victoria" : "victorias"}, ${c.perdidas} ${c.perdidas === 1 ? "derrota" : "derrotas"} · ${tengo} de ${total} cartas · ${invTot} ${invTot === 1 ? "sobre sin abrir" : "sobres sin abrir"}</p></section>
        ${premiosHtml(c)}
        <section><h2>Mis mazos</h2>${mios.length ? `<select id="col-mazo" aria-label="Mazo">${opciones(Object.fromEntries(mios.map(m => [m.id, m.nombre])), mazoSel)}</select><div class="fila">${bot("jugarMazo", "Jugar", "", "fuerte")}${bot("editarEste", "Editar")}</div>` : `<p>Aún no tienes mazos.</p><div class="fila">${bot("yaJugar", "Elegir mi mazo inicial", "", "fuerte")}</div>`}</section>
        <section><h2>Más mazos</h2>${tienda.length ? `<p>Cada mazo cuesta <b>${miles(PRECIO_MAZO)}</b> monedas; sus cartas pasan a tu colección.</p><select id="col-compra" aria-label="Mazo a comprar">${opciones(Object.fromEntries(tienda.map(m => [m.id, m.nombre])))}</select>` : ""}<div class="fila">${bot("masMazo", "Crear mi mazo", "", "fuerte")}${tienda.length ? bot("comprarMazo", "Comprar mazo") : ""}</div></section>
        <section><h2>Sobres</h2><p>${invTot ? `Sin abrir: ${Object.entries(c.inv).filter(([, n]) => n > 0).map(([e, n]) => `<b>${n}</b> de ${esc(e)}`).join(" · ")}.` : "No tienes sobres guardados. Cada victoria regala uno."} Comprar uno cuesta <b>${miles(PRECIO_SOBRE)}</b> monedas.</p>${invTot ? `<select id="col-sobre" aria-label="Sobres sin abrir">${opciones(Object.fromEntries(Object.entries(c.inv).filter(([, n]) => n > 0).map(([e, n]) => [e, `${n} × ${e}`])))}</select>` : ""}<div class="fila">${bot("abrirDe", "Abrir sobres", "", "fuerte")}</div></section>
        <section><h2>Ayuda</h2><div class="fila">${bot("guia", "Cómo se juega", "", "fuerte")}${bot("cambiarJuego", "Cambiar de juego")}</div></section>
        ${logrosHtml(c)}
        <section><h2>Respaldo</h2><p>${window.AndroidRespaldo ? "Tu avance se copia solo a la carpeta Descargas (tcg-simulator-respaldo.json). Si reinstalas la app, restáuralo desde ahí." : "Tu avance se guarda en este navegador. Descarga una copia para no perderlo."}</p><div class="fila">${bot("respaldar", "Guardar respaldo ahora", "", "fuerte")}${bot("restaurar", "Restaurar un respaldo")}</div></section>
        <section><h2>Mis cartas</h2><input id="c-q" type="search" placeholder="Buscar carta" aria-label="Buscar carta" value="${esc(filtro.q || "")}"><div class="dos" style="grid-template-columns:1fr 1fr;gap:8px"><select id="c-tipo" aria-label="Tipo">${opciones({ "": "Todo tipo", ...tipos() }, filtro.tipo)}</select><select id="c-rar" aria-label="Rareza">${opciones({ "": "Toda rareza", comun: "Común", rara: "Rara", epica: "Épica" }, filtro.rar || "")}</select></div>${eds().length > 1 ? selEd("c-ed", filtro.ed, "Toda edición") : ""}<p><small>${cartas.length} ${cartas.length === 1 ? "carta" : "cartas"}</small></p><div class="rej col">${cartas.map(x => `<button type="button" data-a="verCarta" data-id="${x.id}" aria-label="${esc(x.nombre)}, tienes ${c.cartas[x.id]}"><canvas data-mini="${x.id}"></canvas><small>${num(x)}${esc(x.nombre)} ×${c.cartas[x.id]}</small></button>`).join("") || "<p>No hay cartas con ese filtro.</p>"}</div></section></div>`;
    },
    cartas: () => `<div class="mesaEd${editando ? " ed" : ""}"><div class="indice"><div class="fila">${bot("nuevaCarta", "Nueva carta", "", "fuerte")}${bot("importarLista", "Importar lista")}${bot("imagenesLote", "Subir imágenes")}<small id="cuenta">${J.cartas.length} cartas</small></div><input id="b-q" type="search" placeholder="Buscar por nombre o efecto" aria-label="Buscar carta" value="${esc(filtro.q)}"><div class="dos" style="grid-template-columns:1fr 1fr;gap:8px"><select id="b-tipo" aria-label="Tipo">${opciones({ "": "Todo tipo", ...tipos() }, filtro.tipo)}</select><select id="b-fac" aria-label="Facción">${opciones({ "": "Toda facción", ...facs() }, filtro.fac)}</select></div>${selEd("b-ed", filtro.ed, "Toda edición")}<div class="rej" id="rejilla">${rejilla()}</div></div><div class="foco" id="foco"></div><div class="ficha">${ficha()}</div></div>`,
    reglas: () => { const r = J.reglas; return `<div class="pag"><section><h2>Cómo se gana</h2>${radio("reglas.vida", "Vida del jugador", { puntos: ["Puntos de vida", "Cada jugador tiene un marcador. Al llegar a cero pierde."], mazo: ["El mazo es la vida", "El daño bota cartas del mazo. Pierde quien lo vacía."], premios: ["Premios", "Tomas uno por cada criatura rival que derrotas. Gana quien los toma todos."] })}<div class="dos">${r.vida === "premios" ? num("reglas.premios", "Premios", 1, 12) : ""}${r.combate === "activa" ? num("reglas.extraMulligan", "Cartas para el rival si repites la mano", 0, 4) : ""}${r.vida === "puntos" ? num("reglas.puntosVida", "Puntos de vida", 1, 20000) : ""}${num("reglas.limiteTurnos", "Límite de turnos", 10, 300, "Después es empate")}${r.vida === "puntos" ? elegir("reglas.sinCartas", "Si no puede robar", { dano: "Recibe daño creciente", pierde: "Pierde la partida" }) : ""}</div>${r.combate === "activa" ? marca("reglas.bancaInicial", "Se coloca la banca antes de empezar, boca abajo") : ""}${r.combate === "activa" && r.bancaInicial ? marca("reglas.monedaInicio", "Moneda al principio: antes de repartir, y quien gana elige si va primero") : ""}${r.vida === "premios" ? marca("reglas.muerteSubita", "Si ambos ganan a la vez, se juega a un premio") : ""}</section>
      <section><h2>Recurso</h2>${radio("reglas.recurso", "Cómo se paga", { automatico: ["Crece solo", "Cada turno tienes uno más, hasta el máximo."], cartas: ["Cartas de recurso", "Bajas una por turno desde la mano."], unidas: ["Unidas a criaturas", "Cada turno unes una energía y con ellas pagas los ataques."], ninguno: ["Sin coste", "Las cartas se juegan gratis."] })}<div class="dos">${r.recurso === "ninguno" ? "" : texto("reglas.nombreRecurso", "Nombre del recurso", 24)}${C.sinCoste(r) ? "" : num("reglas.recursoInicial", "Al empezar", 0, 10) + num("reglas.recursoMaximo", "Máximo", 1, 20)}${num("reglas.invocaciones", "Criaturas por turno", 0, 5, "0 es sin límite")}</div>${marca("reglas.tributos", "Los niveles altos piden tributos: uno desde 5, dos desde 7")}</section>
      <section><h2>Combate</h2>${radio("reglas.combate", "Quién decide los choques", { directo: ["Ataque directo", "Cada atacante elige su objetivo."], bloqueo: ["Con bloqueo", "Atacas al jugador y el rival decide quién bloquea."], activa: ["Activa y banca", "Solo pelea la criatura activa, con sus propios ataques."] })}${r.combate === "activa" ? "" : radio("reglas.choque", "Qué pasa al chocar", { dano: ["Fuerza contra vida", "Ambas se hacen daño a la vez."], comparacion: ["Gana la más fuerte", "La de menor fuerza muere. Con empate mueren ambas."], posicion: ["Ataque o defensa", "Cada criatura está en una posición. La diferencia entre ataques daña al dueño de la perdedora."] })}${r.combate === "directo" ? elegir("reglas.directo", "Atacar al jugador", { siempre: "Siempre se puede", sin_criaturas: "Solo si no tiene criaturas" }) : ""}${r.combate === "activa" ? "" : marca("reglas.excedente", "La diferencia daña siempre al jugador defensor")}${r.choque === "dano" ? marca("reglas.danoPersiste", "Las heridas duran entre turnos") : ""}${r.combate === "bloqueo" ? marca("reglas.guerra", "Tras los bloqueos, ambos pueden jugar hechizos por turnos") : ""}${marca("reglas.primeroAtaca", "Quien empieza puede atacar en su primer turno")}<div class="dos">${num("reglas.maxMesa", r.combate === "activa" ? "Activa y banca, en total" : "Criaturas por lado", 1, 12)}</div></section>
      <section><h2>Mazo y mano</h2><div class="dos">${num("reglas.tamanoMazo", "Cartas por mazo", 10, 100)}${num("reglas.copias", "Copias por carta", 1, 10)}${num("reglas.manoInicial", "Mano inicial", 1, 10)}${num("reglas.limiteMano", "Límite de mano", 1, 12)}${num("reglas.robo", "Robo por turno", 0, 5)}${num("reglas.extraSegundo", "Cartas extra del segundo", 0, 5, "Compensa no empezar")}</div>${marca("reglas.primeroRoba", "Quien empieza roba en su primer turno")}${marca("reglas.mulligan", "Se puede cambiar la mano inicial robando una menos")}${r.recurso === "cartas" ? marca("reglas.recursoSinLimite", "Las cartas de recurso no tienen límite de copias") + marca("reglas.recursoDelMazo", "Se empieza con un recurso del mazo ya en juego") + marca("reglas.recursoPrimero", "El recurso se baja antes que cualquier otra carta") : ""}</section>
      <section><h2>Fases del turno</h2><p>Ocurren en este orden. Puedes repetirlas, por ejemplo con dos fases principales.</p><div>${J.fases.map((f, i) => `<div class="fase"><label class="c"><small>${C.FASES[f.tipo].nombre}: ${C.FASES[f.tipo].ayuda}</small><input id="f-fases-${i}-nombre" data-c="fases.${i}.nombre" maxlength="24" value="${esc(f.nombre)}"></label><div class="fila">${bot("fase", "Subir", `data-i="${i}" data-d="-1" ${i ? "" : "disabled"}`)}${bot("fase", "Bajar", `data-i="${i}" data-d="1" ${i < J.fases.length - 1 ? "" : "disabled"}`)}${bot("quitar", "Quitar", `data-r="fases" data-i="${i}"`, "malo")}</div></div>`).join("")}</div><div class="fila">${Object.entries(C.FASES).map(([k, f]) => bot("masFase", "Añadir " + f.nombre.toLowerCase(), `data-t="${k}"`)).join("")}</div></section>
      <section><h2>Palabras clave</h2><p>Dales el nombre de tu mundo. Cada una puede tener una regla, habilidades o ambas.</p>${J.palabras.map((p, i) => `<details class="hab"><summary>${esc(p.nombre)}</summary><div class="dos">${texto(`palabras.${i}.nombre`, "Nombre", 30)}${elegir(`palabras.${i}.regla`, "Regla", C.REGLAS_PALABRA)}</div>${habilidades(`palabras.${i}.habilidades`, "criatura")}<div>${bot("quitar", "Quitar palabra", `data-r="palabras" data-i="${i}"`, "malo")}</div></details>`).join("")}<div>${bot("masPalabra", "Añadir palabra clave")}</div></section>
      <section><h2>Facciones</h2><div>${J.facciones.map((f, i) => `<div class="fac"><input type="color" id="f-facciones-${i}-color" data-c="facciones.${i}.color" value="${f.color}" aria-label="Color de ${esc(f.nombre)}"><input id="f-facciones-${i}-nombre" data-c="facciones.${i}.nombre" maxlength="30" value="${esc(f.nombre)}" aria-label="Nombre de la facción">${bot("quitar", "Quitar", `data-r="facciones" data-i="${i}" ${J.facciones.length < 2 ? "disabled" : ""}`, "malo")}</div>`).join("")}</div><div>${J.facciones.length < 12 ? bot("masFaccion", "Añadir facción") : ""}</div></section></div>`; },
    mazos: () => {
      const m = J.mazos.find(x => x.id === mazoSel) || J.mazos[0]; mazoSel = m?.id; const i = J.mazos.indexOf(m), cab = `<div class="fila" style="flex-wrap:nowrap">${m ? `<select id="m-cual" aria-label="Mazo" style="flex:1;min-width:0">${opMazos(J.mazos.map(x => [x.id, x]), m.id)}</select>` : ""}${bot("masMazo", "Crear mazo")}</div>`;
      if (!m) return `<div class="pag"><section><h2>Mazos</h2><p>Todavía no hay ninguno. Necesitas al menos uno para jugar.</p>${cab}</section></div>`;
      const n = Object.values(m.cartas).reduce((a, b) => a + b, 0), cv = Array(8).fill(0); for (const c of J.cartas) if (c.tipo !== "recurso") cv[Math.min(7, c.coste)] += m.cartas[c.id] || 0; const mx = Math.max(1, ...cv), er = C.validarMazo(J, m), grande = J.cartas.length > 80, clave = mazoSel + JSON.stringify(filtro), van = (arriba.k === clave ? arriba : arriba = { k: clave, ids: new Set(Object.keys(m.cartas).filter(x => m.cartas[x])) }).ids, todas = grande ? visibles().filter(c => !filtro.mio || van.has(c.id)).sort((a, b) => van.has(b.id) - van.has(a.id)) : [...J.cartas].sort((a, b) => a.coste - b.coste || a.nombre.localeCompare(b.nombre)), l = grande ? todas.slice(0, tope) : todas;
      return `<div class="pag">${misMazos(m)}<section>${cab}<div class="dos" style="align-items:end">${texto(`mazos.${i}.nombre`, "Nombre del mazo", 40)}<div class="fila"><select id="m-mas" aria-label="Más acciones" data-i="${i}"><option value="">Más acciones…</option><option value="listaMazo">Copiar lista</option><option value="vaciar">Vaciar el mazo</option><option value="quitar">Eliminar el mazo</option></select>${bot("completar", "Completar solo", "", "fuerte")}</div></div><h2>${n} de ${J.reglas.tamanoMazo} cartas</h2>${n ? `<p>${composicion(m)}</p>` : ""}${er.length ? `<ul class="prob">${er.map(e => `<li>El mazo ${esc(e)}.</li>`).join("")}</ul>` : ""}${C.sinCoste(J.reglas) ? "" : `<div class="curva" role="img" aria-label="Cartas por coste: ${cv.map((x, k) => `${k}: ${x}`).join(", ")}">${cv.map((x, k) => `<div>${x || ""}<i style="height:${x / mx * 74}%"></i>${k === 7 ? "7+" : k}</div>`).join("")}</div><small>Cartas por coste, sin contar recursos</small>`}</section>
        <section><h2>Probar contra la máquina</h2><div class="dos" style="align-items:end"><label class="c"><span>La máquina juega con</span><select id="m-rival">${opRivales(i, rival || J.mazos.findIndex(x => x !== m && !esMio(x) && !C.validarMazo(J, x).length))}</select></label><div>${er.length ? bot("completarYa", "Completar y probar", "", "fuerte") : bot("probar", "Probar mazo", "", "fuerte")}</div></div>${er.length ? "<small>A tu mazo le faltan ajustes: se completa con cartas que calcen y se juega.</small>" : ""}</section>
        <section id="m-cartas"><h2>Elige las cartas y sus copias</h2><div class="cuenta"><b>${n} de ${J.reglas.tamanoMazo}</b><span>${n < J.reglas.tamanoMazo ? `Faltan ${J.reglas.tamanoMazo - n}` : n > J.reglas.tamanoMazo ? `Sobran ${n - J.reglas.tamanoMazo}` : er.length ? "Revisa los avisos" : "Listo"}</span>${esMio(m) ? bot("guardarMazo", huella(m) === guardado ? "Guardado ✓" : "Guardar mazo", "", "fuerte") : ""}</div>${grande ? `<input id="m-q" type="search" placeholder="Buscar carta para el mazo" aria-label="Buscar carta" value="${esc(filtro.q)}">${filtrosMazo()}<small>${todas.length} ${todas.length === 1 ? "carta" : "cartas"}${filtro.mio ? " distintas en el mazo" : "; primero las del mazo"}</small>` : ""}<div>${l.map(c => { const k = m.cartas[c.id] || 0; return `<div class="car"><canvas class="mini" data-mini="${c.id}" data-a="verCarta" data-id="${c.id}" role="button" tabindex="0" aria-label="Ver ${esc(c.nombre)}"></canvas><div><b>${esc(c.nombre)}</b><small>${c.tipo === "recurso" ? C.nombreTipo(J, c.tipo) : C.sinCoste(J.reglas) ? `${C.nombreTipo(J, c.tipo)}${c.tipo === "criatura" ? ` ${(J.facciones.find(f => f.id === c.faccion) || {}).nombre} · ${c.vida} de vida${c.evolucionaDe ? " · evoluciona de " + esc((J.cartas.find(x => x.id === c.evolucionaDe) || {}).nombre || "?") : ""}` : ""}` : `Cuesta ${c.coste} · ${C.nombreTipo(J, c.tipo)}${c.tipo === "criatura" ? ` ${c.fuerza}${J.reglas.choque === "dano" ? "/" + c.vida : ""}` : ""}`}${C.copiasDe(J, c) === 1 && J.reglas.copias > 1 ? " · Carta única" : ""}${c.edicion && !filtro.ed && eds().length > 1 ? ` · ${esc(c.edicion)}` : ""}</small></div><div class="paso copias">${bot("copia", "−", `data-id="${c.id}" data-d="-1" aria-label="Quitar ${esc(c.nombre)}" ${k ? "" : "disabled"}`)}${cantidad(m, c, k)}${bot("copia", "+", `data-id="${c.id}" data-d="1" aria-label="Añadir ${esc(c.nombre)}" ${C.caben(J, m, c) > 0 ? "" : "disabled"}`)}</div></div>`; }).join("")}</div>${l.length < todas.length ? bot("masCartas", `Mostrar más (${todas.length - l.length})`) : ""}</section></div>`;
    },
    jugar: () => {
      const o = J.mazos.map((m, i) => [i, m]), oA = prep.modo === "ver" ? o : o.filter(([, m]) => tieneMazo(m)), oB = prep.modo === "dos" ? oA : o; let no = impide(); if (oA.length && !oA.some(([i]) => i === prep.a)) prep.a = oA[0][0]; if (!oA.length && prep.modo !== "ver") no = ["Aún no tienes mazos: elige tu mazo inicial o cómpralos en «Tu colección»."].concat(no); prep.a = Math.min(prep.a, Math.max(0, J.mazos.length - 1)); prep.b = Math.min(prep.b, Math.max(0, J.mazos.length - 1));
      const ops = (k, t, x) => `<fieldset class="op"><legend>${t}</legend>${Object.entries(x).map(([v, [n, d]]) => `<label><input type="radio" name="j-${k}" id="j-${k}-${v}" data-j="${k}" value="${v}"${prep[k] === v ? " checked" : ""}><b>${n}</b>${d ? `<small>${d}</small>` : ""}</label>`).join("")}</fieldset>`;
      const nA = prep.modo === "ia" || prep.modo === "linea" ? "Tu mazo" : prep.modo === "dos" ? "Mazo del jugador 1" : "Mazo de la IA 1", nB = prep.modo === "ia" ? "Mazo de la IA" : prep.modo === "dos" ? "Mazo del jugador 2" : "Mazo de la IA 2";
      const enL = prep.modo === "linea";
      return `<div class="pag"><section><h2>Jugar</h2>${ops("modo", "Modo", { ia: ["Contra la IA", ""], dos: ["Dos personas", "En el mismo dispositivo, por turnos."], linea: ["En línea, con una sala", "Jugar, pasar mazos e intercambiar cartas."], ver: ["IA contra IA", "Para mirar cómo se juega."] })}<div class="dos"><label class="c"><span>${nA}</span><select id="j-a" data-j="a">${opMazos(oA, prep.a)}</select></label>${enL ? "" : `<label class="c"><span>${nB}</span><select id="j-b" data-j="b">${opMazos(oB, prep.b)}</select></label>`}<label class="c"><span>Empieza</span><select id="j-empieza" data-j="empieza">${opciones({ azar: "Al azar", 0: "El primero", 1: "El segundo" }, prep.empieza)}</select></label></div>${no.length ? `<ul class="prob">${no.map(e => `<li class="g">${esc(e)}</li>`).join("")}</ul>` : ""}${enL ? panelRed(no.length) : `<div class="fila">${bot("jugar", "Empezar partida", no.length ? "disabled" : "", "fuerte")}${bot("editarMazo", "Ver mi mazo")}</div>`}</section>
        ${J.galeria ? "" : `<section><h2>Reverso de las cartas</h2>${filaReverso()}</section>`}
        <section><h2>Laboratorio de equilibrio</h2><p>La IA juega 200 partidas entre los dos mazos elegidos y mide qué pesa demasiado.</p><div>${lab?.va ? bot("parar", "Detener") : bot("simular", "Simular 200 partidas", no.length ? "disabled" : "")}</div><div id="lab">${informe()}</div></section></div>`;
    },
    juego: () => { const p = C.revisar(J); return `<div class="pag"><section><h2>Tu juego</h2><div class="dos">${texto("nombre", "Nombre", 50)}</div>${area("descripcion", "Descripción", 300)}<div class="fila">${[["mesa", "Mesa"], ["borde", "Acento"], ["dorso", "Dorso"]].map(([k, t]) => `<label class="t"><input type="color" id="f-tema-${k}" data-c="tema.${k}" value="${J.tema[k]}"> ${t}</label>`).join("")}</div>${filaReverso()}</section>
      <section><h2>${p.length ? `${p.length} ${p.length === 1 ? "cosa" : "cosas"} por revisar` : "Listo para jugar"}</h2>${p.length ? `<ul class="prob">${p.sort((a, b) => b.grave - a.grave).slice(0, 30).map(x => `<li class="${x.grave ? "g" : ""}"><b>${esc(x.donde)}</b>: ${esc(x.msg)}</li>`).join("")}${p.length > 30 ? `<li>Y ${p.length - 30} más.</li>` : ""}</ul>` : `<p>${J.cartas.length} cartas, ${J.mazos.length} mazos y ninguna regla contradictoria.</p>`}</section>
      <section><h2>Compartir y respaldar</h2><p>El archivo JSON contiene todo el juego, imágenes incluidas.</p><div class="fila">${bot("exportar", "Exportar archivo", "", "fuerte")}${bot("copiar", "Copiar JSON")}${bot("importar", "Importar juego")}</div></section>
      <section><h2>Proyectos en este navegador</h2><div id="proyectos"><p>Cargando.</p></div></section><section><h2>Crear otro juego</h2><p>Sube las reglas y el listado de cartas.</p><div>${bot("importarTodo", "Subir reglas y cartas", "", "fuerte")}</div></section></div>`; },
  };
  /* --- En línea --- */
  const hayRed = () => cap.room || !window.claude?.use && Red.hayInternet();
  const nombreCarta = id => J.cartas.find(c => c.id === id)?.nombre || id;
  const listaOferta = (o, quitar) => Object.entries(o).length ? `<ul>${Object.entries(o).map(([id, n]) => `<li>${n} × ${esc(nombreCarta(id))}${quitar ? " " + bot("redQuitar", "Quitar", `data-id="${esc(id)}"`) : ""}</li>`).join("")}</ul>` : "<p><small>Nada todavía.</small></p>";
  /* La sala con las dos personas dentro: jugar, pasar mazos e intercambiar cartas. */
  function panelSala(mal) {
    const t = red.trato, mismo = red.suyo?.juego === J.id, c = colDe(), libres = Object.entries(c.cartas).filter(([id, n]) => n > (t.mia[id] || 0) && J.cartas.some(x => x.id === id)).map(([id, n]) => [id, `${nombreCarta(id)} (tienes ${n})`]).sort((x, y) => x[1].localeCompare(y[1]));
    const partidas = `<div class="hab"><h3>Jugar</h3>${red.anfitrion ? `<p>Se juega con tu juego y tu mazo elegido arriba. La otra persona elige el suyo.</p><div>${bot("redJugar", "Empezar partida", mal || red.esperando || noSeJuega() ? "disabled" : "", "fuerte")}</div>` : "<p>Quien creó la sala empieza la partida.</p>"}${noSeJuega() ? `<p>${noSeJuega()}</p>` : ""}${red.suyo?.ficha.gimnasio ? `<p>Juegas contra el líder de «${esc(red.suyo.ficha.gimnasio)}».</p>` : ""}${red.msg ? `<p role="status">${esc(red.msg)}</p>` : ""}</div>`;
    const cambio = !red.suyo ? `<p role="status">Saludando</p>` : !mismo ? `<div class="hab"><p>La otra persona tiene abierto «${esc(red.suyo.nombre)}». Para pasar mazos o cartas, abran los dos el mismo juego.</p></div>` : `<div class="hab"><h3>Pasar un mazo</h3>${red.llegado ? `<p>Te llegó «${esc(red.llegado.nombre)}» (${Object.values(red.llegado.cartas).reduce((x, y) => x + y, 0)} cartas).</p><div class="fila">${bot("redGuardar", "Guardar", "", "fuerte")}${bot("redDescartar", "Descartar")}</div>` : `<label class="c"><span>Enviar una copia de</span><select id="red-enviar">${opciones(Object.fromEntries(J.mazos.map((m, i) => [i, m.nombre])), red.envia || 0)}</select></label><div>${bot("redEnviar", "Enviar mazo")}</div>`}</div>
      <div class="hab"><h3>Intercambiar cartas</h3><p><small>Son las cartas de tu colección, las de tus sobres. Ofrecer sin pedir nada es regalar.</small></p>${libres.length ? `<label class="c"><span>Tu carta</span><select id="red-carta">${opciones(Object.fromEntries(libres), red.carta)}</select></label><div>${bot("redAnadir", "Añadir a mi oferta")}</div>` : "<p>No te quedan cartas para ofrecer: abre algunos sobres.</p>"}<h4>Tú das</h4>${listaOferta(t.mia, true)}<h4>Tú recibes</h4>${listaOferta(t.suya)}<p role="status">${t.yo ? "Aceptaste. Falta la otra persona." : t.el ? "La otra persona ya aceptó." : ""}</p><div>${bot("redAceptarCambio", "Aceptar intercambio", t.yo || !Object.keys(t.mia).length && !Object.keys(t.suya).length ? "disabled" : "", "fuerte")}</div></div>`;
    return `<p><b>Sala conectada</b></p><div class="dos">${partidas}${cambio}</div><div>${bot("redCancelar", "Salir de la sala")}</div>`;
  }
  function panelRed(mal) {
    if (red?.paso === "espera") return `<div class="hab"><h3>${esc(red.titulo)}</h3>${red.codigo ? `<label class="c"><span>Pásale este código</span><input id="red-cod" readonly value="${esc(red.codigo)}" style="font-size:34px;font-weight:800;text-align:center;letter-spacing:.08em"></label><div class="fila">${bot("redCopiar", "Copiar código", "", "fuerte")}</div>` : ""}${red.msg ? `<p role="status">${esc(red.msg)}</p>` : ""}<div>${bot("redCancelar", "Cancelar")}</div></div>`;
    if (red?.paso === "sala") return panelSala(mal);
    if (red?.paso === "mazo") return `<div class="hab"><h3>Conectado a «${esc(red.juego.nombre)}»</h3><p>${esc(red.juego.descripcion)}</p><label class="c"><span>Tu mazo</span><select id="red-mazo">${opciones(Object.fromEntries(red.mazos.map((m, i) => [i, m.nombre])), 0)}</select></label><div class="fila">${bot("redListo", "Listo para jugar", "", "fuerte")}${bot("redCancelar", "Salir")}</div></div>`;
    if (!hayRed()) return `<p>El juego en línea no está disponible en esta vista. ${window.claude?.use ? "Necesitas haber iniciado sesión en claude.ai." : "Ábrelo con la app o desde una dirección segura (https)."}</p>`;
    return `${red?.error ? `<ul class="prob"><li class="g">${esc(red.error)}</li></ul>` : ""}<div class="dos"><div class="hab"><h3>Crear sala</h3><p>Sirve para jugar, pasar mazos e intercambiar cartas.</p><div>${bot("redCrear", "Crear sala", "", "fuerte")}</div></div><div class="hab"><h3>Entrar a una sala</h3><label class="c"><span>Código de la sala</span><input id="red-unir" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><div>${bot("redUnir", "Entrar")}</div></div></div><small>${cap.room ? "La otra persona abre esta misma página con su cuenta de Claude. Debes haberla compartido con ella con permiso de colaborador." : "Hace falta internet en los dos equipos. La sala pasa por un servidor público de mensajes; lo que se envía va cifrado."}</small>`;
  }
  const redPinta = x => { red = { ...red, ...x }; if (vista === "jugar" && !partida) pintar(); };
  const redFalla = e => { if (red?.enlace) red.enlace.cerrar(); red = { error: e?.message || "No se pudo conectar." }; if (vista === "jugar" && !partida) pintar(); };
  function redCortar() { const x = red; red = null; if (x?.abort) x.abort.abort(); if (x?.enlace) x.enlace.cerrar(); }
  function abrirMesa(op) { $("partida").hidden = false; $("vista").inert = document.querySelector("header").inert = true; if (lab) lab.va = false; /* Solo hay premios jugando contra la IA o en una sala, y en el juego que tienes abierto. */
    const vale = ["ia", "anfitrion", "invitado"].includes(op.modo) && op.juego.id === J.id, rival = op.enlace ? red?.suyo?.ficha : null;
    partida = new Partida($("partida"), { alFinal: vale ? gano => premio(gano, rival) : null, alAbandonar: vale ? () => { L.abandonar(colDe()); colGuarda(); } : null, ...op, salir }); window.partidaActual = partida; }
  /* Los dos entraron: se saludan y quedan en la sala hasta que empiece una partida. */
  function enSala(en, anfitrion) {
    const trato = new Canje.Trato({ anfitrion, enviar: m => en.enviar(m), existe: id => J.cartas.some(c => c.id === id), puedo: doy => Canje.puede(colDe(), doy), cambio: () => redPinta({}),
      aplicar: (doy, recibo) => { if (!Canje.canjear(colDe(), doy, recibo)) return false; colGuarda(); nota("Intercambio hecho"); return true; } });
    red = { paso: "sala", enlace: en, anfitrion, trato }; pintar(); en.alCerrar = t => redFalla(new Error(t));
    en.alProgreso = p => { const x = document.querySelector("#vista [role=status]"); if (x && !red?.trato.yo) x.textContent = `Recibiendo: ${Math.round(p * 100)} %`; };
    en.escuchar(async m => {
      if (!red || red.enlace !== en) return;
      if (m.t === "hola") { const f = m.ficha || {}; return redPinta({ suyo: { juego: String(m.juego), nombre: String(m.nombre).slice(0, 50), ficha: { jugador: String(f.jugador || "").slice(0, 40), gimnasio: String(f.gimnasio || "").slice(0, 30), maestro: f.maestro === true } } }); }
      if (m.t === "juego" && !anfitrion) return recibirJuego(en, m.juego);
      if (m.t === "listo" && anfitrion) return empezarSala(en, m.mazo);
      if (m.juego !== J.id) return;
      if (m.t === "mazo") { const cartas = Canje.limpia(m.cartas, id => J.cartas.some(c => c.id === id)); if (cartas) redPinta({ llegado: { nombre: String(m.nombre).slice(0, 40), cartas } }); return; }
      if (red.suyo?.juego === J.id) trato.recibir(m);
    });
    /* Cada mensaje de cartas lleva el juego: si alguien cambia de juego, se ignora. */
    trato.op.enviar = m => en.enviar({ ...m, juego: J.id });
    en.enviar({ t: "hola", juego: J.id, nombre: J.nombre, ficha: L.ficha(colDe(), esPokemon()) });
  }
  /* Por qué no se puede empezar la partida en esta sala, o "" si se puede. */
  const noSeJuega = () => !red.suyo ? "Saludando…" : red.suyo.juego !== J.id && (deFabrica(J.id) || deFabrica(red.suyo.juego)) ? "Abran los dos el mismo juego." : !L.puedeRetar(L.ficha(colDe(), esPokemon()), red.suyo.ficha) ? "Un líder de todos los gimnasios solo combate contra otro líder de todos los gimnasios." : "";
  function invitarAJugar() {
    if (noSeJuega()) return;
    const en = red.enlace, j = C.normalizar(J), mio = j.mazos[+prep.a], buenos = j.mazos.filter(m => !C.validarMazo(j, m).length), us = new Set([j.tema.reverso, ...buenos.flatMap(m => Object.keys(m.cartas)).map(i => j.cartas.find(c => c.id === i)?.imagen)]), env = { ...j, mazos: buenos, imagenes: Object.fromEntries(Object.entries(j.imagenes).filter(([k]) => us.has(k))) };
    if (j.cartas.length > 200) { const ids = new Set(buenos.flatMap(m => Object.keys(m.cartas))); for (const c of j.cartas) if (ids.has(c.id)) for (const h of c.habilidades) if (h.carta) ids.add(h.carta); env.cartas = j.cartas.filter(c => ids.has(c.id)); }
    redPinta({ esperando: { j, mio, buenos }, msg: "Enviando el juego. La otra persona está eligiendo mazo." }); en.enviar({ t: "juego", juego: env });
  }
  async function empezarSala(en, mazo) {
    const x = red.esperando; if (!x || partida) return; const suyo = x.buenos[mazo]; if (!suyo) return;
    await Arte.cargar(x.j); await Arte.pedirMazos(x.j, [x.mio, suyo]); en.alRecibir = null; abrirMesa({ juego: x.j, modo: "anfitrion", mazos: [x.mio, suyo], empieza: prep.empieza === "azar" ? undefined : +prep.empieza, enlace: en });
  }
  async function recibirJuego(en, juego) {
    let j; try { j = C.normalizar(juego); } catch (e) { return redFalla(e); } if (!j.mazos.length) return redFalla(new Error("El juego recibido no trae mazos."));
    await Arte.cargar(j); en.alRecibir = null; vista = "jugar"; prep.modo = "linea"; redPinta({ paso: "mazo", juego: j, mazos: j.mazos });
  }
  async function redCrear() {
    try {
      const ab = new AbortController(), listo = c => redPinta({ paso: "espera", titulo: "Sala creada", codigo: c, msg: "Esperando a que entre. No cierres esta pantalla." }); red = { abort: ab, paso: "espera", titulo: "Creando la sala" }; pintar();
      enSala(cap.room ? await Red.sala(cap.room, Red.codigo(), true, listo, ab.signal) : await Red.crearSala(listo, ab.signal), true);
    } catch (e) { if (red) redFalla(e); }
  }
  async function redUnir() {
    const c = $("red-unir").value.trim(); if (!c) return nota("Escribe el código que te enviaron.");
    try {
      const ab = new AbortController(); red = { paso: "espera", titulo: "Buscando la sala", abort: ab }; pintar();
      enSala(cap.room ? await Red.sala(cap.room, c, false, null, ab.signal) : await Red.entrar(c, ab.signal), false);
    } catch (e) { if (red) redFalla(e); }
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
    dialogo(`<h2>${solo ? "Importar lista de cartas" : "Crear un juego"}</h2>${solo ? "" : `<label class="c"><span>Se parece a</span><select id="i-base">${opciones(Object.fromEntries(Plantillas.bases.map(t => [t.id, t.nombre])), "mitos")}</select><small>Lo que tus reglas no digan se toma de aquí.</small></label>${zona("reglas", "Reglas", `Una por línea, como «Vida: 8000» o «Mazo: 40».${cap.sample ? " También puedes subir el manual y pulsar «Convertir con Claude»." : ""}`, "ej-reglas")}`}
      ${zona("cartas", solo ? "Listado" : "Listado de cartas", "Excel, CSV o texto pegado.", "ej-cartas")}${FMT}<div class="c"><span>Imágenes de las cartas (opcional)</span><small>Elige todas a la vez. Se asignan por nombre: el del archivo debe coincidir con la carta o con la columna «archivo».</small><div class="fila"><label class="arch">Elegir imágenes<input type="file" id="i-img" accept="image/*" multiple></label></div><label class="t"><input type="checkbox" id="i-comp"> <span>Las imágenes ya son la carta completa, con marco y texto</span></label><small id="i-img-n"></small></div>${solo ? `<fieldset class="op"><legend>Cartas que ya existen</legend><label><input type="radio" name="i-modo" value="agregar" checked><b>Añadir</b><small>Conserva las actuales y actualiza las del mismo nombre.</small></label><label><input type="radio" name="i-modo" value="reemplazar"><b>Reemplazar</b><small>Usa solo las de tu listado.</small></label></fieldset>` : ""}
      <p id="i-e" class="malo" role="alert"></p><div class="fila"><button class="fuerte" value="si">${solo ? "Importar" : "Crear juego"}</button><button value="no">Cancelar</button></div>`, d => {
      (async () => {
        const err = d.querySelector("#i-e"); err.textContent = "";
        try {
          const modo = solo ? d.querySelector("[name=i-modo]:checked").value : "reemplazar", inf = []; let j = J;
          if (!solo) { const x = Importar.reglas(d.querySelector("#i-reglas").value, d.querySelector("#i-base").value); j = x.juego; inf.push(...x.informe); }
          const t = d.querySelector("#i-cartas").value.trim(), filas = t ? Importar.csv(t) : null; let R = null; if (filas) { R = Importar.cartas(j, filas, modo); j = R.juego; inf.push(...R.informe); } else if (solo || !j.cartas.length) throw new Error("Falta el listado de cartas: elige un archivo o pégalo.");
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
const nivel = x => x.rareza === "epica" ? 3 : x.rareza === "rara" ? K.mito(J) ? 1 : 2 : K.rareza(x) === "Infrecuente" ? 1 : 0, sale = () => { const s = sobre; if (s?.paso === "pila" && s.k < s.ids.length - 1) Efectos.carta(document.querySelector(".turno"), nivel(J.cartas.find(c => c.id === s.ids[s.k]))); };
  const rar = x => K.tamano(J) === 11 ? K.rareza(x) : { comun: "Común", rara: "Rara", epica: "Épica" }[x.rareza];
  const impide = () => { const e = C.revisar(J).filter(p => p.grave).map(p => `${p.donde}: ${p.msg}`); if (!J.mazos.length) e.push("Crea al menos un mazo."); for (const i of new Set(prep.modo === "linea" ? [+prep.a] : [+prep.a, +prep.b])) { const m = J.mazos[i]; if (m) for (const x of C.validarMazo(J, m)) e.push(`El mazo ${m.nombre} ${x}.`); } return e; };

  /* --- Pintado --- */
  let previa = null, lienzoP = null, giro = { x: 0, y: 0, act: false }, ver = 0;
  const obs = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { obs.unobserve(e.target); mini(e.target); } }, { rootMargin: "200px" });
  /* Dibuja ya con lo que haya y repite cuando llegue la imagen de la galería. */
  const conImagen = (j, c, f) => { f(); if (Arte.falta(j, c)) Arte.pedir(j, c).then(ok => ok && f()); };
  let reverso = null; const dorsoChico = cv => { const k = JSON.stringify(J.tema) + J.nombre[0]; if (reverso?.k !== k) { const x = document.createElement("canvas"); Arte.dorso(x, J); reverso = { k, x }; } cv.width = 144; cv.height = 202; cv.getContext("2d").drawImage(reverso.x, 0, 0, 144, 202); };
  const mini = cv => { if (cv.dataset.sobre) return Arte.sobre(cv, J, edSobre, K.tamano(J), sobreArte); if (cv.dataset.dorso) return cv.closest(".falta") ? dorsoChico(cv) : Arte.dorso(cv, J); if (cv.dataset.muestra) { const j = muestras[cv.dataset.muestra]; const c = portada(j)[0]; return conImagen(j, c, () => cv.isConnected && Arte.dibujar(cv, j, c, { escala: .6 })); } const c = J.cartas.find(x => x.id === cv.dataset.mini); if (c) conImagen(J, c, () => cv.dataset.mini === c.id && Arte.dibujar(cv, J, c, { escala: cv.dataset.grande ? 1.4 : .6 })); };
  const minis = () => document.querySelectorAll("[data-mini],[data-dorso],[data-muestra],[data-sobre]").forEach(c => obs.observe(c));
  function tema() {
    const s = document.documentElement.style, lum = c => { const [r, g, b] = Arte.hex(c).map(v => (v /= 255) <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
    s.setProperty("--mesa", J.tema.mesa); s.setProperty("--borde", J.tema.borde); s.setProperty("--sm", lum(J.tema.mesa) > .2 ? "#14191a" : "#fff"); s.setProperty("--sb", lum(J.tema.borde) > .2 ? "#1b1a17" : "#fff"); $("titulo").textContent = J.nombre || "TCG Simulator";
  }
  function pintar() {
    const f = document.activeElement?.id, st = $("vista").scrollTop, ab = [...document.querySelectorAll("#vista details")].map(d => d.open), mismo = $("vista").dataset.v === vista, colF = document.querySelector(".ficha")?.scrollTop, colI = document.querySelector(".indice")?.scrollTop;
    if (!J.cartas.some(c => c.id === sel)) sel = (J.cartas.find(c => c.tipo === "criatura" && c.rareza === "epica") || J.cartas.find(c => c.tipo === "criatura") || J.cartas[0])?.id || null;
    /* Las cartas de Pokémon y de Mitos y Leyendas no se editan: el editor es solo para juegos propios. */
    if (J.galeria && CREAR.includes(vista)) vista = "inicio"; const ed = CREAR.includes(vista); if (ed) crear = vista; tema(); const enPortada = vista === "portada"; if (enPortada) $("titulo").textContent = "TCG Simulator"; $("nav").innerHTML = (enPortada ? [] : ["inicio", "jugar", "coleccion", "sobres", "mazos", ...(J.galeria ? [] : ["crear"])]).map(k => bot("ir", VISTAS[k] || "Crear", `data-v="${k === "crear" ? crear : k}" ${k === vista || (k === "crear" && ed) ? 'aria-current="page"' : ""}`)).join("");
    document.querySelector(".hist").hidden = !ed && vista !== "mazos"; $("sub").hidden = !ed; $("sub").innerHTML = CREAR.map(k => bot("ir", VISTAS[k], `data-v="${k}" ${k === vista ? 'aria-current="page"' : ""}`)).join("");
    $("vista").innerHTML = V[vista](); $("vista").dataset.v = vista; $("vista").scrollTop = mismo ? st : 0;
    if (mismo) { const d = document.querySelectorAll("#vista details"); if (d.length === ab.length) d.forEach((x, i) => x.open = ab[i] || x.open); const a = document.querySelector(".ficha"), b = document.querySelector(".indice"); if (a) a.scrollTop = colF; if (b) b.scrollTop = colI; }
    if (f && f !== "vista") $(f)?.focus({ preventScroll: true });
    minis(); botones(); if (vista === "cartas") ponerPrevia(); if (vista === "juego" || vista === "portada") proyectos();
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
    const c = J.cartas.find(x => x.id === sel); if (!lienzoP) return; if (Arte.falta(J, c)) Arte.pedir(J, c).then(ok => ok && sel === c.id && vista === "cartas" && mostrar());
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
  async function abrir(j, ok) { if (reloj) await guardar(); J = Propias.poner(alDia(C.normalizar(j))); atras = []; alante = []; sel = mazoSel = lab = null; prep.a = 0; prep.b = 1; filtro = { q: "", tipo: "", fac: "", ed: "" }; tope = 60; await Arte.cargar(J); if (vista === "portada") vista = "inicio"; luego(); pintar(); if (ok) nota(ok); }
  /* Copias guardadas de los juegos de muestra que ya no están. */
  const RETIRADO = /^base_(mitos|liga|arcano|duelo|blanco)$/;
  async function proyectos() { let l = []; try { l = (await tx("readonly", s => s.getAll())).filter(p => !RETIRADO.test(p.id)); } catch { } const m = $("mios"), d = $("proyectos"), pro = l.filter(p => !/^base_/.test(p.id)); if (m && vista === "portada") m.innerHTML = pro.length ? `<select id="j-propio" aria-label="Tus juegos">${opciones(Object.fromEntries(pro.sort((a, b) => b.fecha - a.fecha).map(p => [p.id, p.nombre])))}</select><div class="fila">${bot("abrirPropio", "Abrir mi juego")}</div>` : ""; else if (m) m.innerHTML = pro.length ? `<p><b>Tus juegos</b></p><div class="fila">${pro.sort((a, b) => b.fecha - a.fecha).slice(0, 12).map(p => p.id === J.id && vista !== "portada" ? `<button type="button" disabled>${esc(p.nombre)} (abierto)</button>` : bot("abrir", esc(p.nombre), `data-id="${esc(p.id)}"`)).join("")}</div>` : ""; if (!d) return; d.innerHTML = l.sort((a, b) => b.fecha - a.fecha).map(p => `<div class="fase"><div><b>${esc(p.nombre)}</b><br><small>${new Date(p.fecha).toLocaleString("es")}</small></div><div class="fila">${p.id === J.id ? "<small>Abierto</small>" : bot("abrir", "Abrir", `data-id="${esc(p.id)}"`) + bot("borrarProy", "Eliminar", `data-id="${esc(p.id)}" data-n="${esc(p.nombre)}"`, "malo")}</div></div>`).join("") || "<p>Aún no hay ninguno guardado.</p>"; }
  const json = () => JSON.stringify(podar(C.normalizar(J)), null, 1);
  async function exportar() {
    /* En la app de Android (sin internet) no hay descargas de archivos. */
    if (location.hostname === "taller.local") return nota("En la app no se exportan archivos. Para respaldar un mazo usa «Copiar lista» en Mazos.");
    const n = (J.nombre.normalize("NFD").replace(/[^\w ]/g, "").trim().replace(/ +/g, "_") || "juego").toLowerCase() + ".json", b = new Blob([json()], { type: "application/json" });
    if (window.claude?.use) { const d = await Promise.race([window.claude.use("downloads"), new Promise(f => setTimeout(f, 6000, null))]); if (!d) return nota("Aquí no se puede descargar. Usa «Copiar JSON»."); try { await d.save({ filename: n, data: b }); nota("Archivo exportado"); } catch { nota("No se guardó el archivo."); } return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function dialogo(h, f) { const d = $("dialogo"); d.innerHTML = `<form method="dialog">${h}</form>`; d.onclose = () => { d.onclose = null; }; d.querySelector("form").onsubmit = e => { e.preventDefault(); if (e.submitter?.value === "no" || f(d, e.submitter?.value) !== false) d.close(); }; d.showModal(); d.scrollTop = 0; }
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

  function subirImagen(dicho, f0) {
    const i = document.createElement("input"); i.type = "file"; i.accept = "image/*";
    i.onchange = async () => { const f = i.files[0]; if (!f) return; try { const k = C.id("i"), d = await reducir(f, 640); await Arte.cargar({ cartas: [], tema: {}, imagenes: { [k]: d } }); estructura(j => { j.imagenes[k] = d; f0(j, k); }); nota(dicho); } catch { nota("No se pudo leer esa imagen."); } }; i.click();
  }
  /* Muchas imágenes de una vez para las cartas de una edición. */
  function imagenesLote() {
    const l = eds(), sin = l.find(e => J.cartas.some(c => c.edicion === e && !c.imagen)), v = filtro.ed || sin || l[0];
    dialogo(`<h2>Subir imágenes de cartas</h2><p>Elige todas a la vez. Cada archivo debe llamarse como su carta («Hotei.jpg») o como su número («1.jpg»). Se guardan solo en este dispositivo.</p>${l.length > 1 ? `<label class="c"><span>Edición</span><select id="l-ed">${opciones(Object.fromEntries(l.map(e => [e, e])), v)}</select></label>` : ""}<div class="fila"><label class="arch">Elegir imágenes<input type="file" id="l-img" accept="image/*" multiple></label></div><small id="l-n"></small><label class="t"><input type="checkbox" id="l-comp" checked> <span>Las imágenes ya son la carta completa, con marco y texto</span></label><p id="l-e" class="malo" role="alert"></p><div class="fila"><button class="fuerte" value="si">Asignar</button><button value="no">Cancelar</button></div>`, d => {
      (async () => {
        const er = d.querySelector("#l-e"), ims = [...d.querySelector("#l-img").files], e = d.querySelector("#l-ed")?.value; if (!ims.length) { er.textContent = "Elige al menos una imagen."; return; }
        const em = Object.entries(Importar.porEdicion(J.cartas.filter(c => !e || c.edicion === e), ims.map(f => f.name))), comp = d.querySelector("#l-comp").checked, pon = {}; if (!em.length) { er.textContent = "Ningún nombre de archivo coincide con una carta de esta edición."; return; }
        let n = 0, mal = 0; for (const [id, k] of em) { er.textContent = `Preparando ${++n} de ${em.length}`; try { pon[id] = [C.id("i"), await reducir(ims[k], em.length > 60 ? 360 : 540)]; } catch { mal++; } }
        await Arte.cargar({ imagenes: Object.fromEntries(Object.values(pon)) }); d.close();
        estructura(j => { for (const c of j.cartas) if (pon[c.id]) { const [k, u] = pon[c.id]; j.imagenes[k] = u; c.imagen = k; c.completa = comp; } });
        const otras = ims.length - em.length; nota(`${em.length - mal} imágenes asignadas${otras ? `; ${otras} no coinciden con ninguna carta` : ""}${mal ? `; ${mal} no se pudieron leer` : ""}.`);
      })(); return false;
    });
    const a = $("dialogo").querySelector("#l-img"); a.onchange = () => $("dialogo").querySelector("#l-n").textContent = `${a.files.length} elegidas`;
  }
  /* Un juego de la galería guardado hace tiempo trae las reglas de entonces: se ponen las actuales una vez y se conserva todo lo demás. */
  const REVISION = 25;
  /* Habilidades que se programaron después de guardar: solo en cartas que seguían pendientes y sin tocar. */
  const sinEjecutar = c => !!c.pendiente || (c.ataques || []).some(a => a.x) || (c.poderes || []).some(p => !p.k);
  const CRUZADAS = { co045: "coste", co047: "robo", co048: "otorgar", co049: "raza", co080: "buscar", co082: "potenciar", co096: "recurso", es075: "silenciar", es079: "barajar_mazo" };
  function habilitar(j, n, hay) {
    let k = 0, fotos = 0; j.palabras.push(...n.palabras.filter(p => !j.palabras.some(x => x.id === p.id)));
    for (const c of n.cartas) { const v = hay.get(c.id); if (!v) continue; if (c.sub && !v.sub) v.sub = c.sub;
      /* Pokémon: la carta que antes no ejecutaba algo toma las reglas nuevas y conserva su imagen. */
      if (/^(base|gym|neo)/.test(c.id) && sinEjecutar(v) && !sinEjecutar(c)) { const suyo = { imagen: v.imagen, edicion: v.edicion }; for (const q in v) if (!(q in c)) delete v[q]; Object.assign(v, c, suyo.imagen ? suyo : { edicion: suyo.edicion }); k++; continue; }
      /* Delfos da Oros virtuales: antes los ponía desde el mazo. */
      if (c.id === "el022" && v.habilidades.some(h => h.efecto === "recurso_fijo")) { v.habilidades = c.habilidades; k++; }
      /* La Espada Real de Cofradía es Oro Inicial. */
      if (c.id === "co065" && c.palabras.includes("oro_inicial") && !v.palabras.includes("oro_inicial")) { v.palabras = [...v.palabras, "oro_inicial"]; k++; }
      /* Cofradía: el listado traía habilidades cruzadas. Solo se cambia la que sigue como se copió. */
      if (v.habilidades.length === 1 && v.habilidades[0].efecto === CRUZADAS[c.id]) { v.habilidades = c.habilidades; k++; }
      /* El Reto: Hefesto y Hércules tenían la habilidad del otro (se reconoce por cuánto suman). */
      if (v.habilidades.length === 1 && v.habilidades[0].efecto === "potenciar" && v.habilidades[0].n === { el040: 3, el106: 1 }[c.id]) { v.habilidades = c.habilidades; k++; }
      /* Mundo Gótico: Calixto y Cachorro traían los números cambiados, y el Tótem de Magma potenciaba también al rival. */
      const antes = { mu164: [1, 1], mu165: [0, 2] }[c.id]; if (antes && v.fuerza === antes[0] && v.coste === antes[1]) { v.fuerza = c.fuerza; v.coste = c.coste; k++; }
      if (c.id === "mu128" && v.habilidades.length === 1 && v.habilidades[0].objetivo === "todas") { v.habilidades = c.habilidades; k++; }
      /* Gnomos Burlones: su coste X es destruir un Aliado. */
      if (c.id === "el020" && v.habilidades.length === 1 && v.habilidades[0].efecto === "destruir" && !v.habilidades[0].exige) { v.habilidades = c.habilidades; k++; }
      /* Ilustraciones nuevas: solo donde no hay una imagen propia. */
      if (c.imagen && c.imagen !== v.imagen && (!v.imagen || v.imagen.includes("/"))) { v.imagen = c.imagen; v.completa = c.completa; v.ambiente = c.ambiente; fotos++; } if (!v.pendiente || c.pendiente || v.habilidades.length || v.palabras.some(p => p !== "unica" && p !== "sin_limite")) continue; for (const q of ["habilidades", "palabras", "pendiente", "enRival"]) if (c[q] === undefined) delete v[q]; else v[q] = c[q]; k++; }
    if (fotos) setTimeout(() => { nota(`${fotos} cartas tienen ahora su ilustración.`); luego(); }, 1500);
    return k;
  }
  function alDia(j) {
    if (!j.galeria || (j.revision || 0) >= REVISION) return j; const t = Plantillas.map(t => t.crear()).find(t => t.galeria && t.cartas[0].id === (j.cartas[0] || {}).id); j.revision = REVISION; if (!t) return j;
    const n = C.normalizar(t), r = n.reglas, hay = new Map(j.cartas.map(c => [c.id, c])), tapa = !j.tema.reverso && n.tema.reverso && (j.tema.reverso = n.tema.reverso, j.imagenes[n.tema.reverso] = n.imagenes[n.tema.reverso]), nuevos = n.mazos.filter(m => m.id.startsWith("ed_") && !j.mazos.some(x => x.id === m.id)), suma = j.mazos.push(...nuevos), eds = new Set(n.cartas.filter(c => hay.has(c.id)).map(c => c.edicion)), alta = habilitar(j, n, hay), mas = n.cartas.filter(c => !hay.has(c.id) && !eds.has(c.edicion));
    /* Ediciones que no existían cuando se guardó: se suman sin tocar las cartas, los mazos ni las imágenes que ya había. */
    if (mas.length) {
      for (const c of n.cartas) if (hay.has(c.id) && c.edicion) hay.get(c.id).edicion = c.edicion;
      j.facciones.push(...n.facciones.filter(f => !j.facciones.some(x => x.id === f.id))); j.palabras.push(...n.palabras.filter(p => !j.palabras.some(x => x.id === p.id)));
      const nuevas = new Set(mas), propias = j.cartas.filter(c => !n.cartas.some(x => x.id === c.id)); j.cartas = [...n.cartas.map(c => hay.get(c.id) || (nuevas.has(c) ? c : null)).filter(Boolean), ...propias]; if (/Ragnarok: 599/.test(j.descripcion)) j.descripcion = n.descripcion;
      setTimeout(() => { nota(`Se agregaron ${mas.length} cartas de ediciones nuevas${alta ? ` y ${alta} cartas ya usan su habilidad` : ""}. Tus mazos siguen igual.`); luego(); }, 300);
    } else if (alta) setTimeout(() => { nota(`${alta} cartas ya usan su habilidad en la partida. Tus mazos siguen igual.`); luego(); }, 300);
    else if (JSON.stringify(r) !== JSON.stringify(j.reglas)) { j.reglas = r; setTimeout(() => { nota("Se actualizaron las reglas de este juego. Tus mazos siguen igual."); luego(); }, 300); } j.reglas = r; return j;
  }

  /* Rasgar deslizando por encima del sobre. */
  { let x0 = null; document.addEventListener("pointerdown", e => x0 = e.target.closest?.("button.paquete") ? e.clientX : null); document.addEventListener("pointermove", e => { if (x0 !== null && Math.abs(e.clientX - x0) > 60) { x0 = null; A.rasgar(); } }); }
  /* --- Acciones --- */
  const A = {
    cambiarJuego: () => { vista = "portada"; pintar(); $("vista").scrollTop = 0; },
    elegir: async d => { await A.base(d); vista = "inicio"; pintar(); $("vista").scrollTop = 0; },
    respaldar: () => descargarRespaldo(), restaurar: () => restaurarRespaldo(),
    abrirDe: () => { edSobre = $("col-sobre")?.value || edSobre; sobre = null; vista = "sobres"; pintar(); $("vista").scrollTop = 0; },
    gimnasio: () => { const c = colDe(); c.gimnasio = $("g-nom").value.trim().slice(0, 30); colGuarda(); nota("Nombre guardado"); pintar(); },
    reclamar: () => {
      const c = colDe(), i = +$("col-premio").value, t = c.premios[i]; if (!t) return;
      const ops = t === "mazo" ? J.mazos.filter(m => !tieneMazo(m) && !C.validarMazo(J, m).length).map(m => [m.id, m.nombre]) : eds().map(e => [e, e]);
      if (!ops.length) return nota(t === "mazo" ? "Ya tienes todos los mazos del juego." : "Este juego no tiene ediciones.");
      dialogo(`<h2>${L.PREMIOS[t]}</h2><label class="c"><span>${t === "mazo" ? "Mazo" : "Edición"}</span><select id="p-cual">${opciones(Object.fromEntries(ops))}</select></label><div class="fila"><button class="fuerte" value="si">Reclamar</button><button value="no">Después</button></div>`, dlg => {
        const v = dlg.querySelector("#p-cual").value, m = t === "mazo" && J.mazos.find(x => x.id === v);
        if (!L.reclamar(c, i, t === "mazo" ? { mazo: v, cartas: cartasDeMazo(m) } : t === "coleccion" ? { cartas: K.album(J, v).map(x => x.id) } : { edicion: v })) return;
        colGuarda(); nota("Premio entregado"); pintar();
      });
    },
    /* Antes de jugar se elige con qué mazo y contra cuál. */
    yaJugar: () => {
      let ed = "";
      const van = () => J.mazos.map((m, i) => [i, m]).filter(([, m]) => tieneMazo(m) && (esMio(m) ? Object.values(m.cartas).some(n => n) : !C.validarMazo(J, m).length && (!ed || edMazo(m) === ed)));
      /* Los mazos propios incompletos se ofrecen igual: se completan al jugar. */
      const ops = v => opMazos(van().map(([i, m]) => [i, C.validarMazo(J, m).length ? { ...m, nombre: `${m.nombre} (${Object.values(m.cartas).reduce((a, b) => a + b, 0)} de ${J.reglas.tamanoMazo}, se completa)`, mio: true } : m]), v);
      if (!van().length) { if (!colDe().inicio) return inicioMazo(); vista = "jugar"; return pintar(); }
      let a = (van().find(([, m]) => m.id === mazoSel) || van().find(([, m]) => esMio(m)) || van()[0])[0];
      dialogo(`<h2>Elige tu mazo</h2>${eds().length > 1 ? `<label class="c"><span>Mazos de la edición</span>${selEd("y-ed", "", "Todas las ediciones")}</label>` : ""}<label class="c"><span>Juegas con</span><select id="y-mio">${ops(a)}</select></label><label class="c"><span>La máquina juega con</span><select id="y-rival">${opRivales(a, rival || "azar")}</select></label><div class="fila"><button class="fuerte" value="si">Jugar</button><button value="no">Cancelar</button></div>`, (d, boton) => {
        const i = +d.querySelector("#y-mio").value, v = d.querySelector("#y-rival").value; mazoSel = J.mazos[i].id;
        if (C.validarMazo(J, J.mazos[i]).length) { A.completar(); if (C.validarMazo(J, J.mazos.find(m => m.id === mazoSel)).length) { vista = "mazos"; pintar(); nota("No se pudo completar: revisa los avisos del mazo."); return; } }
        /* «Sorpresa» respeta la edición elegida. */
        const l = [...d.querySelectorAll("#y-rival option")].map(o => o.value).filter(x => x !== "azar" && !/^x_/.test(x) && !esMio(J.mazos[+x])); rival = v === "azar" && ed && l.length ? l[Math.floor(Math.random() * l.length)] : v; A.probar(); rival = v;
      });
      const d = $("dialogo"), mio = d.querySelector("#y-mio"), re = d.querySelector("#y-rival"), sel = d.querySelector("#y-ed");
      mio.onchange = () => { const v = re.value === String(a) ? mio.value : re.value; a = +mio.value; re.innerHTML = opRivales(a, v, ed); };
      if (sel) sel.onchange = () => { ed = sel.value; const v = re.value; mio.innerHTML = ops(a); if (mio.value === "" && van().length) mio.selectedIndex = 0; a = +mio.value; re.innerHTML = opRivales(a, v, ed); };
    },
    enLinea: () => { prep.modo = "linea"; vista = "jugar"; pintar(); },
    guia: () => dialogo(`<h2>Cómo se juega</h2>${K.guia(J).map(s => `<h3>${esc(s.t)}</h3>${(s.p || []).map(p => `<p>${esc(p)}</p>`).join("")}${s.l ? `<dl class="gl">${s.l.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl>` : ""}`).join("")}<div class="fila"><button class="fuerte" value="si">Jugar ahora</button><button value="no">Cerrar</button></div>`, () => { setTimeout(() => A.yaJugar()); }),
    base: async d => { const id = "base_" + d.id; if (J.id === id) return $("vista").scrollTo({ top: 0, behavior: "smooth" }); let p = null; try { p = await tx("readonly", s => s.get(id)); } catch { } await abrir(p ? p.juego : { ...elegibles().find(t => t.id === d.id).crear(), id }); $("vista").scrollTop = 0; },
    masCartas: () => { tope += 60; pintar(); },
    abrirSobre: () => { const c = colDe(), n = +$("s-n")?.value || cuantos; if ((c.inv[edSobre] || 0) < n) return nota(`No tienes ${n > 1 ? n + " sobres" : "ningún sobre"} de ${edSobre}. Cómpralos por ${PRECIO_SOBRE.toLocaleString("es")} cada uno o gana combates.`); const ids = Array.from({ length: n }, () => K.abrirSobre(J, Math.random, edSobre)).flat(); if (!ids.length) return nota("Este juego aún no tiene cartas para los sobres."); c.inv[edSobre] -= n; const tenia = { ...c.cartas }, nuevas = new Set(); ids.forEach((x, i) => { if (!tenia[x]) { nuevas.add(i); tenia[x] = 1; } }); K.sumar(c, ids); colGuarda(); sobreArte = Math.floor(Math.random() * 1e6); sobre = { id: J.id, ids, nuevas, vistas: new Set(), k: 0, paso: n > 1 ? "todas" : "cerrado" }; pintar(); $("vista").scrollTop = 0; },
    comprarSobre: () => { const c = colDe(); if (c.monedas < PRECIO_SOBRE) return nota(`Te faltan monedas: un sobre cuesta ${PRECIO_SOBRE.toLocaleString("es")}.`); c.monedas -= PRECIO_SOBRE; c.inv[edSobre] = (c.inv[edSobre] || 0) + 1; colGuarda(); nota(`Compraste un sobre de ${edSobre}.`); pintar(); },
    comprarMazo: () => { const c = colDe(), m = J.mazos.find(x => x.id === $("col-compra").value); if (!m) return; if (esMio(m) || c.mazos.includes(m.id)) return nota("Ya tienes ese mazo."); if (c.monedas < PRECIO_MAZO) return nota(`Te faltan monedas: un mazo cuesta ${PRECIO_MAZO.toLocaleString("es")}.`); c.monedas -= PRECIO_MAZO; c.mazos.push(m.id); K.sumar(c, cartasDeMazo(m)); colGuarda(); nota(`Compraste «${m.nombre}». Sus cartas están en tu colección.`); pintar(); },
    jugarMazo: () => { mazoSel = $("col-mazo").value; A.yaJugar(); },
    editarEste: () => { mazoSel = $("col-mazo").value; vista = "mazos"; pintar(); },
    rasgar: () => { const p = document.querySelector("button.paquete"); if (!p || sobre?.paso !== "cerrado" || p.classList.contains("roto")) return; p.classList.add("roto"); Efectos.rasga(p); const s = sobre; setTimeout(() => { if (sobre !== s) return; s.paso = "pila"; if (vista === "sobres" && !partida) { pintar(); sale(); } }, matchMedia("(prefers-reduced-motion:reduce)").matches ? 150 : 1150); },
    siguiente: () => { const s = sobre; if (!s || s.paso !== "pila") return; const ult = s.k === s.ids.length - 1; if (ult && !s.vistas.has(s.k)) { s.vistas.add(s.k); const el = document.querySelector(".turno"), v = nivel(J.cartas.find(c => c.id === s.ids[s.k])); el?.classList.remove("tapada"); el?.classList.add("va", "n" + v); setTimeout(() => el?.isConnected && Efectos.carta(el, v), 260); setTimeout(() => { const t = document.querySelector("p.centro[role=status]"); if (sobre !== s || s.paso !== "pila" || !t) return; const x = J.cartas.find(c => c.id === s.ids[s.k]); t.innerHTML = `<b>${esc(x.nombre)}</b><br>${s.k + 1} de ${s.ids.length} · ${rar(x)}${s.nuevas.has(s.k) ? " · Nueva" : ""}`; el?.setAttribute("aria-label", x.nombre + ". Toca para seguir"); }, 650); return; } if (ult) s.paso = "todas"; else s.vistas.add(s.k++); pintar(); sale(); }, sonido: () => { Efectos.sonido(!Efectos.suena); pintar(); },
    verSobre: () => { if (sobre) { sobre.paso = "todas"; pintar(); } }, subirSobre: () => subirImagen("Sobre cambiado", (j, k) => j.tema.sobres = [...(j.tema.sobres || []).filter(s => s.e !== edSobre), { e: edSobre, k }]), sinSobre: () => estructura(j => j.tema.sobres = (j.tema.sobres || []).filter(s => s.e !== edSobre)),
    
    verCarta: d => { const c = J.cartas.find(x => x.id === d.id); dialogo(`<canvas id="v-c" role="img" aria-label="${esc(c.nombre)}" style="width:min(100%,300px);justify-self:center;border-radius:14px"></canvas><h3>${esc(c.nombre)}</h3>${c.pendiente ? `<p>${esc(c.pendiente)}</p><p><small>Esta habilidad aún no se ejecuta en la partida.</small></p>` : ""}${c.poderes.length || c.pasos.length || c.ataques.some(a => a.pide) || c.ambiente && J.galeria && c.da ? Arte.lineas(J, c).map(l => `<p>${esc(l.t)}</p>`).join("") : c.habilidades.map(h => `<p>${esc(C.textoHabilidad(J, h))}</p>`).join("")}<div class="fila"><button value="no">Cerrar</button></div>`, () => { }); conImagen(J, c, () => $("v-c") && Arte.dibujar($("v-c"), J, c, { escala: 2 })); },
    ir: d => { if (d.v === "sobres") { const c = colDe(); if (!c.inv[edSobre]) edSobre = Object.keys(c.inv).find(e => c.inv[e] > 0) || edSobre; } if (d.v === "cartas" && vista === "cartas") editando = false; vista = d.v; pintar(); }, carta: d => { sel = d.id; editando = true; pintar(); const f = document.querySelector(".ficha"); if (f) f.scrollTop = 0; $("vista").scrollTop = 0; }, todas: () => { editando = false; pintar(); },
    otra: d => { const l = visibles(), i = l.findIndex(c => c.id === sel); if (l.length) sel = l[(i + +d.d + l.length) % l.length].id; pintar(); },
    filtra: d => { filtro[d.k] = d.v; if (d.k === "tipo") { const una = !d.v || d.v === "criatura"; if (!una) filtro.etapa = ""; if (!una && !(d.v === "recurso" && J.reglas.recurso === "unidas")) filtro.fac = ""; } tope = 60; pintar(); for (const b of document.querySelectorAll('[data-a="filtra"][aria-pressed="true"]')) { const f = b.closest(".corre"); if (f) f.scrollLeft = b.offsetLeft - f.offsetLeft - 60; if (b.dataset.k === d.k) b.focus({ preventScroll: true }); } },
    paso: d => { const i = $(idc(d.r)), v0 = leer(d.r), sal = v0 >= 1000 ? 100 : v0 >= 100 || (v0 >= 20 && +i.max > 999) ? 10 : 1, v = Math.min(+i.max, Math.max(+i.min, v0 + +d.d * sal)); if (v === leer(d.r)) return; cambiar(() => escribir(d.r, v), d.r); i.value = v; refrescar(d.r); },
    nuevaCarta: () => { const id = C.id("c"); sel = id; editando = true; filtro = { q: "", tipo: "", fac: "", ed: "" }; estructura(j => j.cartas.push({ id, nombre: "Carta nueva", tipo: "criatura", coste: 2, fuerza: 2, vida: 2, faccion: j.facciones[0].id, semilla: Math.floor(Math.random() * 9e5), motivo: Object.keys(C.MOTIVOS)[Math.floor(Math.random() * Object.keys(C.MOTIVOS).length)] })); const n = document.querySelector(".ficha input"); if (n) { n.focus({ preventScroll: true }); n.select(); } },
    duplicar: () => { const id = C.id("c"), c = J.cartas.find(c => c.id === sel); sel = id; estructura(j => j.cartas.push({ ...structuredClone(c), id, nombre: (c.nombre + " (copia)").slice(0, 40) })); nota("Carta duplicada"); },
    borrarCarta: () => { const id = sel; editando = false; estructura(j => j.cartas = j.cartas.filter(c => c.id !== id)); nota("Carta eliminada. Puedes deshacerlo."); },
    palabra: d => estructura(() => { const c = leer(d.r); c.palabras = c.palabras.includes(d.id) ? c.palabras.filter(x => x !== d.id) : [...c.palabras, d.id]; }),
    masHab: d => estructura(() => leer(d.r).push({ cuando: "al_entrar", efecto: "robar", n: 1 })), quitar: d => estructura(() => leer(d.r).splice(+d.i, 1)),
    subirReverso: () => subirImagen("Reverso cambiado", (j, k) => j.tema.reverso = k), sinReverso: () => estructura(j => { const o = J.galeria && Plantillas.map(t => t.crear()).find(t => t.galeria && t.cartas[0].id === J.cartas[0].id); if (o && o.tema.reverso) { j.tema.reverso = o.tema.reverso; j.imagenes[o.tema.reverso] = o.imagenes[o.tema.reverso]; } else delete j.tema.reverso; }), sinImagen: d => estructura(() => leer(d.r).imagen = ""), subir,
    fase: d => estructura(j => { const [f] = j.fases.splice(+d.i, 1); j.fases.splice(+d.i + +d.d, 0, f); }), masFase: d => estructura(j => { const f = { tipo: d.t, nombre: C.FASES[d.t].nombre }, k = j.fases.findIndex(x => x.tipo === "final"); j.fases.splice(k < 0 || d.t === "final" ? j.fases.length : k, 0, f); }),
    masPalabra: () => { estructura(j => j.palabras.push({ nombre: "Palabra nueva", regla: "", habilidades: [] })); const l = document.querySelectorAll("#vista details.hab"); const u = [...l].filter(x => x.querySelector('[data-r="palabras"]')).pop(); if (u) { u.open = true; u.querySelector("input").focus(); } },
    masFaccion: () => estructura(j => j.facciones.push({ nombre: "Facción nueva", color: "#4f7f8c" })),
    editarMazo: () => { const m = J.mazos[+prep.a]; if (!m) return; mazoSel = m.id; vista = "mazos"; pintar(); $("vista").scrollTop = 0; },
    editarGuardado: () => { mazoSel = $("m-mio").value; pintar(); $("m-cartas")?.scrollIntoView(); },
    guardarMazo: async () => { const m = J.mazos.find(x => x.id === mazoSel); if (!m) return; await guardar(); if (!guardable) return nota("No se pudo guardar en este navegador. Usa «Copiar lista» para no perder el mazo."); guardado = huella(m); pintar(); nota(`«${m.nombre}» quedó guardado`); },
    mazo: d => { mazoSel = d.id; pintar(); }, masMazo: q0 => {
      const con = new Set(J.cartas.filter(c => c.tipo === "criatura").map(c => c.faccion)), fa = Object.fromEntries(J.facciones.filter(f => con.has(f.id)).map(f => [f.id, f.nombre]));
      dialogo(`<h2>Crear mazo</h2><label class="c"><span>Nombre</span><input id="n-nom" maxlength="40" value="Mi mazo ${J.mazos.length + 1}"></label><label class="c"><span>Empezar con</span><select id="n-modo">${opciones({ vacio: "Elegir yo cada carta", lista: "Una lista en texto", armado: "Un mazo armado, listo para jugar", mias: "Las cartas de mis sobres", ...Object.fromEntries(J.mazos.map((m, i) => ["c" + i, "Copia de " + m.nombre])) }, q0?.m || "vacio")}</select></label><div id="n-lista" class="previa"><div class="fila"><label class="arch">Elegir archivo .txt<input type="file" id="n-arch" accept="text/plain,.txt"></label><small id="n-arch-n" aria-live="polite"></small></div><label class="c"><span>Lista del mazo</span><textarea id="n-txt" rows="7" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Una carta por línea:&#10;4 Nombre de la carta&#10;2 Otra carta (Edición 15)"></textarea><small>Pega la lista. La edición y el número son opcionales.</small></label><div id="n-ver" class="previa" aria-live="polite"></div></div><div id="n-arma" hidden><div class="dos"><label class="c"><span>Facción</span><select id="n-fac">${opciones(fa, Object.keys(fa)[0])}</select></label>${eds().length > 1 ? `<label class="c"><span>Edición</span>${selEd("n-ed", "", "La que mejor calce")}</label>` : ""}</div><small>Después cambias las cartas que quieras.</small></div><small id="n-mias" hidden>Usa solo las cartas y copias que te salieron. Los recursos son libres. Si no alcanza, el mazo queda incompleto y puedes abrir más sobres.</small><p id="n-e" class="malo" role="alert"></p><div class="fila"><button class="fuerte" value="si">Guardar mazo</button><button value="no">Cancelar</button></div>`, d => {
        const id = C.id("m"), modo = d.querySelector("#n-modo").value, fac = d.querySelector("#n-fac").value, nombre = (!tocado && modo === "lista" && leida?.nombre) || d.querySelector("#n-nom").value.trim() || "Mi mazo"; let m = { id, nombre, cartas: {}, mio: true };
        if (modo === "lista") { leer(); m.cartas = Lista.cartas(leida); if (!Object.keys(m.cartas).length) { d.querySelector("#n-e").textContent = "Pega una lista con al menos una carta del juego."; return false; } }
        if (modo === "mias") { m.cartas = K.armarMazo(J, colDe()); if (!K.progreso(J, colDe()).tengo) { d.querySelector("#n-e").textContent = "Todavía no tienes cartas: abre algunos sobres primero."; return false; } }
        if (modo === "armado") { const de = J.cartas.filter(c => c.tipo === "criatura" && c.faccion === fac), n = {}; de.forEach(c => n[c.edicion || ""] = (n[c.edicion || ""] || 0) + 1); m = C.completarMazo(J, m, [fac], d.querySelector("#n-ed")?.value || Object.keys(n).sort((a, b) => n[b] - n[a])[0]); } else if (modo[0] === "c") m.cartas = { ...J.mazos[+modo.slice(1)].cartas };
        mazoSel = id; vista = "mazos"; tope = 60; filtro = { q: "", tipo: "", fac: "", ed: "" }; estructura(j => j.mazos.push(m)); prep.a = J.mazos.length - 1; $("vista").scrollTop = 0; if (modo === "vacio") $("m-cartas")?.scrollIntoView(); guardar().then(() => guardable && nota(`«${nombre}» quedó guardado`));
      });
      const d = $("dialogo"), q = s => d.querySelector(s); let leida = null, texto = null, tocado = false, t = 0;
      const cuenta = () => { const n = Object.values(Lista.cartas(leida)).reduce((a, b) => a + b, 0), er = C.validarMazo(J, { cartas: Lista.cartas(leida) }); q("#n-cuenta").innerHTML = `<h3>${n} de ${J.reglas.tamanoMazo} cartas</h3>${er.length ? `<ul class="prob">${er.map(e => `<li>El mazo ${esc(e)}.</li>`).join("")}</ul><small>Puedes guardarlo igual y corregirlo después.</small>` : "<p>Listo para jugar.</p>"}`; };
      const leer = () => {
        clearTimeout(t); const v = q("#n-txt").value; if (v === texto) return; texto = v; leida = Lista.leer(J, v); q("#n-e").textContent = ""; if (!v.trim()) return void (q("#n-ver").innerHTML = "");
        const de = i => J.cartas.find(c => c.id === i), ver = i => { const c = de(i); return `${c.nombre}${c.edicion ? ` · ${c.edicion}` : ""}${c.tipo === "criatura" && J.galeria && !C.sinCoste(J.reglas) ? "" : c.tipo === "criatura" && c.vida ? ` · ${c.vida} de vida` : ""}${(c.ataques || []).length ? ` · ${c.ataques.map(a => a.nombre).join(", ")}` : ""}`; }, ops = l => l.map(i => [i, ver(i)]);
        const fila = (x, k, i) => `<li class="${k === "dudas" ? "duda" : ""}"><b>${x.n}</b><span>${k === "dudas" ? `No reconozco «${esc(x.texto)}»` : esc(de(x.id).nombre)}</span>${x.nota ? `<small>${esc(x.nota)}</small>` : ""}${x.ops.length > (k === "dudas" ? 0 : 1) ? `<select data-k="${k}" data-n="${i}" aria-label="Versión de ${esc(x.texto)}">${k === "dudas" ? '<option value="">Dejarla fuera</option>' : ""}${ops(x.ops).map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join("")}</select>` : k === "dudas" ? "<small>Queda fuera del mazo.</small>" : ""}</li>`;
        q("#n-ver").innerHTML = `<div id="n-cuenta"></div><ul>${leida.dudas.map((x, i) => fila(x, "dudas", i)).join("")}${leida.lineas.map((x, i) => fila(x, "lineas", i)).join("")}</ul>${leida.corto ? "<small>La lista es muy larga: se leyeron las primeras 200 líneas.</small>" : ""}`; if (leida.nombre && !tocado) q("#n-nom").value = leida.nombre; cuenta();
      };
      q("#n-arch").onchange = async e => {
        const f = e.target.files[0]; e.target.value = ""; if (!f) return; if (f.size > 100000) return void (q("#n-e").textContent = "El archivo es demasiado grande para ser una lista de mazo.");
        const b = await f.arrayBuffer(); let t; try { t = new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { t = new TextDecoder("windows-1252").decode(b); } // el Bloc de notas antiguo guarda en ANSI
        q("#n-txt").value = t; q("#n-arch-n").textContent = f.name; if (!tocado) q("#n-nom").value = f.name.replace(/\.[^.]*$/, "").slice(0, 40) || q("#n-nom").value; leer();
      };
      q("#n-txt").oninput = () => { clearTimeout(t); t = setTimeout(() => d.open && leer(), 350); }; q("#n-nom").oninput = () => tocado = true;
      q("#n-ver").onchange = e => { const s = e.target; leida[s.dataset.k][+s.dataset.n].id = s.value; cuenta(); };
      const modos = () => { const v = q("#n-modo").value; q("#n-lista").hidden = v !== "lista"; q("#n-arma").hidden = v !== "armado"; q("#n-mias").hidden = v !== "mias"; q("#n-e").textContent = ""; }; q("#n-modo").onchange = modos; modos();
    },
    probar: () => {
      const i = J.mazos.findIndex(m => m.id === mazoSel), v = $("m-rival")?.value ?? rival, l = J.mazos.map((m, q) => q).filter(q => q !== i && !esMio(J.mazos[q]) && !C.validarMazo(J, J.mazos[q]).length), x = v === "azar" && mezclas().length && Math.random() < .3 ? mezclas()[Math.floor(Math.random() * mezclas().length)][0] : v, mezcla = /^x_/.test(x) ? deMezcla(x) : null;
      prep.modo = "ia"; prep.a = i; prep.b = mezcla ? i : v === "azar" || !J.mazos[+x] ? l.length ? l[Math.floor(Math.random() * l.length)] : i : +x; prep.empieza = "azar"; A.jugar({ mezcla });
    },
    completarYa: () => { const v = $("m-rival").value; rival = v; A.completar(); if (C.validarMazo(J, J.mazos.find(m => m.id === mazoSel)).length) return nota("No se pudo completar: revisa los avisos del mazo."); A.probar(); },
    listaMazo: async () => { const m = J.mazos.find(m => m.id === mazoSel), t = Lista.escribir(J, m); try { await navigator.clipboard.writeText(t); nota("Lista copiada"); } catch { dialogo(`<h2>Lista de «${esc(m.nombre)}»</h2><label class="c"><span>Selecciona y copia</span><textarea rows="12" readonly>${esc(t)}</textarea></label><div class="fila"><button class="fuerte" value="si">Cerrar</button></div>`, () => { }); $("dialogo").querySelector("textarea").select(); } },
    copia: d => estructura(j => { const m = editable(j); m.cartas[d.id] = Math.max(0, (m.cartas[d.id] || 0) + +d.d); }),
    completar: () => (arriba = {}) && estructura(j => { editable(j); const i = j.mazos.findIndex(m => m.id === mazoSel); j.mazos[i] = C.completarMazo(j, j.mazos[i]); }), vaciar: () => estructura(j => editable(j).cartas = {}),
    jugar: async d => { if (impide().length) return; const j = C.normalizar(J), ms = [j.mazos[+prep.a], d?.mezcla || j.mazos[+prep.b]]; await Arte.cargar(j); if (j.galeria) { const t = setTimeout(() => nota("Trayendo las cartas"), 500); await Arte.pedirMazos(j, ms); clearTimeout(t); $("nota").classList.remove("va"); } abrirMesa({ juego: j, modo: prep.modo, mazos: ms, empieza: prep.empieza === "azar" ? undefined : +prep.empieza }); },
    importarLista: () => importador(true), imagenesLote, importarTodo: () => importador(false), redCrear, redUnir, redCancelar: () => { redCortar(); pintar(); },
    redCopiar: async () => { try { await navigator.clipboard.writeText(red.codigo); nota("Código copiado"); } catch { $("red-cod").select(); nota("Selecciona el código y cópialo."); } },
    redJugar: () => invitarAJugar(),
    redEnviar: () => { const i = +$("red-enviar").value, m = J.mazos[i]; if (!m) return; red.envia = i; red.enlace.enviar({ t: "mazo", juego: J.id, nombre: m.nombre, cartas: Object.fromEntries(Object.entries(m.cartas).filter(([, n]) => n > 0)) }); nota(`Enviaste «${m.nombre}»`); },
    redGuardar: () => { const x = red.llegado; red.llegado = null; estructura(j => j.mazos.push({ id: "m_" + Date.now().toString(36), nombre: x.nombre, cartas: x.cartas, mio: true })); nota(`Guardaste «${x.nombre}» en tus mazos`); },
    redDescartar: () => redPinta({ llegado: null }),
    redAnadir: () => { const id = $("red-carta").value, t = red.trato; red.carta = id; t.ofrecer({ ...t.mia, [id]: (t.mia[id] || 0) + 1 }); },
    redQuitar: d => { const t = red.trato, o = { ...t.mia }; if (!--o[d.id]) delete o[d.id]; t.ofrecer(o); },
    redAceptarCambio: () => red.trato.aceptar(),
    redListo: () => { const i = +$("red-mazo").value, en = red.enlace; if (red.juego.galeria) Arte.pedirMazos(red.juego, [red.juego.mazos[i]]); abrirMesa({ juego: red.juego, modo: "invitado", mazos: [], enlace: en }); en.enviar({ t: "listo", mazo: i }); },
    masAtaque: d => estructura(() => leer(d.r).push({ nombre: "Golpe", coste: 1, propias: 0, dano: 20 })), efectoAtaque: d => estructura(() => { const a = leer(d.r); a.hab = a.hab ? null : { cuando: "al_atacar", efecto: "robar", n: 1 }; }), resuelto: d => estructura(() => leer(d.r).pendiente = ""),
    simular, parar: () => { if (lab) lab.va = false; pintar(); }, exportar, importar,
    copiar: async () => { try { await navigator.clipboard.writeText(json()); nota("JSON copiado"); } catch { nota("El navegador no permitió copiar."); } },
    abrirPropio: () => A.abrir({ id: $("j-propio").value }),
    abrir: async d => { try { const p = await tx("readonly", s => s.get(d.id)); await abrir(p.juego); } catch { nota("No se pudo abrir ese proyecto."); } },
    borrarProy: d => confirmar(`¿Eliminar «${d.n}»? No se puede deshacer.`, "Eliminar", async () => { try { await tx("readwrite", s => s.delete(d.id)); } catch { } try { localStorage.removeItem("taller-col-" + d.id); } catch { } proyectos(); }),
  };
  function salir() { partida.cerrar(); partida = null; if (red) redCortar(); $("partida").hidden = true; $("vista").inert = document.querySelector("header").inert = false; if (["jugar", "inicio", "sobres"].includes(vista)) pintar(); }
  document.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) A[b.dataset.a](b.dataset); });
  $("deshacer").onclick = () => mover(atras, alante); $("rehacer").onclick = () => mover(alante, atras);
  addEventListener("keydown", e => { if (partida || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z" || /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) return; e.preventDefault(); e.shiftKey ? mover(alante, atras) : mover(atras, alante); });
  $("vista").addEventListener("input", e => {
    const t = e.target, r = t.dataset.c; if (t.id === "m-q") { filtro.q = t.value; tope = 60; pintar(); const q = $("m-q"); q.focus(); q.setSelectionRange(q.value.length, q.value.length); return; } if (t.id === "c-q") { filtro.q = t.value; pintar(); const q = $("c-q"); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } return; } if (t.id === "b-q") { filtro.q = t.value; $("rejilla").innerHTML = rejilla(); return minis(); }
    if (!r || t.tagName === "SELECT" || /radio|checkbox/.test(t.type)) return; if (t.type === "number") { if (t.dataset.op && t.value === "") { cambiar(() => escribir(r, undefined), r); return refrescar(r); } const v = Number(t.value); if (t.value === "" || !Number.isInteger(v) || v < +t.min || v > +t.max) return; cambiar(() => escribir(r, v), r); } else cambiar(() => escribir(r, t.value), r); refrescar(r);
  });
  $("vista").addEventListener("change", e => {
    const t = e.target, r = t.dataset.c; if (t.id === "m-mas") { const v = t.value; t.value = ""; if (v) A[v]({ r: "mazos", i: t.dataset.i }); return; } if (t.id === "s-n") { cuantos = +t.value; return; } if (t.id === "m-mio") return; if (t.id === "m-cual") { mazoSel = t.value; return pintar(); } if (t.id === "m-rival") { rival = t.value; return; } if (t.dataset.cuantas) return estructura(j => { editable(j).cartas[t.dataset.cuantas] = +t.value; }); if (/^m-(tipo|fac|ed)$/.test(t.id)) { filtro[t.id.slice(2)] = t.value; tope = 60; return pintar(); } if (t.id === "s-ed") { edSobre = t.value; sobre = null; sobreArte = Math.floor(Math.random() * 1e6); return pintar(); } if (/^c-(tipo|rar|ed)$/.test(t.id)) { filtro[t.id.slice(2)] = t.value; return pintar(); } if (t.id === "b-tipo" || t.id === "b-fac" || t.id === "b-ed") { filtro[t.id.slice(2)] = t.value; $("rejilla").innerHTML = rejilla(); return minis(); }
    if (t.dataset.j) { prep[t.dataset.j] = t.value; return pintar(); }
    if (!r) return; if (t.type === "number") { t.value = leer(r) ?? ""; return; } if (t.tagName === "SELECT" || t.type === "radio") estructura(() => escribir(r, t.value)); else if (t.type === "checkbox") estructura(() => escribir(r, t.checked));
  });

  /* --- Arranque --- */
  async function iniciar(d) {
    let j = null; try { if (d?.juego && !RETIRADO.test(d.juego.id)) j = C.normalizar(d.juego); } catch { }
    if (j) { vista = Object.hasOwn(VISTAS, d.vista) ? d.vista : vista; sel = d.sel; mazoSel = d.mazo; } else { try { const id = localStorage.getItem("taller-ultimo"), p = id && await tx("readonly", s => s.get(id)); const visto = localStorage.getItem("taller-primera"); localStorage.setItem("taller-primera", "1"); if (p && !RETIRADO.test(id) && (visto || !/^base_/.test(id))) j = C.normalizar(p.juego); } catch { } }
    if (!j) { j = Plantillas[0].crear(); j.id = "base_" + Plantillas[0].id; j.revision = REVISION; sel = portada(j)[0]?.id; }
    J = Propias.poner(alDia(j)); if (!d?.juego) vista = "portada"; const letras = ['600 30px "Grenze Gotisch"', '500 20px Grenze', '700 20px Grenze', 'italic 500 20px Grenze'];
    await Arte.cargar(J); pintar(); Promise.allSettled(letras.map(l => document.fonts.load(l, "aáñ"))).then(() => { if (vista === "cartas") mostrar(); minis(); });
  }
  const hot = window.claude?.hot; if (hot?.snapshot) hot.snapshot(() => ({ juego: podar(J), vista, sel, mazo: mazoSel }));
  if (hot?.ready) hot.ready(iniciar); else iniciar(hot?.data ?? {});
}
