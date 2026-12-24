import { readFile, mkdir, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
if (process.platform !== 'darwin' || process.arch !== 'arm64') throw Error('This example supports only macOS arm64');
const files = process.argv.slice(2);
if (files.length !== 2) throw Error('Usage: node scripts/prepare-sdk.mjs ROOT.tgz PLATFORM.tgz');
const lock = JSON.parse(await readFile(resolve(root, 'package-lock.json'), 'utf8'));
await mkdir(resolve(root, '.local-sdk'), { recursive: true });
for (const name of ['@persevie/grimoire-css-js', '@persevie/grimoire-css-js-darwin-arm64']) {
  const row = lock.packages['node_modules/' + name], expected = basename(row.resolved);
  const source = files.find(file => basename(file) === expected);
  if (!source) throw Error('Missing SDK tarball: ' + expected);
  const bytes = await readFile(source), actual = 'sha512-' + createHash('sha512').update(bytes).digest('base64');
  if (actual !== row.integrity) throw Error('Tarball differs from package-lock.json: ' + expected);
  await copyFile(source, resolve(root, '.local-sdk', expected));
}
console.log('SDK tarballs prepared. Run npm install --offline --ignore-scripts.');
