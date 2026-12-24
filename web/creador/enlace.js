"use strict";
/* Conexión entre dos navegadores. Dos transportes con la misma cara:
   - sala: la del visor de claude.ai (código corto);
   - directo: WebRTC, copiando un código de ida y otro de vuelta (sin servidor propio).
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
    const s = await room.join("taller-" + cod.toLowerCase().trim()); alListo && alListo(cod);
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

  /* --- WebRTC con códigos copiados --- */
  const hayDirecto = () => typeof RTCPeerConnection === "function";
  const nuevoPC = () => new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
  const reunir = pc => new Promise(f => { if (pc.iceGatheringState === "complete") return f(); pc.addEventListener("icegatheringstatechange", () => pc.iceGatheringState === "complete" && f()); setTimeout(f, 4000); });
  const canal = (pc, dc) => new Promise((si, no) => {
    const abierto = () => { const en = new Enlace(m => dc.readyState === "open" && dc.send(JSON.stringify(m)), 0); dc.onmessage = e => { try { en.recibir(JSON.parse(e.data)); } catch { } }; dc.onclose = () => en.cerrar("La otra persona se desconectó.", true); en.alFin = () => pc.close(); si(en); };
    dc.readyState === "open" ? abierto() : dc.onopen = abierto; pc.addEventListener("connectionstatechange", () => pc.connectionState === "failed" && no(new Error("No se pudo conectar. Suele pasar entre redes móviles; prueben con la misma wifi.")));
  });
  async function invitar() { const pc = nuevoPC(), dc = pc.createDataChannel("juego"), fin = canal(pc, dc); fin.catch(() => { }); await pc.setLocalDescription(await pc.createOffer()); await reunir(pc); return { codigo: await empacar({ o: pc.localDescription.sdp }), cerrar: () => pc.close(), async aceptar(c) { let r; try { r = await abrir(c.trim()); } catch { } if (!r || !r.r) throw new Error("Ese no es un código de respuesta."); await pc.setRemoteDescription({ type: "answer", sdp: r.r }); return fin; } }; }
  async function responder(c) { let r; try { r = await abrir(c.trim()); } catch { } if (!r || !r.o) throw new Error("Ese no es un código de invitación."); const pc = nuevoPC(), fin = new Promise((si, no) => { pc.ondatachannel = e => canal(pc, e.channel).then(si, no); }); await pc.setRemoteDescription({ type: "offer", sdp: r.o }); await pc.setLocalDescription(await pc.createAnswer()); await reunir(pc); return { codigo: await empacar({ r: pc.localDescription.sdp }), conectado: fin, cerrar: () => pc.close() }; }

  g.Red = { Enlace, sala, codigo, invitar, responder, hayDirecto, empacar, abrir }; if (typeof module === "object") module.exports = g.Red;
})(globalThis);
