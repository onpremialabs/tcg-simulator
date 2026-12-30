"use strict";
/* Interacción de una partida: traduce toques a acciones del motor y eventos a animación. */
(function (g) {
  /* Centro de la mesa con zonas: algo arriba, para dejar sitio a la mano. */
  const MEDIO = .72;
  const M = g.Motor, C = g.Catalogo, esperar = ms => new Promise(f => setTimeout(f, ms * Partida.ritmo));
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const FOIL = { comun: 0, rara: .45, epica: 1 };

  const dueno = (i, j) => i.de ?? j;
  class Partida {
    static ritmo = 1;
    /* Se puede apagar en el menú de la partida. */
    static anima = (() => { try { return localStorage.getItem("taller-anima") !== "no"; } catch { return true; } })();
    /* op: {juego, mazos:[a,b], modo:"ia"|"dos"|"ver"|"anfitrion"|"invitado", empieza, salir, enlace}
       En línea manda el navegador anfitrión; el invitado pide jugadas y recibe solo lo que puede ver. */
    constructor(raiz, op) {
      this.r = raiz; this.op = op; this.juego = op.juego;
      raiz.innerHTML = `<button class="lado" id="p-rival" type="button"></button>
        <div class="tablero"><canvas id="p-lienzo" aria-label="Tablero de la partida"></canvas><div id="p-zonas" aria-hidden="true"></div><div id="p-hud" aria-hidden="true"></div><div id="p-flota" aria-hidden="true"></div><div id="p-aviso" aria-hidden="true"></div><button type="button" class="menu-arena" data-p="hoja" aria-label="Menú">Menú</button></div>
        <div id="p-mensaje" role="status"></div><div class="lado mio"><div id="p-yo"></div><div id="p-botones"></div></div>
        <div id="p-hoja" class="hoja" hidden></div><div id="p-elige" class="hoja" hidden></div><div id="p-cortina" hidden></div>`;
      this.$ = i => raiz.querySelector("#p-" + i);
      this.cv = this.$("lienzo");
      try { this.esc = new Escena(this.cv, { alMedir: () => this.P && this.sincronizar(), alRestaurar: () => this.P && this.sincronizar() }); this.esc.tema = this.juego.tema; this.esc.calma = !Partida.anima; }
      catch (e) { this.esc = null; this.cv.parentElement.classList.add("sinGL"); }
      /* Con activa y banca, la mesa ocupa toda la pantalla y casi no hay texto. */
      this.limpio = !!this.esc && this.juego.reglas.combate === "activa"; raiz.classList.toggle("limpia", this.limpio); this.hud = new Map();
      if (this.limpio) { this.esc.op.antes = () => this.pintarHud(); raiz.querySelector(".menu-arena").textContent = "☰"; }
      this.$("rival").onclick = () => this.tocarRival();
      raiz.onclick = e => { if (performance.now() - (this.abierto || 0) < 350) return; const b = e.target.closest("[data-p]"); if (b) this.boton(b.dataset.p, b.dataset); };
      if (this.esc) this.punteros();
      if (op.enlace) { this.cola = Promise.resolve(); op.enlace.escuchar(m => this.cola = this.cola.then(() => this.fin ? 0 : op.modo === "anfitrion" ? this.pedida(m) : this.estado(m)).catch(e => console.error(e))); op.enlace.alCerrar = t => !this.fin && this.cortado(t); }
      if (op.modo === "invitado") { this.yo = 1; this.vez = 1; this.historial = []; this.ocupado = true; this.limpiar(); this.mensaje("Esperando al anfitrión"); } else this.nueva();
    }
    /* Dejar un combate sin terminar (salir o reiniciar) se avisa; si se cortó la conexión, no. */
    abandono() { if (this.P && this.P.E.ganador === null && !this.cortada && this.op.alAbandonar) this.op.alAbandonar(); }
    cerrar() { this.fin = true; if (this.alVer) this.alVer(); this.vez = 0; if (this.esc) this.esc.cerrar(); this.r.classList.remove("limpia"); this.r.innerHTML = ""; this.r.onclick = null; }
    nueva() {
      const m = this.op.modo, n = m === "dos" ? ["Jugador 1", "Jugador 2"] : m === "ver" ? ["IA 1", "IA 2"] : m === "anfitrion" ? ["Anfitrión", "Invitado"] : ["Tú", "La IA"];
      this.vez = (this.vez || 0) + 1; this.rep = null; this.P = M.crear(this.juego, ...this.op.mazos, { nombres: n, empieza: this.op.empieza, preparativos: true });
      this.premio = undefined; this.historial = []; this.yo = m === "dos" ? M.decide(this.P) : 0; this.limpiar(); this.ocupado = false;
      if (this.esc) { this.esc.cartas.clear(); this.esc.puntos = []; }
      this.$("hoja").hidden = this.$("cortina").hidden = true; const log = this.tomarLog(), ev = this.P.E.ev.splice(0).filter(x => x.t === "reparte"); this.difundir({ inicio: 1, log, ev });
      if (ev.length && this.esc) { const vez = this.vez, vivo = () => !this.fin && vez === this.vez; this.ocupado = this.animando = true; this.mostrarJugada(null, null, 0, ev, vivo).then(() => { if (!vivo()) return; this.ocupado = this.animando = false; this.seguir(); }); return; }
      this.sincronizar(); this.aviso(this.P.E.preparativos && !this.P.E.turno ? "Preparativos" : this.preparando() ? this.P.E.pendiente.t === "moneda" ? "¿Quién parte?" : "Preparación" : this.P.E.activo === this.yo && m !== "ver" ? "Empiezas tú" : `Empieza ${this.P.E.js[this.P.E.activo].nombre}`); this.seguir();
    }
    limpiar() { this.sel = null; this.tributo = null; this.zoom = null; this.objetivo = null; this.ataque = new Set(); this.pares = {}; this.$("elige").hidden = true; }
    tomarLog() { const l = this.P.E.log.splice(0); this.anotar(l); return l; }
    anotar(l) { this.historial.push(...l); if (this.historial.length > 400) this.historial.splice(0, 200); }
    miTurno() { return !this.ocupado && this.P.E.ganador === null && this.op.modo !== "ver" && M.decide(this.P) === this.yo; }
    fase() { return M.fase(this.P).tipo; }
    /* Rejilla de cartas: para elegir una (libre: puede no elegir) o solo para mirarlas. */
    rejilla(titulo, cs, op) {
      const e = this.$("elige"); e.hidden = false; e.innerHTML = `<div class="tit"><h2>${esc(titulo)}</h2>${op.boton ? `<button type="button" class="fuerte" data-p="${op.boton[0]}">${esc(op.boton[1])}</button>` : ""}</div><div class="rej">${cs.map(x => x.txt ? `<button type="button" class="opcion" data-p="elige" data-u="${x.uid}">${esc(x.txt)}</button>` : `<button type="button" data-p="${op.elige ? "elige" : op.ver ? "verCarta" : "nada"}" data-u="${x.uid}" aria-label="${esc((this.P.idx[x.c] || {}).nombre || "Carta")}"><canvas></canvas>${x.nota ? `<small>${esc(x.nota)}</small>` : ""}</button>`).join("") || "<p>No hay cartas.</p>"}</div>`;
      this.visor = op.ver ? { titulo, cs, op } : null; const con = cs.filter(x => !x.txt); e.querySelectorAll("canvas").forEach((cv, i) => { const c = this.P.idx[con[i].c]; if (!c) return; Arte.dibujar(cv, this.juego, c, { escala: .8 }); if (Arte.falta(this.juego, c)) Arte.pedir(this.juego, c).then(() => cv.isConnected && Arte.dibujar(cv, this.juego, c, { escala: .8 })); });
    }
    verOros() { this.rejilla(`Elige tu ${this.juego.reglas.nombreRecurso} inicial`, this.P.E.pendiente.ops, { elige: true }); }
    /* Una carta boca arriba en grande, con su texto. Vuelve a la zona desde la que se abrió. */
    leerCarta(id, volver, uid) {
      const c = this.P.idx[id], e = this.$("elige"); if (!c || c.id[0] === "?") return; const l = Arte.lineas(this.juego, c), b = uid && M.buscar(this.P, uid), usa = b && b.z === "recursos" && b.j === this.yo && this.miTurno() && (!this.P.E.pendiente || this.P.E.pendiente.t === "guerra") ? M.activables(this.P, b.i) : []; e.hidden = false;
      e.innerHTML = `<div class="tit"><h2>${esc(c.nombre)}</h2><button type="button" class="fuerte" data-p="${volver ? "volverZona" : "cierraTexto"}">${volver ? "Volver" : "Cerrar"}</button></div><div class="lee"><canvas role="img" aria-label="${esc(c.nombre)}"></canvas><div class="texto">${usa.map(a => `<button type="button" class="fuerte" data-p="usarOro" data-u="${uid}" data-k="${a.k}">${a.h.coste ? `Usar por ${a.h.coste}` : "Usar su habilidad"}</button>`).join("")}${l.map(x => `<p>${esc(x.t)}</p>`).join("") || "<p>Sin habilidad.</p>"}${c.pendiente && this.juego.galeria ? "<p><small>Esta habilidad aún no se ejecuta en la partida.</small></p>" : ""}</div></div>`;
      const cv = e.querySelector("canvas"), di = () => cv.isConnected && Arte.dibujar(cv, this.juego, c, { escala: 1.6 }); di(); if (Arte.falta(this.juego, c)) Arte.pedir(this.juego, c).then(di); e.scrollTop = 0;
    }
    /* Pone en pantalla la decisión que espera el motor. */
    plantear() {
      const p = this.miTurno() && this.P.E.pendiente; if (!p || p.t !== "elegir") return; if (p.modo === "paso") { const n = p.titulo + (p.mesa && p.libre ? ", o ninguno" : ""); if (p.mesa) { if (!this.objetivo) this.objetivo = { ac: { t: "elegir" }, lista: p.ops.map(o => o.uid), texto: n, fijo: true, libre: p.libre }; } else if (this.esc && this.$("elige").hidden) this.rejilla(n, p.ops, { elige: true, boton: p.libre ? ["ninguna", "Ninguna"] : null }); return; } const de = p.fuente && this.P.idx[p.fuente.c] ? this.P.idx[p.fuente.c].nombre : "";
      if (p.modo === "objetivo" && !p.ops.some(o => (M.buscar(this.P, o.uid) || {}).z === "recursos")) { if (!this.objetivo) this.objetivo = { ac: { t: "elegir" }, lista: p.ops.map(o => o.uid), texto: `${de}: elige un objetivo`, fijo: true }; }
      else if (p.titulo) { if (this.esc && this.$("elige").hidden) this.rejilla(p.titulo, p.ops, { elige: true, boton: p.libre ? ["ninguna", "Ninguna"] : null }); }
      else if (this.esc && this.$("elige").hidden) this.rejilla(`${de ? de + ": " : ""}${p.modo === "descartar" ? "descarta" : "elige"} ${p.n === 1 ? "una carta" : p.n + " cartas"}`, p.ops, { elige: true, boton: p.libre ? ["ninguna", "Ninguna"] : null });
    }
    nombre(uid) { if (uid === "rival") return this.P.E.js[1 - M.decide(this.P)].nombre; const b = M.buscar(this.P, uid); const o = !b && this.P.E.pendiente && (this.P.E.pendiente.ops || []).find(o => o.uid === uid); return b ? M.carta(this.P, b.i).nombre : o ? o.txt || this.P.idx[o.c].nombre : "?"; }

    /* --- En línea --- */
    difundir(x) { if (this.op.modo === "anfitrion") this.op.enlace.enviar({ t: "estado", E: M.vista(this.P, 1), ...x, ...(x.ev ? { ev: x.ev.map(e => e.t === "ver" && e.j !== 1 ? { t: "nada" } : e) } : {}) }); }
    async pedida(m) {
      if (m.t === "otra" && this.P.E.ganador !== null) return this.nueva(); if (m.t !== "accion" || !m.a || typeof m.a !== "object") return;
      while (this.animando && !this.fin) await esperar(40);
      let e = "No es tu turno"; if (this.P.E.ganador === null && M.decide(this.P) === 1) try { e = M.aplicar(M.clonar(this.P), m.a); } catch { e = "Jugada no válida"; }
      if (e) return this.difundir({ error: e }); const vez = this.vez; this.ocupado = true; await this.ejecutar(m.a); if (vez === this.vez && !this.fin) { this.ocupado = false; this.seguir(); }
    }
    async estado(m) {
      if (m.t !== "estado" || !m.E) return; const N = M.deVista(this.juego, m.E);
      if (m.inicio || !this.P) { this.premio = undefined; this.P = N; this.historial = []; this.limpiar(); if (this.esc) { this.esc.cartas.clear(); } this.$("cortina").hidden = true; this.anotar(m.log || []); this.aviso(N.E.preparativos && !N.E.turno ? "Preparativos" : this.preparando() ? N.E.pendiente.t === "moneda" ? "¿Quién parte?" : "Preparación" : M.decide(N) === 1 ? "Empiezas tú" : "Empieza el anfitrión"); }
      else if (!m.error) { this.ocupado = true; if ((m.ev || []).some(x => x.t === "reparte")) this.P = N; if (this.esc) await this.mostrarJugada(m.a, m.c, m.j, m.ev || []); this.P = N; this.anotar(m.log || []); }
      if (m.inicio && (m.ev || []).length && this.esc) { this.ocupado = true; await this.mostrarJugada(null, null, 0, m.ev); }
      if (this.fin) return; this.limpiar(); this.ocupado = false; this.sincronizar(); if (m.error) this.mensaje(m.error); if (this.P.E.ganador !== null) this.final();
    }
    cortado(t) { this.cortada = true; this.ocupado = true; this.vez++; const c = this.$("cortina"); c.hidden = false; c.innerHTML = `<h2>Partida interrumpida</h2><p>${esc(t)}</p><button type="button" class="fuerte" data-p="salir">Salir</button>`; }

    /* --- Ciclo --- */
    preparando() { return !!this.juego.reglas.bancaInicial && !this.P.E.turno; }
    async seguir() {
      const vez = this.vez;
      while (!this.fin && vez === this.vez && this.P.E.ganador === null) {
        const d = M.decide(this.P), ia = this.op.modo === "ver" || (this.op.modo === "ia" && d === 1);
        if (!ia && this.op.modo !== "invitado" && this.P.E.pendiente && /^(voltear|empezar)$/.test(this.P.E.pendiente.t)) { this.ocupado = true; this.pintar(); await this.ejecutar(M.acciones(this.P)[0]); if (this.fin || vez !== this.vez) return; this.ocupado = false; continue; }
        if (this.op.modo === "anfitrion" && d === 1) { this.ocupado = true; this.sincronizar(); return; }
        if (!ia) {
          if (this.op.modo === "dos" && d !== this.yo) { this.ocupado = true; this.limpiar(); this.cortina(d); }
          else this.sincronizar(); return;
        }
        this.ocupado = true; this.pintar(); await esperar(this.op.modo === "ver" ? 260 : this.preparando() ? 750 : 420); if (this.fin || vez !== this.vez) return;
        await this.ejecutar(g.IA.elegir(this.P)); if (vez !== this.vez) return; this.ocupado = false;
      }
      if (!this.fin && vez === this.vez) this.final();
    }
    async hacer(a) {
      if (!this.miTurno()) return; const vez = this.vez; this.ocupado = true; this.limpiar();
      if (this.op.modo === "invitado") { this.op.enlace.enviar({ t: "accion", a }); return this.sincronizar(); }
      const e = await this.ejecutar(a); if (this.fin || vez !== this.vez) return; this.ocupado = false; if (e) { this.mensaje(e); this.sincronizar(); return; } this.seguir();
    }
    async ejecutar(a) {
      const P = this.P, j = M.decide(P), vez = this.vez, vivo = () => !this.fin && vez === this.vez; let c = null;
      if (a.t === "jugar" || a.t === "activar") { const b = M.buscar(P, a.uid); c = b && { ...b.i }; }
      const e = M.aplicar(P, a); if (e) return e;
      const log = this.tomarLog(), ev = P.E.ev.splice(0), oculta = c && P.idx[c.c].tipo === "trampa";
      this.difundir({ a: { t: a.t, uid: a.uid }, c: oculta && j === 0 ? { uid: c.uid, c: "?" } : c, j, ev, log });
      this.animando = true; if (this.esc) await this.mostrarJugada(a, c, j, ev, vivo); this.animando = false;
      if (vivo()) { this.sincronizar(); if (this.esc) await esperar(160); }
    }
    async mostrarJugada(a, c, j, ev, vivo = () => !this.fin) {
      if (c && a && a.t === "jugar") { const ver = j === this.yo || (c.c !== "?" && this.P.idx[c.c].tipo !== "trampa"); this.ponerCarta(c, j, { ...this.centro(ver ? 1 : .5), ry: ver ? 0 : Math.PI, orden: 80, zona: "vuelo" }, ver, true); await esperar(j === this.yo ? 380 : 850); }
      const rep = this.rep = ev.some(x => x.t === "reparte") ? { mano: [0, 0], premios: 0, falsa: [null, null], muestra: null } : null;
      try { for (const x of ev) { if (!vivo()) return; await this.animar(x); } } finally { if (this.rep === rep) this.rep = null; }
    }
    pos(uid, j) { const c = this.esc.cartas.get("c" + uid); return c ? [c.x, c.y, c.z + .15] : j === undefined ? null : [0, j === this.yo ? this.yb + 1 : this.yt - .3, .4]; }
    async animar(x) {
      const E = this.esc, t = this.juego.tema.borde;
      if (x.t === "ataque") { const c = x.a === "rival" ? [0, this.lugarDe(x.uid) === this.yo ? this.yt - .5 : this.yb + 1.2] : this.pos(x.a); if (c) { E.embestir("c" + x.uid, c[0], c[1]); await esperar(230); E.chispas(c[0], c[1], .3, t, 26, 1.3); E.sacude = .35; await esperar(150); } }
      else if (x.t === "habilidad") { const o = this.pos(x.uid); for (const u of x.a) { const q = this.pos(u); if (q) E.chispas(...q, t, 12, .7); } if (o) E.chispas(...o, "#ffffff", 8, .5); await esperar(120); }
      else if (x.t === "dano" || x.t === "cura" || x.t === "mejora") {
        const jug = x.uid === undefined, p = jug ? [0, x.j === this.yo ? this.yb + 1.6 : this.yt - 1, .4] : this.pos(x.uid); if (!p) return;
        this.flotar(p, x.t === "dano" ? "−" + x.n : "+" + x.n, x.t); if (jug && x.t === "dano") { E.sacude = Math.min(1, .3 + x.n * .1); E.chispas(...p, "#ff5a4a", 14 + x.n * 4); } await esperar(jug ? 260 : 130);
      } else if (x.t === "barrera") { const p = this.pos(x.uid); if (p) E.chispas(...p, "#ffe9a8", 24); }
      else if (x.t === "une") { const p = this.pos(x.uid); if (p) E.chispas(...p, t, 22, .8); await esperar(120); }
      else if (x.t === "trampa") { const c = this.P.idx[x.c]; this.ponerCarta({ uid: x.uid, c: x.c }, x.j, { ...this.centro(.9), orden: 85, zona: "vuelo" }, true, true); this.aviso("¡Trampa!"); await esperar(c ? 1000 : 0); }
      else if (x.t === "responde") { this.ponerCarta({ uid: x.uid, c: x.c }, x.j, { ...this.centro(.9), orden: 86, zona: "vuelo" }, true, true); this.aviso("¡Respuesta!"); await esperar(1000); }
      else if (x.t === "ver") { if (x.j !== this.yo || this.op.modo === "ver") return; this.rejilla(x.titulo, x.cs.map((c, i) => ({ uid: i, c })), { boton: ["visto", "Seguir"] }); await new Promise(f => this.alVer = f); this.alVer = null; this.$("elige").hidden = true; }
      else if (x.t === "muere") { const p = this.pos(x.uid); if (p) { E.chispas(...p, "#e8e0d0", 30, .8); const c = E.cartas.get("c" + x.uid); if (c) c.d.gris = 1; await esperar(140); } }
      else if (x.t === "moneda") await this.lanzarMoneda(!!x.c, 850, 450);
      else if (x.t === "reparte") await this.repartir(x);
      else if (x.t === "corte") await this.cortarMazos(x);
      else if (x.t === "preparativo") { this.mensaje(x.txt); this.$("botones").innerHTML = ""; this.aviso(x.txt.split(". ").pop().replace(/\.$/, "")); await esperar(2200); }
      else if (x.t === "estado") { const i = M.buscar(this.P, x.uid), p = this.pos(x.uid), e = i && i.i.est; if (p && e) this.flotar(p, e.s ? g.Pasos.ESTADOS[e.s] : "Envenenado", "dano"); await esperar(220); }
      else if (x.t === "cambia") { this.sincronizar(); await esperar(260); }
      else if (x.t === "sorteo") {
        this.mensaje(""); this.$("botones").innerHTML = ""; const quien = this.op.modo === "dos" || this.op.modo === "ver" ? `${x.elige ? "elige" : "empieza"} ${this.P.E.js[x.j].nombre}` : x.j === this.yo ? x.elige ? "eliges tú" : "empiezas tú" : (x.elige ? "elige " : "empieza ") + (this.op.modo === "ia" ? "la IA" : "el rival");
        await this.lanzarMoneda(!x.j, 1900, 1600, quien);
      }
      else if (x.t === "orden") { this.sincronizar(); this.aviso(this.op.modo === "dos" || this.op.modo === "ver" ? `Empieza ${this.P.E.js[x.j].nombre}` : x.j === this.yo ? "Empiezas tú" : this.op.modo === "ia" ? "Empieza la IA" : "Empieza el rival"); await esperar(1300); }
      else if (x.t === "voltea") { if (this.op.modo === "invitado") return; this.sincronizar(); await esperar(1500); }
      else if (x.t === "subita") { this.sincronizar(); this.aviso("Muerte súbita"); await esperar(1200); }
      else if (x.t === "turno") { this.sincronizar(); if (this.op.modo !== "dos" && this.op.modo !== "ver") this.aviso(x.j === this.yo ? "Tu turno" : this.op.modo === "ia" ? "Turno de la IA" : "Turno del rival"); else this.aviso("Turno de " + this.P.E.js[x.j].nombre); await esperar(350); }
    }
    /* Moneda que sube, gira y cae por la cara que decidió el motor. Solo usa transformaciones planas: las de 3D
       no se dibujan bien en algunos teléfonos. Va por JS: así no la apaga el ajuste del sistema. */
    async lanzarMoneda(cara, ms, ver, quien) {
      const m = document.createElement("div"), d = document.createElement("div"), t = document.createElement("p"); m.className = "moneda grande"; const q = this.r.querySelector(".toca"); if (q) q.remove();
      d.innerHTML = '<b>★<small>Cara</small></b><b class="cruz">✕<small>Cruz</small></b>'; t.textContent = "Se lanza la moneda"; m.append(d, t); this.$("flota").parentElement.append(m);
      const [a, z] = d.children, vueltas = ms > 1200 ? 6 : 4, total = (vueltas * 2 + (cara ? 0 : 1)) * Math.PI, poner = k => { const giro = total * (1 - (1 - k) ** 2), c = Math.cos(giro); a.hidden = c < 0; z.hidden = c >= 0; d.style.transform = `translateY(${-170 * Math.sin(Math.PI * k)}px) scale(${1 + .3 * Math.sin(Math.PI * k)}) scaleY(${Math.max(.06, Math.abs(c))})`; };
      if (Partida.anima) { const dura = Math.max(1200, ms) * Partida.ritmo, inicio = performance.now(); for (let k = 0; k < 1 && !this.fin;) { await new Promise(f => requestAnimationFrame(f)); k = dura ? Math.min(1, (performance.now() - inicio) / dura) : 1; poner(k); } }
      poner(1); t.textContent = (cara ? "Cara" : "Cruz") + (quien ? ": " + quien : ""); await esperar(Math.max(ver, 1000)); m.remove();
    }
    /* Los dos mazos se cortan por la mitad y cada uno muestra la carta del corte. */
    async cortarMazos(x) {
      const P = this.P, dos = this.op.modo === "dos" || this.op.modo === "ver", caja = document.createElement("div"), pie = document.createElement("p"), orden = [1 - this.yo, this.yo], paso = Partida.anima ? 1 : 0;
      caja.className = "corte"; this.mensaje(""); this.$("botones").innerHTML = "";
      await Promise.all(x.cs.map(q => Arte.falta(this.juego, P.idx[q.c]) ? Arte.pedir(this.juego, P.idx[q.c]) : 0));
      const lados = orden.map(j => { const l = document.createElement("div"), mazo = document.createElement("div"), bajo = document.createElement("canvas"), alto = document.createElement("canvas"), vista = document.createElement("canvas"), n = document.createElement("span"); mazo.className = "mazos"; bajo.className = "bajo"; alto.className = "alto"; vista.className = "vista"; Arte.dorso(bajo, this.juego); Arte.dorso(alto, this.juego); Arte.dibujar(vista, this.juego, P.idx[x.cs[j].c], { escala: 1 }); vista.hidden = true; mazo.append(bajo, vista, alto); n.textContent = P.E.js[j].nombre; l.append(n, mazo); caja.append(l); return { alto, vista, n, j }; });
      pie.textContent = "Cortando los mazos"; caja.append(pie); this.$("flota").parentElement.append(caja);
      await esperar(500 * paso);
      for (const l of lados) { l.alto.classList.add("aparte"); l.vista.hidden = false; }
      await esperar(1100 * paso);
      for (const l of lados) { l.n.textContent += `: coste ${x.cs[l.j].coste}`; if (l.j === x.j) l.vista.classList.add("gana"); }
      pie.textContent = dos ? `Empieza ${P.E.js[x.j].nombre}` : x.j === this.yo ? "Partes tú" : this.op.modo === "ia" ? "Parte la IA" : "Parte el rival";
      await esperar(2600); caja.remove();
    }
    /* Reparto a la vista: robo carta a carta, manos sin básicos que se enseñan y se repiten, y premios. */
    async repartir(x) {
      const rep = this.rep, vez = this.vez, sigue = () => !this.fin && vez === this.vez && this.rep === rep, R = this.juego.reglas; if (!rep || !this.esc) return; const paso = Partida.anima ? 1 : .25, di = t => this.mensaje(t);
      const robar = async js => { const n = Math.max(...js.map(j => x.manos[j])); for (let k = 1; k <= n && sigue(); k++) { js.forEach(j => rep.mano[j] = Math.min(k, x.manos[j])); this.sincronizar(); di(`Robando ${x.manos[js[0]]} cartas del mazo`); await esperar(190 * paso); } await esperar(500 * paso); };
      const carga = r => [0, 1].forEach(j => { const l = x.repite[j][r]; rep.falsa[j] = l ? l.map((c, k) => ({ uid: `m${j}-${r}-${k}`, c })) : null; });
      this.sincronizar(); this.aviso(`Se roban ${x.manos[0]} cartas`); carga(0); await robar([0, 1]);
      for (let r = 0; sigue(); r++) {
        const malos = [0, 1].filter(j => r < x.repite[j].length); if (!malos.length) break;
        for (const j of malos) { if (!sigue()) return; const n = this.P.E.js[j].nombre; rep.muestra = j; this.sincronizar(); this.aviso("Mulligan"); di(n === "Tú" ? "No tienes ningún básico: muestras la mano y repites" : `${n} no tiene ningún básico: muestra la mano y repite`); await esperar(2300); rep.muestra = null; rep.mano[j] = 0; this.sincronizar(); di("La mano vuelve al mazo y se baraja"); await esperar(700); }
        carga(r + 1); await robar(malos);
      }
      if (R.vida === "premios" && sigue()) { const n = Math.max(...this.P.E.js.map(J => J.premios.length)); this.aviso(n === 1 ? "Un premio boca abajo" : `${n} premios boca abajo`); for (let k = 1; k <= n && sigue(); k++) { rep.premios = k; this.sincronizar(); di("Poniendo los premios boca abajo"); await esperar(240 * paso); } await esperar(500 * paso); }
      if (sigue()) { this.rep = null; this.sincronizar(); }
    }
    /* Lo que se ve de un jugador: durante el reparto, solo las cartas que ya salieron del mazo. */
    ladoDe(j) {
      const J = this.P.E.js[j], r = this.rep; if (!r) return J; const mano = (r.falsa[j] || J.mano).slice(0, r.mano[j]), premios = J.premios.slice(0, r.premios); return { ...J, mano, premios, mazo: { length: J.mazo.length + J.mano.length + J.premios.length - mano.length - premios.length } };
    }
    lugarDe(uid) { const b = M.buscar(this.P, uid); if (b) return b.j; const c = this.esc.cartas.get("c" + uid); return c && c.y < (this.esc.zonas ? MEDIO : 0) ? this.yo : 1 - this.yo; }
    flotar(p, txt, cls) { const [x, y] = this.esc.proyectar(...p), s = document.createElement("span"); s.className = cls; s.textContent = txt; s.style.cssText = `left:${x}px;top:${y}px`; this.$("flota").append(s); setTimeout(() => s.remove(), 1100); }
    aviso(t) { const a = this.$("aviso"); a.textContent = t; a.classList.remove("va"); void a.offsetWidth; a.classList.add("va"); }
    mensaje(t) { this.$("mensaje").textContent = t; }

    /* --- Zonas con nombre: juegos de líneas (ataque, defensa y apoyo) --- */
    conZonas() { return this.juego.reglas.combate === "bloqueo"; }
    /* A la derecha, de abajo arriba para cada jugador: reserva de oro, Castillo y oro pagado. */
    zonasDe(j) {
      const sg = j === this.yo ? -1 : 1, hw = this.hw, con = this.juego.reglas.recurso === "cartas", col = Math.min(1.7, hw * .43), g = .06, w = 2 * hw - col - g, ap = w * .7 - g, xc = hw - col, rec = this.juego.reglas.nombreRecurso, z = (k, nombre, color, x0, an, a, b) => ({ k, j, nombre, color, x: x0 + an / 2, y: MEDIO + sg * (a + b) / 2, w: an, h: b - a });
      const l = [z("ataque", "Línea de ataque", "#e0574a", -hw, w, .04, 1.1), z("defensa", "Línea de defensa", "#5aa9e6", -hw, w, 1.16, 2.52), z("apoyo", "Línea de apoyo", "#6cc48a", -hw, ap, 2.58, 3.66), z("cementerio", "Cementerio", "#a9a3b8", -hw + ap + g, w - ap - g, 2.58, 3.66)];
      return con ? [...l, z("pagado", `${rec} pagado`, "#9c8350", xc, col, .04, 1.14), z("mazo", "Castillo", "#d8c7a0", xc, col, 1.2, 2.5), z("oro", `${rec} reserva`, "#f2c14e", xc, col, 2.56, 3.66)] : [...l, z("mazo", "Castillo", "#d8c7a0", xc, col, .04, 3.66)];
    }
    zona(j, k) { return (this.esc.zonas || []).find(z => z.j === j && z.k === k); }
    /* Reparte n cartas a lo ancho de una zona, bajo su nombre. */
    enZona(z, k, n, tope = 1) { const s = Math.min(tope, (z.h - .24) / 1.4), an = z.w - s - .1, p = n > 1 ? Math.min(s * 1.08, an / (n - 1)) : 0; return { x: z.x + (k - (n - 1) / 2) * p, y: z.y - .1, s }; }
    /* Oros con carta propia, de la reserva y ya pagados. */
    oros(j) { return M.orosDe(this.P, j); }
    cuantas(z) { const J = this.P.E.js[z.j], cartas = this.juego.reglas.recurso === "cartas" && (z.k === "oro" || z.k === "pagado") ? this.oros(z.j)[+(z.k === "pagado")].length : 0; return { ataque: "", defensa: "", cementerio: J.cementerio.length, mazo: J.mazo.length, apoyo: "", oro: cartas, pagado: cartas }[z.k]; }
    pintarZonas() {
      const e = this.$("zonas"), Z = this.esc.zonas; if (!Z) { e.innerHTML = ""; return; }
      e.innerHTML = Z.map(z => { const [a, b] = this.esc.proyectar(z.x - z.w / 2, z.y + z.h / 2, 0), [c] = this.esc.proyectar(z.x + z.w / 2, z.y + z.h / 2, 0); return `<span class="${z.viva ? "va" : ""}" style="left:${a.toFixed(1)}px;top:${b.toFixed(1)}px;width:${(c - a).toFixed(1)}px;--z:${z.color}">${esc(z.nombre)} <b>${this.cuantas(z)}</b></span>`; }).join("");
    }
    /* Tocar el Cementerio o los oros enseña sus cartas. */
    tocarZona(px, py) {
      if (!this.esc.zonas || this.zoom || this.objetivo || this.tributo || !this.$("elige").hidden) return false; const [x, y] = this.esc.aMesa(px, py), z = this.esc.zonas.find(z => Math.abs(x - z.x) < z.w / 2 && Math.abs(y - z.y) < z.h / 2); if (!z) return false; const J = this.P.E.js[z.j], q = z.j === this.yo && this.op.modo !== "ver" ? "" : ` de ${J.nombre}`;
      if (z.k === "mazo") { this.mensaje(`Castillo${q}: quedan ${J.mazo.length} cartas`); return true; }
      const l = z.k === "cementerio" ? [...J.cementerio].reverse() : z.k === "oro" ? this.oros(z.j)[0] : z.k === "pagado" ? this.oros(z.j)[1] : null; if (!l) return false; if (!l.length) this.mensaje(`${z.nombre}${q}: vacío`); else this.rejilla(z.nombre + q, l, { boton: ["cierraTexto", "Cerrar"], ver: [z.j, z.k] }), this.abierto = performance.now(); /* el mismo toque no debe pulsar la lista recién abierta */ return true;
    }
    /* Altura en la mesa limpia: 0 es el borde de abajo y 1 el de arriba. */
    alto(f) { return this.yb + (this.yt - this.yb) * f; }
    /* Casillas de la activa y de la banca. */
    puesto(j, activa, b = 0) {
      const mio = j === this.yo, paso = Math.min(1.05, (2 * this.hw - .1) / 5);
      return activa ? { x: 0, y: this.alto(mio ? .4 : .635), s: 1.42 } : { x: this.lado(j) * (b - 2) * paso, y: this.alto(mio ? .225 : .805), s: Math.min(.8, paso * .9) };
    }
    /* Dónde está el mazo o el descarte de un jugador. */
    sitio(j, k) { if (this.limpio) return { x: this.lado(j) * (this.hw - .4), y: this.alto(j === this.yo ? k === "mazo" ? .35 : .445 : k === "mazo" ? .69 : .595), s: .55 }; const z = this.zona(j, k); return z ? { x: z.x, y: z.y - .1, s: Math.min(.82, z.w * .8, (z.h - .24) / 1.4) } : { x: this.lado(j) * (this.hw - (k === "mazo" ? .45 : 1.22)), y: j === this.yo ? -2.78 : 2.78, s: k === "mazo" ? .68 : .6 }; }

    /* --- Disposición en la mesa --- */
    centro(z) { const s = Math.min(3.5, this.esc.mw * 1.28); return { x: 0, y: .1, z: 1.2, s: s * z, rx: this.esc.inc, ry: 0, rz: 0, alfa: 1, gris: 0 }; }
    /* Con activa y banca, la mitad rival se ve girada, como en la mesa real. */
    lado(j) { return this.juego.reglas.combate === "activa" && j !== this.yo ? -1 : 1; }
    /* Una carta boca abajo en juego solo la conoce quien la puso. */
    oculta(i, j) { return !!i.tapada && (j !== this.yo || this.op.modo === "ver"); }
    ponerCarta(i, j, d, cara, grande) {
      const P = this.P, b = M.buscar(P, i.uid), en = b && b.z === "mesa", c = P.idx[en && this.oculta(i, j) ? "?t" : en && !i.tapada ? M.carta(P, i).id : i.c], nomF = f => (this.juego.facciones.find(z => z.id === f) || {}).nombre, tipo = en && i.fac && M.carta(P, i).faccion === i.fac ? [{ k: "tipo", t: "Tipo " + nomF(i.fac) }] : [], marcas = en ? [...(i.char ? [{ k: "tipo", t: "Marca Char" }] : []), ...(i.deb ? [{ k: "tipo", t: "Débil a " + nomF(i.deb) }] : []), ...(i.res ? [{ k: "tipo", t: "Resiste " + nomF(i.res) }] : [])] : [];
      const x = { estados: en && i.est ? [...(i.est.s ? [{ k: i.est.s, t: g.Pasos.ESTADOS[i.est.s] }] : []), ...(i.est.v ? [{ k: "v", t: "Veneno " + i.est.v }] : []), ...tipo, ...marcas] : en && i.tapada ? [{ k: "tipo", t: "Boca abajo" }] : [...tipo, ...marcas], energias: en ? (P.guiones ? M.energiasDe(P, i) : (i.energias || []).map(e => (P.idx[e.c] || {}).faccion)).map(f => f === "*" ? f : (this.juego.facciones.find(z => z.id === f) || {}).color || "#888888") : [], fuerza: en ? M.fuerza(P, j, i) : c.fuerza, vida: en ? M.vidaDe(P, j, i) : c.vida, dano: en ? i.dano || 0 : 0, mudo: i.mudo, barrera: i.barrera, coste: b && b.z === "mano" ? M.costeDe(P, j, c) : c.coste, escala: grande ? 2 : 1, mesa: !!b && b.z !== "mano", limpia: this.limpio, tool: en ? (i.armas || []).map(a => (P.idx[a.c] || {}).nombre).filter(Boolean) : [] };
      const E = this.esc, T = { dorso: E.textura("dorso", cv => Arte.dorso(cv, this.juego)) };
      const sin = cara && Arte.falta(this.juego, c); if (sin && !(this.pedidas ||= new Set()).has(c.id)) { this.pedidas.add(c.id); Arte.pedir(this.juego, c).then(ok => ok && !this.fin && this.P && this.sincronizar()); }
      if (cara) T.tex = E.textura([sin ? "~" + c.id : c.id, x.fuerza, x.vida, x.dano, +x.mudo, +x.barrera, grande ? "g" : x.mesa, +x.limpia, x.coste, x.energias.join(""), x.estados.map(s => s.t).join(""), x.tool.join("")].join("|"), cv => Arte[grande ? "dibujar" : "compacta"](cv, this.juego, c, x));
      const mz = { ...this.sitio(j, "mazo"), z: .2, ry: Math.PI };
      const fuera = b && b.z !== "mano" && !E.cartas.has("c" + i.uid) ? { x: 0, y: j === this.yo ? -2 : 2, z: 2, s: .4, alfa: 0 } : mz;
      return E.poner("c" + i.uid, { ...d, ...T, foil: cara ? FOIL[c.rareza] : 0, halo: d.halo || null, desde: fuera });
    }
    sincronizar() {
      if (this.miTurno() && this.P.E.pendiente && this.P.E.pendiente.t === "bloquear") { if (this.forzado !== this.P.E.pendiente) { this.forzado = this.P.E.pendiente; if (!Object.keys(this.pares).length) this.pares = M.forzados(this.P); } }
      if (this.miTurno() && !this.P.E.pendiente && this.fase() === "combate") M.obligadas(this.P).forEach(i => this.ataque.add(i.uid));
      this.plantear(); this.pintar(); const E = this.esc, P = this.P; if (!E || !E.w) return;
      const mid = E.w / 2; this.yb = E.aMesa(mid, E.h)[1]; this.yt = E.aMesa(mid, 0)[1]; this.hw = Math.min(E.mw, 6.2);
      E.zonas = this.conZonas() ? [...this.zonasDe(this.yo), ...this.zonasDe(1 - this.yo)] : null;
      E.huecos = this.limpio ? [this.yo, 1 - this.yo].flatMap(j => [this.puesto(j, true), ...[0, 1, 2, 3, 4].map(b => this.puesto(j, false, b))]).map(q => ({ x: q.x, y: q.y, w: q.s * 1.06, h: q.s * 1.46 })) : null;
      const hud = []; if (this.limpio) E.medio = this.alto(.52);
      if (E.zonas) { const c = P.E.turno && P.E.ganador === null && this.fase() === "combate", d = P.E.pendiente && P.E.pendiente.t === "bloquear"; for (const z of E.zonas) z.viva = c ? d ? z.k === "defensa" && z.j !== P.E.activo : z.k === "ataque" && z.j === P.E.activo : P.E.turno && z.j === P.E.activo && /^(defensa|apoyo|oro)$/.test(z.k); this.pintarZonas(); }
      const vistos = new Set(), pend = P.E.pendiente, bloq = pend && pend.t === "bloquear", lucha = pend && !bloq && P.E.combate, pares = lucha ? lucha.pares : this.pares, borde = this.juego.tema.borde, mia = this.miTurno(); E.lado = P.E.ganador !== null ? 0 : M.decide(P) === this.yo ? -1 : 1;
      const tapado = this.juego.reglas.bancaInicial && !P.E.turno && !P.E.volteadas, cands = new Set(this.objetivo ? this.objetivo.lista : []), xAt = {};
      const orden = [P.E.activo, 1 - P.E.activo];
      for (const j of orden) {
        const J = this.ladoDe(j), sg = j === this.yo ? -1 : 1, gx = this.lado(j), fila = J.mesa, paso = Math.min(1.4, 2 * this.hw / Math.max(1, fila.length)), s0 = Math.min(1.27, paso * .93), R = this.juego.reglas;
        const act = R.combate === "activa", ataca = i => (bloq && pend.atacantes || lucha && lucha.at || []).includes(i.uid) || this.ataque.has(i.uid) || !R.activarAgota && i.agotada, grupo = E.zonas && [fila.filter(i => !ataca(i)), fila.filter(ataca)], banca = fila.filter(i => !i.activa), nb = banca.length, pb = Math.min(.98, (2 * this.hw - 1.25) / Math.max(1, nb)), trib = this.tributo ? this.tributo.sel : null;
        fila.forEach((i, k) => {
          let x = (k - (fila.length - 1) / 2) * paso, y = sg * 1.16, z = .05, ord = 5, halo = null, rz = i.defensa ? Math.PI / 2 : 0, s = s0;
          if (this.limpio) { ({ x, y, s } = this.puesto(j, i.activa, banca.indexOf(i))); ord = i.activa ? 5 : 4; }
          else if (act) { if (i.activa) { x = 0; y = sg * 1.08; s = 1.22; } else { const b = banca.indexOf(i); x = gx * (-this.hw + pb / 2 + .05 + b * pb); y = sg * 2.5; s = Math.min(.8, pb * .94); ord = 4; } }
          else if (grupo) { const q = +ataca(i), l = this.enZona(this.zona(j, q ? "ataque" : "defensa"), grupo[q].indexOf(i), grupo[q].length); ({ x, y, s } = l); ord = 5 + grupo[q].indexOf(i) * .01; }
          else if (i.defensa) s = Math.min(s0, paso * .68);
          if (trib && trib.has(i.uid)) { z = .5; halo = "#ff6a48"; }
          if ((bloq && pend.atacantes || lucha && lucha.at || []).includes(i.uid)) { if (!grupo) y = sg * .96; z = .3; halo = "#ff6a48"; xAt[i.uid] = x; }
          const at = Object.keys(pares).find(u => pares[u] === i.uid); if (at) { x = (xAt[at] ?? x) + .12; y = grupo ? MEDIO + sg * .42 : sg * .74; z = .5; ord = 8; halo = "#7fe0c8"; }
          if (this.ataque.has(i.uid)) { if (!grupo) y += -sg * .3; z = .4; halo = "#ff6a48"; }
          if (i.agotada && !(grupo && !R.activarAgota)) rz -= .16;
          if (cands.has(i.uid)) halo = "#ffffff"; else if (this.sel === i.uid) { halo = "#7fe0c8"; z = .5; }
          else if (!halo && mia && j === this.yo && !this.objetivo) {
            if (bloq ? pend.atacantes.some(u => M.puedeBloquear(P, u, i)) : pend && pend.t !== "guerra" ? pend.t === "promover" : !pend && this.fase() === "combate" ? M.atacantes(P).includes(i) : M.activables(P, i).length) halo = borde;
          }
          const vuelta = tapado || this.oculta(i, j); this.ponerCarta(i, j, { x, y, z, s, rx: 0, ry: vuelta ? Math.PI : 0, rz, alfa: 1, gris: i.agotada ? .45 : i.mareo && j === P.E.activo && this.fase() === "combate" ? .3 : 0, halo, orden: ord, zona: "mesa" }, !vuelta); vistos.add("c" + i.uid);
          if (this.limpio && !vuelta && M.carta(P, i).tipo === "criatura") hud.push({ id: "c" + i.uid, i, j });
          (i.armas || []).forEach((a, q) => { this.ponerCarta(a, dueno(a, j), { x: x + s * (.27 - q * .3), y: y - s * .42, z: z + .06, s: s * .46, rx: 0, ry: 0, rz: rz + .08, alfa: 1, gris: 0, halo: cands.has(a.uid) ? "#ffffff" : null, orden: ord + .5, zona: "arma" }, true); vistos.add("c" + a.uid); });
        });
        /* Zona de premios: boca abajo, a la izquierda de la activa. */
        if (act && R.vida === "premios") { const col = Math.min(4, Math.ceil(R.premios / 2)), an = Math.min(.5, (this.hw - .62) / col); for (let k = 0; k < J.premios.length; k++) { const id = `pre${j}-${k}`, p = J.premios[k], pc = p && M.premioVisto(P, p) && P.idx[p.c]; if (pc) Arte.falta(this.juego, pc) && Arte.pedir(this.juego, pc).then(ok => ok && !this.fin && this.P && this.sincronizar()); E.poner(id, { ...(pc ? { tex: E.textura([pc.id, pc.fuerza, pc.vida, 0, 0, true, Arte.falta(this.juego, pc)].join("|"), cv => Arte.compacta(cv, this.juego, pc, { fuerza: pc.fuerza, vida: pc.vida, mesa: true })) } : {}), desde: { x: gx * (this.hw - .45), y: sg * 2.78, z: .6, s: .68 }, x: gx * (-this.hw + an / 2 + (k % col) * an), y: sg * (1.36 - Math.floor(k / col) * .58), z: .03, s: Math.min(.6, an * 1.32), ...(this.limpio ? { x: gx * (-this.hw + .27 + (k % 2) * .36), y: this.alto(j === this.yo ? .45 : .6) + sg * Math.floor(k / 2) * .46, s: .42 } : {}), ry: pc ? 0 : Math.PI, alfa: 1, dorso: E.textura("dorso", cv => Arte.dorso(cv, this.juego)), orden: 2 + k * .01 }); vistos.add(id); } }
        J.reliquias.forEach((i, k) => { const halo = cands.has(i.uid) ? "#ffffff" : mia && (j === this.yo || P.guiones) && !this.objetivo && M.activables(P, i).length ? borde : null; this.ponerCarta(i, j, { ...(act ? { x: gx * (this.hw - .55), y: P.idx[i.c].estadio ? 0 : sg * 1.08 } : {}), ...(this.limpio && P.idx[i.c].estadio ? { x: -this.hw + .5, y: this.alto(.52) } : {}), z: .05, s: act && !P.idx[i.c].estadio ? .9 : .68, rx: 0, ry: 0, rz: i.agotada ? -.16 : 0, alfa: 1, gris: i.agotada ? .45 : 0, halo, orden: 3, zona: "reliquia", ...(act ? {} : { x: -this.hw + .42 + (J.trampas.length + k) * Math.min(.72, (2 * this.hw - 2) / (J.reliquias.length + J.trampas.length)), y: sg * 2.78 }), ...(E.zonas ? this.enZona(this.zona(j, "apoyo"), J.trampas.length + k, J.trampas.length + J.reliquias.length) : {}) }, true); vistos.add("c" + i.uid); });
        if (E.zonas && this.zona(j, "oro")) this.oros(j).forEach((l, q) => l.forEach((i, k) => { this.ponerCarta(i, j, { ...this.enZona(this.zona(j, q ? "pagado" : "oro"), k, l.length), z: .04 + k * .01, rx: 0, ry: 0, rz: 0, alfa: 1, gris: q ? .7 : 0, halo: i.vivo && mia && j === this.yo && !this.objetivo && M.activables(P, i).length ? borde : null, orden: 2 + k * .01, zona: "oro" }, true); vistos.add("c" + i.uid); }));
        J.trampas.forEach((i, k) => { this.ponerCarta(i, j, { x: -this.hw + .42 + k * Math.min(.72, (2 * this.hw - 2) / (J.reliquias.length + J.trampas.length)), y: sg * 2.78, z: .05, s: .68, rx: 0, ry: Math.PI, rz: 0, alfa: 1, gris: 0, orden: 3, zona: "trampa", ...(E.zonas ? this.enZona(this.zona(j, "apoyo"), k, J.trampas.length + J.reliquias.length) : {}) }, false); vistos.add("c" + i.uid); });
        const n = J.mano.length, mio = j === this.yo, y0 = mio ? this.yb + 1.02 : this.yt - (E.zonas ? .2 : .42), anc = Math.max(.6, Math.min(4.4, E.aMesa(E.w, mio ? E.h - 40 : 40)[0] - (mio ? .68 : .5))), pm = Math.min(mio ? .98 : .5, 2 * anc / Math.max(1, n - 1)), ver = mio || M.manoAbierta(P, j);
        if (this.rep && this.rep.muestra === j) { const pw = (2 * this.hw - .1) / 4; J.mano.forEach((i, k) => { const f = Math.floor(k / 4), m = Math.min(4, n - f * 4); this.ponerCarta(i, j, { x: (k % 4 - (m - 1) / 2) * pw, y: 1.12 - f * 2.2, z: .9, s: Math.min(1.5, pw * 1.4), rx: 0, ry: 0, rz: 0, alfa: 1, gris: 0, halo: null, orden: 60 + k * .01, zona: "mano" }, true); vistos.add("c" + i.uid); }); }
        else J.mano.forEach((i, k) => {
          const u = k - (n - 1) / 2, desc = pend && mio && (pend.t === "descartar" || (pend.t === "inicial" || pend.t === "banca") && M.basica(P, i)), ok = mia && mio && (desc || pend && pend.t === "mulligan" || pend && pend.t === "responder" && M.anulan(P, j, pend.tipo).includes(i) || (!pend || pend.t === "guerra") && !M.jugable(P, i));
          this.ponerCarta(i, j, { x: u * pm, y: y0 - Math.abs(u) ** 2 * (mio ? .018 : -.01) + (ok ? .1 : 0), z: .3 + k * .01, s: mio ? 1.2 : .62, rx: mio ? E.inc : 0, ry: ver ? 0 : Math.PI, rz: (mio ? -u : u) * .035, alfa: 1, gris: mia && mio && !ok ? .28 : 0, halo: ok && !this.objetivo ? desc ? "#ff6a48" : borde : null, orden: (mio ? 20 : 1) + k * .01, zona: "mano", ...(this.limpio ? { x: u * Math.min(mio ? .7 : .32, (mio ? 2 * this.hw - 1.1 : this.hw) / Math.max(1, n - 1)), y: mio ? this.alto(.045) - Math.abs(u) ** 2 * .012 + (ok ? .24 : 0) : this.yt - .05, s: mio ? 1.12 : .55, halo: ok && desc && !this.objetivo ? "#ff6a48" : null } : {}) }, ver); vistos.add("c" + i.uid);
        });
        const dorso = E.textura("dorso", cv => Arte.dorso(cv, this.juego)), mz = this.sitio(j, "mazo"); for (let k = 0; k < 4; k++) { const id = `mazo${j}-${k}`; if (J.mazo.length > k * 8) { E.poner(id, { x: mz.x - k * .015, y: mz.y + k * .025, z: .02 + k * .05, s: mz.s, ry: Math.PI, alfa: 1, dorso, orden: 2 + k * .01 }); vistos.add(id); } }
        const u = J.cementerio[J.cementerio.length - 1]; if (u) { const c = P.idx[u.c], id = "cem" + j; E.poner(id, { ...this.sitio(j, "cementerio"), z: .02, gris: .8, alfa: 1, tex: E.textura([c.id, c.fuerza, c.vida, 0, 0, true].join("|"), cv => Arte.compacta(cv, this.juego, c, { fuerza: c.fuerza, vida: c.vida, mesa: true })), dorso, orden: 2 }); vistos.add(id); }
      }
      if (this.limpio) for (const j of orden) { const J = this.ladoDe(j); if (J.mazo.length) hud.push({ id: `mazo${j}-0`, n: J.mazo.length }); }
      this.ponerHud(hud);
      if (P.E.pila && !P.E.pila.hab) { this.ponerCarta(P.E.pila.i, P.E.pila.j, { ...this.centro(.72), y: .5, orden: 70, zona: "vuelo" }, true, true); vistos.add("c" + P.E.pila.i.uid); }
      if (this.zoom) { const b = M.buscar(P, this.zoom); if (b) this.ponerCarta(b.i, b.j, { ...this.centro(1), ...(this.limpio ? { y: .75 } : {}), orden: 90, zona: "zoom" }, true, true); else this.zoom = null; }
      for (const [id, c] of E.cartas) if (!vistos.has(id)) { const cem = this.rep && c.zona === "mano" ? { x: this.lado(id[2] === String(this.yo) ? this.yo : 1 - this.yo) * (this.hw - .45), y: id[2] === String(this.yo) ? -2.78 : 2.78, s: .6, z: .3, ry: Math.PI } : c.zona ? { ...this.sitio(c.y < (E.zonas ? MEDIO : 0) ? this.yo : 1 - this.yo, "cementerio"), s: .5, z: .3 } : {}; E.quitar(id, cem); }
    }

    /* --- PS, energías y estados junto a cada Pokémon, fuera del dibujo de la carta --- */
    ponerHud(lista) {
      const capa = this.$("hud"), P = this.P, quedan = new Set();
      for (const x of lista) {
        let h = this.hud.get(x.id); if (!h) { h = { el: document.createElement("div") }; h.el.className = x.i ? "hud" : "hud-n"; capa.append(h.el); this.hud.set(x.id, h); } quedan.add(x.id);
        let html;
        if (x.i) {
          const i = x.i, hp = M.vidaDe(P, x.j, i), max = hp + (i.dano || 0), es = P.guiones ? M.energiasDe(P, i) : (i.energias || []).map(e => (P.idx[e.c] || {}).faccion), est = i.est ? [i.est.s && g.Pasos.ESTADOS[i.est.s], i.est.v && "Veneno " + i.est.v].filter(Boolean) : [];
          html = `<div class="ps${i.dano ? " herido" : ""}"><b>${hp}</b><i><u style="width:${Math.max(0, Math.min(100, hp / max * 100))}%"></u></i></div>${est.length ? `<div class="est">${est.map(t => `<span>${esc(t)}</span>`).join("")}</div>` : ""}<div class="en">${es.map(f => `<img alt="" src="${Arte.energia(f, (this.juego.facciones.find(z => z.id === f) || {}).color)}">`).join("")}</div>`;
        } else html = String(x.n);
        if (h.html !== html) h.el.innerHTML = h.html = html;
      }
      for (const [id, h] of this.hud) if (!quedan.has(id)) { h.el.remove(); this.hud.delete(id); }
      this.pintarHud();
    }
    /* En cada cuadro: los datos siguen a su carta mientras se mueve. */
    pintarHud() {
      const E = this.esc; if (!E || !E.vp || !this.hud) return;
      const capa = this.$("hud"); if (!capa) return; capa.hidden = !this.$("hoja").hidden || !this.$("elige").hidden;
      for (const [id, h] of this.hud) {
        const zoom = this.zoom && id === "c" + this.zoom, c = E.cartas.get(id), ver = c && !c.sale && c.alfa > .5 && (!this.zoom || zoom);
        h.el.classList.toggle("grande", !!zoom); if (!ver) { if (h.pos !== "no") { h.el.hidden = true; h.pos = "no"; } continue; }
        const [x0, y0] = E.proyectar(c.x - c.s * .5, c.y + c.s * .7, c.z), [x1] = E.proyectar(c.x + c.s * .5, c.y + c.s * .7, c.z), [, y1] = E.proyectar(c.x, c.y - c.s * .7, c.z), pos = [x0, y0, x1 - x0, y1 - y0].map(Math.round).join();
        if (h.pos !== pos) { h.pos = pos; h.el.hidden = false; h.el.style.cssText = `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px;--w:${x1 - x0}px`; }
      }
    }
    /* Varias jugadas de un solo toque (ir a la fase de ataque y atacar, o terminar el turno). */
    async seguidas(acs) {
      if (!this.miTurno()) return; const vez = this.vez, j = M.decide(this.P); this.ocupado = true; this.limpiar();
      if (this.op.modo === "invitado") { for (const a of acs) this.op.enlace.enviar({ t: "accion", a }); return this.sincronizar(); }
      let e; for (const a of acs) { e = await this.ejecutar(a); if (this.fin || vez !== this.vez) return; if (e || this.P.E.pendiente || M.decide(this.P) !== j) break; }
      this.ocupado = false; if (e) { this.mensaje(e); this.sincronizar(); return; } this.seguir();
    }
    /* La partida tal como quedaría al pasar a la fase de ataque; null si desde aquí no se puede atacar. */
    alAtacar() {
      if (this.fase() === "combate") return this.P; try { const Q = M.clonar(this.P); if (M.aplicar(Q, { t: "pasar" })) return null; return M.fase(Q).tipo === "combate" && Q.E.turno === this.P.E.turno && !Q.E.pendiente ? Q : null; } catch { return null; }
    }

    /* --- Marcadores y botones --- */
    pintar() {
      const P = this.P; if (!P) return; const E = P.E, R = this.juego.reglas, y = this.yo, mazo = R.vida === "mazo", pre = R.vida === "premios";
      const lado = j => { const J = this.ladoDe(j); return `<b>${esc(J.nombre)}</b><span class="vida"><i>${mazo ? "Mazo" : pre ? "Premios por tomar" : "Vida"}</i> ${pre ? J.premios.length : Math.max(0, M.vidaJug(P, j))}</span>${C.sinCoste(R) ? "" : `<span><i>${esc(R.nombreRecurso)}</i> ${J.recurso}${(v => v ? "+" + v : "")((J.vales || []).reduce((a, v) => a + v.n, 0))}/${J.recursoMax}</span>`}${j === y ? "" : `<span><i>Mano</i> ${J.mano.length}</span>`}${mazo ? "" : `<span><i>Mazo</i> ${J.mazo.length}</span>`}`; };
      const rv = this.$("rival"); rv.innerHTML = lado(1 - y); rv.classList.toggle("diana", !!(this.objetivo && this.objetivo.lista.includes("rival"))); this.$("yo").innerHTML = lado(y);
      const b = (p, t, c = "", x = "") => `<button type="button" class="${c}" data-p="${p}" ${x}>${t}</button>`, mio = this.miTurno(); let msg = "", bs = "";
      if (E.ganador !== null) { msg = "Partida terminada"; bs = b("nueva", "Otra partida", "fuerte") + b("salir", "Salir"); }
      else if (!mio) { msg = this.op.modo === "ver" ? `Turno ${E.turno}: ${E.js[E.activo].nombre}, ${M.fase(P).nombre}` : this.ocupado && M.decide(P) === y ? "" : `${E.js[M.decide(P)].nombre} ${{ inicial: "pone su activo boca abajo", banca: "pone su banca boca abajo", extras: "puede robar por el mulligan", orden: "elige si parte", moneda: "lanza la moneda", sorteo: "elige en el sorteo", oroInicial: "busca su Oro inicial", cortar: "corta tu mazo" }[E.pendiente && E.pendiente.t] || "está pensando"}`; bs = (this.zoom ? b("texto", "Leer carta") : "") + b("hoja", "Menú"); }
      else if (this.tributo) { const f = this.tributo.n - this.tributo.sel.size; msg = f ? `Elige ${f} ${f === 1 ? "tributo" : "tributos"}` : "Confirma los tributos"; bs = (f ? "" : b("tributar", "Sacrificar e invocar", "fuerte")) + b("cancelar", "Cancelar"); }
      else if (this.objetivo) { msg = this.objetivo.texto; bs = (this.objetivo.lista.includes("rival") ? b("rival", `A ${esc(E.js[1 - y].nombre)}`, "fuerte") : "") + (this.objetivo.libre ? b("ninguna", "Ninguno") : "") + (this.objetivo.fijo ? b("hoja", "Menú") : b("cancelar", "Cancelar")); }
      else if (this.zoom) {
        const q = M.buscar(P, this.zoom), c = M.carta(P, q.i); msg = c.nombre + (c.pendiente && this.juego.galeria ? ". Su habilidad aún no se ejecuta" : "");
        if (q.j === y && q.z === "mano") { if (E.pendiente && E.pendiente.t === "descartar") bs = b("descartar", "Descartar", "fuerte"); else if (E.pendiente && E.pendiente.t === "extras") msg = c.nombre; else if (E.pendiente && E.pendiente.t === "banca") { if (M.basica(P, q.i)) bs = b("banca", "A la banca", "fuerte"); else msg = "A la banca solo van básicos"; } else if (E.pendiente && E.pendiente.t === "inicial") { if (M.basica(P, q.i)) bs = b("inicial", "Empezar con esta", "fuerte"); else msg = "Elige una criatura básica"; } else if (E.pendiente && (E.pendiente.t === "mulligan" || E.pendiente.t === "responder")) { if (E.pendiente.t === "responder" && M.anulan(P, y, E.pendiente.tipo).includes(q.i)) bs = b("responder", "Responder", "fuerte", `data-u="${q.i.uid}"`); } else { const no = M.jugable(P, q.i); if (no) msg = `${c.nombre}: ${no[0].toLowerCase() + no.slice(1)}`; else if (R.choque === "posicion" && c.tipo === "criatura") bs = b("jugar", "En ataque", "fuerte") + b("jugar", "En defensa", "fuerte", 'data-d="1"'); else bs = b("jugar", c.tipo === "trampa" ? "Colocar" : c.tipo === "recurso" ? R.recurso === "unidas" ? "Unir" : "Bajar" : c.evolucionaDe ? "Evolucionar" : C.sinCoste(R) ? "Jugar" : `Jugar por ${M.costeDe(P, y, c)}`, "fuerte"); } }
        else if (q.j === y || P.guiones && q.z === "reliquias") bs = M.activables(P, q.i).map(a => b("activar", a.nombre ? "Usar " + esc(a.nombre) : C.sinCoste(R) || !a.h.coste ? "Activar" : "Activar por " + a.h.coste, "fuerte", `data-k="${a.k}"`)).join("") + (M.puedePosicion(P, q.i) ? b("posicion", q.i.defensa ? "Pasar a ataque" : "Pasar a defensa", "fuerte") : "") + (!q.i.activa && q.z === "mesa" && M.puedeRetirar(P) ? b("retirar", P.guiones ? `Traer al frente (retirada ${M.retirada(P, y)})` : "Traer al frente", "fuerte") : "");
        if (c.id !== "?") bs += b("texto", "Leer carta"); /* Sin «Cerrar»: tocar cualquier parte cierra la carta. */
      } else if (E.pendiente && E.pendiente.t === "bloquear") { const n = Object.keys(this.pares).length; msg = this.sel ? "Toca al atacante que quieres bloquear" : `Te atacan ${E.pendiente.atacantes.length}. Toca una carta tuya para bloquear`; bs = b("bloquear", n ? `Bloquear con ${n}` : "No bloquear", "fuerte") + b("hoja", "Menú"); }
      else if (E.pendiente && E.pendiente.t === "mulligan") { const n = E.js[y].mano.length; msg = "¿Te quedas con esta mano?"; bs = b("mantener", "Me la quedo", "fuerte") + (n > 1 ? b("cambiar", `Cambiar por ${n - 1}`) : ""); }
      else if (E.pendiente && E.pendiente.t === "responder") { const n = M.rescate(P, y); msg = `${E.js[1 - y].nombre} ${E.pendiente.tipo === "habilidad" ? "usa la habilidad de" : "juega"} ${P.idx[E.pendiente.c].nombre}. ¿Respondes?`; bs = M.anulan(P, y, E.pendiente.tipo).map(i => b("responder", `Responder con ${esc(M.carta(P, i).nombre)}`, "fuerte", `data-u="${i.uid}"`)).join("") + (n ? b("rescatar", `Botar ${n} y salvar tu carta`) : "") + b("pasar", "Dejar pasar") + b("hoja", "Menú"); }
      else if (E.pendiente && E.pendiente.t === "guerra") { msg = `Guerra de ${this.juego.tipos ? "Talismanes" : "hechizos"}: juega uno o pasa`; bs = b("pasar", "Pasar", "fuerte") + b("hoja", "Menú"); }
      else if (E.pendiente && E.pendiente.t === "elegir") { msg = "Elige una carta"; bs = b("hoja", "Menú"); }
      else if (E.pendiente && E.pendiente.t === "extras") { const n = E.js[y].extras; msg = `El rival repitió la mano. Puedes robar hasta ${n}`; bs = [...new Set([n, n - 1, 0])].map(k => b("extras", k ? `Robar ${k}` : "No robar", k === n ? "fuerte" : "", `data-n="${k}"`)).join("") + b("hoja", "Menú"); }
      else if (E.pendiente && E.pendiente.t === "sorteo") { msg = "Parte quien muestre la carta de mayor coste"; bs = b("sorteo", "Cortar el mazo", "fuerte") + b("hoja", "Menú"); }
      else if (E.pendiente && E.pendiente.t === "oroInicial") { msg = `Busca en tu mazo tu ${R.nombreRecurso} inicial (o uno sin habilidad)`; bs = (this.esc ? b("verOros", "Elegir Oro", "fuerte") : E.pendiente.ops.map((o, k) => b("elige", esc(this.P.idx[o.c].nombre), k ? "" : "fuerte", `data-u="${o.uid}"`)).join("")) + b("hoja", "Menú"); if (this.esc && this.$("elige").hidden) this.verOros(); }
      else if (E.pendiente && E.pendiente.t === "cortar") { msg = `Barajado. Corta el mazo de ${E.js[1 - y].nombre}`; bs = b("cortar", "Cortar arriba", "", 'data-c="arriba"') + b("cortar", "Por la mitad", "fuerte", 'data-c="medio"') + b("cortar", "Cortar abajo", "", 'data-c="abajo"') + b("hoja", "Menú"); }
      else if (E.pendiente && E.pendiente.t === "moneda") { msg = "Lanza la moneda: quien gana decide si parte"; bs = b("lanzar", "Lanzar moneda", "fuerte") + b("hoja", "Menú"); }
      else if (E.pendiente && E.pendiente.t === "orden") { msg = "Ganaste la moneda. ¿Quieres partir?"; bs = b("primero", "Ir primero", "fuerte") + b("segundo", "Ir segundo") + b("hoja", "Menú"); }
      else if (E.pendiente && E.pendiente.t === "banca") { msg = "Toca los básicos que quieras dejar en la banca"; bs = b("pasar", "Listo", "fuerte") + b("hoja", "Menú"); }
      else if (E.pendiente && E.pendiente.t === "inicial") { msg = this.juego.reglas.bancaInicial ? "Elige tu Pokémon activo" : "Elige tu primera criatura activa"; bs = b("hoja", "Menú"); }
      else if (E.pendiente && E.pendiente.t === "promover") { msg = "Toca quién pasa al frente"; bs = b("hoja", "Menú"); }
      else if (E.pendiente) { msg = `Tienes demasiadas cartas: descarta hasta quedar con ${R.limiteMano}`; bs = b("hoja", "Menú"); }
      else if (this.fase() === "combate") {
        if (R.combate === "activa") { const x = M.laActiva(P, y); const at = M.ataquesDe(P, x), ok = at.filter(a => a.puede); msg = ok.length ? `${M.carta(P, x).nombre} ataca con` : `${M.carta(P, x).nombre} no puede atacar${at[0] && at[0].no ? ": " + at[0].no.toLowerCase() : ""}`; bs = ok.map(a => b("ataque", `${esc(a.a.nombre)} ${a.a.cifra ?? (a.a.pide ? "" : a.a.dano)}`, "fuerte", `data-k="${a.k}"`)).join("") + b("pasar", "No atacar"); }
        else if (R.combate === "bloqueo") { const n = this.ataque.size; msg = n ? M.ataqueIlegal(P, [...this.ataque].map(u => (M.buscar(P, u) || {}).i).filter(Boolean)) || "Confirma el ataque" : `${M.fase(P).nombre}: toca las cartas que atacan`; bs = n ? b("atacar", `Atacar con ${n}`, "fuerte") : b("pasar", this.sigue(), "fuerte"); }
        else { msg = `${M.fase(P).nombre}: toca una criatura para atacar`; bs = b("pasar", this.sigue(), "fuerte"); }
        bs += b("hoja", "Menú");
      } else { const hay = E.js[y].mano.some(i => !M.jugable(P, i)); msg = hay ? `${M.fase(P).nombre}: toca una carta o arrástrala a la mesa` : `${M.fase(P).nombre}: no te queda nada que jugar de la mano`; bs = b("pasar", this.sigue(), "fuerte") + b("hoja", "Menú"); }
      const q = this.r.querySelector(".toca"), lanza = !!this.esc && mio && !!E.pendiente && E.pendiente.t === "moneda" && this.$("cortina").hidden;
      if (lanza && !q) { const m = document.createElement("button"); m.type = "button"; m.className = "moneda grande toca"; m.dataset.p = "lanzar"; m.innerHTML = '<div><b>Cara</b></div><p>Toca la moneda para lanzarla</p>'; this.cv.parentElement.append(m); } else if (!lanza && q) q.remove();
      /* El Menú vive fijo arriba a la derecha del tablero, no en el panel inferior. */
      bs = bs.replace(/<button[^>]*data-p="hoja"[^>]*>[^<]*<\/button>/g, "");
      const caja = this.$("botones"); let modo = "";
      if (this.limpio && E.ganador === null && !lanza) {
        const libre = !this.objetivo && !this.tributo && !E.pendiente;
        if (this.zoom) {
          const q = M.buscar(P, this.zoom); modo = "carta"; bs = bs.replace(">Leer carta<", ">Ver texto<"); if (msg === M.carta(P, q.i).nombre) msg = "";
          const mia = mio && libre && q.j === y && q.z === "mesa" && q.i.activa, Q = mia && this.alAtacar(), R2 = Q || P;
          /* Los ataques se ven siempre; apagados si todavía no se pueden usar. */
          if (mia) bs = M.ataquesDe(R2, M.laActiva(R2, y)).map(a => b("atq", `<span>${esc(a.a.nombre)}</span><b>${a.a.cifra ?? (a.a.pide ? "" : a.a.dano)}</b>`, "fuerte ataque", `data-k="${a.k}"${Q && a.puede ? "" : " disabled"}`)).join("") + bs;
        } else if (libre) { modo = "turno"; msg = ""; bs = mio ? b("fin", "Terminar turno", "fuerte") : b("fin", "Turno rival", "", "disabled"); }
        else if (!mio && !E.pendiente) { msg = ""; bs = ""; }
      }
      caja.className = modo; this.mensaje(msg); caja.innerHTML = bs; if (!this.$("hoja").hidden || !this.esc) this.hoja();
    }
    sigue() { const P = this.P, r = this.juego.reglas; for (const f of this.juego.fases.slice(P.E.fase + 1)) { if (f.tipo === "principal") return "Ir a " + esc(f.nombre); if (f.tipo === "combate" && (P.E.turno > 1 || r.primeroAtaca) && M.atacantes(P).length) return "Ir a " + esc(f.nombre); } return "Terminar turno"; }
    describir(a) {
      if (a.t === "elegir") return `Elegir ${esc(this.nombre(a.uid))}`; if (a.t === "mantener") return "Quedarme con esta mano"; if (a.t === "rescatar") return `Botar ${M.rescate(this.P, this.yo)} y salvar tu carta`; if (a.t === "cambiar") return "Cambiar la mano por una carta menos"; if (a.t === "pasar" && this.P.E.pendiente) return this.P.E.pendiente.t === "elegir" ? "Ninguna" : "Pasar";
      const o = a.objetivo ? ` → ${esc(this.nombre(a.objetivo))}` : "";
      if (a.t === "lanzar") return "Lanzar la moneda"; if (a.t === "orden") return a.primero ? "Ir primero" : "Ir segundo"; if (a.t === "robar") return a.n ? `Robar ${a.n}` : "No robar"; if (a.t === "banca") return `A la banca: ${esc(this.nombre(a.uid))}`; if (a.t === "pasar" && this.P.E.pendiente && this.P.E.pendiente.t === "banca") return "Listo";
      if (a.t === "jugar") return `Jugar ${esc(this.nombre(a.uid))}${a.defensa ? " en defensa" : ""}${o}`; if (a.t === "posicion") return `Cambiar de posición a ${esc(this.nombre(a.uid))}`; if (a.t === "retirar") return `Retirarse y traer a ${esc(this.nombre(a.uid))}`; if (a.t === "promover") return `Adelantar a ${esc(this.nombre(a.uid))}`; if (a.t === "inicial") return `Empezar con ${esc(this.nombre(a.uid))}`; if (a.t === "activar") { const p = this.P.guiones && (M.carta(this.P, M.buscar(this.P, a.uid).i).poderes[a.k] || {}).nombre; return p ? `Usar ${esc(p)} de ${esc(this.nombre(a.uid))}` : `Activar ${esc(this.nombre(a.uid))}${o}`; }; if (a.t === "descartar") return `Descartar ${esc(this.nombre(a.uid))}`;
      if (a.t === "atacar" && a.k !== undefined) { const q = (M.ataquesDe(this.P, M.buscar(this.P, a.uid).i).find(x => x.k === a.k) || {}).a || {}; return `Atacar con ${esc(q.nombre)}${q.pide ? q.cifra ? ": " + q.cifra : "" : ": " + q.dano}`; } if (a.t === "atacar") return a.uid ? `${esc(this.nombre(a.uid))} ataca${o}` : "Atacar con todas"; return this.sigue();
    }
    /* Lista de jugadas e historial: sirve también sin WebGL y con lector de pantalla. */
    hoja() {
      const h = this.$("hoja"), P = this.P, E = P.E; h.hidden = false; this.lista = []; const it = (a, t) => { this.lista.push(a); return `<button type="button" data-p="lista" data-n="${this.lista.length - 1}">${t}</button>`; };
      let js = "";
      if (this.miTurno()) {
        if (E.pendiente && E.pendiente.t === "bloquear") { for (const u of E.pendiente.atacantes) for (const i of E.js[this.yo].mesa) if (M.puedeBloquear(P, u, i) && (this.pares[u] === i.uid || M.cabe(P, this.pares, i))) js += it({ par: [u, i.uid] }, `${this.pares[u] === i.uid ? "Quitar bloqueo:" : "Bloquear a"} ${esc(this.nombre(u))} con ${esc(this.nombre(i.uid))}`); js += it({ t: "bloquear", pares: { ...this.pares } }, Object.keys(this.pares).length ? "Confirmar bloqueos" : "No bloquear"); }
        else js = M.acciones(P).map(a => it(a, this.describir(a))).join("");
      }
      const mesa = j => E.js[j].mesa.map(i => `${esc(M.carta(P, i).nombre)} (${this.juego.reglas.combate === "activa" ? `${M.vidaDe(P, j, i)} de vida, ${(i.energias || []).length} energías${i.activa ? ", activa" : ""}` : `${M.fuerza(P, j, i)}${this.juego.reglas.choque !== "comparacion" ? "/" + M.vidaDe(P, j, i) : ""}${i.defensa ? ", en defensa" : ""}`}${i.agotada ? ", agotada" : ""})`).join(", ") || "vacía";
      h.innerHTML = `<div class="tit"><h2>Partida</h2>${this.esc ? `<button type="button" data-p="cerrarHoja">Cerrar</button>` : ""}</div>
        ${this.esc ? "" : "<p>Este navegador no ofrece WebGL2, así que la partida se juega con esta lista.</p>"}
        <p><b>Mesa rival:</b> ${mesa(1 - this.yo)}<br><b>Tu mesa:</b> ${mesa(this.yo)}</p><h3>Jugadas</h3><div class="lista">${js || "<p>Ahora no te toca decidir.</p>"}</div>
        <h3>Historial</h3><ol class="log">${this.historial.slice(-40).reverse().map(l => `<li>${esc(l)}</li>`).join("")}</ol><div class="fila"><button type="button" data-p="anima">Animaciones: ${Partida.anima ? "sí" : "no"}</button>${this.op.enlace ? "" : `<button type="button" data-p="nueva">Reiniciar</button>`}<button type="button" data-p="salir">Salir de la partida</button></div>`;
    }
    cortina(d) { const c = this.$("cortina"); c.hidden = false; this.$("hoja").hidden = !!this.esc; this.sincronizar(); if (this.esc) for (const k of this.P.E.js[this.yo].mano) { const x = this.esc.cartas.get("c" + k.uid); if (x) x.ry = x.d.ry = Math.PI; } c.innerHTML = `<h2>Pasa el dispositivo a ${esc(this.P.E.js[d].nombre)}</h2><p>${this.P.E.pendiente ? this.preparando() ? this.P.E.pendiente.t === "orden" ? "Ganó la moneda y elige si parte." : this.P.E.pendiente.t === "moneda" ? "Lanza la moneda." : "Le toca preparar su mesa." : this.P.E.pendiente.t === "bloquear" ? "Le toca decidir sus bloqueos." : "Le toca decidir." : "Es su turno."}</p><button type="button" class="fuerte" data-p="listo">Ya lo tengo</button>`; }
    final() { const E = this.P.E; this.limpiar(); this.sincronizar(); const c = this.$("cortina"); c.hidden = false; const t = E.ganador < 0 ? "Empate" : this.op.modo === "ia" ? E.ganador === 0 ? "Ganaste" : "Ganó la IA" : this.op.enlace ? E.ganador === this.yo ? "Ganaste" : "Perdiste" : `Ganó ${E.js[E.ganador].nombre}`;
      if (this.esc && E.ganador === this.yo) for (let i = 0; i < 6; i++) setTimeout(() => !this.fin && this.esc.chispas((Math.random() - .5) * 4, (Math.random() - .5) * 5, 1, this.juego.tema.borde, 40, 1.6), i * 220);
      /* El premio se entrega una sola vez por combate. */
      if (this.premio === undefined) this.premio = this.op.alFinal && !this.op.verLista ? this.op.alFinal(E.ganador === this.yo) : ""; const pr = this.premio; c.innerHTML = `<h2>${esc(t)}</h2><p>En ${E.turno} ${E.turno === 1 ? "turno" : "turnos"}.${pr ? " " + esc(pr) : ""}</p><button type="button" class="fuerte" data-p="nueva">Otra partida</button><button type="button" data-p="salir">Salir</button>`; }

    boton(p, d) {
      const P = this.P;
      if (p === "salir") return this.op.salir(); if (p === "nueva") { if (this.op.modo === "invitado") { this.op.enlace.enviar({ t: "otra" }); return this.mensaje("Pidiendo otra partida"); } this.abandono(); return this.nueva(); }
      if (p === "hoja") return this.hoja(); if (p === "anima") { Partida.anima = !Partida.anima; try { localStorage.setItem("taller-anima", Partida.anima ? "si" : "no"); } catch { } if (this.esc) this.esc.calma = !Partida.anima; return this.hoja(); } if (p === "cerrarHoja") { this.$("hoja").hidden = true; return; }
      if (p === "listo") { this.$("cortina").hidden = true; this.yo = M.decide(P); this.ocupado = false; if (this.esc) this.esc.cartas.clear(); this.sincronizar(); return this.seguir(); }
      if (p === "visto") { if (this.alVer) this.alVer(); return; }
      if (p === "texto") { const b = this.zoom && M.buscar(P, this.zoom); return b ? this.leerCarta(M.carta(P, b.i).id) : undefined; }
      if (p === "verCarta") { const x = this.visor && this.visor.cs.find(x => x.uid === +d.u); return x && this.leerCarta(x.c, true, x.uid); } if (p === "volverZona") { const v = this.visor; return v && this.rejilla(v.titulo, v.cs, v.op); }
      if (p === "cierraTexto") { this.$("elige").hidden = true; return; }
      if (!this.miTurno()) return;
      if (p === "elige") return this.hacer({ t: this.P.E.pendiente.t === "oroInicial" ? "oroInicial" : "elegir", uid: +d.u }); if (p === "ninguna") return this.hacer({ t: "pasar" }); if (p === "mantener" || p === "cambiar") return this.hacer({ t: p }); if (p === "responder") return this.hacer({ t: "jugar", uid: +d.u }); if (p === "rescatar") return this.hacer({ t: "rescatar" });
      if (p === "cancelar") { this.sel = this.zoom = this.objetivo = this.tributo = null; return this.sincronizar(); }
      if (p === "verOros") return this.verOros(); if (p === "sorteo") return this.hacer({ t: "sorteo" }); if (p === "cortar") return this.hacer({ t: "cortar", donde: d.c });
      if (p === "lanzar") return this.hacer({ t: "lanzar" }); if (p === "primero" || p === "segundo") return this.hacer({ t: "orden", primero: p === "primero" }); if (p === "extras") return this.hacer({ t: "robar", n: +d.n }); if (p === "banca") return this.hacer({ t: "banca", uid: this.zoom });
      if (p === "inicial") return this.hacer({ t: "inicial", uid: this.zoom });
      if (p === "posicion" || p === "retirar") return this.hacer({ t: p, uid: this.zoom });
      if (p === "ataque") return this.hacer({ t: "atacar", uid: M.laActiva(P, this.yo).uid, k: isNaN(+d.k) ? d.k : +d.k });
      if (p === "tributar") return this.hacer({ ...this.tributo.ac, tributos: [...this.tributo.sel] });
      if (p === "pasar") return this.hacer({ t: "pasar" });
      if (p === "fin") return this.seguidas(this.fase() !== "combate" && this.alAtacar() ? [{ t: "pasar" }, { t: "pasar" }] : [{ t: "pasar" }]);
      if (p === "atq") { const a = { t: "atacar", uid: M.laActiva(P, this.yo).uid, k: isNaN(+d.k) ? d.k : +d.k }; return this.seguidas(this.fase() === "combate" ? [a] : [{ t: "pasar" }, a]); }
      if (p === "bloquear") return this.hacer({ t: "bloquear", pares: { ...this.pares } });
      if (p === "atacar") return this.hacer({ t: "atacar", uids: [...this.ataque] });
      if (p === "rival") return this.tocarRival();
      if (p === "jugar") return this.jugar(this.zoom, !!d.d);
      if (p === "descartar") return this.hacer({ t: "descartar", uid: this.zoom });
      if (p === "activar" || p === "usarOro") { const b = M.buscar(P, p === "usarOro" ? +d.u : this.zoom); this.$("elige").hidden = true; if (!b) return; const a = M.activables(P, b.i).find(x => x.k === +d.k); if (!a) return; const ac = { t: "activar", uid: b.i.uid, k: a.k }; return a.objetivos ? this.pedir(ac, a.objetivos) : this.hacer(ac); }
      if (p === "lista") { const a = this.lista[+d.n]; if (!a) return; if (a.par) { if (this.pares[a.par[0]] === a.par[1]) delete this.pares[a.par[0]]; else this.pares[a.par[0]] = a.par[1]; return this.sincronizar(); } if (this.esc) this.$("hoja").hidden = true; return this.hacer(a); }
    }
    pedir(ac, lista) { this.zoom = null; this.objetivo = { ac, lista, texto: `${this.nombre(ac.uid)}: elige un objetivo` }; this.sincronizar(); }
    jugar(uid, def) { const b = M.buscar(this.P, uid), no = M.jugable(this.P, b.i); if (no) { this.zoom = null; this.sincronizar(); return this.mensaje(no); } const o = M.objetivosJugar(this.P, b.i), c = M.carta(this.P, b.i), ac = { t: "jugar", uid }; if (def) ac.defensa = true; if (o) return this.pedir(ac, o); const n = c.evolucionaDe ? 0 : C.tributosDe(this.juego.reglas, c), M0 = this.P.E.js[this.yo].mesa; if (n && M0.length > n) { this.zoom = null; this.tributo = { ac, n, sel: new Set() }; return this.sincronizar(); } return this.hacer(ac); }
    tocarRival() { if (this.miTurno() && this.objetivo && this.objetivo.lista.includes("rival")) this.hacer({ ...this.objetivo.ac, objetivo: "rival" }); }
    ampliar(uid) { const b = M.buscar(this.P, uid); if (!b || ((b.z === "mano" || b.z === "trampas") && b.j !== this.yo) || b.z === "mesa" && this.oculta(b.i, b.j)) return; this.sel = null; this.zoom = uid; this.sincronizar(); if (!this.miTurno()) this.mensaje("Toca para cerrar"); }
    tocar(uid) {
      if (!this.P) return;
      const P = this.P, b = uid && M.buscar(P, uid);
      if (this.zoom) { this.zoom = null; return this.sincronizar(); }
      if (this.objetivo) { if (b && this.objetivo.lista.includes(uid)) return this.hacer({ ...this.objetivo.ac, objetivo: uid }); if (this.objetivo.fijo) return; this.objetivo = null; this.sel = null; return this.sincronizar(); }
      if (this.tributo) { if (b && b.z === "mesa" && b.j === this.yo) { const s = this.tributo.sel; if (!s.delete(uid) && s.size < this.tributo.n) s.add(uid); } return this.sincronizar(); }
      if (!b) { this.sel = null; return this.sincronizar(); }
      const pend = P.E.pendiente;
      if (this.miTurno() && b.z === "mesa") {
        if (pend && pend.t === "promover") { if (b.j === this.yo) return this.hacer({ t: "promover", uid }); }
        else if (pend && pend.t === "bloquear") {
          if (b.j === this.yo) { const l = pend.atacantes.filter(u => !this.pares[u] && M.puedeBloquear(P, u, b.i)), at = Object.keys(this.pares).filter(u => this.pares[u] === uid); if (at.length && (!l.length || this.sel === uid || !M.cabe(P, this.pares, b.i))) { for (const u of at) delete this.pares[u]; this.sel = null; } else if (l.length || pend.atacantes.some(u => M.puedeBloquear(P, u, b.i))) { if (l.length === 1) this.pares[l[0]] = uid; else this.sel = this.sel === uid ? null : uid; } else return this.ampliar(uid); return this.sincronizar(); }
          if (this.sel && pend.atacantes.includes(uid)) { const q = M.buscar(P, this.sel); if (M.puedeBloquear(P, uid, q.i) && M.cabe(P, this.pares, q.i)) { this.pares[uid] = this.sel; this.sel = null; return this.sincronizar(); } return this.mensaje("Esa criatura no puede bloquear a este atacante"); }
        } else if (this.fase() === "combate" && this.juego.reglas.combate !== "activa" && b.j === this.yo && M.atacantes(P).includes(b.i)) {
          if (this.juego.reglas.combate === "bloqueo") { if (!this.ataque.delete(uid)) this.ataque.add(uid); return this.sincronizar(); }
          this.sel = uid; return this.pedir({ t: "atacar", uid }, M.blancosDe(P, b.i));
        }
      }
      this.ampliar(uid);
    }
    punteros() {
      const cv = this.cv, uidDe = id => id && id[0] === "c" && id[1] !== "e" ? +id.slice(1) : null, pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; let t = null;
      const fin = () => { if (t) clearTimeout(t.largo); t = null; };
      cv.onpointerdown = e => { if (e.button) return; const [x, y] = pt(e), uid = uidDe(this.esc.tocar(x, y)); fin(); const q = t = { x, y, uid }; q.largo = setTimeout(() => { if (t === q && !q.mueve && uid && !this.zoom && this.P) { q.hecho = true; this.ampliar(uid); } }, 430); try { cv.setPointerCapture(e.pointerId); } catch { } };
      cv.onpointermove = e => { if (!t || t.hecho) return; const [x, y] = pt(e); if (!t.mueve && Math.hypot(x - t.x, y - t.y) > 9) { t.mueve = true; const b = t.uid && M.buscar(this.P, t.uid); t.arr = !this.zoom && !this.objetivo && !this.tributo && this.miTurno() && (!this.P.E.pendiente || this.P.E.pendiente.t === "guerra") && b && b.z === "mano" && b.j === this.yo; } if (t.arr) { const [a, b] = this.esc.aMesa(x, y, 1); this.esc.poner("c" + t.uid, { x: a, y: b, z: 1, s: 1.35, rz: 0, orden: 60 }); } };
      cv.onpointerup = e => { const q = t; fin(); if (!q || q.hecho) return; const [x, y] = pt(e); if (q.arr) { if (this.miTurno() && q.y - y > this.esc.h * .12) this.jugar(q.uid); else this.sincronizar(); } else if (!q.mueve && !((!q.uid || this.P && !M.buscar(this.P, q.uid)) && this.P && this.tocarZona(x, y))) this.tocar(q.uid); };
      cv.onpointercancel = () => { const q = t; fin(); if (q && q.arr) this.sincronizar(); };
      cv.oncontextmenu = e => { e.preventDefault(); const uid = uidDe(this.esc.tocar(...pt(e))); if (uid) this.ampliar(uid); };
    }
  }
  g.Partida = Partida;
})(globalThis);
