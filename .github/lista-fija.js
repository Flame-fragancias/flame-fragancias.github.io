// Arma la lista fija del catálogo (nombre, tamaño, marca y precio) y las páginas de perfumes/ con los mismos datos de index.html.
// Correr después de cambiar precios, stock, tamaños o perfumes:  node .github/lista-fija.js
// Con --revisar no cambia nada: solo avisa si la lista quedó vieja.
const fs = require("fs"), path = require("path"), vm = require("vm");
const paginas = require("./paginas.js");
const INI = "<!-- LISTA FIJA: la arma .github/lista-fija.js con los datos de más abajo. No editar a mano. -->", FIN = "<!-- FIN LISTA FIJA -->";
function dato(html, nombre) {
  const m = html.match(new RegExp(`(?:const|let|var) ${nombre} = ([\\[{][\\s\\S]*?[\\]}]);`));
  if (!m) throw new Error("No encuentro " + nombre + " en index.html");
  return vm.runInNewContext("(" + m[1] + ")");
}
function armar(html) {
  const perfumes = dato(html, "perfumes"), sinStock = dato(html, "sinStock"), especiales = dato(html, "PRECIOS_BF"), tamanos = dato(html, "TAMANOS");
  const m = html.match(/PRECIOS_NAV_ON = (true|false), NAV_EXCLUIR = (\[.*?\]);/);
  if (!m) throw new Error("No encuentro PRECIOS_NAV_ON en index.html");
  const excluir = vm.runInNewContext(m[2]), esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const precio = (p) => m[1] === "true" && !excluir.includes(p.nombre) && especiales[p.nombre] < p.precio ? especiales[p.nombre] : p.precio;
  const ml = (n) => (n.match(/(\d+) ml/) || [])[1] || Object.keys(tamanos).find((k) => tamanos[k].includes(n));
  const nombre = (n) => n.replace(/\s*\d+ ml(, )?/, "").replace(/\(\)/, "").trim() + (ml(n) ? ` ${ml(n)} ml` : "");
  const pesos = (n) => "$" + String(n).replace(/\B(?=(\d{3})+$)/g, ".");
  const con = paginas.conPagina(html), link = (p) => { const id = paginas.slug(p.nombre), n = esc(nombre(p.nombre)); return con.has(id) ? `<a href="perfumes/${id}/">${n}</a>` : n; };
  const filas = perfumes.filter((p) => !sinStock.includes(p.nombre)).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
    .map((p) => `            <li><b>${link(p)}</b><span>${esc(p.marca)}, ${pesos(precio(p))} de contado</span></li>`);
  const i = html.indexOf(INI), f = html.indexOf(FIN);
  if (i < 0 || f < i) throw new Error("Faltan las marcas de la lista fija en index.html");
  return html.slice(0, i) + INI + '\n          <ul class="lista-fija">\n' + filas.join("\n") + "\n          </ul>\n          " + html.slice(f);
}
module.exports = armar;
if (require.main === module) {
  const archivo = process.argv.slice(2).find((a) => !a.startsWith("--")) || path.join(__dirname, "..", "index.html");
  const html = fs.readFileSync(archivo, "utf8"), nuevo = armar(html);
  const revisar = process.argv.includes("--revisar"), enRepo = path.resolve(archivo) === path.join(__dirname, "..", "index.html");
  if (html === nuevo) console.log("La lista fija ya está al día.");
  else if (revisar) { console.log("La lista fija quedó vieja: corré node .github/lista-fija.js"); process.exit(1); }
  else { fs.writeFileSync(archivo, nuevo); console.log("Lista fija actualizada."); }
  if (enRepo && !revisar) paginas.escribir(nuevo);
}
