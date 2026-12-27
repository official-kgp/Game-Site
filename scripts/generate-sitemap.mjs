import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const pages = [
  '/',
  '/2027nye-bell',
  '/my-ema',
  '/holomemory-game',
  '/2027-omikuji',
  '/holox-fukuwarai',
  '/pc-builder',
];

const xmlEscape = (value) => value
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&apos;');

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
  .map((page) => `  <url><loc>${xmlEscape(`https://game.official-kgp.com${page}`)}</loc></url>`)
  .join('\n')}\n</urlset>\n`;

const targets = [
  join(projectRoot, 'client', 'public', 'sitemap.xml'),
  join(projectRoot, 'dist', 'public', 'sitemap.xml'),
];

for (const target of targets) {
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, xml, 'utf8');
}
