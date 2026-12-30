#!/usr/bin/env node
// Checks the single-file TSVG film the way a viewer gets it, in one run (seconds, one Chrome, network BLOCKED):
//   1. it starts, asks for nothing from the network, has no errors, plays, and its sound runs
//   2. the whole film is measured at thumbnail size: how busy each moment is, and where the picture freezes
//   3. contact-sheet.png: ONE settled frame per scene, to see the flow at a glance
//   4. full-size frames of the few COMPLEX moments only (most text and drawing on screen): the ones worth opening
// Usage: node tsvg_html_check.cjs film.html [outdir] [auto | t1,t2,... | every:2 | none] [--max N] [--range a,b]
//   --range a,b[;c,d]  measure and show only this stretch of the film (seconds): one part of a film built in parallel
//   auto (default)  the choice above; --max limits the full-size frames (default: 1 per 15 s, at least 3, at most 10)
//   t1,t2,...       exactly these moments (seconds), e.g. to re-check what you fixed
//   every:2         a frame every 2 s: only when someone asks for a full review
//   none            step 1 only
// Needs playwright-core (scripts/tsvg check installs it on first use, or npm i playwright-core) and Chrome (TSVG_CHROME).
const fs = require('fs'), path = require('path'), os = require('os');
function pw() {
  const tries = [process.env.PW, 'playwright-core', path.join(process.env.TSVG_CACHE || path.join(os.homedir(), '.cache/tsvg'), 'node/node_modules/playwright-core')];
  try { const base = path.join(os.homedir(), '.claude/plugins/cache/tsvg/tsvg');
        for (const v of fs.readdirSync(base).sort().reverse()) tries.push(path.join(base, v, 'node_modules/playwright-core')); } catch {}
  for (const t of tries) { if (!t) continue; try { return require(t); } catch {} }
  console.error('playwright-core not found: run `scripts/tsvg setup browser`'); process.exit(2);
}

// in the page: measure the film on a small canvas
async function survey(ranges) {
  const inside = (t) => ranges.some(([a, b]) => t >= a && t < b);
  const p = window.player, doc = p.doc, L = p.layout(), W = 240, H = Math.round(W * L.h / L.w), dur = doc.duration;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d', { willReadFrequently: true });
  const capY = Math.round(H * 890 / 1080), step = Math.max(0.25, dur / 1200), out = []; let prev = null;
  for (let t = 0; t < dur; t += step) {
    if (!inside(t)) { prev = null; continue; }
    cx.setTransform(W / L.w, 0, 0, H / L.h, 0, 0);
    const fr = TSVG.renderFrame(cx, doc, t, p.opts, L, p.images, p.web), d = cx.getImageData(0, 0, W, capY).data;
    let edges = 0, moved = 0;
    for (let i = 0, n = W * capY; i < n; i++) { const k = i * 4, g = d[k] + d[k + 1] + d[k + 2];
      if ((i + 1) % W && Math.abs(g - d[k + 4] - d[k + 5] - d[k + 6]) > 60) edges++;
      if (prev && Math.abs(g - prev[k] - prev[k + 1] - prev[k + 2]) > 12) moved++; }
    out.push({ t: +t.toFixed(2), texts: new Set(fr.texts).size, edges: edges / (W * capY), moved: prev ? moved / (W * capY) : 1 }); prev = d;
    if (out.length % 40 === 0) await new Promise((r) => setTimeout(r));
  }
  return { dur, step, samples: out, scenes: doc.scenes.filter((s) => inside(s.start + s.dur / 2)).map((s) => ({ id: s.id, start: s.start, end: s.start + s.dur })) };
}

function choose({ dur, step, samples, scenes }, max) {
  for (const s of samples) s.busy = s.texts / 12 + s.edges * 8;
  samples.forEach((s, i) => { s.calm = Math.max(s.moved, (samples[i + 1] || s).moved); });  // no pan just before or after
  const best = scenes.map((sc) => {              // a full AND calm moment, away from the scene's ends (pans happen there)
    const all = samples.filter((s) => s.t >= sc.start && s.t < sc.end); if (!all.length) return null;
    const L = sc.end - sc.start, mid = all.filter((s) => s.t >= sc.start + L * 0.35 && s.t <= sc.end - Math.min(0.8, L * 0.15)), inn = mid.length ? mid : all;
    const calmest = Math.min(...inn.map((s) => s.calm)), calm = inn.filter((s) => s.calm <= calmest * 1.5 + 0.005);
    const top = Math.max(...calm.map((s) => s.busy)), pick = calm.filter((s) => s.busy >= top * 0.9).at(-1);
    return { scene: sc.id, t: pick.t, busy: +pick.busy.toFixed(2), texts: pick.texts };
  }).filter(Boolean);
  // in long scenes (or a film that is one camera world) other busy moments count too, at least 4 s apart
  const extra = samples.filter((s) => s.calm < 0.02).map((s) => ({ scene: (scenes.find((c) => s.t >= c.start && s.t < c.end) || {}).id, t: s.t, busy: +s.busy.toFixed(2), texts: s.texts }));
  const complex = []; for (const c of [...best, ...extra].sort((a, b) => b.busy - a.busy)) if (complex.length < max && complex.every((x) => Math.abs(x.t - c.t) >= 4)) complex.push(c);
  const freezes = []; let from = null, last = null;
  for (const s of [...samples.slice(1), { t: samples.at(-1).t + step, moved: 1 }]) {
    if (last != null && s.t - last > step * 1.5) { if (from != null && last - from > 2.5) freezes.push([+from.toFixed(1), +last.toFixed(1)]); from = null; } // --range: a stretch ends
    last = s.t; if (s.moved < 0.0002) { if (from == null) from = s.t - step; } else { if (from != null && s.t - from > 2.5) freezes.push([+from.toFixed(1), +s.t.toFixed(1)]); from = null; } }
  return { sheet: best, complex: complex.sort((a, b) => a.t - b.t), freezes, moving: +(samples.slice(1).filter((s) => s.moved >= 0.0002).length / Math.max(1, samples.length - 1)).toFixed(2) };
}

(async () => {
  const argv = process.argv.slice(2), mi = argv.indexOf('--max'); const maxArg = mi >= 0 ? +argv.splice(mi, 2)[1] : 0;
  const ri = argv.indexOf('--range'); const range = ri >= 0 ? argv.splice(ri, 2)[1].split(';').map((r) => r.split(',').map(Number)) : [[0, 1e9]]; // a,b or a,b;c,d
  const [file, outdir = path.join(path.dirname(path.resolve(argv[0] || '.')), 'html-check'), mode = 'auto'] = argv;
  if (!file) { console.error('usage: node tsvg_html_check.cjs film.html [outdir] [auto|t1,t2,...|every:2|none] [--max N]'); process.exit(2); }
  fs.mkdirSync(outdir, { recursive: true });
  const { chromium } = pw();
  const exe = process.env.TSVG_CHROME || ['/opt/google/chrome/chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/google/chrome-canary/google-chrome-canary',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => fs.existsSync(p));
  const b = await chromium.launch({ executablePath: exe, args: ['--autoplay-policy=no-user-gesture-required'] });
  const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const net = [], errs = [];
  await pg.route('**/*', (r) => { const u = r.request().url(); if (/^(file|data|blob):/.test(u)) return r.continue(); net.push(u); return r.abort(); });
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
  await pg.goto('file://' + path.resolve(file));
  let ok = false;                                  // stop at the first error instead of waiting for a player that never comes
  for (let i = 0; i < 200 && !ok && !errs.length; i++) { ok = await pg.evaluate(() => !!(window.player && window.player.doc)); if (!ok) await pg.waitForTimeout(100); }
  const res = { file, sizeMB: +(fs.statSync(file).size / 1e6).toFixed(2), playerStarted: ok, networkRequests: net, errors: errs };
  if (ok) try {
    await pg.evaluate(async () => { await document.fonts.ready; await Promise.all(Object.values(window.player.images).map((i) => (i.decode ? i.decode().catch(() => {}) : 0))); });
    const frame = async (t, w) => Buffer.from((await pg.evaluate(async ([t, w]) => { const p = window.player, L = p.layout(), c = document.createElement('canvas');
      c.width = w; c.height = Math.round(w * L.h / L.w); const x = c.getContext('2d'); x.scale(c.width / L.w, c.height / L.h);
      TSVG.renderFrame(x, p.doc, t, p.opts, L, p.images, p.web); return c.toDataURL('image/png'); }, [t, w])).split(',')[1], 'base64');
    const dur = res.duration = await pg.evaluate(() => window.player.doc.duration);
    let shots = [], tiles = [];
    if (mode === 'auto') {
      const pick = choose(await pg.evaluate(survey, range), maxArg || Math.min(10, Math.max(3, Math.ceil(range.reduce((n, [a, b]) => n + Math.min(dur, b) - a, 0) / 15))));
      tiles = pick.sheet.map((s) => [s.t, s.scene]); shots = pick.complex.map((s) => s.t);
      Object.assign(res, { movingShare: pick.moving, freezesOver2_5s: pick.freezes, complex: pick.complex.map((c) => `${c.scene} ${c.t} s (${c.texts} texts)`) });
    } else if (mode.startsWith('every:')) { for (let t = 0.5; t < dur; t += +mode.slice(6)) shots.push(+t.toFixed(2)); }
    else if (mode !== 'none') shots = mode.split(',').map(Number);
    if (!tiles.length) tiles = shots.map((t) => [t, '']);
    for (const f of fs.readdirSync(outdir)) if (/^t\d{4}\.\d+\.png$/.test(f)) fs.unlinkSync(path.join(outdir, f)); // frames of the last run
    res.open = [];
    for (const t of shots) { const f = path.join(outdir, `t${t.toFixed(2).padStart(7, '0')}.png`); fs.writeFileSync(f, await frame(t, 1920)); res.open.push(f); }
    res.contactSheets = [];
    for (const f of fs.readdirSync(outdir)) if (/^contact-sheet(-\d+)?\.png$/.test(f)) fs.unlinkSync(path.join(outdir, f));
    for (let at = 0; at < tiles.length; at += 24) {        // 24 scenes a sheet: still readable
      const png = await pg.evaluate(async (tiles) => { const p = window.player, L = p.layout(), w = 480, h = Math.round(w * L.h / L.w), n = Math.min(4, tiles.length), g = 8, bar = 22;
        const c = document.createElement('canvas'); c.width = n * (w + g) + g; c.height = Math.ceil(tiles.length / n) * (h + g + bar) + g; const x = c.getContext('2d'); x.fillStyle = '#222'; x.fillRect(0, 0, c.width, c.height);
        const s = document.createElement('canvas'); s.width = w; s.height = h; const y = s.getContext('2d');
        tiles.forEach(([t, id], i) => { y.setTransform(w / L.w, 0, 0, h / L.h, 0, 0); TSVG.renderFrame(y, p.doc, t, p.opts, L, p.images, p.web); const X = g + (i % n) * (w + g), Y = g + Math.floor(i / n) * (h + g + bar);
          x.drawImage(s, X, Y + bar); x.fillStyle = '#fff'; x.font = '15px sans-serif'; x.fillText(`${id} ${t.toFixed(1)} s`, X + 2, Y + 16); });
        return c.toDataURL('image/png'); }, tiles.slice(at, at + 24));
      const f = path.join(outdir, tiles.length > 24 ? `contact-sheet-${at / 24 + 1}.png` : 'contact-sheet.png'); fs.writeFileSync(f, Buffer.from(png.split(',')[1], 'base64')); res.contactSheets.push(f);
    }
    Object.assign(res, await pg.evaluate(async () => { const p = window.player; p.seek(1); const t0 = p.t; p.play();
      await new Promise((r) => setTimeout(r, 2000)); const t1 = p.t; p.pause();
      let ac = null; for (const k of Object.keys(p)) { const v = p[k]; if (v && typeof v === 'object' && 'sampleRate' in v) ac = v.state; }
      const el = [...p.clipEls.values()].map((c) => c.el);
      return { playAdvancesSeconds: +(t1 - t0).toFixed(2), audioContext: ac, audioClips: el.length, audioError: (el.find((e) => e.error) || { error: null }).error?.message || null, audioTime: el[0] ? +el[0].currentTime.toFixed(2) : null }; }));
  } catch (e) { errs.push(String(e.message || e).split('\n')[0].replace(/^page\.evaluate: /, '').slice(0, 300)); }
  await b.close();
  const pass = ok && !net.length && !errs.length && !res.audioError && res.playAdvancesSeconds > 1;
  console.log(JSON.stringify({ pass, ...res }, null, 1)); process.exit(pass ? 0 : 1);
})();
