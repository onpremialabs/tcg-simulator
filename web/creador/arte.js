"use strict";
/* Pinta cartas en canvas 2D: ilustración generada por motivo y semilla, o imagen subida. */
(function (g) {
  const W = 360, H = 504, C = g.Catalogo;
  const imgs = new Map();
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mez = (a, b, t) => { const x = hex(a), y = hex(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const rnd = s => () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; };
  const poli = (x, p, c) => { x.fillStyle = c; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
  const disco = (x, a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
  const loma = (x, y, amp, r, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, H); let a = y; const f = 1 + r() * 2, d = r() * 6; for (let i = 0; i <= W; i += 12) { a = y + Math.sin(i / W * 6 * f + d) * amp + Math.sin(i / W * 17 + d) * amp * .3; x.lineTo(i, a); } x.lineTo(W, H); x.fill(); };
  /* Cada motivo dibuja una silueta reconocible centrada en (180,190). */
  const FIG = {
    volcan(x, o, l) { poli(x, [[40, 330], [140, 130], [165, 142], [195, 136], [220, 130], [320, 330]], o); poli(x, [[140, 130], [165, 142], [195, 136], [220, 130], [205, 190], [190, 165], [180, 250], [168, 170], [152, 200]], l); disco(x, 170, 95, 26, l + "88"); disco(x, 205, 66, 34, l + "55"); },
    luna(x, o, l) { disco(x, 180, 160, 92, l); disco(x, 222, 138, 80, o); poli(x, [[0, 330], [60, 280], [120, 315], [200, 262], [270, 312], [360, 280], [360, 360], [0, 360]], o); },
    ola(x, o, l) { x.lineCap = "round"; for (let i = 0; i < 4; i++) { x.strokeStyle = i % 2 ? o : l; x.lineWidth = 26 - i * 3; x.beginPath(); x.arc(200, 215, 118 - i * 26, Math.PI * .75, Math.PI * 1.95); x.stroke(); } poli(x, [[0, 270], [90, 300], [360, 275], [360, 360], [0, 360]], o); },
    bosque(x, o, l, r) { for (let i = 0; i < 9; i++) { const a = 10 + i * 42 + r() * 16, h = 130 + r() * 110, c = i % 3 ? o : mez(o, l, .35); for (let k = 0; k < 3; k++) poli(x, [[a - 34 + k * 7, 330 - k * h * .25], [a + 34 - k * 7, 330 - k * h * .25], [a, 330 - h * .5 - k * h * .25]], c); } },
    ojo(x, o, l) { x.fillStyle = l; x.beginPath(); x.moveTo(40, 190); x.quadraticCurveTo(180, 60, 320, 190); x.quadraticCurveTo(180, 320, 40, 190); x.fill(); disco(x, 180, 190, 58, o); x.fillStyle = l; x.beginPath(); x.ellipse(180, 190, 11, 46, 0, 0, 7); x.fill(); },
    serpiente(x, o, l) { x.lineCap = "round"; x.lineJoin = "round"; for (const [c, w] of [[o, 46], [l, 12]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(60, 315); x.bezierCurveTo(360, 330, 330, 210, 180, 215); x.bezierCurveTo(40, 220, 60, 100, 205, 108); x.stroke(); } poli(x, [[190, 74], [262, 88], [288, 116], [250, 140], [190, 140]], o); disco(x, 240, 104, 7, l); },
    llama(x, o, l) { for (const [c, s] of [[o, 1], [l, .62]]) { x.fillStyle = c; x.beginPath(); x.moveTo(180, 325); x.bezierCurveTo(180 - 150 * s, 310, 180 - 95 * s, 325 - 150 * s, 180 - 30 * s, 325 - 250 * s); x.bezierCurveTo(180 + 5 * s, 325 - 170 * s, 180 + 40 * s, 325 - 185 * s, 180 + 45 * s, 325 - 215 * s); x.bezierCurveTo(180 + 130 * s, 325 - 100 * s, 180 + 110 * s, 315, 180, 325); x.fill(); } },
    cristal(x, o, l) { for (const [a, h, w] of [[105, 150, 30], [255, 175, 34], [180, 250, 46]]) { poli(x, [[a - w, 325], [a - w, 325 - h * .7], [a, 325 - h], [a, 325]], l); poli(x, [[a, 325], [a, 325 - h], [a + w, 325 - h * .7], [a + w, 325]], o); } },
    torre(x, o, l) { poli(x, [[115, 330], [128, 130], [232, 130], [245, 330]], o); for (let i = 0; i < 4; i++) poli(x, [[112 + i * 37, 130], [112 + i * 37, 92], [136 + i * 37, 92], [136 + i * 37, 130]], o); poli(x, [[166, 225], [166, 180], [180, 160], [194, 180], [194, 225]], l); poli(x, [[158, 330], [158, 282], [180, 260], [202, 282], [202, 330]], l); },
    engranaje(x, o, l) { x.save(); x.translate(180, 190); for (let i = 0; i < 10; i++) { x.rotate(Math.PI / 5); poli(x, [[-20, -128], [20, -128], [27, -84], [-27, -84]], o); } x.restore(); disco(x, 180, 190, 100, o); disco(x, 180, 190, 56, l); disco(x, 180, 190, 30, o); },
    espectro(x, o, l) { x.fillStyle = l; x.beginPath(); x.moveTo(95, 330); x.bezierCurveTo(85, 130, 115, 70, 180, 70); x.bezierCurveTo(245, 70, 275, 130, 265, 330); for (let i = 0; i < 5; i++) x.lineTo(248 - i * 34 + (i % 2 ? -4 : 4), i % 2 ? 330 : 292); x.fill(); for (const a of [150, 210]) { x.fillStyle = o; x.beginPath(); x.ellipse(a, 160, 15, 24, 0, 0, 7); x.fill(); } },
    barco(x, o, l) { poli(x, [[172, 60], [184, 60], [184, 262], [172, 262]], o); poli(x, [[166, 78], [166, 226], [74, 240]], l); poli(x, [[190, 92], [190, 232], [288, 240]], l); poli(x, [[184, 60], [232, 74], [184, 88]], o); poli(x, [[52, 256], [318, 256], [276, 318], [98, 318]], o); for (let i = 0; i < 5; i++) disco(x, 116 + i * 34, 282, 8, l); for (const a of [-20, 100, 220]) { x.strokeStyle = l; x.lineWidth = 7; x.beginPath(); x.arc(a + 70, 292, 60, .35, 2.8); x.stroke(); } },
    espada(x, o, l) { x.save(); x.translate(180, 195); x.rotate(.6); poli(x, [[-17, 60], [-17, -120], [0, -152], [0, 60]], l); poli(x, [[0, 60], [0, -152], [17, -120], [17, 60]], mez(l, o, .35)); poli(x, [[-58, 58], [58, 58], [50, 80], [-50, 80]], o); poli(x, [[-10, 80], [10, 80], [10, 130], [-10, 130]], o); disco(x, 0, 140, 16, l); x.restore(); },
  };
  function ilustracion(x, motivo, col, semilla) {
    const r = rnd(semilla * 7919 + 13), osc = mez(col, "#0c1216", .72), luz = mez(col, "#fff4d8", .78), gr = x.createLinearGradient(0, 0, 0, 360);
    gr.addColorStop(0, mez(col, "#0c1216", .25)); gr.addColorStop(1, mez(col, "#ffffff", .3)); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    disco(x, 60 + r() * 240, 70 + r() * 70, 40 + r() * 50, luz + "55");
    loma(x, 255, 22, r, mez(col, osc, .3)); loma(x, 292, 16, r, mez(col, osc, .55));
    (FIG[motivo] || FIG.luna)(x, osc, luz, r);
    for (let i = 0; i < 26; i++) disco(x, r() * W, r() * 330, .8 + r() * 2.4, luz + "aa");
  }
  /* Espera a que las imágenes subidas estén decodificadas. */
  /* Galería: las imágenes de un juego grande viven en galeria/<archivo>.js y se piden al necesitarlas. La clave es "archivo/id". */
  const guiones = new Map();
  function archivo(a) {
    if (!guiones.has(a)) guiones.set(a, new Promise(f => { const s = document.createElement("script"); s.src = `galeria/${a}.js`; s.onload = () => f(true); s.onerror = () => { guiones.delete(a); s.remove(); f(false); }; document.head.append(s); }));
    return guiones.get(a);
  }
  const abrir = (k, u) => new Promise(f => { const im = new Image(); im.onload = () => { imgs.set(k, im); f(true); }; im.onerror = () => f(false); im.src = u; });
  /* Falta traer la imagen de esta carta. */
  const falta = (juego, c) => !!(juego.galeria && c && c.imagen && !imgs.has(c.imagen) && !juego.imagenes[c.imagen] && /^[a-z0-9_]+\/\w+$/.test(c.imagen));
  async function pedir(juego, c) {
    if (!falta(juego, c)) return true; const k = c.imagen; if (!(g.Galeria || {})[k] && !await archivo(k.split("/")[0])) return false;
    return imgs.has(k) || !!(g.Galeria || {})[k] && abrir(k, g.Galeria[k]);
  }
  const pedirMazos = (juego, mazos) => { const ids = new Set(mazos.flatMap(m => Object.keys(m.cartas))); return Promise.all(juego.cartas.filter(c => ids.has(c.id)).map(c => pedir(juego, c))); };
  function cargar(juego) {
    return Promise.all(Object.entries(juego.imagenes).map(([k, u]) => { const i = imgs.get(k); if (i && i.src === u) return 0; return new Promise(f => { const im = new Image(); im.onload = () => { imgs.set(k, im); f(); }; im.onerror = f; im.src = u; }); }));
  }
  const F = '"Grenze","Iowan Old Style",Georgia,serif', T = '"Grenze Gotisch","Grenze",Georgia,serif';
  function parrafo(x, partes, a, y, ancho, alto, maxTam) {
    /* partes: [{t, i}] con cursiva opcional; baja el cuerpo hasta que quepa. */
    for (let tam = maxTam; ; tam--) {
      const lin = [], lh = tam * 1.12;
      for (const p of partes) { x.font = `${p.i ? "italic " : p.b ? "700 " : "500 "}${tam}px ${F}`; let l = ""; for (const w of p.t.split(/\s+/)) { const z = l ? l + " " + w : w; if (x.measureText(z).width > ancho && l) { lin.push([l, x.font, p.i]); l = w; } else l = z; } lin.push([l, x.font, p.i]); }
      if (lin.length * lh <= alto || tam <= 13) { let q = y + (alto - lin.length * lh) / 2 + tam * .85; const max = Math.floor(alto / lh); for (const [l, f, i] of lin.slice(0, max)) { x.font = f; x.globalAlpha = i ? .72 : 1; x.fillText(l, a, q); q += lh; } x.globalAlpha = 1; return; }
    }
  }
  const caja = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
  const G = g.Pasos;
  function lineas(juego, c) {
    const p = [], act = juego.reglas.combate === "activa" && c.tipo === "criatura", ps = c.palabras.map(i => juego.palabras.find(z => z.id === i)).filter(Boolean);
    if (ps.length) p.push({ t: ps.map(z => z.nombre).join(", ") + ".", b: 1 });
    for (const h of c.habilidades) p.push({ t: C.textoHabilidad(juego, h) });
    const nom = i => (juego.cartas.find(z => z.id === i) || {}).nombre;
    if (c.evolucionaDe) p.unshift({ t: `Evoluciona de ${nom(c.evolucionaDe) || "?"}`, i: 1 });
    const nf = f => (juego.facciones.find(z => z.id === f) || {}).nombre || f;
    for (const h of c.poderes) p.push({ t: `Poder ${h.nombre}: ${h.k ? h.texto || G.texto(juego, h.pasos) : h.texto + " (aún no se ejecuta)"}` });
    if (c.pasos.length) p.push({ t: G.texto(juego, c.pasos) });
    if (c.ataques.some(a => a.pide)) {
      for (const a of c.ataques) { const inc = a.coste - Object.values(a.pide).reduce((x, y) => x + y, 0), cs = [...Object.entries(a.pide).map(([f, n]) => `${n} ${nf(f)}`), ...(inc ? [`${inc} de cualquiera`] : [])].join(" + ") || "gratis", t = a.x ? a.x + " (aún no se ejecuta)" : G.textoAtaque(juego, a); p.push({ t: `${a.nombre}${a.cifra ? " " + a.cifra : ""} (${cs})${t ? ": " + t : ""}` }); }
      p.push({ t: `${c.debil ? "Débil a " + nf(c.debil) + ". " : ""}${c.resiste ? "Resiste " + nf(c.resiste) + ". " : ""}Retirada ${c.retirada}.`, i: 1 });
    } else if (act) { for (const a of c.ataques) p.push({ t: `${a.nombre} (${a.coste}): ${a.dano}` + (a.hab ? ". " + C.textoHabilidad(juego, { ...a.hab, cuando: "al_entrar" }) : ""), b: !a.hab }); const f = juego.facciones.find(z => z.id === c.debil); p.push({ t: `${f ? "Débil a " + f.nombre + ". " : ""}Retirada ${c.retirada}`, i: 1 }); }
    if (c.ambiente && p.length < 2) p.push({ t: c.ambiente, i: 1 });
    return p;
  }
  function dibujar(cv, juego, c, x0 = {}) {
    const e0 = x0.escala || 1; cv.width = W * e0; cv.height = H * e0; const x = cv.getContext("2d"); x.scale(e0, e0); const fa = juego.facciones.find(f => f.id === c.faccion) || juego.facciones[0], col = fa.color, im = c.imagen && imgs.get(c.imagen);
    if (im && c.completa) {
      const e = Math.max(W / im.width, H / im.height); x.save(); caja(x, 0, 0, W, H, 24); x.clip(); x.drawImage(im, (W - im.width * e) / 2, (H - im.height * e) / 2, im.width * e, im.height * e); x.restore();
      if (x0.fuerza !== undefined && x0.fuerza !== c.fuerza && c.tipo === "criatura") { x.textAlign = "center"; pildora(x, juego.galeria ? 42 : 46, juego.galeria ? 48 : 456, 34, 5, x0.fuerza > c.fuerza ? "#1f7d45" : "#a3252c", "#fbf6e9", x0.fuerza, "#fff", `700 46px ${F}`, .45); } return;
    }
    if (im) { const e = Math.max(W / im.width, 372 / im.height); x.fillStyle = "#111"; x.fillRect(0, 0, W, H); x.drawImage(im, (W - im.width * e) / 2, (372 - im.height * e) / 2, im.width * e, im.height * e); } else ilustracion(x, c.motivo, col, c.semilla);
    const papel = "#fbf6e9", tinta = "#1c1a17", osc = mez(col, "#0c1216", .62);
    x.fillStyle = papel; x.beginPath(); x.moveTo(0, 344); x.quadraticCurveTo(W / 2, 318, W, 344); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    x.fillStyle = osc; x.beginPath(); x.moveTo(0, 306); x.quadraticCurveTo(W / 2, 280, W, 306); x.lineTo(W, 350); x.quadraticCurveTo(W / 2, 324, 0, 350); x.fill();
    x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillStyle = "#fff"; let t = 38; do x.font = `600 ${t}px ${T}`; while (x.measureText(c.nombre).width > 316 && --t > 16); x.fillText(c.nombre, W / 2, 316 + t * .28);
    x.fillStyle = mez(col, "#1c1a17", .35); x.font = `600 17px ${F}`; x.fillText(`${C.nombreTipo(juego, c.tipo)} · ${fa.nombre}`, W / 2, 358);
    x.fillStyle = tinta; const cri = c.tipo === "criatura", act = juego.reglas.combate === "activa", pos = juego.reglas.choque === "posicion"; parrafo(x, lineas(juego, c), W / 2, 366, 304, cri ? 74 : 112, 24);
    const sello = (a, b, r, f, v, tc) => { pildora(x, a, b, r, 4, f, papel, v, tc, `700 ${r * 1.35}px ${F}`, .45); };
    if (c.tipo !== "recurso" && (!C.sinCoste(juego.reglas) || (juego.reglas.tributos && cri))) sello(42, 42, 27, juego.tema.borde, c.coste, "#1c1a17");
    if (cri) {
      const fz = x0.fuerza ?? c.fuerza, vi = x0.vida ?? c.vida; if (!act) sello(40, 464, 26, fz > c.fuerza ? "#1f7d45" : fz < c.fuerza ? "#a3252c" : "#b3392b", fz);
      if (juego.reglas.choque === "dano" || pos) sello(W - 40, 464, 26, vi < c.vida ? "#a3252c" : "#25597d", vi);
    }
    if (c.rareza !== "comun") { x.save(); x.translate(W - 38, 38); x.rotate(Math.PI / 4); x.fillStyle = papel; x.fillRect(-15, -15, 30, 30); x.fillStyle = c.rareza === "epica" ? "#d8483a" : "#2d6f9e"; x.fillRect(-10, -10, 20, 20); x.restore(); }
    x.lineWidth = 12; x.strokeStyle = mez(col, "#0c1216", .5); caja(x, 6, 6, W - 12, H - 12, 22); x.stroke();
    if (x0.mudo) { x.fillStyle = "#20242acc"; x.fillRect(12, 352, W - 24, 90); x.fillStyle = "#fff"; x.font = `600 26px ${F}`; x.fillText("Silenciada", W / 2, 405); }
    if (x0.barrera) { x.lineWidth = 9; x.strokeStyle = "#ffe9a8"; caja(x, 14, 14, W - 28, H - 28, 16); x.stroke(); }
  }
  /* Círculo que se alarga si la cifra no cabe; en los bordes crece hacia dentro. */
  function pildora(x, a, b, r, m, f, papel, v, tc, letra, dy) {
    x.font = letra; const w = Math.max(r * 2, x.measureText(String(v)).width + r * .9), x0 = a < W / 2 ? a - r : a + r - w; x.fillStyle = papel; caja(x, x0 - m, b - r - m, w + 2 * m, 2 * (r + m), r + m); x.fill(); x.fillStyle = f; caja(x, x0, b - r, w, 2 * r, r); x.fill(); x.fillStyle = tc || "#fff"; x.fillText(v, x0 + w / 2, b + r * dy);
  }
  /* Versión para mano y mesa: ilustración a toda carta y números legibles en un teléfono. */
  function compacta(cv, juego, c, x0) {
    cv.width = W; cv.height = H; const x = cv.getContext("2d"), col = (juego.facciones.find(f => f.id === c.faccion) || juego.facciones[0]).color, im = c.imagen && imgs.get(c.imagen), osc = mez(col, "#0c1216", .68), cri = c.tipo === "criatura", R0 = juego.reglas;
    if (im && c.completa && juego.galeria) {
      x.save(); caja(x, 0, 0, W, H, 20); x.clip(); x.drawImage(im, 0, 0, W, H); if (x0.mudo) { x.fillStyle = "#20242acc"; x.fillRect(0, 200, W, 90); } x.restore(); x.textAlign = "center";
      const N = (a, r, f, v, tc) => pildora(x, a, r + 14, r, 7, f, "#fbf6e9", String(v), tc, `800 ${r * 1.55}px "Alegreya Sans","Gill Sans",sans-serif`, .5);
      if (R0.combate === "activa") {
        if (cri && x0.mesa) {
          N(W - 74, 58, x0.vida < c.vida ? "#7a1420" : "#25597d", x0.vida);
          const es = x0.energias || [], q = Math.min(62, (W - 40) / Math.max(1, es.length)); es.forEach((e, i) => { const a = 46 + i * q, b = H - 46; disco(x, a, b, 31, "#fbf6e9"); if (e === "*") { const g2 = x.createLinearGradient(a - 25, b, a + 25, b); ["#d9502b", "#e8bd24", "#4c9a3c", "#2f86d1", "#8d4fa3"].forEach((z, k) => g2.addColorStop(k / 4, z)); e = g2; } disco(x, a, b, 25, e); });
          (x0.estados || []).forEach((s, i) => { const b = 190 + i * 74; x.fillStyle = { v: "#6a2c86", dormido: "#23407a", confundido: "#a34a12", paralizado: "#8a7400", tipo: "#2b5d4a" }[s.k]; x.fillRect(0, b, W, 64); x.fillStyle = "#fff"; x.font = `800 48px "Alegreya Sans","Gill Sans",sans-serif`; x.fillText(s.t, W / 2, b + 48); });
        }
      } else if (cri) N(66, 52, x0.fuerza > c.fuerza ? "#1f7d45" : x0.fuerza < c.fuerza ? "#7a1420" : "#c23a2a", x0.fuerza); if (!x0.mesa && c.tipo !== "recurso" && !C.sinCoste(R0)) N(W - 60, 46, juego.tema.borde, x0.coste ?? c.coste, "#1c1a17");
      if (x0.mudo) { x.fillStyle = "#fff"; x.font = `600 44px ${F}`; x.fillText("Sin habilidad", W / 2, 260); }
      x.lineWidth = 12; x.strokeStyle = mez(col, "#ffffff", .25); caja(x, 6, 6, W - 12, H - 12, 18); x.stroke(); if (x0.barrera) { x.lineWidth = 16; x.strokeStyle = "#ffe9a8"; caja(x, 18, 18, W - 36, H - 36, 16); x.stroke(); } return;
    }
    x.fillStyle = osc; x.fillRect(0, 0, W, H); x.save();
    if (im) { const e = Math.max(W / im.width, 400 / im.height); x.drawImage(im, (W - im.width * e) / 2, (400 - im.height * e) / 2, im.width * e, im.height * e); } else { x.translate(0, x0.mesa ? -18 : 18); ilustracion(x, c.motivo, col, c.semilla); }
    x.restore(); const y = 338; x.fillStyle = osc; x.fillRect(0, y, W, H - y); x.textAlign = "center"; x.fillStyle = "#fff"; let t = 58; do x.font = `600 ${t}px ${T}`; while (x.measureText(c.nombre).width > 326 && --t > 22); x.fillText(c.nombre, W / 2, y + 34 + t * .3);
    const ps = juego.reglas.choque === "posicion" && cri && !x0.mudo ? [] : x0.mudo ? ["Silenciada"] : c.palabras.map(i => (juego.palabras.find(z => z.id === i) || {}).nombre).filter(Boolean), an = cri ? 128 : 320; x.fillStyle = "#ffe9b8";
    (ps.length ? ps : cri ? [] : [C.nombreTipo(juego, c.tipo)]).slice(0, 2).forEach((p, i) => { let q = 36; do x.font = `700 ${q}px ${F}`; while (x.measureText(p).width > an && --q > 14); x.fillText(p, W / 2, y + 100 + i * 36); });
    const sello = (a, b, r, f, v, tc) => { const s = String(v); pildora(x, a, b, r, 6, f, "#fbf6e9", s, tc, `800 ${r * (s.length > 3 ? 1.12 : s.length > 1 ? 1.3 : 1.6)}px "Alegreya Sans","Gill Sans",sans-serif`, .48); }, R = juego.reglas, act = R.combate === "activa", pos = R.choque === "posicion";
    if (!x0.mesa && c.tipo !== "recurso" && (!C.sinCoste(R) || (R.tributos && cri))) sello(62, 62, 46, juego.tema.borde, c.coste, "#1c1a17");
    if (cri) { if (!act) sello(pos ? 58 : 66, pos ? 446 : 436, pos ? 38 : 52, x0.fuerza > c.fuerza ? "#1f7d45" : x0.fuerza < c.fuerza ? "#7a1420" : "#c23a2a", x0.fuerza); if (R.choque === "dano" || pos) sello(W - (pos ? 58 : 66), pos ? 446 : 436, pos ? 38 : 52, x0.vida < c.vida ? "#7a1420" : "#25597d", x0.vida); }
    (x0.energias || []).forEach((e, i) => { const a = 40 + (i % 7) * 46, b = 42 + Math.floor(i / 7) * 46; disco(x, a, b, 22, "#fbf6e9"); disco(x, a, b, 17, e); });
    x.lineWidth = 14; x.strokeStyle = mez(col, "#ffffff", .25); caja(x, 7, 7, W - 14, H - 14, 22); x.stroke();
    if (x0.barrera) { x.lineWidth = 16; x.strokeStyle = "#ffe9a8"; caja(x, 18, 18, W - 36, H - 36, 16); x.stroke(); }
  }
  function dorso(cv, juego) {
    cv.width = W; cv.height = H; const x = cv.getContext("2d"), a = juego.tema.dorso, b = juego.tema.borde, im = juego.tema.reverso && imgs.get(juego.tema.reverso);
    if (im) { const e = Math.max(W / im.width, H / im.height); x.drawImage(im, (W - im.width * e) / 2, (H - im.height * e) / 2, im.width * e, im.height * e); return; }
    x.fillStyle = a; x.fillRect(0, 0, W, H);
    x.strokeStyle = b; x.lineWidth = 8; caja(x, 22, 22, W - 44, H - 44, 16); x.stroke(); x.save(); x.translate(W / 2, H / 2); x.lineWidth = 5;
    for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); x.beginPath(); x.moveTo(0, -46); x.quadraticCurveTo(44, -92, 0, -138); x.quadraticCurveTo(-44, -92, 0, -46); x.stroke(); } x.restore(); disco(x, W / 2, H / 2, 38, b);
    x.fillStyle = a; x.textAlign = "center"; x.font = `600 46px ${T}`; x.fillText([...juego.nombre.trim()][0] || "T", W / 2, H / 2 + 15);
  }
  /* Envoltorio original de cada edición: color, emblema y rayos salen de su nombre. Con imagen propia, se usa esa. */
  function sobre(cv, juego, edicion, n) {
    const A = 500, B = 840, x = cv.getContext("2d"); cv.width = A; cv.height = B; let h = 7; for (const c of edicion || juego.nombre) h = (h * 31 + c.charCodeAt(0)) >>> 0; const az = () => ((h = (h * 48271 + 11) % 2147483647) / 2147483647), t0 = Math.floor(az() * 360), t1 = (t0 + 40 + az() * 80) % 360, puntas = 5 + Math.floor(az() * 7), giro = az() * 3;
    const im = imgs.get(((juego.tema.sobres || []).find(s => s.e === edicion) || {}).k);
    if (im) { const e = Math.max(A / im.width, B / im.height); x.drawImage(im, (A - im.width * e) / 2, (B - im.height * e) / 2, im.width * e, im.height * e); }
    else {
      if (EMBLEMA[edicion]) return envoltorio(x, A, B, edicion, n), plastico(x, A, B);
      const f = x.createLinearGradient(0, 0, A, B); f.addColorStop(0, `hsl(${t0} 72% 26%)`); f.addColorStop(.5, `hsl(${t1} 74% 45%)`); f.addColorStop(1, `hsl(${t0} 78% 17%)`); x.fillStyle = f; x.fillRect(0, 0, A, B);
      x.save(); x.translate(A / 2, B * .47); x.globalAlpha = .17; x.fillStyle = "#fff"; for (let i = 0; i < 22; i++) { x.rotate(Math.PI / 11); x.beginPath(); x.moveTo(0, 0); x.lineTo(-32, -700); x.lineTo(32, -700); x.fill(); } x.globalAlpha = 1; x.rotate(giro);
      for (const [r, r2, col] of [[178, 104, `hsl(${t0} 80% 14%)`], [158, 90, `hsl(${(t1 + 30) % 360} 92% 64%)`], [96, 50, `hsl(${t0} 78% 22%)`]]) { x.fillStyle = col; x.beginPath(); for (let i = 0; i < puntas * 2; i++) { const a = i * Math.PI / puntas, q = i % 2 ? r2 : r; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.closePath(); x.fill(); } disco(x, 0, 0, 27, "#fff"); x.restore();
      x.textAlign = "center"; x.fillStyle = "#fff"; x.shadowColor = "#000a"; x.shadowBlur = 12; let tam = 68; do x.font = `600 ${tam}px ${T}`; while (x.measureText(edicion || juego.nombre).width > A - 70 && --tam > 24); x.fillText(edicion || juego.nombre, A / 2, 178); x.font = `700 32px ${F}`; x.fillText(`${n} cartas`, A / 2, B - 112); x.shadowBlur = 0;
    }
    plastico(x, A, B);
  }
  /* Brillo del plástico y sellos dentados. */
  function plastico(x, A, B) {
    const b = x.createLinearGradient(0, 0, A, 0); for (const [p, a] of [[0, .3], [.1, .02], [.24, .26], [.34, .02], [.78, 0], [.9, .18], [1, .02]]) b.addColorStop(p, `rgba(255,255,255,${a})`); x.fillStyle = b; x.fillRect(0, 0, A, B);
    for (const y of [0, B - 58]) { x.fillStyle = "#ffffff38"; x.fillRect(0, y, A, 58); x.fillStyle = "#0003"; for (let i = 0; i < A; i += 12) x.fillRect(i, y, 5, 58); }
    x.globalCompositeOperation = "destination-out"; for (let i = 0; i < A; i += 20) for (const [y, d] of [[0, 10], [B, -10]]) { x.beginPath(); x.moveTo(i, y); x.lineTo(i + 10, y + d); x.lineTo(i + 20, y); x.fill(); } x.globalCompositeOperation = "source-over";
  }
  /* Escenas originales para los sobres de Mitos y Leyendas: cielo, paisaje y emblema de cada edición. */
  const EMBLEMA = { "El Reto": ["#2a0d08", "#b3401a", "#ffcf5c", "espada"], "Mundo Gótico": ["#0b0820", "#4b2a86", "#d9c8ff", "castillo"], "La Ira del Nahual": ["#062019", "#0f7a5a", "#ffb637", "piramide"], Ragnarok: ["#06141f", "#2b6d92", "#d7f3ff", "hacha"], "El Reto: Extensión": ["#1c0a24", "#8a2350", "#ffd27a", "espada"], "Mundo Gótico: Extensión": ["#120507", "#7a1420", "#ffc9b0", "castillo"], "La Cofradía": ["#0c0f1e", "#28406e", "#ffdf8a", "caliz"], "Espíritu de Dragón": ["#1a0508", "#a3201c", "#ffe2a0", "dragon"] };
  function envoltorio(x, A, B, ed, n) {
    const [osc, med, luz, que] = EMBLEMA[ed], cx = A / 2, cy = 440, pol = (l, c) => { x.fillStyle = c; x.beginPath(); l.forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); x.fill(); }, espejo = l => [...l, ...l.slice().reverse().map(([a, b]) => [A - a, b])];
    const oro = x.createLinearGradient(0, 100, 0, 720); [["0", "#fff3c4"], [".3", "#e0a93a"], [".5", "#fff0b0"], [".75", "#a86a1c"], ["1", "#f0c766"]].forEach(([p, c]) => oro.addColorStop(+p, c));
    const acero = x.createLinearGradient(cx - 90, 0, cx + 90, 0); [[0, "#56606e"], [.48, "#f4f8ff"], [.52, "#8e9aab"], [1, "#d5dde8"]].forEach(([p, c]) => acero.addColorStop(p, c));
    const f = x.createLinearGradient(0, 0, 0, B); f.addColorStop(0, osc); f.addColorStop(.55, med); f.addColorStop(1, osc); x.fillStyle = f; x.fillRect(0, 0, A, B);
    const s = x.createRadialGradient(cx, cy - 40, 10, cx, cy - 40, 330); s.addColorStop(0, luz); s.addColorStop(.3, luz + "88"); s.addColorStop(1, luz + "00"); x.fillStyle = s; x.fillRect(0, 0, A, B);
    let h = 91; const az = () => (h = (h * 48271) % 2147483647) / 2147483647; x.fillStyle = luz; for (let i = 0; i < 110; i++) { x.globalAlpha = .15 + az() * .6; x.beginPath(); x.arc(az() * A, 60 + az() * 700, .8 + az() * 2.6, 0, 7); x.fill(); } x.globalAlpha = 1;
    if (que === "espada") {
      pol([[0, 610], [80, 520], [150, 590], [240, 500], [330, 600], [420, 515], [500, 600], [500, 840], [0, 840]], "#3b120a"); pol([[0, 690], [130, 610], [260, 690], [390, 620], [500, 690], [500, 840], [0, 840]], "#1b0704");
      x.lineWidth = 15; x.strokeStyle = oro; x.beginPath(); x.arc(cx, cy, 148, 0, 7); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, 126, 0, 7); x.stroke(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; disco(x, cx + Math.cos(a) * 148, cy + Math.sin(a) * 148, 4, "#5a2408"); }
      pol(espejo([[cx, 690], [cx - 24, 640], [cx - 24, 345]]), acero); pol(espejo([[cx, 650], [cx - 5, 630], [cx - 5, 350]]), "#5e6978"); pol(espejo([[cx - 104, 322], [cx - 84, 350], [cx, 358]]), oro); pol(espejo([[cx - 13, 240], [cx - 13, 326]]), "#4a1d0d"); disco(x, cx, 228, 23, oro); disco(x, cx, 228, 11, "#b3201a");
    } else if (que === "castillo") {
      disco(x, cx + 30, cy - 60, 150, "#efe6ff"); disco(x, cx - 20, cy - 95, 24, "#d8caf3"); disco(x, cx + 85, cy - 20, 34, "#d8caf3");
      const torre = (a, w, y) => { pol([[a - w, 840], [a - w, y], [a + w, y], [a + w, 840]], "#100a24"); pol([[a - w - 12, y + 4], [a, y - w * 2.7], [a + w + 12, y + 4]], "#1d1242"); for (const q of [30, 95]) { x.fillStyle = "#ffcf5c"; x.beginPath(); x.arc(a, y + q, 7, Math.PI, 0); x.lineTo(a + 7, y + q + 17); x.lineTo(a - 7, y + q + 17); x.fill(); } };
      torre(95, 30, 560); torre(400, 34, 530); torre(cx - 72, 32, 480); torre(cx + 78, 28, 510); torre(cx, 44, 410); pol([[0, 680], [120, 640], [250, 662], [390, 630], [500, 675], [500, 840], [0, 840]], "#070414");
      for (const [a, b, e] of [[130, 300, 1], [385, 260, .75], [330, 372, .5], [90, 400, .55]]) { x.save(); x.translate(a, b); x.scale(e, e); x.fillStyle = "#0b0720"; x.beginPath(); x.moveTo(0, 12); x.quadraticCurveTo(-18, -4, -30, 14); x.quadraticCurveTo(-38, -4, -62, 2); x.quadraticCurveTo(-34, -34, -8, -8); x.lineTo(-5, -17); x.lineTo(0, -9); x.lineTo(5, -17); x.lineTo(8, -8); x.quadraticCurveTo(34, -34, 62, 2); x.quadraticCurveTo(38, -4, 30, 14); x.quadraticCurveTo(18, -4, 0, 12); x.fill(); x.restore(); }
    } else if (que === "piramide") {
      x.save(); x.translate(cx, cy - 70); for (let i = 0; i < 20; i++) { x.rotate(Math.PI / 10); x.fillStyle = i % 2 ? "#ffb637" : "#d9531e"; x.beginPath(); x.moveTo(-15, -112); x.lineTo(0, i % 2 ? -172 : -146); x.lineTo(15, -112); x.fill(); } x.restore(); disco(x, cx, cy - 70, 108, oro); disco(x, cx, cy - 70, 92, "#7a2a10"); disco(x, cx, cy - 70, 80, "#ffb637");
      for (const q of [-32, 32]) { disco(x, cx + q, cy - 88, 15, "#7a2a10"); disco(x, cx + q, cy - 88, 6, "#fff3c4"); } x.fillStyle = "#7a2a10"; x.fillRect(cx - 36, cy - 48, 72, 13); for (let i = 0; i < 4; i++) x.fillRect(cx - 32 + i * 18, cy - 36, 9, 11);
      for (let i = 0; i < 6; i++) { const w = 74 + i * 36, y = 505 + i * 40; pol([[cx - w, y + 40], [cx - w + 9, y], [cx + w - 9, y], [cx + w, y + 40]], i % 2 ? "#23483b" : "#2f5e4c"); x.fillStyle = "#0006"; x.fillRect(cx - w, y + 34, w * 2, 6); } pol([[cx - 46, 745], [cx - 27, 505], [cx + 27, 505], [cx + 46, 745]], "#8aa68f"); x.fillStyle = "#23483b"; for (let y = 515; y < 745; y += 13) x.fillRect(cx - 46, y, 92, 4);
      for (const q of [0, 1]) for (let i = 0; i < 6; i++) { x.save(); x.translate(q ? A : 0, 720); x.scale(q ? -1 : 1, 1); x.rotate(-.1 - i * .27); x.fillStyle = i % 2 ? "#06281d" : "#0b3b2b"; x.beginPath(); x.ellipse(85, 0, 105, 15, 0, 0, 7); x.fill(); x.restore(); }
    } else if (que === "caliz") {
      /* Hermandad: arco de piedra, siete velas y un cáliz. */
      pol([[0, 840], [0, 300], [70, 250], [70, 840]], "#0a0d1a"); pol([[A, 840], [A, 300], [A - 70, 250], [A - 70, 840]], "#0a0d1a"); x.lineWidth = 34; x.strokeStyle = "#131a30"; x.beginPath(); x.arc(cx, 440, 205, Math.PI, 0); x.stroke(); x.lineWidth = 4; x.strokeStyle = oro; x.beginPath(); x.arc(cx, 440, 186, Math.PI, 0); x.stroke();
      for (let i = 0; i < 24; i++) { x.save(); x.translate(cx, 372); x.rotate(i * Math.PI / 12); x.fillStyle = luz + (i % 2 ? "2a" : "55"); x.beginPath(); x.moveTo(-5, -60); x.lineTo(0, i % 2 ? -150 : -186); x.lineTo(5, -60); x.fill(); x.restore(); }
      pol(espejo([[cx - 92, 340], [cx - 86, 400], [cx - 58, 452], [cx - 18, 476], [cx - 13, 560], [cx - 30, 590], [cx - 82, 616], [cx - 82, 632]]), oro); x.fillStyle = "#5c1020"; x.beginPath(); x.ellipse(cx, 342, 88, 17, 0, 0, 7); x.fill(); x.lineWidth = 7; x.strokeStyle = oro; x.beginPath(); x.ellipse(cx, 342, 92, 20, 0, 0, 7); x.stroke(); disco(x, cx, 520, 20, "#7d2a12"); disco(x, cx, 520, 14, "#e0503a"); for (const q of [-48, 0, 48]) { disco(x, cx + q, 402 + (q ? 0 : 14), 11, "#23407a"); disco(x, cx + q - 3, 398 + (q ? 0 : 14), 4, "#bcd6ff"); }
      pol([[0, 640], [A, 640], [A, 840], [0, 840]], "#080a14"); for (let i = 0; i < 7; i++) { const a = 72 + i * 59.3, al = 46 + Math.abs(i - 3) * 20; if (i === 3) continue; x.fillStyle = "#e9dcc0"; x.fillRect(a - 9, 650 - al, 18, al); const g2 = x.createRadialGradient(a, 634 - al, 2, a, 634 - al, 42); g2.addColorStop(0, "#ffd97a"); g2.addColorStop(1, "#ffd97a00"); x.fillStyle = g2; x.fillRect(a - 42, 592 - al, 84, 84); x.fillStyle = "#fff6d0"; x.beginPath(); x.ellipse(a, 636 - al, 5, 13, 0, 0, 7); x.fill(); }
    } else if (que === "dragon") {
      /* Sol naciente, montañas, torii y un dragón que serpentea. */
      disco(x, cx, cy - 40, 158, "#e8402c"); disco(x, cx, cy - 40, 146, "#f2583a"); pol([[0, 660], [110, 560], [190, 625], [260, 540], [350, 640], [430, 575], [500, 640], [500, 840], [0, 840]], "#4a0f12"); pol([[0, 720], [150, 680], [330, 712], [500, 675], [500, 840], [0, 840]], "#1d0507");
      for (const q of [cx - 92, cx + 92]) pol([[q - 9, 550], [q + 9, 550], [q + 13, 745], [q - 13, 745]], "#120304"); pol([[cx - 142, 520], [cx + 142, 520], [cx + 152, 498], [cx + 100, 510], [cx - 100, 510], [cx - 152, 498]], "#120304"); x.fillStyle = "#120304"; x.fillRect(cx - 128, 522, 256, 15); x.fillRect(cx - 108, 566, 216, 13);
      const N = 150, pt = t => [cx + Math.sin(t * 8.2 + .5) * (74 + t * 72), 262 + t * 400], ancho = t => 27 * Math.sin(Math.PI * Math.min(1, .3 + t * .72)) + 3; x.lineCap = "round";
      for (let i = 0; i <= N; i += 5) { const t = i / N, [a, b] = pt(t), [c, d] = pt(t + .01), an = Math.atan2(d - b, c - a), w = ancho(t); x.save(); x.translate(a, b); x.rotate(an); x.fillStyle = "#b3201a"; x.beginPath(); x.moveTo(-9, -w); x.lineTo(-13, -w - 15); x.lineTo(9, -w); x.fill(); x.restore(); }
      for (const [k, c] of [[7, "#1d0507"], [0, "#1f7a5c"]]) { x.strokeStyle = c; for (let i = 0; i < N; i++) { const [a, b] = pt(i / N), [e, d] = pt((i + 1) / N); x.lineWidth = 2 * ancho(i / N) + k; x.beginPath(); x.moveTo(a, b); x.lineTo(e, d); x.stroke(); } }
      for (let i = 2; i < N; i += 3) { const t = i / N, [a, b] = pt(t), [c, d] = pt(t + .01), w = ancho(t); x.save(); x.translate(a, b); x.rotate(Math.atan2(d - b, c - a)); x.strokeStyle = "#7fe0b0"; x.lineWidth = 2; x.beginPath(); x.arc(-4, -w * .25, w * .52, -1.2, 1.2); x.stroke(); x.fillStyle = "#f0cf7a"; x.fillRect(-3, w * .5, 5, w * .42); x.restore(); }
      const [ha, hb] = pt(0); x.save(); x.translate(ha - 6, hb - 8); x.rotate(-.12); pol([[30, -30], [58, -78], [44, -26], [72, -52], [50, -8], [82, -14], [48, 16], [70, 34], [30, 30]], "#b3201a"); pol([[8, -26], [20, -84], [30, -70], [26, -24]], "#f0cf7a"); pol([[36, 26], [-4, 40], [-70, 36], [-84, 20], [-40, 18], [-8, 6]], "#155c44"); pol([[40, -24], [4, -36], [-34, -22], [-82, -18], [-94, 2], [-84, 14], [-30, 10], [40, 12]], "#2a9a74"); for (const a of [-76, -58, -40]) pol([[a - 5, 10], [a + 5, 9], [a, 23]], "#fff"); pol([[-22, -12], [6, -18], [2, -4], [-12, -3]], "#ffe25a"); x.fillStyle = "#120304"; x.fillRect(-9, -15, 5, 11); disco(x, -82, -8, 4, "#0c3a2a"); x.strokeStyle = "#f0cf7a"; x.lineWidth = 4; for (const q of [-1, 1]) { x.beginPath(); x.moveTo(-84, 0); x.bezierCurveTo(-120, 10 + q * 16, -110, 60 + q * 10, -136 + q * 10, 74); x.stroke(); } x.restore();
    } else {
      x.lineCap = "round"; for (const [y, c] of [[220, "#6dffcf"], [255, "#5ac8ff"], [292, "#a58bff"]]) { x.strokeStyle = c + "44"; x.lineWidth = 40; x.beginPath(); x.moveTo(-20, y); x.bezierCurveTo(140, y - 90, 300, y + 90, 520, y - 40); x.stroke(); }
      pol([[0, 640], [90, 500], [170, 600], [260, 470], [350, 600], [430, 510], [500, 620], [500, 840], [0, 840]], "#123247"); for (const [a, b] of [[90, 500], [260, 470], [430, 510]]) pol([[a, b], [a - 28, b + 45], [a - 8, b + 34], [a + 8, b + 50], [a + 30, b + 42]], "#e8f7ff"); pol([[0, 720], [250, 670], [500, 725], [500, 840], [0, 840]], "#081a27");
      x.save(); x.translate(cx, cy); for (const q of [-1, 1]) { x.save(); x.scale(q, 1); x.rotate(.62); pol([[-9, -190], [9, -190], [9, 235], [-9, 235]], "#5b371c"); for (let y = 110; y < 220; y += 20) pol([[-11, y], [11, y + 9], [11, y + 15], [-11, y + 6]], "#c99a4a"); x.fillStyle = acero; x.beginPath(); x.moveTo(-9, -170); x.quadraticCurveTo(50, -165, 98, -205); x.quadraticCurveTo(128, -125, 92, -48); x.quadraticCurveTo(50, -95, -9, -95); x.fill(); x.restore(); } x.restore();
      disco(x, cx, cy + 5, 74, oro); disco(x, cx, cy + 5, 62, "#123247"); x.strokeStyle = oro; x.lineWidth = 9; for (let i = 0; i < 3; i++) { x.save(); x.translate(cx, cy + 5); x.rotate(i * Math.PI * 2 / 3); x.beginPath(); x.moveTo(0, -46); x.lineTo(27, 0); x.lineTo(-27, 0); x.closePath(); x.stroke(); x.restore(); }
    }
    x.strokeStyle = oro; x.lineWidth = 5; x.strokeRect(24, 78, A - 48, B - 156); x.lineWidth = 1.5; x.strokeRect(34, 88, A - 68, B - 176); for (const a of [24, A - 24]) for (const b of [78, B - 78]) pol([[a - 15, b], [a, b - 15], [a + 15, b], [a, b + 15]], oro);
    x.textAlign = "center"; let t = 74; const [tit, sub] = ed.split(": "); do x.font = `600 ${t}px ${T}`; while (x.measureText(tit).width > A - 90 && --t > 24); x.lineJoin = "round"; x.lineWidth = 13; x.strokeStyle = osc; x.strokeText(tit, cx, 172); x.fillStyle = oro; x.fillText(tit, cx, 172); if (sub) { x.font = `600 40px ${T}`; x.lineWidth = 10; x.strokeText(sub, cx, 218); x.fillText(sub, cx, 218); }
    x.font = `700 30px ${F}`; x.lineWidth = 9; x.strokeText(`${n} cartas`, cx, B - 104); x.fillText(`${n} cartas`, cx, B - 104);
  }
  g.Arte = { W, H, lineas, dibujar, compacta, dorso, sobre, cargar, falta, pedir, pedirMazos, mez, hex };
})(globalThis);
