/* ============================================================
   Genera la sección de novedades a partir de contenido/articulos.json.

       node scripts/build-blog.js

   Produce:
     novedades/index.html            índice de artículos
     novedades/<slug>/index.html     cada artículo
     sitemap.xml                     portada, /en/, índice y artículos

   Los artículos son solo en español: el blog se dirige al taller
   español. La portada sigue siendo bilingüe; el enlace a novedades
   se oculta en la versión inglesa (ver site.css).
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

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s) => esc(s).replace(/"/g, '&quot;');

const MESES = ['enero','febrero','marzo','abril','mayo','junio',
               'julio','agosto','septiembre','octubre','noviembre','diciembre'];
function fechaLarga(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  return `${d} de ${MESES[m - 1]} de ${a}`;
}

/* Minutos de lectura, a 200 palabras por minuto. */
function minutos(art) {
  const txt = art.cuerpo.map(b => b.p || b.h2 || (b.ul || []).join(' ')).join(' ');
  return Math.max(2, Math.round(txt.split(/\s+/).length / 200));
}

function cuerpoHTML(art) {
  return art.cuerpo.map(b => {
    if (b.h2) return `        <h2>${esc(b.h2)}</h2>`;
    if (b.ul) return `        <ul>\n${b.ul.map(li => `          <li>${esc(li)}</li>`).join('\n')}\n        </ul>`;
    return `        <p>${esc(b.p)}</p>`;
  }).join('\n');
}

/* Cabecera común de cada página de la sección. `base` es la ruta
   relativa hasta la raíz del sitio ('../' o '../../'). */
function head(o, base) {
  return `<!DOCTYPE html>
<!-- Archivo generado por scripts/build-blog.js. No editar a mano. -->
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(o.title)}</title>
<meta name="description" content="${attr(o.description)}">
<meta name="theme-color" content="#0C2E1E">
<link rel="canonical" href="${o.url}">

<meta property="og:type" content="${o.ogType}">
<meta property="og:site_name" content="${MARCA}">
<meta property="og:title" content="${attr(o.ogTitle || o.title)}">
<meta property="og:description" content="${attr(o.description)}">
<meta property="og:url" content="${o.url}">
<meta property="og:locale" content="es_ES">
<meta name="twitter:card" content="summary">

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700&family=Roboto:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='12' fill='%237EC242'/%3E%3Cpath d='M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z' fill='none' stroke='%230C2E1E' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' transform='translate(5 5) scale(0.58)'/%3E%3C/svg%3E">
<link rel="stylesheet" href="${base}assets/site.css">
${o.jsonld}
</head>
<body data-lang-lock="es" data-home="${base}index.html">
<div data-layout="header"></div>
<main id="main">`;
}

function pie(base) {
  return `</main>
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
}

/* ---------- Índice ---------- */
const tarjetas = articulos.map(a => `        <article class="nov-card">
          <a class="nov-link" href="${a.slug}/">
            <span class="nov-tag">${esc(a.modulo)}</span>
            <h2>${esc(a.titulo)}</h2>
            <p>${esc(a.resumen)}</p>
            <span class="nov-meta"><time datetime="${a.fecha}">${fechaLarga(a.fecha)}</time> · ${minutos(a)} min de lectura</span>
          </a>
        </article>`).join('\n');

const ldIndice = `<script type="application/ld+json">
{"@context":"https://schema.org","@type":"Blog","name":"Novedades · ${MARCA}",
 "url":"${SITE}/novedades/",
 "description":"Cómo funciona cada módulo del software, explicado para talleres de chapa y pintura.",
 "blogPost":[${articulos.map(a => `{"@type":"BlogPosting","headline":${JSON.stringify(a.titulo)},"url":"${SITE}/novedades/${a.slug}/","datePublished":"${a.fecha}"}`).join(',')}]}
</script>`;

const indice = head({
  title: 'Novedades · ' + MARCA,
  description: 'Cómo funciona cada módulo del software de gestión para talleres de chapa y pintura: recepción digital, peritaje de daños, seguimiento, cortesía, portal del cliente y entrega.',
  url: SITE + '/novedades/',
  ogType: 'website',
  jsonld: ldIndice,
}, '../') + `
  <section class="nov-hero">
    <div class="wrap">
      <span class="eyebrow">Novedades</span>
      <h1>Cómo funciona cada pieza del sistema</h1>
      <p class="section-lead">Un artículo por módulo, escrito para quien está en el mostrador: qué resuelve, qué queda registrado y qué cambia en el día a día del taller.</p>
      <div class="share share-dark" data-share data-share-title="Novedades · ${attr(MARCA)}"></div>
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
      <h2>¿Lo vemos sobre tu taller?</h2>
      <p>Te enseñamos en 20 minutos cómo quedaría tu ciclo completo dentro del sistema, con tus propios números.</p>
      <a href="../index.html#contacto" class="btn">Solicitar una demo</a>
    </div>
  </section>
` + pie('../');

fs.mkdirSync(path.join(ROOT, 'novedades'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'novedades/index.html'), indice);

/* ---------- Artículos ---------- */
articulos.forEach((a, i) => {
  const url = `${SITE}/novedades/${a.slug}/`;
  const otros = articulos.filter((_, j) => j !== i).slice(0, 2);

  const ld = `<script type="application/ld+json">
{"@context":"https://schema.org","@type":"BlogPosting",
 "headline":${JSON.stringify(a.titulo)},
 "description":${JSON.stringify(a.resumen)},
 "datePublished":"${a.fecha}","dateModified":"${a.fecha}",
 "inLanguage":"es","author":{"@type":"Organization","name":"${MARCA}"},
 "publisher":{"@type":"Organization","name":"${MARCA}"},
 "mainEntityOfPage":{"@type":"WebPage","@id":"${url}"}}
</script>
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
 {"@type":"ListItem","position":1,"name":"Inicio","item":"${SITE}/"},
 {"@type":"ListItem","position":2,"name":"Novedades","item":"${SITE}/novedades/"},
 {"@type":"ListItem","position":3,"name":${JSON.stringify(a.titulo)}}]}
</script>`;

  const relacionados = otros.map(o => `          <a class="rel-card" href="../${o.slug}/">
            <span class="nov-tag">${esc(o.modulo)}</span>
            <strong>${esc(o.titulo)}</strong>
          </a>`).join('\n');

  const html = head({
    title: a.titulo + ' · ' + MARCA,
    description: a.resumen,
    url,
    ogType: 'article',
    jsonld: ld,
  }, '../../') + `
  <article class="post">
    <header class="post-hero">
      <div class="wrap-sm">
        <nav class="crumbs" aria-label="Ruta de navegación">
          <a href="../">Novedades</a> <span aria-hidden="true">›</span> <span>${esc(a.modulo)}</span>
        </nav>
        <h1>${esc(a.titulo)}</h1>
        <p class="post-meta"><time datetime="${a.fecha}">${fechaLarga(a.fecha)}</time> · ${minutos(a)} min de lectura</p>
      </div>
    </header>

    <div class="post-body">
      <div class="wrap-sm">
${cuerpoHTML(a)}

        <div class="share" data-share data-share-title="${attr(a.titulo)}"></div>
      </div>
    </div>
  </article>

  <section class="post-rel">
    <div class="wrap-sm">
      <h2 class="rel-h">Seguir leyendo</h2>
      <div class="rel-grid">
${relacionados}
      </div>
      <a class="post-back" href="../">← Todas las novedades</a>
    </div>
  </section>

  <section class="cta-band">
    <div class="wrap">
      <h2>Verlo funcionando con tus datos</h2>
      <p>Una demo corta, con tu caso concreto encima de la mesa.</p>
      <a href="../../index.html#contacto" class="btn">Solicitar una demo</a>
    </div>
  </section>
` + pie('../../');

  fs.mkdirSync(path.join(ROOT, 'novedades', a.slug), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'novedades', a.slug, 'index.html'), html);
});

/* ---------- Sitemap ---------- */
const hoy = new Date().toISOString().slice(0, 10);
const alt = `    <xhtml:link rel="alternate" hreflang="es" href="${SITE}/"/>
    <xhtml:link rel="alternate" hreflang="en" href="${SITE}/en/"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/>`;

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Generado por scripts/build-blog.js. /gracias/ y /thank-you/ no van aquí: llevan noindex. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>${SITE}/</loc>
    <lastmod>${hoy}</lastmod>
${alt}
  </url>
  <url>
    <loc>${SITE}/en/</loc>
    <lastmod>${hoy}</lastmod>
${alt}
  </url>
  <url>
    <loc>${SITE}/novedades/</loc>
    <lastmod>${articulos[0].fecha}</lastmod>
  </url>
${articulos.map(a => `  <url>
    <loc>${SITE}/novedades/${a.slug}/</loc>
    <lastmod>${a.fecha}</lastmod>
  </url>`).join('\n')}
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

Idiomas: español (principal) e inglés. Los artículos de la sección de novedades están solo en español.

## Páginas

- [Portada](${SITE}/): propuesta de valor, los ocho módulos del producto, las seis etapas del ciclo del vehículo, portal de cliente y asistente de IA, planes y preguntas frecuentes.
- [Home (English)](${SITE}/en/): la misma información en inglés.
- [Novedades](${SITE}/novedades/): un artículo por módulo, explicando qué resuelve y qué queda registrado.

## Artículos sobre las funcionalidades

${articulos.map(a => `- [${a.titulo}](${SITE}/novedades/${a.slug}/): ${a.resumen}`).join('\n')}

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

console.log(`novedades/index.html y ${articulos.length} artículos generados. sitemap.xml y llms.txt actualizados.`);
