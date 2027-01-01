// Browser check for the website. Run: npm run verify
// Tests the real files with the vercel.json addresses. Any line under FAIL blocks release.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { resolve, dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '..'), out = join(here, 'output', 'screens');
await mkdir(out, { recursive: true });
const axe = await readFile(join(here, 'node_modules/axe-core/axe.min.js'), 'utf8');
const RW = Object.fromEntries((JSON.parse(readFileSync(join(root, 'vercel.json'))).rewrites || []).map((r) => [r.source, r.destination]));
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.xml': 'text/xml', '.txt': 'text/plain' };
const fileFor = (p) => { p = RW[p] || p; if (p === '/') p = '/index.html'; const f = join(root, p); return f.startsWith(root) && existsSync(f) && !statSync(f).isDirectory() ? f : null; };
const server = createServer(async (q, r) => { const f = fileFor(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f) { r.writeHead(404); return r.end('not found'); } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(await readFile(f)); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
// 404 console lines are ignored because the response check above already names every missing file
const PAGES = ['/', '/contact', '/terms', '/privacy', '/privacy.html', '/terms.html', '/making-the-pieces-fit', '/capability-brief', '/puzzler_card.html', '/5-things-to-know-about-a-fit-call', '/404.html'];
const fail = [], ok = [], links = new Set();
const t = (c, m) => (c ? ok : fail).push(m);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
async function open(path, w, h, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...extra }); const page = await ctx.newPage(); const errs = []; let bytes = 0; const media = [];
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|404 \(Not Found\)/.test(m.text())) errs.push(m.text()); });
  page.on('response', async (r) => { if (!r.url().startsWith(base)) return; if (r.status() >= 400 && !/_vercel/.test(r.url())) errs.push(r.status() + ' ' + r.url()); if (/\.mp4/.test(r.url())) media.push(r.url()); try { bytes += (await r.body()).length; } catch {} });
  await page.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: 'layout-shift', buffered: true }); });
  await page.goto(base + path, { waitUntil: 'load' }); await page.waitForTimeout(500);
  return { ctx, page, errs, media, bytes: () => bytes };
}
for (const p of PAGES) for (const [n, w, h] of [['phone', 375, 740], ['tablet', 768, 1024], ['laptop', 1280, 800], ['desktop', 1920, 1080]]) {
  const o = await open(p, w, h, { reducedMotion: 'reduce' }); const L = `${p} ${n}`;
  const html = await o.page.content();
  t(!o.errs.length, `${L} no errors ${o.errs.slice(0, 3)}`);
  t(await o.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${L} no sideways scroll`);
  if (n === 'phone') {
    t(!/calendly\.com|formspree\.io|usefathom/i.test(html), `${p} no old services`);
    t((html.match(/\/_vercel\/insights\/script\.js/g) || []).length === 1, `${p} visit counter once`);
    t(!/noindex/.test(html) || ['/404.html', '/puzzler_card.html'].includes(p), `${p} can be found by search`);
    for (const a of await o.page.$$eval('a[href]', (x) => x.map((a) => a.getAttribute('href')))) links.add(a.startsWith('#') ? p + a : a);
  }
  if (n === 'phone' || n === 'laptop') {
    await o.page.addScriptTag({ content: axe });
    const v = await o.page.evaluate(async () => (await axe.run()).violations.filter((x) => ['serious', 'critical'].includes(x.impact)).map((x) => x.id + ': ' + x.nodes.slice(0, 3).map((y) => y.target).join(' | ')));
    t(!v.length, `${L} accessibility ${v}`);
    await o.page.screenshot({ path: join(out, `${p.replace(/\W+/g, '_') || 'home'}-${n}.png`), fullPage: true });
  }
  await o.ctx.close();
}
// internal links and anchors
for (const l of links) { if (/^(https?:|mailto:|tel:)/.test(l) && !l.startsWith('https://puzzlerconsultingadvisory.com')) continue; const u = new URL(l, 'https://puzzlerconsultingadvisory.com/'); if (!/^https?:/.test(u.protocol)) continue; const f = fileFor(u.pathname); t(!!f, `link works ${l}`); if (f && u.hash.length > 1 && f.endsWith('.html')) t(new RegExp(`id="${u.hash.slice(1)}"`).test(readFileSync(f, 'utf8')), `anchor exists ${l}`); }
// weight, movement, clips only on click
for (const p of ['/', '/contact', '/making-the-pieces-fit']) { const o = await open(p, 375, 740); const a = o.bytes(); t(a <= 500 * 1024, `${p} first load ${Math.round(a / 1024)} KB`); t(!o.media.length, `${p} no clip before a click`); await o.page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } }); await o.page.waitForTimeout(600); const b = o.bytes(); t(b <= 1024 * 1024, `${p} after scrolling ${Math.round(b / 1024)} KB`); const c = await o.page.evaluate(() => window.__cls); t(c <= 0.1, `${p} layout shift ${c.toFixed(3)}`); await o.ctx.close(); }
// puzzle homepage: moving version, seven AI steps, simple version, music, keyboard
for (const [w, h] of [[375, 740], [1280, 800]]) {
  const o = await open('/', w, h, { reducedMotion: 'reduce' }), p = o.page, aud = []; p.on('request', (r) => { if (/music\.m4a/.test(r.url())) aud.push(r.url()); });
  t(await p.evaluate(() => document.body.classList.contains('live')), `moving version starts at ${w}`);
  await p.click(true ? '#quiet' : '#enter'); await p.waitForTimeout(200); t(!aud.length, `no music without a yes at ${w}`);
  let good = 0; for (let i = 0; i < 6; i++) { await p.evaluate((i) => document.querySelectorAll('#pieces button')[i].click(), i); const s = await p.evaluate(() => ({ v: !document.getElementById('panel').hidden, t: document.getElementById('pbody').innerText, f: document.activeElement.id })); if (s.v && s.t.length > 80 && s.f === 'ptitle') good++; await p.keyboard.press('Escape'); }
  t(good === 6, `six pieces open ${good} at ${w}`); t(await p.isVisible('#done'), `finish screen at ${w}`);
  await p.evaluate(() => document.querySelectorAll('#pieces button')[3].click()); await p.click('#pbody .more'); await p.waitForTimeout(100);
  good = 0; for (let i = 0; i < 7; i++) { await p.evaluate((i) => document.querySelectorAll('#pieces button')[6 + i].click(), i); if ((await p.innerText('#pbody')).includes(`Step ${i + 1} of 7`)) good++; await p.keyboard.press('Escape'); }
  t(good === 7, `seven steps open ${good} at ${w}`); await p.click('#back'); t(await p.isHidden('#back'), `back to first puzzle at ${w}`);
  if (true) { await p.click('#sound'); await p.waitForTimeout(300); t(aud.length > 0, `music loads only on request at ${w}`); }
  await p.click('#view'); t(await p.isVisible('#simple') && !(await p.isVisible('#pieces')), `simple version at ${w}`); t((await p.$$('#simple h2')).length >= 18, `all words in simple version at ${w}`);
  t(await p.evaluate(() => { const s = document.getElementById('simple').innerText; const e = s.indexOf('examples, not client results'); return e > 0 && e < s.indexOf('We bid on everything') && s.includes('not legal or insurance advice'); }), `notes in the right place at ${w}`);
  t(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `simple version no sideways scroll at ${w}`);
  await p.addScriptTag({ content: axe }); const v = await p.evaluate(async () => (await axe.run()).violations.filter((x) => ['serious', 'critical'].includes(x.impact)).map((x) => x.id)); t(!v.length, `simple version accessibility ${v} at ${w}`);
  t(!o.errs.length, `puzzle no errors ${o.errs}`); await o.ctx.close();
}
// phone menu and old addresses
{ const o = await open('/making-the-pieces-fit', 375, 740), p = o.page; await p.click('.menu'); t(await p.getAttribute('.menu', 'aria-expanded') === 'true' && await p.isVisible('#nav a'), 'phone menu opens'); await p.keyboard.press('Escape'); t(await p.getAttribute('.menu', 'aria-expanded') === 'false', 'phone menu closes'); await o.ctx.close(); }
for (const [a, b] of [["/#fit-call", "/contact"], ["/#fold-fit", "/contact"], ["/#fold-reach", "/contact"], ["/#reach-fit", "/contact"], ["/#reach-speak", "/contact"], ["/#speaking-inquiry", "/contact"], ["/#fold-speaking", "/contact"], ["/#note", "/contact#about"], ["/#fold-note", "/contact#about"], ["/#fold-record", "/contact#about"]]) { const o = await open(a, 1280, 800); await o.page.waitForTimeout(150); t(o.page.url() === base + b, `old address ${a} goes to ${o.page.url().replace(base, '')}`); await o.ctx.close(); }
// click counting: right names, nothing about the visitor's choices
{ const o = await open('/', 1280, 800, { reducedMotion: 'reduce' }), p = o.page; await p.evaluate(() => { window.__ev = []; window.va = (...a) => window.__ev.push(JSON.stringify(a)); document.addEventListener('click', (e) => { const a = e.target.closest('a[href]'); if (a) e.preventDefault(); }); document.getElementById('quiet').click(); document.querySelectorAll('#pieces button').forEach((b) => b.click()); }); t((await p.evaluate(() => window.__ev.length)) === 0, 'opening pieces is not counted'); await p.evaluate(() => document.querySelectorAll('a[href^="https://calendar"]').forEach((a) => a.click())); const e = await p.evaluate(() => window.__ev); t(e.length > 0 && e.every((x) => JSON.parse(x)[1].name === 'Booking click'), 'counts Booking click'); t(e.every((x) => Object.keys(JSON.parse(x)[1]).join() === 'name'), 'counts send only a name'); await o.ctx.close(); }
// scripts off
{ const o = await open('/', 375, 740, { javaScriptEnabled: false }); t((await o.page.locator('a[href*="calendar.app.google"]').count()) > 0, 'booking link works with scripts off'); await o.ctx.close(); }
await browser.close(); server.close();
console.log(`${ok.length} passed`); console.log(ok.filter((x) => /KB|shift|chooser ans|clips open/.test(x)).join('\n'));
if (fail.length) { console.log(`FAIL ${fail.length}\n` + fail.join('\n')); process.exit(1); }
console.log('verify passed');
