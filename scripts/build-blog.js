/* ============================================================
   Genera la sección de novedades en español e inglés a partir de
   contenido/articulos.json.

       node scripts/build-blog.js

   Produce:
     novedades/index.html              índice en español
     novedades/<slug>/index.html       artículo en español
     en/news/index.html                índice en inglés
     en/news/<slug>/index.html         artículo en inglés
     sitemap.xml                       todas las URL, con sus alternativas
     llms.txt                          resumen del sitio para asistentes

   Cada artículo del JSON lleva los textos españoles en la raíz del
   objeto y los ingleses bajo la clave "en".
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://www.tallerdechapaypintura.com';
const MARCA = 'Taller de Chapa y Pintura';

const { articulos } = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'contenido/articulos.json'), 'utf8'));

articulos.sort((a, b) => b.fecha.localeCompare(a.fecha));

const sinTraducir = articulos.filter(a => !a.en).map(a => a.slug);
if (sinTraducir.length) {
  console.error('Faltan los textos en inglés de: ' + sinTraducir.join(', '));
  process.exit(1);
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s) => esc(s).replace(/"/g, '&quot;');

/* ---------- Diferencias entre idiomas ---------- */
const MESES = ['enero','febrero','marzo','abril','mayo','junio',
               'julio','agosto','septiembre','octubre','noviembre','diciembre'];

const L = {
  es: {
    lang: 'es', locale: 'es_ES', dir: 'novedades', altDir: 'en/news',
    seccion: 'Novedades',
    tituloIndice: 'Novedades · ' + MARCA,
    h1Indice: 'Cómo funciona cada pieza del sistema',
    descIndice: 'Cómo funciona cada módulo del software de gestión para talleres de chapa y pintura: recepción digital, peritaje de daños, seguimiento, cortesía, portal del cliente y entrega.',
    leadIndice: 'Un artículo por módulo, escrito para quien está en el mostrador: qué resuelve, qué queda registrado y qué cambia en el día a día del taller.',
    descBlog: 'Cómo funciona cada módulo del software, explicado para talleres de chapa y pintura.',
    lectura: 'min de lectura',
    seguirLeyendo: 'Seguir leyendo',
    volver: '← Todas las novedades',
    ctaIndiceH: '¿Lo vemos sobre tu taller?',
    ctaIndiceP: 'Te enseñamos en 20 minutos cómo quedaría tu ciclo completo dentro del sistema, con tus propios números.',
    ctaPostH: 'Verlo funcionando con tus datos',
    ctaPostP: 'Una demo corta, con tu caso concreto encima de la mesa.',
    ctaBtn: 'Solicitar una demo',
    rutaAria: 'Ruta de navegación',
    fecha: (iso) => { const [a,m,d] = iso.split('-').map(Number); return `${d} de ${MESES[m-1]} de ${a}`; },
  },
  en: {
    lang: 'en', locale: 'en_GB', dir: 'en/news', altDir: 'novedades',
    seccion: 'News',
    tituloIndice: 'News · ' + MARCA,
    h1Indice: 'How each part of the system works',
    descIndice: 'How each module of the body shop management software works: digital check-in, damage assessment, tracking, courtesy cars, customer portal and handover.',
    leadIndice: 'One article per module, written for whoever stands at the front desk: what it solves, what gets recorded and what changes day to day.',
    descBlog: 'How each module of the software works, explained for body shops.',
    lectura: 'min read',
    seguirLeyendo: 'Keep reading',
    volver: '← All news',
    ctaIndiceH: 'Shall we look at it on your shop?',
    ctaIndiceP: 'In 20 minutes we show you how your full cycle would look inside the system, using your own numbers.',
    ctaPostH: 'See it running on your data',
    ctaPostP: 'A short demo, built around your case.',
    ctaBtn: 'Book a demo',
    rutaAria: 'Breadcrumb',
    fecha: (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB',
             { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
  },
};

/* Textos de un artículo en el idioma pedido. */
const txt = (a, idioma) => (idioma === 'en' ? a.en : a);

function minutos(a, idioma) {
  const t = txt(a, idioma).cuerpo.map(b => b.p || b.h2 || (b.ul || []).join(' ')).join(' ');
  return Math.max(2, Math.round(t.split(/\s+/).length / 200));
}

function cuerpoHTML(a, idioma) {
  return txt(a, idioma).cuerpo.map(b => {
    if (b.h2) return `        <h2>${esc(b.h2)}</h2>`;
    if (b.ul) return `        <ul>\n${b.ul.map(li => `          <li>${esc(li)}</li>`).join('\n')}\n        </ul>`;
    return `        <p>${esc(b.p)}</p>`;
  }).join('\n');
}

const FUENTES = '<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700&family=Roboto:wght@400;500;700&display=swap" rel="stylesheet">';
const ICONO = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  .split('\n').find(l => l.includes('rel="icon"'));

/* `o.base` es la ruta hasta la raíz del sitio; `o.home` hasta la
   portada del idioma; `o.alt` hasta la misma página en el otro idioma. */
function head(o) {
  return `<!DOCTYPE html>
<!-- Archivo generado por scripts/build-blog.js. No editar a mano. -->
<html lang="${o.lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(o.title)}</title>
<meta name="description" content="${attr(o.description)}">
<meta name="theme-color" content="#0C2E1E">
<link rel="canonical" href="${o.url}">
<link rel="alternate" hreflang="es" href="${o.urlEs}">
<link rel="alternate" hreflang="en" href="${o.urlEn}">
<link rel="alternate" hreflang="x-default" href="${o.urlEs}">

<meta property="og:type" content="${o.ogType}">
<meta property="og:site_name" content="${MARCA}">
<meta property="og:title" content="${attr(o.title)}">
<meta property="og:description" content="${attr(o.description)}">
<meta property="og:url" content="${o.url}">
<meta property="og:locale" content="${o.locale}">
<meta name="twitter:card" content="summary">

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${FUENTES}
${ICONO}
<link rel="stylesheet" href="${o.base}assets/site.css">
${o.jsonld}
</head>
<body data-lang-lock="${o.lang}" data-lang-alt="${o.alt}" data-home="${o.home}">
<div data-layout="header"></div>
<main id="main">`;
}

const pie = (base) => `</main>
<div data-layout="footer"></div>
<div data-layout="legal"></div>
<div data-layout="totop"></div>

<script src="${base}assets/config.js"></script>
<script src="${base}assets/i18n.js"></script>
<script src="${base}assets/layout.js"></script>
<script src="${base}assets/site-common.js"></script>
</body>
</html>
`;

const urlIndice = (i) => `${SITE}/${L[i].dir}/`;
const urlPost = (i, slug) => `${SITE}/${L[i].dir}/${slug}/`;

function escribir(rel, html) {
  const destino = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, html);
}

['es', 'en'].forEach(i => {
  const c = L[i];
  /* Profundidad: el índice de es cuelga de 1 carpeta y el de en de 2. */
  const hondoIndice = c.dir.split('/').length;
  const baseIndice = '../'.repeat(hondoIndice);
  const homeIndice = '../'.repeat(hondoIndice - 1) + 'index.html';

  /* ----- Índice ----- */
  const tarjetas = articulos.map(a => {
    const t = txt(a, i);
    return `        <article class="nov-card">
          <a class="nov-link" href="${a.slug}/">
            <span class="nov-tag">${esc(t.modulo)}</span>
            <h2>${esc(t.titulo)}</h2>
            <p>${esc(t.resumen)}</p>
            <span class="nov-meta"><time datetime="${a.fecha}">${c.fecha(a.fecha)}</time> · ${minutos(a, i)} ${c.lectura}</span>
          </a>
        </article>`;
  }).join('\n');

  const ldIndice = `<script type="application/ld+json">
{"@context":"https://schema.org","@type":"Blog","name":${JSON.stringify(c.seccion + ' · ' + MARCA)},
 "url":"${urlIndice(i)}","inLanguage":"${c.lang}",
 "description":${JSON.stringify(c.descBlog)},
 "blogPost":[${articulos.map(a => `{"@type":"BlogPosting","headline":${JSON.stringify(txt(a, i).titulo)},"url":"${urlPost(i, a.slug)}","datePublished":"${a.fecha}"}`).join(',')}]}
</script>`;

  escribir(`${c.dir}/index.html`, head({
    lang: c.lang, locale: c.locale,
    title: c.tituloIndice, description: c.descIndice,
    url: urlIndice(i), urlEs: urlIndice('es'), urlEn: urlIndice('en'),
    ogType: 'website', jsonld: ldIndice,
    base: baseIndice, home: homeIndice,
    alt: baseIndice + L[c.altDir === 'novedades' ? 'es' : 'en'].dir + '/',
  }) + `
  <section class="nov-hero">
    <div class="wrap">
      <span class="eyebrow">${esc(c.seccion)}</span>
      <h1>${esc(c.h1Indice)}</h1>
      <p class="section-lead">${esc(c.leadIndice)}</p>
      <div class="share share-dark" data-share data-share-title="${attr(c.tituloIndice)}"></div>
    </div>
  </section>

  <section class="nov-list">
    <div class="wrap">
      <div class="nov-grid">
${tarjetas}
      </div>
    </div>
  </section>

  <section class="cta-band">
    <div class="wrap">
      <h2>${esc(c.ctaIndiceH)}</h2>
      <p>${esc(c.ctaIndiceP)}</p>
      <a href="${homeIndice}#contacto" class="btn">${esc(c.ctaBtn)}</a>
    </div>
  </section>
` + pie(baseIndice));

  /* ----- Artículos ----- */
  const hondoPost = hondoIndice + 1;
  const basePost = '../'.repeat(hondoPost);
  const homePost = '../'.repeat(hondoPost - 1) + 'index.html';

  articulos.forEach((a, n) => {
    const t = txt(a, i);
    const otros = articulos.filter((_, j) => j !== n).slice(0, 2);

    const ld = `<script type="application/ld+json">
{"@context":"https://schema.org","@type":"BlogPosting",
 "headline":${JSON.stringify(t.titulo)},
 "description":${JSON.stringify(t.resumen)},
 "datePublished":"${a.fecha}","dateModified":"${a.fecha}",
 "inLanguage":"${c.lang}","author":{"@type":"Organization","name":"${MARCA}"},
 "publisher":{"@type":"Organization","name":"${MARCA}"},
 "mainEntityOfPage":{"@type":"WebPage","@id":"${urlPost(i, a.slug)}"}}
</script>
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
 {"@type":"ListItem","position":1,"name":${JSON.stringify(MARCA)},"item":"${SITE}/${i === 'en' ? 'en/' : ''}"},
 {"@type":"ListItem","position":2,"name":${JSON.stringify(c.seccion)},"item":"${urlIndice(i)}"},
 {"@type":"ListItem","position":3,"name":${JSON.stringify(t.titulo)}}]}
</script>`;

    const relacionados = otros.map(o => `          <a class="rel-card" href="../${o.slug}/">
            <span class="nov-tag">${esc(txt(o, i).modulo)}</span>
            <strong>${esc(txt(o, i).titulo)}</strong>
          </a>`).join('\n');

    escribir(`${c.dir}/${a.slug}/index.html`, head({
      lang: c.lang, locale: c.locale,
      title: t.titulo + ' · ' + MARCA, description: t.resumen,
      url: urlPost(i, a.slug), urlEs: urlPost('es', a.slug), urlEn: urlPost('en', a.slug),
      ogType: 'article', jsonld: ld,
      base: basePost, home: homePost,
      alt: basePost + L[c.altDir === 'novedades' ? 'es' : 'en'].dir + '/' + a.slug + '/',
    }) + `
  <article class="post">
    <header class="post-hero">
      <div class="wrap-sm">
        <nav class="crumbs" aria-label="${attr(c.rutaAria)}">
          <a href="../">${esc(c.seccion)}</a> <span aria-hidden="true">›</span> <span>${esc(t.modulo)}</span>
        </nav>
        <h1>${esc(t.titulo)}</h1>
        <p class="post-meta"><time datetime="${a.fecha}">${c.fecha(a.fecha)}</time> · ${minutos(a, i)} ${c.lectura}</p>
      </div>
    </header>

    <div class="post-body">
      <div class="wrap-sm">
${cuerpoHTML(a, i)}

        <div class="share" data-share data-share-title="${attr(t.titulo)}"></div>
      </div>
    </div>
  </article>

  <section class="post-rel">
    <div class="wrap-sm">
      <h2 class="rel-h">${esc(c.seguirLeyendo)}</h2>
      <div class="rel-grid">
${relacionados}
      </div>
      <a class="post-back" href="../">${esc(c.volver)}</a>
    </div>
  </section>

  <section class="cta-band">
    <div class="wrap">
      <h2>${esc(c.ctaPostH)}</h2>
      <p>${esc(c.ctaPostP)}</p>
      <a href="${homePost}#contacto" class="btn">${esc(c.ctaBtn)}</a>
    </div>
  </section>
` + pie(basePost));
  });
});

/* ---------- Sitemap ---------- */
const hoy = new Date().toISOString().slice(0, 10);
const par = (es, en) => `    <xhtml:link rel="alternate" hreflang="es" href="${es}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${en}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${es}"/>`;

const entrada = (loc, mod, es, en) => `  <url>
    <loc>${loc}</loc>
    <lastmod>${mod}</lastmod>
${par(es, en)}
  </url>`;

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Generado por scripts/build-blog.js. /gracias/ y /thank-you/ no van aquí: llevan noindex. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entrada(SITE + '/', hoy, SITE + '/', SITE + '/en/')}
${entrada(SITE + '/en/', hoy, SITE + '/', SITE + '/en/')}
${entrada(urlIndice('es'), articulos[0].fecha, urlIndice('es'), urlIndice('en'))}
${entrada(urlIndice('en'), articulos[0].fecha, urlIndice('es'), urlIndice('en'))}
${articulos.map(a => [
  entrada(urlPost('es', a.slug), a.fecha, urlPost('es', a.slug), urlPost('en', a.slug)),
  entrada(urlPost('en', a.slug), a.fecha, urlPost('es', a.slug), urlPost('en', a.slug)),
].join('\n')).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemap);

/* ---------- llms.txt ----------
   Resumen del sitio en Markdown para asistentes de IA. No es un
   estándar oficial ni lo usa Google; lo leen algunos buscadores y
   agentes. Se genera aquí para que no se desfase al añadir artículos. */
const llms = `# ${MARCA}

> Software de gestión integral para talleres de chapa y pintura. Cubre el ciclo completo del vehículo: recepción con firma digital, peritaje de daños sobre un esquema visual, documentación con fotos y vídeos, seguimiento del estado de la reparación, vehículos de cortesía y entrega, con portal de cliente en tiempo real y asistente de IA por voz y chat.

Para quién es: talleres de chapa y pintura en España, desde el taller independiente de una sola sede hasta grupos multi-taller y concesionarios multi-marca, cada uno con su instancia aislada y marca propia.

Modelo de precio: suscripción mensual plana por taller, con usuarios ilimitados y sin coste por usuario. El asistente de IA va incluido, no como extra de pago; también se admite usar una clave propia de un proveedor de IA sin coste añadido. Los importes no se publican en la web: se piden por el formulario de contacto. Sin permanencia y con los datos alojados en la Unión Europea.

Idiomas: todo el sitio está en español e inglés. Cada artículo tiene su equivalente en el otro idioma, enlazados con hreflang.

## Páginas

- [Portada](${SITE}/): propuesta de valor, los ocho módulos del producto, las seis etapas del ciclo del vehículo, portal de cliente y asistente de IA, planes y preguntas frecuentes.
- [Home (English)](${SITE}/en/): the same information in English.
- [Novedades](${urlIndice('es')}): un artículo por módulo, explicando qué resuelve y qué queda registrado.
- [News (English)](${urlIndice('en')}): one article per module.

## Artículos sobre las funcionalidades

${articulos.map(a => `- [${a.titulo}](${urlPost('es', a.slug)}): ${a.resumen}\n  - English: [${a.en.titulo}](${urlPost('en', a.slug)})`).join('\n')}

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
`;
fs.writeFileSync(path.join(ROOT, 'llms.txt'), llms);

console.log(`Generados: 2 índices y ${articulos.length * 2} artículos (es + en). sitemap.xml y llms.txt actualizados.`);
