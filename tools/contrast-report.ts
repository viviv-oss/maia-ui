// maia-ui: writes docs/themes-contrast.md, the WCAG check of every bundled theme. Run: bun tools/contrast-report.ts
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { contrastReport, ThemeRegistry } from '../src/theme';

const themes = new ThemeRegistry().list();
const body = `# Theme contrast report

Written by \`bun tools/contrast-report.ts\`; a test fails if it is out of date. Text must reach WCAG AA (4.5:1) on the
field and raised panels; faint text, accents, signals, clip colours and cables are non-text UI and need 3:1.
"Scheme's own colour: yes" means the scheme wrote that value and maia-ui keeps it as written; derived colours are
nudged until they pass, so they never show here.

${contrastReport(themes)}
`;
writeFileSync(join(import.meta.dir, '../docs/themes-contrast.md'), body);
console.log(body);
