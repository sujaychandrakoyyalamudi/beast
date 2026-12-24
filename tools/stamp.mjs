// tools/stamp.mjs — run before each commit that changes the site:  node tools/stamp.mjs
// Not a build step (the site runs without it). It fills the service worker's file list from the files on
// disk and derives its VERSION from their contents, so installed copies notice that an update exists.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] || '.';
const SKIP = /(^|\/)\.|^(sw\.js$|node_modules\/|tools\/|tests?\/|docs\/|cal\/|splash\/)|\.md$|^(LICENSE|package(-lock)?\.json)$/;
const walk = (dir = '') =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => {
    const path = dir + e.name + (e.isDirectory() ? '/' : '');
    return SKIP.test(path) ? [] : e.isDirectory() ? walk(path) : [path];
  });
const files = walk().sort();
const hash = createHash('sha256');
for (const f of files) hash.update(f + '\0').update(readFileSync(join(root, f)));
const sw = join(root, 'sw.js');
const old = readFileSync(sw, 'utf8');
hash.update(old.replace(/const VERSION = '.*?';/, '').replace(/const PRECACHE = \[[\s\S]*?\];/, '')); // worker logic counts too
const version = hash.digest('hex').slice(0, 10);
const list = files.map((f) => `  './${f === 'index.html' ? '' : f}',`).join('\n');
writeFileSync(
  sw,
  old.replace(/const VERSION = '.*?';/, `const VERSION = '${version}';`).replace(/const PRECACHE = \[[\s\S]*?\];/, `const PRECACHE = [\n${list}\n];`),
);
console.log(`version ${version}, ${files.length} files precached`);
