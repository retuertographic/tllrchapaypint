/* ============================================================
   Genera el blog a partir de scripts/blog-posts.js:

     blog/index.html            listado con filtro por tema
     blog/<slug>/index.html     cada artículo, con botones de compartir
     index.html                 los 3 últimos, entre <!-- BLOG:START/END -->
     sitemap.xml                portadas + blog + artículos

       node scripts/build-blog.js && node scripts/build-en.js

   (build-en.js va después porque copia la portada con los 3 últimos.)
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://www.tallerdechapaypintura.com';
const BRAND = 'Taller de Chapa y Pintura';
const posts = require('./blog-posts.js').slice().sort((a, b) => b.date.localeCompare(a.date));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fmtDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} de ${MONTHS[m - 1]} de ${y}`; };
const words = (p) => p.body.join(' ').split(/\s+/).length;
const minutes = (p) => Math.max(2, Math.round(words(p) / 200));
const url = (p) => `${SITE}/blog/${p.slug}/`;
const catSlug = (c) => c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

for (const p of posts) {
  for (const f of [`${p.slug}.jpg`, `${p.slug}.webp`, `${p.slug}-sm.webp`]) {
    if (!fs.existsSync(path.join(ROOT, 'assets/blog', f))) throw new Error('Falta la imagen assets/blog/' + f);
  }
  if (p.excerpt.length > 170) console.warn('Aviso: el resumen de "' + p.slug + '" pasa de 170 caracteres.');
}

/* ---------- Piezas comunes ---------- */
const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700&family=Roboto:wght@400;500;700&display=swap" rel="stylesheet">`;
const ICON = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/<link rel="icon"[^>]*>/)[0];
const SCRIPTS = `<script src="/assets/config.js"></script>
<script src="/assets/i18n.js"></script>
<script src="/assets/layout.js"></script>
<script src="/assets/site-common.js"></script>`;

function picture(p, { small = false, eager = false, cls = '' } = {}) {
  const webp = small ? `/assets/blog/${p.slug}-sm.webp` : `/assets/blog/${p.slug}.webp`;
  return `<picture${cls ? ` class="${cls}"` : ''}>
          <source srcset="${webp}" type="image/webp">
          <img src="/assets/blog/${p.slug}.jpg" width="1200" height="675" alt="${esc(p.alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">
        </picture>`;
}

function card(p, { headingTag = 'h3', prefix = '/' } = {}) {
  const href = `${prefix}blog/${p.slug}/`;
  return `<article class="post-card" data-cat="${catSlug(p.category)}">
      <a class="post-link" href="${href}">
        <div class="post-media">
          ${picture(p, { small: true })}
          <span class="post-cat">${esc(p.category)}</span>
        </div>
        <div class="post-body">
          <${headingTag} class="post-title">${esc(p.title)}</${headingTag}>
          <p class="post-excerpt">${esc(p.excerpt)}</p>
          <span class="post-meta"><time datetime="${p.date}">${fmtDate(p.date)}</time> · ${minutes(p)} min de lectura</span>
        </div>
      </a>
    </article>`;
}

const ICONS = {
  whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.5 2 2 6.5 2 12c0 1.8.5 3.5 1.4 5L2 22l5.2-1.4c1.4.8 3.1 1.2 4.8 1.2 5.5 0 10-4.5 10-10S17.5 2 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3.1.8.8-3-.2-.3C4 14 3.5 13 3.5 12c0-4.7 3.8-8.5 8.5-8.5s8.5 3.8 8.5 8.5-3.8 8.5-8.5 8.5zm4.7-6.4c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.3-.7.8-.8 1-.1.2-.3.2-.6.1-.3-.1-1.1-.4-2-1.3-.8-.7-1.3-1.5-1.4-1.8-.1-.3 0-.4.1-.5l.4-.5.3-.4c.1-.2 0-.3 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9.6.3 1.1.4 1.5.5.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2 0-.1-.2-.2-.5-.3z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-1 1.83-2.05 3.76-2.05C20.5 8.65 21 11 21 14.1V21h-4v-6.1c0-1.45-.03-3.32-2.02-3.32-2.02 0-2.33 1.58-2.33 3.21V21H9z"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21z"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.2-8.3L1.9 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
};

function shareBar(p, where) {
  const u = encodeURIComponent(url(p));
  const t = encodeURIComponent(p.title);
  const wa = encodeURIComponent(`${p.title} — ${url(p)}`);
  const mailBody = encodeURIComponent(`${p.excerpt}\n\n${url(p)}`);
  return `<div class="share" aria-label="Compartir este artículo">
        <span class="share-label">${where === 'end' ? '¿Te ha resultado útil? Compártelo' : 'Compartir'}</span>
        <div class="share-btns">
          <button type="button" class="share-btn native" data-share-native data-title="${esc(p.title)}" data-text="${esc(p.excerpt)}" data-url="${url(p)}" hidden>${ICONS.share}<span>Compartir</span></button>
          <a class="share-btn wa" href="https://wa.me/?text=${wa}" target="_blank" rel="noopener" aria-label="Compartir por WhatsApp">${ICONS.whatsapp}</a>
          <a class="share-btn" href="https://www.linkedin.com/sharing/share-offsite/?url=${u}" target="_blank" rel="noopener" aria-label="Compartir en LinkedIn">${ICONS.linkedin}</a>
          <a class="share-btn" href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener" aria-label="Compartir en Facebook">${ICONS.facebook}</a>
          <a class="share-btn" href="https://twitter.com/intent/tweet?url=${u}&amp;text=${t}" target="_blank" rel="noopener" aria-label="Compartir en X">${ICONS.x}</a>
          <a class="share-btn" href="mailto:?subject=${t}&amp;body=${mailBody}" aria-label="Enviar por email">${ICONS.mail}</a>
          <button type="button" class="share-btn copy" data-share-copy="${url(p)}" aria-label="Copiar enlace">${ICONS.link}<span class="copy-ok" role="status" aria-live="polite"></span></button>
        </div>
      </div>`;
}

function renderBody(body) {
  const out = [];
  let list = null;
  const flush = () => { if (list) { out.push('<ul>' + list.map((li) => `<li>${inline(li)}</li>`).join('') + '</ul>'); list = null; } };
  for (const block of body) {
    if (block.startsWith('- ')) { (list = list || []).push(block.slice(2)); continue; }
    flush();
    if (block.startsWith('## ')) out.push(`<h2>${inline(block.slice(3))}</h2>`);
    else if (block.startsWith('> ')) out.push(`<blockquote><p>${inline(block.slice(2))}</p></blockquote>`);
    else out.push(`<p>${inline(block)}</p>`);
  }
  flush();
  return out.join('\n        ');
}

function head({ title, description, canonical, image, type = 'website', extra = '' }) {
  return `<!DOCTYPE html>
<!-- Archivo generado por scripts/build-blog.js a partir de scripts/blog-posts.js. No editar a mano. -->
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#0C2E1E">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${BRAND}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="675">
<meta property="og:locale" content="es_ES">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${image}">
<link rel="alternate" type="application/rss+xml" title="Blog · ${BRAND}" href="${SITE}/blog/feed.xml">
${FONTS}
${ICON}
<link rel="stylesheet" href="/assets/site.css">
${extra}</head>`;
}

const CTA = `<aside class="post-cta">
        <h2>¿Te suena esta historia?</h2>
        <p>Te enseñamos en 20 minutos cómo quedaría tu taller dentro del sistema, con tus propios coches y tu forma de trabajar.</p>
        <a class="btn" href="/#contacto">Solicitar una demo</a>
      </aside>`;

/* ---------- Artículo ---------- */
function articlePage(p, i) {
  const related = posts.filter((q) => q.slug !== p.slug)
    .sort((a, b) => (b.category === p.category) - (a.category === p.category)).slice(0, 3);
  const ld = {
    '@context': 'https://schema.org', '@type': 'BlogPosting',
    headline: p.title, description: p.excerpt, image: `${SITE}/assets/blog/${p.slug}.jpg`,
    datePublished: p.date, dateModified: p.date, inLanguage: 'es',
    mainEntityOfPage: url(p), articleSection: p.category,
    author: { '@type': 'Organization', name: BRAND, url: SITE + '/' },
    publisher: { '@type': 'Organization', name: BRAND, url: SITE + '/' },
  };
  const crumbs = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: SITE + '/blog/' },
      { '@type': 'ListItem', position: 3, name: p.title, item: url(p) },
    ],
  };
  return `${head({
    title: `${p.title} · Blog de ${BRAND}`,
    description: p.excerpt,
    canonical: url(p),
    image: `${SITE}/assets/blog/${p.slug}.jpg`,
    type: 'article',
    extra: `<meta property="article:published_time" content="${p.date}">
<meta property="article:section" content="${esc(p.category)}">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<script type="application/ld+json">${JSON.stringify(crumbs)}</script>
`,
  })}
<body data-home="/" data-lang-lock="es" data-lang-alt="/en/">

<div data-layout="header"></div>

<main id="main">
  <article class="article">
    <header class="article-hero">
      <div class="wrap-md">
        <nav class="crumbs" aria-label="Ruta de navegación"><a href="/">Inicio</a><span aria-hidden="true">/</span><a href="/blog/">Blog</a></nav>
        <span class="kicker">${esc(p.category)}</span>
        <h1>${esc(p.title)}</h1>
        <p class="article-lead">${esc(p.excerpt)}</p>
        <p class="article-meta"><time datetime="${p.date}">${fmtDate(p.date)}</time> · ${minutes(p)} min de lectura</p>
      </div>
    </header>

    <div class="wrap-md">
      <figure class="article-figure">
        ${picture(p, { eager: true })}
        <figcaption>Foto: Freepik</figcaption>
      </figure>

      ${shareBar(p, 'top')}

      <div class="prose">
        ${renderBody(p.body)}
      </div>

      <p class="article-note">Los personajes y talleres de esta historia son ficticios; las situaciones, no tanto.</p>

      ${shareBar(p, 'end')}

      ${CTA}
    </div>
  </article>

  <section class="blog-related" aria-labelledby="related-h">
    <div class="wrap">
      <h2 id="related-h" class="section-title">Sigue leyendo</h2>
      <div class="post-grid">
    ${related.map((q) => card(q)).join('\n    ')}
      </div>
    </div>
  </section>
</main>

<div data-layout="footer"></div>
<div data-layout="legal"></div>
<div data-layout="totop"></div>

${SCRIPTS}
</body>
</html>
`;
}

/* ---------- Listado ---------- */
function indexPage() {
  const cats = [...new Set(posts.map((p) => p.category))];
  const ld = {
    '@context': 'https://schema.org', '@type': 'Blog', name: `Blog de ${BRAND}`, url: SITE + '/blog/', inLanguage: 'es',
    blogPost: posts.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: url(p), datePublished: p.date })),
  };
  return `${head({
    title: `Blog · Historias de taller · ${BRAND}`,
    description: 'Historias del día a día en talleres de chapa, pintura y mecánica: los problemas de siempre y cómo se resuelven con orden, fotos, firmas y un portal para el cliente.',
    canonical: SITE + '/blog/',
    image: `${SITE}/assets/blog/${posts[0].slug}.jpg`,
    extra: `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n`,
  })}
<body data-home="/" data-lang-lock="es" data-lang-alt="/en/">

<div data-layout="header"></div>

<main id="main">
  <header class="blog-hero">
    <div class="wrap">
      <span class="kicker">Blog</span>
      <h1>Historias de taller</h1>
      <p>El parte que no aparece, el cliente que llama tres veces, el coche de cortesía que nadie sabe quién tiene. Situaciones de cada día en talleres de chapa, pintura y mecánica, y cómo se resuelven.</p>
    </div>
  </header>

  <section class="blog-list">
    <div class="wrap">
      <div class="blog-filters" role="group" aria-label="Filtrar por tema">
        <button type="button" class="chip" data-filter="all" aria-pressed="true">Todos</button>
        ${cats.map((c) => `<button type="button" class="chip" data-filter="${catSlug(c)}" aria-pressed="false">${esc(c)}</button>`).join('\n        ')}
      </div>
      <p class="sr-only" id="blogCount" role="status" aria-live="polite"></p>

      <div class="post-grid" id="postGrid">
    ${posts.map((p) => card(p, { headingTag: 'h2' })).join('\n    ')}
      </div>
    </div>
  </section>

  <section class="cta-band">
    <div class="wrap">
      <h2>Ordena el taller antes de la próxima entrada</h2>
      <p>Te enseñamos en 20 minutos cómo quedaría tu ciclo completo dentro del sistema, con tus propios números.</p>
      <a href="/#contacto" class="btn">Solicitar una demo</a>
    </div>
  </section>
</main>

<div data-layout="footer"></div>
<div data-layout="legal"></div>
<div data-layout="totop"></div>

${SCRIPTS}
</body>
</html>
`;
}

/* ---------- RSS ---------- */
function feed() {
  const items = posts.map((p) => `  <item>
    <title>${esc(p.title)}</title>
    <link>${url(p)}</link>
    <guid>${url(p)}</guid>
    <pubDate>${new Date(p.date + 'T09:00:00Z').toUTCString()}</pubDate>
    <category>${esc(p.category)}</category>
    <description>${esc(p.excerpt)}</description>
  </item>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>Blog · ${BRAND}</title>
  <link>${SITE}/blog/</link>
  <description>Historias del día a día en talleres de chapa, pintura y mecánica.</description>
  <language>es</language>
${items}
</channel>
</rss>
`;
}

/* ---------- Escritura ---------- */
fs.mkdirSync(path.join(ROOT, 'blog'), { recursive: true });
/* Borra artículos que ya no existan en blog-posts.js. */
for (const d of fs.readdirSync(path.join(ROOT, 'blog'))) {
  const full = path.join(ROOT, 'blog', d);
  if (fs.statSync(full).isDirectory() && !posts.some((p) => p.slug === d)) fs.rmSync(full, { recursive: true });
}
fs.writeFileSync(path.join(ROOT, 'blog/index.html'), indexPage());
fs.writeFileSync(path.join(ROOT, 'blog/feed.xml'), feed());
posts.forEach((p, i) => {
  fs.mkdirSync(path.join(ROOT, 'blog', p.slug), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'blog', p.slug, 'index.html'), articlePage(p, i));
});

/* Portada: los 3 últimos. */
const homePath = path.join(ROOT, 'index.html');
let home = fs.readFileSync(homePath, 'utf8');
const START = '<!-- BLOG:START -->', END = '<!-- BLOG:END -->';
if (!home.includes(START) || !home.includes(END)) throw new Error('Faltan los marcadores BLOG:START / BLOG:END en index.html');
const latest = posts.slice(0, 3).map((p) => card(p)).join('\n    ');
home = home.slice(0, home.indexOf(START) + START.length) + '\n    ' + latest + '\n    ' + home.slice(home.indexOf(END));
fs.writeFileSync(homePath, home);

/* Sitemap. */
const today = new Date().toISOString().slice(0, 10);
const sm = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>${SITE}/</loc>
    <xhtml:link rel="alternate" hreflang="es" href="${SITE}/"/>
    <xhtml:link rel="alternate" hreflang="en" href="${SITE}/en/"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/>
    <lastmod>${today}</lastmod>
  </url>
  <url>
    <loc>${SITE}/en/</loc>
    <xhtml:link rel="alternate" hreflang="es" href="${SITE}/"/>
    <xhtml:link rel="alternate" hreflang="en" href="${SITE}/en/"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/>
    <lastmod>${today}</lastmod>
  </url>
  <url>
    <loc>${SITE}/blog/</loc>
    <lastmod>${posts[0].date}</lastmod>
  </url>
${posts.map((p) => `  <url>\n    <loc>${url(p)}</loc>\n    <lastmod>${p.date}</lastmod>\n  </url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sm);

console.log(`Blog generado: ${posts.length} artículos, listado, feed RSS, portada y sitemap.`);
