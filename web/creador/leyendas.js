"use strict";
/* Reglas que piden las cartas de La Cofradía y Espíritu de Dragón: oros con habilidad, destierro, vedas, copias de habilidades,
   bloqueos múltiples y decisiones con opciones. Puro, sin DOM; el motor le pasa sus operaciones. */
(function (g) {
  const C = g.Catalogo || require("./catalogo.js");
  function crear(M) {
    const { jug, carta, habs, permanentes, tiene, contar, fuerza, cumple, log, ev, encolar, entrar, disparar, limpia, quitar, destruir, moler, robar, barajar, buscar, comprobar, resolver, tirar, orosDe, descontar } = M;
    const nom = (P, i) => carta(P, i).nombre, turno = P => P.E.turno, criatura = (P, i) => carta(P, i).tipo === "criatura";
    /* Lo que hay en juego de un efecto continuo: [jugador, carta, habilidad]. */
    function* activas(P, efecto) { if (!P.efectos.has(efecto) || !P.E.js.length) return; for (const k of [0, 1]) for (const o of permanentes(jug(P, k))) for (const h of habs(P, o)) if (h.cuando === "continua" && h.efecto === efecto && cumple(P, k, h, o)) yield [k, o, h]; }
    const toca = (h, k, j) => h.objetivo === "ambos" || h.objetivo === "rival" && k !== j || h.objetivo === "propio" && k === j;
    /* Prohibiciones: ataque, hechizo, habilidad, recurso o cementerio. Duran un plazo o mientras siga en juego quien las pone. */
    function vetado(P, j, clase) {
      if ((P.E.vedas || []).some(v => v.j === j && v.clase === clase && v.hasta >= turno(P))) return true;
      for (const [k, , h] of activas(P, "prohibir")) if (h.clase === clase && toca(h, k, j)) return true; return false;
    }
    /* Cartas cuya habilidad está anulada por nombre o por un permanente que calla los oros. No consulta habs para no dar vueltas. */
    function callada(P, i) {
      const n = (P.idx[i.c] || {}).nombre; if ((P.E.mudas || []).includes(n)) return true; if (!P.callan.size || !P.E.js.length) return false;
      const j = i.vivo ? [0, 1].find(k => jug(P, k).recursos.includes(i)) : [0, 1].find(k => jug(P, k).mesa.includes(i)); if (j === undefined) return false; const R = jug(P, 1 - j);
      for (const o of [...R.mesa, ...R.reliquias]) if (P.callan.has(o.c) && !o.mudo) for (const h of P.idx[o.c].habilidades) if (h.efecto === "acalla" && (i.vivo ? h.clase === "recurso" : (h.nombres || []).includes(n))) return true;
      return false;
    }
    const oro = (P, i) => { const o = limpia(i), c = P.idx[o.c], v = c && c.habilidades.find(h => h.efecto === "vale_por"); if (v) o.extra = v.n - 1; else if (c && c.habilidades.some(h => h.efecto === "oro_restringido")) o.extra = -1; if (c && c.habilidades.some(h => h.cuando !== "al_entrar")) o.vivo = true; return o; };
    const desterrar = (P, j, i) => { const J = jug(P, j); J.destierro = [...(J.destierro || []), limpia(i)]; log(P, `${nom(P, i)} queda en el destierro.`); };
    /* Dónde va un hechizo ya usado. */
    function finHechizo(P, j, i) {
      const J = jug(P, j); for (const _ of activas(P, "destierra_hechizos")) return desterrar(P, j, i);
      if (J.guarda === turno(P) && !P.idx[i.c].habilidades.some(h => h.efecto === "guardar_prox")) { J.guarda = 0; J.mano.push({ ...limpia(i), veda: turno(P) }); log(P, `${nom(P, i)} vuelve a la mano.`); return; } J.cementerio.push(limpia(i));
    }
    const lleva = (P, i, c) => (i.armas || []).filter(a => a.c === c).length;
    function si(P, j, h, i) {
      const J = jug(P, j), R = jug(P, 1 - j), E = P.E;
      switch (h.si) {
        case "copias": return J.mesa.filter(x => i && P.idx[x.c].nombre === P.idx[i.c].nombre).length >= h.siN;
        case "misma_raza": return J.mesa.length > 0 && carta(P, J.mesa[0]).faccion !== P.juego.facciones[0].id && J.mesa.every(x => carta(P, x).faccion === carta(P, J.mesa[0]).faccion);
        case "mezcla": return J.mesa.some(x => carta(P, x).faccion !== h.siFaccion);
        case "ataco": return i && J.mesa.includes(i) ? i.ataco === turno(P) : J.ataco === turno(P);
        case "rival_recursos": return R.recursoMax >= J.recursoMax + h.siN;
        case "batalla": return !!E.combate;
        case "defiendo": return !!E.combate && E.activo !== j;
        case "bloquea": return !!E.combate && !!i && Object.values(E.combate.pares).includes(i.uid);
        case "contra": { const u = E.combate && i && Object.keys(E.combate.pares).find(u => E.combate.pares[u] === i.uid && (x => x && tiene(P, x, "esquiva"))(jug(P, E.activo).mesa.find(x => x.uid === +u))); return !!u; }
        case "atacando": return !!E.combate && !!i && E.combate.at.includes(i.uid);
        case "recien_llegado": return !!i && !!i.nueva;
        case "fue_primero": return !!i && !!i.primero;
        case "fui_atacado": return (J.atacado || 0) > 0;
        case "rival_sin_oro": return R.recursos.length > 0 && R.recurso === 0;
        case "otro_oro": return J.recursos.some(x => !i || x.uid !== i.uid);
        case "primera_vez": return !i || !(J.unaVez || []).includes(carta(P, i).nombre);
        case "sin_otra": return !J.mesa.some(x => x !== i && carta(P, x).faccion === h.siFaccion);
        case "en_juego": return E.js.some(K => K.mesa.some(x => P.idx[x.c].nombre === h.siCarta));
        case "hay_raza": return E.js.some(K => K.mesa.some(x => carta(P, x).faccion === h.siFaccion));
        case "soy_faccion": return !!i && carta(P, i).faccion === h.siFaccion;
        case "lleva": return !!i && lleva(P, i, h.siCarta) >= h.siN;
        case "sub": return !!i && carta(P, i).sub === h.siCarta;
        case "es_carta": return !!i && i.c === h.siCarta;
        case "hay_rival": return R.mesa.length >= h.siN;
        case "cartas_rival": return R.mesa.length + R.reliquias.length + R.recursos.length + R.mesa.reduce((a, x) => a + (x.armas || []).length, 0) >= h.siN;
        case "desarmados": return !!E.combate && E.activo !== j && E.combate.at.every(u => !((R.mesa.find(x => x.uid === u) || {}).armas || []).length);
        case "jugo_poco": return R.turno + (R.bajo ? 1 : 0) <= h.siN;
      }
      return true;
    }
    const por = (P, j, h, i) => ({
      max_fuerza: () => Math.max(0, ...jug(P, j).mesa.filter(x => x !== i && x.c !== i.c && x.como !== i.c).map(x => fuerza(P, j, x))),
      fuerza: () => jug(P, j).mesa.includes(i) ? fuerza(P, j, i) : 0,
      golpe: () => P.E.golpe || 0, raza_elegida: () => jug(P, 1 - j).mesa.filter(x => carta(P, x).faccion === i.cuenta).length, atacantes: () => P.E.combate && P.E.activo !== j ? P.E.combate.at.length : 0, dano_recibido: () => jug(P, j).golpes || 0, atacantes_previos: () => jug(P, j).atacado || 0,
      armas_todas: () => P.E.js.reduce((a, J) => a + J.mesa.reduce((b, x) => b + (x.armas || []).length, 0), 0),
      sub: () => P.E.js.reduce((a, J) => a + J.mesa.filter(x => carta(P, x).sub === h.sub).length, 0),
    })[h.por];
    /* Requisitos de objetivo propios de estas cartas. */
    function filtra(P, h, i, fuente) {
      const j = jug(P, 0).mesa.includes(i) ? 0 : 1;
      if (fuente && (P.idx[fuente.c] || {}).tipo === "hechizo" && tiene(P, i, "inmune_hechizos")) return false;
      if (h.distinta && (P.E.elegidos || []).includes(i.uid)) return false;
      if (h.mayor && jug(P, j).mesa.some(x => !tiene(P, x, "inmune") && fuerza(P, j, x) > fuerza(P, j, i))) return false;
      if (h.atacaron && i.ataco !== turno(P) - 1) return false;
      return (!h.con || tiene(P, i, h.con)) && (!h.desarmada || !(i.armas || []).length) && (!h.nueva || !!i.nueva) && (!h.sub || !!h.por || carta(P, i).sub === h.sub) && (!h.copiada || !!(i.como || i.presta))
        && (!h.masFuerza || fuerza(P, j, i) > carta(P, i).coste) && (!h.igual || !!fuente && fuerza(P, j, i) === fuerza(P, jug(P, 0).mesa.includes(fuente) ? 0 : 1, fuente));
    }
    const protegida = (P, k) => { for (const [q] of activas(P, "protege_reliquias")) if (q === k) return true; return false; };

    /* --- Economía --- */
    const sirve = (v, c) => (!v.clase || C.deClase(v.clase, c.tipo)) && (!v.faccion || v.faccion === c.faccion);
    const gratis = (P, j, c) => (jug(P, j).gratis || []).some(v => !v.solo && sirve(v, c));
    const abarata = (P, j, c) => (c.habilidades || []).reduce((a, h) => h.efecto === "abarata" && cumple(P, j, h) ? a + h.n * M.veces(P, j, h, {}) : a, 0);
    /* Al jugar una carta se gastan los permisos que le sirven. Devuelve si alguno la vuelve imposible de anular. */
    function gastaGratis(P, j, c) { const J = jug(P, j); let f = false; if (J.gratis) { const usa = J.gratis.filter(v => sirve(v, c)); f = usa.some(v => v.firme); const u = new Set([usa.find(v => !v.solo), usa.find(v => v.solo)]); J.gratis = J.gratis.filter(v => !u.has(v)); } return f; }
    function firme(P, j, i) {
      if (tiene(P, i, "firme")) return true; const c = carta(P, i); if (c.tipo !== "hechizo") return false;
      for (const [k] of activas(P, "firmes")) if (k === j && c.habilidades.some(h => ["descartar", "moler"].includes(h.efecto) && h.objetivo !== "propio")) return true; return false;
    }
    const valeHab = (P, v, i) => v.clase === "habilidad" && (!v.faccion || v.faccion === carta(P, i).faccion);
    const saldoHab = (P, j, i) => jug(P, j).recurso + jug(P, j).vales.reduce((a, v) => a + (valeHab(P, v, i) ? v.n : 0), 0);
    function pagarHab(P, j, i, n) { const J = jug(P, j); for (const v of J.vales) if (valeHab(P, v, i)) { const q = Math.min(v.n, n); v.n -= q; n -= q; } J.recurso -= n; }
    const peajeOro = (P, j) => { let n = 0; for (const [k, , h] of activas(P, "coste")) if (h.clase === "recurso" && toca(h, k, j)) n += h.menos ? -h.n : h.n; return Math.max(0, n); };
    function robo(P, j, n) { for (const [k, , h] of activas(P, "robo")) if (toca(h, k, j)) { if (h.menos) return 0; n += h.n; } const J = jug(P, j); n += J.roboExtra || 0; J.roboExtra = 0; return n; }
    const descarteExtra = (P, k) => { let n = 0; for (const [q, , h] of activas(P, "descarte_extra")) if (q !== k) n += h.n; return n; };

    /* --- Combate --- */
    const suma = (P, i, efecto, f = () => true) => habs(P, i).reduce((a, h) => h.efecto === efecto && cumple(P, P.E.activo, h, i) && f(h) ? a + h.n : a, 0);
    function pueden(P, l) {
      const j = P.E.activo, J = jug(P, j); if (vetado(P, j, "ataque")) return []; if (!P.efectos.has("peaje") && !P.efectos.has("compania")) return l;
      l = l.filter(i => suma(P, i, "peaje", h => h.clase !== "mano") <= J.recurso && suma(P, i, "peaje", h => h.clase === "mano") <= J.mano.length);
      for (let n = -1; n !== l.length;) { n = l.length; l = l.filter(i => suma(P, i, "compania") < n); } return l;
    }
    function ataqueIlegal(P, l) {
      const J = jug(P, P.E.activo), falta = l.find(i => suma(P, i, "compania") > l.length - 1); if (falta) return `${nom(P, falta)} debe atacar acompañada`;
      const o = l.reduce((a, i) => a + suma(P, i, "peaje", h => h.clase !== "mano"), 0), m = l.reduce((a, i) => a + suma(P, i, "peaje", h => h.clase === "mano"), 0);
      return o > J.recurso ? `Atacar así cuesta ${o} y tienes ${J.recurso}` : m > J.mano.length ? `Atacar así pide descartar ${m}` : "";
    }
    function alDeclarar(P, j, l) {
      const J = jug(P, j), R = jug(P, 1 - j); J.ataco = turno(P); R.atacado = l.length;
      for (const i of l) { i.ataco = turno(P); J.recurso -= suma(P, i, "peaje", h => h.clase !== "mano"); const m = suma(P, i, "peaje", h => h.clase === "mano"); if (m) M.descartarN(P, j, m, "", true, i); }
    }
    const excluye = (P, x, i, d) => x.evita !== undefined && x.evita === carta(P, i).faccion || x.evitaF !== undefined && x.evitaF === fuerza(P, d, i);
    const tope = (P, i, d) => tiene(P, i, "bloquea_todos") ? 99 : 1 + contar(P, i, "bloquea2") + (tiene(P, i, "bloquea2p") && jug(P, d).recurso > 0 ? 1 : 0);
    const usos = (pares, u) => Object.values(pares).filter(x => x === u).length;
    /* ¿Le queda a esta criatura sitio para otro bloqueo? */
    const cabe = (P, pares, i) => usos(pares, i.uid) < tope(P, i, P.E.pendiente ? P.E.pendiente.j : 1 - P.E.activo);
    /* Atacante que debe ser bloqueado, puede serlo y nadie lo bloquea. */
    function falta(P, pares) { const p = P.E.pendiente, A = jug(P, P.E.activo).mesa; return p.atacantes.find(u => !pares[u] && tiene(P, A.find(i => i.uid === u), "debe_ser_bloqueada") && jug(P, p.j).mesa.some(b => cabe(P, pares, b) && M.puedeBloquear(P, u, b))); }
    function forzados(P) { const pares = {}; for (let u; (u = falta(P, pares));) pares[u] = jug(P, P.E.pendiente.j).mesa.find(b => cabe(P, pares, b) && M.puedeBloquear(P, u, b)).uid; return pares; }
    function pagaBloqueos(P, d, pares) { for (const i of jug(P, d).mesa) if (tiene(P, i, "bloquea2p") && !tiene(P, i, "bloquea_todos") && usos(pares, i.uid) > 1 + contar(P, i, "bloquea2")) jug(P, d).recurso--; }
    /* Una criatura que bloquea a varias reparte su fuerza en orden y cae si la superan o la igualan. */
    function choqueMultiple(P, a, xs, y, golpe) {
      const d = 1 - a; let resto = tiene(P, y, "sin_dano") ? 0 : fuerza(P, d, y), cae = false;
      for (const x of xs) {
        const fx = tiene(P, x, "sin_dano") ? 0 : fuerza(P, a, x); log(P, `${nom(P, x)} (${fx}) contra ${nom(P, y)} (${resto}).`); ev(P, "ataque", { uid: x.uid, a: y.uid });
        if (resto && resto >= fx && !tiene(P, x, "ilesa") || tiene(P, y, "letal")) destruir(P, x); if (fx && fx >= resto && !tiene(P, y, "ilesa") || tiene(P, x, "letal")) cae = true;
        if (fx > resto && !tiene(P, y, "absorbe")) golpe(x, fx - resto); resto = Math.max(0, resto - fx);
      }
      if (cae) destruir(P, y);
    }
    /* El daño al mazo puede recibirlo una criatura que se ofreció. */
    function escudero(P, j, n) { const i = P.efectos.has("otorgar") && jug(P, j).mesa.find(i => !i.muere && tiene(P, i, "escudero")); if (!i) return false; log(P, `${nom(P, i)} recibe el daño.`); if (n >= fuerza(P, j, i)) destruir(P, i); return true; }

    /* --- Respuestas --- */
    const conHab = (P, i) => habs(P, i).some(h => h.cuando === "al_entrar" || h.cuando === "activada");
    const TOCA = new Set(["recurso", "quitar_recurso", "helar", "recurso_fijo", "oro_rival", "reagrupar"]);
    /* ¿Esta habilidad de respuesta sirve contra lo que se acaba de jugar? */
    function responde(P, h, tipo) {
      const q = P.E.pila; if (h.cuando === "replica" || h.muda) { if (!q || (q.resp || []).length) return false; }
      if (h.muda) return (tipo === "habilidad" ? !h.toca : tipo !== "hechizo" && conHab(P, q.i)) && (!h.clase || h.clase === "habilidad" || C.deClase(h.clase, carta(P, q.i).tipo)) && (h.toca !== "recurso" || habs(P, q.i).some(x => TOCA.has(x.efecto) || x.clase === "recurso"));
      return tipo !== "habilidad" && (h.cuando === "responder" || h.cuando === "replica") && C.deClase(h.aClase || h.clase, tipo);
    }
    /* Resuelve la cadena desde la última: cada anulación viva apaga a la anterior. */
    function cadena(q) { const l = q.resp || [], viva = l.map(r => !r.salvada); for (let k = l.length - 1; k > 0; k--) if (viva[k] && l[k].h.efecto === "anular") viva[k - 1] = false; return l.filter((r, k) => viva[k] && k === 0); }

    /* --- Decisiones con opciones --- */
    const texto = (P, h) => h.txt || C.textoHabilidad(P.juego, { ...h, cuando: h.coste ? "activada" : "al_entrar" });
    const op = (uid, txt) => ({ uid, txt }), indice = u => -100 - u;
    const sigue = (P, s, n) => { if (n > 0) P.E.espera.unshift({ ...s, n }); };
    const vivas = (P, k) => { const J = jug(P, k); return [...J.mesa.map(i => ["criatura", i]), ...J.reliquias.map(i => ["reliquia", i]), ...J.mesa.flatMap(i => (i.armas || []).map(a => ["arma", a])), ...J.recursos.map(i => ["recurso", i])]; };
    const unicas = l => { const v = new Set(); return l.filter(([t, i]) => t !== "recurso" || !v.has(i.c) && v.add(i.c)); };
    function quitarOro(P, j, uid, a = "cementerio") { const J = jug(P, j), x = J.recursos.findIndex(i => i.uid === uid); if (x < 0 || a === "cementerio" && orosASalvo(P, j)) return; orosDe(P, j); const i = J.recursos.splice(x, 1)[0]; descontar(J, i); J[a].push(limpia(i)); ev(P, a === "mano" ? "vuelve" : "muere", { uid, j }); log(P, `${nom(P, i)} ${a === "mano" ? "vuelve a la mano" : a === "mazo" ? "se baraja en el mazo" : "sale del juego"}.`); if (a === "cementerio") disparar(P, j, i, "al_morir"); }
    const orosASalvo = (P, j) => P.efectos.has("oros_a_salvo") && permanentes(jug(P, j)).some(o => habs(P, o).some(h => h.efecto === "oros_a_salvo"));
    const ref = i => ({ uid: i.uid, c: i.c });
    const aMazo = (P, k, i) => { const J = jug(P, k), x = J.mesa.indexOf(i); if (x < 0) return; J.mesa.splice(x, 1); for (const a of i.armas || []) jug(P, a.de ?? k).cementerio.push(limpia(a)); const D = jug(P, i.de ?? k); D.mazo.push(limpia(i)); barajar(P.E, D.mazo); ev(P, "vuelve", { uid: i.uid }); log(P, `${nom(P, i)} se baraja en el mazo.`); };
    /* El rival paga con la misma clase de carta cada vez que destruye una de quien tiene la represalia. */
    function perdio(P, j, clase) { if (P.efectos.has("represalia")) for (const o of permanentes(jug(P, j))) if (habs(P, o).some(h => h.efecto === "represalia")) pide(P, 1 - j, "entregar", { clases: [clase] }, 1, null); }
    const cantidad = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const MODOS = {
      opcion: { ops: (P, s) => { const J = jug(P, s.j), v = s.h.ops.map((h, k) => [h, k]).filter(([h]) => !(h.coste > J.recurso) && !(h.efecto === "descartar" && h.objetivo === "propio" && !J.mano.length)); return v.map(([h, k]) => op(indice(k), texto(P, h))); },
        elige(P, s, u) { const h = s.h.ops[-100 - u], J = jug(P, s.j), b = s.fuente && buscar(P, s.fuente.uid); if (h.coste) J.recurso -= h.coste; resolver(P, h.deOtro ? 1 - s.j : s.j, b ? b.i : null, { ...h, coste: 0 }); } },
      entregar: { ops: (P, s) => unicas(vivas(P, s.j)).filter(([t, i]) => !(s.fuente && ["hechizo", "reliquia"].includes((P.idx[s.fuente.c] || {}).tipo) && tiene(P, i, "inmortal")) && !(t === "recurso" && orosASalvo(P, s.j)) && (!s.h.clases || s.h.clases.includes(t)) && (!s.h.masFuerza || t === "criatura" && filtra(P, s.h, i)) && !(s.fuente && i.uid === s.fuente.uid) && !(t === "reliquia" && protegida(P, s.j))).map(([, i]) => ref(i)),
        elige(P, s, u) { const [t, i] = vivas(P, s.j).find(([, i]) => i.uid === u) || []; if (!i) return; if (t === "criatura") destruir(P, i); else if (t === "recurso") quitarOro(P, s.j, u); else quitar(P, u); if (s.h.eco) encolar(P, 1 - s.j, "entregar", { clases: [t] }, 1, null); if (s.h.objetivo === "rival") perdio(P, s.j, t); sigue(P, s, s.n - 1); } },
      tributo: { ops: (P, s) => { const b = buscar(P, s.h.uid); return !b ? [] : [...(jug(P, s.j).recurso >= s.h.n ? [op(-100, `Pagar ${s.h.n} por ${nom(P, b.i)}`)] : []), op(-101, `Enviar ${nom(P, b.i)} al cementerio`)]; }, elige(P, s, u) { if (u === -100) jug(P, s.j).recurso -= s.h.n; else destruir(P, buscar(P, s.h.uid).i); } },
      /* Nombrar cualquier carta del juego: las que están a la vista o, por su letra, todas las demás. */
      nombrar: { ops: (P, s) => {
          const vale = c => s.h.talisman ? c.tipo === "hechizo" : s.h.mano ? c.tipo !== "recurso" : c.habilidades.length || c.palabras.length, letra = c => c.nombre.normalize("NFD")[0].toUpperCase(), v = new Set(), cs = P.juego.cartas.filter(c => c.nombre !== "Carta oculta" && vale(c) && !v.has(c.nombre) && v.add(c.nombre));
          if (s.h.letra) return cs.filter(c => letra(c) === s.h.letra).sort((a, b) => a.nombre.localeCompare(b.nombre)).map(c => op(indice(P.juego.cartas.indexOf(c)), c.nombre));
          const w = new Set(); return [...[1 - s.j, s.j].flatMap(k => vivas(P, k)).map(x => x[1]).filter(i => vale(carta(P, i)) && !w.has(nom(P, i)) && w.add(nom(P, i))).map(ref), ...[...new Set(cs.map(letra))].sort().map(l => op(indice(l.charCodeAt(0)), `Otra carta con ${l}`))];
        },
        elige(P, s, u) {
          let n; if (u > 0) n = nom(P, [0, 1].flatMap(k => vivas(P, k)).map(x => x[1]).find(i => i.uid === u)); else if (!s.h.letra) { const h = { ...s.h, letra: String.fromCharCode(-100 - u) }; return void P.E.espera.unshift({ ...s, h }); } else n = P.juego.cartas[-100 - u].nombre;
          log(P, `${jug(P, s.j).nombre} nombra ${n}.`);
          if (s.h.talisman) { P.E.vetadas = [...(P.E.vetadas || []), { j: 1 - s.j, n }]; return; }
          if (!s.h.mano) { P.E.mudas = [...(P.E.mudas || []), n]; return; }
          const R = jug(P, 1 - s.j), i = R.mano.find(i => P.idx[i.c].nombre === n); ev(P, "ver", { j: s.j, titulo: "Mano de " + R.nombre, cs: R.mano.map(i => i.c) }); if (i) tirar(P, 1 - s.j, i);
        } },
      salvar: { ops: (P, s) => { const b = buscar(P, s.h.uid), i = buscar(P, s.h.quien); return b && b.z !== "mano" && i && i.i.peligro ? [op(s.h.uid, `Destruir ${nom(P, b.i)} para salvar a ${nom(P, i.i)}`)] : []; },
        elige(P, s) { const i = buscar(P, s.h.quien).i; delete i.peligro; quitar(P, s.h.uid); log(P, `${nom(P, i)} se salva.`); }, pasa(P, s) { const b = buscar(P, s.h.quien); if (b && b.i.peligro) b.i.muere = true; } },
      raza: { ops: (P, s) => P.juego.facciones.map((f, k) => [f, k]).filter(([f]) => !s.h.presente || P.E.js.some(J => J.mesa.some(i => carta(P, i).faccion === f.id))).map(([f, k]) => op(indice(k), f.nombre)), elige(P, s, u) { const f = P.juego.facciones[-100 - u], b = buscar(P, s.fuente.uid); if (!b) return; b.i[{ excluir: "evita", insignia: "tipoFac", contar_raza: "cuenta" }[s.h.efecto] || "raza"] = f.id; log(P, `${nom(P, b.i)}: ${f.nombre}.`); } },
      nivel: { ops: () => cantidad.map(n => op(indice(n), `Fuerza ${n}`)), elige(P, s, u) { const b = buscar(P, s.fuente.uid); if (b) { b.i.evitaF = -100 - u; log(P, `${nom(P, b.i)}: no la bloquean las de fuerza ${-100 - u}.`); } } },
      ordenar: { ops: (P, s) => jug(P, s.h.de).mazo.filter(i => s.h.uids.includes(i.uid) && !s.h.puestas.includes(i.uid)).map(ref),
        elige(P, s, u) { const h = { ...s.h, puestas: [...s.h.puestas, u] }; if (h.puestas.length < h.uids.length - 1) return P.E.espera.unshift({ ...s, h, titulo: "¿Cuál va después?" }); const K = jug(P, h.de), o = [...h.puestas, ...h.uids.filter(x => !h.puestas.includes(x))], cs = o.map(x => K.mazo.find(i => i.uid === x)).filter(Boolean); K.mazo = [...K.mazo.filter(i => !o.includes(i.uid)), ...cs.reverse()]; } },
      kyudo: { ops: (P, s) => jug(P, 1 - s.j).mano.filter(i => s.h.uids.includes(i.uid)).map(ref), elige(P, s, u) { const K = jug(P, 1 - s.j), x = K.mano.findIndex(i => i.uid === u); if (x >= 0) desterrar(P, 1 - s.j, K.mano.splice(x, 1)[0]); sigue(P, s, s.n - 1); } },
      cambiar: { ops: (P, s) => jug(P, s.j).mano.filter(i => C.deClase(s.h.clase, carta(P, i).tipo)).map(ref), pasa: (P, s) => { const J = jug(P, s.j), n = s.h.hechas || 0; if (n) { barajar(P.E, J.mazo); robar(P, s.j, s.h.robas || n); log(P, `${J.nombre} baraja ${n} y roba ${s.h.robas || n}.`); } },
        elige(P, s, u) { const J = jug(P, s.j), x = J.mano.findIndex(i => i.uid === u); J.mazo.push(limpia(J.mano.splice(x, 1)[0])); const t = { ...s, n: s.n - 1, h: { ...s.h, hechas: (s.h.hechas || 0) + 1 } }; if (t.n > 0 && MODOS.cambiar.ops(P, t).length) P.E.espera.unshift(t); else MODOS.cambiar.pasa(P, t); } },
      inari: { ops: (P, s) => jug(P, s.j).mano.map(ref), elige(P, s, u) { const i = jug(P, s.j).mano.find(i => i.uid === u), n = carta(P, i).coste, b = buscar(P, s.fuente.uid); tirar(P, s.j, i); if (b && n) resolver(P, s.j, b.i, { efecto: "potenciar", n, objetivo: "si_misma", dura: 1 }); } },
      poner: { ops: (P, s) => jug(P, s.j).mano.filter(i => C.deClase(s.h.clase, carta(P, i).tipo)).map(ref), elige(P, s, u) { const J = jug(P, s.j), x = J.mano.findIndex(i => i.uid === u), i = J.mano[x]; J.mano.splice(x, 1); if (entrar(P, s.j, i)) { log(P, `${J.nombre} pone en juego ${nom(P, i)}.`); disparar(P, s.j, i, "al_entrar"); } else J.mano.push(i); } },
      quitar_mano: { ops: (P, s) => jug(P, 1 - s.j).mano.filter(i => C.deClase(s.h.clase, carta(P, i).tipo)).map(ref), elige(P, s, u) { const i = jug(P, 1 - s.j).mano.find(i => i.uid === u); if (i) tirar(P, 1 - s.j, i); } },
      oro_rival: { ops: (P, s) => unicas(jug(P, 1 - s.j).recursos.filter(i => (!s.h.conHab || P.idx[i.c].habilidades.length || P.idx[i.c].pendiente) && !(s.h.deCriatura && intocable(P, i))).map(i => ["recurso", i])).map(([, i]) => ref(i)), elige(P, s, u) { quitarOro(P, 1 - s.j, u, s.h.destino || "cementerio"); if (s.h.destino === "mazo") barajar(P.E, jug(P, 1 - s.j).mazo); } },
      destruir_oro: { ops: (P, s) => { const v = new Set(); return orosDe(P, s.h.de).flat().filter(i => !(s.h.deCriatura && intocable(P, i)) && !v.has(i.c + !!i.pagado) && v.add(i.c + !!i.pagado)).map(i => ({ ...ref(i), nota: i.pagado ? "Pagado" : "En reserva" })); },
        elige(P, s, u) { quitarOro(P, s.h.de, u); sigue(P, s, s.n - 1); } },
      botar: { ops: (P, s) => cantidad.slice(0, s.h.max + 1).map(n => op(indice(n), n ? `Botar ${n}: +${n} de fuerza` : "No botar nada")), elige(P, s, u) { const n = -100 - u, b = buscar(P, s.fuente.uid); if (!n || !b) return; moler(P, s.j, n); b.i.modF += n; log(P, `${jug(P, s.j).nombre} bota ${n}: ${nom(P, b.i)} gana +${n}.`); } },
      devolver_oro: { ops: (P, s) => (s.h.objetivo === "ambos" ? [s.j, 1 - s.j] : [s.j]).flatMap(k => unicas(jug(P, k).recursos.filter(i => !(s.fuente && i.uid === s.fuente.uid)).map(i => ["recurso", i])).map(([, i]) => ref(i))),
        elige(P, s, u) { quitarOro(P, jug(P, s.j).recursos.some(i => i.uid === u) ? s.j : 1 - s.j, u, "mano"); } },
      /* Primero la del cementerio y después la de la mesa que le deja el sitio. */
      canje: { ops: (P, s) => { const J = jug(P, s.j); if (vetado(P, s.j, "cementerio")) return []; if (!s.h.saca) return J.mesa.length ? J.cementerio.filter(i => criatura(P, i) && carta(P, i).sub === s.h.sub || criatura(P, i) && carta(P, i).faccion === s.h.sub).map(ref) : []; return J.mesa.map(ref); },
        elige(P, s, u) {
          const J = jug(P, s.j); if (!s.h.saca) return void P.E.espera.unshift({ ...s, h: { ...s.h, saca: u }, titulo: "Elige cuál sale del juego" });
          const k = J.cementerio.findIndex(i => i.uid === s.h.saca), x = J.mesa.findIndex(i => i.uid === u); if (k < 0 || x < 0) return;
          const entra = limpia(J.cementerio.splice(k, 1)[0]), sale = J.mesa.splice(x, 1)[0]; J.cementerio.push(limpia(sale), ...(sale.armas || []).map(limpia)); ev(P, "muere", { uid: sale.uid, j: s.j });
          if (entrar(P, s.j, entra)) { log(P, `${nom(P, entra)} ocupa el lugar de ${nom(P, sale)}.`); disparar(P, s.j, entra, "al_entrar"); }
        } },
      aguantar: { ops: (P, s) => { const b = buscar(P, s.h.uid); return b && b.i.peligro && puedePagar(P, s.j, s.h) ? [op(-100, `${s.h.paga === "mano" ? "Descartar" : s.h.paga === "mazo" ? "Botar" : "Pagar"} ${s.h.n} para que ${nom(P, b.i)} siga en juego`)] : []; },
        elige(P, s) { const b = buscar(P, s.h.uid), J = jug(P, s.j); if (s.h.paga === "mano") M.descartarN(P, s.j, s.h.n, "", true, null); else if (s.h.paga === "mazo") moler(P, s.j, s.h.n); else J.recurso -= s.h.n; delete b.i.peligro; log(P, `${nom(P, b.i)} sigue en juego.`); }, pasa(P, s) { const b = buscar(P, s.h.uid); if (b && b.i.peligro) b.i.muere = true; } },
      copiar_talisman: { ops: (P, s) => { const v = new Set(); return jug(P, s.j).cementerio.filter(i => { const c = carta(P, i); return c.tipo === "hechizo" && (!s.fuente || i.c !== s.fuente.c) && c.habilidades.some(h => h.cuando === "al_entrar") && !v.has(i.c) && v.add(i.c); }).map(ref); },
        elige(P, s, u) { const i = jug(P, s.j).cementerio.find(i => i.uid === u); if (!i) return; const c = carta(P, i); log(P, `Copia ${c.nombre}.`); for (const h of c.habilidades) if (h.cuando === "al_entrar") resolver(P, s.j, i, h); } },
      sobornar: { ops: (P, s) => { const R = jug(P, 1 - s.j), i = R.mesa.find(i => i.uid === s.h.uid); return i && !tiene(P, i, "fiel") && jug(P, s.j).recurso >= carta(P, i).coste ? [op(-100, `Pagar ${carta(P, i).coste} y quedarte con ${nom(P, i)}`)] : []; },
        elige(P, s) { const J = jug(P, s.j), R = jug(P, 1 - s.j), x = R.mesa.findIndex(i => i.uid === s.h.uid); if (x < 0) return; const i = R.mesa.splice(x, 1)[0]; J.recurso -= carta(P, i).coste; i.de = i.de ?? 1 - s.j; i.mareo = true; J.mesa.push(i); ev(P, "entra", { uid: i.uid, j: s.j }); log(P, `${J.nombre} se queda con ${nom(P, i)}.`); }, pasa() { } },
      armar_gratis: { ops: (P, s) => { const b = s.fuente && buscar(P, s.fuente.uid); return b && b.z === "mesa" ? jug(P, s.j).mano.filter(a => { const c = carta(P, a); return c.tipo === "arma" && (!c.portador || carta(P, b.i).faccion === c.portador); }).map(ref) : []; },
        elige(P, s, u) { const J = jug(P, s.j), b = buscar(P, s.fuente.uid), x = J.mano.findIndex(a => a.uid === u); if (!b || x < 0) return; const a = J.mano.splice(x, 1)[0]; b.i.armas = [...(b.i.armas || []), { ...limpia(a), de: s.j }]; ev(P, "une", { uid: b.i.uid }); log(P, `${nom(P, b.i)} toma ${nom(P, a)}.`); for (const h of carta(P, a).habilidades) if (h.cuando === "al_entrar") resolver(P, s.j, b.i, h); disparar(P, s.j, b.i, "al_armar"); } },
      regresar: { ops: (P, s) => { const J = jug(P, s.j); if (!J.cementerio.some(i => i.uid === s.h.uid) || J.recurso < s.h.n || vetado(P, s.j, "cementerio")) return []; const nombre = P.idx[s.h.c].nombre;
          return s.h.destruye ? J.mesa.filter(i => fuerza(P, s.j, i) >= s.h.destruye).map(i => op(i.uid, `Pagar ${s.h.n} y destruir ${nom(P, i)} para recuperar ${nombre}`)) : [op(-100, `Pagar ${s.h.n} y poner ${nombre} en juego`)]; },
        elige(P, s, u) { const J = jug(P, s.j), x = J.cementerio.findIndex(i => i.uid === s.h.uid); if (x < 0) return; const costo = s.h.destruye && J.mesa.find(i => i.uid === u); if (s.h.destruye && !costo) return; const i = limpia(J.cementerio[x]); J.recurso -= s.h.n; if (costo) destruir(P, costo); if (entrar(P, s.j, i)) { J.cementerio.splice(J.cementerio.findIndex(c => c.uid === i.uid), 1); log(P, `${nom(P, i)} vuelve del cementerio.`); disparar(P, s.j, i, "al_entrar"); } }, pasa() { } },
      nidos: { ops: (P, s) => s.h.dos ? jug(P, 1 - s.j).mazo.filter(i => s.h.dos.includes(i.uid)).map(ref) : unicas(jug(P, s.j).mazo.filter(i => i.uid !== s.h.una).map(i => ["recurso", i])).map(([, i]) => ref(i)),
        elige(P, s, u) {
          if (s.h.dos) { const K = jug(P, 1 - s.j), saca = x => K.mazo.splice(K.mazo.findIndex(i => i.uid === x), 1)[0]; K.cementerio.push(saca(u)); K.mano.push(...s.h.dos.filter(x => x !== u).map(saca)); barajar(P.E, K.mazo); log(P, `${K.nombre} toma una de las dos cartas.`); return; }
          if (s.h.una === undefined) return void P.E.espera.unshift({ ...s, h: { una: u }, titulo: "Elige la segunda carta" });
          P.E.espera.unshift({ ...s, j: 1 - s.j, h: { dos: [s.h.una, u] }, titulo: "Elige cuál pierde tu rival" });
        } },
      barajar_aliado: { ops: (P, s) => jug(P, s.j).mesa.map(ref), elige(P, s, u) { const i = jug(P, s.j).mesa.find(i => i.uid === u); if (i) aMazo(P, s.j, i); } },
      valquiria: { ops: (P, s) => { const b = buscar(P, s.h.uid), a = jug(P, s.j).mano.find(i => i.uid === s.h.carta); return b && b.i.peligro && a && jug(P, s.j).recurso >= carta(P, a).coste && !vetado(P, s.j, "hechizo") ? [op(-100, `Pagar ${carta(P, a).coste} y jugar ${nom(P, a)} para salvar a ${nom(P, b.i)}`)] : []; },
        elige(P, s) { const J = jug(P, s.j), x = J.mano.findIndex(i => i.uid === s.h.carta), a = J.mano.splice(x, 1)[0], b = buscar(P, s.h.uid); J.recurso -= carta(P, a).coste; delete b.i.peligro; finHechizo(P, s.j, a); robar(P, s.j, 1); log(P, `${nom(P, b.i)} sigue en juego.`); }, pasa(P, s) { const b = buscar(P, s.h.uid); if (b && b.i.peligro) b.i.muere = true; } },
      guardar_bajo: { ops: (P, s) => s.fuente && buscar(P, s.fuente.uid) ? jug(P, s.j).mano.filter(i => !i.bajo).map(ref) : [], pasa() { },
        elige(P, s, u) { const i = jug(P, s.j).mano.find(i => i.uid === u); if (!i) return; i.bajo = s.fuente.uid; log(P, `${jug(P, s.j).nombre} guarda una carta bajo ${P.idx[s.fuente.c].nombre}.`); if (s.n > 1) P.E.espera.unshift({ ...s, n: s.n - 1 }); } },
      desterrar_muerto: { ops: (P, s) => { const a = jug(P, s.j).mano.find(i => i.uid === s.h.carta); return a && jug(P, 1 - s.j).cementerio.some(i => i.uid === s.h.uid) && jug(P, s.j).recurso >= carta(P, a).coste && !vetado(P, s.j, "hechizo") ? [op(-100, `Pagar ${carta(P, a).coste} y desterrar ${P.idx[s.h.c].nombre}`)] : []; }, pasa() { },
        elige(P, s) { const J = jug(P, s.j), R = jug(P, 1 - s.j), a = J.mano.splice(J.mano.findIndex(i => i.uid === s.h.carta), 1)[0], k = R.cementerio.findIndex(i => i.uid === s.h.uid); J.recurso -= carta(P, a).coste; desterrar(P, 1 - s.j, R.cementerio.splice(k, 1)[0]); finHechizo(P, s.j, a); } },
      de_mas: { ops: (P, s) => cantidad.slice(0, Math.max(0, s.h.max) + 1).map(n => op(indice(n), n ? `Robar ${n} de más y descartar ${n}` : "No robar de más")), elige(P, s, u) { const n = -100 - u; if (n) { robar(P, s.j, n); M.descartarN(P, s.j, n, "", true, null); } } },
      trueque: { ops: (P, s) => jug(P, s.j).mesa.some(i => i.uid === s.h.mio) ? jug(P, 1 - s.j).mesa.filter(i => !tiene(P, i, "fiel") && !tiene(P, i, "inmune")).map(ref) : [],
        elige(P, s, u) {
          const A = jug(P, s.j), B = jug(P, 1 - s.j), x = A.mesa.find(i => i.uid === s.h.mio), y = B.mesa.find(i => i.uid === u); if (!x || !y || tiene(P, x, "fiel")) return;
          A.mesa[A.mesa.indexOf(x)] = y; B.mesa[B.mesa.indexOf(y)] = x; x.de = x.de ?? s.j; y.de = y.de ?? 1 - s.j; x.mareo = y.mareo = true;
          ev(P, "entra", { uid: x.uid, j: 1 - s.j }); ev(P, "entra", { uid: y.uid, j: s.j }); log(P, `${nom(P, x)} y ${nom(P, y)} cambian de bando.`);
        } },
      prestar: { ops: (P, s) => { const yo = s.fuente && s.fuente.uid, J = jug(P, s.j), l = s.h.clase === "reliquia" ? J.reliquias : s.h.clase === "recurso" ? J.recursos.filter(i => i.vivo) : s.h.efecto === "convertir" ? J.mesa : P.E.js.flatMap(K => K.mesa), v = new Set(); return l.filter(i => i.uid !== yo && carta(P, i).id !== s.fuente.c && (!s.h.faccion || carta(P, i).faccion === s.h.faccion) && (!s.h.sub || carta(P, i).sub === s.h.sub) && !v.has(i.c) && v.add(i.c)).map(ref); },
        elige(P, s, u) {
          const b = buscar(P, s.fuente.uid), o = P.E.js.flatMap(K => [...K.mesa, ...K.reliquias, ...K.recursos]).find(i => i.uid === u); if (!b || !o) return; const c = carta(P, o), i = b.i; log(P, `${nom(P, i)} copia ${c.nombre}.`);
          if (s.h.efecto === "convertir") { i.como = c.id; return disparar(P, b.j, i, "al_entrar"); }
          i.presta = [...(i.presta || []), { c: c.id, hasta: s.h.dura ? turno(P) + s.h.dura - 1 : 1e9 }]; if (s.h.copiaFuerza) { const f = fuerza(P, jug(P, 0).mesa.includes(o) ? 0 : 1, o) - fuerza(P, b.j, i); if (s.h.dura) M.efimero(P, i, s.h, { f }); else i.modF += f; }
          if (s.h.copiaFuerza) for (const h of c.habilidades) if (h.cuando === "al_entrar") resolver(P, b.j, i, h);
        } },
    };
    const TITULO = { entregar: "Elige qué carta tuya pierdes", nombrar: "Elige la carta que pierde su habilidad", raza: "Elige una raza", nivel: "Elige un nivel de fuerza", ordenar: "¿Cuál va primero?", kyudo: "Elige una carta para desterrar", cambiar: "Elige qué barajar en el mazo", inari: "Elige qué descartar", poner: "Elige qué poner en juego", quitar_mano: "Elige qué descarta el rival", oro_rival: "Elige un Oro rival", destruir_oro: "Elige qué Oro destruir", prestar: "Elige qué copiar", botar: "Elige cuántas cartas botar", devolver_oro: "Elige el Oro que vuelve a la mano", copiar_talisman: "Elige el Talismán a copiar", sobornar: "¿Pagas por quedártelo?", armar_gratis: "Elige un arma gratis", regresar: "¿Vuelve del cementerio?", nidos: "Elige la primera carta", barajar_aliado: "Elige la carta tuya que vuelve al mazo", valquiria: "¿La salvas?", guardar_bajo: "Elige qué guardar debajo", desterrar_muerto: "¿Lo destierras?", canje: "Elige el Chamán del cementerio", aguantar: "¿Pagas para que siga?", de_mas: "Elige cuántas robar de más", trueque: "Elige la carta rival", opcion: "Elige una opción", tributo: "Elige una opción", salvar: "¿La salvas?" };
    const intocable = (P, i) => (P.idx[i.c].palabras || []).some(p => (P.pal[p] || {}).regla === "intocable");
    const pide = (P, j, modo, h, n, fuente, libre) => { encolar(P, j, modo, h, n, fuente, libre); const e = P.E.espera, s = e[e.length - 1], c = fuente && P.idx[fuente.c]; s.titulo = `${c ? c.nombre + ": " : ""}${TITULO[modo][0].toLowerCase() + TITULO[modo].slice(1)}`; };

    /* Efectos que no conoce el motor base. blancos: [jugador, criatura]. */
    function aplica(P, j, fuente, h, blancos, n) {
      const J = jug(P, j), R = jug(P, 1 - j), E = P.E, k = h.objetivo === "rival" ? 1 - j : j, js = h.objetivo === "ambos" ? [0, 1] : [k];
      switch (h.efecto) {
        case "elige": pide(P, k, "opcion", { ops: h.ops }, 1, fuente, h.libre); break;
        case "pagar": J.recurso = Math.max(0, J.recurso - n); break;
        case "gratis": J.gratis = [...(J.gratis || []), { clase: h.clase, faccion: h.faccion, firme: h.firme, solo: h.solo }]; break;
        case "robo_extra": J.roboExtra = (J.roboExtra || 0) + n; break;
        case "prohibir": E.vedas = [...(E.vedas || []), ...js.map(q => ({ j: q, clase: h.clase, hasta: h.dura ? E.turno + h.dura - 1 : 1e9 }))]; break;
        case "ceder": blancos.forEach(([q, i]) => { const K = jug(P, q), D = jug(P, 1 - q); if (D.mesa.length >= P.juego.reglas.maxMesa || tiene(P, i, "fiel")) return; K.mesa.splice(K.mesa.indexOf(i), 1); i.de = i.de ?? q; i.mareo = true; D.mesa.push(i); ev(P, "entra", { uid: i.uid, j: 1 - q }); log(P, `${nom(P, i)} pasa a ${D.nombre}.`); }); break;
        case "entregar": pide(P, k, "entregar", h, n, h.objetivo === "propio" ? null : fuente); break;
        case "tributo": R.mesa.forEach(i => pide(P, 1 - j, "tributo", { n, uid: i.uid }, 1, fuente)); break;
        case "igualar": blancos.forEach(([q, i]) => { const f = carta(P, i).coste - fuerza(P, q, i); if (h.dura) M.efimero(P, i, h, { f }); else i.modF += f; ev(P, "mejora", { uid: i.uid, n: f }); }); break;
        case "retroceder": if (E.combate) { const l = blancos.map(b => b[1].uid), pares = { ...E.combate.pares }; l.forEach(u => delete pares[u]); E.combate = { at: E.combate.at.filter(u => !l.includes(u)), pares }; } blancos.forEach(([, i]) => { i.agotada = false; log(P, `${nom(P, i)} vuelve a la defensa.`); }); break;
        case "prestar": case "convertir": pide(P, j, "prestar", h, 1, fuente, true); break;
        case "raza": pide(P, j, "raza", { ...h, presente: true }, 1, fuente); break;
        case "excluir": pide(P, j, h.clase === "nivel" ? "nivel" : "raza", { efecto: "excluir" }, 1, fuente); break;
        case "nombrar": pide(P, j, "nombrar", { mano: h.objetivo === "rival" }, 1, fuente); break;
        case "superar": { const u = E.combate && Object.keys(E.combate.pares).find(u => fuente && E.combate.pares[u] === fuente.uid), x = u && jug(P, E.activo).mesa.find(i => i.uid === +u); if (x) M.efimero(P, fuente, { dura: 1 }, { f: fuerza(P, E.activo, x) + n - fuerza(P, j, fuente) }); break; }
        case "reagrupar": { const o = fuente && J.recursos.find(i => i.uid === fuente.uid); if (!o) { J.recurso = Math.min(J.recursoMax, J.recurso + n); break; } orosDe(P, j); if (o.pagado) { delete o.pagado; J.recurso = Math.min(J.recursoMax, J.recurso + 1 + (o.extra || 0)); } break; } // «este oro»: solo vuelve él, y solo si estaba pagado
        case "ordenar": { const uids = jug(P, k).mazo.slice(-n).reverse().map(i => i.uid); if (uids.length > 1) pide(P, j, "ordenar", { uids, puestas: [], de: k }, 1, fuente); break; }
        case "barajar_mazo": barajar(E, jug(P, k).mazo); log(P, `${jug(P, k).nombre} baraja su mazo.`); break;
        case "rebarajar": if (!vetado(P, j, "cementerio")) { J.mazo.push(...J.cementerio.splice(0).map(limpia)); barajar(E, J.mazo); log(P, `${J.nombre} baraja su cementerio en el mazo.`); } break;
        case "destapar": for (const q of js) { const K = jug(P, q), i = K.mazo.pop(); if (!i) continue; const c = { ...i }; if (criatura(P, c) && entrar(P, q, c)) { log(P, `Sale ${nom(P, c)} y entra en juego.`); disparar(P, q, c, "al_entrar"); } else { K.cementerio.push(i); log(P, `Sale ${nom(P, i)} y va al cementerio.`); } } break;
        case "botar_fuerza": if (fuente && J.mazo.length > 1) pide(P, j, "botar", { max: Math.min(n, J.mazo.length - 1) }, 1, fuente); break;
        case "revivir": for (const x of (E.caidas || []).filter(x => x.t === E.turno && (!h.solo || x.j === j))) { if (vetado(P, x.j, "cementerio")) continue; const K = jug(P, x.j), k = K.cementerio.findIndex(c => c.uid === x.uid); if (k < 0 || !criatura(P, K.cementerio[k]) || h.faccion && carta(P, K.cementerio[k]).faccion !== h.faccion) continue; const i = limpia(K.cementerio[k]); if (entrar(P, x.j, i)) { K.cementerio.splice(k, 1); log(P, `${nom(P, i)} vuelve al juego.`); disparar(P, x.j, i, "al_entrar"); } } break;
        case "trueque": blancos.forEach(([, i]) => pide(P, j, "trueque", { mio: i.uid }, 1, fuente)); break;
        case "vetar_copias": blancos.forEach(([q, i]) => { E.vetadas = [...(E.vetadas || []), { j: q, n: nom(P, i) }]; log(P, `${jug(P, q).nombre} no puede jugar más copias de ${nom(P, i)}.`); }); break;
        case "destapar_guardia": blancos.forEach(([, i]) => M.efimero(P, i, { dura: 1 }, { sin: "esquiva" })); break;
        case "descubrir": R.abierta = true; log(P, `${R.nombre} juega con la mano descubierta.`); break;
        case "secar": R.recurso = 0; R.vales = []; break;
        case "robar_descartar": pide(P, j, "de_mas", { max: Math.min(n, J.mazo.length - 1) }, 1, fuente); break;
        case "al_mazo": { const k = fuente ? J.cementerio.findIndex(c => c.uid === fuente.uid) : -1; if (k >= 0) { J.mazo.push(limpia(J.cementerio.splice(k, 1)[0])); barajar(E, J.mazo); log(P, `${nom(P, fuente)} se baraja en el mazo.`); } break; }
        case "callar_armas": for (const K of E.js) for (const i of K.mesa) if (i.armas) i.armas = i.armas.map(a => ({ ...a, mudo: true, mudoHasta: E.turno })); log(P, "Las armas pierden su habilidad."); break;
        case "elegir_copias": if (fuente) blancos.forEach(([, i]) => { fuente.elegida = nom(P, i); log(P, `${nom(P, fuente)} protege a ${fuente.elegida}.`); }); break;
        case "a_muerte": E.suicida = { j, turno: E.turno + 1 }; break;
        case "insignia": pide(P, j, "raza", { efecto: "insignia" }, 1, fuente); break;
        case "devolver_oro": pide(P, j, "devolver_oro", h, 1, fuente); break;
        case "canje": pide(P, j, "canje", h, 1, fuente); break;
        case "autodestruir": if (fuente) quitar(P, fuente.uid); break;
        case "devorar": if (fuente) { let k = 0; for (const i of J.mesa) if (i !== fuente) { destruir(P, i); if (i.muere) k++; } if (k) { fuente.modF += k; ev(P, "mejora", { uid: fuente.uid, n: k }); } } break;
        case "copiar_talisman": pide(P, j, "copiar_talisman", {}, 1, fuente); break;
        case "reciclar": if (!vetado(P, j, "cementerio")) { let q = 0; for (; q < n && J.cementerio.length; q++) { if (!h.arriba) barajar(E, J.cementerio); J.mazo.push(limpia(J.cementerio.pop())); } if (q) { barajar(E, J.mazo); log(P, `${J.nombre} baraja ${q} de su cementerio.`); } } break;
        case "usurpar": if (fuente) blancos.forEach(([q, i]) => { const c = carta(P, i); fuente.como = c.id; aMazo(P, q, i); E.vetadas = [...(E.vetadas || []), { j: q, n: c.nombre, mientras: fuente.uid }]; log(P, `${J.nombre}: ahora es ${c.nombre}.`); disparar(P, j, fuente, "al_entrar"); }); break;
        case "armar_gratis": pide(P, j, "armar_gratis", {}, 1, fuente, true); break;
        case "contar_raza": pide(P, j, "raza", { efecto: "contar_raza" }, 1, fuente); break;
        case "rebaja_prox": J.rebaja = (J.rebaja || 0) + n; break;
        case "nidos": if (J.mazo.length > 1) pide(P, j, "nidos", {}, 1, fuente); break;
        case "moler_hasta_oro": { let q = 0; while (R.mazo.length) { const esOro = carta(P, R.mazo[R.mazo.length - 1]).tipo === "recurso"; moler(P, 1 - j, 1); q++; if (esOro) break; } if (q) { ev(P, "dano", { j: 1 - j, n: q }); log(P, `${R.nombre} bota ${q} de su mazo.`); } break; }
        case "invertir": E.invertido = true; break;
        case "sin_bonos": E.sinBonos = E.turno; break;
        case "barajar_aliado": pide(P, 1 - j, "barajar_aliado", {}, 1, fuente); break;
        case "duelo": blancos.forEach(([, i]) => { i.duelo = E.turno + 1; M.efimero(P, i, { dura: 2 }, { r: "debe_atacar" }); }); break;
        case "doblar_oro": if (!vetado(P, j, "oros")) J.vales.push({ n }); break;
        case "lazo": if (fuente) blancos.forEach(([, i]) => { fuente.lazo = i.uid; log(P, `${nom(P, fuente)} y ${nom(P, i)} comparten su suerte.`); }); break;
        case "guardar_bajo": pide(P, j, "guardar_bajo", {}, n, fuente, true); break;
        case "sumar_coste": blancos.forEach(([, i]) => { M.efimero(P, i, h, { f: carta(P, i).coste }); ev(P, "mejora", { uid: i.uid, n: carta(P, i).coste }); }); break;
        case "vetar_talisman": if (fuente) J.unaVez = [...(J.unaVez || []), nom(P, fuente)]; pide(P, j, "nombrar", { talisman: true }, 1, fuente); break;
        case "limitar_ataque": if (E.combate) { E.combate = { at: E.combate.at, pares: {} }; E.limite = { turno: E.turno, n }; log(P, `El ataque no puede hacer más de ${n} de daño.`); } break;
        case "cambiar": pide(P, j, "cambiar", h, n, fuente, true); break;
        case "inari": pide(P, j, "inari", h, 1, fuente); break;
        case "poner": pide(P, j, "poner", h, 1, fuente, true); break;
        case "quitar_mano": ev(P, "ver", { j, titulo: "Mano de " + R.nombre, cs: R.mano.map(i => i.c) }); pide(P, j, "quitar_mano", h, 1, fuente); break;
        case "oro_rival": pide(P, j, "oro_rival", { ...h, deCriatura: !!fuente && criatura(P, fuente) }, 1, fuente); break;
        case "kyudo": { const l = J.mazo.splice(-3).map(i => ({ ...i })); J.mano.push(...l); l.forEach(i => ev(P, "robo", { j, uid: i.uid })); log(P, `${J.nombre} muestra ${l.map(i => nom(P, i)).join(", ")}.`); if (l.length > 1) pide(P, 1 - j, "kyudo", { uids: l.map(i => i.uid) }, l.length - 1, fuente); break; }
        case "quita_bono": blancos.forEach(([, i]) => { const f = Math.max(0, i.modF) + Math.max(0, i.temF) + (i.efs || []).reduce((a, e) => a + Math.max(0, e.f || 0), 0); if (f) M.efimero(P, i, { dura: 1 }, { f: -f }); }); break;
        case "dobla_arma": blancos.forEach(([q, i]) => { const f = (i.armas || []).flatMap(a => P.idx[a.c].habilidades).filter(x => x.cuando === "continua" && x.efecto === "potenciar" && x.objetivo === "si_misma" && cumple(P, q, x, i)).reduce((a, x) => a + x.n * M.veces(P, q, x, i), 0); if (f) M.efimero(P, i, { dura: 1 }, { f }); }); break;
        case "anular_prox": E.trampas = [...(E.trampas || []), { j: h.objetivo === "rival" ? 1 - j : -1, hasta: E.turno }]; break;
        case "guardar_prox": J.guarda = E.turno; break;
        case "aplazar": E.finales = [...(E.finales || []), { turno: E.turno + (h.objetivo === "rival" ? 1 : 0), j, ops: h.ops }]; break;
        case "clavar": blancos.forEach(([, i]) => i.clavada = true); break;
      }
    }
    /* El siguiente hechizo cae en una anulación preparada. */
    function trampa(P, j) { const l = P.E.trampas || [], x = l.findIndex(t => t.hasta === turno(P) && (t.j < 0 || t.j === j)); if (x < 0) return false; P.E.trampas = l.filter((_, k) => k !== x); return true; }
    function finales(P) { const l = P.E.finales || []; if (!l.length) return; P.E.finales = l.filter(f => f.turno > turno(P)); for (const f of l) if (f.turno === turno(P)) for (const h of f.ops) resolver(P, f.j, null, h); comprobar(P); }
    /* Mientras un permanente fije una raza, todas las criaturas de su dueño son de ella. */
    function razas(P) {
      if (!P.efectos.has("raza") && !P.efectos.has("considera")) return;
      const hay = P.efectos.has("considera"), suya = (i, o) => hay ? habs(P, i).find(h => h.efecto === "considera" && h.objetivo === o) : null;
      for (const J of P.E.js) {
        const t = J.reliquias.find(i => i.raza && !i.mudo), c = J.mesa.map(i => suya(i, "todas_propias")).find(Boolean), f = t ? t.raza : c && c.faccion;
        for (const i of J.mesa) { const s = !f && suya(i, "si_misma"), g = f || s && (s.faccion || i.tipoFac); if (g) { i.fac = g; i.facR = true; } else if (i.facR) { delete i.fac; delete i.facR; } }
      }
    }
    function finTurno(P) {
      const E = P.E; for (const J of E.js) { for (const i of J.mesa) { if (i.presta) { i.presta = i.presta.filter(p => p.hasta > E.turno); if (!i.presta.length) delete i.presta; } } J.guarda = 0; }
      if (E.vedas) E.vedas = E.vedas.filter(v => v.hasta > E.turno); const J = jug(P, E.activo); J.golpes = 0; J.atacado = 0;
    }
    /* Otra criatura entra o muere: lo notan las que ya estaban. */
    function avisa(P, j, i, cuando) {
      if (!P.disparos.has(cuando)) return; const f = carta(P, i).faccion;
      for (const k of cuando === "muere_otra" ? [0, 1] : [j]) for (const o of permanentes(jug(P, k)).slice()) if (o !== i) for (const h of habs(P, o)) if (h.cuando === cuando && (!h.deFaccion || h.deFaccion === f) && P.E.ganador === null) resolver(P, k, o, h);
    }
    /* Antes de morir, su dueño puede sacrificar en su lugar el permanente que la salva. */
    const puedePagar = (P, j, h) => { const J = jug(P, j); return h.paga === "mano" ? J.mano.length >= h.n : h.paga === "mazo" ? J.mazo.length > h.n : J.recurso >= h.n; };
    function peligra(P, j, i) {
      if (i.peligro) return;
      const pelea = P.E.combate && (P.E.combate.at.includes(i.uid) || Object.values(P.E.combate.pares).includes(i.uid)), sirve = h => h.efecto === "aguanta" && (h.siempre || pelea) && puedePagar(P, j, { paga: h.paga, n: h.n || 1 });
      let a = habs(P, i).find(h => sirve(h) && !h.deFaccion), de = i;
      if (!a && P.efectos.has("aguanta")) for (const o of permanentes(jug(P, j))) { const h = habs(P, o).find(h => sirve(h) && h.deFaccion === carta(P, i).faccion); if (h) { a = h; de = o; break; } }
      if (a) { delete i.muere; i.peligro = true; return pide(P, j, "aguantar", { uid: i.uid, paga: a.paga, n: a.n || 1 }, 1, de, true); }
      const v = P.efectos.has("valquiria") && jug(P, j).mano.find(x => jug(P, j).recurso >= carta(P, x).coste && carta(P, x).habilidades.some(h => h.efecto === "valquiria"));
      if (v) { delete i.muere; i.peligro = true; return pide(P, j, "valquiria", { uid: i.uid, carta: v.uid }, 1, v, true); } const o = permanentes(jug(P, j)).find(o => o !== i && habs(P, o).some(h => h.efecto === "salva") && !P.E.espera.some(s => s.modo === "salvar" && s.h.uid === o.uid)); if (!o) return;
      delete i.muere; i.peligro = true; pide(P, j, "salvar", { uid: o.uid, quien: i.uid }, 1, o, true);
    }
    function trasAtaque(P) { const c = P.E.combate; if (!c) return; for (const [k, , h] of activas(P, "tras_ataque")) if (k !== P.E.activo && c.at.length) { const q = moler(P, P.E.activo, h.n * c.at.length); if (q) { ev(P, "dano", { j: P.E.activo, n: q }); log(P, `${jug(P, P.E.activo).nombre} bota ${q} de su mazo.`); } } }
    function aliadoJugado(P, j, i) {
      for (const [k, o, h] of activas(P, "peaje_aliado")) if (k !== j) { const q = moler(P, j, h.n); if (q) { ev(P, "dano", { j, n: q }); log(P, `${jug(P, j).nombre} bota ${q} de su mazo.`); } }
      for (const [k, o] of activas(P, "sobornar")) if (k !== j) { pide(P, k, "sobornar", { uid: i.uid }, 1, o, true); break; }
    }
    function regresos(P) { const j = P.E.activo, v = new Set(); for (const i of jug(P, j).cementerio) { const h = carta(P, i).habilidades.find(h => h.efecto === "regreso"); if (h && !v.has(i.c) && v.add(i.c)) pide(P, j, "regresar", { uid: i.uid, c: i.c, n: h.n, destruye: h.destruye }, 1, i, true); } }
    /* Lo que alcanza a una de dos criaturas unidas alcanza también a la otra. */
    function enlazar(P, blancos) {
      const todas = [0, 1].flatMap(k => jug(P, k).mesa.map(i => [k, i])), l = [...blancos];
      for (let n = 0; n < l.length; n++) { const x = l[n][1]; for (const par of todas) if ((par[1].uid === x.lazo || par[1].lazo === x.uid) && !l.some(b => b[1] === par[1])) l.push(par); }
      return l;
    }
    /* Lo guardado bajo una carta que dejó el juego va al cementerio; y un Aliado que cae puede ser desterrado desde la mano rival. */
    function guardadas(P) { for (const J of P.E.js) for (const i of J.mano.filter(i => i.bajo && !J.mesa.some(x => x.uid === i.bajo))) { delete i.bajo; J.mano.splice(J.mano.indexOf(i), 1); J.cementerio.push(limpia(i)); } }
    function alCaer(P, j, i) {
      const k = 1 - j, a = jug(P, k).mano.find(x => jug(P, k).recurso >= carta(P, x).coste && carta(P, x).habilidades.some(h => h.efecto === "desterrar_muerto"));
      if (a && !P.E.espera.some(s => s.modo === "desterrar_muerto" && s.h.uid === i.uid)) pide(P, k, "desterrar_muerto", { uid: i.uid, c: i.c, carta: a.uid }, 1, a, true);
    }
    const pideOro = (P, j, h, n, fuente) => pide(P, j, "destruir_oro", h, n, fuente);
    return { pideOro, enlazar, guardadas, alCaer, aliadoJugado, regresos, perdio, orosASalvo, trasAtaque, peligra, tope, vetado, callada, oro, desterrar, finHechizo, si, por, filtra, protegida, gratis, abarata, gastaGratis, firme, saldoHab, pagarHab, peajeOro, robo, descarteExtra, pueden, ataqueIlegal, alDeclarar, excluye, cabe, usos, falta, forzados, pagaBloqueos, choqueMultiple, escudero, responde, cadena, MODOS, aplica, trampa, finales, razas, finTurno, avisa, quitarOro, intocable, lleva, sirveHab: conHab };
  }
  const api = { crear }; g.Leyendas = api; if (typeof module === "object") module.exports = api;
})(globalThis);
