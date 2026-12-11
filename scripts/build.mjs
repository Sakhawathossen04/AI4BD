import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(root, 'src');
const dist = resolve(root, 'dist');
const read = (name) => readFile(resolve(src, name), 'utf8');
const json = async (name) => JSON.parse(await read(name));
const escape = (s) => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
// .env.local is local convenience only; existing process/Vercel variables take precedence.
if (existsSync(resolve(root, '.env.local'))) process.loadEnvFile(resolve(root, '.env.local'));
const defaults = await json('config/defaults.json');
const setting = (name, fallback) => process.env[name] ?? fallback;
function https(value, name, optional = false) {
  if (optional && !value) return '';
  let url;
  try { url = new URL(value); } catch { throw Error(`${name} must be a valid HTTPS URL`); }
  if (url.protocol !== 'https:' || url.username || url.password) throw Error(`${name} must be a valid HTTPS URL without credentials`);
  return url.href;
}
const contactEmail = setting('AI4BD_CONTACT_EMAIL', defaults.contactEmail);
if (!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(contactEmail) || /[?&#%]/.test(contactEmail)) throw Error('AI4BD_CONTACT_EMAIL must be a valid plain email address');
const cfg = {
  contactEmail,
  applicationUrl: https(setting('AI4BD_APPLICATION_URL', defaults.applicationUrl), 'AI4BD_APPLICATION_URL'),
  partnershipEndpoint: https(setting('AI4BD_PARTNERSHIP_ENDPOINT', defaults.partnershipEndpoint), 'AI4BD_PARTNERSHIP_ENDPOINT', true),
  newsletterEndpoint: https(setting('AI4BD_NEWSLETTER_ENDPOINT', defaults.newsletterEndpoint), 'AI4BD_NEWSLETTER_ENDPOINT', true),
  checkoutEndpoint: https(setting('AI4BD_CHECKOUT_ENDPOINT', defaults.checkoutEndpoint), 'AI4BD_CHECKOUT_ENDPOINT', true),
  checkoutOrigins: [...new Set(setting('AI4BD_CHECKOUT_ORIGINS', '').split(',').map(s=>s.trim()).filter(Boolean).map(s=>{
    const url = new URL(https(s, 'AI4BD_CHECKOUT_ORIGINS')); if (url.pathname !== '/' || url.search || url.hash) throw Error('Checkout allowlist must contain origins only'); return url.origin;
  }))]
};
if (cfg.checkoutEndpoint && !cfg.checkoutOrigins.length) throw Error('Configure AI4BD_CHECKOUT_ORIGINS before enabling checkout');
const siteUrl = https(setting('AI4BD_SITE_URL', ''), 'AI4BD_SITE_URL', true);
if (siteUrl && new URL(siteUrl).href !== new URL(siteUrl).origin + '/') throw Error('AI4BD_SITE_URL must be the site origin (no path or query)');
const indexing = setting('AI4BD_ENABLE_INDEXING', 'false') === 'true' && process.env.VERCEL_ENV !== 'preview';
if (indexing && !siteUrl) throw Error('AI4BD_SITE_URL required when indexing is enabled');
const pages = await json('config/pages.json');
pages.push({file:'404.html', title:'Page not found | AI4BD', description:'Page not found.'});
const [layout, header, footer] = await Promise.all(['templates/layout.html','partials/header.html','partials/footer.html'].map(read));
await rm(dist, {recursive:true, force:true});
for (const dir of ['assets/css','assets/js','assets/images']) await mkdir(resolve(dist, dir), {recursive:true});
await cp(resolve(src,'images'), resolve(dist,'assets/images'), {recursive:true});
await cp(resolve(src,'styles/main.css'), resolve(dist,'assets/css/main.css'));
await writeFile(resolve(dist,'assets/js/config.js'), `/* Public settings: never add secrets here. */\nwindow.AI4BD_CONFIG = Object.freeze(${JSON.stringify(cfg,null,2)});\n`);
const modules = await Promise.all(['navigation','simulator','partnership','donation','forms','app'].map(n=>read(`scripts/${n}.js`)));
await writeFile(resolve(dist,'assets/js/app.js'), `'use strict';\n(() => {\n${modules.join('\n')}\n})();\n`);
function transform(html) {
  return html.replaceAll(/assets\/(?!images\/)([^"\s]+\.svg)/g, 'assets/images/$1')
    .replaceAll(defaults.contactEmail, escape(cfg.contactEmail))
    .replaceAll(defaults.applicationUrl, escape(cfg.applicationUrl));
}
for (const page of pages) {
  const pageHeader = page.file === 'index.html' ? header.replace('href="index.html" aria-label="AI4BD home"', 'href="index.html" aria-current="page" aria-label="AI4BD home"') : header.replace(`href="${page.file}"`, `href="${page.file}" aria-current="page"`);
  const canonical = siteUrl && page.file !== '404.html' ? new URL(page.file === 'index.html' ? '/' : page.file, siteUrl).href : '';
  const seo = [(!indexing || page.file === '404.html') ? '<meta name="robots" content="noindex,nofollow">' : '<meta name="robots" content="index,follow">', canonical ? `<link rel="canonical" href="${escape(canonical)}">` : '', `<meta property="og:title" content="${escape(page.title)}">`, `<meta property="og:description" content="${escape(page.description)}">`, '<meta property="og:type" content="website">'].filter(Boolean).join('\n  ');
  const data = { TITLE:escape(page.title), DESCRIPTION:escape(page.description), SEO:seo, HEADER:pageHeader, CONTENT:await read(`pages/${page.file}`), FOOTER:footer };
  // A single replacement pass prevents template tokens in user content from being evaluated.
  let html = transform(layout.replace(/\{\{([A-Z]+)\}\}/g, (_,key)=>data[key] ?? (()=>{throw Error(`Unknown template token: ${key}`)})()));
  // Root-relative asset and link URLs on 404 pages also work on deep missing routes.
  if (page.file === '404.html') html = html.replace(/(href|src)="(?![a-z]+:|\/|#)([^" ]+)"/g, '$1="/$2"');
  await writeFile(resolve(dist,page.file),html);
}
await writeFile(resolve(dist,'robots.txt'), indexing ? `User-agent: *\nAllow: /\nSitemap: ${siteUrl}sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
if (indexing) await writeFile(resolve(dist,'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pages.filter(p=>p.file!=='404.html').map(p=>`  <url><loc>${escape(new URL(p.file==='index.html'?'/' : p.file, siteUrl).href)}</loc></url>`).join('\n')+'\n</urlset>\n');
console.log(`Built ${pages.length} pages into dist/ (indexing: ${indexing ? 'on' : 'off'}).`);
