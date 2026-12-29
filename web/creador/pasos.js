"use strict";
/* Guiones: ataques, poderes y cartas descritos como una lista de pasos (datos). Estilo Pokémon clásico:
   monedas, estados, energías por tipo, debilidad y resistencia, banca. Sin DOM.
   Un guion en curso vive en E.guion y es serializable: si falta una decisión se detiene y sigue al responder. */
(function (g) {
  const GY = g.Gimnasio || require("./gimnasio.js"), NE = g.Neo || require("./neo.js");
  const ESTADOS = { dormido: "Dormido", confundido: "Confundido", paralizado: "Paralizado", veneno: "Envenenado" };
  /* Lo que se resuelve antes del daño; el resto espera a que el golpe se aplique. */
  const ANTES = new Set(["moneda", "monedas", "mas", "base", "fallar", "puro", "pagar", "si", "ya", "atrapar_antes", "doble", ...GY.ANTES, ...NE.ANTES]);
  /* Condiciones que solo se saben tras el golpe. */
  const TRAS = new Set(["hirio", "vivo", "sigo"]);
  const PASOS = new Set([...ANTES, "estado", "limpiar", "danar", "danar_a", "quitar", "curar", "curar_a", "efecto", "robar", "atrapar", "cambiar", "buscar", "devolver", "moler", "ver_mano", "ver_mazo", "mirar", "tipo", "barajar", "contador", "mover", "adjuntar", "descartar", "mano_a_mazo", "hasta", "sin_cartas", "fin_turno", "evolucionar", "rival_baraja", "salir", "intercambia", "quedan", "todos_curan", "sin_estadio", "criar", "koga", "sin_poderes", "banca_segura", ...GY.PASOS, ...NE.PASOS]);
  /* Copia acotada: solo pasos conocidos y valores simples. */
  function limpiar(l, prof = 0) {
    if (!Array.isArray(l) || prof > 5) return [];
    const val = (v, p) => typeof v === "number" ? Math.max(-9999, Math.min(9999, Math.round(v) || 0)) : typeof v === "string" ? v.slice(0, 60) : typeof v === "boolean" ? v
      : p > 5 || !v ? null : Array.isArray(v) ? v.slice(0, 12).map(x => x && x.e ? limpiar([x], p + 1)[0] : val(x, p + 1)).filter(x => x !== null && x !== undefined) : typeof v === "object" ? Object.fromEntries(Object.entries(v).slice(0, 14).filter(([k]) => /^\w{1,16}$/.test(k)).map(([k, x]) => [k, val(x, p + 1)])) : null;
    return l.filter(s => s && typeof s === "object" && PASOS.has(s.e)).slice(0, 14).map(s => val({ ...s }, prof));
  }
  const usaAzar = x => /"(moneda|monedas|dormido)"/.test(JSON.stringify(x || ""));
  /* Daño medio que promete un ataque, para que la IA y el texto lo sepan. */
  const medias = new WeakMap();
  function esperado(a) {
    if (medias.has(a)) return medias.get(a);
    const suma = l => (l || []).reduce((t, s) => t + (s.e === "moneda" ? (suma(s.si) + suma(s.no)) / 2 : s.e === "monedas" ? (s.mas || 0) * (s.n || 2) / 2 : s.e === "mas" ? s.por ? s.n * (s.n < 0 ? 1 : 1.5) : s.n : s.e === "fallar" ? -a.dano * .9 : s.e === "danar" && s.a !== "yo" && s.a !== "banca_propia" ? s.n || 0 : s.e === "danar_a" ? s.n || 0 : s.e === "copiar" ? 20 : s.e === "puedes" ? Math.max(0, suma(s.si)) : 0), 0);
    const v = Math.max(0, a.dano + suma(a.pasos)); medias.set(a, v); return v;
  }

  /* --- Textos en español --- */
  const nf = (J, f) => !f ? "" : f === "*" ? "de cualquier tipo" : (J.facciones.find(x => x.id === f) || {}).nombre || "?", pl = (n, u, v) => `${n} ${n === 1 ? u : v}`;
  const LADO = { mios: "cada Pokémon tuyo", yo: "este Pokémon", rival: "el Pokémon defensor", activo: "tu Pokémon activo", banca_rival: "cada Pokémon de la banca rival", banca_propia: "cada Pokémon de tu banca", bancas: "cada Pokémon de ambas bancas", rivales: "cada Pokémon rival", todos: "cada Pokémon en juego" };
  function clase(J, f = {}, n = 1) {
    const s = n === 1, t = { basica: s ? "Pokémon básico" : "Pokémon básicos", evolucion: s ? "evolución" : "evoluciones", pokemon: "Pokémon", entrenador: s ? "carta de Entrenador" : "cartas de Entrenador", energia: s ? "Energía" : "Energías", energia_basica: s ? "Energía básica" : "Energías básicas", poke_energia: s ? "Pokémon o Energía básica" : "Pokémon o Energías básicas" }[f.t] || (s ? "carta" : "cartas");
    return t + (f.f ? " " + nf(J, f.f) : "") + (f.con ? ` con «${f.con}» en el nombre` : "") + (f.l ? " " + f.l.map(x => `«${x}»`).join(" o ") : "") + (f.de ? " que evolucione de " + f.de : "") + (f.linea ? " de la línea de " + f.linea : "");
  }
  function tPor(J, p) {
    const de = p.a === "rival" ? "del defensor" : "de este Pokémon";
    return { energia: `por cada Energía ${p.f ? nf(J, p.f) + " " : ""}${p.a === "rivales" ? "de los Pokémon rivales" : de}${p.sobra ? " que no pague el ataque" : ""}`, especial: `por cada Energía especial ${de}`, cont: `por cada contador de daño ${de}`, banca: `por cada Pokémon ${p.a === "rival" ? "de la banca rival" : p.a === "ambas" ? "de ambas bancas" : "de tu banca"}`, nombre: `por cada ${(p.l || []).join(", ")} ${p.z === "banca" ? "en tu banca" : p.a === "todos" ? "en juego" : "que tengas en juego"}`, mitad: "hasta la mitad de la vida que le queda al defensor", caras: "por cada cara", cruces: "por cada cruz", pagadas: "por cada Energía descartada así", basura: `por cada Energía ${nf(J, p.f)} de tu descarte`, mesa: p.a === "todos" ? "por cada Pokémon en juego" : "por cada Pokémon tuyo en juego" }[p.k] || (NE.POR[p.k] ? NE.POR[p.k]() : "");
  }
  function tCond(J, c) {
    const q = c.a === "yo" ? "este Pokémon" : "el defensor";
    return { estado: `${q} está ${(c.s || []).map(s => (ESTADOS[s] || s).toLowerCase()).join(" o ")}`, danado: `${q} ya tiene daño`, sano: `${q} no tiene daño`, contadores: `${q} tiene ${c.n} o más contadores de daño`, banca: c.a === "rival" ? "el rival tiene banca" : "tienes banca", tipo: `${q} es ${nf(J, c.f)}`, no_tipo: `${q} no es ${nf(J, c.f)}`, basica: `${q} es básico`, mas_energia: "el defensor tiene más Energías que este Pokémon", sin_basicas: "no tienes Pokémon básicos en la mano", igual_energia: "ambos activos tienen las mismas Energías", golpeado: "este Pokémon recibió daño de un ataque en el último turno rival", hirio: "el ataque hizo daño", vivo: "el defensor sigue en pie", con: `${q} lleva «${c.n}» en el nombre`, en_banca: `tienes ${(c.l || []).join(", ")} en tu banca`, soy_activo: "es tu Pokémon activo", soy_banca: "está en tu banca", tiene_energia: `${q} tiene Energía${c.f ? " " + nf(J, c.f) : ""}`, vida_max: `la vida máxima del defensor es ${c.n} o menos`, uso: `este Pokémon usó ${c.n} en tu turno anterior` }[c.k] || (NE.COND[c.k] ? NE.COND[c.k]() : "?");
  }
  const EFECTO = { escudo: n => "no recibe daño ni efectos de ataques", sin_dano: n => "no recibe daño de ataques", reduce: n => `recibe ${n} menos de daño`, umbral: n => `evita los daños de ${n} o menos`, tapa: n => `evita los daños de ${n} o más`, mitad: () => "recibe la mitad del daño", ciego: () => "debe sacar cara para poder atacar", no_ataca: () => "no puede atacar", no_retira: () => "no puede retirarse", lupa: () => "no topa con resistencias", mas_dano: n => `hace ${n} más de daño`, herida: n => `recibe ${n} más de daño`, debil_golpe: n => `hace ${n} menos de daño`, aguante: () => "si fuera a caer, una cara lo deja con 10 HP", contra: n => `devuelve ${n || "el mismo"} daño a quien lo dañe`, contra_moneda: n => `si lo dañan, una cara devuelve ${n || "el mismo"} daño`, sin_estados: () => "no puede quedar en ningún estado", moneda_dano: () => "una cruz anula cada daño que reciba", sin_poder: () => "pierde su Poder", sin_ataque: () => "no puede repetir este ataque", sin_efectos: () => "no recibe efectos de ataques salvo el daño", dobla: () => "duplica el daño base de ese ataque", base_de: n => `hace ${n} de daño base con ese ataque`, sin_energia: () => "no puede recibir Energías", imagenes: () => "esquiva cada ataque que lo dañaría si el rival saca cruz, hasta que reciba daño", contra_ataque: n => `ataca por ${n} al activo rival si lo daña un ataque, aunque caiga`, crecido: n => `pasa a tener ${n} de vida máxima`, no_ataca_a: () => "no puede atacar a este Pokémon", ...NE.EFECTO };
  const DURA = { 0: "", 1: " durante el próximo turno rival", 2: " hasta el final de tu próximo turno", 3: " este turno", 9: " mientras siga activo" };
  function texto(J, l) {
    const una = s => {
      const n = s.n, q = LADO[s.a] || LADO.yo;
      switch (s.e) {
        case "moneda": return `lanza una moneda${s.si && s.si.length ? `; con cara, ${frase(s.si)}` : ""}${s.no && s.no.length ? `; con cruz, ${frase(s.no)}` : ""}`;
        case "monedas": return `lanza ${s.hasta ? "monedas hasta que salga cruz" : s.por ? "una moneda " + tPor(J, s.por) : pl(n, "moneda", "monedas")}${s.mas ? ` y suma ${s.mas} de daño por cada cara` : ""}${s.cada ? `; por cada cara, ${frase(s.cada)}` : ""}${s.casos ? Object.entries(s.casos).filter(([, v]) => v.length).map(([k, v]) => `; con ${k.slice(1)} ${k === "c1" ? "cara" : "caras"}, ${frase(v)}`).join("") : ""}`;
        case "mas": return `${n < 0 ? "resta" : "suma"} ${Math.abs(n)} de daño${s.por ? " " + tPor(J, s.por) : ""}${s.tope ? ` (máximo ${s.tope})` : ""}`;
        case "base": return `su daño base es ${n}`; case "doble": return "el daño base se duplica";
        case "fallar": return "el ataque no hace nada"; case "ya": return "";
        case "puro": return s.k === "r" ? "no se aplica la resistencia" : s.k === "todo" ? "nada modifica este daño" : "no se aplican debilidad ni resistencia";
        case "pagar": return `descarta ${s.todo ? "todas las Energías" + (s.f ? " " + nf(J, s.f) : "") : s.libre ? (s.tope === 1 ? "si quieres, una Energía " + nf(J, s.f) : "las Energías " + nf(J, s.f) + " que quieras") : clase(J, { t: "energia", f: s.f }, n).replace(/^/, n + " ")} de este Pokémon${s.por ? " " + tPor(J, s.por) : ""}${s.mano ? " y vuelve a tu mano" : ""}`;
        case "si": return `si ${tCond(J, s.c)}, ${frase(s.si)}${s.no && s.no.length ? `; si no, ${frase(s.no)}` : ""}`;
        case "atrapar_antes": case "atrapar": return s.quien === "rival" ? "el rival cambia su activo por uno de su banca" : "cambias el defensor por uno de la banca rival";
        case "estado": return s.elige ? `el defensor queda ${s.s.map(x => ESTADOS[x].toLowerCase()).join(", ")} (el más fuerte que se pueda)` : `${q} queda ${s.s.map(x => ESTADOS[x].toLowerCase()).join(" y ")}${s.v ? ` (${s.v} por turno)` : ""}`;
        case "limpiar": return s.s ? `${q} deja de estar ${s.s.map(x => ESTADOS[x].toLowerCase()).join(" o ")}` : `${q} se cura de sus estados`;
        case "danar": return `${n} de daño a ${s.a === "yo" ? "sí mismo" : q}${s.f ? " " + nf(J, s.f) : ""}${s.l ? " " + s.l.map(x => `«${x}»`).join(", ") : ""}${s.no_f ? " que no sea " + nf(J, s.no_f) : ""}${s.mismo ? " del mismo tipo que el defensor" : ""}${s.porCada ? " por cada Energía que lleve" : ""}${s.moneda ? " si sale cara (una moneda por cada uno)" : ""}${s.por ? " " + tPor(J, s.por) : ""}`;
        case "danar_a": return `${n} de daño a ${s.q > 1 ? s.q + " Pokémon" : "un Pokémon"} ${s.z === "banca" ? "de la banca rival" : "rival"}${s.por ? " " + tPor(J, s.por) : ""}${s.propio ? " de tu banca" : ""}`.replace("de la banca rival de tu banca", "de tu banca");
        case "quitar": return `${s.a_mano ? "devuelve" : "descarta"} ${s.n > 1 ? "hasta " + s.n + " Energías" : "una Energía"} ${s.por ? tPor(J, s.por) + " " : ""}${s.propio ? "de un Pokémon tuyo" : s.z === "elige" ? "de un Pokémon rival" : s.z === "cada" ? "de cada Pokémon rival" : "del defensor"}${s.a_mano ? " a la mano rival" : ""}`;
        case "curar": return s.todo ? `cura todo el daño de ${q}` : s.parte ? `cura ${s.parte === 2 ? "la mitad del" : "tanto como el"} daño hecho` : `cura ${n} a ${q}`;
        case "curar_a": return `cura ${s.todo ? "todo el daño" : n + (s.por ? " " + tPor(J, s.por) : "")} a un Pokémon ${s.a === "rival" ? "rival" : "tuyo"}${s.banca ? " de la banca" : ""}${s.f ? " " + nf(J, s.f) : ""}${s.con ? ` con «${s.con}»` : ""}${s.paga ? " a cambio de una Energía suya" : ""}`;
        case "todos_curan": return `cura ${s.todo ? "todo el daño" : n} a ${s.a === "todos" ? "cada Pokémon en juego" : "cada Pokémon tuyo"}${s.f ? " " + nf(J, s.f) : ""}`;
        case "efecto": return `${s.elige ? "un Pokémon tuyo" : q} ${EFECTO[s.r] ? EFECTO[s.r](n) : s.r}${s.con_n && s.a === "yo" ? ` (${s.con_n})` : ""}${DURA[s.dura || 0]}${s.mientras ? " mientras este Pokémon siga activo" : ""}`;
        case "robar": return `${s.a === "rival" ? "el rival roba" : "robas"} ${pl(n, "carta", "cartas")}${s.por ? s.por.k === "pagadas" ? " por cada carta descartada así" : " " + tPor(J, s.por) : ""}`;
        case "cambiar": return s.a === "rival" ? "el rival elige y cambia tu activo" : `${s.libre ? "puedes cambiar" : "cambias"} ${s.yo ? "este Pokémon con tu activo" : "tu activo por uno de tu banca"}`;
        case "buscar": return `${s.libre ? "puedes buscar" : "buscas"} ${s.q > 20 ? "todas las que quieras:" : s.q > 1 ? "hasta " + s.q : "1"} ${clase(J, s.f, s.q || 1)}${s.por ? s.por.k === "caras" ? " por cada cara" : " por cada carta que pusiste" : ""} en ${s.z === "basura" ? "tu descarte" : s.z === "basura_rival" ? "el descarte rival" : "tu mazo"} y va ${{ mano: "a tu mano", banca: "a tu banca", banca_rival: "a la banca rival", mazo: "al mazo", encima: "encima del mazo" }[s.d]}${s.dano ? ", con la mitad de su vida" : ""}`;
        case "devolver": return `${s.a === "elige" ? "un Pokémon tuyo" + (s.con ? ` con «${s.con}»` : "") : s.a === "banca" ? "un Pokémon de tu banca" : s.a === "banca_rival" ? "un Pokémon de la banca rival" : q} vuelve ${s.d === "mano" ? "a la mano" : "al mazo"}${s.solo ? " (sus cartas unidas se descartan)" : " con sus cartas"}`;
        case "moler": return `${s.a === "rival" ? "el rival bota" : "botas"} ${pl(n, "carta", "cartas")} del mazo`;
        case "mirar": return "miras la carta superior de un mazo, una carta al azar de la mano rival o un premio"; case "tipo": return "este Pokémon pasa a ser del tipo de otro Pokémon en juego que no sea incoloro";
        case "ver_mano": return s.quita ? `miras la mano rival y barajas ${clase(J, s.f)} en su mazo` : s.ambos ? "cada jugador mira la mano del otro" : "miras la mano rival"; case "ver_mazo": return `miras ${n === 1 ? "la carta superior" : `las ${n} cartas superiores`} ${s.a === "rival" ? "del mazo rival" : "de tu mazo"}`;
        case "barajar": return s.a === "rival" ? "el rival baraja su mazo" : s.a === "ambos" ? "ambos barajan su mazo" : "barajas tu mazo";
        case "contador": return s.a === "rival" ? `mueves ${n} de daño de un Pokémon rival a otro` : `mueves ${n} de daño de un Pokémon tuyo a ${s.aqui ? "este" : "otro"}`;
        case "mover": return `mueves ${s.q > 1 ? "hasta " + s.q + " Energías" : s.todo ? "todas las Energías" : "una Energía"}${s.f ? " " + nf(J, s.f) : ""} ${s.desde === "yo" ? "de este Pokémon a tu banca" : s.aqui ? "de otro Pokémon tuyo a este" : "de un Pokémon tuyo a otro"}`;
        case "adjuntar": return `unes ${s.q > 1 ? "hasta " + s.q : "1"} ${clase(J, { t: "energia", ...s.f }, s.q || 1)}${s.por ? " " + tPor(J, s.por) : ""} de tu ${{ mano: "mano", basura: "descarte", mazo: "mazo" }[s.z]} a ${s.a === "elige" ? "un Pokémon tuyo" + (s.para && s.para.f ? " " + nf(J, s.para.f) : "") + (s.para && s.para.con ? ` con «${s.para.con}»` : "") : "este Pokémon"}`;
        case "descartar": return `${s.a === "rival" ? "el rival descarta" : s.mazo ? "barajas en tu mazo" : "descartas"} ${s.todo ? "la mano" : pl(n, "carta", "cartas")}${s.f && s.f.f ? " de " + nf(J, s.f.f) : ""}`;
        case "mano_a_mazo": return `${s.a === "rival" ? "el rival baraja su mano en su mazo" : s.a === "ambos" ? "cada jugador baraja su mano en su mazo" : "barajas tu mano en tu mazo"}${s.igual ? " y roba la misma cantidad" : ""}`;
        case "hasta": return `robas hasta tener ${n} cartas`; case "sin_cartas": return s.a === "yo" ? "no puedes jugar más Entrenadores " + (s.n ? "hasta el final de tu próximo turno" : "este turno") : "el rival no puede jugar Entrenadores en su próximo turno";
        case "fin_turno": return "termina tu turno"; case "evolucionar": return `buscas en tu mazo ${s.l ? s.l.map(x => `«${x}»`).join(" o ") : "su evolución"} y evolucionas ${s.banca ? "a uno de tu banca" : "este Pokémon"}`;
        case "rival_baraja": return "el rival baraja su activo y sus cartas en su mazo"; case "criar": return "pones de tu mano una evolución de Fase 2 sobre su Pokémon básico"; case "koga": return "este turno, los ataques de tus Pokémon con «Koga» que hagan daño también envenenan"; case "sin_poderes": return "se anulan todos los Poderes" + (s.n > 1 ? " hasta el final de tu próximo turno" : " hasta el final del próximo turno rival"); case "banca_segura": return "los ataques no dañan a tu banca hasta el final del próximo turno rival"; case "sin_estadio": return "se descarta el Estadio en juego"; case "salir": return "descartas este Pokémon"; case "intercambia": return "intercambian sus contadores de daño"; case "quedan": return `el defensor queda con ${n} HP`;
      } const T = GY.TEXTO[s.e] || NE.TEXTO[s.e]; return T ? T(s, frase) : "";
    };
    const frase = l => (l || []).map(una).filter(Boolean).join(" y "); return (l || []).map(una).filter(Boolean).map(t => t[0].toUpperCase() + t.slice(1) + ".").join(" ").replace(/\b([Dd]e|[Aa]) el /g, (_, p) => p + "l ");
  }
  const textoAtaque = (J, a) => a.x ? a.x : texto(J, a.pasos);

  /* --- Ejecución. M trae las operaciones del motor. --- */
  function crear(M) {
    const { jug, carta, ev, log, azar, barajar, limpia, base, laActiva } = M, ESPERA = {};
    const nom = (P, i) => carta(P, i).nombre, ladoDe = (P, i) => P.E.js[0].mesa.includes(i) ? 0 : P.E.js[1].mesa.includes(i) ? 1 : -1, enMesa = (P, uid) => { for (const J of P.E.js) { const i = J.mesa.find(x => x.uid === uid); if (i) return i; } return null; };
    const mal = i => !!(i.est && i.est.s), llevaEf = (i, r) => (i.efs || []).filter(e => e.r === r);
    /* Poderes: pasivos por clave, apagados por estados, Toxic Gas o un ataque. */
    function poder(P, i, k) {
      const c = carta(P, i), p = (c.poderes || []).find(p => p.k === k); if (!p || !p.siempre && mal(i) || llevaEf(i, "sin_poder").length || P.E.sinPoderes >= P.E.turno) return null;
      if (P.poderes && c.bebe && k !== "scare") { const j = ladoDe(P, i), y = j >= 0 && laActiva(P, 1 - j); if (y && poder(P, y, "scare")) return null; }
      if (k !== "toxic_gas" && P.poderes && P.E.js.some(J => J.mesa.some(o => o !== i && carta(P, o).poderes.some(q => q.k === "toxic_gas") && !mal(o)))) return null; return p;
    }
    const algun = (P, j, k) => P.poderes ? jug(P, j).mesa.find(i => poder(P, i, k)) : null;
    const estadio = P => { for (const J of P.E.js) for (const i of J.reliquias) if (carta(P, i).estadio) return carta(P, i).estadio; return ""; };
    const cont = i => Math.ceil(i.dano / 10);

    /* --- Energías --- */
    function unidades(P, i, e) {
      const c = P.idx[e.c]; let u = e.da || (c.da && c.da.length ? c.da : [c.faccion]); if (P.poderes && c.da && N.viento(P)) u = u.map(() => "incoloro");
      if (e.conv && e.conv.t === P.E.turno && !mal(enMesa(P, e.conv.u) || {})) u = [e.conv.f]; if (P.transforma && i.activa && N.ditto(P, i) && N.copia(P, i)) return u.map(() => "*");
      if (poder(P, i, "photosynthesis")) u = u.map(() => "planta"); if (poder(P, i, "energy_burn")) u = u.map(() => "fuego");
      if (P.poderes && u.length === 1 && u[0] === "planta" && !c.da && carta(P, i).faccion === "planta") { const j = ladoDe(P, i); if (j >= 0 && algun(P, j, "wild_growth")) u = ["planta", "planta"]; } return u;
    }
    const todas = (P, i) => (i.energias || []).flatMap(e => unidades(P, i, e)), cuenta = (P, i, f) => { const u = todas(P, i); return f ? u.filter(x => x === f || x === "*").length : u.length; };
    const da = (P, i, e, f) => !f || unidades(P, i, e).some(x => x === f || x === "*");
    function alcanza(P, i, a) { const u = todas(P, i); if (u.length < a.coste) return false; let libres = u.filter(x => x === "*").length; for (const [f, n] of Object.entries(a.pide || {})) libres -= Math.max(0, n - u.filter(x => x === f).length); return libres >= 0; }
    function sobra(P, i, a, f) { const u = todas(P, i), pide = (a.pide || {})[f] || 0, inc = a.coste - Object.values(a.pide || {}).reduce((x, y) => x + y, 0), otras = u.filter(x => x !== f && x !== "*").length - Object.entries(a.pide || {}).reduce((x, [k, n]) => x + (k === f ? 0 : n), 0); return Math.max(0, u.filter(x => x === f || x === "*").length - pide - Math.max(0, inc - Math.max(0, otras))); }
    const pagas = l => (l || []).filter(s => s.e === "pagar" && !s.libre && !s.por);
    function retirada(P, j) {
      const x = laActiva(P, j), c = carta(P, x), es = estadio(P); let n = c.retirada; if (c.fosil) return 99; if ((x.armas || []).some(a => P.idx[a.c].util === "globo")) return 0;
      if (P.poderes) { n -= jug(P, j).mesa.filter(i => i !== x && poder(P, i, "retreat_aid")).length; const y = laActiva(P, 1 - j); if (y && poder(P, y, "sticky_goo")) n += 2; if (/^Unown/.test(c.nombre) && jug(P, j).mesa.some(i => i !== x && poder(P, i, "zoom"))) n = 0; }
      for (const e of llevaEf(x, "retiro_caro")) n += e.n; if (es === "retirada") n++; if (es === "retirada_basicos" && !c.evolucionaDe) n++; if (es === "retirada_misty" && /Misty/.test(c.nombre)) n--; return Math.max(0, n);
    }
    /* Elige qué energías gastar: primero las que menos sirven al Pokémon. */
    function escoger(P, i, n, f) {
      const c = carta(P, i), pide = new Set(c.ataques.flatMap(a => Object.keys(a.pide || {}))), v = e => { const u = unidades(P, i, e); return (u.some(x => pide.has(x)) ? 2 : 0) + (u.includes("*") ? 3 : 0) + (u.length > 1 ? 1 : 0); };
      const l = (i.energias || []).filter(e => da(P, i, e, f)).sort((a, b) => v(a) - v(b)), s = []; let q = 0; const justa = !f && n > 1 && l.find(e => unidades(P, i, e).length === n); if (justa) return [justa]; for (const e of l) { if (q >= n) break; s.push(e); q += f ? 1 : unidades(P, i, e).length; } return s;
    }
    function soltarEnergias(P, j, i, l, zona = "cementerio", por = P.E.guion ? P.E.guion.j : j) { const eco = zona === "cementerio" && por !== j && estadio(P) === "ecogym"; const s = new Set(l.map(e => e.uid)); i.energias = (i.energias || []).filter(e => !s.has(e.uid)); const J = jug(P, j); for (const e of l) (zona === "cementerio" && (N.espec(P, e).reciclable || eco && (e.da || P.idx[e.c].da || [P.idx[e.c].faccion]).some(f => f !== "incoloro")) ? J.mano : J[zona]).push(base(e.uid, e.c)); if (l.length) ev(P, "suelta", { uid: i.uid }); }
    function unir(P, j, i, e, deMano) {
      i.energias = [...(i.energias || []), { uid: e.uid, c: e.c, ...(e.da ? { da: e.da } : {}), ...(e.conv ? { conv: e.conv } : {}) }]; ev(P, "une", { uid: i.uid }); if (llevaEf(i, "veneno_unir").length) estado(P, i, "veneno"); if (!deMano) return; const k = N.espec(P, e).alUnir;
      if (k === "dano") herir(P, i, 10); if (k === "cura" && i.dano) { i.dano = Math.max(0, i.dano - 10); ev(P, "cura", { uid: i.uid, n: 10 }); } if (k === "limpia") delete i.est;
      if (poder(P, i, "healing_fire") && da(P, i, e, "fuego")) i.dano = Math.max(0, i.dano - 10); const K = jug(P, 1 - j).mesa.filter(o => poder(P, o, "conductivity")); if (K.length === 1) herir(P, i, 10);
    }

    /* --- Estados y efectos --- */
    const inmuneEst = (P, i) => carta(P, i).fosil || llevaEf(i, "sin_estados").length || !!poder(P, i, "thick_skinned");
    function estado(P, i, s, v) {
      if (!Y.destapar(P, i)) return;
      if (!i.activa || inmuneEst(P, i)) return; const e = i.est = { ...(i.est || {}) }; if (s === "veneno") e.v = v || 10; else { e.s = s; e.t = P.E.turno; Y.desdisfrazar(P, i); }
      const G = P.E.guion; if (G && G.tipo === "ataque" && ladoDe(P, i) !== G.j) recibio(P, i, { l: [[s, e.v || 0]] });
      ev(P, "estado", { uid: i.uid }); log(P, `${nom(P, i)} queda ${ESTADOS[s].toLowerCase()}.`);
    }
    function recibio(P, i, { l = [], q = 0 }) { const r = i.recibio && i.recibio.t === P.E.turno ? i.recibio : { l: [], q: 0 }; i.recibio = { t: P.E.turno, l: [...r.l, ...l], q: r.q + q }; }
    const aBanca = i => { delete i.est; delete i.deb; delete i.res; delete i.quema; i.efs = (i.efs || []).filter(e => e.r === "sin_ataque" && e.hasta >= 1e9 || e.queda); if (!i.efs.length) delete i.efs; i.activa = false; };
    function frente(P, j, i) { const x = laActiva(P, j); if (x === i) return true; if (x && N.sujeta(P, x)) { log(P, `${nom(P, x)} no puede dejar su lugar.`); return false; } const magma = !!x && P.poderes && !!poder(P, x, "magma_pool"); if (x) { aBanca(x); Y.alCambiar(P, x); } if (i.efs) i.efs = i.efs.filter(e => !e.enBanca); i.activa = true; if (x) N.relevo(P, x, i, magma); ev(P, "cambia", { uid: i.uid }); log(P, `${nom(P, i)} pasa al frente.`); if (P.E.activo === j && P.poderes) for (const o of jug(P, 1 - j).mesa) if (poder(P, o, "spikes")) herir(P, i, 10); return true; }
    function herir(P, i, n) { if (n <= 0 || !Y.destapar(P, i)) return 0; if (llevaEf(i, "imagenes").length) i.efs = i.efs.filter(e => e.r !== "imagenes"); i.dano += n; ev(P, "dano", { uid: i.uid, n }); return n; }
    const cara = (P, quien) => { const c = azar(P.E) < .5; ev(P, "moneda", { c }); log(P, `Moneda: ${c ? "cara" : "cruz"}.`); return c; };

    /* Daño de un ataque de x a y, con debilidad, resistencia y protecciones. */
    function golpear(P, x, y, n, { w = true, r = true, puro = false, directo = false, mas = 0, menos = 0, ataque = true } = {}) {
      if (n <= 0 || !Y.destapar(P, y)) return 0; const cx = carta(P, x), cy = carta(P, y), es = estadio(P);
      if (!puro) {
        if (directo && cx.faccion !== "metal") n -= 10 * (x.energias || []).filter(e => N.espec(P, e).especial === "metal").length;
        if (w && cy.debil && cy.debil === cx.faccion && !(es === "sin_debil_blaine" && cx.faccion === "agua" && /Blaine/.test(cy.nombre))) { n *= 2; log(P, "Es su debilidad: daño doble."); }
        if (r && !llevaEf(x, "lupa").length && cy.resiste && cy.resiste === cx.faccion && !(es === "sin_resistencia_brock" && /Brock/.test(cx.nombre))) { n -= es === "resistencia_menor" ? 10 : 30; log(P, "Resiste parte del daño."); }
      }
      if (n <= 0) return 0;
      if (directo) { for (const e of llevaEf(x, "mas_dano")) if (!e.con || cx.nombre.includes(e.con)) n += e.n; n += 10 * (x.energias || []).filter(e => N.espec(P, e).especial === "oscuridad").length; if (P.poderes && ladoDe(P, x) !== ladoDe(P, y) && poder(P, x, "frog_song") && P.E.js.reduce((a, J) => a + J.mesa.filter(i => ["Poliwag", "Poliwhirl", "Poliwrath", "Politoed"].includes(nom(P, i))).length, 0) > 3) n += 40; if (x.est && x.est.s === "confundido" && poderCrudo(P, x, "frenzy")) n += 30; }
      if (!puro) {
        if (directo) for (const e of llevaEf(x, "debil_golpe")) n -= e.n;
        for (const e of llevaEf(y, "herida")) n += e.n; for (const e of llevaEf(y, "reduce")) n -= e.n; if (ataque) n -= 10 * (y.energias || []).filter(e => N.espec(P, e).especial === "metal").length; if (es === "incoloros_flojos" && cx.faccion === "incoloro") n -= 30;
        if (P.poderes) {
          const k = ladoDe(P, y), l = (h, f) => cx.faccion === f && ladoDe(P, x) !== k && jug(P, k).mesa.filter(o => poder(P, o, h)).length === 1; if (l("unown_d", "oscuridad") || l("unown_m", "metal") || l("unown_n", "incoloro")) n -= 30;
          if (ladoDe(P, x) !== ladoDe(P, y) && cx.evolucionaDe && poder(P, y, "neutral_shield")) n = 0; if (aurora(P, y)) n = 0; if (poder(P, y, "shell_armor")) n -= 10; if (poder(P, y, "kabuto_armor")) n = Math.floor(n / 20) * 10; if (P.E.js.some(J => J.mesa.some(o => o.activa && poder(P, o, "relaxing_scent") && ladoDe(P, o) >= 0))) n = Math.ceil(n / 20) * 10;
          if (poder(P, y, "invisible_wall") && n >= 30) n = 0; if (poder(P, y, "hard_shell") && n > 10 && n <= 40) n = 10; if (poder(P, y, "strange_barrier") && !cx.evolucionaDe && n >= 20) n = 10;
          
        }
        if (llevaEf(y, "mitad").length) n = Math.floor(n / 20) * 10; if (llevaEf(y, "umbral").some(e => n <= e.n) || llevaEf(y, "tapa").some(e => n >= e.n) || llevaEf(y, "sin_dano").length || llevaEf(y, "escudo").length) n = 0;
        if (n > 0 && llevaEf(y, "moneda_dano").length && cara(P)) n = 0; if (n > 0 && !y.activa && jug(P, ladoDe(P, y)).bancaSegura >= P.E.turno) n = 0; if (n > 0 && !y.activa && llevaEf(laActiva(P, ladoDe(P, y)) || {}, "pilar").length) n = 0; if (n > 0 && ladoDe(P, x) !== ladoDe(P, y) && llevaEf(y, "espejo").length && cara(P)) { n = 0; herir(P, x, 20); }
      }
      if (n > 0 && llevaEf(y, "imagenes").length && ladoDe(P, x) !== ladoDe(P, y) && !cara(P)) n = 0; if (n > 0) n += mas - menos;
      if (n <= 0) { log(P, `${cy.nombre} no recibe daño.`); return 0; }
      if (y.dano + n >= M.vidaMax(P, ladoDe(P, y), y)) {
        const banda = (y.armas || []).find(a => P.idx[a.c].util === "banda"), salva = q => { if (cara(P)) { n = Math.max(0, M.vidaMax(P, ladoDe(P, y), y) - 10 - y.dano); y.salvado = true; } };
        if (llevaEf(y, "aguante").length || poder(P, y, "fortitude") && ladoDe(P, x) !== ladoDe(P, y)) salva(); if (banda && !y.salvado && ladoDe(P, x) !== ladoDe(P, y)) { salva(); if (y.salvado) M.quitar(P, banda.uid); } if (!y.salvado && ladoDe(P, x) !== ladoDe(P, y)) { if (llevaEf(y, "resiste").length) n = Math.max(0, M.vidaMax(P, ladoDe(P, y), y) - 10 - y.dano); else if (poder(P, y, "time_travel") && cara(P)) { log(P, `${nom(P, y)} viaja en el tiempo.`); recoger(P, ladoDe(P, y), y, "mazo"); return 0; } } delete y.salvado;
      }
      if (n > 0) { herir(P, y, n); y.golpe = { n, t: P.E.turno, ...(y.activa ? { activo: true } : {}) }; Y.guarda(P, y); if (P.poderes && ladoDe(P, x) !== ladoDe(P, y) && poder(P, y, "strikes_back")) herir(P, x, 10); } return n;
    }
    const poderCrudo = (P, i, k) => (carta(P, i).poderes || []).some(p => p.k === k);
    /* Aurora Veil cubre la banca de Articuno; Neutral Shield protege a Mew de los evolucionados. */
    const aurora = (P, i) => { if (!P.poderes || i.activa) return false; const j = ladoDe(P, i), a = j >= 0 && laActiva(P, j); return !!a && !!poder(P, a, "aurora_veil"); };
    const neutral = (P, g, i) => { const x = enMesa(P, g.x); return !!P.poderes && ladoDe(P, i) !== g.j && !!x && !!carta(P, x).evolucionaDe && !!poder(P, i, "neutral_shield"); };
    const intocable = (P, g, i) => N.legendario(P, g, i) || g.tipo === "ataque" && (aurora(P, i) || neutral(P, g, i)) || ladoDe(P, i) !== g.j && g.tipo === "ataque" && (llevaEf(i, "escudo").length || llevaEf(i, "sin_efectos").length || !!poder(P, i, "crystal_body"));
    /* Lo que responde quien recibe un golpe. */
    function respuesta(P, g, x, y, n) {
      if (n <= 0) return; for (const e of llevaEf(y, "contra")) herir(P, x, e.n || n * (e.m || 1)); for (const e of llevaEf(y, "contra_ataque")) golpear(P, y, x, e.n, { directo: true }); for (const e of llevaEf(y, "contra_moneda")) if (cara(P)) herir(P, x, e.n || n * (e.m || 1));
      if (llevaEf(y, "secrecion").length) { estado(P, laActiva(P, g.j) || x, "veneno"); for (const b of banca(P, g.j)) golpear(P, y, b, 10, { w: false, r: false }); } const garra = (y.armas || []).find(a => P.idx[a.c].util === "garras"); if (garra) { if (cara(P)) herir(P, x, 20); M.quitar(P, garra.uid); }
      if (!P.poderes) return; if (poderCrudo(P, y, "restless_sleep") && y.est && y.est.s === "dormido") herir(P, x, 20);
      if (poder(P, y, "pollen_defense") && cara(P)) estado(P, x, "confundido"); if (poder(P, y, "fluffy_wool") && cara(P)) estado(P, x, "dormido"); if (poder(P, y, "energy_drain") && (x.energias || []).length && cara(P)) soltarEnergias(P, g.j, x, escoger(P, x, 1), "cementerio", 1 - g.j); if (poder(P, y, "shock_blast") && !cara(P)) { herir(P, x, 20); herir(P, y, 20); }
    }

    /* --- Cuentas, condiciones y búsqueda de cartas --- */
    function veces(P, g, p) {
      if (!p) return 1; const x = enMesa(P, g.x), y = enMesa(P, g.y), i = p.a === "rival" ? y : x, J = jug(P, g.j), R = jug(P, 1 - g.j);
      switch (p.k) {
        case "energia": return p.a === "rivales" ? R.mesa.reduce((a, z) => a + cuenta(P, z, p.f), 0) : !i ? 0 : p.sobra ? p.f ? sobra(P, i, g.a, p.f) : Math.max(0, cuenta(P, i) - g.a.coste) : cuenta(P, i, p.f);
        case "especial": return i ? (i.energias || []).filter(e => P.idx[e.c].da).length : 0; case "cont": return i ? cont(i) : 0; case "caras": return g.caras || 0; case "cruces": return g.cruces || 0; case "pagadas": return g.pagadas || 0;
        case "mitad": return y ? Math[p.z === "abajo" ? "floor" : "ceil"](M.vidaDe(P, 1 - g.j, y) / 20) : 0; case "banca": return (p.a === "rival" ? 0 : J.mesa.length - 1) + (p.a === "yo" ? 0 : R.mesa.length - 1); case "mesa": return J.mesa.length + (p.a === "todos" ? R.mesa.length : 0);
        case "nombre": return [...J.mesa.filter(z => p.z !== "banca" || !z.activa), ...(p.a === "todos" ? R.mesa : [])].filter(z => p.con ? nom(P, z).includes(p.con) : (p.l || []).includes(nom(P, z))).length; case "basura": return J.cementerio.filter(c => P.idx[c.c].tipo === "recurso" && P.idx[c.c].faccion === p.f).length;
      } return N.veces(P, g, p);
    }
    function cumple(P, g, c) {
      const i = c.a === "yo" ? enMesa(P, g.x) : enMesa(P, g.y), J = jug(P, g.j), R = jug(P, 1 - g.j), x = enMesa(P, g.x), y = enMesa(P, g.y);
      switch (c.k) {
        case "estado": return !!i && (c.s || []).some(s => s === "veneno" ? !!(i.est && i.est.v) : i.est && i.est.s === s); case "danado": return !!i && i.dano > 0; case "sano": return !!i && !i.dano; case "contadores": return !!i && cont(i) >= c.n;
        case "banca": return (c.a === "rival" ? R : J).mesa.length > 1; case "tipo": return !!i && carta(P, i).faccion === c.f; case "no_tipo": return !!i && carta(P, i).faccion !== c.f; case "basica": return !!i && !carta(P, i).evolucionaDe;
        case "mas_energia": return !!x && !!y && cuenta(P, y) > cuenta(P, x); case "igual_energia": return !!x && !!y && (x.energias || []).length === (y.energias || []).length; case "golpeado": return !!x && !!x.golpe && x.golpe.t === P.E.turno - 1; case "hirio": return g.h > 0;
        case "sin_basicas": return !J.mano.some(casa(P, { t: "basica" })); case "vivo": return !!y && M.vidaDe(P, 1 - g.j, y) > 0; case "con": return !!i && nom(P, i).includes(c.n); case "en_banca": return (c.l || []).every(n => J.mesa.some(z => !z.activa && nom(P, z) === n)); case "soy_activo": return !!x && x.activa; case "soy_banca": return !!x && !x.activa; case "tiene_energia": return !!i && cuenta(P, i, c.f) > 0; case "vida_max": return !!y && M.vidaMax(P, 1 - g.j, y) <= c.n; case "uso": return !!x && !!x.ultimo && x.ultimo.n === c.n && x.ultimo.t === P.E.turno - 2;
      } return N.cumple(P, g, c);
    }
    const casa = (P, f = {}) => i => {
      const c = P.idx[i.c], poke = c.tipo === "criatura" && !c.fosil, en = c.tipo === "recurso";
      const t = { basica: poke && !c.evolucionaDe, evolucion: poke && !!c.evolucionaDe, pokemon: poke, bebe: poke && !!c.bebe, entrenador: !poke && !en, energia: en, energia_basica: en && !c.da, poke_energia: poke || en && !c.da, herramienta: c.tipo === "arma" && !GY.AJENAS.has(c.util) }[f.t] ?? true;
      return t && (!f.f || c.faccion === f.f) && (!f.con || c.nombre.includes(f.con)) && (!f.l || f.l.includes(c.nombre)) && (!f.de || !!c.evolucionaDe && P.idx[c.evolucionaDe].nombre === f.de) && (!f.no || c.nombre !== f.no) && (!f.linea || N.deLinea(P, c, f.linea));
    };
    const hueco = (P, j) => jug(P, j).mesa.length < M.maxMesa(P);

    /* --- Decisiones: un paso pide todas las suyas antes de cambiar nada; al responder se repite desde el principio. --- */
    function elige(P, g, op) {
      if (g.ix < g.sels.length) return g.sels[g.ix++]; const ops = op.ops; if (!ops.length) { g.sels.push(null); g.ix++; return null; }
      if (ops.length === 1 && !op.libre) { g.sels.push(ops[0].uid); g.ix++; return ops[0].uid; }
      P.E.pendiente = { t: "elegir", modo: "paso", j: op.j ?? g.j, ops, libre: !!op.libre, titulo: op.titulo || "", mesa: !!op.mesa, mal: !!op.mal, ...(op.azar ? { azar: true } : {}), antes: null }; throw ESPERA;
    }
    const unicas = l => { const v = new Set(); return l.filter(i => !v.has(i.c) && v.add(i.c)).map(i => ({ uid: i.uid, c: i.c })); }, puesta = l => l.map(i => ({ uid: i.uid, c: i.c }));
    const eligeMesa = (P, g, l, titulo, x = {}) => { const u = elige(P, g, { ops: puesta(l), mesa: true, titulo, ...x }); return u === null ? null : enMesa(P, u); };
    function eligeVarias(P, g, l, q, titulo, x = {}) { const s = []; for (let k = 0; k < q; k++) { const u = elige(P, g, { ops: unicas(l.filter(i => !s.includes(i))), titulo: q > 1 ? `${titulo} (${k + 1} de ${q})` : titulo, ...x }); if (u === null) break; s.push(l.find(i => i.uid === u)); } return s; }
    /* Quien paga elige qué Energías suelta; si son todas iguales no se pregunta. */
    function eligeEnergias(P, g, x, n, f) {
      const s = []; let q = 0; while (q < n) { const l = escoger(P, x, 99, f).filter(e => !s.includes(e)).reverse(); if (!l.length) break; const u = elige(P, g, { ops: unicas(l), titulo: `Elige qué Energía descartas${n > 1 ? ` (faltan ${n - q})` : ""}`, mal: true }), e = l.find(e => e.uid === u); s.push(e); q += f ? 1 : unidades(P, x, e).length; } return s;
    }
    function saca(P, j, z, uid) { const l = jug(P, j)[z], k = l.findIndex(i => i.uid === uid); return k < 0 ? null : l.splice(k, 1)[0]; }
    function recoger(P, j, i, d, solo) { const J = jug(P, j), D = jug(P, i.de ?? j), era = i.activa; if (solo) { const l = [limpia(i), ...(i.debajo || [])], b = l.pop(); J.mesa.splice(J.mesa.indexOf(i), 1); M.soltar(P, j, i); J.cementerio.push(...l, ...(i.energias || []).map(e => base(e.uid, e.c))); J[d].push(b); } else { J.mesa.splice(J.mesa.indexOf(i), 1); for (const a of i.armas || []) jug(P, a.de ?? j)[d].push(limpia(a)); D[d].push(...M.restos(i)); } if (d === "mazo") barajar(P.E, D.mazo); ev(P, "vuelve", { uid: i.uid }); log(P, `${nom(P, i)} vuelve ${d === "mano" ? "a la mano" : "al mazo"}.`); return era; }
    const banca = (P, j) => jug(P, j).mesa.filter(i => !i.activa);

    /* Pokémon Breeder: cartas de Fase 2 en la mano con su básico listo para evolucionar. */
    const parejas = (P, j) => { const J = jug(P, j); return noEvoluciona(P) ? [] : J.mano.flatMap(i => { const c = P.idx[i.c], m = c.evolucionaDe && P.idx[c.evolucionaDe], a = m && m.evolucionaDe && P.idx[m.evolucionaDe]; return a ? J.mesa.filter(b => (!b.nueva && P.E.turno > 2 || Y.libreDeEvolucionar(P, b)) && !b.como && !N.ditto(P, b) && !llevaEf(b, "no_evoluciona").length && nom(P, b) === a.nombre).map(b => [i, b]) : []; }); };
    const HACER = {
      moneda(P, g, s, ya) { const c = ya ? !!ya[0] : cara(P) || !!g.seguras; if (!ya && Y.puedeRepetir(P, g)) return Y.repite(P, g, s, c ? 1 : 0, c ? 0 : 1); g.caras = c ? 1 : 0; g.cruces = c ? 0 : 1; g.pila.unshift(...((c ? s.si : s.no) || [])); },
      monedas(P, g, s, ya) {
        const n = s.hasta ? 99 : s.por ? Math.min(s.tope || 99, veces(P, g, s.por)) : s.n; let [c, z] = ya || [0, 0]; if (!ya) { for (let k = 0; k < n; k++) if (cara(P) || g.seguras && !s.hasta) c++; else { z++; if (s.hasta) break; } if (n > 0 && Y.puedeRepetir(P, g)) return Y.repite(P, g, s, c, z); } g.caras = c; g.cruces = z; if (s.mas) g.n += c * s.mas;
        const sig = []; if (s.casos) sig.push(...(s.casos["c" + c] || [])); if (s.cada) for (let k = 0; k < Math.min(c, 12); k++) sig.push(...s.cada); g.pila.unshift(...sig);
      },
      mas(P, g, s) { const q = s.n * veces(P, g, s.por); g.n = Math.max(0, g.n + (s.tope ? Math.min(s.tope, q) : q)); }, base(P, g, s) { g.n = s.n; }, doble(P, g) { g.n *= 2; },
      fallar(P, g) { g.n = 0; g.fallo = true; g.pila = g.pila.filter(s => s.sea); g.luego = g.luego.filter(s => s.sea); log(P, "El ataque no hace nada."); }, puro(P, g, s) { if (s.k === "todo") g.puro = true; else { g.r = false; if (s.k !== "r") g.w = false; } },
      pagar(P, g, s) {
        const x = enMesa(P, g.x); if (!x) return; let l; if (s.libre) { l = []; const hay = (x.energias || []).filter(e => da(P, x, e, s.f)); for (let k = 0; k < Math.min(s.tope || 99, hay.length); k++) { const u = elige(P, g, { ops: unicas(hay.filter(e => !l.includes(e))), libre: true, titulo: "Descarta Energías si quieres", mal: true }); if (u === null) break; l.push(hay.find(e => e.uid === u)); } }
        else { l = s.todo ? (x.energias || []).filter(e => da(P, x, e, s.f)) : eligeEnergias(P, g, x, s.n * veces(P, g, s.por), s.f); if (s.salvo_coste) l = l.slice((g.a && g.a.pide && g.a.pide[s.f]) || 0); } g.pagadas = l.length; if (s.falla && l.length < s.n) return HACER.fallar(P, g); soltarEnergias(P, g.j, x, l, s.mano ? "mano" : "cementerio");
      },
      si(P, g, s) { g.pila.unshift(...((cumple(P, g, s.c) ? s.si : s.no) || [])); }, ya() {},
      atrapar_antes(P, g, s) { HACER.atrapar(P, g, s); },
      atrapar(P, g, s) {
        const R = 1 - g.j, y = laActiva(P, R), l = banca(P, R); if (!l.length || y && (intocable(P, g, y) || g.tipo === "ataque" && M.vidaDe(P, R, y) <= 0)) return;
        const i = eligeMesa(P, g, l, s.quien === "rival" ? "Elige quién pasa al frente" : "Elige al nuevo defensor", s.quien === "rival" ? { j: R } : { libre: !!s.libre }); if (i && frente(P, R, i)) g.y = i.uid;
      },
      estado(P, g, s) {
        const i = enMesa(P, s.a === "yo" ? g.x : s.a === "activo" ? (laActiva(P, g.j) || {}).uid : g.y); if (!i || intocable(P, g, i) || ladoDe(P, i) !== g.j && M.vidaDe(P, ladoDe(P, i), i) <= 0) return;
        if (s.elige) { const v = i.est || {}, k = s.s.find(q => q === "paralizado") || s.s[0]; return estado(P, i, k === "veneno" && v.v ? s.s[0] : k); } for (const q of s.s) estado(P, i, q, s.v);
      },
      limpiar(P, g, s) { const i = s.a === "activo" ? laActiva(P, g.j) : enMesa(P, s.a === "rival" ? g.y : g.x); if (!i || N.legendario(P, g, i)) return; if (!s.s) delete i.quema; if (!i.est) return; if (!s.s) delete i.est; else if (s.s.includes(i.est.s)) { i.est = { ...i.est }; delete i.est.s; if (!i.est.v) delete i.est; } },
      danar(P, g, s) {
        const x = enMesa(P, g.x), q = s.n * veces(P, g, s.por); if (s.a === "yo" || s.a === "activo") { const i = s.a === "yo" ? x : laActiva(P, g.j); if (i) { const met = g.tipo === "ataque" ? (i.energias || []).filter(e => N.espec(P, e).especial === "metal").length : 0; herir(P, i, Math.max(0, q - 10 * met)); } return; }
        const l = { banca_rival: () => banca(P, 1 - g.j), banca_propia: () => banca(P, g.j), bancas: () => [...banca(P, 1 - g.j), ...banca(P, g.j)], rivales: () => [...jug(P, 1 - g.j).mesa], todos: () => P.E.js.flatMap(J => J.mesa), rival: () => [enMesa(P, g.y)].filter(Boolean) }[s.a]();
        if (s.moneda) g.cruces = 0; const tira = () => { const c = cara(P); if (!c) g.cruces++; return c; }, y0 = enMesa(P, g.y);
        for (const i of l) if (i !== (s.a === "todos" && s.otros ? x : null) && (!s.f || carta(P, i).faccion === s.f) && (!s.no_f || carta(P, i).faccion !== s.no_f) && (!s.poder || carta(P, i).poderes.length) && (!s.l || s.l.includes(nom(P, i))) && (!s.mismo || y0 && carta(P, i).faccion === carta(P, y0).faccion) && (!s.moneda || tira())) { const m = s.porCada ? s.n * cuenta(P, i, s.porCada === "*" ? "" : s.porCada) : q; if (g.tipo === "ataque" && x) g.h2 = (g.h2 || 0) + golpear(P, x, i, m, { w: false, r: false }); else x && s.wr ? golpear(P, x, i, m, { ataque: false }) : herir(P, i, m); }
      },
      danar_a(P, g, s) {
        const x = enMesa(P, g.x), l = s.propio ? banca(P, g.j) : s.z === "banca" ? banca(P, 1 - g.j) : jug(P, 1 - g.j).mesa, sel = (s.fijos || []).map(u => enMesa(P, u)).filter(Boolean); if (s.por && !veces(P, g, s.por)) return; for (let k = 0; !s.fijos && k < (s.q || 1); k++) { const i = eligeMesa(P, g, l.filter(i => !sel.includes(i)), `Elige a quién dañar${s.q > 1 ? ` (${k + 1} de ${s.q})` : ""}`, { mal: !!s.propio }); if (!i) break; sel.push(i); }
        if (s.monedas && Y.puedeRepetir(P, g)) { g.pila.unshift({ e: "monedas", n: s.monedas }, { e: "danar_a", n: s.n, por: { k: "caras" }, fijos: sel.map(i => i.uid), puro: s.puro }); return; }
        let q = s.n * veces(P, g, s.por); if (s.tope) q = Math.min(q, s.tope); if (s.monedas) { q = 0; for (let k = 0; k < s.monedas; k++) if (cara(P)) q += s.n; } for (const i of sel) if (x && g.tipo === "ataque") golpear(P, x, i, q, { w: false, r: false, puro: !!s.puro }); else x && s.wr ? golpear(P, x, i, q, { ataque: false }) : herir(P, i, q);
      },
      quitar(P, g, s) {
        const R = s.propio ? g.j : 1 - g.j, q = (s.n || 1) * veces(P, g, s.por); if (!q) return; let l = s.z === "elige" ? jug(P, R).mesa.filter(i => (i.energias || []).length && !Y.protegida(P, g, i)) : s.z === "cada" ? jug(P, R).mesa.filter(i => (i.energias || []).length) : [enMesa(P, g.y)].filter(i => i && (i.energias || []).length);
        if (s.z === "elige") l = [eligeMesa(P, g, l, s.propio ? "Elige un Pokémon tuyo con Energías" : "Elige un Pokémon rival con Energías", { mal: !!s.propio })].filter(Boolean); const v = l.filter(i => !intocable(P, g, i) && !Y.protegida(P, g, i) && (g.tipo !== "ataque" || Y.destapar(P, i))).map(i => [i, s.todo ? i.energias : eligeVarias(P, g, i.energias, Math.min(q, i.energias.length), `Energía de ${nom(P, i)} que se ${s.a_mano ? "devuelve" : "descarta"}`)]);
        for (const [i, es] of v) { soltarEnergias(P, R, i, es, s.a_mano ? "mano" : "cementerio"); if (es.length && g.tipo === "ataque" && R !== g.j) recibio(P, i, { q: es.length }); if (es.length) log(P, `${nom(P, i)} pierde ${es.length === 1 ? "una Energía" : es.length + " Energías"}.`); }
      },
      curar(P, g, s) { const i = s.a === "activo" ? laActiva(P, g.j) : enMesa(P, s.a === "rival" ? g.y : g.x); if (!i || N.legendario(P, g, i)) return; const n = s.todo ? i.dano : s.parte ? Math.ceil((g.h || g.h2 || 0) / s.parte / 10) * 10 : s.n * veces(P, g, s.por), q = Math.min(i.dano, n); if (q > 0) { i.dano -= q; ev(P, "cura", { uid: i.uid, n: q }); log(P, `${nom(P, i)} cura ${q}.`); } },
      curar_a(P, g, s) {
        const l = jug(P, s.a === "rival" ? 1 - g.j : g.j).mesa.filter(i => i.dano > 0 && !N.legendario(P, g, i) && (!s.banca || !i.activa) && (!s.f || carta(P, i).faccion === s.f) && (!s.con || nom(P, i).includes(s.con)) && (!s.paga || (i.energias || []).length)); const i = eligeMesa(P, g, l, "Elige a quién curar", { mal: s.a === "rival" }); if (!i) return;
        const q = Math.min(i.dano, s.todo ? i.dano : s.n * veces(P, g, s.por)); i.dano -= q; ev(P, "cura", { uid: i.uid, n: q }); log(P, `${nom(P, i)} cura ${q}.`); if (s.paga) soltarEnergias(P, g.j, i, escoger(P, i, 1)); if (s.sin_energia) soltarEnergias(P, g.j, i, i.energias || []);
      },
      todos_curan(P, g, s) { for (const J of s.a === "todos" ? P.E.js : [jug(P, g.j)]) for (const i of J.mesa) if (i.dano && !N.legendario(P, g, i) && (!s.banca || !i.activa) && (!s.f || carta(P, i).faccion === s.f)) { i.dano = s.todo ? 0 : Math.max(0, i.dano - s.n); ev(P, "cura", { uid: i.uid, n: s.n || 0 }); if (s.sin_energia) soltarEnergias(P, g.j, i, i.energias || []); } },
      efecto(P, g, s) {
        if (s.a === "mios") { for (const i of jug(P, g.j).mesa) if (!N.legendario(P, g, i)) i.efs = [...(i.efs || []), { r: s.r, n: s.n, con: s.con_n || "", hasta: P.E.turno }]; return; }
        const i = s.elige ? eligeMesa(P, g, jug(P, g.j).mesa.filter(i => !s.con || nom(P, i).includes(s.con)), "Elige un Pokémon tuyo") : s.a === "activo" ? laActiva(P, g.j) : enMesa(P, s.a === "rival" ? g.y : g.x); if (!i || intocable(P, g, i) || !Y.destapar(P, i)) return;
        const T = P.E.turno, hasta = { 0: 1e9, 1: T + 1, 2: T + 2, 3: T, 9: 1e9 }[s.dura || 0]; i.efs = [...(i.efs || []), { r: s.r, ...(s.n ? { n: s.n } : {}), ...(s.m ? { m: s.m } : {}), ...(s.con_n ? { con: s.con_n } : {}), ...(s.todo ? { todo: true } : {}), ...(s.r === "no_ataca_a" || s.mientras ? { u: g.x } : {}), ...(s.mientras ? { mientras: true } : {}), ...(s.r === "caras_seguras" ? { u: g.y } : {}), ...(s.r === "sin_ataque" ? { k: g.k, desde: T + 1 } : {}), hasta }]; ev(P, "mejora", { uid: i.uid, n: 0 });
      },
      robar(P, g, s) { const k = s.a === "rival" ? 1 - g.j : g.j; M.robar(P, k, Math.min(s.n * veces(P, g, s.por), jug(P, k).mazo.length)); }, hasta(P, g, s) { M.robar(P, g.j, Math.max(0, Math.min(jug(P, g.j).mazo.length, s.n - jug(P, g.j).mano.length))); },
      cambiar(P, g, s) {
        const x = enMesa(P, g.x), l = s.yo ? [] : banca(P, g.j); if (s.yo) { if (x && !x.activa) frente(P, g.j, x); return; } const i = eligeMesa(P, g, l, "Elige quién pasa al frente", { libre: !!s.libre, ...(s.a === "rival" ? { j: 1 - g.j } : {}) }); if (i) frente(P, g.j, i);
      },
      buscar(P, g, s) {
        const rival = s.z === "basura_rival", k = rival ? 1 - g.j : g.j, J = jug(P, k), z = s.z ? "cementerio" : "mazo", des = s.d === "banca_rival" ? 1 - g.j : g.j; if (s.z && s.d === "mano" && estadio(P) === "torre") { log(P, "Pokémon Tower deja la carta en el descarte."); return; } if (s.z && N.polen(P, g)) { log(P, "Allergic Pollen protege los descartes."); return; } let q = (s.q || 1) * veces(P, g, s.por); if (s.d.startsWith("banca")) q = Math.min(q, M.maxMesa(P) - jug(P, des).mesa.length); if (q <= 0) return;
        const zona = s.arriba ? J.mazo.slice(-s.arriba) : J[z], l = eligeVarias(P, g, zona.filter(casa(P, s.f)), Math.min(q, Math.max(1, zona.filter(casa(P, s.f)).length)), z === "mazo" ? "Elige del mazo" : "Elige del descarte", { libre: z === "mazo" || !!s.libre, mal: s.d === "banca_rival" });
        for (const i of l) { const c = limpia(saca(P, k, z, i.uid)); if (s.d.startsWith("banca")) { M.entrar(P, des, c); if (s.basico) c.basico = true; if (s.dano) c.dano = Math.floor(P.idx[c.c].vida / 20) * 10; if (s.dano10) c.dano = 10; } else if (s.d === "mano") { jug(P, g.j).mano.push(c); ev(P, "robo", { j: g.j, uid: c.uid }); } else J.mazo.push(c); log(P, `${jug(P, g.j).nombre} toma ${P.idx[c.c].nombre}.`); }
        if (s.descarta) { const m = new Set(zona.map(i => i.uid)); for (const i of J.mazo.filter(i => m.has(i.uid))) J.cementerio.push(saca(P, k, "mazo", i.uid)); } else if (z === "mazo" || s.d === "mazo") barajar(P.E, J.mazo);
      },
      devolver(P, g, s) {
        const k = s.a === "rival" || s.a === "banca_rival" ? 1 - g.j : g.j; let i = s.a === "elige" || s.a.startsWith("banca") ? eligeMesa(P, g, jug(P, k).mesa.filter(i => (!s.a.startsWith("banca") || !i.activa) && (!s.con || nom(P, i).includes(s.con)) && (!s.no || nom(P, i) !== s.no) && !N.legendario(P, g, i)), s.a === "banca_rival" ? "Elige un Pokémon de la banca rival" : "Elige un Pokémon tuyo", { libre: !!s.libre }) : s.a === "activo" ? laActiva(P, k) : enMesa(P, s.a === "rival" ? g.y : g.x);
        if (!i || intocable(P, g, i) || M.vidaDe(P, k, i) <= 0) return; if (s.suelta) { M.soltar(P, k, i); delete i.armas; } recoger(P, k, i, s.d, s.solo);
      },
      rival_baraja(P, g) { const y = laActiva(P, 1 - g.j); if (y && !intocable(P, g, y) && jug(P, 1 - g.j).mesa.length > 1 && M.vidaDe(P, 1 - g.j, y) > 0) recoger(P, 1 - g.j, y, "mazo"); },
      salir(P, g) { const x = enMesa(P, g.x), J = jug(P, g.j); if (x) { J.mesa.splice(J.mesa.indexOf(x), 1); M.soltar(P, g.j, x); J.cementerio.push(...M.restos(x)); ev(P, "muere", { uid: x.uid, j: g.j }); } },
      moler(P, g, s) { const k = s.a === "rival" ? 1 - g.j : g.j, q = M.moler(P, k, s.n * veces(P, g, s.por)); if (s.f) g.pagadas = q ? jug(P, k).cementerio.slice(-q).filter(i => P.idx[i.c].tipo === "recurso" && P.idx[i.c].faccion === s.f).length : 0; if (q) log(P, `${jug(P, k).nombre} bota ${q} de su mazo.`); },
      ver_mano(P, g, s) { if (s.ambos) { ev(P, "ver", { j: 1 - g.j, titulo: "Mano de " + jug(P, g.j).nombre, cs: jug(P, g.j).mano.map(i => i.c) }); log(P, `${jug(P, g.j).nombre} enseña su mano.`); } const R = jug(P, 1 - g.j), l = R.mano.filter(casa(P, s.f)); if (!s.quita || !l.length) { ev(P, "ver", { j: g.j, titulo: "Mano de " + R.nombre, cs: R.mano.map(i => i.c) }); log(P, `${jug(P, g.j).nombre} mira la mano de ${R.nombre}.`); return; } const [i] = eligeVarias(P, g, l, 1, "Elige una carta de la mano rival"); if (i) { R.mazo.push(limpia(saca(P, 1 - g.j, "mano", i.uid))); barajar(P.E, R.mazo); log(P, `${P.idx[i.c].nombre} vuelve al mazo de ${R.nombre}.`); } },
      mirar(P, g) {
        const R = jug(P, 1 - g.j), J = jug(P, g.j), l = [[R.mazo, "La primera carta del mazo rival", R.mazo.length - 1], [J.mazo, "La primera carta de tu mazo", J.mazo.length - 1], [R.mano, "Una carta al azar de la mano rival"], [R.premios, "Un premio del rival"], [J.premios, "Un premio tuyo"]].map((x, k) => [x[0], x[1], x[2], -9001 - k]).filter(x => x[0].length);
        const u = elige(P, g, { ops: l.map(x => ({ uid: x[3], c: "?", txt: x[1] })), titulo: "Elige qué mirar" }), x = l.find(x => x[3] === u); if (!x) return; const i = x[0][x[2] ?? Math.floor(azar(P.E) * x[0].length)]; ev(P, "ver", { j: g.j, titulo: x[1], cs: [i.c] }); log(P, `${J.nombre} mira: ${x[1].toLowerCase()}.`);
      },
      tipo(P, g) { const x = enMesa(P, g.x), l = P.E.js.flatMap(J => J.mesa).filter(i => i !== x && carta(P, i).faccion !== "incoloro" && carta(P, i).faccion !== carta(P, x).faccion), i = l.length ? eligeMesa(P, g, l, "Elige de quién copia el tipo") : null; if (i) { x.fac = carta(P, i).faccion; log(P, `${nom(P, x)} pasa a ser del tipo de ${nom(P, i)}.`); } },
      retirar(P, g, s) {
        const j = g.j, x = laActiva(P, j), i = enMesa(P, s.u); if (!Y.destapar(P, x)) return frente(P, j, i); const R0 = 1 - j, n = retirada(P, j), globo = (x.armas || []).find(a => P.idx[a.c].util === "globo"); const paga = !globo && n ? eligeEnergias(P, g, x, n) : []; if (!N.tentar(P, R0, x)) return; if (globo) M.quitar(P, globo.uid); else soltarEnergias(P, j, x, paga);
        if (x.est && x.est.s === "confundido" && !cara(P)) { jug(P, j).retiro = true; log(P, `${nom(P, x)} está confundido y no logra retirarse.`); return; }
        log(P, `${nom(P, x)} se retira.`); frente(P, j, i); const R = jug(P, 1 - j).mesa.filter(o => poder(P, o, "sinkhole")); if (R.length && !cara(P)) herir(P, x, 20);
      },
      ver_mazo(P, g, s) { const K = jug(P, s.a === "rival" ? 1 - g.j : g.j); ev(P, "ver", { j: g.j, titulo: "Próximas cartas de " + K.nombre, cs: K.mazo.slice(-s.n).reverse().map(i => i.c) }); }, barajar(P, g, s) { for (const k of s.a === "ambos" ? [0, 1] : [s.a === "rival" ? 1 - g.j : g.j]) barajar(P.E, jug(P, k).mazo); },
      contador(P, g, s) {
        const k = s.a === "rival" ? 1 - g.j : g.j, m = jug(P, k).mesa, x = enMesa(P, g.x), a = eligeMesa(P, g, m.filter(i => i.dano > 0 && !(s.aqui && i === x) && (!s.con || nom(P, i).includes(s.con))), "Quitar daño a"); if (!a) return; const b = s.aqui ? x : eligeMesa(P, g, m.filter(i => i !== a && (s.a === "rival" || M.vidaDe(P, k, i) > 10)), "Pasarlo a", { mal: s.a !== "rival" }); if (!b || s.a !== "rival" && M.vidaDe(P, k, b) <= 10) return; a.dano = Math.max(0, a.dano - 10); herir(P, b, 10);
      },
      mover(P, g, s) {
        const J = jug(P, g.j), x = enMesa(P, g.x), vale = i => !s.l || s.l.includes(nom(P, i)), hay = i => (i.energias || []).filter(e => da(P, i, e, s.f)); const a = s.desde === "yo" ? x : eligeMesa(P, g, J.mesa.filter(i => hay(i).length && vale(i) && !(s.aqui && i === x) && (!s.con || nom(P, i).includes(s.con))), "Quitar Energía a", { mal: true, libre: !!s.libre }); if (!a || !hay(a).length) return;
        const l = s.todo ? hay(a) : eligeVarias(P, g, hay(a), Math.min(s.q || 1, hay(a).length), "Elige la Energía", { libre: s.q > 1 && !s.fijas }), b = s.aqui ? x : eligeMesa(P, g, J.mesa.filter(i => i !== a && vale(i) && (s.desde !== "yo" || !i.activa) && (!s.con || nom(P, i).includes(s.con))), "Unirla a"); if (!b) { if (s.desde === "yo") soltarEnergias(P, g.j, a, l); return; }
        const q = new Set(l.map(e => e.uid)); a.energias = a.energias.filter(e => !q.has(e.uid)); for (const e of l) unir(P, g.j, b, e); log(P, `Pasa Energía de ${nom(P, a)} a ${nom(P, b)}.`);
      },
      adjuntar(P, g, s) {
        const J = jug(P, g.j), z = { mano: "mano", basura: "cementerio", mazo: "mazo" }[s.z], p = s.para || {}, hay = s.z === "basura" && N.polen(P, g) ? [] : J[z].filter(casa(P, { t: "energia", ...s.f })), l = eligeVarias(P, g, hay, s.por ? veces(P, g, s.por) : s.q || 1, "Elige la Energía", { libre: s.z !== "basura" || s.q > 1 }); let i = enMesa(P, g.x); if (l.length && s.a === "elige") i = eligeMesa(P, g, J.mesa.filter(i => !llevaEf(i, "sin_energia").length && (!p.f || carta(P, i).faccion === p.f) && (!p.con || nom(P, i).includes(p.con)) && (!p.banca || !i.activa)), "Elige a quién unirla");
        if (i) for (const e of l) { unir(P, g.j, i, saca(P, g.j, z, e.uid), s.z === "mano"); log(P, `${J.nombre} une ${P.idx[e.c].nombre} a ${nom(P, i)}.`); g.pila.unshift(...N.alUnir(P, g.j, i, e, s.z === "mano")); } if (z === "mazo") barajar(P.E, J.mazo);
      },
      descartar(P, g, s) {
        const k = s.a === "rival" ? 1 - g.j : g.j, J = jug(P, k), l = J.mano.filter(casa(P, s.f)); const v = s.todo ? l : s.azar ? (barajar(P.E, l), l.slice(0, s.n)) : l.length <= s.n ? l : eligeVarias(P, g, l, s.n, s.mazo ? "Elige qué vuelve al mazo" : "Elige qué descartas", { j: k, mal: true });
        for (const i of [...v]) { saca(P, k, "mano", i.uid); (s.mazo ? J.mazo : J.cementerio).push(limpia(i)); ev(P, "descarta", { uid: i.uid, j: k }); } g.pagadas = v.length; if (s.mazo) barajar(P.E, J.mazo); if (v.length) log(P, `${J.nombre} ${s.mazo ? "devuelve al mazo" : "descarta"} ${v.length === 1 ? "una carta" : v.length + " cartas"}.`);
      },
      mano_a_mazo(P, g, s) { for (const k of s.a === "ambos" ? [g.j, 1 - g.j] : [s.a === "rival" ? 1 - g.j : g.j]) { const J = jug(P, k), n = J.mano.length; J.mazo.push(...J.mano.splice(0).map(limpia)); barajar(P.E, J.mazo); log(P, `${J.nombre} baraja su mano en el mazo.`); if (s.igual) M.robar(P, k, n); } },
      criar(P, g) {
        const J = jug(P, g.j), par = parejas(P, g.j), u = elige(P, g, { ops: unicas(J.mano.filter(i => par.some(p => p[0] === i))), titulo: "Elige la evolución de Fase 2" }); if (u === null) return; const c = J.mano.find(i => i.uid === u), b = eligeMesa(P, g, par.filter(p => p[0] === c).map(p => p[1]), "Elige sobre quién"); if (!b) return;
        const n = limpia(saca(P, g.j, "mano", u)); M.evolucionar(P, g.j, b, n); log(P, `${nom(P, b)} evoluciona a ${nom(P, n)}.`); alJugar(P, g.j, n, g);
      },
      koga(P, g) { jug(P, g.j).koga = P.E.turno; }, sin_poderes(P, g, s) { P.E.sinPoderes = P.E.turno + s.n; }, banca_segura(P, g) { jug(P, g.j).bancaSegura = P.E.turno + 1; },
      sin_estadio(P) { for (const J of P.E.js) for (const o of J.reliquias.filter(o => carta(P, o).estadio)) M.quitar(P, o.uid); },
      sin_cartas(P, g, s) { jug(P, s.a === "yo" ? g.j : 1 - g.j).sinCartas = P.E.turno + (s.n ?? (s.a === "yo" ? 0 : 1)); }, fin_turno(P, g) { g.finTurno = true; },
      evolucionar(P, g, s) {
        const J = jug(P, g.j), i = s.banca ? eligeMesa(P, g, J.mesa.filter(i => !i.activa && J.mazo.some(c => P.idx[c.c].evolucionaDe && P.idx[P.idx[c.c].evolucionaDe].nombre === nom(P, i))), "Elige a quién evolucionar") : enMesa(P, g.x); if (!i) return;
        const [c] = eligeVarias(P, g, J.mazo.filter(casa(P, s.l ? { l: s.l } : { de: nom(P, i) })), 1, "Elige la evolución", { libre: true }); if (c) M.evolucionar(P, g.j, i, limpia(saca(P, g.j, "mazo", c.uid))); barajar(P.E, J.mazo);
      },
      intercambia(P, g) { const x = enMesa(P, g.x), y = enMesa(P, g.y); if (x && y && !intocable(P, g, y)) [x.dano, y.dano] = [y.dano, x.dano]; }, quedan(P, g, s) { const y = enMesa(P, g.y); if (y && !intocable(P, g, y)) { const n = M.vidaDe(P, 1 - g.j, y) - s.n; if (n > 0) herir(P, y, n); } },
    };

    /* --- Reglas y pasos de Gym --- */
    const Y = GY.crear({ M, jug, carta, ev, log, barajar, limpia, laActiva, nom, ladoDe, enMesa, llevaEf, poder, estadio, elige, eligeMesa, eligeVarias, eligeEnergias, unidades, soltarEnergias, saca, casa, hueco, banca, frente, herir, golpear, cara, intocable, recoger, cumple, HACER, plato: (P, i) => N.plato(P, i), jugableCarta: (P, j, i) => jugableCarta(P, j, i) }); Object.assign(HACER, Y.hacer);
    const N = NE.crear({ M, Y, jug, carta, ev, log, barajar, limpia, base, laActiva, nom, ladoDe, enMesa, llevaEf, poder, algun, estadio, elige, eligeMesa, eligeVarias, unidades, cuenta, da, soltarEnergias, unir, saca, casa, hueco, banca, frente, herir, golpear, cara, intocable, recoger, estado, HACER }); Object.assign(HACER, N.hacer);

    /* --- Marcha del guion --- */
    function golpe(P, g) {
      const x = enMesa(P, g.x), y = enMesa(P, g.y); if (!x || !y || g.fallo || !g.n) return;
      g.h = golpear(P, x, y, g.n, { w: g.w !== false, r: g.r !== false, puro: !!g.puro, directo: true, mas: g.mas10, menos: g.menos }); if (g.h > 0 && jug(P, g.j).koga === P.E.turno && /Koga/.test(nom(P, x))) estado(P, y, "veneno"); respuesta(P, g, x, y, g.h);
      if (g.h > 0 && P.poderes && poder(P, y, "bolt") && M.vidaDe(P, 1 - g.j, y) > 0) g.luego.unshift({ e: "escapa" });
      if (g.h > 0 && P.poderes && poder(P, y, "flee") && M.vidaDe(P, 1 - g.j, y) > 0 && banca(P, 1 - g.j).length) g.luego.unshift({ e: "huir" });
    }
    function correr(P) {
      const E = P.E, g = E.guion;
      try {
        for (let v = 0; v < 400 && E.ganador === null; v++) {
          if (!g.pila.length) { if (g.fase === "antes") { g.fase = "luego"; golpe(P, g); g.pila = g.luego; g.luego = []; continue; } if (g.guarda && g.guarda.length) { g.pila = [{ e: "guardia", u: g.guarda[0] }]; g.guarda = g.guarda.slice(1); continue; } const q = N.alCaer(P, g); if (q) { g.pila = [q]; continue; } break; }
          const s = g.pila[0]; if (g.fase === "antes" && (!ANTES.has(s.e) || s.e === "si" && TRAS.has(s.c.k)) && !s.antes) { g.luego.push(s); g.pila.shift(); continue; }
          g.ix = 0; const resto = g.pila.slice(1); g.pila = resto; try { HACER[s.e](P, g, s); } catch (e) { if (e === ESPERA) g.pila = [s, ...resto]; throw e; } g.sels = [];
        }
      } catch (e) { if (e === ESPERA) return; throw e; }
      E.guion = null; M.alTerminar(P, g);
    }
    const nuevo = (P, j, x, y, pasos, o) => ({ j, x, y, n: 0, pila: [...pasos], luego: [], sels: [], ix: 0, fase: "luego", ...o });
    function correrPasos(P, j, x, pasos, o) { const y = laActiva(P, 1 - j); P.E.guion = nuevo(P, j, x ? x.uid : 0, y ? y.uid : 0, pasos, o); correr(P); }
    /* ¿Puede usarse el ataque k? "" o el motivo. */
    function traba(P, j, i, a, k) {
      if (a.x) return "Este ataque aún no se ejecuta"; if (!alcanza(P, i, a)) return "Le falta Energía"; if (i.est && (i.est.s === "dormido" || i.est.s === "paralizado")) return `Está ${ESTADOS[i.est.s].toLowerCase()}`;
      if (P.poderes && carta(P, i).bebe) { const y = laActiva(P, 1 - j); if (y && poder(P, y, "scare")) return "Scare: los bebés no pueden atacar"; } if (llevaEf(i, "no_ataca").length) return "No puede atacar este turno"; if (llevaEf(i, "sin_ataque").some(e => e.k === k && P.E.turno >= e.desde)) return "No puede usar este ataque todavía"; if (llevaEf(i, "no_ataca_a").some(e => e.u === (laActiva(P, 1 - j) || {}).uid)) return "No puede atacar a ese Pokémon";
      const g = { j, x: i.uid, y: (laActiva(P, 1 - j) || {}).uid }; for (const s of pagas(a.pasos)) if (!s.todo && (i.energias || []).filter(e => da(P, i, e, s.f)).length < s.n || s.todo && s.f && !cuenta(P, i, s.f)) return "No tiene la Energía que debe descartar";
      if (a.si && !cumple(P, g, a.si)) return "No cumple la condición del ataque"; if (a.banca && !hueco(P, j)) return "Tu banca está llena"; return "";
    }
    function atacar(P, j, x, a, k) {
      let y = laActiva(P, 1 - j); const E = P.E; x.agotada = true; log(P, `${nom(P, x)} usa ${a.nombre}.`); if (y) ev(P, "ataque", { uid: x.uid, a: y.uid }); const fin = () => M.alTerminar(P, { tipo: "ataque", j });
      if (x.est && x.est.s === "confundido" && !cara(P)) { log(P, `${nom(P, x)} se golpea por la confusión.`); golpear(P, x, x, 20 + (poderCrudo(P, x, "frenzy") ? 30 : 0)); return fin(); }
      if (llevaEf(x, "ciego").length && !cara(P)) { log(P, "El ataque falla."); return fin(); } if (y && carta(P, y).bebe && !cara(P)) { log(P, `${nom(P, y)} esquiva: el ataque falla.`); return fin(); }
      if (P.poderes && poder(P, x, "rebellion")) { const l = [cara(P), cara(P)]; if (!l[0] && !l[1]) { log(P, `${nom(P, x)} se rebela.`); recoger(P, j, x, "mazo"); return fin(); } }
      if (y && y.tapada && !Y.destapar(P, y)) y = null;
      if (P.poderes) for (const o of jug(P, 1 - j).mesa) if (poder(P, o, "transparency") && (o.activa || /"danar/.test(JSON.stringify(a.pasos))) && cara(P)) o.efs = [...(o.efs || []), { r: "escudo", hasta: E.turno }];
      x.ultimo = { n: a.nombre, t: E.turno, a: typeof k === "number" ? `${carta(P, x).id}:${k}` : k }; const previo = y && y.atacado; if (y) y.atacado = { n: a.nombre, t: E.turno }; const seguras = !!y && llevaEf(x, "caras_seguras").some(e => e.con === a.nombre && e.u === y.uid); const dobla = llevaEf(x, "dobla").filter(e => !e.con || e.con === a.nombre), pasos = dobla.some(e => e.todo) ? a.pasos.map(s => s.e === "danar" && s.a === "yo" ? { ...s, n: s.n * 2 } : s) : a.pasos || [], extra = dobla.length ? [{ e: "doble" }] : [], fijo = llevaEf(x, "base_de").find(e => e.con === a.nombre); if (poder(P, x, "final_blow") && M.vidaDe(P, j, x) <= 20 && a.nombre === "Megahorn") extra.push({ e: "doble" }); if (poder(P, x, "hydroelectric") && a.nombre === "Floodlight") extra.push({ e: "mas", n: 10, por: { k: "energia", a: "yo", f: "agua", sobra: true } }); extra.push(...N.extraUnown(P, j, x, a));
      E.guion = nuevo(P, j, x.uid, y ? y.uid : 0, [...Y.antesDe(P, j, x, y), ...pasos, ...extra, ...Y.despuesDe(P, j, x)], { tipo: "ataque", fase: "antes", n: fijo ? fijo.n : a.dano, a: { coste: a.coste, pide: a.pide || {} }, k, ...(seguras ? { seguras } : {}), ...(previo ? { previo } : {}) }); correr(P);
    }

    /* --- Cartas y poderes --- */
    function sirve(P, j, i, s) {
      if (Y.sirve[s.e]) return Y.sirve[s.e](P, j, i, s); if (N.sirve[s.e]) return N.sirve[s.e](P, j, i, s); const esC = J0 => { const q = laActiva(P, J0); return !carta(P, i).poderes.length && N.legendario(P, { tipo: "carta" }, q); }; if (s.e === "atrapar" && esC(1 - j) || (s.e === "cambiar" && !s.yo || s.e === "limpiar" || s.e === "curar" && s.a === "activo" || s.e === "efecto" && s.a === "activo") && esC(j)) return false;
      const J = jug(P, j), R = jug(P, 1 - j), n = J.mano.length - (J.mano.includes(i) ? 1 : 0), con = q => !s.con || nom(P, q).includes(s.con), toca = q => !!carta(P, i).poderes.length || !N.legendario(P, { tipo: "carta" }, q);
      switch (s.e) {
        case "pagar_mano": case "descartar": return s.a === "rival" || s.todo || s.despues || J.mano.filter(casa(P, s.f)).filter(q => q !== i).length >= s.n; case "atrapar": return R.mesa.length > 1; case "cambiar": return s.yo ? !i.activa : J.mesa.length > 1;
        case "quitar": return (s.propio ? J : R).mesa.some(q => (s.z === "elige" || s.z === "cada" || q.activa) && (q.energias || []).length && toca(q) && (s.propio || !Y.protegida(P, { j, tipo: "carta" }, q))); case "curar_a": return J.mesa.some(q => q.dano > 0 && con(q) && toca(q) && (!s.paga || (q.energias || []).length)); case "todos_curan": return (s.a === "todos" ? P.E.js : [J]).some(K => K.mesa.some(q => q.dano > 0));
        case "tipo": return P.E.js.some(K => K.mesa.some(q => q !== i && carta(P, q).faccion !== "incoloro" && carta(P, q).faccion !== carta(P, i).faccion)); case "curar": { const q = s.a === "activo" ? laActiva(P, j) : i; return !!q && q.dano > 0; } case "limpiar": { const q = laActiva(P, j); return !!(q && q.est); } case "efecto": return !s.elige || J.mesa.some(con);
        case "buscar": { const d = s.d === "banca_rival" ? 1 - j : j; if (s.d.startsWith("banca") && !hueco(P, d)) return false; return s.z ? (s.z === "basura_rival" ? R : J).cementerio.some(casa(P, s.f)) : J.mazo.length > 0; }
        case "devolver": return s.a === "banca" ? J.mesa.length > 1 : J.mesa.some(con); case "contador": { const m = (s.a === "rival" ? R : J).mesa; return m.length > 1 && m.some(q => q.dano > 0 && q !== (s.aqui ? i : null) && con(q)) && (!s.aqui || M.vidaDe(P, j, i) > 10); }
        case "mover": return J.mesa.length > 1 && J.mesa.some(q => q !== (s.aqui ? i : null) && (!s.l || s.l.includes(nom(P, q))) && con(q) && (q.energias || []).some(e => da(P, q, e, s.f))) && (!s.con || J.mesa.filter(con).length > 1) && (!s.l || J.mesa.filter(q => s.l.includes(nom(P, q))).length > 1);
        case "adjuntar": { const z = { mano: "mano", basura: "cementerio", mazo: "mazo" }[s.z], p = s.para || {}; return J.mesa.some(q => (!p.f || carta(P, q).faccion === p.f) && (!p.con || nom(P, q).includes(p.con))) && (s.z === "mazo" ? J.mazo.length > 0 : J[z].some(casa(P, { t: "energia", ...s.f }))); }
        case "criar": return parejas(P, j).length > 0; case "robar": return s.a === "rival" || J.mazo.length > 0; case "hasta": return n < s.n; case "si": return s.obliga ? cumple(P, { j, x: i.uid, y: (laActiva(P, 1 - j) || {}).uid }, s.c) : true;
      } return true;
    }
    function jugableCarta(P, j, i) {
      const c = carta(P, i), J = jug(P, j); if (c.x || c.pendiente && !c.pasos.length && !c.estadio && !c.util) return "Esta carta aún no se ejecuta"; if (J.sinCartas >= P.E.turno) return "No puedes jugar Entrenadores este turno"; const imp = Y.impide(P, j, i, c); if (imp) return imp; if (P.poderes && P.E.js.some((_, k) => algun(P, k, "hay_fever"))) return "Hay Fever impide jugar Entrenadores";
      if (c.maxMano !== undefined && J.mano.filter(q => q.uid !== i.uid).length > c.maxMano) return `Solo con ${c.maxMano} cartas o menos en la mano`; const no = c.pasos.find(s => s.obliga !== false && !sirve(P, j, i, s)); return no ? "Ahora no tendría efecto" : "";
    }
    /* Poderes que se activan; los de un Estadio los usa quien juega. */
    function activables(P, i) {
      const E = P.E, j = E.activo, b = P.E.js[0].mesa.includes(i) || P.E.js[0].reliquias.includes(i) ? 0 : 1, est = P.E.js[b].reliquias.includes(i); if (E.pendiente || E.ganador !== null || M.fase(P).tipo !== "principal" || !est && b !== j) return [];
      return carta(P, i).poderes.map((p, k) => ({ p, k })).filter(({ p }) => p.activo && !(p.veces !== "libre" && (i.usos || {})[j] === E.turno) && (est || poder(P, i, p.k)) && !(p.no_nuevo && i.nueva) && (!p.si || cumple(P, { j, x: i.uid, y: (laActiva(P, 1 - j) || {}).uid }, p.si)) && p.pasos.every(s => s.e === "moneda" ? !(s.si || []).length || s.si.some(q => sirve(P, j, i, q)) || (s.no || []).length : sirve(P, j, i, s)));
    }
    function activar(P, j, i, k) { const p = carta(P, i).poderes[k]; i.usos = { ...(i.usos || {}), [j]: P.E.turno }; log(P, `${jug(P, j).nombre} usa ${p.nombre}.`); correrPasos(P, j, i, p.pasos, { tipo: P.E.js.some(J => J.reliquias.includes(i)) ? "estadio" : "poder" }); }
    function alJugar(P, j, i, g) { const p = carta(P, i).poderes.find(p => p.alJugar); if (!p || !poder(P, i, p.k)) return false; log(P, `${nom(P, i)}: ${p.nombre}.`); if (g) { g.x = i.uid; g.pila.unshift(...p.pasos); return true; } correrPasos(P, j, i, p.pasos, { tipo: "poder" }); return true; }

    /* Entre turnos: veneno, sueño, parálisis, bayas. */
    function entreTurnos(P) {
      const E = P.E; Y.entreTurnos(P);
      for (const [j, J] of E.js.entries()) for (const i of J.mesa) {
        if (i.est) { const e = i.est = { ...i.est }; if (e.v) { herir(P, i, e.v); log(P, `${nom(P, i)} sufre ${e.v} por el veneno.`); } if (e.s === "dormido" && [cara(P), ...(P.poderes && E.js.some((_, k) => algun(P, k, "deep_sleep")) ? [cara(P)] : [])].every(Boolean)) { delete e.s; log(P, `${nom(P, i)} despierta.`); } else if (e.s === "paralizado" && j === E.activo && e.t < E.turno) delete e.s; if (!e.s && !e.v) delete i.est; }
        if (i.quema && !cara(P)) { herir(P, i, 20); log(P, `La quemadura daña a ${nom(P, i)}.`); }
        if (i.char && !cara(P)) { herir(P, i, 20); log(P, `La marca Char quema a ${nom(P, i)}.`); }
        for (const e of (i.energias || []).slice()) { const c = N.espec(P, e); if (c.especial === "oscuridad" && carta(P, i).faccion !== "oscuridad" && !/Dark/.test(nom(P, i))) herir(P, i, 10); if (c.fugaz && j === E.activo) soltarEnergias(P, j, i, [e]); }
        for (const a of (i.armas || []).slice()) { const u = P.idx[a.c].util, n = u === "baya20" ? 20 : u === "baya40" ? 40 : 0; if (n && i.dano >= n) { i.dano -= n; ev(P, "cura", { uid: i.uid, n }); M.quitar(P, a.uid); } else if (u === "baya_estados" && i.est) { delete i.est; M.quitar(P, a.uid); } }
      }
    }
    const vidaExtra = (P, i) => (poder(P, i, "gaseous_form") ? 10 * cuenta(P, i, "psiquico") : 0) + (estadio(P) === "oscuros_vida" && /Dark/.test(nom(P, i)) ? 20 : 0) + llevaEf(i, "crecido").reduce((a, e) => Math.max(a, e.n - carta(P, i).vida), 0);
    const noEvoluciona = P => P.poderes && P.E.js.some((_, k) => algun(P, k, "prehistoric_power"));
    const guardia = (P, j) => { const y = P.poderes && laActiva(P, 1 - j); return !!y && !!poder(P, y, "guard"); };
    function puedeRetirar(P, j) { const x = laActiva(P, j); return !!x && !(x.est && (x.est.s === "dormido" || x.est.s === "paralizado")) && !N.vigente(P, x, "no_retira") && !N.vigente(P, x, "amarrado") && !guardia(P, j) && todas(P, x).length >= retirada(P, j); }
    const retirar = (P, j, i) => correrPasos(P, j, laActiva(P, j), [{ e: "retirar", u: i.uid }], { tipo: "retirar" });
    const recibe = (P, i, c) => c.tipo === "recurso" && llevaEf(i, "sin_energia").length ? false : !c.soloEn || c.soloEn.some(n => nom(P, i).includes(n));
    /* Una carta de Entrenador que se queda unida: a quién puede unirse. Las de Gym no ocupan el lugar de la herramienta. */
    const porta = (P, i, c) => recibe(P, i, c) && !i.tapada && !N.legendario(P, { tipo: "carta" }, i) && (!c.soloActivo || i.activa) && (GY.AJENAS.has(c.util) ? !(i.armas || []).some(a => P.idx[a.c].util === c.util) : !(i.armas || []).some(a => !GY.AJENAS.has(P.idx[a.c].util)));
    return { gym: Y, neo: N, todas, porta, recoger, recibe, manoAbierta: (P, j) => !!algun(P, 1 - j, "clairvoyance"), atacar, traba, correr, correrPasos, jugableCarta, activables, activar, alJugar, entreTurnos, vidaExtra, noEvoluciona, puedeRetirar, retirar, retirada, unir, estadio, aBanca, cuenta, poder, herir, soltarEnergias };
  }
  const api = { ESTADOS, limpiar, texto, textoAtaque, esperado, usaAzar, crear };
  g.Pasos = api; if (typeof module === "object") module.exports = api;
})(globalThis);
