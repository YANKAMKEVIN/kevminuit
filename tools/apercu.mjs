// Aperçu rapide des scènes SVG (développement) : node tools/apercu.mjs [sortie]
import { build } from 'esbuild';
import { writeFileSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const out = process.argv[2] ?? '/tmp/apercu';
mkdirSync(out, { recursive: true });
await build({ entryPoints: ['tools/apercu-entree.ts'], bundle: true, platform: 'node', format: 'esm', outfile: `${out}/entree.mjs`, logLevel: 'error' });
const { scenes } = await import(`${out}/entree.mjs?${Date.now()}`);
const nav = await chromium.launch();
const page = await nav.newPage({ viewport: { width: 450, height: 600 } });
for (const [nom, svg] of Object.entries(scenes)) {
  await page.setContent(`<body style="margin:0;background:#000">${svg.replace('class="scene-svg"', 'class="scene-svg" width="450" height="600"')}</body>`);
  await page.screenshot({ path: `${out}/${nom}.png` });
}
await nav.close();
console.log(Object.keys(scenes).join(' '));
