/* ============================================================
   Genera la sección de NOTICIAS a partir de contenido/articulos.json.

       node scripts/build-en.js && node scripts/build-blog.js

   (build-blog.js va después: rellena los 3 últimos en las dos portadas.)

   Produce:
     noticias/index.html            listado en español (todos los artículos)
     noticias/<slug>/index.html     artículo en español
     noticias/feed.xml              RSS en español
     en/news/index.html             listado en inglés (los que tienen "en")
     en/news/<slug>/index.html      artículo en inglés
     novedades/...                  redirecciones de la sección antigua
     index.html, en/index.html      los 3 últimos, entre <!-- BLOG:START/END -->
     sitemap.xml, llms.txt

   Cada artículo lleva los textos españoles en la raíz y, si está
   traducido, los ingleses bajo "en". Bloques del cuerpo: {p}, {h2},
   {ul:[...]}, {cita}. Se admite **negrita**. "tipo":"historia" marca
   los relatos con personajes ficticios (se avisa al pie).
   La foto de cada artículo va en assets/blog/<slug>.jpg / .webp (1200×675)
   y <slug>-sm.webp (640×360).
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://www.tallerdechapaypintura.com';
const BRAND = 'Taller de Chapa y Pintura';

const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'contenido/articulos.json'), 'utf8')).articulos
  .slice().sort((a, b) => b.fecha.localeCompare(a.fecha));

for (const a of all) {
  for (const f of [`${a.slug}.jpg`, `${a.slug}.webp`, `${a.slug}-sm.webp`]) {
    if (!fs.existsSync(path.join(ROOT, 'assets/blog', f))) throw new Error('Falta la imagen assets/blog/' + f);
  }
  if (!a.alt) throw new Error('Falta el texto alternativo (alt) de ' + a.slug);
  if (a.en && !a.en.alt) throw new Error('Falta en.alt de ' + a.slug);
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const slugify = (c) => c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/* ---------- Lo que cambia entre idiomas ---------- */
const L = {
  es: {
    lang: 'es', locale: 'es_ES', dir: 'noticias', home: '/', section: 'Noticias',
    posts: all,
    title: 'Noticias · Historias de taller · ' + BRAND,
    desc: 'Historias del día a día en talleres de chapa, pintura y mecánica, y cómo funciona cada pieza del sistema: recepción con firma, peritaje, fotos, seguimiento, cortesía, portal del cliente y entrega.',
    h1: 'Historias de taller',
    lead: 'El parte que no aparece, el cliente que llama tres veces, el coche de cortesía que nadie sabe quién tiene. Situaciones de cada día en talleres de chapa, pintura y mecánica, y cómo las resuelve cada pieza del sistema.',
    all: 'Todos', filterAria: 'Filtrar por tema', read: 'min de lectura', crumbsAria: 'Ruta de navegación', homeName: 'Inicio',
    photo: 'Foto: Freepik', fiction: 'Los personajes y talleres de esta historia son ficticios; las situaciones, no tanto.',
    more: 'Sigue leyendo',
    ctaModH: 'Verlo funcionando con tus datos', ctaModP: 'Una demo corta, con tu caso concreto encima de la mesa.',
    ctaH: '¿Te suena esta historia?', ctaP: 'Te enseñamos en 20 minutos cómo quedaría tu taller dentro del sistema, con tus propios coches y tu forma de trabajar.',
    bandH: 'Ordena el taller antes de la próxima entrada', bandP: 'Te enseñamos en 20 minutos cómo quedaría tu ciclo completo dentro del sistema, con tus propios números.',
    btn: 'Solicitar una demo',
    t: (a) => a,
    date: (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} de ${MESES[m - 1]} de ${y}`; },
  },
  en: {
    lang: 'en', locale: 'en_GB', dir: 'en/news', home: '/en/', section: 'News',
    posts: all.filter((a) => a.en),
    title: 'News · Workshop stories · ' + BRAND,
    desc: 'How each part of the body shop management system works, told from the front desk: signed check-in, damage assessment, photos, tracking, courtesy cars, customer portal and handover.',
    h1: 'Workshop stories',
    lead: 'The form nobody can find, the customer who calls three times, the courtesy car nobody knows who has. Everyday situations in body, paint and mechanical shops, and how each part of the system solves them.',
    all: 'All', filterAria: 'Filter by topic', read: 'min read', crumbsAria: 'Breadcrumb', homeName: 'Home',
    photo: 'Photo: Freepik', fiction: 'The people and workshops in this story are fictional; the situations are not.',
    more: 'Keep reading',
    ctaModH: 'See it running on your data', ctaModP: 'A short demo, built around your case.',
    ctaH: 'Sound familiar?', ctaP: 'In 20 minutes we show you how your shop would look inside the system, with your own cars and your way of working.',
    bandH: 'Get the shop in order before the next car comes in', bandP: 'In 20 minutes we show you how your full cycle would look inside the system, using your own numbers.',
    btn: 'Book a demo',
    t: (a) => ({ ...a, ...a.en }),
    date: (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
  },
};

const urlIndex = (c) => `${SITE}/${c.dir}/`;
const urlPost = (c, slug) => `${SITE}/${c.dir}/${slug}/`;
const words = (t) => t.cuerpo.map((b) => b.p || b.h2 || b.cita || (b.ul || []).join(' ')).join(' ').split(/\s+/).length;
const minutes = (t) => Math.max(2, Math.round(words(t) / 200));

/* ---------- Piezas comunes ---------- */
const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700&family=Roboto:wght@400;500;700&display=swap" rel="stylesheet">`;
const ICON = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/<link rel="icon"[^>]*>/)[0];
const SCRIPTS = `<script src="/assets/config.js"></script>
<script src="/assets/i18n.js"></script>
<script src="/assets/layout.js"></script>
<script src="/assets/site-common.js"></script>`;

function picture(a, alt, { small = false, eager = false } = {}) {
  const webp = small ? `/assets/blog/${a.slug}-sm.webp` : `/assets/blog/${a.slug}.webp`;
  return `<picture>
          <source srcset="${webp}" type="image/webp">
          <img src="/assets/blog/${a.slug}.jpg" width="1200" height="675" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">
        </picture>`;
}

function card(c, a, headingTag = 'h3') {
  const t = c.t(a);
  return `<article class="post-card" data-cat="${slugify(a.modulo)}">
      <a class="post-link" href="/${c.dir}/${a.slug}/">
        <div class="post-media">
          ${picture(a, t.alt, { small: true })}
          <span class="post-cat">${esc(t.modulo)}</span>
        </div>
        <div class="post-body">
          <${headingTag} class="post-title">${esc(t.titulo)}</${headingTag}>
          <p class="post-excerpt">${esc(t.resumen)}</p>
          <span class="post-meta"><time datetime="${a.fecha}">${c.date(a.fecha)}</time> · ${minutes(t)} ${c.read}</span>
        </div>
      </a>
    </article>`;
}

function renderBody(cuerpo) {
  return cuerpo.map((b) => {
    if (b.h2) return `<h2>${inline(b.h2)}</h2>`;
    if (b.cita) return `<blockquote><p>${inline(b.cita)}</p></blockquote>`;
    if (b.ul) return '<ul>' + b.ul.map((li) => `<li>${inline(li)}</li>`).join('') + '</ul>';
    return `<p>${inline(b.p)}</p>`;
  }).join('\n        ');
}

function head(c, o) {
  const alts = o.alternates
    ? `<link rel="alternate" hreflang="es" href="${o.alternates.es}">
<link rel="alternate" hreflang="en" href="${o.alternates.en}">
<link rel="alternate" hreflang="x-default" href="${o.alternates.es}">
` : '';
  return `<!DOCTYPE html>
<!-- Archivo generado por scripts/build-blog.js a partir de contenido/articulos.json. No editar a mano. -->
<html lang="${c.lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<meta name="theme-color" content="#0C2E1E">
<link rel="canonical" href="${o.url}">
${alts}<meta property="og:type" content="${o.type || 'website'}">
<meta property="og:site_name" content="${BRAND}">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:url" content="${o.url}">
<meta property="og:image" content="${o.image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="675">
<meta property="og:locale" content="${c.locale}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(o.title)}">
<meta name="twitter:description" content="${esc(o.desc)}">
<meta name="twitter:image" content="${o.image}">
${c.lang === 'es' ? `<link rel="alternate" type="application/rss+xml" title="Noticias · ${BRAND}" href="${SITE}/noticias/feed.xml">\n` : ''}${FONTS}
${ICON}
<link rel="stylesheet" href="/assets/site.css">
${o.extra || ''}</head>
<body data-home="${c.home}" data-lang-lock="${c.lang}" data-lang-alt="${o.langAlt}">

<div data-layout="header"></div>
`;
}

const foot = `
<div data-layout="footer"></div>
<div data-layout="legal"></div>
<div data-layout="totop"></div>

${SCRIPTS}
</body>
</html>
`;

const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>\n`;

/* ---------- Artículo ---------- */
function articlePage(c, a) {
  const t = c.t(a);
  const other = c.lang === 'es' ? L.en : L.es;
  const hasEn = !!a.en;
  const related = c.posts.filter((q) => q.slug !== a.slug)
    .sort((x, y) => (y.modulo === a.modulo) - (x.modulo === a.modulo)).slice(0, 3);
  const url = urlPost(c, a.slug);
  return head(c, {
    title: `${t.titulo} · ${BRAND}`, desc: t.resumen, url, type: 'article',
    image: `${SITE}/assets/blog/${a.slug}.jpg`,
    alternates: hasEn ? { es: urlPost(L.es, a.slug), en: urlPost(L.en, a.slug) } : null,
    langAlt: hasEn ? `/${other.dir}/${a.slug}/` : `/${other.dir}/`,
    extra: `<meta property="article:published_time" content="${a.fecha}">
<meta property="article:section" content="${esc(t.modulo)}">
` + ld({
      '@context': 'https://schema.org', '@type': 'BlogPosting',
      headline: t.titulo, description: t.resumen, image: `${SITE}/assets/blog/${a.slug}.jpg`,
      datePublished: a.fecha, dateModified: a.fecha, inLanguage: c.lang,
      mainEntityOfPage: url, articleSection: t.modulo,
      author: { '@type': 'Organization', name: BRAND, url: SITE + '/' },
      publisher: { '@type': 'Organization', name: BRAND, url: SITE + '/' },
    }) + ld({
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: c.homeName, item: SITE + c.home },
        { '@type': 'ListItem', position: 2, name: c.section, item: urlIndex(c) },
        { '@type': 'ListItem', position: 3, name: t.titulo, item: url },
      ],
    }),
  }) + `
<main id="main">
  <article class="article">
    <header class="article-hero">
      <div class="wrap-md">
        <nav class="crumbs" aria-label="${c.crumbsAria}"><a href="${c.home}">${c.homeName}</a><span aria-hidden="true">/</span><a href="/${c.dir}/">${c.section}</a></nav>
        <span class="kicker">${esc(t.modulo)}</span>
        <h1>${esc(t.titulo)}</h1>
        <p class="article-lead">${esc(t.resumen)}</p>
        <p class="article-meta"><time datetime="${a.fecha}">${c.date(a.fecha)}</time> · ${minutes(t)} ${c.read}</p>
      </div>
    </header>

    <div class="wrap-md">
      <figure class="article-figure">
        ${picture(a, t.alt, { eager: true })}
        <figcaption>${c.photo}</figcaption>
      </figure>

      <div class="share" data-share data-share-title="${esc(t.titulo)}"></div>

      <div class="prose">
        ${renderBody(t.cuerpo)}
      </div>
${a.tipo === 'historia' ? `
      <p class="article-note">${c.fiction}</p>
` : ''}
      <div class="share" data-share data-share-title="${esc(t.titulo)}"></div>

      <aside class="post-cta">
        <h2>${a.tipo === 'historia' ? c.ctaH : c.ctaModH}</h2>
        <p>${a.tipo === 'historia' ? c.ctaP : c.ctaModP}</p>
        <a class="btn" href="${c.home}#contacto">${c.btn}</a>
      </aside>
    </div>
  </article>

  <section class="blog-related" aria-labelledby="related-h">
    <div class="wrap">
      <h2 id="related-h" class="section-title">${c.more}</h2>
      <div class="post-grid">
    ${related.map((q) => card(c, q)).join('\n    ')}
      </div>
    </div>
  </section>
</main>
` + foot;
}

/* ---------- Listado ---------- */
function indexPage(c) {
  const cats = [...new Set(c.posts.map((a) => a.modulo))];
  const catLabel = (m) => c.t(c.posts.find((a) => a.modulo === m)).modulo;
  return head(c, {
    title: c.title, desc: c.desc, url: urlIndex(c),
    image: `${SITE}/assets/blog/${c.posts[0].slug}.jpg`,
    alternates: { es: urlIndex(L.es), en: urlIndex(L.en) },
    langAlt: `/${(c.lang === 'es' ? L.en : L.es).dir}/`,
    extra: ld({
      '@context': 'https://schema.org', '@type': 'Blog', name: `${c.section} · ${BRAND}`, url: urlIndex(c), inLanguage: c.lang,
      blogPost: c.posts.map((a) => ({ '@type': 'BlogPosting', headline: c.t(a).titulo, url: urlPost(c, a.slug), datePublished: a.fecha })),
    }),
  }) + `
<main id="main">
  <header class="blog-hero">
    <div class="wrap">
      <span class="kicker">${c.section}</span>
      <h1>${c.h1}</h1>
      <p>${c.lead}</p>
      <div class="share share-dark" data-share data-share-title="${esc(c.title)}"></div>
    </div>
  </header>

  <section class="blog-list">
    <div class="wrap">
      <div class="blog-filters" role="group" aria-label="${c.filterAria}">
        <button type="button" class="chip" data-filter="all" aria-pressed="true">${c.all}</button>
        ${cats.map((m) => `<button type="button" class="chip" data-filter="${slugify(m)}" aria-pressed="false">${esc(catLabel(m))}</button>`).join('\n        ')}
      </div>
      <p class="sr-only" id="blogCount" role="status" aria-live="polite"></p>

      <div class="post-grid" id="postGrid">
    ${c.posts.map((a) => card(c, a, 'h2')).join('\n    ')}
      </div>
    </div>
  </section>

  <section class="cta-band">
    <div class="wrap">
      <h2>${c.bandH}</h2>
      <p>${c.bandP}</p>
      <a href="${c.home}#contacto" class="btn">${c.btn}</a>
    </div>
  </section>
</main>
` + foot;
}

/* ---------- Redirección (sección antigua /novedades/) ---------- */
const redirect = (to) => `<!DOCTYPE html>
<!-- Generado por scripts/build-blog.js: la sección «Novedades» ahora es «Noticias». -->
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Noticias · ${BRAND}</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${SITE}${to}">
<meta http-equiv="refresh" content="0; url=${to}">
<script>location.replace(${JSON.stringify(to)} + location.hash);</script>
</head>
<body>
<p>Esta página se ha movido a <a href="${to}">${SITE}${to}</a>.</p>
</body>
</html>
`;

/* ---------- RSS ---------- */
function feed(c) {
  const items = c.posts.map((a) => `  <item>
    <title>${esc(a.titulo)}</title>
    <link>${urlPost(c, a.slug)}</link>
    <guid>${urlPost(c, a.slug)}</guid>
    <pubDate>${new Date(a.fecha + 'T09:00:00Z').toUTCString()}</pubDate>
    <category>${esc(a.modulo)}</category>
    <description>${esc(a.resumen)}</description>
  </item>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>Noticias · ${BRAND}</title>
  <link>${urlIndex(c)}</link>
  <description>Historias del día a día en talleres de chapa, pintura y mecánica.</description>
  <language>es</language>
${items}
</channel>
</rss>
`;
}

/* ---------- Escritura ---------- */
function write(rel, html) {
  const dest = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, html);
}
/* Vacía las carpetas generadas para no dejar artículos huérfanos. */
for (const d of ['noticias', 'en/news', 'novedades', 'blog']) fs.rmSync(path.join(ROOT, d), { recursive: true, force: true });

for (const c of [L.es, L.en]) {
  write(`${c.dir}/index.html`, indexPage(c));
  for (const a of c.posts) write(`${c.dir}/${a.slug}/index.html`, articlePage(c, a));
}
write('noticias/feed.xml', feed(L.es));

/* /novedades/ estuvo publicada con los artículos traducidos: se redirige. */
write('novedades/index.html', redirect('/noticias/'));
for (const a of L.en.posts) write(`novedades/${a.slug}/index.html`, redirect(`/noticias/${a.slug}/`));

/* Portadas: los 3 últimos de cada idioma. */
const START = '<!-- BLOG:START -->', END = '<!-- BLOG:END -->';
for (const [file, c] of [['index.html', L.es], ['en/index.html', L.en]]) {
  const p = path.join(ROOT, file);
  let html = fs.readFileSync(p, 'utf8');
  if (!html.includes(START) || !html.includes(END)) throw new Error(`Faltan los marcadores BLOG:START / BLOG:END en ${file}`);
  const cards = c.posts.slice(0, 3).map((a) => card(c, a)).join('\n    ');
  html = html.slice(0, html.indexOf(START) + START.length) + '\n    ' + cards + '\n    ' + html.slice(html.indexOf(END));
  if (c.lang === 'en') html = html.replace(/<div class="post-grid" lang="es">/, '<div class="post-grid">').replace(/href="\/noticias\/"/g, 'href="/en/news/"');
  fs.writeFileSync(p, html);
}

/* Sitemap. */
const today = new Date().toISOString().slice(0, 10);
const pair = (es, en) => `\n    <xhtml:link rel="alternate" hreflang="es" href="${es}"/>\n    <xhtml:link rel="alternate" hreflang="en" href="${en}"/>\n    <xhtml:link rel="alternate" hreflang="x-default" href="${es}"/>`;
const entry = (loc, mod, alt) => `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${mod}</lastmod>${alt || ''}\n  </url>`;
const urls = [
  entry(SITE + '/', today, pair(SITE + '/', SITE + '/en/')),
  entry(SITE + '/en/', today, pair(SITE + '/', SITE + '/en/')),
  entry(urlIndex(L.es), all[0].fecha, pair(urlIndex(L.es), urlIndex(L.en))),
  entry(urlIndex(L.en), L.en.posts[0].fecha, pair(urlIndex(L.es), urlIndex(L.en))),
];
for (const a of all) {
  const alt = a.en ? pair(urlPost(L.es, a.slug), urlPost(L.en, a.slug)) : '';
  urls.push(entry(urlPost(L.es, a.slug), a.fecha, alt));
  if (a.en) urls.push(entry(urlPost(L.en, a.slug), a.fecha, alt));
}
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<!-- Generado por scripts/build-blog.js. /gracias/ y /thank-you/ no van aquí: llevan noindex. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`);

/* llms.txt: resumen del sitio en Markdown para asistentes de IA. No es un
   estándar oficial; se genera aquí para que no se desfase. */
fs.writeFileSync(path.join(ROOT, 'llms.txt'), `# ${BRAND}

> Software de gestión integral para talleres de chapa y pintura. Cubre el ciclo completo del vehículo: recepción con firma digital, peritaje de daños sobre un esquema visual, documentación con fotos y vídeos, seguimiento del estado de la reparación, vehículos de cortesía y entrega, con portal de cliente en tiempo real y asistente de IA por voz y chat.

Para quién es: talleres de chapa y pintura en España, desde el taller independiente de una sola sede hasta grupos multi-taller y concesionarios multi-marca, cada uno con su instancia aislada y marca propia.

Modelo de precio: suscripción mensual plana por taller, con usuarios ilimitados y sin coste por usuario. El asistente de IA va incluido, no como extra de pago; también se admite usar una clave propia de un proveedor de IA sin coste añadido. Los importes no se publican en la web: se piden por el formulario de contacto. Sin permanencia y con los datos alojados en la Unión Europea.

Idiomas: la portada y los artículos sobre cada módulo están en español e inglés, enlazados con hreflang. Las historias de taller están solo en español.

## Páginas

- [Portada](${SITE}/): propuesta de valor, los ocho módulos del producto, las seis etapas del ciclo del vehículo, portal de cliente y asistente de IA, planes y preguntas frecuentes.
- [Home (English)](${SITE}/en/): the same information in English.
- [Noticias](${urlIndex(L.es)}): historias del día a día en talleres y un artículo por módulo del sistema.
- [News (English)](${urlIndex(L.en)}): one article per module.

## Artículos

${all.map((a) => `- [${a.titulo}](${urlPost(L.es, a.slug)}): ${a.resumen}${a.en ? `\n  - English: [${a.en.titulo}](${urlPost(L.en, a.slug)})` : ''}`).join('\n')}

## Módulos del producto

- Recepción con firma digital: el cliente firma en tablet o móvil; la firma queda unida a la fecha, la hora y el expediente.
- Peritaje de daños sobre esquema visual: tipo, zona y gravedad marcados sobre una silueta del vehículo.
- Documentación con fotos y vídeos: asociados a la orden de trabajo y a la fase, no al dispositivo de quien las toma.
- Seguimiento del estado: fases reales del taller (peritaje, espera de pieza, chapa, preparación, cabina, montaje, control).
- Vehículos de cortesía: flota de sustitución asignada a una reparación concreta, con kilómetros y fechas de entrega y devolución.
- Portal del cliente: enlace privado con estado, fotos del avance y fecha estimada; sin app, sin registro y sin contraseña.
- Asistente de IA por voz y chat: consulta del estado, redacción del parte de recepción y resumen de la orden de trabajo.
- Entrega y cierre: checklist final, conformidad firmada y expediente archivado completo.

## Contacto

- Email: info@tallerdechapaypintura.es
- Solicitar una demostración: ${SITE}/#contacto
`);

console.log(`Noticias: ${L.es.posts.length} artículos en español, ${L.en.posts.length} en inglés; portadas, feed, redirecciones, sitemap y llms.txt.`);
