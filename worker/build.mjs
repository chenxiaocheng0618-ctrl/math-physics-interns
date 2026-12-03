import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const paths = ['index.html', 'styles.css', 'orbit.js', 'app.js', 'catalog.js', 'fit.js', 'company-types.js', 'hardware.js', 'internet.js', 'research.js'];
const assets = Object.fromEntries(await Promise.all(paths.map(async path => [
  path, await readFile(new URL('public/' + path, root), 'utf8')
])));
const fallback = {};
for (const path of ['hardware.js', 'internet.js', 'research.js']) new Function('window', assets[path])(fallback);
const seed = Object.values(fallback).flat().map(job => ({...job, checkedOn:'2026-12-03', status:'active'}));
const server = new URL('dist/server/', root);
await mkdir(fileURLToPath(server), {recursive:true});
const worker = await readFile(new URL('index.mjs',import.meta.url), 'utf8');
await writeFile(new URL('index.js', server), 'const assets = '+JSON.stringify(assets)+';\nconst seed = '+JSON.stringify(seed)+';\n'+assets['fit.js']+'\n'+assets['company-types.js']+'\n'+worker);
