"use strict";
/* Efectos de apertura de sobres: partículas, destello, sonido sintetizado y vibración. No usa archivos externos. */
(function (g) {
  let cv = null, x, l = [], corre = false, ac = null, antes = 0; const quieto = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
  let suena = true; try { suena = localStorage.getItem("taller-sonido") !== "no"; } catch { }
  function lienzo() { if (!cv) { cv = document.createElement("canvas"); cv.className = "fx"; cv.setAttribute("aria-hidden", "true"); document.body.append(cv); x = cv.getContext("2d"); } const e = Math.min(2, devicePixelRatio || 1), w = innerWidth * e | 0, h = innerHeight * e | 0; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } x.setTransform(e, 0, 0, e, 0, 0); }
  function paso(t) {
    const d = Math.min(.05, (t - antes) / 1000 || .016); antes = t; x.clearRect(0, 0, innerWidth, innerHeight);
    l = l.filter(p => (p.t += d) < p.dura); for (const p of l) { p.vy += p.g * d; p.vx *= 1 - p.roce * d; p.vy *= 1 - p.roce * d; p.x += p.vx * d; p.y += p.vy * d; p.a += p.va * d; const k = 1 - p.t / p.dura; x.save(); x.globalAlpha = Math.min(1, k * 1.8); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; if (p.f === "tira") { x.scale(1, Math.cos(p.t * 9 + p.a)); x.fillRect(-p.r, -p.r / 2.4, p.r * 2, p.r / 1.2); } else { const r = p.r * (.4 + k * .6); x.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * .28 : r; x.lineTo(Math.cos(i * Math.PI / 4) * q, Math.sin(i * Math.PI / 4) * q); } x.fill(); } x.restore(); }
    if (l.length) requestAnimationFrame(paso); else { corre = false; x.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function lanza(n, hace) { if (quieto()) return; lienzo(); for (let i = 0; i < n && l.length < 420; i++) l.push({ t: 0, a: Math.random() * 6, va: (Math.random() - .5) * 9, g: 0, roce: 1.4, ...hace(i) }); if (!corre) { corre = true; antes = performance.now(); requestAnimationFrame(paso); } }
  const de = c => c[Math.floor(Math.random() * c.length)];
  const estalla = (el, n, colores, fuerza = 300) => { const b = el.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2; lanza(n, () => { const a = Math.random() * Math.PI * 2, v = fuerza * (.35 + Math.random()); return { x: cx + Math.cos(a) * b.width * .42, y: cy + Math.sin(a) * b.height * .42, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4 + Math.random() * 8, dura: .6 + Math.random() * .8, c: de(colores), f: "chispa" }; }); };
  const destello = c => { if (quieto()) return; const d = document.createElement("div"); d.className = "destello"; d.style.background = `radial-gradient(circle closest-side,#fff,${c} 45%,#0000 100%)`; document.body.append(d); setTimeout(() => d.remove(), 800); };
  /* --- Sonido --- */
  const audio = () => { if (!suena) return null; try { ac ||= new (g.AudioContext || g.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); return ac; } catch { return null; } };
  function ruido(seg, f0, f1, vol) { const a = audio(); if (!a) return; const b = a.createBuffer(1, a.sampleRate * seg | 0, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .3 ? 1 : .35); const s = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain(), t = a.currentTime; s.buffer = b; f.type = "bandpass"; f.Q.value = .8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + seg); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + seg); s.connect(f).connect(v).connect(a.destination); s.start(); }
  function notas(l, vol = .12, cada = .09, dura = .5) { const a = audio(); if (!a) return; l.forEach((h, i) => { const o = a.createOscillator(), v = a.createGain(), t = a.currentTime + i * cada; o.type = "triangle"; o.frequency.value = h; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + .015); v.gain.exponentialRampToValueAtTime(.001, t + dura); o.connect(v).connect(a.destination); o.start(t); o.stop(t + dura + .05); }); }
  const vibra = p => { try { if (!quieto()) navigator.vibrate?.(p); } catch { } };
  g.Efectos = {
    get suena() { return suena; }, sonido(v) { suena = v; try { localStorage.setItem("taller-sonido", v ? "si" : "no"); } catch { } },
    rasga(el) { const b = el.getBoundingClientRect(); ruido(.5, 1800, 5200, .35); vibra([15, 30, 15, 30, 40]); lanza(70, i => ({ x: b.left + b.width * i / 70, y: b.top + b.height * .12, vx: (Math.random() - .3) * 260, vy: -80 - Math.random() * 300, g: 700, r: 3 + Math.random() * 5, dura: .8 + Math.random() * .7, c: de(["#fff", "#dfe6f2", "#aab6c8", "#ffe9a8"]), f: "tira" })); setTimeout(() => notas([392, 523, 659], .06, .08, .5), 380); },
    /* nivel 0 corriente, 1 intermedia, 2 rara, 3 la mejor */
    carta(el, nivel) {
      if (nivel < 2) ruido(.12, 900, 2600, .14); if (!el) return;
      if (nivel === 1) { notas([784, 988], .05, .07, .3); estalla(el, 16, ["#bfe3ff", "#fff"], 130); }
      if (nivel === 2) { notas([523, 659, 784, 1047], .1); vibra(40); estalla(el, 70, ["#8fd0ff", "#fff", "#ffe08a"], 280); }
      if (nivel === 3) { notas([392, 523, 659, 784, 1047, 1319], .13, .085, .9); vibra([30, 40, 30, 40, 90]); destello("#ffd76a"); estalla(el, 130, ["#ffd34d", "#fff", "#ff9d3c", "#ffef9e"], 420); setTimeout(() => lanza(110, () => ({ x: Math.random() * innerWidth, y: -20 - Math.random() * 160, vx: (Math.random() - .5) * 90, vy: 90 + Math.random() * 130, g: 130, roce: .4, r: 4 + Math.random() * 5, dura: 2 + Math.random() * 1.2, c: de(["#ffd34d", "#ff5f7a", "#5ac8ff", "#7bed9f", "#fff"]), f: "tira" })), 180); }
    }
  };
})(globalThis);
