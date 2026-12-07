import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '..');
const publicDir = path.join(repoRoot, 'public');
const outputDir = path.resolve(repoRoot, '..', '..', 'outputs');
const outputFile = path.join(outputDir, '数理实习观测站-新版预览.html');

const readPub = (rel) => readFile(path.join(publicDir, rel), 'utf8');

const [html, css, fitJs, typesJs, orbitJs, shareJs, appJs, catalogJson, logJson, companiesJson] = await Promise.all([
  readPub('index.html'),
  readPub('styles.css'),
  readPub('fit.js'),
  readPub('company-types.js'),
  readPub('orbit.js'),
  readPub('share-card.js'),
  readPub('app.js'),
  readPub(path.join('data', 'catalog.json')),
  readPub(path.join('data', 'update-log.json')),
  readPub(path.join('data', 'companies.json')),
]);

const inlineScript = [
  'window.OFFLINE_CATALOG = ' + catalogJson.trim() + ';',
  'window.OFFLINE_UPDATE_LOG = ' + logJson.trim() + ';',
  'window.OFFLINE_COMPANIES = ' + companiesJson.trim() + ';',
  fitJs,
  typesJs,
  orbitJs,
  shareJs,
  appJs,
]
  .join('\n')
  .replace(/<\/script/gi, '<\\/script');

const bundled = html
  .replace('<link rel="icon" type="image/svg+xml" href="./icon.svg">', '')
  .replace('<link rel="stylesheet" href="styles.css">', () => `<style>${css}</style>`)
  .replace(/<script src="[a-z.-]+" defer><\/script>\s*/g, '')
  .replace('</body>', () => `<script>${inlineScript}</script></body>`);

await mkdir(outputDir, { recursive: true });
await writeFile(outputFile, bundled, 'utf8');
console.log('Generated offline preview:', outputFile);
