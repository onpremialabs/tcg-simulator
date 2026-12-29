"use strict";
/* Reparte las cartas y sus imágenes en una carpeta por edición, dentro de web/creador/cartas. */
const fs = require("fs"), path = require("path");
const base = path.join(__dirname, "../web/creador/cartas"), EDICIONES = require(path.join(base, "indice.js"));

/* codigo(carta) da la edición; fotos es { "<código>__<grupo>/<carta>": "data:…" }; global es la lista de la web. */
function escribir(juego, cartas, codigo, fotos, global, cabecera) {
  const porEdicion = new Map(), grupos = {}; let peso = 0;
  for (const c of cartas) { const k = codigo(c); if (!EDICIONES[k]) throw new Error("edición desconocida: " + k); if (!porEdicion.has(k)) porEdicion.set(k, []); porEdicion.get(k).push(c); }
  for (const [k, u] of Object.entries(fotos)) (grupos[k.split("/")[0]] ||= {})[k] = u;
  for (const [k, l] of porEdicion) {
    const dir = path.join(base, EDICIONES[k]); fs.mkdirSync(dir, { recursive: true });
    for (const f of fs.readdirSync(dir)) if (/^imagenes_.*\.js$/.test(f) && !grupos[`${k}__${f.slice(9, -3)}`]) fs.unlinkSync(path.join(dir, f));
    fs.writeFileSync(path.join(dir, "cartas.js"), `"use strict";\n${cabecera}\n(function (g) { const d = [\n${l.map(c => JSON.stringify(c)).join(",\n")}\n]; ${global}.push(...d); if (typeof module === "object") module.exports = d; })(globalThis);\n`);
  }
  for (const [a, o] of Object.entries(grupos)) {
    const [k, grupo] = a.split("__"), s = `(globalThis.Galeria ||= {}),Object.assign(Galeria,${JSON.stringify(o)});\n`; peso += s.length;
    fs.writeFileSync(path.join(base, EDICIONES[k], `imagenes_${grupo}.js`), s);
  }
  /* En Node se cargan todas de una vez, en el orden de las ediciones. */
  const orden = [...porEdicion.keys()].map(k => path.basename(EDICIONES[k]));
  fs.writeFileSync(path.join(base, juego, "todas.js"), `"use strict";\n/* Generado: todas las ediciones en orden, para Node. La web carga cada cartas.js desde index.html. */\nmodule.exports = [${orden.map(c => `...require("./${c}/cartas.js")`).join(", ")}];\n`);
  return { archivos: Object.keys(grupos).length, peso, ediciones: orden };
}
module.exports = { escribir, EDICIONES, base };
