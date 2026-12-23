#!/usr/bin/env node
// Check a single-file TSVG film the way a viewer gets it: opens the HTML in Chrome with the
// network BLOCKED, confirms the player starts with no errors and no network requests, seeks to the
// given times and screenshots each, then plays 2 s to confirm time advances and audio runs.
// Usage: node tsvg_html_check.cjs film.html [outdir] [t1,t2,...|every:2]
//   Also the fast QA snapshot tool: one Chrome for all moments, frames taken from the film's own canvas
//   (no player controls), names sort in time order (t0005.0.png), plus contact-sheet.png if ImageMagick exists.
//   `every:2` = a frame every 2 s over the whole film.
// Needs playwright-core (ships with the tsvg plugin; or `npm i playwright-core` anywhere) and Chrome
// (set TSVG_CHROME if it isn't at the standard path).
const fs = require('fs'), path = require('path'), os = require('os');
function pw() {
  const tries = [process.env.PW];
  try { const base = path.join(os.homedir(), '.claude/plugins/cache/tsvg/tsvg');
        for (const v of fs.readdirSync(base).sort().reverse()) tries.push(path.join(base, v, 'node_modules/playwright-core')); } catch {}
  tries.push('playwright-core');
  for (const t of tries) { if (!t) continue; try { return require(t); } catch {} }
  console.error('playwright-core not found: install the tsvg plugin or `npm i playwright-core`'); process.exit(2);
}
(async () => {
  const [file, outdir = path.join(path.dirname(path.resolve(process.argv[2] || '.')), 'html-check'), times = '1,10,20,30'] = process.argv.slice(2);
  if (!file) { console.error('usage: node tsvg_html_check.cjs film.html [outdir] [t1,t2,...]'); process.exit(2); }
  fs.mkdirSync(outdir, { recursive: true });
  const { chromium } = pw();
  const exe = process.env.TSVG_CHROME || ['/opt/google/chrome/chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/opt/google/chrome-canary/google-chrome-canary',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
  const b = await chromium.launch({ executablePath: exe, args: ['--autoplay-policy=no-user-gesture-required'] });
  const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const net = [], errs = [];
  await pg.route('**/*', r => { const u = r.request().url(); if (/^(file|data|blob):/.test(u)) return r.continue(); net.push(u); return r.abort(); });
  pg.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  pg.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  const size = fs.statSync(file).size;
  await pg.goto('file://' + path.resolve(file));
  const ok = await pg.waitForFunction(() => window.player && window.player.doc, null, { timeout: 30000 }).then(() => true, () => false);
  const res = { file, sizeMB: +(size / 1e6).toFixed(2), playerStarted: ok, networkRequests: net, errors: errs, shots: [] };
  if (ok) {
    await pg.waitForTimeout(1500);
    let list;
    if (times.startsWith('every:')) { const step = +times.slice(6); const dur = await pg.evaluate(() => window.player.doc.duration || window.player.doc.dur || 0);
      list = []; for (let t = 0.5; t < dur; t += step) list.push(+t.toFixed(2)); res.duration = dur; }
    else list = times.split(',').map(Number);
    for (const t of list) {
      const data = await pg.evaluate(async t => { const p = window.player; p.seek(t); if (p.draw) p.draw();
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return p.canvas.toDataURL('image/png'); }, t);
      const f = path.join(outdir, `t${t.toFixed(1).padStart(6, '0')}.png`);
      fs.writeFileSync(f, Buffer.from(data.split(',')[1], 'base64')); res.shots.push(f);
    }
    try { require('child_process').execFileSync('magick', ['montage', ...res.shots, '-tile', '6x', '-geometry', '480x270+4+4',
      '-title', path.basename(file), path.join(outdir, 'contact-sheet.png')]); res.contactSheet = path.join(outdir, 'contact-sheet.png'); } catch {}
    Object.assign(res, await pg.evaluate(async () => { const p = window.player; p.seek(1); const t0 = p.t; p.play();
      await new Promise(r => setTimeout(r, 2000)); const t1 = p.t; p.pause();
      let ac = null; for (const k of Object.keys(p)) { const v = p[k]; if (v && typeof v === 'object' && 'sampleRate' in v) ac = v.state; }
      return { playAdvancesSeconds: +(t1 - t0).toFixed(2), audioContext: ac }; }));
  }
  await b.close();
  const pass = ok && !net.length && !errs.length && res.playAdvancesSeconds > 1;
  console.log(JSON.stringify({ pass, ...res }, null, 1)); process.exit(pass ? 0 : 1);
})();
