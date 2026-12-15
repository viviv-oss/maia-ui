// check:shape — checks every control folder (src/<group>/<control>/) against docs/PARADIGM.md.
// Warns only for now (exit 0); `--strict` exits 1 on any warning, for when every group has moved.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '..');
const SRC = join(ROOT, 'src');
const GROUPS = ['audio', 'inputs', 'buttons', 'icons', 'layout', 'overlays', 'display', 'prefs', 'looks'];
const strict = process.argv.includes('--strict');

const warnings: string[] = [];
const warn = (where: string, what: string) => warnings.push(`${relative(ROOT, where)}: ${what}`);

const pascal = (kebab: string) => kebab.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');
const COLOUR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(\s*\d/g;
/** CSS with what may hold a literal taken out: comments, a control's own token declarations (`--sk-white: #2a2d36`)
 *  and var() fallbacks (`var(--fader-cap, rgba(...))`), the default a token falls back to. What is left must be tokens. */
function standingColours(css: string): string {
  let s = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[;{\s])--[\w-]+\s*:[^;{}]*/g, '$1');
  for (;;) {
    const at = s.search(/var\(--[\w-]+\s*,/);
    if (at < 0) return s;
    let depth = 0, end = at;
    for (; end < s.length; end++) { if (s[end] === '(') depth++; else if (s[end] === ')' && --depth === 0) break; }
    s = s.slice(0, at) + s.slice(end + 1);
  }
}
const IMPORT = /(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]/g;

let folders = 0;
for (const group of GROUPS) {
  const gdir = join(SRC, group);
  if (!existsSync(gdir)) continue;
  for (const name of readdirSync(gdir)) {
    const dir = join(gdir, name);
    if (!statSync(dir).isDirectory()) continue;
    folders++;
    const files = readdirSync(dir);
    const main = `${pascal(name)}.tsx`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) warn(dir, 'folder name is not kebab-case');
    if (!files.includes(main) && !files.includes(`${pascal(name)}.ts`)) warn(dir, `no ${main}`);
    if (!files.includes('README.md')) warn(dir, 'no README.md');
    if (!files.some((f) => f.endsWith('.test.tsx') || f.endsWith('.test.ts'))) warn(dir, 'no test');
    if (!files.some((f) => f.endsWith('.stories.tsx'))) warn(dir, 'no stories');

    for (const f of files) {
      const path = join(dir, f);
      const text = readFileSync(path, 'utf8');
      if (f.endsWith('.css')) {
        const hits = standingColours(text).match(COLOUR);
        if (hits) warn(path, `${hits.length} colour literal(s), use tokens (${[...new Set(hits)].slice(0, 4).join(' ')})`);
      }
      if (/\.tsx?$/.test(f) && !f.includes('.test.') && !f.includes('.stories.')) {
        for (const m of text.matchAll(IMPORT)) {
          const spec = m[1] ?? m[2];
          if (!spec || !spec.startsWith('.')) continue;
          const target = resolve(dirname(path), spec);
          const rel = relative(SRC, target).split('/');
          // Inside its own folder, src/lib, or a control's main file (another group's folder or a legacy forwarder).
          if (target.startsWith(dir + '/')) continue;
          if (rel[0] === 'lib' || rel[0] === 'components' || rel[0] === 'styles' || rel[0] === 'theme') continue;
          if (GROUPS.includes(rel[0]) && rel.length === 3 && rel[2] === pascal(rel[1])) continue;
          if (rel.length === 1) continue; // top-level src modules not yet moved to lib
          warn(path, `imports another control's internals: ${spec}`);
        }
      }
    }
  }
}

for (const w of warnings) console.log(`warn  ${w}`);
console.log(`check:shape: ${folders} control folder(s), ${warnings.length} warning(s)`);
if (strict && warnings.length) process.exit(1);
