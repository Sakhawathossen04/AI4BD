import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve, relative, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const pages = readdirSync(dist).filter(f => f.endsWith('.html'));
const read = file => readFileSync(resolve(dist, file), 'utf8');
const ids = html => [...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
const resolvePath = pathname => decodeURIComponent(pathname === '/' ? '/index.html' : pathname).replace(/^\//,'');

test('all eight website pages and custom 404 are built', () => {
  assert.deepEqual(pages.sort(), ['404.html','about.html','contact.html','donate.html','index.html','partner.html','privacy.html','programs.html','terms.html']);
});
for (const file of pages) {
  test(`${file}: metadata, IDs, forms and local targets`, () => {
    const html = read(file);
    assert.equal((html.match(/<h1\b/g)||[]).length, 1);
    assert.match(html, /<title>[^<]+\| AI4BD<\/title>/);
    assert.match(html, /<meta name="description" content="[^"]+"/);
    assert.match(html, /<meta name="viewport"/);
    assert.ok(!/\{\{[A-Z]+\}\}/.test(html),'unresolved template token');
    assert.ok(!html.includes('data-legacy-impact'),'unapproved claims must not be shipped');
    const pageIds = ids(html);
    assert.equal(pageIds.length,new Set(pageIds).size,'duplicate IDs');
    for(const match of html.matchAll(/<(?:form)\b[^>]*>[\s\S]*?<\/form>/g)) {
      assert.match(match[0], /<form\b[^>]*method="post"/);
      assert.match(match[0], /<button\b[^>]*type="submit"[^>]*disabled/);
    }
    for(const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      const value = match[1].replaceAll('&amp;','&');
      const url = new URL(value,`https://ai4bd.test/${file}`);
      if(url.origin!=='https://ai4bd.test') continue;
      const name = resolvePath(url.pathname);
      const target=resolve(dist,name);
      assert.ok(target.startsWith(dist+sep), `${file}: path escapes dist`);
      assert.ok(existsSync(target), `${file}: broken target ${value}`);
      if(url.hash) assert.ok(ids(read(name)).includes(decodeURIComponent(url.hash.slice(1))),`${file}: broken fragment ${value}`);
    }
  });
}
test('browser scripts pass Node syntax validation', () => {
  for(const file of ['assets/js/config.js','assets/js/app.js']) execFileSync(process.execPath,['--check',resolve(dist,file)]);
});
test('only deployable static files are emitted', () => {
  for(const entry of readdirSync(dist,{recursive:true})) {
    assert.ok(!/(?:^|[\\/])(?:\.env|node_modules|docs|tests|\.git|src)(?:[\\/]|$)/.test(entry),entry);
  }
  assert.ok(existsSync(resolve(dist,'robots.txt')));
});
test('Vercel settings match the build', () => {
  const cfg=JSON.parse(readFileSync(resolve(root,'vercel.json'),'utf8'));
  assert.equal(cfg.framework,null);assert.equal(cfg.buildCommand,'npm run build');assert.equal(cfg.outputDirectory,'dist');
});
test('local HTTP preview serves pages, assets and real 404 responses', {timeout:10000}, async () => {
  const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');const port=probe.address().port;await new Promise(r=>probe.close(r));
  const child=spawn(process.execPath,[resolve(root,'scripts/serve.mjs')],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
  try {
    await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Preview server exited early');})]);
    const base=`http://127.0.0.1:${port}`;
    const rootRes=await fetch(base);assert.equal(rootRes.status,200);assert.match(await rootRes.text(),/<h1/);
    for(const name of pages.filter(p=>p!=='404.html')) assert.equal((await fetch(`${base}/${name}`)).status,200,name);
    const js=await fetch(`${base}/assets/js/app.js`);assert.equal(js.status,200);assert.match(js.headers.get('content-type'),/javascript/);assert.equal(js.headers.get('x-content-type-options'),'nosniff');
    const missing=await fetch(`${base}/unknown/deep/path`);assert.equal(missing.status,404);assert.match(await missing.text(),/This page could not be found/);
    assert.equal((await fetch(`${base}/.env.example`)).status,404);
    assert.equal((await fetch(`${base}/`,{method:'POST',body:'test'})).status,405);
    const head=await fetch(base,{method:'HEAD'});assert.equal(head.status,200);assert.equal(await head.text(),'');
  } finally { child.kill(); }
});
