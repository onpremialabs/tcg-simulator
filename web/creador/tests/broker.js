"use strict";
/* Un servidor MQTT mínimo en memoria, con lo que usan las salas: conectar con despedida, suscribir y publicar. */
function broker() {
  const clientes = new Set(), visto = [];
  return { visto, clientes, conectar(envia) {
    const c = { temas: new Set(), envia, despedida: null }; clientes.add(c); let resto = Buffer.alloc(0);
    const campo = (b, k) => { const n = b.readUInt16BE(k); return [b.subarray(k + 2, k + 2 + n), k + 2 + n]; };
    const paquete = (cab, cuerpo) => { const largo = []; let n = cuerpo.length; do { largo.push(n % 128 | (n > 127 ? 128 : 0)); n = Math.floor(n / 128); } while (n); return Buffer.concat([Buffer.from([cab, ...largo]), cuerpo]); };
    const publicar = (tema, dato) => { visto.push({ tema, dato }); const p = paquete(0x30, Buffer.concat([Buffer.from([tema.length >> 8, tema.length & 255]), Buffer.from(tema), dato])); for (const o of clientes) if (o.temas.has(tema)) o.envia(p); };
    function atiende(cab, b) {
      if (cab >> 4 === 1) { let [, k] = campo(b, 0); k += 4; let id, tema, dato; [id, k] = campo(b, k); [tema, k] = campo(b, k); [dato, k] = campo(b, k); c.despedida = [String(tema), Buffer.from(dato)]; c.envia(Buffer.from([0x20, 2, 0, 0])); }
      else if (cab >> 4 === 8) { const [tema] = campo(b, 2); c.temas.add(String(tema)); c.envia(Buffer.from([0x90, 3, b[0], b[1], 0])); }
      else if (cab >> 4 === 3) { const [tema, k] = campo(b, 0); publicar(String(tema), Buffer.from(b.subarray(k))); }
      else if (cab >> 4 === 12) c.envia(Buffer.from([0xd0, 0]));
      else if (cab >> 4 === 14) c.despedida = null;
    }
    return {
      recibe(d) { resto = Buffer.concat([resto, Buffer.from(d)]); for (;;) { let n = 0, k = 1, x = 128; for (let m = 1; x & 128; m *= 128) { if (k >= resto.length) return; x = resto[k++]; n += (x & 127) * m; } if (resto.length < k + n) return; const cab = resto[0], cuerpo = resto.subarray(k, k + n); resto = resto.subarray(k + n); atiende(cab, cuerpo); } },
      cierra() { if (!clientes.delete(c)) return; if (c.despedida) publicar(...c.despedida); },
    };
  } };
}
/* La misma cara que WebSocket, hablando con el servidor en memoria. */
function enchufe(servidor) {
  return class {
    constructor() { this.readyState = 0; setTimeout(() => { this.readyState = 1; this.lado = servidor.conectar(b => setTimeout(() => this.onmessage && this.onmessage({ data: Uint8Array.from(b).buffer }))); this.onopen && this.onopen(); }); }
    send(b) { this.lado.recibe(b); }
    close() { if (this.readyState === 3) return; this.readyState = 3; this.lado.cierra(); this.onclose && setTimeout(this.onclose); }
  };
}
module.exports = { broker, enchufe };
