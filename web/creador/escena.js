"use strict";
/* Escena WebGL2: mesa, cartas en perspectiva, sombras, halos y partículas. No sabe de reglas.
   Mundo: x a la derecha, y hacia el fondo de la mesa, z hacia la cámara. Carta = 1 x 1.4. */
(function (g) {
  const V = `#version 300 es
  in vec2 p; uniform mat4 vp, m; uniform vec2 t; out vec2 uv; out vec3 n, w;
  void main(){ uv=p+.5; vec4 q=m*vec4(p*t,0,1); w=q.xyz; n=mat3(m)*vec3(0,0,1); gl_Position=vp*q; }`;
  const SDF = `float caja(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }`;
  const F_CARTA = `#version 300 es
  precision highp float; in vec2 uv; in vec3 n, w; uniform sampler2D a, b; uniform vec3 ojo; uniform float foil, alfa, gris, reloj; uniform vec2 luz; out vec4 o; ${SDF}
  void main(){ vec3 vista=normalize(ojo-w); bool dorso=dot(n,vista)<0.; vec2 q=dorso?vec2(1.-uv.x,uv.y):uv; float d=caja((uv-.5)*vec2(1.,1.4),vec2(.5,.7),.07); float e=fwidth(d);
   vec3 c=dorso?texture(b,q).rgb:texture(a,q).rgb; vec3 N=normalize(dorso?-n:n); vec3 L=normalize(vec3(luz,6.)-w); float dif=.62+.42*max(dot(N,L),0.); float esp=pow(max(dot(reflect(-L,N),vista),0.),38.);
   if(foil>0.&&!dorso){ float s=(q.x+q.y*.7)*5.+dot(N,vista)*9.+N.x*8.+N.y*6.; vec3 iris=.5+.5*cos(s+vec3(0,2.1,4.2)); float mancha=smoothstep(.25,.95,.5+.5*sin(q.x*31.+sin(q.y*23.)*2.+s)); c+=(iris-.35)*foil*(.07+.13*mancha)*smoothstep(.30,.40,q.y); }
   c=c*dif+esp*(.16+foil*.35); c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*.62,gris); o=vec4(c,(1.-smoothstep(-e,e,d))*alfa); }`;
  const F_PLANO = `#version 300 es
  precision highp float; in vec2 uv; uniform vec3 col; uniform float alfa, modo, reloj; out vec4 o; ${SDF}
  void main(){ vec2 p=(uv-.5)*vec2(1.5,1.9); float d=caja(p,vec2(.5,.7),.09); float k=modo<.5?1.-smoothstep(-.12,.2,d):exp(-max(d,0.)*15.)*(.75+.25*sin(reloj*4.)); o=vec4(col,k*alfa); }`;
  const F_MESA = `#version 300 es
  precision highp float; in vec3 w; uniform vec3 mesa, borde; uniform vec4 zona; uniform float reloj, lado; uniform vec4 zs[16]; uniform vec4 zc[16]; uniform int nz; uniform float limpio, medio; out vec4 o; ${SDF}
  float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
  float r(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  void main(){ vec2 p=w.xy;
   if(limpio>0.){ float y=p.y-medio; vec3 c=mesa*(y<0.?1.12:.92); c*=1.-.035*dot(p*vec2(1.,.5),p*vec2(1.,.5)); float banda=1.-smoothstep(.02,.05,abs(y)); float aro=1.-smoothstep(.012,.032,abs(length(vec2(p.x,y))-1.55)); c=mix(c,vec3(1.),banda*.35+aro*.10);
     for(int i=0;i<16;i++){ if(i>=nz) break; float d=caja(p-zs[i].xy,zs[i].zw,.09); c=mix(c,vec3(1.),(1.-smoothstep(-.01,.01,d))*.06+(1.-smoothstep(.0,.016,abs(d)))*.22); } o=vec4(c,1.); return; }
   float t=r(p*1.3)*.5+r(p*4.)*.3+r(p*60.)*.2; vec3 c=mesa*(.62+.5*t); c*=1.12-.05*dot(p,p)*.14;
   if(nz>0){ for(int i=0;i<16;i++){ if(i>=nz) break; float d=caja(p-zs[i].xy,zs[i].zw,.1), viva=zc[i].a*(.85+.15*sin(reloj*2.5)); c=mix(c,zc[i].rgb,(1.-smoothstep(-.02,.01,d))*(.10+.10*viva)); c=mix(c,zc[i].rgb,(1.-smoothstep(.0,.028,abs(d+.015)))*(.45+.45*viva)); } o=vec4(c,1.); return; }
   float a=atan(p.y,p.x), l=length(p); float roseta=abs(l-1.25-.32*cos(a*8.+reloj*.05)); float lin=1.-smoothstep(.0,.028,roseta); lin+=1.-smoothstep(.0,.022,abs(l-2.05)); lin+=(1.-smoothstep(.0,.02,abs(l-.5)));
   for(float s=-1.;s<2.;s+=2.){ float d=abs(caja(p-vec2(0.,s*zona.y),vec2(zona.x,zona.z),.16)); float viva=lado==s?1.+.35*sin(reloj*2.5):.45; lin+=(1.-smoothstep(.0,.03,d))*viva*1.6; }
   o=vec4(mix(c,borde,clamp(lin*.24,0.,.75)),1.); }`;
  const V_PUNTO = `#version 300 es
  in vec3 p; in vec4 c; in float s; uniform mat4 vp; uniform float px; out vec4 k; void main(){ gl_Position=vp*vec4(p,1); gl_PointSize=s*px/gl_Position.w; k=c; }`;
  const F_PUNTO = `#version 300 es
  precision mediump float; in vec4 k; out vec4 o; void main(){ float d=length(gl_PointCoord-.5); o=vec4(k.rgb,k.a*smoothstep(.5,.05,d)); }`;
  const mul = (a, b) => { const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) for (let k = 0; k < 4; k++) r[c * 4 + f] += a[k * 4 + f] * b[c * 4 + k]; return r; };
  function modelo(o, esc = 1, dz = 0) {
    const s = o.s * esc, [cx, sx, cy, sy, cz, sz] = [Math.cos(o.rx), Math.sin(o.rx), Math.cos(o.ry), Math.sin(o.ry), Math.cos(o.rz), Math.sin(o.rz)];
    return new Float32Array([s * cy * cz, s * (sx * sy * cz + cx * sz), s * (-cx * sy * cz + sx * sz), 0, -s * cy * sz, s * (-sx * sy * sz + cx * cz), s * (cx * sy * sz + sx * cz), 0, s * sy, -s * sx * cy, s * cx * cy, 0, o.x, o.y, o.z + dz, 1]);
  }
  const rgb = c => Arte.hex(c).map(v => v / 255);
  const quieto = matchMedia("(prefers-reduced-motion:reduce)");

  class Escena {
    /* op: {vista:"mesa"|"carta"} */
    constructor(cv, op = {}) {
      this.cv = cv; this.op = op; this.cartas = new Map(); this.puntos = []; this.tex = new Map(); this.ojo = [0, 0, 5]; this.tema = { mesa: "#0b4a50", borde: "#ff6a48" }; this.lado = 0; this.t0 = performance.now(); this.ant = this.t0; this.sacude = 0;
      const gl = this.gl = cv.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: !!op.conservar });
      if (!gl) throw new Error("Este navegador no ofrece WebGL2.");
      this.iniciar();
      cv.addEventListener("webglcontextlost", e => { e.preventDefault(); this.perdido = true; });
      cv.addEventListener("webglcontextrestored", () => { this.tex.clear(); this.iniciar(); this.perdido = false; for (const c of this.cartas.values()) c.clave = null; this.op.alRestaurar && this.op.alRestaurar(); });
      this.ro = new ResizeObserver(() => { this.medir(); if (!this.perdido && !this.fin && cv.offsetParent !== null) this.cuadro(performance.now()); }); this.ro.observe(cv); this.medir();
      const paso = t => { if (this.fin) return; this.raf = requestAnimationFrame(paso); if (!this.perdido && cv.offsetParent !== null) this.cuadro(t); }; this.raf = requestAnimationFrame(paso);
    }
    cerrar() { this.fin = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); const x = this.gl.getExtension("WEBGL_lose_context"); x && x.loseContext(); }
    iniciar() {
      const gl = this.gl, prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
      this.pC = prog(V, F_CARTA); this.pP = prog(V, F_PLANO); this.pM = prog(V, F_MESA); this.pX = prog(V_PUNTO, F_PUNTO);
      this.vaoQ = gl.createVertexArray(); gl.bindVertexArray(this.vaoQ); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.vaoX = gl.createVertexArray(); gl.bindVertexArray(this.vaoX); this.bufX = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bufX);
      for (const [n, k, o] of [["p", 3, 0], ["c", 4, 12], ["s", 1, 28]]) { const l = gl.getAttribLocation(this.pX.p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 32, o); }
      gl.enable(gl.BLEND);
    }
    medir() {
      const cv = this.cv, k = Math.min(devicePixelRatio || 1, 2), w = Math.max(1, cv.clientWidth), h = Math.max(1, cv.clientHeight), W = Math.round(w * k), H = Math.round(h * k); if (cv.width !== W) cv.width = W; if (cv.height !== H) cv.height = H; this.w = w; this.h = h; const asp = w / h;
      const mesa = this.op.vista !== "carta", fov = mesa ? .62 : .5, f = 1 / Math.tan(fov / 2);
      /* La mesa cabe a lo alto; el ancho útil (mw) depende de la pantalla. */
      const alto = mesa ? 10.4 : 1.75, dist = alto / 2 * f; const inc = mesa ? .30 : 0; this.inc = inc;
      this.ojo = [0, mesa ? -Math.sin(inc) * dist : 0, Math.cos(inc) * dist]; 
      const n = .5, z = 60, P = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]), c = Math.cos(inc), s = Math.sin(inc), [, ey, ez] = this.ojo;
      const Vw = new Float32Array([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, -(c * ey + s * ez), s * ey - c * ez, 1]);
      this.vp = mul(P, Vw); this.mw = alto / 2 * asp * .93; this.op.alMedir && this.op.alMedir();
    }
    proyectar(x, y, z) { const m = this.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * this.w, (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * this.h]; }
    /* Punto de la mesa a una altura z bajo el puntero. */
    aMesa(px, py, z = 0) { const c = Math.cos(this.inc), s = Math.sin(this.inc), f = 1 / Math.tan((this.op.vista !== "carta" ? .62 : .5) / 2), a = this.w / this.h, vx = (px / this.w * 2 - 1) * a / f, vy = (1 - py / this.h * 2) / f, d = [vx, vy * c + s, vy * s - c], [ox, oy, oz] = this.ojo, t = (z - oz) / d[2]; return [ox + d[0] * t, oy + d[1] * t]; }
    textura(clave, pintar) {
      let t = this.tex.get(clave); if (t) { this.tex.delete(clave); this.tex.set(clave, t); return t; }
      const gl = this.gl, cv = this.lienzo || (this.lienzo = document.createElement("canvas")); pintar(cv); t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const an = this.an || (this.an = gl.getExtension("EXT_texture_filter_anisotropic")); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      this.tex.set(clave, t); if (this.tex.size > 90) { const usadas = new Set([...this.cartas.values()].flatMap(c => [c.tex, c.dorso])); for (const [k, v] of this.tex) { if (this.tex.size <= 70) break; if (!usadas.has(v) && v !== t) { gl.deleteTexture(v); this.tex.delete(k); } } }
      return t;
    }
    /* Coloca o mueve una carta; d.desde indica de dónde aparece si es nueva. */
    poner(id, d) {
      let c = this.cartas.get(id); const { desde, ...r } = d;
      if (!c) { c = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, alfa: 1, foil: 0, gris: 0, halo: null, orden: 0, golpe: 0, ...r, ...desde, d: {} }; this.cartas.set(id, c); }
      for (const k of ["x", "y", "z", "rx", "ry", "rz", "s", "alfa", "gris"]) if (r[k] !== undefined) c.d[k] = r[k];
      for (const k of ["tex", "dorso", "foil", "halo", "orden", "zona"]) if (r[k] !== undefined) c[k] = r[k];
      c.sale = false; return c;
    }
    quitar(id, a) { const c = this.cartas.get(id); if (c && !c.sale) { c.sale = true; Object.assign(c.d, { alfa: 0, z: 1.2, ...a }); } }
    embestir(id, x, y) { const c = this.cartas.get(id); if (c) c.emb = { t: 0, x, y }; }
    chispas(x, y, z, color, n = 22, fuerza = 1) { if (quieto.matches) return; const c = rgb(color); for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = (.4 + Math.random() * 2) * fuerza; this.puntos.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 1 + Math.random() * 2.4, c, v: 1, s: .05 + Math.random() * .1 }); } if (this.puntos.length > 500) this.puntos.splice(0, this.puntos.length - 500); }
    tocar(px, py) {
      const l = [...this.cartas].filter(([, c]) => !c.sale).sort((a, b) => b[1].orden - a[1].orden || b[1].z - a[1].z);
      for (const [id, c] of l) { const m = modelo(c), q = [[-.5, -.7], [.5, -.7], [.5, .7], [-.5, .7]].map(([a, b]) => this.proyectar(m[0] * a + m[4] * b + m[12], m[1] * a + m[5] * b + m[13], m[2] * a + m[6] * b + m[14])); let d = false; for (let i = 0, j = 3; i < 4; j = i++) if ((q[i][1] > py) !== (q[j][1] > py) && px < (q[j][0] - q[i][0]) * (py - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) d = !d; if (d) return id; }
      return null;
    }
    cuadro(ahora) {
      const gl = this.gl, dt = Math.max(0, Math.min(.05, (ahora - this.ant) / 1000)), rel = quieto.matches ? 0 : (ahora - this.t0) / 1000; this.ant = ahora; const k = (this.calma ?? quieto.matches) ? 1 : 1 - Math.exp(-dt * 9);
      this.op.antes && this.op.antes(rel);
      gl.viewport(0, 0, this.cv.width, this.cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      let vp = this.vp; if (this.sacude > .01 && !quieto.matches) { vp = this.vp.slice(); vp[12] += Math.sin(ahora * .09) * this.sacude * .25; vp[13] += Math.cos(ahora * .11) * this.sacude * .25; this.sacude *= Math.exp(-dt * 7); } else this.sacude = 0;
      gl.bindVertexArray(this.vaoQ);
      const M0 = { x: 0, y: 0, z: -.02, rx: 0, ry: 0, rz: 0, s: 1 };
      if (this.op.vista !== "carta") { const { p, u } = this.pM; gl.useProgram(p); gl.uniformMatrix4fv(u.vp, false, vp); gl.uniformMatrix4fv(u.m, false, modelo(M0)); gl.uniform2f(u.t, 60, 40); gl.uniform3fv(u.mesa, rgb(this.tema.mesa)); gl.uniform3fv(u.borde, rgb(this.tema.borde)); gl.uniform4f(u.zona, this.mw * .98, 1.16, 1.0, 0); gl.uniform1f(u.reloj, rel); gl.uniform1f(u.lado, this.lado); const H = this.huecos, Z = H || this.zonas || []; gl.uniform1f(u.limpio, H ? 1 : 0); gl.uniform1f(u.medio, this.medio || 0); gl.uniform1i(u.nz, Z.length); if (Z.length) { gl.uniform4fv(u["zs[0]"], Z.flatMap(z => [z.x, z.y, z.w / 2, z.h / 2])); if (!H) gl.uniform4fv(u["zc[0]"], Z.flatMap(z => [...rgb(z.color), z.viva ? 1 : 0])); } gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      for (const [id, c] of this.cartas) { for (const z in c.d) c[z] += (c.d[z] - c[z]) * k; if (c.sale && c.alfa < .03) this.cartas.delete(id); }
      const l = [...this.cartas.values()].sort((a, b) => a.orden - b.orden || a.z - b.z);
      const plano = (o, col, alfa, modo, esc, dz) => { const { p, u } = this.pP; gl.useProgram(p); gl.uniformMatrix4fv(u.vp, false, vp); gl.uniformMatrix4fv(u.m, false, modelo(o, esc, dz)); gl.uniform2f(u.t, 1.5, 1.9); gl.uniform3fv(u.col, col); gl.uniform1f(u.alfa, alfa); gl.uniform1f(u.modo, modo); gl.uniform1f(u.reloj, rel); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
      const ver = l.map(c => { if (!c.emb) return c; c.emb.t += dt * 2.6; const t = c.emb.t; if (t >= 1) { c.emb = null; return c; } const f = Math.sin(Math.min(1, t) * Math.PI) ** 2; return { ...c, x: c.x + (c.emb.x - c.x) * f * .8, y: c.y + (c.emb.y - c.y) * f * .8, z: c.z + f * .6 }; });
      if (this.op.vista !== "carta") for (const c of ver) if (c.orden < 50) plano({ ...c, rx: 0, ry: 0, z: 0, x: c.x + c.z * .10, y: c.y - c.z * .14 }, [0, 0, 0], .42 * c.alfa, 0, 1 + c.z * .05, 0);
      for (const c of ver) {
        if (!c.tex && !c.dorso) continue; if (c.halo) plano(c, rgb(c.halo), .95 * c.alfa, 1, 1.02, 0);
        const { p, u } = this.pC; gl.useProgram(p); gl.uniformMatrix4fv(u.vp, false, vp); gl.uniformMatrix4fv(u.m, false, modelo(c)); gl.uniform2f(u.t, 1, 1.4); gl.uniform3fv(u.ojo, this.ojo); gl.uniform2f(u.luz, this.op.luz ? this.op.luz[0] : -2, this.op.luz ? this.op.luz[1] : 3); gl.uniform1f(u.foil, c.foil); gl.uniform1f(u.alfa, c.alfa); gl.uniform1f(u.gris, c.gris); gl.uniform1i(u.a, 0); gl.uniform1i(u.b, 1);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, c.dorso || c.tex); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.tex || c.dorso); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (this.puntos.length) {
        const d = []; this.puntos = this.puntos.filter(q => { q.v -= dt * 1.3; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz -= 5 * dt; if (q.v > 0) d.push(q.x, q.y, Math.max(.02, q.z), ...q.c, q.v, q.s); return q.v > 0; });
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE); gl.useProgram(this.pX.p); gl.uniformMatrix4fv(this.pX.u.vp, false, vp); gl.uniform1f(this.pX.u.px, this.cv.height * 1.9); gl.bindVertexArray(this.vaoX); gl.bindBuffer(gl.ARRAY_BUFFER, this.bufX); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, d.length / 8);
      }
    }
  }
  g.Escena = Escena;
})(globalThis);
