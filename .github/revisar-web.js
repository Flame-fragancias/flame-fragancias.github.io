// Revisa index.html antes de que la web quede rota: errores de código y fotos que faltan.
const fs = require("fs"), path = require("path"), vm = require("vm");
const raiz = process.argv[2] || ".";
const html = fs.readFileSync(path.join(raiz, "index.html"), "utf8");
let errores = [];
const bloques = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
bloques.forEach((js, i) => {
  try { new vm.Script(js, { filename: `bloque-${i + 1}.js` }); }
  catch (e) {
    const linea = (e.stack.match(/bloque-\d+\.js:(\d+)/) || [])[1];
    const texto = linea ? js.split("\n")[linea - 1].trim() : "";
    errores.push(`Error de código en el bloque ${i + 1}: ${e.message}${texto ? `\n   Línea: ${texto}` : ""}`);
  }
});
const nombres = [...html.matchAll(/nombre:\s*"([^"]+)"/g)].map(m => m[1]);
const repetidos = nombres.filter((n, i) => nombres.indexOf(n) !== i);
if (repetidos.length) errores.push("Perfumes repetidos: " + [...new Set(repetidos)].join(", "));
if (errores.length) { console.log("La web tiene problemas:\n- " + errores.join("\n- ")); process.exit(1); }
console.log(`Todo bien: ${bloques.length} bloques de código sin errores y ${nombres.length} perfumes.`);
