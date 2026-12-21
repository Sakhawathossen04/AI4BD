import { rm, cp, access, readdir } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { photos } from '../src/catalog.mjs'
import { knownPaths } from '../src/public.mjs'
for (const dir of ['src', 'api', 'public/assets', 'scripts']) {
  for (const name of await readdir(dir))
    if (/\.m?js$/.test(name))
      execFileSync(process.execPath, ['--check', dir + '/' + name])
}
for (const name of [
  ...photos.map((n) => 'images/' + n + '.jpg'),
  'site.css',
  'courses.css',
  'images/shalik.svg',
  'shalik-workbook.txt',
  'field.js',
  'client.js',
  'portal.js',
  'portal.css',
  'simulator.js',
  'legacy.js',
  'images/favicon.svg',
  ...[1, 2, 3].map((i) => 'images/track-' + i + '.svg'),
])
  await access('public/assets/' + name)
await rm('dist', { recursive: true, force: true })
await cp('public', 'dist', { recursive: true })
console.log('Assets ready. Server-rendered base routes:', knownPaths.length)
