// Renders public/og-image.png (1200×630) with Playwright: `npm run og-image`. The picture is the home page's cutaway
// (public/cutaway.svg) with the site's own fonts, so nothing is fetched from the network.
// Playwright is not a project dependency. The script uses an installed copy (`npx playwright install chromium`
// or a preinstalled one); set PLAYWRIGHT_MODULE / CHROMIUM_PATH to point at a specific install.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { site } from '../src/lib/site.mjs';

const require = createRequire(import.meta.url);
const candidates = [process.env.PLAYWRIGHT_MODULE, 'playwright', '/opt/node-tools/node_modules/playwright'].filter(Boolean);
let chromium;
for (const name of candidates) { try { ({ chromium } = require(name)); break; } catch {} }
if (!chromium) throw new Error('Playwright not found. Install it (npx playwright install chromium) or set PLAYWRIGHT_MODULE.');
const executablePath = process.env.CHROMIUM_PATH ?? (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

const data = (file, type) => `data:${type};base64,${fs.readFileSync(new URL(`../public/${file}`, import.meta.url)).toString('base64')}`;

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
  @font-face{font-family:Besley;src:url(${data('fonts/besley-latin-wght-normal.woff2', 'font/woff2')});font-weight:400 900}
  @font-face{font-family:'National Park';src:url(${data('fonts/national-park-latin-wght-normal.woff2', 'font/woff2')});font-weight:200 800}
  *{box-sizing:border-box;margin:0}
  body{position:relative;width:1200px;height:630px;overflow:hidden;background:#fff;color:#1a1a1a}
  .cutaway{position:absolute;left:-90px;bottom:-26px;width:1330px;display:block}
  .brand{position:absolute;left:44px;top:34px;display:flex;align-items:center;gap:16px;font:700 34px/1 Besley}
  .url{position:absolute;right:44px;top:42px;font:600 25px/1.2 'National Park'}
  h1{position:absolute;left:44px;top:110px;white-space:nowrap;font:700 42px/1.12 Besley}
</style></head><body>
<img class="cutaway" src="${data('cutaway.svg', 'image/svg+xml')}" alt="">
<div class="brand"><img src="${data('favicon.svg', 'image/svg+xml')}" width="52" height="52" alt="">${site.name}</div>
<p class="url">earthsciencelab.org</p>
<h1>${site.tagline}</h1>
</body></html>`;

const browser = await chromium.launch(executablePath ? { executablePath } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: new URL('../public/og-image.png', import.meta.url).pathname });
await browser.close();
console.log('Wrote public/og-image.png (1200×630).');
