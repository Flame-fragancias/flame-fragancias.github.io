// Revisa index.html antes de que la web quede rota: errores de código y fotos que faltan.
const fs = require("fs"), path = require("path"), vm = require("vm");
const raiz = process.argv[2] || ".";
const html = fs.readFileSync(path.join(raiz, "index.html"), "utf8");
let errores = [];
const todos = [...html.matchAll(/<script((?![^>]*\bsrc=)[^>]*)>([\s\S]*?)<\/script>/g)];
const bloques = todos.filter(m => !/json/.test(m[1])).map(m => m[2]);
todos.filter(m => /json/.test(m[1])).forEach(m => { try { JSON.parse(m[2]); } catch (e) { errores.push("Los datos para Google tienen un error: " + e.message); } });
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
const slug = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const sinFoto = nombres.filter(n => !fs.existsSync(path.join(raiz, "fotos", slug(n) + ".webp")));
if (sinFoto.length) errores.push("Perfumes sin foto en la carpeta fotos: " + sinFoto.join(", "));
try { if (require("./lista-fija.js")(html) !== html) errores.push("La lista fija del catálogo quedó vieja. Corré: node .github/lista-fija.js"); }
catch (e) { errores.push("Lista fija: " + e.message); }
try {
  const { viejas } = require("./paginas.js"), v = viejas(html);
  if (v.length) errores.push(`${v.length} páginas de perfumes quedaron viejas (${v.slice(0, 3).join(", ")}). Corré: node .github/lista-fija.js`);
} catch (e) { errores.push("Páginas de perfumes: " + e.message); }
if (errores.length) { console.log("La web tiene problemas:\n- " + errores.join("\n- ")); process.exit(1); }
console.log(`Todo bien: ${bloques.length} bloques de código sin errores y ${nombres.length} perfumes.`);
