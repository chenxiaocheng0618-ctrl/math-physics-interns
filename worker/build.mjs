import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const paths = [
  'index.html',
  'styles.css',
  'fit.js',
  'company-types.js',
  'orbit.js',
  'share-card.js',
  'app.js',
  'icon.svg',
  'og-cover.svg',
  'data/catalog.json',
  'data/update-log.json',
];
const assets = Object.fromEntries(
  await Promise.all(
    paths.map(async (path) => [path, await readFile(new URL('public/' + path, root), 'utf8')])
  )
);
const catalog = JSON.parse(assets['data/catalog.json']);
const seed = catalog.jobs || [];
const server = new URL('dist/server/', root);
await mkdir(fileURLToPath(server), { recursive: true });
const worker = await readFile(new URL('index.mjs', import.meta.url), 'utf8');
await writeFile(
  new URL('index.js', server),
  'const assets = ' +
    JSON.stringify(assets) +
    ';\nconst seed = ' +
    JSON.stringify(seed) +
    ';\n' +
    assets['fit.js'] +
    '\n' +
    assets['company-types.js'] +
    '\n' +
    worker
);
console.log('Built worker bundle with', seed.length, 'seed roles.');
