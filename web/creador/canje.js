"use strict";
/* Intercambio de cartas de la colección entre dos personas conectadas. Sin DOM.
   Cada una arma su oferta {idDeCarta: cuántas}; si las dos aceptan las mismas ofertas, el anfitrión lo cierra.
   Ofrecer sin recibir nada es regalar. */
(function (g) {
  const clave = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]]));
  /* Lo que llega de la otra persona: solo cartas que existen y cantidades razonables. null si no vale. */
  function limpia(o, existe) {
    if (!o || typeof o !== "object" || Array.isArray(o)) return null; const l = Object.entries(o);
    return l.length <= 100 && l.every(([k, n]) => existe(k) && Number.isInteger(n) && n > 0 && n <= 999) ? Object.fromEntries(l) : null;
  }
  const puede = (col, doy) => Object.entries(doy).every(([k, n]) => (col.cartas[k] || 0) >= n);
  /* Saca de la colección lo que se da y suma lo que se recibe; no toca nada si falta alguna carta. */
  function canjear(col, doy, recibo) {
    if (!puede(col, doy)) return false;
    for (const [k, n] of Object.entries(doy)) if (!(col.cartas[k] -= n)) delete col.cartas[k];
    for (const [k, n] of Object.entries(recibo)) col.cartas[k] = Math.min(9999, (col.cartas[k] || 0) + n);
    return true;
  }
  class Trato {
    /* op: {anfitrion, enviar(m), existe(id), puedo(doy), aplicar(doy, recibo), cambio()} */
    constructor(op) { this.op = op; this.limpiar(); }
    limpiar() { this.mia = {}; this.suya = {}; this.yo = this.el = false; }
    ofrecer(mia) { if (!this.op.puedo(mia)) return false; this.mia = mia; this.yo = this.el = false; this.op.enviar({ t: "oferta", cartas: mia }); this.op.cambio(); return true; }
    aceptar() { if (!Object.keys(this.mia).length && !Object.keys(this.suya).length) return; this.yo = true; this.op.enviar({ t: "acepto", da: this.mia, pide: this.suya }); this.cerrar(); this.op.cambio(); }
    recibir(m) {
      const L = o => limpia(o, this.op.existe);
      if (m.t === "oferta") { const s = L(m.cartas); if (!s) return; this.suya = s; this.yo = this.el = false; }
      else if (m.t === "acepto") { const da = L(m.da), pide = L(m.pide); if (!da || !pide || clave(da) !== clave(this.suya) || clave(pide) !== clave(this.mia)) return; this.el = true; this.cerrar(); }
      else if (m.t === "hecho") { const da = L(m.da), recibe = L(m.recibe); if (this.op.anfitrion || !this.yo || !da || !recibe || clave(da) !== clave(this.mia) || clave(recibe) !== clave(this.suya)) return; this.aplicar(da, recibe); }
      else return;
      this.op.cambio();
    }
    cerrar() { if (!this.op.anfitrion || !this.yo || !this.el || !this.op.puedo(this.mia)) return; const doy = this.mia, recibo = this.suya; this.op.enviar({ t: "hecho", da: recibo, recibe: doy }); this.aplicar(doy, recibo); }
    aplicar(doy, recibo) { if (this.op.aplicar(doy, recibo)) this.limpiar(); }
  }
  const api = { Trato, puede, canjear, limpia }; g.Canje = api; if (typeof module === "object") module.exports = api;
})(globalThis);
