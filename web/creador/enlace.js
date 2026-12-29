"use strict";
/* Conexión entre dos dispositivos con una sala de código corto. Dos transportes con la misma cara:
   - la sala del visor de claude.ai;
   - por internet, a través de un servidor público de mensajes (MQTT sobre WebSocket). Lo que pasa por él va
     cifrado con una clave que sale del código de la sala: el servidor no ve ni el código ni el contenido.
   Encima, entrega fiable y en orden de mensajes JSON de cualquier tamaño. */
(function (g) {
  const TROZO = 2800, MAX = 6000, espera = ms => new Promise(f => setTimeout(f, ms));
  async function tubo(datos, T) { return new Uint8Array(await new Response(new Blob([datos]).stream().pipeThrough(T)).arrayBuffer()); }
  async function empacar(o) { const b = await tubo(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream("gzip")); let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }
  async function abrir(s) { const b = Uint8Array.from(atob(s), c => c.charCodeAt(0)); return JSON.parse(new TextDecoder().decode(await tubo(b, new DecompressionStream("gzip")))); }

  class Enlace {
    /* crudo(obj) envía un objeto pequeño y puede perderse; ritmo: ms entre trozos. */
    constructor(crudo, ritmo) { this.crudo = crudo; this.ritmo = ritmo; this.cola = []; this.sal = 0; this.ent = 0; this.vivo = true; this.alRecibir = this.alCerrar = this.alProgreso = null; this.buzon = []; }
    enviar(o) { this.cola.push(o); if (!this.va) this.bombear(); }
    async bombear() {
      this.va = true;
      while (this.cola.length && this.vivo) {
        const s = await empacar(this.cola.shift()), id = ++this.sal, n = Math.ceil(s.length / TROZO); let faltan = [...Array(n).keys()];
        for (let v = 0; faltan.length && this.vivo; v++) {
          if (v > 40) { this.cerrar("La otra persona no responde."); break; }
          for (const k of faltan) { if (!this.vivo) return; this.crudo({ i: id, k, n, d: s.slice(k * TROZO, (k + 1) * TROZO) }); if (this.ritmo) await espera(this.ritmo); }
          const r = await new Promise(f => { this.acuse = { id, f }; setTimeout(f, 1500, null); this.crudo({ q: id, n }); }); if (r) { faltan = r; if (faltan.length) await espera(60); }
        }
      }
      this.va = false;
    }
    async recibir(m) {
      if (!this.vivo || !m || typeof m !== "object") return;
      if (m.adios) return this.cerrar("La otra persona salió.", true);
      if (Number.isInteger(m.a)) { if (this.acuse && this.acuse.id === m.a && Array.isArray(m.f)) this.acuse.f(m.f); return; }
      const id = m.i ?? m.q; if (!Number.isInteger(id) || !Number.isInteger(m.n) || m.n < 1 || m.n > MAX) return;
      if (id <= this.ent) { if (m.q) this.crudo({ a: id, f: [] }); return; } if (id !== this.ent + 1) return;
      if (!this.parte || this.parte.id !== id) this.parte = { id, n: m.n, t: [], c: 0 }; const p = this.parte;
      if (m.i && m.k >= 0 && m.k < p.n && typeof m.d === "string" && p.t[m.k] === undefined) { p.t[m.k] = m.d; p.c++; if (p.n > 8 && this.alProgreso) this.alProgreso(p.c / p.n); }
      if (m.q) { const f = []; for (let k = 0; k < p.n && f.length < 300; k++) if (p.t[k] === undefined) f.push(k); this.crudo({ a: id, f }); }
      if (p.c === p.n) { this.ent = id; this.parte = null; this.crudo({ a: id, f: [] }); this.orden = (this.orden || Promise.resolve()).then(async () => { let o; try { o = await abrir(p.t.join("")); } catch { return; } this.entregar(o); }); }
    }
    entregar(o) { if (this.alRecibir) this.alRecibir(o); else this.buzon.push(o); }
    escuchar(f) { this.alRecibir = f; for (const o of this.buzon.splice(0)) f(o); }
    cerrar(motivo, ajeno) { if (!this.vivo) return; if (!ajeno) try { this.crudo({ adios: 1 }); } catch { } this.vivo = false; if (this.alFin) setTimeout(this.alFin, 200); if (this.alCerrar) this.alCerrar(motivo || ""); }
  }

  /* --- Sala de claude.ai --- */
  const LETRAS = "abcdefghjkmnpqrstuvwxyz23456789", codigo = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), x => LETRAS[x % LETRAS.length]).join("");
  /* Resuelve cuando hay dos. alListo(codigo) avisa en cuanto la sala existe. */
  async function sala(room, cod, anfitrion, alListo, senal) {
    const s = await room.join("taller-" + cod.toLowerCase().trim()); if (senal?.aborted) { s.leave().catch(() => { }); throw new Error("Cancelado"); } alListo && alListo(cod);
    return new Promise((si, no) => {
      let otro = null, en = null, reloj; const yo = () => (s.peers().find(p => p.sameTab) || {}).peer, emitir = m => s.emit("m", m).catch(e => { if (e && e.code === "not_permitted") falla("Tu acceso a esta página no permite jugar. Pide permiso de colaborador."); });
      const falla = t => { clearInterval(reloj); s.leave().catch(() => { }); en ? en.cerrar(t, true) : no(new Error(t)); };
      const listo = p => { otro = p; clearInterval(reloj); en = new Enlace(m => emitir({ para: otro, m }), 45); en.alFin = () => s.leave().catch(() => { }); si(en); };
      s.on("m", x => {
        if (x.sameTab || x.kind !== "viewer" || !x.data || typeof x.data !== "object") return; const d = x.data;
        if (anfitrion && d.hola) { if (!otro) listo(x.peer); return emitir(otro === x.peer ? { para: x.peer, soy: 1 } : { para: x.peer, lleno: 1 }); }
        if (d.para !== yo()) return; if (!anfitrion && !otro && d.lleno) return falla("Esa sala ya tiene dos jugadores."); if (!anfitrion && !otro && d.soy) return listo(x.peer);
        if (x.peer === otro && d.m) en.recibir(d.m);
      }, e => falla("Se perdió la sala (" + e.code + ")."));
      s.onPeers(c => { if (otro && c.left.some(p => p.peer === otro)) falla("La otra persona se desconectó."); });
      if (!anfitrion) { let n = 0; reloj = setInterval(() => { if (++n > 20) return falla("No hay nadie esperando en esa sala. Revisa el código."); emitir({ hola: 1 }); }, 1000); emitir({ hola: 1 }); }
      if (senal) senal.addEventListener("abort", () => falla("Cancelado"));
    });
  }

  /* --- Salas por internet --- */
  /* La primera letra del código dice en qué servidor está la sala. */
  const SERVIDORES = { a: "wss://broker.emqx.io:8084/mqtt", b: "wss://broker.hivemq.com:8884/mqtt" };
  const txt = s => new TextEncoder().encode(s), junta = (...l) => { const r = new Uint8Array(l.reduce((n, a) => n + a.length, 0)); let k = 0; for (const a of l) { r.set(a, k); k += a.length; } return r; };
  const campo = b => junta(Uint8Array.of(b.length >> 8, b.length & 255), b);
  function paquete(tipo, ...partes) { const c = junta(...partes), largo = []; let n = c.length; do { largo.push(n % 128 | (n > 127 ? 128 : 0)); n = Math.floor(n / 128); } while (n); return junta(Uint8Array.of(tipo, ...largo), c); }
  /* Separa los paquetes completos de lo recibido; devuelve lo que sobra. */
  function leer(b, f) {
    for (;;) {
      let n = 0, k = 1, x = 128;
      for (let m = 1; x & 128; m *= 128) { if (k >= b.length || k > 4) return b; x = b[k++]; n += (x & 127) * m; }
      if (b.length < k + n) return b; f(b[0], b.subarray(k, k + n)); b = b.subarray(k + n);
    }
  }
  async function claves(nombre) {
    const base = await crypto.subtle.importKey("raw", txt(nombre), "PBKDF2", false, ["deriveBits"]), bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: txt("tcg-simulator"), iterations: 100000 }, base, 384));
    return { tema: "tcgsim/" + Array.from(bits.subarray(0, 16), x => x.toString(16).padStart(2, "0")).join(""), llave: await crypto.subtle.importKey("raw", bits.subarray(16), "AES-GCM", false, ["encrypt", "decrypt"]) };
  }
  const cifrar = async (llave, o) => { const iv = crypto.getRandomValues(new Uint8Array(12)); return junta(iv, new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, llave, txt(JSON.stringify(o))))); };
  const descifrar = async (llave, b) => JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.subarray(0, 12) }, llave, b.subarray(12))));

  /* La misma cara que la sala de claude.ai: join(nombre) → { peers, emit, on, onPeers, leave }. */
  function internet({ servidores = SERVIDORES, Socket = g.WebSocket, limite = 8000 } = {}) {
    return { async join(nombre) {
      const url = servidores[nombre.split("-").pop()[0]]; if (!url) throw new Error("Ese código no es de una sala. Revísalo.");
      const { tema, llave } = await claves(nombre), yo = codigo() + codigo(), adios = await cifrar(llave, { de: yo, fin: 1 }), ws = new Socket(url, "mqtt"); ws.binaryType = "arraybuffer";
      let alDato = null, alError = null, alSalir = null, resto = new Uint8Array(0), ping = 0, orden = Promise.resolve(), ida = Promise.resolve(), fuera = false;
      const manda = b => { if (ws.readyState === 1) ws.send(b); };
      await new Promise((si, no) => {
        const falla = () => { clearTimeout(reloj); const e = new Error("No se pudo conectar con el servidor de salas. Revisa tu internet."); e.sinServidor = true; try { ws.close(); } catch { } no(e); }, reloj = setTimeout(falla, limite);
        ws.onerror = falla; ws.onclose = falla;
        /* Si la conexión se corta, el servidor avisa por nosotros con el mensaje de despedida. */
        ws.onopen = () => manda(paquete(0x10, campo(txt("MQTT")), Uint8Array.of(4, 0x06, 0, 60), campo(txt("tcg" + yo)), campo(txt(tema)), campo(adios)));
        ws.onmessage = e => { resto = leer(junta(resto, new Uint8Array(e.data)), (cab, c) => {
          if (cab >> 4 === 2) { if (c[1]) return falla(); manda(paquete(0x82, Uint8Array.of(0, 1), campo(txt(tema)), Uint8Array.of(0))); }
          else if (cab >> 4 === 9) { clearTimeout(reloj); ws.onerror = null; ws.onclose = () => { clearInterval(ping); if (!fuera && alError) alError({ code: "sin_conexion" }); }; ping = setInterval(() => manda(paquete(0xc0)), 25000); si(); }
          else if (cab >> 4 === 3) { const d = c.slice(2 + (c[0] << 8 | c[1])); orden = orden.then(async () => { let o; try { o = await descifrar(llave, d); } catch { return; } if (o.de === yo) return; if (o.fin) return alSalir && alSalir({ left: [{ peer: o.de }] }); if (alDato) alDato({ sameTab: false, kind: "viewer", peer: o.de, data: o.m }); }); }
        }).slice(); };
      });
      const publica = d => manda(paquete(0x30, campo(txt(tema)), d));
      return {
        peers: () => [{ sameTab: true, peer: yo }],
        emit: (_, m) => ida = ida.then(async () => publica(await cifrar(llave, { de: yo, m }))),
        on: (_, f, err) => { alDato = f; alError = err; }, onPeers: f => alSalir = f,
        leave: async () => { if (fuera) return; fuera = true; clearInterval(ping); await ida; publica(adios); manda(paquete(0xe0)); ws.close(); },
      };
    } };
  }
  const limpio = c => String(c).toLowerCase().replace(/[^a-z0-9]/g, "");
  /* El código se muestra en dos grupos de cuatro. */
  const bonito = c => c.slice(0, 4).toUpperCase() + "-" + c.slice(4).toUpperCase();
  async function crearSala(alListo, senal, op = {}) {
    const red = internet(op); let fallo;
    for (const letra of Object.keys(op.servidores || SERVIDORES)) {
      try { return await sala(red, letra + codigo() + codigo().slice(0, 2), true, c => alListo(bonito(c)), senal); } catch (e) { if (!e.sinServidor || senal?.aborted) throw e; fallo = e; }
    }
    throw fallo;
  }
  const entrar = (cod, senal, op = {}) => sala(internet(op), limpio(cod), false, null, senal);
  const hayInternet = () => typeof WebSocket === "function" && !!g.crypto?.subtle && typeof CompressionStream === "function";

  g.Red = { Enlace, sala, codigo, internet, crearSala, entrar, hayInternet, SERVIDORES, empacar, abrir }; if (typeof module === "object") module.exports = g.Red;
})(globalThis);
