// Runs after `npm run build`. Makes a real HTML file (with title, description, text and structured data)
// for each public page, plus sitemap.xml and robots.txt, so search engines and AI tools can read them
// without running JavaScript. The React app still takes over as soon as the page loads.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONTENT_PAGES, STATIC_PAGES, TRAINING_PAGES, GUIDE_PAGES, SITE_URL, SITE_NAME } from '../src/content/pages.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const template = await readFile(join(dist, 'index.html'), 'utf8');
const DATE = '2026-12-10';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const url = (path) => SITE_URL + (path === '/' ? '/' : path);
const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

const nav = `<nav aria-label="Main"><a href="/">${SITE_NAME}</a> · <a href="/chess-training-for-club-players">Chess training for club players</a> · <a href="/chess-training-for-advanced-players">Chess training for advanced players</a> · <a href="/guides">Guides</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/contact">Contact</a></nav>`;

function bodyFor(page) {
  if (page.path === '/') {
    return `${nav}<main><h1>${esc(page.h1)}</h1><p>${esc(page.intro)}</p>
<h2>Chess training for your level</h2>
<ul>${TRAINING_PAGES.map((p) => `<li><a href="${p.path}">${esc(p.h1)}</a>: ${esc(p.summary)}</li>`).join('')}</ul>
<h2>Guides</h2>
<ul>${GUIDE_PAGES.map((p) => `<li><a href="${p.path}">${esc(p.h1)}</a></li>`).join('')}</ul></main>`;
  }
  if (!page.body) return `${nav}<main><h1>${esc(page.h1)}</h1><p>${esc(page.description)}</p></main>`;
  const sections = page.body.map(([h, ps]) => `<section><h2>${esc(h)}</h2>${ps.map((p) => `<p>${esc(p)}</p>`).join('')}</section>`).join('');
  const faq = page.faq ? `<section><h2>Frequently asked questions</h2>${page.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>` : '';
  const related = (page.related ?? []).map((p) => CONTENT_PAGES.find((c) => c.path === p)).filter(Boolean);
  const rel = related.length ? `<section><h2>Keep reading</h2><ul>${related.map((r) => `<li><a href="${r.path}">${esc(r.h1)}</a></li>`).join('')}</ul></section>` : '';
  return `${nav}<main><article class="legal-page guides"><h1>${esc(page.h1)}</h1>${sections}${faq}<p><a href="/">Review a game on ${SITE_NAME}</a></p>${rel}</article></main>`;
}

function jsonFor(page) {
  const out = [];
  if (page.path === '/') {
    out.push(ld({ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, alternateName: ['LineCheck', 'LineCheck Review', 'LineCheck Review.com', 'linecheckreview.com'], url: url('/') }));
    out.push(ld({ '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: SITE_NAME, applicationCategory: 'EducationalApplication', operatingSystem: 'Any (web browser)', description: page.description, url: url('/'), offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }));
  } else if (page.body) {
    out.push(ld({ '@context': 'https://schema.org', '@type': 'Article', headline: page.h1, description: page.description, datePublished: DATE, dateModified: DATE, mainEntityOfPage: url(page.path), author: { '@type': 'Organization', name: SITE_NAME }, publisher: { '@type': 'Organization', name: SITE_NAME } }));
    out.push(ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: url('/') }, { '@type': 'ListItem', position: 2, name: 'Guides', item: url('/guides') }, { '@type': 'ListItem', position: 3, name: page.h1, item: url(page.path) }] }));
    if (page.faq) out.push(ld({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: page.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }));
  }
  return out.join('\n');
}

function render(page) {
  const title = page.title.includes('LineCheck') ? page.title : `${page.title} | ${SITE_NAME}`;
  const head = [
    `<link rel="canonical" href="${url(page.path)}" />`,
    `<meta property="og:url" content="${url(page.path)}" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta name="twitter:card" content="summary" />`,
    jsonFor(page),
  ].join('\n    ');
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(page.description)}" />`)
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(title)}" />`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(page.description)}" />`)
    .replace('</head>', `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${bodyFor(page)}</div>`);
  return html;
}

const pages = [...STATIC_PAGES, ...CONTENT_PAGES];
for (const page of pages) {
  const file = page.path === '/' ? join(dist, 'index.html') : join(dist, page.path, 'index.html');
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, render(page));
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${url(p.path)}</loc><lastmod>${DATE}</lastmod></url>`).join('\n')}\n</urlset>\n`;
await writeFile(join(dist, 'sitemap.xml'), sitemap);
await writeFile(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /login\nDisallow: /settings\nDisallow: /training/\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
console.log(`Prerendered ${pages.length} pages, sitemap.xml and robots.txt for ${SITE_URL}`);
