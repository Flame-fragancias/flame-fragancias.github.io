// Arma una página por perfume en perfumes/, la lista perfumes/index.html y el sitemap, con los mismos datos de index.html
// (precio, stock, tamaño) más los textos de .github/fichas.json. No hace falta correrlo aparte: lo corre lista-fija.js.
// Perfume nuevo sin ficha: no tiene página hasta que se le escriba una en fichas.json. Sin stock: si ya tenía página, queda y avisa.
const fs = require("fs"), path = require("path"), vm = require("vm");
const WEB = "https://flame-fragancias.github.io/", raiz = path.join(__dirname, "..");
const FICHAS = require("./fichas.json"), COLORES = require("./colores-notas.json");
const norm = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const slug = (t) => norm(t).replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const plata = (n) => "$" + String(n).replace(/\B(?=(\d{3})+$)/g, ".");
const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);

function catalogo(html) {
  const dato = (n) => { const m = html.match(new RegExp(`(?:const|let|var) ${n} = ([\\[{][\\s\\S]*?[\\]}]);`)); if (!m) throw new Error("No encuentro " + n + " en index.html"); return vm.runInNewContext("(" + m[1] + ")"); };
  const perfumes = dato("perfumes"), sinStock = dato("sinStock"), especiales = dato("PRECIOS_BF"), tamanos = dato("TAMANOS"), para = dato("PARA"), arabes = dato("MARCAS_ARABES");
  const nav = html.match(/PRECIOS_NAV_ON = (true|false), NAV_EXCLUIR = (\[.*?\]);/), excluir = vm.runInNewContext(nav[2]);
  const cuotas = html.match(/const CUOTAS = "([^"]+)"/)[1], wsp = html.match(/const WHATSAPP = "(\d+)"/)[1];
  const lista = perfumes.map((p) => {
    const n = p.nombre, ml = Number((n.match(/(\d+) ml/) || [])[1] || Object.keys(tamanos).find((k) => tamanos[k].includes(n))) || null;
    const oferta = nav[1] === "true" && !excluir.includes(n) && especiales[n] < p.precio ? especiales[n] : null;
    const corto = n.replace(/\s*\d+ ml(, )?/, "").replace(/\(\)/, "").trim(), f = FICHAS[slug(n)] || null;
    const marca = p.marca.replace(/ \((.*)\)$/, ""), base = (f && f.alias) || corto.replace(/ \((Clásico|EDP|unisex|YSL Y)\)/i, "").replace(/\((.*)\)/, "$1");
    const conc = (corto.match(/\b(EDP|EDT)\b/) || [])[1];
    let largo = norm(marca).split(" ").some((x) => x.length > 3 && x !== "gabbana" && norm(base).split(" ").includes(x)) ? base : `${marca} ${base}`;
    if (conc && !/\b(EDP|EDT)\b|Eau de/i.test(largo)) largo += " " + conc;
    return { id: slug(n), nombre: n, corto, largo, marca, ml, precio: oferta || p.precio, antes: oferta ? p.precio : null, out: sinStock.includes(n), ficha: f,
      origen: arabes.includes(p.marca) ? "Árabe" : p.categoria === "Nicho" ? "Nicho" : "Diseñador", para: para[n] || (p.categoria === "Femenino" ? "Ella" : "Él") };
  });
  return { lista, cuotas, wsp };
}
const rotulo = (p) => p.corto + (p.ml ? ` ${p.ml} ml` : "");
const url = (p) => WEB + "perfumes/" + p.id + "/";
const luz = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
// Los tonos medios se aclaran apenas, para que el nombre de la nota se lea bien encima.
const colorDe = (n) => { let h = COLORES[norm(n)] || "#E7E2DB"; while (luz(h) > .183 && luz(h) < .226) h = "#" + [1, 3, 5].map((i) => Math.min(255, parseInt(h.slice(i, i + 2), 16) + 4).toString(16).padStart(2, "0")).join(""); return h; };
const oscuro = (h) => luz(h) <= .183;

// Color de fondo: el más vivo entre las notas que nombra la frase del perfume.
function tonoDe(f) {
  const viva = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return Math.max(r, g, b) - Math.min(r, g, b); };
  const frase = norm(f.frase), todas = Object.values(f.notas).flat(), nombradas = todas.filter((n) => frase.includes(norm(n)) && !["bergamota", "vainilla", "vainilla bourbon"].includes(n));
  return (nombradas.length ? nombradas : todas).map(colorDe).sort((a, b) => viva(b) - viva(a))[0];
}
const LLAMA = '<svg viewBox="0 0 18 24" aria-hidden="true"><path d="M9 1c2.2 4 6.8 6.6 6.8 12.2A6.8 6.8 0 0 1 2.2 13.2c0-3.3 1.9-5 2.8-7.2.8 2 2 2.9 2.9 2.9C7.3 6.4 7.8 3.6 9 1Z" fill="#FF7A2F"/><path d="M9 12.5c1 1.7 2.6 2.6 2.6 4.7a2.6 2.6 0 0 1-5.2 0c0-1.3.7-1.9 1.1-2.8.3.8.8 1.1 1.1 1.1-.2-1-.1-2 .4-3Z" fill="#fff"/></svg>';
function marco({ titulo, desc, canon, img, datos, cuerpo, base, ver, clase = "", robots = "" }) {
  return `<!doctype html>
<html lang="es-AR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://tracker.metricool.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://tracker.metricool.com; font-src 'self'; connect-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta name="theme-color" content="#1B1A22">
  <meta name="color-scheme" content="only light">${robots}
  <title>${esc(titulo)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${canon}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="FLAME Fragancias">
  <meta property="og:locale" content="es_AR">
  <meta property="og:title" content="${esc(titulo)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${canon}">
  <meta property="og:image" content="${img}">
  <link rel="icon" type="image/svg+xml" href="${base}icono.svg">
  <link rel="icon" type="image/png" sizes="48x48" href="${base}icono-48.png">
  <link rel="apple-touch-icon" href="${base}icono-180.png">
  <link rel="preload" href="${base}fuentes/bricolage.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${base}perfumes/pagina.css?v=${ver}">
  <script type="application/ld+json">${JSON.stringify(datos).replace(/</g, "\\u003c")}</script>
</head>
<body${clase}>
  <div class="topbar"><strong>3 cuotas con interés con tarjeta.</strong> Envío gratis en CABA y GBA.</div>
  <header class="header"><div class="wrap header-in">
    <a class="logo" href="${base}" aria-label="FLAME Fragancias, inicio">${LLAMA}FLAME</a>
    <a class="pill" href="${base}perfumes/">Todos los perfumes</a>
  </div></header>
${cuerpo}
  <footer class="footer"><div class="wrap">
    <p class="footer-big">El arte de<br>dejar huella</p>
    <nav aria-label="Redes y contacto"><a href="${base}">Inicio</a><a href="https://www.instagram.com/flame.fragancias" target="_blank" rel="noopener noreferrer">Instagram</a><a href="https://www.tiktok.com/@flame.fragancias" target="_blank" rel="noopener noreferrer">TikTok</a></nav>
    <small>Precios de contado en pesos argentinos, por transferencia o Mercado Pago. En 3 cuotas con interés el total es más alto. Las imágenes son de referencia.</small>
  </div></footer>
  <script src="${base}perfumes/pagina.js?v=${ver}" defer></script>
</body>
</html>
`;
}
const migas = (items) => ({ "@type": "BreadcrumbList", itemListElement: items.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) });
const PASOS = [["salida", "Al ponértelo"], ["corazon", "Después de un rato"], ["fondo", "Lo que queda"]];

function pagina(p, c, porId, ver) {
  const f = p.ficha, base = "../../", wa = (m) => esc(`https://wa.me/${c.wsp}?text=${encodeURIComponent(m)}`);
  const pedir = p.out ? wa(`Hola! Quiero que me avisen cuando vuelva el ${rotulo(p)} (${p.marca}). Lo vi en la web.`)
    : wa(`Hola FLAME! Quiero el ${rotulo(p)} (${p.marca}), ${plata(p.precio)} de contado. Lo vi en la web. ¿Tienen stock?`);
  const tono = tonoDe(f), foto = `${base}fotos/${p.id}.webp`;
  const oracion = f.texto.match(/^.*?[.!?](?= |$)/)[0];
  const otros = f.comparar.map(([id, t]) => [porId.get(id), t]).filter(([o]) => o);
  const nombreLargo = p.largo + (p.ml ? ` ${p.ml} ml` : "");
  const datos = { "@context": "https://schema.org", "@graph": [
    { "@type": "Product", name: nombreLargo, image: [WEB + "fotos/" + p.id + ".webp"], description: `${f.frase}. ${f.texto}`, sku: p.id, category: "Perfumes", brand: { "@type": "Brand", name: p.marca }, ...(p.ml ? { size: `${p.ml} ml` } : {}),
      offers: { "@type": "Offer", url: url(p), price: p.precio, priceCurrency: "ARS", availability: "https://schema.org/" + (p.out ? "OutOfStock" : "InStock"), itemCondition: "https://schema.org/NewCondition", seller: { "@type": "OnlineStore", name: "FLAME Fragancias", url: WEB } } },
    migas([["Perfumes", WEB + "perfumes/"], [p.marca, WEB + "perfumes/#" + slug(p.marca)], [p.corto, url(p)]]) ] };
  const cuerpo = `  <main>
    <article>
      <div class="hero" style="--t:${tono}"><div class="wrap hero-in">
        <nav class="migas" aria-label="Dónde estás"><a href="${base}perfumes/">Perfumes</a><a href="${base}perfumes/#${slug(p.marca)}">${esc(p.marca)}</a></nav>
        <img class="foto${p.out ? " gris" : ""}" src="${foto}" alt="Frasco de ${esc(p.largo)}" width="800" height="800" fetchpriority="high">
        <div class="ficha">
          <h1>${esc(p.corto)}<span>${[norm(p.corto).includes(norm(p.marca)) ? "" : esc(p.marca), p.ml ? `${p.ml}\u00a0ml` : ""].filter(Boolean).join(", ")}</span></h1>
          <p class="frase">${esc(f.frase)}</p>
          ${p.out ? `<p class="precio sin">Sin stock por ahora</p>
          <div class="acc"><a class="btn brasa" data-clic="pagina-avisame-${p.id}" href="${pedir}" target="_blank" rel="noopener noreferrer">Avisame cuando vuelva</a></div>`
          : `<p class="precio">${p.antes ? `<s>${plata(p.antes)}</s> ` : ""}${plata(p.precio)} <small>de contado</small></p>
          <p class="cuo">o en <b>${esc(c.cuotas)}</b> con tarjeta</p>
          <div class="acc"><a class="btn brasa" data-clic="pagina-pedir-${p.id}" href="${pedir}" target="_blank" rel="noopener noreferrer">Pedir por WhatsApp</a><button class="btn borde" type="button" data-sumar="${p.id}">Sumar a mi pedido</button></div>
          <p class="nota">Envío gratis en CABA y GBA. Viene en caja cerrada.</p>`}
        </div>
      </div></div>

      <section class="wrap sec" aria-labelledby="huele"><h2 id="huele">Cómo huele</h2>
        <p class="texto">${esc(f.texto)}</p>
        <div class="notas">${PASOS.filter(([k]) => f.notas[k]).map(([k, t]) => `
          <div><h3>${t}</h3><ul>${f.notas[k].map((n) => { const h = colorDe(n); return `<li${oscuro(h) ? ' class="osc"' : ""} style="--c:${h}">${esc(mayus(n))}</li>`; }).join("")}</ul></div>`).join("")}
        </div>
      </section>

      <section class="wrap sec dos">
        <div><h2>Cuándo va</h2><p class="texto">${esc(f.cuando)}</p></div>
        <dl class="datos">
          <div><dt>Para</dt><dd>${p.para === "Unisex" ? "Él y ella" : p.para}</dd></div>${p.ml ? `
          <div><dt>Tamaño</dt><dd>${p.ml} ml</dd></div>` : ""}${f.anio ? `
          <div><dt>Salió en</dt><dd>${f.anio}</dd></div>` : ""}${f.perfumista ? `
          <div><dt>Lo creó</dt><dd>${esc(f.perfumista)}</dd></div>` : ""}${f.otro ? `
          <div><dt>También se llama</dt><dd>${esc(f.otro)}</dd></div>` : ""}
        </dl>
      </section>

      <section class="wrap sec" aria-labelledby="otros"><h2 id="otros">¿Este u otro?</h2>
        <ul class="otros">${otros.map(([o, t]) => { const con = o.ficha && c.conPagina.has(o.id), a = con ? `<a href="../${o.id}/">` : "", z = con ? "</a>" : ""; return `
          <li>${a}<img src="${base}fotos/${o.id}.webp" alt="" width="800" height="800" loading="lazy"><span><b>${esc(o.corto)}</b><span>${esc(t)}</span><small>${o.out ? "Sin stock por ahora" : plata(o.precio) + " de contado"}</small></span>${z}</li>`; }).join("")}
        </ul>
      </section>

      <section class="wrap sec" aria-labelledby="comprar"><h2 id="comprar">Cómo lo comprás</h2>
        <dl class="filas">
          <div><dt>Pedido</dt><dd>Por WhatsApp. Confirmamos el stock antes de que pagues.</dd></div>
          <div><dt>Pago</dt><dd>De contado, por transferencia o Mercado Pago. O en ${esc(c.cuotas)}: el total es más alto y ves el valor de cada cuota antes de confirmar.</dd></div>
          <div><dt>CABA y GBA</dt><dd>Envío gratis, en menos de 2 días. Si pedís antes de las 13 h, llega el mismo día. Pilar, Escobar y La Plata, consultanos.</dd></div>
          <div><dt>Resto del país</dt><dd>De 7 a 14 días hábiles, desde $15.000 según el destino.</dd></div>
        </dl>
      </section>
    </article>
  </main>
  <div class="barra"><span><small>${esc(p.corto)}</small><b>${p.out ? "Sin stock" : plata(p.precio)}</b></span><a class="btn brasa" data-clic="pagina-barra-${p.id}" href="${pedir}" target="_blank" rel="noopener noreferrer">${p.out ? "Avisame" : "Pedir"}</a></div>`;
  const titulo = [`${nombreLargo}: precio y notas | FLAME`, `${nombreLargo}: precio y notas`, `${nombreLargo}: precio`].find((t) => t.length <= 62) || nombreLargo;
  const desc = f.frase + ". " + (oracion.length < 125 ? oracion + " " : "");
  return marco({ titulo, desc: `${desc}${p.out ? "Hoy sin stock, te avisamos cuando vuelve." : `De contado o en ${c.cuotas}. Envío gratis en CABA y GBA.`}`,
    canon: url(p), img: WEB + "fotos/" + p.id + ".webp", datos, cuerpo, base, ver, clase: ' class="con-barra"' });
}

function indice(c, ver) {
  const vivos = c.lista.filter((p) => p.ficha && !p.out), marcas = [...new Set(vivos.map((p) => p.marca))].sort((a, b) => a.localeCompare(b, "es")), base = "../";
  const cuerpo = `  <main class="wrap indice">
    <h1>Todos los perfumes</h1>
    <p class="texto">${vivos.length} perfumes en stock, con su precio de contado y a qué huele cada uno.</p>
    <nav class="saltos" aria-label="Marcas">${marcas.map((m) => `<a href="#${slug(m)}">${esc(m)}</a>`).join("")}</nav>${marcas.map((m) => `
    <section id="${slug(m)}"><h2>${esc(m)}</h2><ul class="lista">${vivos.filter((p) => p.marca === m).sort((a, b) => a.corto.localeCompare(b.corto, "es")).map((p) => `
      <li><a href="${p.id}/"><img src="${base}fotos/${p.id}.webp" alt="" width="800" height="800" loading="lazy"><span><b>${esc(rotulo(p))}</b><span>${esc(p.ficha.frase)}</span></span><small>${plata(p.precio)}</small></a></li>`).join("")}
    </ul></section>`).join("")}
  </main>`;
  return marco({ titulo: "Todos los perfumes: precios y notas | FLAME Fragancias", desc: `Lista de ${vivos.length} perfumes árabes, de diseñador y nicho en stock, con precio de contado y a qué huele cada uno. Envío gratis en CABA y GBA.`,
    canon: WEB + "perfumes/", img: WEB + "og-flame-2027.jpg", base, ver, cuerpo,
    datos: { "@context": "https://schema.org", "@type": "CollectionPage", name: "Todos los perfumes", url: WEB + "perfumes/", inLanguage: "es-AR" } });
}

// Devuelve { ruta: contenido } de todo lo que tiene que existir.
function armar(html) {
  const c = catalogo(html), porId = new Map(c.lista.map((p) => [p.id, p])), dir = path.join(raiz, "perfumes");
  const ver = require("crypto").createHash("sha1").update(["pagina.css", "pagina.js"].map((a) => fs.readFileSync(path.join(dir, a), "utf8")).join("")).digest("hex").slice(0, 8);
  const con = c.lista.filter((p) => p.ficha && (!p.out || fs.existsSync(path.join(dir, p.id, "index.html"))));
  c.conPagina = new Set(con.map((p) => p.id));
  const salida = { "perfumes/index.html": indice(c, ver) };
  con.forEach((p) => { salida[`perfumes/${p.id}/index.html`] = pagina(p, c, porId, ver); });
  salida["sitemap.xml"] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[WEB, WEB + "perfumes/", ...con.map(url)].map((u) => `  <url><loc>${u}</loc></url>`).join("\n")}\n</urlset>\n`;
  return { salida, sinFicha: c.lista.filter((p) => !p.ficha && !p.out).map((p) => p.nombre), total: con.length };
}
const viejas = (html) => { const { salida } = armar(html); return Object.keys(salida).filter((r) => { const a = path.join(raiz, r); return !fs.existsSync(a) || fs.readFileSync(a, "utf8") !== salida[r]; }); };
function escribir(html) {
  const { salida, sinFicha, total } = armar(html); let n = 0;
  for (const [r, t] of Object.entries(salida)) { const a = path.join(raiz, r); if (fs.existsSync(a) && fs.readFileSync(a, "utf8") === t) continue; fs.mkdirSync(path.dirname(a), { recursive: true }); fs.writeFileSync(a, t); n++; }
  console.log(`Páginas de perfumes: ${total} (${n} archivos actualizados).`);
  if (sinFicha.length) console.log("Sin página porque les falta la ficha en .github/fichas.json: " + sinFicha.join(", "));
}
const conPagina = (html) => new Set(Object.keys(armar(html).salida).map((r) => (r.match(/^perfumes\/(.+)\/index\.html$/) || [])[1]).filter(Boolean));
module.exports = { armar, escribir, viejas, conPagina, slug };
if (require.main === module) escribir(fs.readFileSync(path.join(raiz, "index.html"), "utf8"));
