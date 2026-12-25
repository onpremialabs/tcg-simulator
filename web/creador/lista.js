"use strict";
/* Mazos en texto plano: lee una lista («4 Nombre», con o sin edición y número) y la escribe. Sin DOM. Lo que no reconoce queda como duda. */
(function (g) {
  const C = g.Catalogo || require("./catalogo.js");
  const llano = s => String(s ?? "").replace(/♂/g, " m ").replace(/♀/g, " f ").normalize("NFD").replace(/[\u0300-\u036f'’`´]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
  const RUIDO = new Set(["holo", "foil", "reverse", "promo", "1st", "edition", "edicion", "n", "no", "num", "ed", "set"]), MAX = 200;
  const TITULO = /^(total|pokemon|trainers?|entrenador(es)?|energ(y|ies|ias?)|criaturas?|hechizos?|artefactos?|recursos?|cartas|cards|mazo|deck|decklist|deck list|sideboard|supporters?|items?|stadiums?|herramientas?|estadios?|aliados?|talismanes|talisman|totems?|armas?|oros?)( (cards?|cartas?|total|list))*( \d+)*$/;
  const numero = id => { const m = String(id).match(/(\d+)\D*$/); return m ? +m[1] : null; };
  /* Dos impresiones que se juegan igual no son una elección que valga la pena preguntar. */
  const huella = (J, c) => { const { id, imagen, edicion, rareza, semilla, motivo, ambiente, evolucionaDe, largo, completa, ...r } = c; return JSON.stringify([r, evolucionaDe ? (J.cartas.find(x => x.id === evolucionaDe) || {}).nombre : ""]); };

  function indice(J) {
    const nombres = new Map(), eds = new Map(), pon = (k, v) => k && !eds.has(k) && eds.set(k, v);
    for (const c of J.cartas) { const k = llano(c.nombre); nombres.has(k) ? nombres.get(k).push(c) : nombres.set(k, [c]); }
    const l = [...new Set(J.cartas.map(c => c.edicion).filter(Boolean))], pal = e => llano(e).split(" ");
    for (const e of l) pon(llano(e), e);
    for (const e of l) if (pal(e).length > 1) pon(pal(e).map(p => p[0]).join(""), e);
    for (const e of l) { const p = pal(e); if (/^\d+$/.test(p.at(-1))) pon(p[0][0] + p.at(-1), e); }
    for (const e of l) if (pal(e).length === 1) { pon(pal(e)[0].slice(0, 2), e); pon(pal(e)[0].slice(0, 3), e); }
    for (const e of l) { const m = J.cartas.find(c => c.edicion === e).id.match(/^([a-z]+?)(\d+)_/); if (m) { pon(m[1] + m[2], e); pon(m[1][0] + m[2], e); } }
    /* Los recursos básicos también valen por el nombre de su facción: «Fuego», «Energía Fuego». */
    const alias = new Map(), rec = llano(J.reglas.nombreRecurso);
    for (const c of J.cartas) if (c.tipo === "recurso" && !c.da) { const f = J.facciones.find(f => f.id === c.faccion); for (const k of [f && llano(f.nombre), llano(c.nombre).replace(/\benergy\b/, "").trim()]) if (k) for (const n of [k, `${rec} ${k}`, `${k} ${rec}`, `${k} energy`]) if (!nombres.has(n)) alias.has(n) ? alias.get(n).push(c) : alias.set(n, [c]); }
    return { nombres, eds, alias };
  }
  function distancia(a, b, tope) {
    if (Math.abs(a.length - b.length) > tope) return 99; let f = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const h = [i]; for (let k = 1; k <= b.length; k++) h[k] = Math.min(f[k] + 1, h[k - 1] + 1, f[k - 1] + (a[i - 1] !== b[k - 1])); f = h; } return f[b.length];
  }
  /* El final de una línea: edición, número o adornos. Devuelve null si es otra cosa. */
  function cola(I, l) {
    const r = { ed: null, num: null, ajena: "" }; l = l.filter(Boolean);
    while (l.length) {
      let k = 0; for (let n = Math.min(4, l.length); n && !k; n--) { const e = !r.ed && I.eds.get(l.slice(0, n).join(" ")); if (e) { r.ed = e; k = n; } }
      if (!k) { if (/^\d+$/.test(l[0])) r.num ??= +l[0]; else if (!RUIDO.has(l[0])) { if (r.ajena || !/^[a-z]{2,4}\d{0,2}$/.test(l[0]) || !/^\d+$/.test(l[1] || "")) return null; r.ajena = l[0].toUpperCase(); } k = 1; }
      l = l.slice(k);
    }
    return r;
  }
  function carta(I, txt) {
    const w = llano(txt).split(" ");
    for (let n = w.length; n; n--) { const k = w.slice(0, n).join(" "), cs = I.nombres.get(k) || I.alias.get(k) || I.alias.get(k.replace(/^(basic|basica) | (basic|basica)$/g, "")); if (!cs) continue; const f = cola(I, w.slice(n)); if (f) return { cs, ...f }; }
    return null;
  }
  function parecidas(I, txt) {
    const w = llano(txt).split(" "); let n = w.length; for (let i = 1; i < w.length; i++) if (cola(I, w.slice(i))) { n = i; break; }
    const q = w.slice(0, n).join(" "), tope = q.length < 5 ? 1 : q.length < 12 ? 2 : 3, l = [];
    for (const [k, cs] of I.nombres) { const d = distancia(q, k, tope); if (d <= tope) l.push({ d, cs }); }
    if (!l.length && q.length > 3) for (const [k, cs] of I.nombres) if (k.includes(q)) l.push({ d: 9, cs });
    return { l: l.sort((a, b) => a.d - b.d).slice(0, 6), f: cola(I, w.slice(n)) };
  }
  /* Cantidad y nombre: «4 X», «4x X», «X x4», «X, 4». */
  function partir(I, t) {
    t = t.replace(/^[\s*•·\-–—>]+/, "").replace(/[\t;|]+/g, " ").trim(); let m = t.match(/^(\d{1,3})(?:\s*[x×]\s+|[x×](?=\S)|\s*,\s*|\s+)(.+)$/i); if (m) return { n: +m[1], t: m[2] };
    if ((m = t.match(/^[x×]\s*(\d{1,3})\s+(.+)$/i)) || (m = t.match(/^(.+?)[\s,]+[x×]\s*(\d{1,3})$/i)?.map((v, i, a) => a[[0, 2, 1][i]]))) return { n: +m[1], t: m[2] };
    if (!I.nombres.has(llano(t)) && (m = t.match(/^(.+?)(?:\s*,\s*|\s*:\s*|\s+)\(?(\d{1,2})\)?$/)) && (I.nombres.has(llano(m[1])) || I.alias.has(llano(m[1])))) return { n: +m[2], t: m[1] };
    return { n: null, t };
  }

  function leer(J, texto) {
    const I = indice(J), r = { nombre: "", lineas: [], dudas: [], corto: false }, H = new Map(), h = c => H.get(c) || (H.set(c, huella(J, c)), H.get(c)); let crudas = String(texto ?? "").slice(0, 20000).split(/\r?\n/);
    crudas = crudas.flatMap(l => /[,;]\s*\d+\s*[x×]?\s+\S/i.test(l) && !I.nombres.has(llano(l.replace(/^\s*\d+\s*x?\s/i, ""))) ? l.split(/[,;]\s*(?=\d+\s*[x×]?\s+\S)/i) : [l]).map(l => l.trim()).filter(Boolean); if (crudas.length > MAX) { crudas.length = MAX; r.corto = true; }
    const leidas = [];
    for (const l of crudas) {
      const m = l.match(/^(?:nombre|name|deck|mazo|t[ií]tulo|title)\s*:\s*(.+)$/i); if (m) { r.nombre ||= m[1].trim().slice(0, 40); continue; }
      if (/^(#|\/\/|={2,}|\*{2,}|-{2,})/.test(l)) continue;
      const p = partir(I, l), c = carta(I, p.t); if (p.n === 0) continue;
      if (c && !(p.n === null && TITULO.test(llano(l)) && !I.nombres.has(llano(l)))) { leidas.push({ n: p.n ?? 1, texto: l, ...c }); continue; }
      if (p.n === null && (TITULO.test(llano(l)) || !llano(l))) continue;
      const q = parecidas(I, p.t), una = q.l[0] && q.l[0].d < 9 && (!q.l[1] || q.l[1].d > q.l[0].d);
      if (una) { leidas.push({ n: p.n ?? 1, texto: l, cs: q.l[0].cs, ...(q.f || {}), nota: `Se leyó «${q.l[0].cs[0].nombre}»` }); continue; }
      if (p.n === null && !leidas.length && !r.dudas.length && !r.nombre) { r.nombre = l.replace(/[:\s]+$/, "").slice(0, 40); continue; }
      r.dudas.push({ n: p.n ?? 1, texto: l, ops: q.l.map(x => x.cs[0].id) });
    }
    /* Sin edición escrita, se usa la que más aparece en la lista; si no, la primera impresión. */
    const uso = {}; for (const x of leidas) if (x.ed) uso[x.ed] = (uso[x.ed] || 0) + x.n;
    for (const x of leidas) {
      const nota = [x.nota]; let l = x.ed ? x.cs.filter(c => c.edicion === x.ed) : x.cs; if (!l.length) { nota.push(`No está en ${x.ed}`); l = x.cs; }
      if (x.ajena) nota.push(`No conozco la edición ${x.ajena}`); const num = x.num !== null && x.num !== undefined && !x.ajena ? l.filter(c => numero(c.id) === x.num) : [];
      const c = num[0] || [...l].sort((a, b) => (uso[b.edicion] || 0) - (uso[a.edicion] || 0))[0], vistas = new Set([h(c)]), ops = [c.id];
      if (!num.length || !x.ed) for (const o of x.cs) if (!vistas.has(h(o))) { vistas.add(h(o)); ops.push(o.id); }
      r.lineas.push({ n: Math.min(x.n, 100), texto: x.texto, id: c.id, ops, nota: nota.filter(Boolean).join(". ") });
    }
    return r;
  }
  const cartas = r => { const m = {}; for (const l of [...r.lineas, ...r.dudas]) if (l.id) m[l.id] = Math.min(100, (m[l.id] || 0) + l.n); return m; };

  /* El mismo formato que lee: por tipos, y con edición y número solo si el nombre no basta. */
  function escribir(J, m) {
    const veces = {}, out = [`Mazo: ${m.nombre}`]; for (const c of J.cartas) veces[llano(c.nombre)] = (veces[llano(c.nombre)] || 0) + 1;
    for (const t of new Set(J.cartas.map(c => c.tipo))) { const l = J.cartas.filter(c => c.tipo === t && m.cartas[c.id]); if (l.length) out.push("", `# ${C.nombreTipo(J, t)}: ${l.reduce((a, c) => a + m.cartas[c.id], 0)}`, ...l.map(c => `${m.cartas[c.id]} ${c.nombre}${veces[llano(c.nombre)] > 1 && c.edicion ? ` (${c.edicion} ${numero(c.id) ?? ""})`.replace(" )", ")") : ""}`)); }
    return out.join("\n") + "\n";
  }
  const api = { leer, cartas, escribir }; g.Lista = api; if (typeof module === "object") module.exports = api;
})(typeof globalThis === "object" ? globalThis : this);
