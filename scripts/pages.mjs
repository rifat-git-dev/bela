/* Builds the GitHub Pages copy of the site into ./out. Usage: npm run build:pages */
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, renameSync, rmdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const base = process.env.PAGES_BASE || '/bela';
execSync('npx next build', { stdio: 'inherit', env: { ...process.env, PAGES_BASE: base } });

/* On Windows the build writes "__next.map/__PAGE__.txt", but the site asks for "__next.map.__PAGE__.txt". */
function flatten(dir, page, prefix) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const from = join(dir, e.name), name = `${prefix}.${e.name}`;
    if (e.isDirectory()) flatten(from, page, name); else if (!existsSync(join(page, name))) renameSync(from, join(page, name));
  }
  if (!readdirSync(dir).length) rmdirSync(dir);
}
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) if (e.isDirectory() && e.name !== '_next') e.name.startsWith('__next.') ? flatten(join(dir, e.name), dir, e.name) : walk(join(dir, e.name));
}
walk('out');
writeFileSync('out/.nojekyll', '');
console.log(`Ready in ./out for ${base}/`);
