/*! TSVG 0.15.0 · Timeseries Scalable Vector Graphics · MIT · github.com/Panth977/tsvg */
// ── tsvg-core.js ──
// TSVG core: XML parser, expression language, timeline, Canvas2D renderer and validator.
// Reference engine for TSVG 0.2 (Timeseries Scalable Vector Graphics).
// No dependencies, no DOM needed for parse/validate (runs in Node and browsers).
// A frame is a pure function of (time, options): renderFrame(ctx, doc, t, opts, layout)
// always draws the same picture. That is what makes seeking, ±10 s skip and scrub
// thumbnails free, and what lets every native engine be tested against golden frames.
(function (root) {
  'use strict';
  const VERSION = '0.10';

  // ───────────────────────── XML (subset) ─────────────────────────
  // Elements, attributes, text, comments, <?…?>, <!…>, CDATA, the 5 named
  // entities and numeric ones. Enough for TSVG; tiny to port.
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  const unent = (s) => s.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] != null ? ENT[e] : m));
  function parseXML(src) {
    let i = 0, line = 1;
    const fail = (msg) => { throw new Error('XML line ' + (src.slice(0, i).split('\n').length) + ': ' + msg); };
    const rootEl = { name: '#root', attrs: {}, children: [], text: '' };
    const stack = [rootEl];
    while (i < src.length) {
      const lt = src.indexOf('<', i);
      const textEnd = lt < 0 ? src.length : lt;
      if (textEnd > i) { const top = stack[stack.length - 1]; top.text += unent(src.slice(i, textEnd)); i = textEnd; continue; }
      if (src.startsWith('<!--', i)) { const e = src.indexOf('-->', i); if (e < 0) fail('unclosed comment'); i = e + 3; continue; }
      if (src.startsWith('<![CDATA[', i)) { const e = src.indexOf(']]>', i); if (e < 0) fail('unclosed CDATA'); stack[stack.length - 1].text += src.slice(i + 9, e); i = e + 3; continue; }
      if (src.startsWith('<?', i) || src.startsWith('<!', i)) { const e = src.indexOf('>', i); if (e < 0) fail('unclosed declaration'); i = e + 1; continue; }
      if (src.startsWith('</', i)) {
        const m = /^<\/([A-Za-z_][\w:.-]*)\s*>/.exec(src.slice(i, i + 200)); if (!m) fail('bad closing tag');
        const top = stack.pop(); if (!top || top.name !== m[1]) fail('expected </' + (top && top.name) + '> but found </' + m[1] + '>');
        i += m[0].length; continue;
      }
      const m = /^<([A-Za-z_][\w:.-]*)/.exec(src.slice(i, i + 200)); if (!m) fail('bad tag');
      const el = { name: m[1], attrs: {}, children: [], text: '', line: src.slice(0, i).split('\n').length };
      i += m[0].length;
      for (;;) {
        const ws = /^\s*/.exec(src.slice(i, i + 1000))[0]; i += ws.length;
        if (src.startsWith('/>', i)) { i += 2; stack[stack.length - 1].children.push(el); break; }
        if (src[i] === '>') { i++; stack[stack.length - 1].children.push(el); stack.push(el); break; }
        const a = /^([A-Za-z_][\w:.-]*)\s*=\s*("([^"]*)"|'([^']*)')/.exec(src.slice(i, i + 100000));
        if (!a) fail('bad attribute in <' + el.name + '>');
        if (a[1] in el.attrs) fail('duplicate attribute ' + a[1] + ' in <' + el.name + '>');
        el.attrs[a[1]] = unent(a[3] != null ? a[3] : a[4]); i += a[0].length;
      }
    }
    if (stack.length > 1) fail('unclosed <' + stack[stack.length - 1].name + '>');
    const els = rootEl.children; if (els.length !== 1) fail('expected exactly one root element');
    return els[0];
  }

  // ───────────────────────── libraries & components ─────────────────────────
  // <import src="tsvg:report" as="r" key="…"/> pulls in a library (.tsvgl): components, styles (themes, fonts,
  // symbols, gradients, fns) and document defaults. <r:title text="…"/> expands a component with props.
  // Expansion is static and happens before parse: flatten() turns a document with imports into plain TSVG
  // (packages carry the flattened main.tsvg, so every player plays them). Local components live in <defs>.
  const PKG = '0.15.0'; // package version: tsvg:<lib> resolves to this release's libs on jsr.io
  const HEAD = ['layouts', 'options', 'mixes', 'themes', 'strings', 'defs', 'assets', 'music', 'backdrop', 'overlay'];
  const BUILTIN = new Set(['tsvg', 'layouts', 'layout', 'options', 'option', 'choice', 'mixes', 'mix', 'themes', 'theme', 'strings', 's', 'defs', 'fn', 'symbol', 'linear', 'radial', 'stop', 'clip', 'mask', 'data', 'assets', 'asset', 'font', 'voices', 'voice', 'music', 'backdrop', 'overlay', 'timeline', 'scene', 'say', 'sfx', 'anim', 'keys', 'rect', 'circle', 'ellipse', 'line', 'path', 'text', 'image', 'group', 'use', 'import', 'component', 'prop', 'slot', 'each', 'if']);
  const needsLibs = (xml) => /<(import|component|dict)\b/.test(xml);
  function libBase(o) { return (o && o.libBase) || root.TSVG_LIB_BASE || 'https://jsr.io/@panth977/tsvg/' + PKG + '/libs/'; }
  function libUrl(src, from, o) {
    if (/^tsvg:/.test(src)) { const n = src.slice(5); return libBase(o) + n + '/' + n + '.tsvgl'; }
    if (/^jsr:/.test(src)) { const m = /^jsr:(@[^/]+\/[^@/]+)@([^/]+)\/(.+)$/.exec(src); if (!m) throw new Error('jsr import must look like jsr:@scope/name@1.2.3/path.tsvgl, got ' + src); return 'https://jsr.io/' + m[1] + '/' + m[2] + '/' + m[3]; }
    return new URL(src, from || (typeof location !== 'undefined' ? location.href : 'file:///')).href;
  }
  const cloneEl = (e) => ({ name: e.name, attrs: Object.assign({}, e.attrs), children: e.children.map(cloneEl), text: e.text, line: e.line });
  function uidOf(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  // props="a, b=default, c?" plus <prop name doc default required/> children
  function propsOf(comp) {
    const out = {};
    // split on commas outside quotes: colors='$a, $b' is one default
    const parts = []; let cur = '', q = null;
    for (const ch of comp.attrs.props || '') { if (q) { if (ch === q) q = null; cur += ch; } else if (ch === "'" || ch === '"') { q = ch; cur += ch; } else if (ch === ',') { parts.push(cur); cur = ''; } else cur += ch; }
    parts.push(cur);
    for (const p of parts.map((x) => x.trim()).filter(Boolean)) {
      const m = /^([A-Za-z_][\w-]*)(\?)?(?:\s*=\s*(.*))?$/.exec(p); if (!m) continue;
      out[m[1]] = { name: m[1], required: !m[2] && m[3] == null, dflt: m[3] != null ? m[3].trim().replace(/^(['"])(.*)\1$/, '$2') : m[2] ? '' : null, doc: '' };
    }
    for (const p of comp.children.filter((c) => c.name === 'prop')) out[p.attrs.name] = { name: p.attrs.name, required: p.attrs.required === '1' || (p.attrs.default == null && p.attrs.optional !== '1'), dflt: p.attrs.default != null ? p.attrs.default : p.attrs.optional === '1' ? '' : null, doc: p.attrs.doc || p.text.trim() };
    return out;
  }
  // load every library a document imports (and theirs), once each. fetchText(url) → text.
  async function loadLibs(xml, o) {
    o = o || {}; const libs = {};
    async function visit(tree, from) {
      for (const im of tree.children.filter((c) => c.name === 'import')) {
        if (!im.attrs.src) continue;
        const url = libUrl(im.attrs.src, from, o); if (libs[url]) continue;
        let text; try { text = await o.fetchText(url); } catch (e) { throw new Error('line ' + im.line + ' <import>: cannot load ' + im.attrs.src + ' (' + url + '): ' + e.message); }
        let t; try { t = parseXML(text); } catch (e) { throw new Error('library ' + im.attrs.src + ': ' + e.message); }
        if (t.name !== 'tsvglib') throw new Error('library ' + im.attrs.src + ': root element must be <tsvglib>');
        libs[url] = prepareLib(t, url, o);
        await visit(t, url);
      }
    }
    await visit(parseXML(xml), o.base);
    return libs;
  }
  // namespace a library's own ids (lib__id) so they never clash with the document's, and move its files under lib/
  function prepareLib(t, url, o) {
    const name = t.attrs.name || 'lib'; const P = name + '__';
    const sec = (n) => t.children.filter((c) => c.name === n);
    const ids = { defs: new Set(), fns: new Set(), data: new Set(), strings: new Set(), assets: new Set() };
    for (const d of sec('defs')) for (const k of d.children) if (k.attrs.id && k.name !== 'component') { ids.defs.add(k.attrs.id); if (k.name === 'fn') ids.fns.add(k.attrs.id); if (k.name === 'data') ids.data.add(k.attrs.id); }
    for (const s of sec('strings')) for (const k of s.children) if (k.attrs.id) ids.strings.add(k.attrs.id);
    for (const a of sec('assets')) for (const k of a.children) if (k.name === 'asset' && k.attrs.id) ids.assets.add(k.attrs.id);
    const files = {};
    const base = libBase(o); const under = url.startsWith(base);
    const relocate = (p) => { if (/^(https?|data):|^lib\//.test(p) || p.includes('%{')) return p; const abs = new URL(p, url).href; const rel = under && abs.startsWith(base) ? abs.slice(base.length) : name + '/' + abs.split('/').pop(); files['lib/' + rel] = abs; return 'lib/' + rel; };
    const fnRe = ids.fns.size ? new RegExp('\\b(' + [...ids.fns].join('|') + ')\\s*\\(', 'g') : null;
    const expr = (v) => {
      v = v.replace(/\bs\(\s*(['"])([^'"]+)\1\s*\)/g, (m, q, id) => (ids.strings.has(id) ? 's(' + q + P + id + q + ')' : m));
      v = v.replace(/\b(data|count)\(\s*(['"])([^'"]+)\2/g, (m, f, q, id) => (ids.data.has(id) ? f + '(' + q + P + id + q : m));
      if (fnRe) v = v.replace(fnRe, (m, id) => P + id + '(');
      return v;
    };
    const fix = (k, v, el) => {
      const base0 = k.split('.')[0];
      v = v.replace(/url\(#([\w-]+)\)/g, (m, id) => (ids.defs.has(id) ? 'url(#' + P + id + ')' : m));
      if (base0 === 'ref' && ids.defs.has(v)) return P + v;
      if ((base0 === 'src') && ids.assets.has(v)) return P + v;
      if (v[0] === '@' && ids.strings.has(v.slice(1))) return '@' + P + v.slice(1);
      if (v[0] === '=' || v.includes('{') || base0 === 'when') v = expr(v);
      if (base0 === 'src' && (el.name === 'asset' || el.name === 'font' || el.name === 'music') && !ids.assets.has(v)) return relocate(v);
      return v;
    };
    (function walk(el, inDefs) {
      for (const [k, v] of Object.entries(el.attrs)) el.attrs[k] = fix(k, v, el);
      if (el.name === 'fn' || el.name === 'data') el.text = expr(el.text);
      if (inDefs && el.attrs.id && el.name !== 'component' && ids.defs.has(el.attrs.id)) el.attrs.id = P + el.attrs.id;
      for (const c of el.children) walk(c, el.name === 'defs');
    })(t, false);
    for (const s of sec('strings')) for (const k of s.children) if (k.attrs.id) k.attrs.id = P + k.attrs.id;
    for (const a of sec('assets')) for (const k of a.children) if (k.name === 'asset' && k.attrs.id) k.attrs.id = P + k.attrs.id;
    const comps = {};
    for (const c of t.children.concat(...sec('defs').map((d) => d.children))) if (c.name === 'component' && c.attrs.id) comps[c.attrs.id] = c;
    const dicts = dictsOf(t);
    const params = propsOf({ attrs: { props: t.attrs.params || '' }, children: [] });
    return { name, url, tree: t, comps, params, files, ids, dicts, version: t.attrs.version || '', doc: t.attrs.doc || '' };
  }
  // <dict id="icons"><e k="check" v="M20 6 9 17l-5-5"/>…</dict>: static key → text tables for %{icons[name]}
  function dictsOf(t) {
    const out = {};
    for (const d of t.children.concat(...t.children.filter((c) => c.name === 'defs').map((c) => c.children))) if (d.name === 'dict' && d.attrs.id) { const m = (out[d.attrs.id] = {}); for (const e of d.children) if (e.name === 'e') m[e.attrs.k] = e.attrs.v != null ? e.attrs.v : e.text; }
    return out;
  }
  // the document (or a library) as a scope: its own components + the libraries it imports (by alias)
  function scopeOf(tree, from, libs, o, errors, own, outer) {
    const subP = (v) => (outer && v && v.indexOf('%{') >= 0 ? v.replace(/%\{([A-Za-z_][\w-]*)\}/g, (m, k) => (outer[k] != null ? outer[k] : m)) : v);
    const ns = {};
    for (const im of tree.children.filter((c) => c.name === 'import')) {
      const url = libUrl(im.attrs.src || '', from, o); const lib = libs[url];
      if (!lib) { errors.push('line ' + im.line + ' <import>: library ' + im.attrs.src + ' is not loaded (use TSVG.loadLibs, tsvg check or the player)'); continue; }
      const as = im.attrs.as || lib.name; const vals = {};
      for (const [k, p] of Object.entries(lib.params)) vals[k] = im.attrs[k] != null ? subP(im.attrs[k]) : p.dflt != null ? p.dflt : '';
      for (const k of Object.keys(im.attrs)) if (!['src', 'as'].includes(k) && !lib.params[k]) errors.push('line ' + im.line + ' <import>: ' + lib.name + ' has no param "' + k + '"' + hint(k, Object.keys(lib.params)));
      ns[as] = { lib, params: vals, im };
    }
    return { comps: own || {}, ns, from, lib: null };
  }
  // flatten: imports + components → plain TSVG. Returns { xml, files (package path → URL), lineMap (flat line → source line), errors }
  function flatten(xml, libs, o) {
    o = o || {}; libs = libs || {};
    const errors = []; const files = {};
    const r = typeof xml === 'string' ? parseXML(xml) : xml;
    const ownComps = {};
    for (const d of r.children.filter((c) => c.name === 'defs')) { for (const c of d.children) if (c.name === 'component') ownComps[c.attrs.id] = c; d.children = d.children.filter((c) => c.name !== 'component'); }
    for (const c of r.children) if (c.name === 'component') ownComps[c.attrs.id] = c;
    const docScope = scopeOf(r, o.base, libs, o, errors, ownComps); docScope.dicts = dictsOf(r);
    for (const d of r.children.filter((c) => c.name === 'defs')) d.children = d.children.filter((c) => c.name !== 'dict');
    r.children = r.children.filter((c) => c.name !== 'dict');
    // library scopes (cached), and each library's head merged into the document: earlier wins, the document first
    const scopes = new Map();
    // a library's scope depends on the params it was imported with (they flow into its own imports)
    const libScope = (lib, params) => { const key = lib.url + '|' + JSON.stringify(params || {}); if (!scopes.has(key)) { const s = scopeOf(lib.tree, lib.url, libs, o, errors, lib.comps, params); s.lib = lib; s.params = params; scopes.set(key, s); } return scopes.get(key); };
    const seen = new Set(); const order = [];
    (function heads(scope) { for (const k of Object.values(scope.ns)) { if (seen.has(k.lib)) continue; seen.add(k.lib); order.push(k); heads(libScope(k.lib, k.params)); } })(docScope);
    const secOf = (el, n) => el.children.find((c) => c.name === n);
    for (const { lib, params } of order) {
      Object.assign(files, lib.files);
      const head = lib.tree.children.filter((c) => HEAD.includes(c.name)).map((c) => applyStatic([c], params, {}, [], errors, 0, lib.name)[0]).filter(Boolean);
      for (const h of head) {
        let mine = secOf(r, h.name);
        if (h.name === 'music') { if (!r.children.some((c) => c.name === 'music')) r.children.push(h); continue; }
        if (h.name === 'backdrop' || h.name === 'overlay') { if (!mine) r.children.push(h); continue; }
        if (mine && h.name === 'layouts') continue; // the document's layouts replace the library's
        if (!mine) { mine = { name: h.name, attrs: {}, children: [], text: '', line: 0 }; r.children.push(mine); }
        if (h.name === 'themes') { // merge by id, token by token; the document's themes without a match borrow the library's first
          for (const th of mine.children) { const from = h.children.find((x) => x.attrs.id === th.attrs.id) || h.children[0]; if (from) for (const [k, v] of Object.entries(from.attrs)) if (th.attrs[k] == null) th.attrs[k] = v; }
          for (const lt of h.children) if (!mine.children.some((x) => x.attrs.id === lt.attrs.id)) mine.children.push(lt);
          continue;
        }
        const have = new Set(mine.children.map((c) => c.attrs.id || c.attrs.family).filter(Boolean));
        for (const c of h.children) { if (c.name === 'component' || c.name === 'dict') continue; const id = c.attrs.id || c.attrs.family; if (id && have.has(id)) continue; c.fromLib = true; mine.children.push(c); }
      }
      if (!r.attrs.font && lib.tree.attrs.font) r.attrs.font = lib.tree.attrs.font;
    }
    let count = 0;
    const resolve = (name, scope) => {
      const i = name.indexOf(':');
      if (i < 0) { const c = scope.comps[name]; return c && !BUILTIN.has(name) ? { comp: c, scope, params: scope.params || {}, label: name } : null; }
      const k = scope.ns[name.slice(0, i)]; if (!k) return null;
      const id = name.slice(i + 1); const c = k.lib.comps[id];
      if (!c) { errors.push('unknown component <' + name + '>: ' + k.lib.name + ' has ' + (Object.keys(k.lib.comps).join(', ') || 'none') + hint(id, Object.keys(k.lib.comps))); return { missing: true }; }
      const s = libScope(k.lib, k.params); return { comp: c, scope: s, params: k.params, label: name };
    };
    // alias:id points into an imported library: ref="b:tick", url(#b:ink), @b:hello, src="b:pad", s('b:x'), data('b:x'), =b:fn(x)
    function nsRefs(el, scope) {
      const P = (a, id) => { const k = scope.ns[a]; return k ? k.lib.name + '__' + id : null; };
      for (const [k, v] of Object.entries(el.attrs)) {
        // a library body may pick one of its own symbols by prop: ref="%{icon}" → lib__icon
        if (scope.lib && k.split('.')[0] === 'ref' && scope.lib.ids.defs.has(v)) { el.attrs[k] = scope.lib.name + '__' + v; continue; }
        if (v.indexOf(':') < 0) continue;
        let w = v.replace(/url\(#([A-Za-z_][\w-]*):([\w-]+)\)/g, (m, a, id) => { const p = P(a, id); return p ? 'url(#' + p + ')' : m; });
        w = w.replace(/\b(s|data|count)\(\s*(['"])([A-Za-z_][\w-]*):([^'"]+)\2/g, (m, f, q, a, id) => { const p = P(a, id); return p ? f + '(' + q + p + q : m; });
        if (w[0] === '=' || w.indexOf('{') >= 0) w = w.replace(/\b([A-Za-z_][\w-]*):([A-Za-z_]\w*)\s*\(/g, (m, a, id) => { const p = P(a, id); return p ? p + '(' : m; }); // a library's <fn>: rl:on(a, b)
        const base = k.split('.')[0]; const m = /^(@?)([A-Za-z_][\w-]*):([\w-]+)$/.exec(w);
        if (m && (m[1] || base === 'ref' || base === 'src')) { const p = P(m[2], m[3]); if (p) w = m[1] + p; }
        el.attrs[k] = w;
      }
    }
    function expand(el, scope, depth) {
      const out = [];
      for (const c of el.children) {
        if (c.done) { out.push(c); continue; }
        if (c.name === 'import' || c.name === 'component') continue;
        const hit = c.name.includes(':') || scope.comps[c.name] ? resolve(c.name, scope) : null;
        if (hit && hit.missing) { errors[errors.length - 1] = 'line ' + c.line + ' ' + errors[errors.length - 1]; continue; }
        if (!hit) { nsRefs(c, scope); if (c.name.includes(':')) errors.push('line ' + c.line + ' <' + c.name + '>: no import with as="' + c.name.split(':')[0] + '"' + hint(c.name.split(':')[0], Object.keys(scope.ns))); c.children = expand(c, scope, depth); out.push(c); continue; }
        if (depth > 40) { errors.push('line ' + c.line + ' <' + c.name + '>: components nest too deep (a component that uses itself?)'); continue; }
        if (++count > 20000) { errors.push('too many component expansions'); return out; }
        for (const k of Object.keys(c.attrs)) { const v = c.attrs[k]; if (v.indexOf(':') >= 0 && (v[0] === '=' || v.indexOf('{') >= 0)) c.attrs[k] = v.replace(/\b([A-Za-z_][\w-]*):([A-Za-z_]\w*)\s*\(/g, (m, a, id) => { const k2 = scope.ns[a]; return k2 ? k2.lib.name + '__' + id + '(' : m; }); } // prop="=rl:on(a, b)" resolves in the caller's scope
        const props = propsOf(hit.comp); const vals = Object.assign({}, hit.params); const variants = {};
        for (const k of Object.keys(c.attrs)) {
          const dot = k.indexOf('.'); const base = dot < 0 ? k : k.slice(0, dot);
          if (base === 'slot' || base === 'id') continue;
          if (!props[base]) { errors.push('line ' + c.line + ' <' + c.name + '>: unknown prop "' + base + '"' + hint(base, Object.keys(props)) + ' (props: ' + Object.keys(props).join(', ') + ')'); continue; }
          if (dot >= 0) (variants[base] = variants[base] || {})[k.slice(dot + 1)] = c.attrs[k];
        }
        for (const p of Object.values(props)) {
          if (c.attrs[p.name] != null) vals[p.name] = c.attrs[p.name];
          else if (p.dflt != null) vals[p.name] = p.dflt;
          else { errors.push('line ' + c.line + ' <' + c.name + '>: missing prop "' + p.name + '"' + (p.doc ? ' (' + p.doc + ')' : '')); vals[p.name] = ''; }
        }
        vals.__dicts = hit.scope.lib ? hit.scope.lib.dicts : hit.scope.dicts || {};
        vals._uid = c.attrs.id || c.name.replace(':', '-') + '-' + uidOf(JSON.stringify(c.attrs) + (c.text || ''));
        vals._line = String(c.line);
        const slots = expand({ children: c.children }, scope, depth + 1).map((s) => { s.done = true; return s; });
        const body = applyStatic(hit.comp.children.filter((x) => x.name !== 'prop'), vals, variants, slots, errors, c.line, c.name);
        const res = expand({ children: body }, hit.scope, depth + 1);
        const mark = (e) => { if (!e.done) { e.line = c.line; e.children.forEach(mark); } };
        res.forEach(mark); out.push(...res);
      }
      return out;
    }
    r.children = r.children.filter((c) => c.name !== 'import' && c.name !== 'component');
    r.children = expand(r, docScope, 0);
    // drop library assets and fonts nothing uses (packages stay small); <font only="gu"> ships only with a gu choice
    const used = []; const choices = new Set();
    (function scan(e, skip) { if (skip) return; for (const [k, v] of Object.entries(e.attrs)) { used.push(v); if (e.name === 'choice' && k === 'id') choices.add(v); } used.push(e.text || ''); for (const c of e.children) scan(c, e.name === 'assets'); })(r, false);
    const all = used.join('\n');
    const uses = (id) => new RegExp('(^|[^\\w])' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^\\w]|$)').test(all);
    for (const a of r.children.filter((c) => c.name === 'assets')) a.children = a.children.filter((c) => !c.fromLib || (c.name === 'font' ? uses(c.attrs.family) && (!c.attrs.only || c.attrs.only.split(/[ ,]+/).some((x) => choices.has(x))) : uses(c.attrs.id)));
    for (const a of r.children.filter((c) => c.name === 'assets')) for (const c of a.children) delete c.attrs.only;
    const lineMap = [0]; const xmlOut = serializeXML(r, lineMap);
    return { xml: xmlOut, files, lineMap, errors, root: r };
  }
  // static template: %{prop} substitution, <if test>, <each items>, <slot>
  function applyStatic(nodes, vals, variants, slots, errors, line, who) {
    // %{p} = the prop's value; %{p#} = a short stable hash of it (ids that follow the content, e.g. say ids)
    // %{dict[p]}: the entry of <dict id="dict"> whose key is p's value; %{p:sum}: the sum of p's numbers
    const dicts = vals.__dicts || {};
    // %{p:first} its first non-space character, %{p:rest} all after its first word, %{p:lo} / %{p:hi} its first / last
    // whole number (0 if none): 'M src/a.ts' → M / src/a.ts; '3-5' → 3 / 5; '1>2' → 1 / 2 (0.12)
    const sub = (s, v) => (s.indexOf('%{') < 0 ? s : s.replace(/%\{([A-Za-z_][\w.|-]*)(?:\[([A-Za-z_][\w.-]*)\])?(#|:count|:sum|:first|:rest|:lo|:hi)?\}/g, (m, k, dk, h) => {
      if (dk != null) {
        const d = dicts[k]; const key = v[dk];
        if (!d) { errors.push('line ' + line + ' <' + who + '>: no <dict id="' + k + '">'); return ''; }
        if (key == null) { errors.push('line ' + line + ' <' + who + '>: %{' + dk + '} is not a prop here'); return ''; }
        if (d[key] == null) { errors.push('line ' + line + ' <' + who + '>: "' + key + '" is not in ' + k + hint(String(key), Object.keys(d))); return ''; }
        return d[key];
      }
      const val = k.indexOf('|') < 0 ? v[k] : k.split('|').map((x) => v[x]).find((x) => x != null && x !== '') ?? v[k.split('|').pop()];
      if (val == null) { errors.push('line ' + line + ' <' + who + '>: %{' + k + '} is not a prop here'); return ''; }
      if (h === '#') return 'h' + uidOf(val);
      if (h === ':first') return String(val).trim().charAt(0);
      if (h === ':rest') return String(val).trim().replace(/^\S+\s*/, '');
      if (h === ':lo' || h === ':hi') { const ns = String(val).match(/\d+/g) || ['0']; return h === ':lo' ? ns[0] : ns[ns.length - 1]; }
      if (h === ':sum') return String(String(val).split(/[|,\s]+/).filter((x) => NUMERIC.test(x)).reduce((a, x) => a + +x, 0));
      if (h) return String(val.split(/[\n‖]/.test(val) ? /\n|‖/ : '|').filter((x) => x.trim() !== '').length);
      return val;
    }));
    // a test compares only where the template itself has == or != (a prop's text may contain them too)
    const test = (raw, v) => {
      const masked = raw.replace(/%\{[^}]*\}/g, (m) => '\u0000'.repeat(m.length));
      const m = /^([\s\S]*?)\s*(==|!=)\s*([\s\S]*)$/.exec(masked);
      if (m) { const a = sub(raw.slice(0, m[1].length), v).trim(), b = sub(raw.slice(masked.length - m[3].length), v).trim(); return (a === b) === (m[2] === '=='); }
      return !['', '0', 'false', 'no', 'none'].includes(sub(raw, v).trim());
    };
    const out = [];
    for (const n of nodes) {
      if (n.name === 'slot') { const want = n.attrs.name || ''; for (const s of slots) if ((s.attrs.slot || '') === want) { delete s.attrs.slot; out.push(s); } continue; }
      if (n.name === 'if') {
        const ok = n.attrs.test != null ? test(n.attrs.test, vals) : n.attrs.not != null ? !test(n.attrs.not, vals) : true;
        const kids = n.children.filter((c) => c.name !== 'else'); const els = n.children.find((c) => c.name === 'else');
        out.push(...applyStatic(ok ? kids : els ? els.children : [], vals, variants, slots, errors, line, who)); continue;
      }
      if (n.name === 'each') {
        const as = n.attrs.as || 'item'; const sep = n.attrs.sep || '|'; const fsep = n.attrs.fsep || '::';
        const fields = (n.attrs.fields || '').split(',').map((x) => x.trim()).filter(Boolean);
        const items = n.attrs.n != null ? Array.from({ length: Math.max(0, Math.min(1000, Math.floor(+sub(n.attrs.n, vals) || 0))) }, (_, i) => String(i))
          : sub(n.attrs.items || '', vals).split(sep === 'lines' ? /\n|‖/ : sep).map((x) => (n.attrs.keep ? x.replace(/\s+$/, '') : x.trim())).filter((x, i, a) => (n.attrs.keep ? !(x === '' && (i === 0 || i === a.length - 1)) : x !== ''));
        items.forEach((it, i) => {
          const acc = items.slice(0, i).filter((x) => NUMERIC.test(x)).reduce((a, x) => a + +x, 0);
          const v = Object.assign({}, vals, { [as]: it, [as + '_i']: String(i), [as + '_1']: String(i + 1), [as + '_n']: String(items.length), [as + '_last']: i === items.length - 1 ? '1' : '0',
            [as + '_prev']: i > 0 ? items[i - 1] : '', [as + '_next']: i < items.length - 1 ? items[i + 1] : '', [as + '_acc']: String(+acc.toFixed(6)) });
          const parts = it.split(fsep).map((x) => x.trim()); for (let j = 0; j < Math.max(4, parts.length); j++) v[as + '.' + j] = parts[j] != null ? parts[j] : ''; fields.forEach((f, j) => (v[as + '.' + f] = parts[j] != null ? parts[j] : ''));
          out.push(...applyStatic(n.children, v, variants, slots, errors, line, who));
        });
        continue;
      }
      const c = { name: n.name, attrs: {}, children: [], text: sub(n.text || '', vals), line: n.line };
      for (const [k, v] of Object.entries(n.attrs)) {
        c.attrs[k] = sub(v, vals);
        if (k.indexOf('.') < 0 && v.indexOf('%{') >= 0) for (const [p, vs] of Object.entries(variants)) if (v.indexOf('%{' + p + '}') >= 0) for (const [tag, val] of Object.entries(vs)) if (n.attrs[k + '.' + tag] == null) c.attrs[k + '.' + tag] = sub(v, Object.assign({}, vals, { [p]: val }));
      }
      c.children = applyStatic(n.children, vals, variants, slots, errors, line, who);
      out.push(c);
    }
    return out;
  }
  // element tree → XML text; lineMap[outputLine] = the element's source line
  function serializeXML(el, lineMap) {
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').replace(/\n/g, '&#10;');
    const escT = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    let out = '<?xml version="1.0" encoding="UTF-8"?>\n'; let ln = 2;
    const put = (s, srcLine) => { lineMap[ln] = srcLine || 0; out += s + '\n'; ln += 1 + (s.match(/\n/g) || []).length; };
    (function w(e, ind) {
      const a = Object.entries(e.attrs).map(([k, v]) => ' ' + k + '="' + esc(v) + '"').join('');
      const text = e.text && e.text.trim() ? e.text : '';
      if (!e.children.length && !text) return put(ind + '<' + e.name + a + '/>', e.line);
      if (e.name === 'script' && !e.children.length) { const at = ln; put(ind + '<script' + a + '>' + escT(text) + '</script>', e.line); for (let k = at + 1; k < ln; k++) lineMap[k] = e.line + k - at; return; } // code keeps its line numbers
      if (!e.children.length) return put(ind + '<' + e.name + a + '>' + escT(text.trim()) + '</' + e.name + '>', e.line);
      put(ind + '<' + e.name + a + '>', e.line);
      if (text) put(ind + '  ' + escT(text.trim()), e.line);
      for (const c of e.children) w(c, ind + '  ');
      put(ind + '</' + e.name + '>', e.line);
    })(el, '');
    return out;
  }
  // a library's components and props, for docs and `tsvg lib`
  function describeLib(lib) {
    return { name: lib.name, version: lib.version, doc: lib.doc, params: Object.values(lib.params), components: Object.entries(lib.comps).map(([id, c]) => ({ id, doc: c.attrs.doc || '', props: Object.values(propsOf(c)) })) };
  }

  // ───────────────────────── expression language ─────────────────────────
  const PI = Math.PI;
  const EASE = {
    linear: (k) => k,
    in: (k) => k * k * k,
    out: (k) => 1 - Math.pow(1 - k, 3),
    io: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    back: (k) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
    elastic: (k) => (k === 0 || k === 1 ? k : Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * (2 * PI / 3)) + 1),
    step: (k) => (k < 1 ? 0 : 1),
  };
  const FNS = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, abs: Math.abs, sqrt: Math.sqrt,
    min: Math.min, max: Math.max, floor: Math.floor, ceil: Math.ceil, round: Math.round,
    pow: Math.pow, exp: Math.exp, log: Math.log, atan2: Math.atan2, sign: Math.sign,
    clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
    lerp: (a, b, k) => a + (b - a) * k,
    step: (e, x) => (x < e ? 0 : 1),
    smooth: (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); },
    fract: (x) => x - Math.floor(x),
    ease: (k, name) => (EASE[name] || EASE.linear)(Math.min(1, Math.max(0, k))),
    fmt: (n, d) => Number(n).toFixed(d || 0),
    commas: (n, d) => { const [a, b] = Number(n).toFixed(d || 0).split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b ? '.' + b : ''); }, // 12840 → 12,840
    // size of a picture of aspect a (w/h) fitted inside bw × bh (fit="contain")
    fitw: (a, bw, bh) => Math.min(bw, bh * a), fith: (a, bw, bh) => Math.min(bw / a, bh),
    num: (list, i) => { const p = String(list).trim().split(/[\s,]+/); return +p[((Math.floor(i) % p.length) + p.length) % p.length] || 0; }, // i-th number of "0.1 0.2 0.3"
    str: (x) => String(x),
    rgba: (r, g, b, a) => 'rgba(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ',' + (a == null ? 1 : a) + ')',
    mix: (a, b, k) => lerpAny(a, b, k),
    // deterministic pseudo-random 0…1 for a seed, and smooth 1-D value noise (same result on every engine)
    rand: (n) => { const x = Math.sin((+n || 0) * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); },
    noise: (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); const r = (n) => { const y = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return y - Math.floor(y); }; return r(i) + (r(i + 1) - r(i)) * u; },
  };

  function tokenize(src) {
    const out = []; let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/[0-9.]/.test(c)) { const m = /^[0-9]*\.?[0-9]+(e[-+]?[0-9]+)?/i.exec(src.slice(i)); if (!m) throw new Error('bad number in ' + src); out.push({ t: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue; }
      if (/[A-Za-z_$]/.test(c)) { const m = /^\$?[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i)); out.push({ t: 'id', v: m[0] }); i += m[0].length; continue; }
      if (c === "'" || c === '"') { const j = src.indexOf(c, i + 1); if (j < 0) throw new Error('unclosed string in ' + src); out.push({ t: 'str', v: src.slice(i + 1, j) }); i = j + 1; continue; }
      const two = src.slice(i, i + 2);
      if (['==', '!=', '<=', '>=', '&&', '||'].includes(two)) { out.push({ t: 'op', v: two }); i += 2; continue; }
      if ('+-*/%^<>!?:(),'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
      throw new Error("bad character '" + c + "' in " + src);
    }
    return out;
  }
  const BP = { '?': 1, '||': 2, '&&': 3, '==': 4, '!=': 4, '<': 5, '>': 5, '<=': 5, '>=': 5, '+': 6, '-': 6, '*': 7, '/': 7, '%': 7, '^': 8 };
  const BIN = {
    '+': (x, y) => (typeof x === 'string' || typeof y === 'string' ? String(x) + String(y) : x + y),
    '-': (x, y) => x - y, '*': (x, y) => x * y, '/': (x, y) => x / y,
    '%': (x, y) => ((x % y) + y) % y, '^': (x, y) => Math.pow(x, y),
    '==': (x, y) => (x == y ? 1 : 0), '!=': (x, y) => (x != y ? 1 : 0),
    '<': (x, y) => (x < y ? 1 : 0), '>': (x, y) => (x > y ? 1 : 0), '<=': (x, y) => (x <= y ? 1 : 0), '>=': (x, y) => (x >= y ? 1 : 0),
  };
  function compile(src) {
    const toks = tokenize(src); let p = 0;
    const peek = () => toks[p]; const next = () => toks[p++];
    const expect = (v) => { const k = next(); if (!k || k.v !== v) throw new Error("expected '" + v + "' in " + src); };
    function prefix() {
      const k = next(); if (!k) throw new Error('unexpected end of ' + src);
      if (k.t === 'num' || k.t === 'str') { const v = k.v; return () => v; }
      if (k.t === 'op' && k.v === '(') { const e = expr(0); expect(')'); return e; }
      if (k.t === 'op' && k.v === '-') { const e = expr(9); return (env) => -e(env); }
      if (k.t === 'op' && k.v === '!') { const e = expr(9); return (env) => (e(env) ? 0 : 1); }
      if (k.t === 'id') {
        const name = k.v;
        if (peek() && peek().v === '(') {
          next(); const args = [];
          if (peek() && peek().v !== ')') { do { args.push(expr(0)); } while (peek() && peek().v === ',' && next()); }
          expect(')');
          return (env) => {
            const vals = args.map((a) => a(env));
            if (name === 's') return strOf(env.doc, String(vals[0]), env);
            if (name === 'nth') { // nth('a | b | c', i) or nth('$accent, #f00', i): i-th item (wraps); $tokens resolve, numbers stay numbers
              const sl = String(vals[0]); const items = sl.split(sl.indexOf('|') >= 0 ? '|' : ',').map((x) => x.trim());
              const it = items[((Math.floor(+vals[1] || 0) % items.length) + items.length) % items.length];
              return it[0] === '$' ? lookup(env, it) : NUMERIC.test(it) ? parseFloat(it) : it;
            }
            if (name === 'cue' || name === 'cueEnd') {
              const sc = env.scene; const c = sc && sc.cues[vals[0]];
              if (!c) throw new Error(sc ? 'no <say> "' + vals[0] + '" in scene ' + sc.id + ' (cue takes a say id or 0, 1, …)' : name + '() works inside a scene');
              return name === 'cue' ? c.at : c.end;
            }
            if (name === 'aspect') { const im = env.images && env.images[vals[0]]; const w = im && (im.naturalWidth || im.width), h = im && (im.naturalHeight || im.height); return w && h ? w / h : vals[1] != null ? vals[1] : 1.6; } // width / height of a loaded image
            // time lists (beats, cues): since(t, 'beats') seconds since the last time ≤ t, idx(t, 'beats') how many ≤ t,
            // pulse(t, 'beats', decay) 1 on each time, fading with exp(-(t − last)/decay)
            if (name === 'since' || name === 'idx' || name === 'pulse') {
              const list = env.doc && env.doc.data[vals[1]]; if (!list) throw new Error('unknown data ' + vals[1]);
              const t = +vals[0]; let lo = 0, hi = list.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (+list[mid] <= t) lo = mid + 1; else hi = mid; }
              if (name === 'idx') return lo;
              const dt = lo ? t - +list[lo - 1] : Infinity;
              return name === 'since' ? (lo ? dt : 1e9) : lo ? Math.exp(-dt / (vals[2] > 0 ? +vals[2] : 0.25)) : 0;
            }
            if (name === 'data' || name === 'count') {
              const list = env.doc && env.doc.data[vals[0]]; if (!list) throw new Error('unknown data ' + vals[0]);
              if (name === 'count') return list.length;
              const i = Math.floor(vals[1]); return list[((i % list.length) + list.length) % list.length];
            }
            if (FNS[name]) return FNS[name].apply(null, vals);
            const f = env.fns && env.fns[name]; if (!f) throw new Error('unknown function ' + name + '()');
            return f(vals, env);
          };
        }
        if (name === 'PI') return () => PI;
        if (name === 'true') return () => 1;
        if (name === 'false') return () => 0;
        return (env) => lookup(env, name);
      }
      throw new Error("unexpected '" + k.v + "' in " + src);
    }
    function expr(rbp) {
      let left = prefix();
      for (;;) {
        const k = peek(); if (!k || k.t !== 'op' || !(k.v in BP) || BP[k.v] <= rbp) break;
        next(); const op = k.v;
        if (op === '?') { const a = expr(0); expect(':'); const b = expr(0); const c = left; left = (env) => (c(env) ? a(env) : b(env)); continue; }
        const right = expr(op === '^' ? BP[op] - 1 : BP[op]); const l = left;
        if (op === '&&') left = (e) => (l(e) && right(e) ? 1 : 0);
        else if (op === '||') left = (e) => (l(e) || right(e) ? 1 : 0);
        else { const f = BIN[op]; left = (e) => f(l(e), right(e)); }
      }
      return left;
    }
    const e = expr(0); if (p < toks.length) throw new Error("unexpected '" + toks[p].v + "' in " + src); return e;
  }
  function lookup(env, name) {
    if (name[0] === '$') { const v = env.theme[name.slice(1)]; if (v === undefined) throw new Error('unknown theme token ' + name); return v; }
    if (name in env.vars) return env.vars[name];
    if (name in env.opts) return env.opts[name];
    throw new Error('unknown variable ' + name);
  }

  // ───────────────────────── document model ─────────────────────────
  const SHAPES = new Set(['rect', 'circle', 'ellipse', 'line', 'path', 'text', 'image', 'video', 'group', 'use', 'row', 'col', 'grid']);
  const VIDEO_EXT = /\.(mp4|webm|mov|m4v)$/i;
  const LAYOUTS = new Set(['row', 'col', 'grid']); // auto layout containers (0.5)
  const NUMERIC = /^-?[0-9]*\.?[0-9]+$/;
  const AUDIO_EXT = /\.(ogg|opus|mp3|m4a|wav|aac|flac)$/i;
  const FONT_EXT = /\.(ttf|otf|woff2?)$/i;

  function parse(xml, o) {
    let r;
    if (typeof xml === 'string' && needsLibs(xml)) { const f = flatten(xml, o && o.libs, o); if (f.errors.length) throw new Error(f.errors[0]); r = f.root; }
    else r = typeof xml === 'string' ? parseXML(xml) : xml;
    if (r.name !== 'tsvg') throw new Error('root element must be <tsvg>, found <' + r.name + '>');
    const kids = (el, name) => el.children.filter((c) => !name || c.name === name);
    const one = (name) => kids(r, name)[0];
    const doc = {
      version: r.attrs.version || VERSION, title: r.attrs.title || '', font: r.attrs.font || '', layouts: [], options: [], mixes: {}, themes: {}, strings: {},
      fns: {}, fnSrc: {}, data: {}, symbols: {}, gradients: {}, clips: {}, masks: {}, assets: {}, fonts: [], scenes: [], backdrop: [], overlay: [],
      audio: [], says: [], voices: {}, chapters: [], duration: 0, warnings: [],
    };
    // web mode: <tsvg mode="web"> may load JavaScript libraries and carry one <script>. The core only reads them;
    // web/tsvg-web.js runs them, and only where the page allows it.
    if (r.attrs.mode === 'web') { const sc = one('script'); doc.web = { modules: kids(one('modules') || { children: [] }, 'module').map((l) => ({ name: l.attrs.name, src: l.attrs.src, line: l.line })), script: sc ? { code: sc.text, line: sc.line } : null }; }
    for (const l of kids(one('layouts') || r, 'layout')) doc.layouts.push({ id: l.attrs.id, w: +l.attrs.w, h: +l.attrs.h });
    if (!doc.layouts.length) doc.layouts.push({ id: 'landscape', w: 1920, h: 1080 });
    for (const o of kids(one('options') || r, 'option')) doc.options.push({ id: o.attrs.id, label: o.attrs.label || o.attrs.id, default: o.attrs.default, choices: kids(o, 'choice').map((c) => ({ id: c.attrs.id, label: c.attrs.label || c.attrs.id })) });
    for (const m of kids(one('mixes') || r, 'mix')) { const g = {}; for (const k in m.attrs) if (k !== 'id') g[k] = +m.attrs[k]; doc.mixes[m.attrs.id] = g; }
    for (const th of kids(one('themes') || r, 'theme')) { const a = Object.assign({}, th.attrs); delete a.id; doc.themes[th.attrs.id] = a; }
    for (const s of kids(one('strings') || r, 's')) { const a = Object.assign({}, s.attrs); delete a.id; doc.strings[s.attrs.id] = a; }
    const defs = one('defs');
    if (defs) for (const d of defs.children) {
      const id = d.attrs.id;
      if (d.name === 'fn') {
        const args = (d.attrs.args || '').split(',').map((s) => s.trim()).filter(Boolean); const src = d.text.trim(); const body = compile(src);
        doc.fnSrc[id] = { args, src };
        doc.fns[id] = (vals, env) => { const vars = Object.assign({}, env.vars); args.forEach((n, i) => (vars[n] = vals[i])); return body(Object.assign({}, env, { vars })); };
      } else if (d.name === 'symbol') doc.symbols[id] = buildNodes(d);
      else if (d.name === 'linear' || d.name === 'radial') doc.gradients[id] = { type: d.name, a: d.attrs, stops: kids(d, 'stop').map((s) => s.attrs) };
      else if (d.name === 'clip') doc.clips[id] = buildNodes(d);
      else if (d.name === 'mask') doc.masks[id] = buildNodes(d);
      else if (d.name === 'data') doc.data[id] = (d.attrs.v != null ? d.attrs.v : d.text).split(/[,\n]/).map((x) => x.trim()).filter((x) => x !== '').map((x) => (NUMERIC.test(x) ? parseFloat(x) : x.replace(/^['"]|['"]$/g, '')));
    }
    for (const a of kids(one('assets') || r)) {
      if (a.name === 'font') doc.fonts.push({ id: a.attrs.id, family: a.attrs.family || a.attrs.id, src: a.attrs.src, weight: a.attrs.weight || '1 1000', style: a.attrs.style || 'normal' });
      else if (a.name === 'asset') doc.assets[a.attrs.id] = { src: a.attrs.src, type: a.attrs.type || guessType(a.attrs.src), poster: a.attrs.poster, dur: a.attrs.dur != null ? +a.attrs.dur : undefined };
    }
    for (const v of kids(one('voices') || r, 'voice')) doc.voices[v.attrs.say + '|' + v.attrs.lang] = { src: v.attrs.src, dur: +v.attrs.dur || 0, hash: v.attrs.hash || '', engine: v.attrs.engine || '' };
    for (const m of kids(r, 'music')) doc.audio.push({ bus: m.attrs.bus || 'music', src: m.attrs.src, start: +(m.attrs.start || 0), loop: m.attrs.loop === '1', vol: +(m.attrs.vol || 1), when: m.attrs.when, beats: m.attrs.beats });
    const bd = one('backdrop'); if (bd) doc.backdrop = buildNodes(bd);
    const ov = one('overlay'); if (ov) doc.overlay = buildNodes(ov);
    // the timeline is kept as written; timing() lays it out for one option set (scene lengths may follow the narration)
    doc.sceneSrc = []; let sayN = 0;
    for (const sc of kids(one('timeline') || r, 'scene')) {
      const src = { id: sc.attrs.id, a: sc.attrs, nodes: buildNodes(sc), says: [], sfx: [], line: sc.line };
      walk(sc, (el) => {
        if (el.name === 'say') { src.says.push({ key: el.attrs.id || (el.attrs.text && el.attrs.text[0] === '@' ? el.attrs.text.slice(1) : 'say' + sayN), raw: el.attrs, scene: sc.attrs.id }); sayN++; }
        if (el.name === 'sfx') src.sfx.push(el.attrs);
      });
      doc.sceneSrc.push(src);
    }
    doc.music = doc.audio.slice();
    for (const m of doc.music) if (m.beats && !doc.data[m.beats]) doc.data[m.beats] = []; // until tsvg bake writes the grid
    doc.timelineIn = (one('timeline') || {}).attrs ? one('timeline').attrs.in : undefined; // default transition for every scene
    const varied = (a, names) => Object.keys(a).some((k) => names.includes(k.split('.')[0]) && k.includes('.'));
    doc.timed = doc.sceneSrc.some((s) => s.a.dur === 'auto' || varied(s.a, ['dur', 'start']) || s.says.some((x) => varied(x.raw, ['at'])) || s.sfx.some((x) => varied(x, ['at'])));
    doc.rootDuration = r.attrs.duration;
    Object.assign(doc, timing(doc, defaults(doc)));
    return doc;

    function walk(el, f) { for (const c of el.children) { f(c); walk(c, f); } }
    function buildNodes(el) {
      const out = [];
      for (const c of el.children) {
        if (!SHAPES.has(c.name) && !(c.name === 'canvas' && doc.web)) continue; // <canvas>: web mode only
        const node = { type: c.name, a: c.attrs, anims: [], children: [], line: c.line };
        if ((c.name === 'image' || c.name === 'video') && c.attrs.src && !doc.assets[c.attrs.src] && /[/.]/.test(c.attrs.src)) doc.assets[c.attrs.src] = { src: c.attrs.src, type: c.name, poster: c.attrs.poster }; // <image src="path.png"> needs no <asset>
        for (const k of c.children) {
          if (k.name === 'anim') node.anims.push({ prop: k.attrs.prop, a: k.attrs });
          else if (k.name === 'keys') node.anims.push({ prop: k.attrs.prop, keys: parseKeys(k.attrs.v || k.text), ease: k.attrs.ease || 'io' });
        }
        if (c.name === 'group' || LAYOUTS.has(c.name)) node.children = buildNodes(c);
        out.push(node);
      }
      return out;
    }
  }
  function guessType(src) { return /\.(glb|gltf|bin|hdr|exr|json)$/i.test(src || '') ? 'file' : AUDIO_EXT.test(src || '') ? 'audio' : FONT_EXT.test(src || '') ? 'font' : VIDEO_EXT.test(src || '') ? 'video' : 'image'; }
  // ───────────────────────── timing ─────────────────────────
  // Scene starts/lengths, say and sfx times for one option set. dur="auto": the scene lasts as long as its narration
  // in the chosen language (+ pad, at least min); a <say> without at= in such a scene follows the previous one (+ gap).
  // dur.gu / start.gu / at.gu variants work too. cue('key') / cueEnd('key') (or cue(0) = the scene's first line) give
  // a line's start / end inside the scene, so animations can follow the voice.
  function lineDur(doc, x, lang, env) {
    const baked = doc.voices[x.key + '|' + lang];
    if (baked && baked.dur) return baked.dur;
    if (x.raw.dur) return +x.raw.dur;
    let text = ''; try { text = String(value(x.raw.text, env, doc)); } catch (e) {}
    return Math.max(1.5, text.split(/\s+/).length * 0.42);
  }
  function timing(doc, opts) {
    const env = makeEnv(doc, opts, doc.layouts[0], 0, null);
    const num = (a, k, d) => { const raw = pick(a, k, env); if (raw == null) return d; try { return value(raw, env, doc); } catch (e) { throw where(e, k + '="' + raw + '"'); } };
    const scenes = [], says = [], audio = doc.music.slice(), chapters = []; let cursor = 0, duration = 0;
    for (const s of doc.sceneSrc) {
      const start = +num(s.a, 'start', cursor); const rawDur = num(s.a, 'dur', null); const auto = rawDur === 'auto';
      const gap = +num(s.a, 'gap', 0.3); const cues = {}; let prevEnd = null, last = 0, i = 0;
      for (const x of s.says) {
        const on = !x.raw.when || compiled(x.raw.when[0] === '=' ? x.raw.when.slice(1) : x.raw.when)(env);
        const explicit = pick(x.raw, 'at', env);
        const at = explicit != null ? +value(explicit, env, doc) : auto ? (prevEnd == null ? 0.4 : prevEnd + gap) : 0;
        const d = lineDur(doc, x, opts.lang, env);
        says.push({ key: x.key, start: start + at, raw: x.raw, scene: s.id });
        if (on) { cues[x.key] = cues[i] = { at, end: at + d }; i++; prevEnd = at + d; last = Math.max(last, at + d); }
      }
      let dur;
      if (auto) dur = Math.round(Math.max(+num(s.a, 'min', 2), last + +num(s.a, 'pad', 0.8)) * 1000) / 1000;
      else { dur = +rawDur; if (!(dur > 0)) throw new Error('<scene id="' + s.id + '"> needs dur > 0 (or dur="auto")'); }
      for (const f of s.sfx) audio.push({ bus: f.bus || 'sfx', src: f.src, start: start + +num(f, 'at', 0), vol: +(f.vol || 1), when: f.when });
      scenes.push({ id: s.id, start, dur, nodes: s.nodes, cues, line: s.line, trans: pick(s.a, 'in', env) != null ? pick(s.a, 'in', env) : doc.timelineIn });
      if (s.a.chapter) chapters.push({ t: start, label: s.a.chapter });
      cursor = Math.round((start + dur) * 1000) / 1000; duration = Math.max(duration, cursor);
    }
    if (doc.rootDuration) duration = +doc.rootDuration;
    return { scenes, says, audio, chapters, duration };
  }
  // the document as timed for these options (itself when nothing depends on them)
  function forOptions(doc, opts) {
    if (!doc.timed || !opts) return doc;
    const key = doc.options.map((o) => opts[o.id]).join('|');
    if (!doc.views) Object.defineProperty(doc, 'views', { value: new Map(), enumerable: false });
    let v = doc.views.get(key);
    if (!v) { v = Object.assign({}, doc, timing(doc, Object.assign(defaults(doc), opts))); Object.defineProperty(v, 'views', { value: new Map(), enumerable: false }); v.timed = false; doc.views.set(key, v); }
    return v;
  }
  function parseKeys(s) { return s.split(';').map((x) => x.trim()).filter(Boolean).map((x) => { const i = x.indexOf(':'); return { at: +x.slice(0, i), v: x.slice(i + 1).trim() }; }); }

  // ───────────────────────── value resolution ─────────────────────────
  const cache = new Map();
  function compiled(src) { let f = cache.get(src); if (!f) { f = compile(src); cache.set(src, f); } return f; }

  function strOf(doc, id, env) {
    const s = doc.strings[id]; if (!s) throw new Error('unknown string @' + id);
    const lang = env.opts.lang; const v = s[lang] != null ? s[lang] : s.en != null ? s.en : Object.values(s)[0];
    return template(v, env);
  }
  function template(s, env) { return s.indexOf('{') < 0 ? s : s.replace(/\{([^}]+)\}/g, (_, e) => String(compiled(e)(env))); }
  function value(raw, env, doc) {
    if (raw == null) return undefined;
    if (raw[0] === '\\') return raw.slice(1); // escape: \=> is the literal text "=>"
    if (raw[0] === '=') return compiled(raw.slice(1))(env);
    if (raw[0] === '@') return strOf(doc, raw.slice(1), env);
    if (raw[0] === '$' && /^\$[A-Za-z_]\w*$/.test(raw)) return lookup(env, raw);
    if (NUMERIC.test(raw)) return parseFloat(raw);
    return template(raw, env);
  }
  // attribute variants: x.portrait, size.gu, fill.light … first matching tag wins
  // (most nodes have none, and this runs for every value of every frame: look once whether an object has any)
  const VARIANTS = new WeakMap();
  function pick(a, name, env) {
    let v = VARIANTS.get(a);
    if (v === undefined) { v = Object.keys(a).some((k) => k.includes('.')); VARIANTS.set(a, v); }
    if (!v) return a[name];
    for (const tag of env.tags) { const k = name + '.' + tag; if (k in a) return a[k]; }
    return a[name];
  }
  function attr(node, name, env, doc, dflt) {
    const raw = pick(node.a, name, env);
    let v; try { v = value(raw, env, doc); } catch (e) { throw where(e, name + '="' + raw + '"'); }
    return v === undefined ? dflt : v;
  }
  // errors say where they happened: the attribute, then the element's line (added once, innermost first)
  function where(e, ctx) { if (!(e instanceof Error) || (typeof DOMException !== 'undefined' && e instanceof DOMException)) e = new Error(String(e && e.message || e)); if (!e.tsvgAttr) { e.tsvgAttr = true; e.message = ctx + ': ' + e.message; } return e; }

  function parseColor(c) {
    if (typeof c !== 'string') return null;
    let m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(c);
    if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255, m[2] ? parseInt(m[2], 16) / 255 : 1]; }
    m = /^#([0-9a-f]{3})([0-9a-f])?$/i.exec(c); if (m) return [...m[1]].map((h) => parseInt(h + h, 16)).concat(m[2] ? parseInt(m[2] + m[2], 16) / 255 : 1);
    m = /^rgba?\(([^)]+)\)$/.exec(c); if (m) { const p = m[1].split(',').map(Number); return [p[0], p[1], p[2], p[3] == null ? 1 : p[3]]; }
    return null;
  }
  const NUMS = /-?(?:[0-9]+\.?[0-9]*|\.[0-9]+)(?:e[-+]?[0-9]+)?/gi;
  function lerpAny(a, b, k) {
    if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * k;
    const ca = parseColor(a), cb = parseColor(b);
    if (ca && cb) return 'rgba(' + [0, 1, 2].map((i) => Math.round(ca[i] + (cb[i] - ca[i]) * k)).join(',') + ',' + +(ca[3] + (cb[3] - ca[3]) * k).toFixed(3) + ')';
    // morph: two strings with the same skeleton (e.g. path data with the same commands) interpolate number by number
    if (typeof a === 'string' && typeof b === 'string') {
      const na = a.match(NUMS), nb = b.match(NUMS);
      if (na && nb && na.length === nb.length && a.replace(NUMS, '#') === b.replace(NUMS, '#')) { let i = 0; return a.replace(NUMS, () => { const v = +na[i] + (+nb[i] - +na[i]) * k; i++; return String(+v.toFixed(3)); }); }
    }
    return k < 1 ? a : b;
  }
  function withAlpha(c, a) { const p = parseColor(c); if (!p || a >= 1) return c; return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + +(p[3] * a).toFixed(3) + ')'; }

  // web mode: the value a script gave this shape's property (undefined: it did not)
  function scripted(node, name, env) { const s = env.web && node.a.id != null ? env.web.get(node.a.id) : undefined; return s ? s[name] : undefined; }
  // property = a script's value (web mode), else the base attribute, then <anim>/<keys> in order (later started anims win)
  function prop(node, name, env, doc, dflt) {
    if (env.web) { const s = scripted(node, name, env); if (s !== undefined) return s; }
    let v = attr(node, name, env, doc, dflt);
    let first = true;
    for (const an of node.anims) {
      if (an.prop !== name) continue;
      const lt = env.vars.T - env.vars.T0;
      if (an.keys) {
        const ks = an.keys; const ease = EASE[an.ease] || EASE.io;
        if (lt <= ks[0].at) v = value(ks[0].v, env, doc);
        else if (lt >= ks[ks.length - 1].at) v = value(ks[ks.length - 1].v, env, doc);
        else for (let i = 0; i < ks.length - 1; i++) if (lt >= ks[i].at && lt < ks[i + 1].at) { v = lerpAny(value(ks[i].v, env, doc), value(ks[i + 1].v, env, doc), ease((lt - ks[i].at) / (ks[i + 1].at - ks[i].at))); break; }
        first = false; continue;
      }
      const a = an.a;
      const at = +value(pick(a, 'at', env) || '0', env, doc), dur = +value(pick(a, 'dur', env) || '0.5', env, doc);
      const from = pick(a, 'from', env) != null ? value(pick(a, 'from', env), env, doc) : v;
      const to = pick(a, 'to', env) != null ? value(pick(a, 'to', env), env, doc) : v;
      if (lt < at) { if (first) v = from; }
      else { const k = dur > 0 ? Math.min(1, (lt - at) / dur) : 1; v = lerpAny(from, to, (EASE[a.ease] || EASE.out)(k)); }
      first = false;
    }
    return v;
  }

  // ───────────────────────── rendering ─────────────────────────
  const FONT = "system-ui, -apple-system, 'Segoe UI', 'Noto Sans Gujarati', 'Gujarati Sangam MN', sans-serif";
  const pathLen = new Map();
  function lengthOf(d) {
    if (pathLen.has(d)) return pathLen.get(d);
    let L = 1000;
    try { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); L = p.getTotalLength(); } catch (e) {}
    pathLen.set(d, L); return L;
  }

  function makeEnv(doc, opts, layout, t, images) {
    const theme = doc.themes[opts.theme] || Object.values(doc.themes)[0] || {};
    const tags = [layout.id].concat(doc.options.map((o) => opts[o.id]).filter(Boolean));
    return { doc, opts, theme, tags, fns: doc.fns, images, vars: { t, T: t, T0: 0, p: 0, W: layout.w, H: layout.h, dur: doc.duration, portrait: layout.h > layout.w ? 1 : 0, layout: layout.id } };
  }
  function drawNodes(ctx, nodes, env) { for (const n of nodes) drawNode(ctx, n, env); }
  function visible(n, env) {
    const a = n.a;
    const w = pick(a, 'when', env);
    if (w != null && !compiled(w[0] === '=' ? w.slice(1) : w)(env)) return false;
    if (a.only) { const want = a.only.split(/[ ,]+/); if (!want.some((x) => env.tags.includes(x))) return false; }
    const T = env.vars.T;
    const at = a.at != null ? +value(pick(a, 'at', env), env, env.doc) : null;
    if (at != null && T < at) return false;
    if (a.dur != null && T > (at || 0) + +value(pick(a, 'dur', env), env, env.doc)) return false;
    return true;
  }
  // fill/stroke paint: colour, $token, or url(#gradient)
  function paintOf(ctx, v, env, alpha) {
    if (v == null || v === 'none') return null;
    const m = /^url\(#([\w-]+)\)$/.exec(v);
    if (!m) return alpha < 1 ? withAlpha(v, alpha) : v;
    const g = env.doc.gradients[m[1]]; if (!g) throw new Error('unknown gradient #' + m[1]);
    const n = (k, d) => { const r = pick(g.a, k, env); return r == null ? d : +value(r, env, env.doc); };
    const grad = g.type === 'linear' ? ctx.createLinearGradient(n('x1', 0), n('y1', 0), n('x2', 100), n('y2', 0)) : ctx.createRadialGradient(n('fx', n('x', 0)), n('fy', n('y', 0)), 0, n('x', 0), n('y', 0), n('r', 100));
    for (const s of g.stops) grad.addColorStop(Math.min(1, Math.max(0, +value(s.at || '0', env, env.doc))), withAlpha(String(value(s.color || '#000', env, env.doc)), (s.opacity != null ? +value(s.opacity, env, env.doc) : 1) * (alpha == null ? 1 : alpha)));
    return grad;
  }
  // Path2D of a shape node (for clip paths); null when the node has no area
  function shapePath(n, env) {
    const P = (k, d) => prop(n, k, env, env.doc, d);
    const p = new Path2D();
    if (n.type === 'rect') { const w = P('w', 100), h = P('h', 100), x = P('x', 0) - w * P('ax', 0), y = P('y', 0) - h * P('ay', 0), r = P('r', 0); if (r > 0 && p.roundRect) p.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); else p.rect(x, y, w, h); return p; }
    if (n.type === 'circle' || n.type === 'ellipse') { const rx = P('r', P('rx', 50)), ry = n.type === 'ellipse' ? P('ry', rx) : rx; p.ellipse(P('x', 0), P('y', 0), Math.max(0, rx), Math.max(0, ry), 0, 0, 2 * PI); return p; }
    if (n.type === 'path') { const q = new Path2D(); const x = P('x', 0), y = P('y', 0); q.addPath(new Path2D(P('d', '')), { a: 1, b: 0, c: 0, d: 1, e: x, f: y }); return q; }
    return null;
  }
  function shadowOf(ctx, raw, env) {
    if (!raw || raw === 'none') return;
    const parts = String(raw).trim().split(/\s+/);
    const k = ctx.getTransform ? Math.sqrt(Math.abs(ctx.getTransform().a * ctx.getTransform().d - ctx.getTransform().b * ctx.getTransform().c)) : 1;
    ctx.shadowOffsetX = +parts[0] * k; ctx.shadowOffsetY = +parts[1] * k; ctx.shadowBlur = +(parts[2] || 0) * k;
    const c = parts[3] || '#0008'; ctx.shadowColor = c[0] === '$' ? lookup(env, c) : c;
  }

  function fontOf(P, doc) {
    const fams = String(P('font', '') || doc.font || '').split(',').map((f) => f.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    return (P('italic', 0) ? 'italic ' : '') + P('weight', 400) + ' ' + P('size', 48) + 'px ' + famList(fams);
  }
  // a code font that did not load falls back to a monospace one, never to the proportional UI font (columns stay aligned)
  const MONO = "ui-monospace, Menlo, Consolas, 'DejaVu Sans Mono', 'Liberation Mono', monospace";
  function famList(fams) { return fams.map((f) => "'" + f + "', ").join('') + (fams.some((f) => /mono|code|courier|consol/i.test(f)) ? MONO : FONT); }
  function textOf(n, env) {
    const js = scripted(n, 'text', env); const raw = pick(n.a, 'text', env); const t = js !== undefined ? String(js) : raw != null && NUMERIC.test(raw) ? raw : String(value(raw, env, env.doc) ?? '');
    if (n.a.syntax == null || n.a.syntax === '' || n.a.syntax === '0') return t;
    const bg = parseColor(env.theme && env.theme.bg); const dark = !bg || (bg[0] * 299 + bg[1] * 587 + bg[2] * 114) / 1000 < 140;
    return syntaxMarkup(t, String(pick(n.a, 'syntax', env)), dark);
  }

  // ───────── syntax="ts|js|py|go|dart|rust|java|kotlin|swift|c|sh|sql|json|yaml|html|css|diff" (0.12) ─────────
  // The text becomes rich markup with one colour per token (keywords, strings, comments, numbers, calls, types);
  // leading spaces are kept. Palette follows the theme's bg (GitHub dark / light). Same output in the Flutter engine.
  const SYN_C = 'break case catch class const continue default do else enum extends false finally for if import in new null return static super switch this throw true try void while';
  const SYN_KW = {
    js: SYN_C + ' async await delete export from function instanceof let of typeof var yield undefined',
    py: 'and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield self',
    go: 'break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var nil true false',
    dart: SYN_C + ' abstract as async await dynamic extends factory final get implements is late library mixin on part required set show sealed typedef var with yield',
    rust: 'as async await break const continue crate else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while',
    java: SYN_C + ' abstract boolean byte char double final float implements instanceof int interface long native package private protected public short synchronized throws transient var',
    kotlin: SYN_C + ' as by data fun in interface internal is object open override private protected public sealed suspend typealias val var when',
    swift: SYN_C + ' as associatedtype defer extension fileprivate func guard inout internal is let mutating nil open operator private protocol public repeat self Self some struct typealias var where',
    c: SYN_C + ' auto char double extern float goto inline int long register short signed sizeof struct typedef union unsigned volatile include define',
    sh: 'if then else elif fi for while until do done case esac in function return export local readonly echo exit set unset source cd',
    sql: 'select from where and or not insert into values update set delete create table index join left right inner outer full on group by order having limit offset as null is in like between returning primary key foreign references distinct union all case when then else end begin commit',
    css: 'important',
  };
  SYN_KW.ts = SYN_KW.js + ' interface type implements private public protected readonly declare as keyof namespace abstract satisfies never unknown any';
  const SYN_ALIAS = { javascript: 'js', jsx: 'js', mjs: 'js', typescript: 'ts', tsx: 'ts', svelte: 'ts', vue: 'ts', python: 'py', golang: 'go', rs: 'rust', kt: 'kotlin', cpp: 'c', 'c++': 'c', h: 'c', cs: 'java', csharp: 'java', bash: 'sh', zsh: 'sh', shell: 'sh', console: 'sh', yml: 'yaml', xml: 'html', svg: 'html', tsvg: 'html', scss: 'css', patch: 'diff' };
  const SYN_PAL = {
    dark: { kw: '#ff7b72', str: '#a5d6ff', com: '#8b949e', num: '#79c0ff', fn: '#d2a8ff', type: '#ffa657', add: '#3fb950', del: '#f85149', meta: '#d2a8ff' },
    light: { kw: '#cf222e', str: '#0a3069', com: '#6e7781', num: '#0550ae', fn: '#8250df', type: '#953800', add: '#1a7f37', del: '#cf222e', meta: '#8250df' },
  };
  const synEsc = (t) => t.replace(/[\\*`=\[]/g, (c) => '\\' + c);
  const synTok = (t, c) => (c && !/[\]\n]/.test(t) ? '[' + t + '](' + c + ')' : synEsc(t));
  function syntaxMarkup(src, lang, dark) {
    lang = String(lang || '').toLowerCase(); if (lang.includes('.')) lang = lang.slice(lang.lastIndexOf('.') + 1); lang = SYN_ALIAS[lang] || lang; // a file name works too
    const P = SYN_PAL[dark ? 'dark' : 'light'];
    if (lang === 'diff') return src.split('\n').map((l) => synTok(l, /^\+/.test(l) ? P.add : /^-/.test(l) ? P.del : /^@@/.test(l) ? P.meta : null)).join('\n');
    const kw = new Set((SYN_KW[lang] || (lang === 'json' || lang === 'yaml' || lang === 'html' ? '' : SYN_KW.ts)).split(' ').filter(Boolean));
    const ci = lang === 'sql';
    const hashCom = ['py', 'sh', 'yaml'].includes(lang), dashCom = lang === 'sql', slashCom = !['py', 'sh', 'yaml', 'sql', 'html', 'json'].includes(lang);
    const out = []; let i = 0; const n = src.length; let plain = '';
    const flush = () => { if (plain) { out.push(synEsc(plain)); plain = ''; } };
    const emit = (t, c) => { flush(); out.push(t.split('\n').map((x) => synTok(x, c)).join('\n')); };
    while (i < n) {
      const ch = src[i], two = src.slice(i, i + 2);
      if ((slashCom && two === '//') || (hashCom && ch === '#') || (dashCom && two === '--')) { let j = src.indexOf('\n', i); if (j < 0) j = n; emit(src.slice(i, j), P.com); i = j; continue; }
      if ((slashCom || lang === 'css') && two === '/*') { let j = src.indexOf('*/', i + 2); j = j < 0 ? n : j + 2; emit(src.slice(i, j), P.com); i = j; continue; }
      if (lang === 'html' && src.startsWith('<!--', i)) { let j = src.indexOf('-->', i + 4); j = j < 0 ? n : j + 3; emit(src.slice(i, j), P.com); i = j; continue; }
      if (ch === '"' || ch === "'" || (ch === '`' && lang !== 'sh' && lang !== 'sql')) {
        let j = i + 1; while (j < n && src[j] !== ch && !(src[j] === '\n' && ch !== '`')) j += src[j] === '\\' ? 2 : 1;
        j = Math.min(n, j + 1); const t = src.slice(i, j);
        emit(t, lang === 'json' && /^\s*:/.test(src.slice(j)) ? P.fn : P.str); i = j; continue;
      }
      if (lang === 'html' && ch === '<') { const m = /^<\/?[A-Za-z][\w:.-]*/.exec(src.slice(i)); if (m) { emit(m[0], P.kw); i += m[0].length; continue; } }
      if (/[0-9]/.test(ch) && !/[\w$]/.test(src[i - 1] || '')) { const m = /^(?:0x[0-9a-f_]+|[0-9][0-9_]*(?:\.[0-9_]+)?(?:e[-+]?[0-9]+)?)[a-z]*/i.exec(src.slice(i)); emit(m[0], P.num); i += m[0].length; continue; }
      if (/[A-Za-z_$@]/.test(ch) && !/[\w$]/.test(src[i - 1] || '')) {
        const m = /^[A-Za-z_$@][\w$-]*/.exec(src.slice(i)); let w = m[0]; if (lang !== 'css' && lang !== 'html' && lang !== 'yaml') w = /^[A-Za-z_$@][\w$]*/.exec(w)[0];
        const rest = src.slice(i + w.length);
        const c = kw.has(ci ? w.toLowerCase() : w) ? P.kw
          : lang === 'yaml' && /^\s*:/.test(rest) ? P.fn
          : lang === 'html' && /^\s*=/.test(rest) ? P.fn
          : lang === 'css' && /^\s*:/.test(rest) ? P.fn
          : /^\s*\(/.test(rest) && lang !== 'html' && lang !== 'yaml' ? P.fn
          : /^[A-Z][a-z0-9]/.test(w) && !['py', 'sh', 'sql', 'yaml', 'json', 'html', 'css'].includes(lang) ? P.type
          : (lang === 'json' || lang === 'yaml') && /^(true|false|null)$/.test(w) ? P.kw : null;
        if (c) emit(w, c); else plain += w;
        i += w.length; continue;
      }
      plain += ch; i++;
    }
    flush(); return out.join('');
  }

  // ───────── rich text (0.6): spans, letter spacing, split into words/letters, text on a path ─────────
  // rich="1": **bold**  *italic*  `code`  ==highlight==  [words]($accent)  (\ escapes). ls = letter spacing.
  // split="word|char|line" stagger="0.06": each unit runs the node's anims on its own clock (T0 + k·stagger),
  // with variables u (index) and u_n. path="M …" lays one line along a path (offset 0–1 slides it).
  const isRich = (n) => n.a.rich != null || n.a.split != null || n.a.ls != null || n.a.path != null || (n.a.syntax != null && n.a.syntax !== '' && n.a.syntax !== '0');
  function parseRich(txt, on) {
    if (!on) return [{ t: txt, b: 0, i: 0, code: 0, hl: 0, c: null }];
    const runs = []; const st = { b: 0, i: 0, code: 0, hl: 0, c: null }; let cur = Object.assign({ t: '' }, st);
    const push = () => { if (cur.t) runs.push(cur); cur = Object.assign({ t: '' }, st); };
    for (let k = 0; k < txt.length; k++) {
      const ch = txt[k], two = txt.slice(k, k + 2);
      if (ch === '\\' && k + 1 < txt.length) { cur.t += txt[++k]; continue; }
      if (st.code) { if (ch === '`') { push(); st.code = 0; cur = Object.assign({ t: '' }, st); } else cur.t += ch; continue; }
      if (two === '**') { push(); st.b ^= 1; cur = Object.assign({ t: '' }, st); k++; continue; }
      if (two === '==') { push(); st.hl ^= 1; cur = Object.assign({ t: '' }, st); k++; continue; }
      if (ch === '*') { push(); st.i ^= 1; cur = Object.assign({ t: '' }, st); continue; }
      if (ch === '`') { push(); st.code = 1; cur = Object.assign({ t: '' }, st); continue; }
      if (ch === '[') { const m = /^\[([^\]]*)\]\(([^)]*)\)/.exec(txt.slice(k)); if (m) { push(); runs.push(Object.assign({}, st, { t: m[1], c: m[2] })); k += m[0].length - 1; continue; } }
      cur.t += ch;
    }
    push(); return runs;
  }
  // lines of pieces (words, spaces) with x positions; widths include letter spacing
  function richLayout(ctx, n, env, P, txt) {
    const doc = env.doc; const size = P('size', 48), lh = P('lh', 1.25), maxw = P('maxw', 0), ls = P('ls', 0), weight = P('weight', 400);
    const fams = String(P('font', '') || doc.font || '').split(',').map((f) => f.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    const fontFor = (r) => (r.i || P('italic', 0) ? 'italic ' : '') + (r.b ? Math.max(700, +weight || 0) : weight) + ' ' + (r.code ? size * 0.9 : size) + 'px ' + (r.code ? "'JetBrains Mono', " + MONO : famList(fams));
    const hasLS = 'letterSpacing' in ctx;
    const measure = (t, r) => { ctx.font = fontFor(r); if (hasLS) ctx.letterSpacing = ls + 'px'; return ctx.measureText(t).width + (hasLS ? 0 : ls * [...t].length); };
    ctx.save();
    const pieces = [];
    for (const r of parseRich(txt, (n.a.rich != null && n.a.rich !== '0') || (n.a.syntax != null && n.a.syntax !== '' && n.a.syntax !== '0'))) for (const t of r.t.split(/(\n|[ \t]+)/)) if (t !== '') pieces.push({ t, r, nl: t === '\n', sp: /^[ \t]+$/.test(t) });
    const lines = []; let cur = { pieces: [], w: 0 };
    const end = () => { while (cur.pieces.length && cur.pieces[cur.pieces.length - 1].sp) cur.w -= cur.pieces.pop().w; lines.push(cur); cur = { pieces: [], w: 0 }; };
    for (const pc of pieces) {
      if (pc.nl) { end(); continue; }
      pc.w = measure(pc.t, pc.r);
      if (pc.sp && !cur.pieces.length && n.a.syntax == null) continue; // code keeps its indentation
      if (!pc.sp && maxw > 0 && cur.w + pc.w > maxw && cur.pieces.some((q) => !q.sp)) end();
      pc.x = cur.w; cur.pieces.push(pc); cur.w += pc.w;
    }
    end();
    ctx.restore();
    return { lines, size, lh, ls, fontFor, measure, w: Math.max(0, ...lines.map((l) => l.w)), h: (lines.length - 1) * size * lh + size };
  }
  const pathCache = new Map();
  function pathSampler(d) {
    if (pathCache.has(d)) return pathCache.get(d);
    let smp = null;
    try { const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('d', d); const L = el.getTotalLength(); smp = { L, at: (s) => { const a = el.getPointAtLength(Math.max(0, Math.min(L, s))), b = el.getPointAtLength(Math.max(0, Math.min(L, s + 0.5))), c = s + 0.5 > L ? el.getPointAtLength(Math.max(0, s - 0.5)) : null; return { x: a.x, y: a.y, a: c ? Math.atan2(a.y - c.y, a.x - c.x) : Math.atan2(b.y - a.y, b.x - a.x) }; } }; } catch (e) {}
    pathCache.set(d, smp); return smp;
  }
  function drawRichText(ctx, n, env, P, fill, stroke, sw, x, y) {
    const doc = env.doc;
    const txt = textOf(n, env); const L = richLayout(ctx, n, env, P, txt); const align = P('align', 'left');
    if (env.texts) env.texts.push(txt); // what the frame shows (players hide a caption the frame already draws)
    const reveal = P('reveal', 1); let budget = reveal < 1 ? Math.round([...txt].length * reveal) : Infinity;
    const hasLS = 'letterSpacing' in ctx; if (hasLS) ctx.letterSpacing = L.ls + 'px';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const colorOf = (r) => (r.c ? paintOf(ctx, String(value(r.c, env, doc)), env) : fill);
    const hlFill = () => paintOf(ctx, String(value(P('hl', '$accent') || '#ff0', env, doc)), env, 0.35);
    const glyphs = (t, r, gx, gy, paintFill) => {
      ctx.font = L.fontFor(r);
      if (!hasLS && L.ls) { let cx = gx; for (const ch of t) { if (stroke) ctx.strokeText(ch, cx, gy); if (paintFill) ctx.fillText(ch, cx, gy); cx += ctx.measureText(ch).width + L.ls; } return; }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.lineJoin = 'round'; ctx.strokeText(t, gx, gy); }
      if (paintFill) ctx.fillText(t, gx, gy);
    };
    const piece = (pc, px, py) => {
      let t = pc.t; if (budget !== Infinity) { const cs = [...t]; if (budget <= 0) return; if (cs.length > budget) t = cs.slice(0, budget).join(''); budget -= cs.length; }
      const w = t === pc.t ? pc.w : L.measure(t, pc.r);
      if ((pc.r.hl || pc.r.code) && !pc.sp) { ctx.save(); ctx.fillStyle = pc.r.code ? paintOf(ctx, env.theme.panel || '#8883', env) : hlFill(); const p = new Path2D(); const hh = L.size * (pc.r.code ? 1.15 : 1.1); if (p.roundRect) p.roundRect(px - 6, py - hh / 2, w + 12, hh, 8); else p.rect(px - 6, py - hh / 2, w + 12, hh); ctx.fill(p); ctx.restore(); }
      const f = colorOf(pc.r); if (f) ctx.fillStyle = f; glyphs(t, pc.r, px, py, !!f);
    };
    // text on a path: one line, each letter turned with the path
    const pd = P('path', null);
    if (pd) {
      const smp = pathSampler(String(pd)); if (!smp) return;
      const all = L.lines.flatMap((l) => l.pieces); const total = L.lines.reduce((a, l) => a + l.w, 0);
      let s0 = P('offset', 0) * smp.L + (align === 'center' ? (smp.L - total) / 2 : align === 'right' ? smp.L - total : 0);
      ctx.save(); ctx.translate(x, y);
      for (const pc of all) for (const ch of [...pc.t]) {
        if (budget !== Infinity && budget-- <= 0) break;
        const cw = L.measure(ch, pc.r); const pt = smp.at(s0 + cw / 2); s0 += cw;
        if (pc.sp) continue;
        ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(pt.a); const f = colorOf(pc.r); if (f) ctx.fillStyle = f; glyphs(ch, pc.r, -cw / 2, 0, !!f); ctx.restore();
      }
      ctx.restore(); return;
    }
    const y0 = y - ((L.lines.length - 1) * L.size * L.lh) / 2;
    const lineX = (l) => (align === 'center' ? x - l.w / 2 : align === 'right' ? x - l.w : x);
    const split = n.a.split;
    if (!split) { L.lines.forEach((l, i) => { for (const pc of l.pieces) piece(pc, lineX(l) + pc.x, y0 + i * L.size * L.lh); }); return; }
    // split: every unit gets its own clock and transform
    const units = [];
    L.lines.forEach((l, i) => {
      const yy = y0 + i * L.size * L.lh;
      if (split === 'line') { units.push({ pcs: l.pieces.map((pc) => ({ pc, dx: pc.x })), x: lineX(l), y: yy, w: l.w }); return; }
      for (const pc of l.pieces) {
        if (pc.sp) continue;
        if (split === 'char') { let cx = 0; for (const ch of [...pc.t]) { const cw = L.measure(ch, pc.r); units.push({ pcs: [{ pc: Object.assign({}, pc, { t: ch, w: cw }), dx: 0 }], x: lineX(l) + pc.x + cx, y: yy, w: cw }); cx += cw; } }
        else units.push({ pcs: [{ pc, dx: 0 }], x: lineX(l) + pc.x, y: yy, w: pc.w });
      }
    });
    const stagger = P('stagger', 0.06); const T0 = env.vars.T0;
    units.forEach((u, k) => {
      const ue = Object.assign({}, env, { vars: Object.assign({}, env.vars, { T0: T0 + k * stagger, u: k, u_n: units.length }) });
      const U = (name, d) => prop(n, name, ue, doc, d);
      const op = U('opacity', 1); if (op <= 0) return;
      ctx.save(); ctx.globalAlpha *= Math.min(1, op);
      const cx = u.x + u.w / 2 + (U('x', 0) - x), cy = u.y + (U('y', 0) - y);
      ctx.translate(cx, cy); const r = U('rot', 0); if (r) ctx.rotate((r * PI) / 180); const sc = U('scale', 1); if (sc !== 1) ctx.scale(sc, sc);
      const f = U('fill', null); const uf = f != null ? paintOf(ctx, f, ue) : fill;
      for (const { pc, dx } of u.pcs) { const save = fill; fill = uf; piece(pc, -u.w / 2 + dx, 0); fill = save; }
      ctx.restore();
    });
  }

  // ───────── auto layout: <row>, <col>, <grid> ─────────
  // Children are placed by the container: no hand-computed x/y. A child's own x/y still offsets it (handy for
  // entrance animations). Sizes: rect/image/group/use/path w×h, circle 2r, ellipse 2rx×2ry, text measured
  // (wrapped at maxw), nested containers their own size. when=/only= false takes the child out of the flow;
  // at= keeps its place (it just isn't drawn yet), so staggered entrances never make the layout jump.
  function inFlow(n, env) {
    const w = pick(n.a, 'when', env);
    if (w != null && !compiled(w[0] === '=' ? w.slice(1) : w)(env)) return false;
    if (n.a.only) { const want = n.a.only.split(/[ ,]+/); if (!want.some((x) => env.tags.includes(x))) return false; }
    return true;
  }
  function boxOf(ctx, n, env) {
    const P = (k, d) => prop(n, k, env, env.doc, d);
    switch (n.type) {
      case 'rect': case 'image': case 'video': case 'canvas': { const w = P('w', n.type === 'video' ? 1280 : 100), h = P('h', n.type === 'video' ? 720 : 100); return { w, h, ox: w * P('ax', 0), oy: h * P('ay', 0) }; }
      case 'circle': { const r = P('r', 50); return { w: 2 * r, h: 2 * r, ox: r, oy: r }; }
      case 'ellipse': { const rx = P('rx', 50), ry = P('ry', rx); return { w: 2 * rx, h: 2 * ry, ox: rx, oy: ry }; }
      case 'text': {
        if (isRich(n) && !n.a.path) { const L = richLayout(ctx, n, env, P, textOf(n, env)); const al = P('align', 'left'); return { w: L.w, h: L.h, ox: al === 'center' ? L.w / 2 : al === 'right' ? L.w : 0, oy: L.h / 2 }; }
        ctx.save(); ctx.font = fontOf(P, env.doc);
        const txt = textOf(n, env); const maxw = P('maxw', 0); const size = P('size', 48), lh = P('lh', 1.25);
        const lines = maxw > 0 ? wrap(ctx, txt, maxw) : txt.split('\n');
        const w = Math.max(0, ...lines.map((l) => ctx.measureText(l).width)); ctx.restore();
        const h = (lines.length - 1) * size * lh + size; const al = P('align', 'left');
        return { w, h, ox: al === 'center' ? w / 2 : al === 'right' ? w : 0, oy: h / 2 };
      }
      case 'row': case 'col': case 'grid': { const L = arrange(ctx, n, env); return { w: L.w, h: L.h, ox: L.w * P('ax', 0), oy: L.h * P('ay', 0) }; }
      case 'group': case 'use': {
        // a group without w/h is as big as its children (0.9): wrappers like <fx:grade> keep their content's size
        if (n.a.w == null && n.a.h == null) {
          const kids = n.type === 'use' ? env.doc.symbols[n.a.ref] || [] : n.children; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
          for (const c of kids) { if (!inFlow(c, env)) continue; const b = boxOf(ctx, c, env); const cx = +prop(c, 'x', env, env.doc, 0) || 0, cy = +prop(c, 'y', env, env.doc, 0) || 0; x0 = Math.min(x0, cx - b.ox); y0 = Math.min(y0, cy - b.oy); x1 = Math.max(x1, cx - b.ox + b.w); y1 = Math.max(y1, cy - b.oy + b.h); }
          if (x0 === Infinity) return { w: 0, h: 0, ox: 0, oy: 0 };
          return { w: x1 - x0, h: y1 - y0, ox: -x0, oy: -y0 };
        }
        const w = P('w', 0), h = P('h', 0); return { w, h, ox: w * P('ax', 0), oy: h * P('ay', 0) };
      }
      default: { const w = P('w', 0), h = P('h', 0); return { w, h, ox: w * P('ax', 0), oy: h * P('ay', 0) }; }
    }
  }
  function arrange(ctx, n, env) {
    const doc = env.doc; const P = (k, d) => prop(n, k, env, doc, d);
    const gap = +P('gap', 0), pad = +P('pad', 0), align = P('align', 'start'), justify = P('justify', 'start');
    const items = [];
    for (const c of n.children) {
      const reps = c.a.repeat != null ? Math.min(1000, Math.max(0, Math.floor(+value(pick(c.a, 'repeat', env), env, doc)))) : -1;
      const as = c.a.as || 'i'; const plain = reps < 0 ? c : Object.assign({}, c, { a: Object.assign({}, c.a, { repeat: undefined }) });
      for (let k = 0; k < Math.max(1, reps); k++) {
        if (reps === 0) break;
        const e = reps < 0 ? env : Object.assign({}, env, { vars: Object.assign({}, env.vars, { [as]: k, [as + '_n']: reps }) });
        if (!inFlow(plain, e)) continue;
        const b = boxOf(ctx, plain, e);
        items.push(Object.assign(b, { node: plain, env: e, grow: +prop(plain, 'grow', e, doc, 0) || 0 }));
      }
    }
    const W0 = n.a.w != null ? +P('w') : null, H0 = n.a.h != null ? +P('h') : null;
    const stretchable = (it) => ['rect', 'image', 'video', 'canvas', 'group', 'use', 'row', 'col', 'grid'].includes(it.node.type);
    const resize = (it, k, v) => { if (!stretchable(it)) return; const ax = k === 'w' ? 'ax' : 'ay'; it[k] = v; it['o' + (k === 'w' ? 'x' : 'y')] = v * prop(it.node, ax, it.env, doc, 0); it.node = Object.assign({}, it.node, { a: Object.assign({}, it.node.a, { [k]: String(v) }) }); };
    const inAlign = (mode, room, size) => (mode === 'center' ? (room - size) / 2 : mode === 'end' ? room - size : 0);
    let W, H;
    if (n.type === 'grid') {
      const cols = Math.max(1, Math.floor(+P('cols', 2))); const rows = Math.ceil(items.length / cols);
      const cellW = W0 != null ? (W0 - 2 * pad - gap * (cols - 1)) / cols : Math.max(0, ...items.map((it) => it.w));
      const rowH = []; for (let r = 0; r < rows; r++) rowH.push(H0 != null && !items.length ? 0 : Math.max(0, ...items.slice(r * cols, r * cols + cols).map((it) => it.h)));
      if (H0 != null && rows) { const each = (H0 - 2 * pad - gap * (rows - 1)) / rows; for (let r = 0; r < rows; r++) rowH[r] = each; }
      let top = pad;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const it = items[r * cols + c]; if (!it) break;
          if (justify === 'stretch') resize(it, 'w', cellW); if (align === 'stretch') resize(it, 'h', rowH[r]);
          it.x = pad + c * (cellW + gap) + inAlign(justify, cellW, it.w); it.y = top + inAlign(align, rowH[r], it.h);
        }
        top += rowH[r] + gap;
      }
      W = W0 != null ? W0 : 2 * pad + cols * cellW + gap * (cols - 1);
      H = H0 != null ? H0 : 2 * pad + rowH.reduce((a, b) => a + b, 0) + gap * Math.max(0, rows - 1);
    } else {
      const row = n.type === 'row'; const M = row ? 'w' : 'h', C = row ? 'h' : 'w';
      const sumMain = items.reduce((a, it) => a + it[M], 0) + gap * Math.max(0, items.length - 1);
      const maxCross = Math.max(0, ...items.map((it) => it[C]));
      W = W0 != null ? W0 : row ? sumMain + 2 * pad : maxCross + 2 * pad;
      H = H0 != null ? H0 : row ? maxCross + 2 * pad : sumMain + 2 * pad;
      const innerMain = (row ? W : H) - 2 * pad, innerCross = (row ? H : W) - 2 * pad;
      let free = innerMain - sumMain; const grows = items.reduce((a, it) => a + (stretchable(it) ? it.grow : 0), 0);
      if (free > 0 && grows > 0) { for (const it of items) if (it.grow && stretchable(it)) resize(it, M, it[M] + (free * it.grow) / grows); free = 0; }
      let pos = pad, step = gap;
      if (justify === 'center') pos += free / 2; else if (justify === 'end') pos += free;
      else if (justify === 'between' && items.length > 1) step += free / (items.length - 1);
      else if (justify === 'around' && items.length) { step += free / items.length; pos += free / items.length / 2; }
      for (const it of items) {
        if (align === 'stretch') resize(it, C, innerCross);
        const cp = pad + inAlign(align, innerCross, it[C]);
        if (row) { it.x = pos; it.y = cp; } else { it.x = cp; it.y = pos; }
        pos += it[M] + step;
      }
    }
    return { w: W, h: H, items };
  }

  // repeat="n" [as="i"]: draw the node n times with i = 0…n-1 (and i_n = n) in its expressions
  function drawNode(ctx, n, parentEnv) {
    try { drawNodeIn(ctx, n, parentEnv); }
    catch (e) { if (!(e instanceof Error) || Object.getOwnPropertyDescriptor(e, 'message') == null && typeof DOMException !== 'undefined' && e instanceof DOMException) e = new Error(String(e && e.message || e)); if (!e.tsvgLine && n.line) { e.tsvgLine = n.line; e.message = 'line ' + n.line + ' <' + n.type + '>: ' + e.message; } throw e; }
  }
  function drawNodeIn(ctx, n, parentEnv) {
    const r = n.a.repeat;
    if (r == null) return drawOne(ctx, n, parentEnv);
    const count = Math.min(10000, Math.max(0, Math.floor(+value(pick(n.a, 'repeat', parentEnv), parentEnv, parentEnv.doc)))); const as = n.a.as || 'i';
    for (let k = 0; k < count; k++) drawOne(ctx, n, Object.assign({}, parentEnv, { vars: Object.assign({}, parentEnv.vars, { [as]: k, [as + '_n']: count }) }));
  }
  function drawOne(ctx, n, parentEnv) {
    ctx.__tsvgNode = n; // lets tools (tsvg check) map drawing back to the source line
    ctx.__tsvgClipped = !!(parentEnv.clipped || n.a.clip || n.a.mask);
    if (!visible(n, parentEnv)) return;
    const doc = parentEnv.doc;
    const env = Object.assign({}, parentEnv, { clipped: !!(parentEnv.clipped || n.a.clip || n.a.mask), vars: Object.assign({}, parentEnv.vars, { T0: n.a.at != null ? +value(pick(n.a, 'at', parentEnv), parentEnv, doc) : parentEnv.vars.T0 }) });
    if (n.type === 'text' && n.a.split) { env.vars.u = 0; env.vars.u_n = 1; } // whole-node reads of per-word attributes (fill="=… u …")
    const mask = pick(n.a, 'mask', env);
    if (mask && ctx.canvas && typeof ctx.canvas.getContext === 'function') return drawMasked(ctx, n, env, mask);
    const P = (name, d) => prop(n, name, env, doc, d);
    const unitAnims = n.type === 'text' && n.a.split != null; // split text runs opacity/scale/rot/x/y per unit, not on the whole
    const S = unitAnims ? (name, d) => attr(n, name, env, doc, d) : P;
    const opacity = S('opacity', 1); if (opacity <= 0) return;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, opacity);
    const blend = pick(n.a, 'blend', env); if (blend) ctx.globalCompositeOperation = blend;
    const blur = P('blur', 0); const filt = P('filter', null);
    if ((blur > 0 || (filt && filt !== 'none')) && 'filter' in ctx) {
      const m = ctx.getTransform(); const k = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
      ctx.filter = [blur > 0 ? 'blur(' + (blur * k).toFixed(2) + 'px)' : '', filt && filt !== 'none' ? cssFilter(String(filt), k) : ''].concat(ctx.filter && ctx.filter !== 'none' ? [ctx.filter] : []).filter(Boolean).join(' ');
    }
    const rot = S('rot', 0), scale = S('scale', 1), sx = S('sx', 1) * scale, sy = S('sy', 1) * scale, skx = S('skx', 0), sky = S('sky', 0);
    const fillRaw = P('fill', n.type === 'text' ? env.theme.fg || '#fff' : undefined);
    const strokeRaw = P('stroke'), sw = P('sw', 0);
    shadowOf(ctx, P('shadow'), env);
    const dash = P('dash'); if (dash && dash !== 'none') ctx.setLineDash(String(dash).trim().split(/[\s,]+/).map(Number));
    const pivot = (px, py) => { if (rot || sx !== 1 || sy !== 1 || skx || sky) { ctx.translate(px, py); if (rot) ctx.rotate((rot * PI) / 180); if (skx || sky) ctx.transform(1, Math.tan((sky * PI) / 180), Math.tan((skx * PI) / 180), 1, 0, 0); if (sx !== 1 || sy !== 1) ctx.scale(sx, sy); ctx.translate(-px, -py); } };
    const clipTo = () => {
      const c = pick(n.a, 'clip', env); if (!c) return;
      const m = /^url\(#([\w-]+)\)$/.exec(c); const shapes = m && doc.clips[m[1]]; if (!shapes) throw new Error('unknown clip ' + c);
      const p = new Path2D(); for (const s of shapes) { const sp = shapePath(s, env); if (sp) p.addPath(sp); }
      ctx.clip(p);
    };
    const paint = (path) => {
      const f = paintOf(ctx, fillRaw, env); const s = sw > 0 ? paintOf(ctx, strokeRaw, env) : null;
      if (f) { ctx.fillStyle = f; ctx.fill(path); }
      if (s) { if (f) ctx.shadowColor = 'transparent'; ctx.strokeStyle = s; ctx.lineWidth = sw; ctx.lineCap = P('cap', 'round'); ctx.lineJoin = 'round'; ctx.stroke(path); }
    };
    switch (n.type) {
      case 'group': case 'use': {
        // a group/use with a box (w h) and an anchor (ax ay) is placed by that anchor (0.7): icons centred on x, y
        const gw = n.a.ax != null ? P('w', 0) * P('ax', 0) : 0, gh = n.a.ay != null ? P('h', 0) * P('ay', 0) : 0;
        ctx.translate(P('x', 0) - gw, P('y', 0) - gh); pivot(gw, gh); clipTo();
        if (n.type === 'use' && !doc.symbols[n.a.ref]) throw new Error('unknown symbol ' + n.a.ref);
        drawNodes(ctx, n.type === 'use' ? doc.symbols[n.a.ref] : n.children, env);
        break;
      }
      case 'row': case 'col': case 'grid': {
        const L = arrange(ctx, n, env);
        ctx.translate(P('x', 0) - L.w * P('ax', 0), P('y', 0) - L.h * P('ay', 0)); pivot(L.w / 2, L.h / 2); clipTo();
        if ((fillRaw && fillRaw !== 'none') || (strokeRaw && sw > 0)) { const p = new Path2D(); const r = P('r', 0); if (r > 0 && p.roundRect) p.roundRect(0, 0, L.w, L.h, Math.min(r, L.w / 2, L.h / 2)); else p.rect(0, 0, L.w, L.h); paint(p); }
        ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = ctx.shadowOffsetY = 0; ctx.setLineDash([]); // the card's shadow/dash are its own
        for (const it of L.items) { ctx.save(); ctx.translate(it.x + it.ox, it.y + it.oy); drawNode(ctx, it.node, it.env); ctx.restore(); }
        break;
      }
      case 'rect': {
        const w = P('w', 100), h = P('h', 100), x = P('x', 0) - w * P('ax', 0), y = P('y', 0) - h * P('ay', 0), r = P('r', 0);
        pivot(x + w / 2, y + h / 2); clipTo();
        const p = new Path2D(); if (r > 0 && p.roundRect) p.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); else p.rect(x, y, w, h);
        paint(p); break;
      }
      case 'circle': case 'ellipse': {
        const cx = P('x', 0), cy = P('y', 0), rx = P('r', P('rx', 50)), ry = n.type === 'ellipse' ? P('ry', rx) : rx;
        const a0 = P('from', 0), a1 = P('to', 360);
        pivot(cx, cy); clipTo();
        const arc = P('arc', 0) && a1 - a0 < 360; // arc="1": an open arc (stroke it), no lines to the centre
        const p = new Path2D(); if (a1 - a0 < 360 && !arc) p.moveTo(cx, cy);
        p.ellipse(cx, cy, Math.max(0, rx), Math.max(0, ry), 0, ((a0 - 90) * PI) / 180, ((a1 - 90) * PI) / 180);
        if (a1 - a0 < 360 && !arc) p.closePath();
        paint(p); break;
      }
      case 'line': {
        const x1 = P('x1', 0), y1 = P('y1', 0), x2 = P('x2', 0), y2 = P('y2', 0), draw = P('draw', 1);
        const p = new Path2D(); p.moveTo(x1, y1); p.lineTo(x1 + (x2 - x1) * draw, y1 + (y2 - y1) * draw);
        ctx.strokeStyle = paintOf(ctx, strokeRaw || fillRaw || env.theme.fg, env); ctx.lineWidth = sw || 4; ctx.lineCap = 'round'; ctx.stroke(p); break;
      }
      case 'path': {
        const d = P('d', ''), draw = P('draw', 1);
        ctx.translate(P('x', 0), P('y', 0)); pivot(0, 0); clipTo();
        const p = new Path2D(d);
        if (draw < 1) { const L = lengthOf(d); ctx.setLineDash([L * draw, L + 1]); }
        const f = draw >= 1 ? paintOf(ctx, fillRaw, env) : null; const s = sw > 0 ? paintOf(ctx, strokeRaw, env) : null;
        if (f) { ctx.fillStyle = f; ctx.fill(p); }
        if (s) { if (f) ctx.shadowColor = 'transparent'; ctx.strokeStyle = s; ctx.lineWidth = sw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(p); }
        break;
      }
      case 'text': {
        if (isRich(n)) { const tx = S('x', 0), ty = S('y', 0); pivot(tx, ty); clipTo(); drawRichText(ctx, n, env, P, paintOf(ctx, fillRaw, env), sw > 0 ? paintOf(ctx, strokeRaw, env) : null, sw, tx, ty); break; }
        const js = scripted(n, 'text', env); const rawText = pick(n.a, 'text', env);
        let txt = js !== undefined ? String(js) : rawText != null && NUMERIC.test(rawText) ? rawText : String(value(rawText, env, doc) ?? '');
        const reveal = P('reveal', 1); if (reveal < 1) txt = [...txt].slice(0, Math.round([...txt].length * reveal)).join('');
        if (env.texts) env.texts.push(txt);
        const size = P('size', 48), weight = P('weight', 400), x = P('x', 0), y = P('y', 0);
        const align = P('align', 'left'), maxw = P('maxw', 0), lh = P('lh', 1.25), font = P('font', '');
        ctx.font = fontOf(P, doc);
        ctx.textAlign = align; ctx.textBaseline = 'middle';
        const lines = maxw > 0 ? wrap(ctx, txt, maxw) : txt.split('\n');
        pivot(x, y); clipTo();
        const y0 = y - ((lines.length - 1) * size * lh) / 2;
        const f = paintOf(ctx, fillRaw, env); const s = sw > 0 ? paintOf(ctx, strokeRaw, env) : null;
        lines.forEach((ln, i) => { const yy = y0 + i * size * lh; if (s) { ctx.strokeStyle = s; ctx.lineWidth = sw; ctx.lineJoin = 'round'; ctx.strokeText(ln, x, yy); } if (f) { ctx.fillStyle = f; ctx.fillText(ln, x, yy); } });
        break;
      }
      case 'video': {
        // a clip plays from `start` at `rate` while the node is visible: clip time = start + (T − at)·rate (wraps when loop="1")
        const asset = doc.assets[n.a.src] || {};
        let ct = P('start', 0) + Math.max(0, env.vars.T - env.vars.T0) * P('rate', 1);
        const vd = P('cliplen', asset.dur || 0); if (P('loop', 0) && vd > 0) ct = ct % vd; else if (vd > 0) ct = Math.min(ct, vd - 0.04);
        const v = env.images && env.images[n.a.src];
        let pic = v && v.frame ? v.frame(ct, P('rate', 1), P('vol', 0), n) : null;
        if (!pic && env.images) pic = env.images[pick(n.a, 'poster', env) || asset.poster];
        const w = P('w', 1280), h = P('h', 720), x = P('x', 0) - w * P('ax', 0), y = P('y', 0) - h * P('ay', 0), r = P('r', 0);
        pivot(x + w / 2, y + h / 2); clipTo();
        if (r > 0) { const p = new Path2D(); p.roundRect(x, y, w, h, r); ctx.clip(p); }
        drawPicture(ctx, pic, x, y, w, h, P('fit', 'cover'));
        break;
      }
      case 'canvas': { // web mode: what the script drew on shape(id).canvas for this frame, placed like an image
        const cv = env.web && env.web.canvases && env.web.canvases.get(n.a.id); if (!cv) break;
        const w = P('w', 100), h = P('h', 100), x = P('x', 0) - w * P('ax', 0), y = P('y', 0) - h * P('ay', 0), r = P('r', 0);
        pivot(x + w / 2, y + h / 2); clipTo();
        if (r > 0) { const p = new Path2D(); p.roundRect(x, y, w, h, r); ctx.clip(p); }
        ctx.drawImage(cv, x, y, w, h);
        break;
      }
      case 'image': {
        const img = env.images && env.images[n.a.src];
        const w = P('w', 100), h = P('h', 100), x = P('x', 0) - w * P('ax', 0), y = P('y', 0) - h * P('ay', 0), r = P('r', 0);
        pivot(x + w / 2, y + h / 2); clipTo();
        if (r > 0) { const p = new Path2D(); p.roundRect(x, y, w, h, r); ctx.clip(p); }
        if (img && img.complete !== false && (img.naturalWidth !== 0 || img.width)) { // a broken image draws the grey box
          const fit = P('fit', 'cover'); const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
          if (fit === 'fill' || !iw) drawImageFast(ctx, img, x, y, w, h);
          else { const k = fit === 'contain' ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih); const dw = iw * k, dh = ih * k; ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); drawImageFast(ctx, img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); ctx.restore(); }
        } else { ctx.fillStyle = '#8884'; ctx.fillRect(x, y, w, h); }
        break;
      }
    }
    ctx.restore();
  }
  // filter="grayscale(1) sepia(.4) contrast(1.2) brightness(1.1) saturate(1.5) hue(30) invert(1) blur(4) opacity(.8)" (0.9):
  // CSS filter functions in layout units; hue = degrees. Applies to the node (a group: each of its children).
  const FILTERS = ['grayscale', 'sepia', 'contrast', 'brightness', 'saturate', 'hue', 'invert', 'blur', 'opacity'];
  function cssFilter(f, k) {
    return f.replace(/([a-z-]+)\(\s*(-?[0-9.]+)\s*(deg|px|%)?\s*\)/g, (m, name, v) => {
      if (name === 'hue' || name === 'hue-rotate') return 'hue-rotate(' + v + 'deg)';
      if (name === 'blur') return 'blur(' + (+v * k).toFixed(2) + 'px)';
      return name + '(' + v + ')';
    });
  }
  // drawImage with a shadow blurs the whole picture's alpha every frame: on a large screenshot that is the most
  // expensive thing a frame draws (tens of ms when the browser paints the canvas on the CPU). An opaque picture's
  // shadow is the shadow of its rectangle, which canvases blur analytically: draw that (the rectangle itself far off
  // the canvas, its shadow offset back into place), then the picture without a shadow. Same pixels, a fraction of the work.
  const OPAQUE = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function opaqueImage(img) {
    if (!OPAQUE || typeof document === 'undefined' || !(typeof HTMLImageElement !== 'undefined' && img instanceof HTMLImageElement)) return false;
    let o = OPAQUE.get(img); if (o != null) return o;
    o = false;
    try {
      const n = 24; const c = document.createElement('canvas'); c.width = n; c.height = n; const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data; o = true;
      for (let i = 3; i < d.length; i += 4) if (d[i] < 255) { o = false; break; }
    } catch (e) { o = false; } // a cross-origin picture cannot be read: keep the exact path
    OPAQUE.set(img, o); return o;
  }
  function drawImageFast(ctx, img, x, y, w, h) {
    const blur = ctx.shadowBlur || 0, ox = ctx.shadowOffsetX || 0, oy = ctx.shadowOffsetY || 0;
    const sc = String(ctx.shadowColor || ''); const shadowed = (blur > 0 || ox || oy) && sc && sc !== 'transparent' && !/^rgba\([^)]*,\s*0\)$/.test(sc);
    if (!shadowed || !ctx.getTransform || !ctx.canvas || !opaqueImage(img)) { ctx.drawImage(img, x, y, w, h); return; }
    const m = ctx.getTransform(); const det = m.a * m.d - m.b * m.c;
    if (!det) { ctx.drawImage(img, x, y, w, h); return; }
    const D = 2 * (ctx.canvas.width + ctx.canvas.height) + 4 * blur + 1000; // device pixels: far outside the canvas
    const ux = (m.d * D) / det, uy = (-m.b * D) / det; // that distance in user space
    ctx.save(); ctx.shadowOffsetX = ox + D; ctx.fillStyle = '#000'; ctx.fillRect(x - ux, y - uy, w, h); ctx.restore();
    const keep = ctx.shadowColor; ctx.shadowColor = 'transparent'; ctx.drawImage(img, x, y, w, h); ctx.shadowColor = keep;
  }
  // a picture (image, video element, canvas) fitted into a box; a grey box while it isn't ready
  function drawPicture(ctx, img, x, y, w, h, fit) {
    const iw = img && (img.videoWidth || img.naturalWidth || img.width), ih = img && (img.videoHeight || img.naturalHeight || img.height);
    if (!img || !iw || img.complete === false || (img.readyState != null && img.readyState < 2)) { ctx.fillStyle = '#8884'; ctx.fillRect(x, y, w, h); return; }
    if (fit === 'fill') { ctx.drawImage(img, x, y, w, h); return; }
    const k = fit === 'contain' ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih); const dw = iw * k, dh = ih * k;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); ctx.restore();
  }
  // mask="url(#m)": draw the node and the mask into offscreen layers, keep node pixels where the mask has alpha
  function drawMasked(ctx, n, env, maskRef) {
    const m = /^url\(#([\w-]+)\)$/.exec(maskRef); const shapes = m && env.doc.masks[m[1]]; if (!shapes) throw new Error('unknown mask ' + maskRef);
    const W = ctx.canvas.width, H = ctx.canvas.height; const tf = ctx.getTransform();
    const mk = () => { const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H }); const x = c.getContext('2d'); x.setTransform(tf); return [c, x]; };
    const [lc, lx] = mk(); const [mc, mx] = mk();
    lx.globalAlpha = ctx.globalAlpha;
    const plain = Object.assign({}, n, { a: Object.assign({}, n.a, { mask: undefined, repeat: undefined }) });
    for (const k of Object.keys(plain.a)) if (k.startsWith('mask.')) delete plain.a[k];
    drawOne(lx, plain, env);
    // the mask is drawn in the node's coordinate space (after its x/y for groups)
    if (n.type === 'group' || n.type === 'use' || n.type === 'path') mx.translate(prop(n, 'x', env, env.doc, 0), prop(n, 'y', env, env.doc, 0));
    drawNodes(mx, shapes, env);
    lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalAlpha = 1; lx.globalCompositeOperation = 'destination-in'; lx.drawImage(mc, 0, 0);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(lc, 0, 0); ctx.restore();
  }
  function wrap(ctx, txt, maxw) {
    const out = [];
    for (const para of txt.split('\n')) {
      let line = '';
      for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxw && line) { out.push(line); line = w; } else line = t; }
      out.push(line);
    }
    return out;
  }

  // ───────── scene transitions (0.6) ─────────
  // <scene in="push 0.6 left io"> (kind, seconds, direction, ease) or <timeline in="fade"> for every scene.
  // The transition plays over the first seconds of the scene; the previous scene keeps running underneath.
  const TRANSITIONS = ['fade', 'slide', 'push', 'wipe', 'zoom', 'iris', 'blur', 'none'];
  function transitionOf(sc, env) {
    const raw = sc.trans; if (!raw) return null;
    const p = String(value(raw, env, env.doc)).trim().split(/\s+/); if (!p[0] || p[0] === 'none') return null;
    const num = p.slice(1).find((x) => NUMERIC.test(x)); const dir = p.slice(1).find((x) => ['left', 'right', 'up', 'down'].includes(x)); const ease = p.slice(1).find((x) => EASE[x]);
    return { kind: p[0], dur: num != null ? +num : 0.6, dir: dir || 'left', ease: ease || 'io' };
  }
  function transition(ctx, tr, k, L, drawPrev, drawCur) {
    const W = L.w, H = L.h; const v = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[tr.dir]; // where the old scene goes
    const layer = (alpha, f, tf) => { ctx.save(); ctx.globalAlpha *= alpha; if (tf) tf(); f(); ctx.restore(); };
    const around = (s) => () => { ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.translate(-W / 2, -H / 2); };
    switch (tr.kind) {
      case 'fade': layer(1 - k, drawPrev); layer(k, drawCur); break;
      case 'slide': layer(1, drawPrev); layer(1, drawCur, () => ctx.translate(-v[0] * W * (1 - k), -v[1] * H * (1 - k))); break;
      case 'push': layer(1, drawPrev, () => ctx.translate(v[0] * W * k, v[1] * H * k)); layer(1, drawCur, () => ctx.translate(-v[0] * W * (1 - k), -v[1] * H * (1 - k))); break;
      case 'wipe': layer(1, drawPrev); layer(1, drawCur, () => { const p = new Path2D(); if (v[0]) p.rect(v[0] < 0 ? W * (1 - k) : 0, 0, W * k, H); else p.rect(0, v[1] < 0 ? H * (1 - k) : 0, W, H * k); ctx.clip(p); }); break;
      case 'zoom': layer(1 - k, drawPrev, around(1 + 0.25 * k)); layer(k, drawCur, around(0.85 + 0.15 * k)); break;
      case 'iris': layer(1, drawPrev); layer(1, drawCur, () => { const p = new Path2D(); p.ellipse(W / 2, H / 2, Math.max(0.01, k * Math.hypot(W, H) / 2), Math.max(0.01, k * Math.hypot(W, H) / 2), 0, 0, 2 * PI); ctx.clip(p); }); break;
      case 'blur': layer(1 - k, drawPrev, () => { if ('filter' in ctx) ctx.filter = 'blur(' + (24 * k * Math.sqrt(Math.abs(ctx.getTransform().a * ctx.getTransform().d))).toFixed(2) + 'px)'; }); layer(k, drawCur, () => { if ('filter' in ctx && k < 1) ctx.filter = 'blur(' + (24 * (1 - k) * Math.sqrt(Math.abs(ctx.getTransform().a * ctx.getTransform().d))).toFixed(2) + 'px)'; }); break;
      default: drawCur();
    }
  }

  // draw the frame at time t; ctx already maps layout units (layout.w × layout.h) to the target.
  // web (optional): the running script of a mode="web" document (TSVGWeb.load). It is moved to t here, before every
  // draw, so previews, exports and the main picture can each ask for any time in any order.
  function renderFrame(ctx, doc, t, opts, layout, images, web) {
    doc = forOptions(doc, opts);
    const env = makeEnv(doc, opts, layout, t, images); env.texts = [];
    if (web) env.web = web.frame(doc, t, opts, layout);
    ctx.save();
    ctx.fillStyle = paintOf(ctx, env.theme.bg || '#000', env); ctx.fillRect(0, 0, layout.w, layout.h);
    drawNodes(ctx, doc.backdrop, env);
    const last = doc.scenes[doc.scenes.length - 1];
    const drawScene = (sc, T) => drawNodes(ctx, sc.nodes, Object.assign({}, env, { scene: sc, vars: Object.assign({}, env.vars, { T, p: T / sc.dur, sdur: sc.dur }) }));
    doc.scenes.forEach((sc, i) => {
      const active = (t >= sc.start && t < sc.start + sc.dur) || (sc === last && t >= sc.start + sc.dur);
      if (!active) return;
      const T = Math.min(t, sc.start + sc.dur - 1e-6) - sc.start;
      const tr = i > 0 ? transitionOf(sc, env) : null;
      if (tr && T < tr.dur) { const prev = doc.scenes[i - 1]; transition(ctx, tr, (EASE[tr.ease] || EASE.io)(T / tr.dur), layout, () => drawScene(prev, prev.dur + T), () => drawScene(sc, T)); }
      else drawScene(sc, T);
    });
    drawNodes(ctx, doc.overlay, env);
    ctx.restore();
    return { texts: env.texts };
  }

  // ───────────────────────── audio plan ─────────────────────────
  // Everything an engine needs to play sound for one option set: clips on buses + captions.
  function sayLines(doc, opts) {
    doc = forOptions(doc, opts);
    const env = makeEnv(doc, opts, doc.layouts[0], 0, null);
    return doc.says.filter((s) => !s.raw.when || compiled(s.raw.when.replace(/^=/, ''))(env)).map((s) => {
      const text = String(value(s.raw.text, env, doc));
      const baked = doc.voices[s.key + '|' + opts.lang];
      const clip = s.raw['src.' + opts.lang] || (baked && baked.src) || null;
      const dur = lineDur(doc, s, opts.lang, env);
      const sp = s.raw['speak.' + opts.lang] || s.raw.speak; // pronunciation text for TTS (captions keep `text`)
      return { key: s.key, start: s.start, dur, text, speak: sp ? String(value(sp, env, doc)) : text, clip, lang: opts.lang, voice: s.raw.voice };
    });
  }
  function audioPlan(doc, opts) {
    doc = forOptions(doc, opts);
    const env = makeEnv(doc, opts, doc.layouts[0], 0, null);
    const mix = doc.mixes[opts.mix] || { voice: 1, music: 1, sfx: 1 };
    const clips = doc.audio.filter((a) => !a.when || compiled(a.when.replace(/^=/, ''))(env)).map((a) => Object.assign({}, a));
    for (const l of sayLines(doc, opts)) if (l.clip) clips.push({ bus: 'voice', src: l.clip, start: l.start, vol: 1 });
    return { mix, clips };
  }
  // ducking (0.9): <mix id="full" voice="1" music="0.3" duck="0.35"> lowers the music bus to duck× while a line is
  // spoken (0.25 s ramps either side). duckAt gives the factor at time t; players and exports apply it to the music bus.
  function duckAt(doc, opts, t, lines) {
    const mix = doc.mixes[opts.mix] || {}; const d = mix.duck; if (d == null || d >= 1) return 1;
    let k = 0; const R = 0.25;
    for (const l of lines || sayLines(doc, opts)) { if (!l.clip && !l.text) continue; const a = l.start, b = l.start + l.dur; const w = t < a ? 1 - (a - t) / R : t > b ? 1 - (t - b) / R : 1; if (w > k) k = w; if (k >= 1) break; }
    return 1 - (1 - d) * Math.max(0, Math.min(1, k));
  }
  // WebVTT (or SRT) captions of the narration for one option set (0.10)
  function captions(doc, opts, format) {
    const ts = (t, sep) => { const ms = Math.round(t * 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + sep + String(ms % 1000).padStart(3, '0'); };
    const lines = sayLines(doc, Object.assign(defaults(doc), opts)).sort((a, b) => a.start - b.start);
    if (format === 'srt') return lines.map((l, i) => (i + 1) + '\n' + ts(l.start, ',') + ' --> ' + ts(l.start + l.dur, ',') + '\n' + l.text + '\n').join('\n');
    return 'WEBVTT\n\n' + lines.map((l) => ts(l.start, '.') + ' --> ' + ts(l.start + l.dur, '.') + '\n' + l.text + '\n').join('\n');
  }
  // asset id or path → path inside the package
  function assetPath(doc, ref) { return ref && doc.assets[ref] ? doc.assets[ref].src : ref; }

  function defaults(doc) { const o = { lang: 'en' }; for (const op of doc.options) o[op.id] = op.default || (op.choices[0] && op.choices[0].id); return o; } // no lang option = English, as tsvg bake assumes
  function combos(doc) {
    let out = [{}];
    for (const o of doc.options) { const next = []; for (const c of out) for (const ch of o.choices) next.push(Object.assign({}, c, { [o.id]: ch.id })); out = next; }
    return out;
  }

  // ───────────────────────── validation ─────────────────────────
  // Static checks + a dry run of every frame sample under every option set and layout
  // against a recording context (no canvas needed). files: Set of paths in the package (optional).
  // ───────── lint: static checks on the source, with line numbers and "did you mean" ─────────
  const COMMON = ['x', 'y', 'fill', 'stroke', 'sw', 'cap', 'opacity', 'rot', 'scale', 'sx', 'sy', 'skx', 'sky', 'filter', 'shadow', 'clip', 'mask', 'blend', 'blur', 'dash', 'at', 'dur', 'when', 'only', 'repeat', 'as', 'id', 'grow'];
  const ATTRS = {
    rect: ['w', 'h', 'r', 'ax', 'ay'], circle: ['r', 'from', 'to', 'arc'], ellipse: ['rx', 'ry', 'from', 'to', 'arc'],
    line: ['x1', 'y1', 'x2', 'y2', 'draw'], path: ['d', 'draw'], text: ['text', 'size', 'weight', 'italic', 'font', 'align', 'maxw', 'lh', 'reveal', 'rich', 'ls', 'split', 'stagger', 'path', 'offset', 'hl', 'syntax'],
    canvas: ['w', 'h', 'r', 'ax', 'ay'], image: ['src', 'w', 'h', 'r', 'ax', 'ay', 'fit'], video: ['src', 'w', 'h', 'r', 'ax', 'ay', 'fit', 'start', 'rate', 'loop', 'vol', 'poster', 'cliplen'], group: ['w', 'h', 'ax', 'ay'], use: ['ref', 'w', 'h', 'ax', 'ay'],
    row: ['w', 'h', 'ax', 'ay', 'gap', 'pad', 'align', 'justify', 'r'], col: ['w', 'h', 'ax', 'ay', 'gap', 'pad', 'align', 'justify', 'r'], grid: ['w', 'h', 'ax', 'ay', 'gap', 'pad', 'align', 'justify', 'r', 'cols'],
  };
  const OTHER = {
    anim: ['prop', 'from', 'to', 'at', 'dur', 'ease'], keys: ['prop', 'v', 'ease'], say: ['at', 'text', 'speak', 'voice', 'dur', 'id', 'when', 'src'],
    sfx: ['at', 'src', 'vol', 'bus', 'when'], scene: ['id', 'dur', 'start', 'chapter', 'min', 'pad', 'gap', 'in'], music: ['src', 'start', 'loop', 'vol', 'bus', 'when', 'beats'],
  };
  const CONTAINERS = new Set(['scene', 'group', 'backdrop', 'overlay', 'symbol', 'clip', 'mask']);
  const ROOT_KIDS = ['layouts', 'options', 'mixes', 'themes', 'strings', 'defs', 'assets', 'voices', 'music', 'backdrop', 'timeline', 'overlay'];
  function lev(a, b) { const d = []; for (let i = 0; i <= a.length; i++) { d[i] = [i]; for (let j = 1; j <= b.length; j++) d[i][j] = i === 0 ? j : Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); } return d[a.length][b.length]; }
  function hint(x, list) { let best = null, bd = 3; for (const c of list) { const v = lev(x, c); if (v < bd) { bd = v; best = c; } } return best && bd <= Math.max(1, Math.floor(x.length / 3)) + 1 ? ' (did you mean "' + best + '"?)' : ''; }
  function lint(xml, doc) {
    const errors = [], warnings = [];
    const r = parseXML(xml);
    const tags = new Set(doc.layouts.map((l) => l.id)); for (const o of doc.options) for (const c of o.choices) tags.add(c.id);
    const langs = (doc.options.find((o) => o.id === 'lang') || { choices: [{ id: 'en' }] }).choices.map((c) => c.id);
    const themes = Object.entries(doc.themes);
    // names an expression may use: built-in variables, option ids, repeat variables, <fn> arguments
    const vars = new Set(['t', 'T', 'T0', 'p', 'W', 'H', 'dur', 'sdur', 'portrait', 'layout', 'PI', 'true', 'false'].concat(doc.options.map((o) => o.id)));
    (function scan(el) { for (const c of el.children) { if (c.attrs.repeat != null) { const a = c.attrs.as || 'i'; vars.add(a); vars.add(a + '_n'); } if (c.attrs.split) { vars.add('u'); vars.add('u_n'); } scan(c); } })(r);
    for (const f of Object.values(doc.fnSrc)) for (const a of f.args) vars.add(a);
    const fnNames = Object.keys(FNS).concat(Object.keys(doc.fns), ['data', 'count', 's', 'aspect', 'cue', 'cueEnd', 'nth', 'since', 'idx', 'pulse']);
    const exprIssues = (src) => {
      const out = []; let toks; try { toks = tokenize(src); } catch (e) { return out; }
      toks.forEach((k, i) => {
        if (k.t !== 'id' || k.v[0] === '$') return;
        const call = toks[i + 1] && toks[i + 1].v === '(';
        if (call && !fnNames.includes(k.v)) out.push('unknown function ' + k.v + '()' + hint(k.v, fnNames));
        if (!call && !vars.has(k.v)) out.push('unknown variable ' + k.v + hint(k.v, [...vars]));
      });
      return out;
    };
    const at = (el) => 'line ' + el.line + ' <' + el.name + '>: ';
    const WEB_KIDS = ['modules', 'script'];
    for (const k of r.children) if (WEB_KIDS.includes(k.name)) { if (!doc.web) warnings.push(at(k) + 'only works in web mode (<tsvg mode="web">), ignored'); } else if (!ROOT_KIDS.includes(k.name)) warnings.push(at(k) + 'unknown section, ignored' + hint(k.name, doc.web ? ROOT_KIDS.concat(WEB_KIDS) : ROOT_KIDS));
    if (r.attrs.mode != null && r.attrs.mode !== 'web') warnings.push(at(r) + 'mode "' + r.attrs.mode + '" is unknown, ignored (web, or leave it out)');
    if (doc.web) lintWeb(r, doc, at, errors, warnings);
    const checkValue = (el, name, v) => {
      if (v == null) return;
      if (v[0] === '@' && !doc.strings[v.slice(1)]) errors.push(at(el) + name + ': unknown string "' + v + '"' + hint(v.slice(1), Object.keys(doc.strings)));
      for (const m of v.matchAll(/\$([A-Za-z_]\w*)/g)) for (const [tid, th] of themes) if (th[m[1]] === undefined) errors.push(at(el) + name + ': theme "' + tid + '" has no token $' + m[1] + hint(m[1], Object.keys(th)));
      for (const m of v.matchAll(/url\(#([\w-]+)\)/g)) { const all = Object.keys(doc.gradients).concat(Object.keys(doc.clips), Object.keys(doc.masks)); if (!all.includes(m[1])) errors.push(at(el) + name + ': nothing in <defs> has id "' + m[1] + '"' + hint(m[1], all)); }
      for (const m of v.matchAll(/\bs\(\s*['"]([^'"]+)['"]\s*\)/g)) if (!doc.strings[m[1]]) errors.push(at(el) + name + ': s("' + m[1] + '"): unknown string' + hint(m[1], Object.keys(doc.strings)));
      for (const m of v.matchAll(/\b(?:data|count)\(\s*['"]([^'"]+)['"]\s*[,)]/g)) if (!doc.data[m[1]]) errors.push(at(el) + name + ': unknown data "' + m[1] + '"' + hint(m[1], Object.keys(doc.data)));
      if (v[0] === '=') { try { compile(v.slice(1)); for (const m of exprIssues(v.slice(1))) errors.push(at(el) + name + ': ' + m); } catch (e) { errors.push(at(el) + name + ': ' + e.message); } }
      else if (v.indexOf('{') >= 0 && v[0] !== '\\') for (const m of v.matchAll(/\{([^}]*)\}/g)) { try { compile(m[1]); for (const x of exprIssues(m[1])) errors.push(at(el) + name + ': in {' + m[1] + '}: ' + x); } catch (e) { errors.push(at(el) + name + ': in {' + m[1] + '}: ' + e.message); } }
    };
    const checkAttrs = (el, known, parentType) => {
      for (const [k, v] of Object.entries(el.attrs)) {
        const dot = k.indexOf('.'); const base = dot < 0 ? k : k.slice(0, dot); const tag = dot < 0 ? null : k.slice(dot + 1);
        if (!known.includes(base)) warnings.push(at(el) + 'unknown attribute "' + k + '", ignored' + hint(base, known));
        if (tag != null && !tags.has(tag) && !langs.includes(tag)) warnings.push(at(el) + 'attribute "' + k + '": no layout or option value "' + tag + '", so it never applies' + hint(tag, [...tags]));
        if (!['text', 'speak', 'd', 'v', 'id', 'as', 'chapter', 'font', 'only', 'blend', 'ease', 'prop', 'fit', 'align', 'src', 'ref', 'bus'].includes(base) || v[0] === '=' || v[0] === '@' || /\{/.test(v)) checkValue(el, k, v);
        else if (base === 'text' || base === 'speak' || base === 'chapter') checkValue(el, k, v);
      }
      if (el.attrs.ease && !EASE[el.attrs.ease]) warnings.push(at(el) + 'ease "' + el.attrs.ease + '" is unknown (linear in out io back elastic step)' + hint(el.attrs.ease, Object.keys(EASE)));
      if (el.name === 'anim' || el.name === 'keys') { const p = el.attrs.prop; const ok = parentType && (COMMON.concat(ATTRS[parentType] || [])); if (!p) errors.push(at(el) + 'needs prop="…"'); else if (ok && !ok.includes(p)) warnings.push(at(el) + 'prop "' + p + '" is not an attribute of <' + parentType + '>' + hint(p, ok)); }
      if ((el.name === 'image' || el.name === 'video') && el.attrs.src && !doc.assets[el.attrs.src] && !/[/.]/.test(el.attrs.src)) errors.push(at(el) + 'src "' + el.attrs.src + '" is not an asset id' + hint(el.attrs.src, Object.keys(doc.assets)));
      if ((el.name === 'sfx' || el.name === 'music') && el.attrs.src && !doc.assets[el.attrs.src] && !/[/.]/.test(el.attrs.src)) errors.push(at(el) + 'src "' + el.attrs.src + '" is not an asset id' + hint(el.attrs.src, Object.keys(doc.assets)));
      for (const k of Object.keys(el.attrs)) if (el.name === 'scene' && k.split('.')[0] === 'in') { const w = String(el.attrs[k]).trim().split(/\s+/)[0]; if (w && w[0] !== '=' && !TRANSITIONS.includes(w)) warnings.push(at(el) + k + ': unknown transition "' + w + '" (' + TRANSITIONS.join(' ') + ')' + hint(w, TRANSITIONS)); }
      if (el.name === 'text' && el.attrs.split && !['word', 'char', 'line'].includes(el.attrs.split)) warnings.push(at(el) + 'split="' + el.attrs.split + '": use word, char or line' + hint(el.attrs.split, ['word', 'char', 'line']));
      if (el.name === 'use' && !doc.symbols[el.attrs.ref]) errors.push(at(el) + 'ref "' + el.attrs.ref + '": no <symbol> with that id' + hint(el.attrs.ref || '', Object.keys(doc.symbols)));
    };
    const isShape = (n) => SHAPES.has(n) || (n === 'canvas' && !!doc.web);
    const walk = (el, container, inScene) => {
      for (const c of el.children) {
        if ((c.name === 'anim' || c.name === 'keys') && container === 'group') continue; // the group's own, checked with it
        if (isShape(c.name)) { const box = c.name === 'group' || LAYOUTS.has(c.name); if (c.name === 'canvas' && !c.attrs.id) warnings.push(at(c) + 'needs an id: the script draws on shape(id).canvas'); checkAttrs(c, COMMON.concat(ATTRS[c.name])); for (const k of c.children) { if (k.name === 'anim' || k.name === 'keys') checkAttrs(k, OTHER[k.name], c.name); else if (!(box && (isShape(k.name) || (inScene && (k.name === 'say' || k.name === 'sfx'))))) warnings.push(at(k) + 'not allowed inside <' + c.name + '>, ignored' + hint(k.name, box ? [...SHAPES] : ['anim', 'keys'])); } if (box) walk(c, 'group', inScene); }
        else if ((c.name === 'say' || c.name === 'sfx') && inScene) checkAttrs(c, OTHER[c.name]);
        else if (c.name === 'say' || c.name === 'sfx') warnings.push(at(c) + 'only works directly inside a <scene>');
        else if (c.name === 'canvas') warnings.push(at(c) + 'only works in web mode (<tsvg mode="web">), ignored');
        else warnings.push(at(c) + 'unknown element, ignored' + hint(c.name, [...SHAPES, 'say', 'sfx']));
      }
    };
    for (const k of r.children) {
      if (k.name === 'timeline') for (const sc of k.children) { if (sc.name !== 'scene') { warnings.push(at(sc) + 'only <scene> goes in <timeline>' + hint(sc.name, ['scene'])); continue; } checkAttrs(sc, OTHER.scene); walk(sc, 'scene', true); }
      else if (k.name === 'backdrop' || k.name === 'overlay') walk(k, k.name);
      else if (k.name === 'music') checkAttrs(k, OTHER.music);
      else if (k.name === 'defs') for (const d of k.children) if (d.name === 'symbol' || d.name === 'clip' || d.name === 'mask') walk(d, d.name);
    }
    return { errors, warnings };
  }

  // web mode: <modules> and <script>, without running anything
  const NOT_PURE = [[/\bMath\s*\.\s*random\b/g, 'Math.random()', 'use random(), it gives the same numbers every time'], [/\bDate\s*\.\s*now\b|\bnew\s+Date\b/g, 'the clock (Date)', 'use the t of seek(t)'], [/\bperformance\s*\.\s*now\b/g, 'performance.now()', 'use the t of seek(t)'], [/\b(?:setTimeout|setInterval)\b/g, 'a timer', 'use the t of seek(t)'], [/\b(?:requestAnimationFrame|setAnimationLoop)\b/g, 'its own frame loop', 'TSVG calls seek(t) before every frame'], [/\bnew\s+(?:(?:window\s*\.\s*)?(?:webkit)?AudioContext|Audio)\b/g, 'sound with its own clock, which also is not in the MP4', 'return sound(ac) and use its ac'], [/\.\s*(?:getDelta|getElapsedTime)\b/g, 'a library clock', 'use the t of seek(t)']];
  function lintWeb(r, doc, at, errors, warnings) {
    const seen = new Set();
    for (const s of r.children.filter((c) => c.name === 'modules')) for (const l of s.children) {
      if (l.name !== 'module') { warnings.push(at(l) + 'only <module> goes in <modules>' + hint(l.name, ['module'])); continue; }
      for (const k of Object.keys(l.attrs)) if (k !== 'name' && k !== 'src') warnings.push(at(l) + 'unknown attribute "' + k + '", ignored' + hint(k, ['name', 'src']));
      const n = l.attrs.name, src = l.attrs.src;
      if (!n || !/^[A-Za-z_$][\w$]*$/.test(n)) errors.push(at(l) + 'needs a name="…" usable in code (modules.' + (n || 'name') + ')'); else if (seen.has(n)) errors.push(at(l) + 'the name "' + n + '" is used twice'); seen.add(n);
      if (!src) errors.push(at(l) + 'needs src="…"');
      else if (/^http:/.test(src)) warnings.push(at(l) + 'src uses http:, which https pages block: use https:');
      else if (/^https:/.test(src) && !/@\d+\.\d+\.\d+|\/v?\d+\.\d+\.\d+\//.test(src)) warnings.push(at(l) + 'src has no exact version (like name@1.2.3): a new release could change this video');
    }
    const scripts = r.children.filter((c) => c.name === 'script');
    if (!scripts.length) warnings.push(at(r) + 'mode="web" but there is no <script>');
    for (const s of scripts.slice(1)) errors.push(at(s) + 'only one <script> is allowed');
    if (!scripts.length) return;
    const el = scripts[0]; if (el.children.length) errors.push(at(el) + 'put the code in <![CDATA[ … ]]>');
    const line = (i) => 'line ' + (el.line + el.text.slice(0, i).split('\n').length - 1) + ' <script>: ';
    const noComments = el.text.replace(/\/\*[\s\S]*?\*\/|(^|[^:'"`\\])\/\/.*/g, (m) => m.replace(/[^\n]/g, ' '));
    const bare = noComments.replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, (m) => ' '.repeat(m.length));
    for (const [re, what, instead] of NOT_PURE) for (const m of bare.matchAll(re)) warnings.push(line(m.index) + 'uses ' + what + (/^sound/.test(what) ? ': ' : ', so a frame can look different each time: ') + instead);
    const ids = {}; (function walk(e) { for (const c of e.children) { if ((SHAPES.has(c.name) || c.name === 'canvas') && c.attrs.id) ids[c.attrs.id] = (ids[c.attrs.id] || 0) + 1; walk(c); } })(r);
    for (const m of noComments.matchAll(/\bfile\(\s*(['"])([^'"]+)\1\s*\)/g)) if (!doc.assets[m[2]]) errors.push(line(m.index) + 'file("' + m[2] + '"): no <asset> has that id' + hint(m[2], Object.keys(doc.assets)));
    for (const m of noComments.matchAll(/\bshape\(\s*(['"])([^'"]+)\1\s*\)/g)) {
      if (!ids[m[2]]) errors.push(line(m.index) + 'shape("' + m[2] + '"): no shape has that id' + hint(m[2], Object.keys(ids)));
      else if (ids[m[2]] > 1) warnings.push(line(m.index) + 'shape("' + m[2] + '"): ' + ids[m[2]] + ' shapes have that id, the script moves all of them');
    }
  }

  function validate(xml, vo = {}) {
    const { files, samples = 4 } = vo;
    if (needsLibs(xml)) { // imports/components: check the flattened document, report source lines
      let f; try { f = flatten(xml, vo.libs, vo); } catch (e) { return { ok: false, errors: [e.message], warnings: [], doc: null }; }
      if (f.errors.length) return { ok: false, errors: f.errors, warnings: [], doc: null };
      const res = validate(f.xml, Object.assign({}, vo, { libs: null }));
      const map = (m) => m.replace(/\bline (\d+)\b/g, (x, n) => (f.lineMap[+n] ? 'line ' + f.lineMap[+n] : x));
      res.errors = res.errors.map(map); res.warnings = res.warnings.map(map); return res;
    }
    const errors = [], warnings = [];
    let doc;
    try { doc = parse(xml); } catch (e) { return { ok: false, errors: [e.message], warnings, doc: null }; }
    try { const l = lint(xml, doc); errors.push(...l.errors); warnings.push(...l.warnings); } catch (e) { warnings.push('lint failed: ' + e.message); }
    const langs = (doc.options.find((o) => o.id === 'lang') || { choices: [] }).choices.map((c) => c.id);
    for (const m of doc.audio) if (m.beats && !doc.data[m.beats].length) warnings.push('music ' + m.src + ': no beat grid in <data id="' + m.beats + '"> yet (tsvg make bakes it)');
    for (const [id, s] of Object.entries(doc.strings)) for (const l of langs) if (s[l] == null) warnings.push('string @' + id + ' has no "' + l + '" text (falls back)');
    for (const o of doc.options) if (o.default && !o.choices.some((c) => c.id === o.default)) errors.push('option ' + o.id + ': default "' + o.default + '" is not a choice');
    const mixOpt = doc.options.find((o) => o.id === 'mix'); if (mixOpt) for (const c of mixOpt.choices) if (!doc.mixes[c.id]) errors.push('mix choice "' + c.id + '" has no <mix id="' + c.id + '">');
    const themeOpt = doc.options.find((o) => o.id === 'theme'); if (themeOpt) for (const c of themeOpt.choices) if (!doc.themes[c.id]) errors.push('theme choice "' + c.id + '" has no <theme id="' + c.id + '">');
    const ref = (r, what) => { const p = assetPath(doc, r); if (!p) errors.push(what + ': missing src'); else if (files && !files.has(p) && !/^(https?|data):/.test(p)) errors.push(what + ': file not in package: ' + p); };
    for (const [id, a] of Object.entries(doc.assets)) ref(a.src, 'asset ' + id);
    for (const f of doc.fonts) ref(f.src, 'font ' + f.family);
    if (doc.web) for (const l of doc.web.modules) if (l.src) ref(l.src, 'module ' + l.name);
    for (const a of doc.audio) { if (!doc.assets[a.src] && !/\//.test(a.src || '')) errors.push('audio src "' + a.src + '" is neither an asset id nor a path'); }
    for (const v of Object.values(doc.voices)) ref(v.src, 'voice');
    for (const s of doc.says) for (const l of langs.length ? langs : ['en']) {
      const c = s.raw['src.' + l]; if (c && !doc.assets[c] && !/\//.test(c)) errors.push('say ' + s.key + ': src.' + l + ' "' + c + '" unknown');
    }
    // voice lines that run into the next line (per language)
    for (const l of langs.length ? langs : ['en']) {
      const lines = sayLines(doc, Object.assign(defaults(doc), { lang: l })).sort((a, b) => a.start - b.start);
      lines.forEach((ln, i) => {
        if (!ln.clip) warnings.push('say ' + ln.key + ' [' + l + ']: no recorded clip yet (tsvg make bakes it)');
        const next = lines[i + 1]; const end = ln.start + ln.dur;
        if (next && end > next.start + 0.05) warnings.push('say ' + ln.key + ' [' + l + '] ends at ' + end.toFixed(2) + 's, overlaps ' + next.key + ' at ' + next.start.toFixed(2) + 's');
        if (end > forOptions(doc, Object.assign(defaults(doc), { lang: l })).duration + 0.05) warnings.push('say ' + ln.key + ' [' + l + '] runs past the end (' + end.toFixed(2) + 's > ' + forOptions(doc, Object.assign(defaults(doc), { lang: l })).duration.toFixed(2) + 's)');
      });
    }
    // dry run
    const ctx = recordingContext();
    const sets = combos(doc); const seen = new Set();
    outer: for (const L of doc.layouts) for (const opts of sets.length ? sets : [{}]) {
      for (let i = 0; i <= samples * doc.scenes.length; i++) {
        const V = forOptions(doc, Object.assign(defaults(doc), opts)); const t = (V.duration * i) / (samples * V.scenes.length);
        try { renderFrame(ctx, doc, t, Object.assign(defaults(doc), opts), L, null); }
        catch (e) { const k = e.message; if (!seen.has(k)) { seen.add(k); errors.push('render ' + L.id + ' ' + JSON.stringify(opts) + ' t=' + t.toFixed(2) + ': ' + e.message); } if (errors.length > 30) break outer; }
      }
    }
    return { ok: errors.length === 0, errors, warnings, doc, stats: { duration: doc.duration, scenes: doc.scenes.length, layouts: doc.layouts.length, variants: sets.length * doc.layouts.length, says: doc.says.length } };
  }
  function recordingContext() {
    const noop = () => {};
    const grad = { addColorStop: noop };
    const ctx = { canvas: null, globalAlpha: 1, save: noop, restore: noop, translate: noop, rotate: noop, scale: noop, transform: noop, setTransform: noop, getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), fill: noop, stroke: noop, fillRect: noop, fillText: noop, strokeText: noop, clip: noop, rect: noop, beginPath: noop, drawImage: noop, setLineDash: noop, measureText: (s) => ({ width: String(s).length * 10 }), createLinearGradient: () => grad, createRadialGradient: () => grad };
    return ctx;
  }
  if (typeof root.Path2D === 'undefined') {
    root.Path2D = class { constructor() {} moveTo() {} lineTo() {} rect() {} roundRect() {} ellipse() {} closePath() {} addPath() {} };
  }

  root.TSVG = { VERSION, PKG, syntaxMarkup, forOptions, duckAt, captions, needsLibs, loadLibs, flatten, serializeXML, describeLib, libUrl, lint, parse, parseXML, compile, renderFrame, sayLines, audioPlan, assetPath, defaults, combos, validate, EASE, value, makeEnv, attr, hint, COMMON, ATTRS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TSVG;
})(typeof window !== 'undefined' ? window : globalThis);

// ── tsvg-zip.js ──
// TSVG package (.tsvg.zip) = a plain zip: main.tsvg at the root + the files it references.
// Minimal reader/writer, no dependencies. Inflate uses DecompressionStream('deflate-raw')
// in browsers, or the deflateRaw/inflateRaw functions you pass in (Node's zlib).
(function (root) {
  'use strict';
  const MAIN = 'main.tsvg';
  let CRC;
  function crc32(buf) {
    if (!CRC) { CRC = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } }
    let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  const enc = (s) => new TextEncoder().encode(s);
  const dec = (b) => new TextDecoder().decode(b);

  async function inflate(data, inflateRaw) {
    if (inflateRaw) return inflateRaw(data);
    if (typeof DecompressionStream === 'undefined') throw new Error('this platform cannot inflate zip entries');
    const ds = new DecompressionStream('deflate-raw');
    const out = new Response(new Blob([data]).stream().pipeThrough(ds));
    return new Uint8Array(await out.arrayBuffer());
  }

  // → Map(path → Uint8Array)
  async function read(bytes, { inflateRaw } = {}) {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    let eocd = -1; for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('not a zip file (.tsvg.zip)');
    const count = v.getUint16(eocd + 10, true); let p = v.getUint32(eocd + 16, true);
    const files = new Map();
    for (let n = 0; n < count; n++) {
      if (v.getUint32(p, true) !== 0x02014b50) throw new Error('bad zip central directory');
      const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true);
      const nlen = v.getUint16(p + 28, true), xlen = v.getUint16(p + 30, true), clen = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
      const name = dec(b.subarray(p + 46, p + 46 + nlen));
      const lnlen = v.getUint16(off + 26, true), lxlen = v.getUint16(off + 28, true);
      const data = b.subarray(off + 30 + lnlen + lxlen, off + 30 + lnlen + lxlen + csize);
      if (!name.endsWith('/')) {
        if (method === 0) files.set(name, data.slice());
        else if (method === 8) files.set(name, await inflate(data, inflateRaw));
        else throw new Error('zip entry ' + name + ': unsupported compression ' + method);
      }
      p += 46 + nlen + xlen + clen;
    }
    if (!files.has(MAIN)) throw new Error('package has no ' + MAIN);
    return files;
  }

  // entries: [{ path, data: Uint8Array|string }]; deflateRaw optional (text gets compressed when given)
  function write(entries, { deflateRaw } = {}) {
    const parts = [], central = []; let off = 0;
    const now = new Date(); const dtime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1); const ddate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const sorted = entries.slice().sort((a, b) => (a.path === MAIN ? -1 : b.path === MAIN ? 1 : a.path < b.path ? -1 : 1));
    for (const e of sorted) {
      const raw = typeof e.data === 'string' ? enc(e.data) : e.data;
      const compressible = deflateRaw && /\.(tsvg|xml|json|svg|txt|vtt|ttf|otf|html|js)$/i.test(e.path);
      const body = compressible ? deflateRaw(raw) : raw; const method = compressible ? 8 : 0;
      const name = enc(e.path); const crc = crc32(raw);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, method, true); h.setUint16(10, dtime, true); h.setUint16(12, ddate, true);
      h.setUint32(14, crc, true); h.setUint32(18, body.length, true); h.setUint32(22, raw.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, method, true); c.setUint16(12, dtime, true); c.setUint16(14, ddate, true);
      c.setUint32(16, crc, true); c.setUint32(20, body.length, true); c.setUint32(24, raw.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      parts.push(new Uint8Array(h.buffer), name, body); central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + body.length;
    }
    const csize = central.reduce((s, x) => s + x.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, sorted.length, true); e.setUint16(10, sorted.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
    const all = parts.concat(central, [new Uint8Array(e.buffer)]);
    const out = new Uint8Array(all.reduce((s, x) => s + x.length, 0)); let p = 0; for (const x of all) { out.set(x, p); p += x.length; }
    return out;
  }
  const isZip = (b) => b && b.length > 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4;

  root.TSVGZip = { MAIN, read, write, crc32, isZip, text: dec };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TSVGZip;
})(typeof window !== 'undefined' ? window : globalThis);

// ── tsvg-web.js ──
// TSVG web mode: runs the JavaScript of a <tsvg mode="web"> document.
// Optional: plain TSVG never needs this file, and it does nothing until a page asks for it
// (new TSVGPlayer(el, { web: true }), or the tsvg command line on your own files).
//
//   const web = await TSVGWeb.load(doc, { url });               // loads <modules>, before the first frame
//   await web.prepare(doc, opts, layout);                       // starts the script; waits for its textures and models
//   TSVG.renderFrame(ctx, doc, t, opts, layout, images, web);   // moves the script to t, then draws
//
// TSVG owns the clock. The <script> runs once to set things up and returns { seek(t) }: "this is the time, show it".
// The script may use await (textures, models): no frame is drawn before it has finished.
// It runs again when the options or the layout change, because scene lengths, colours and sizes can change with them.
//   modules    the loaded libraries by name: modules.gsap
//   shape(id)  the shape's values (x, y, rot, scale, opacity, fill, text …): read them, set them, animate them
//   shape(id).canvas   for <canvas id="…">: a real canvas to draw on, for Three.js and others. Draw it inside seek(t).
//   file(id)   the address of an <asset>, for loaders
//   scene(id)  { id, start, dur, end } in seconds
//   W, H, layout, options, theme, duration
//   random()   the same numbers on every run;  random(n): always the same number for the same n (safe inside seek)
// It may also return
//   sound(ac)  its sound for the whole video. ac is an OfflineAudioContext as long as the video, where ac time = video time:
//              connect everything to ac.destination and start it at the second it belongs to. TSVG calls it once, keeps
//              the result and plays it like any other clip, on its own clock; exports mix in the same result.
//   dispose()  called before the script runs again.
(function (root) {
  'use strict';
  const TSVG = root.TSVG || (typeof require === 'function' ? require('./tsvg-core.js') : null);
  const LOAD_TIMEOUT = 30000, START_TIMEOUT = 60000, RATE = 48000;
  const AsyncFunction = (async () => {}).constructor;

  // attributes the engine reads as structure, not as a value of the frame: a script cannot set these
  const FIXED = new Set(['id', 'at', 'dur', 'when', 'only', 'repeat', 'as', 'clip', 'mask', 'blend', 'src', 'ref', 'poster', 'split', 'rich', 'syntax', 'align', 'fit']);
  // what the engine uses when the attribute is not written: tweens need a number to start from
  const DEFAULTS = { x: 0, y: 0, opacity: 1, rot: 0, scale: 1, sx: 1, sy: 1, skx: 0, sky: 0, blur: 0, sw: 0, grow: 0, ax: 0, ay: 0, draw: 1, x1: 0, y1: 0, x2: 0, y2: 0, gap: 0, pad: 0, from: 0, to: 360, offset: 0, reveal: 1, maxw: 0 };
  const BY_TYPE = {
    rect: { w: 100, h: 100, r: 0 }, canvas: { w: 100, h: 100, r: 0 }, image: { w: 100, h: 100, r: 0 }, video: { w: 1280, h: 720, r: 0, start: 0, rate: 1, vol: 0 }, circle: { r: 50 }, ellipse: { rx: 50, ry: 50 },
    text: { size: 48, weight: 400, lh: 1.25, ls: 0, stagger: 0.06, text: '' }, path: { d: '' }, row: { r: 0 }, col: { r: 0 }, grid: { r: 0, cols: 2 },
  };

  // ───────── errors: point at the document's line ─────────
  let runs = 0, wrapLines = null;
  const lineIn = (e, file) => { const m = new RegExp(file.replace(/\./g, '\\.') + ':(\\d+)').exec(String(e && e.stack)); return m ? +m[1] : null; };
  // browsers put a line or two of their own before the code of new Function(): measure how many
  function wrapped() {
    if (wrapLines == null) { try { new Function('a', 'throw new Error()\n//# sourceURL=tsvg-probe.js')(); } catch (e) { wrapLines = (lineIn(e, 'tsvg-probe.js') || 1) - 1; } }
    return wrapLines;
  }
  function scriptError(e, script, file) {
    const k = lineIn(e, file); const err = new Error('line ' + (script.line + (k ? k - wrapped() - 1 : 0)) + ' <script>: ' + (e && e.message || e)); err.cause = e; return err;
  }

  // ───────── shape(id) ─────────
  function makeShape(node, over, env, canvas) {
    const allowed = new Set(TSVG.COMMON.concat(TSVG.ATTRS[node.type] || []).filter((k) => !FIXED.has(k)));
    const type = BY_TYPE[node.type] || {}; const base = {}; const own = {}; // own: names a library adds for itself (_gsap)
    const name = 'shape("' + node.a.id + '")';
    const read = (k) => {
      if (k in base) return base[k];
      const d = k in type ? type[k] : k === 'fill' && node.type === 'text' ? env.theme.fg || '#fff' : DEFAULTS[k];
      let v; try { v = TSVG.attr(node, k, env, env.doc, d); } catch (e) { v = d; } // an expression that needs a repeat's variable
      return (base[k] = v);
    };
    const s = new Proxy(own, {
      get: (o, k) => (allowed.has(k) ? (over[k] !== undefined ? over[k] : read(k)) : k === 'id' ? node.a.id : k === 'type' ? node.type : k === 'canvas' && node.type === 'canvas' ? canvas(read) : o[k]),
      has: (o, k) => allowed.has(k) || k in o,
      set(o, k, v) {
        if (allowed.has(k)) {
          if (typeof v === 'number' && !isFinite(v)) throw new Error(name + '.' + k + ' was set to ' + v);
          if (v == null) delete over[k]; else over[k] = v; // null: back to what the document says
        } else if (typeof k === 'symbol' || k[0] === '_') o[k] = v;
        else throw new Error(name + '.' + k + (FIXED.has(k) || k === 'type' || (k === 'canvas' && node.type === 'canvas') ? ' cannot be set from a script' : ': <' + node.type + '> has no "' + k + '"' + TSVG.hint(k, [...allowed])));
        return true;
      },
      deleteProperty(o, k) { if (allowed.has(k)) delete over[k]; else delete o[k]; return true; },
    });
    return { s, read };
  }

  // seeded random numbers (mulberry32), and one number per seed
  function mulberry(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h | 0; }

  // every shape with an id, and the scene it is in
  function shapesOf(doc) {
    const out = new Map();
    const walk = (nodes, sc) => { for (const n of nodes) { if (n.a.id != null && !out.has(n.a.id)) out.set(n.a.id, { node: n, sc }); walk(n.children, sc); } };
    for (const sc of doc.scenes) walk(sc.nodes, sc);
    walk(doc.backdrop); walk(doc.overlay);
    for (const g of [doc.symbols, doc.clips, doc.masks]) for (const nodes of Object.values(g)) walk(nodes);
    return out;
  }

  // end a run: its own dispose(), then give back the graphics memory (browsers allow only about 16 WebGL canvases at once)
  function stop(inst, canvases) {
    if (inst && typeof inst.dispose === 'function') { try { inst.dispose(); } catch (e) { console.error(e); } }
    for (const c of canvases ? canvases.values() : []) { const gl = c.getContext('webgl2') || c.getContext('webgl'); const x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
  }
  // loaders reject with an event when a picture fails: say which one
  function failedLoad(e) { const s = e && e.target && (e.target.currentSrc || e.target.src); return s ? new Error('cannot load ' + String(s).slice(0, 200) + ' (missing, or its site does not allow use from other pages: CORS)') : e; }

  // an AudioBuffer as a 16-bit WAV file. In pieces: the browser takes each one out of this page's memory (it may use the
  // disk), so a long video's sound is never here twice. peak > 1 means it was too loud and is cut off.
  async function wav(buf) {
    const ch = Math.min(2, buf.numberOfChannels), n = buf.length, data = Array.from({ length: ch }, (_, c) => buf.getChannelData(c)), bytes = n * ch * 2;
    const h = new DataView(new ArrayBuffer(44)); const w = (o, s) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); h.setUint32(4, 36 + bytes, true); w(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, ch, true);
    h.setUint32(24, buf.sampleRate, true); h.setUint32(28, buf.sampleRate * ch * 2, true); h.setUint16(32, ch * 2, true); h.setUint16(34, 16, true); w(36, 'data'); h.setUint32(40, bytes, true);
    const parts = [h.buffer], STEP = 1 << 18; let peak = 0;
    for (let at = 0; at < n; at += STEP) {
      const m = Math.min(STEP, n - at), out = new Int16Array(m * ch);
      for (let c = 0; c < ch; c++) { const d = data[c]; for (let i = 0; i < m; i++) { const v = d[at + i], a = v < 0 ? -v : v; if (a > peak) peak = a; out[i * ch + c] = a > 1 ? (v < 0 ? -32767 : 32767) : Math.round(v * 32767); } }
      parts.push(new Blob([out])); await new Promise((r) => setTimeout(r)); // let the page breathe
    }
    return { blob: new Blob(parts, { type: 'audio/wav' }), peak, duration: n / buf.sampleRate };
  }

  class Web {
    constructor(doc, modules, url) { this.url = url; this.pending = null; this.script = doc.web.script; this.modules = modules; this.key = null; this.values = new Map(); this.inst = null; this.error = null; }
    // the script's values for the frame at t: shape id → { property: value }. doc is already timed for these options.
    frame(doc, t, opts, layout) {
      this.start(doc, opts, layout);
      if (this.pending) throw new Error('the script is still loading (await web.prepare(doc, opts, layout) before drawing)');
      if (this.error) throw this.error; // a broken script fails once, not sixty times a second
      if (this.inst && this.inst.seek) { try { this.inst.seek(t); } catch (e) { throw scriptError(e, this.script, this.file); } }
      return this.values;
    }
    // start the script for these options and layout, if it is not already running for them
    start(doc, opts, layout) {
      const key = JSON.stringify([layout.id, doc.options.map((o) => opts[o.id]), opts.lang]);
      if (key !== this.key) { this.reset(); this.key = key; try { this.setup(doc, opts, layout); } catch (e) { this.error = e; } }
    }
    // a promise while the script waits for something (textures, models), else null. It never rejects: the next frame reports the error.
    prepare(doc, opts, layout) { this.start(TSVG.forOptions(doc, opts), opts, layout); return this.pending; }
    // the script's sound for the options it runs with: a promise for { blob (WAV), peak, duration }, or null when it has none.
    // Made once per run; ask after prepare().
    sound() {
      const inst = this.inst; if (!inst || typeof inst.sound !== 'function') return null;
      if (!this.made) this.made = (async (file, len) => {
        try {
          const ac = new root.OfflineAudioContext(2, Math.max(1, Math.ceil(len * RATE)), RATE);
          const own = await inst.sound(ac); // a library that renders by itself may return its AudioBuffer
          if (own != null && !(own instanceof root.AudioBuffer)) throw new Error('sound(ac) must connect to ac.destination and return nothing, or return an AudioBuffer');
          return await wav(own || await ac.startRendering());
        } catch (e) { throw scriptError(e, this.script, file); }
      })(this.file, this.length);
      return this.made;
    }
    setup(doc, opts, layout) {
      if (!this.script) return;
      this.length = doc.duration;
      this.file = 'tsvg-script-' + ++runs + '.js';
      const canvases = new Map(); this.reads = new Map(); const values = this.values = new Map(), made = new Map(), all = shapesOf(doc); values.canvases = canvases;
      // one canvas pixel per layout unit: the player and an export scale the same picture
      const canvasOf = (id) => (read) => { let c = canvases.get(id); if (!c) { c = root.document.createElement('canvas'); c.width = Math.max(1, Math.round(+read('w'))); c.height = Math.max(1, Math.round(+read('h'))); canvases.set(id, c); } return c; };
      const shape = (id) => {
        if (made.has(id)) return made.get(id);
        const f = all.get(id); if (!f) throw new Error('shape("' + id + '"): no shape has that id' + TSVG.hint(String(id), [...all.keys()]));
        const env = TSVG.makeEnv(doc, opts, layout, f.sc ? f.sc.start : 0, null);
        if (f.sc) Object.assign(env, { scene: f.sc, vars: Object.assign(env.vars, { T: 0, p: 0, sdur: f.sc.dur }) });
        const over = Object.create(null); values.set(id, over);
        const m = makeShape(f.node, over, env, canvasOf(id)); made.set(id, m.s); this.reads.set(id, m.read); return m.s;
      };
      const scene = (id) => {
        const s = doc.scenes.find((x) => x.id === id); if (!s) throw new Error('scene("' + id + '"): no scene has that id' + TSVG.hint(String(id), doc.scenes.map((x) => x.id)));
        return { id: s.id, start: s.start, dur: s.dur, end: s.start + s.dur };
      };
      const file = (id) => { const a = doc.assets[id]; if (!a) throw new Error('file("' + id + '"): no <asset> has that id' + TSVG.hint(String(id), Object.keys(doc.assets))); return /^(https?|data|blob):/.test(a.src) ? a.src : this.url(a.src); };
      const next = mulberry(1); const random = (n) => (n === undefined ? next() : mulberry(hash(n))());
      const theme = Object.assign({}, TSVG.makeEnv(doc, opts, layout, 0, null).theme);
      const give = { modules: this.modules, shape, file, scene, W: layout.w, H: layout.h, layout: layout.id, options: Object.assign({}, opts), theme, duration: doc.duration, random };
      const file_ = this.file, src = [...Object.keys(give), '"use strict";' + this.script.code + '\n//# sourceURL=' + file_]; let out;
      try {
        let f; try { f = new Function(...src); } catch (e) { try { f = new AsyncFunction(...src); } catch (e2) { throw e; } } // await is only allowed in the second
        out = f(...Object.values(give));
      } catch (e) { throw scriptError(e, this.script, file_); }
      const use = (o) => { if (o != null && typeof o.seek !== 'function' && typeof o.sound !== 'function') throw scriptError('must return { seek(t) { … } }', this.script, file_); this.inst = o || null; };
      if (!out || typeof out.then !== 'function') return use(out);
      let timer; const late = new Promise((ok, no) => { timer = setTimeout(() => no(new Error('still waiting for a file after ' + START_TIMEOUT / 1000 + ' s')), START_TIMEOUT); });
      const mine = this.pending = Promise.race([out, late]).then(
        (o) => { if (this.pending === mine) { this.pending = null; try { use(o); } catch (e) { this.error = e; } } else stop(o, canvases); },
        (e) => { if (this.pending === mine) { this.pending = null; this.error = scriptError(failedLoad(e), this.script, file_); } },
      ).finally(() => clearTimeout(timer));
    }
    // the value a shape has when the script does not set it (tsvg check compares with it)
    base(id, k) { return this.reads.get(id)(k); }
    // forget the running script: the next frame starts it again
    reset() { const i = this.inst, c = this.values.canvases; const waiting = this.pending; this.inst = this.key = this.error = this.pending = this.made = null; this.values = new Map(); if (!waiting) stop(i, c); }
    dispose() { this.reset(); }
  }

  // load the libraries of a mode="web" document. url(path) → URL for files next to the document.
  async function load(doc, { url = (p) => p } = {}) {
    if (!doc.web) return null;
    const modules = {};
    await Promise.all(doc.web.modules.map(async (l) => {
      const u = /^(https?|data|blob):/.test(l.src) ? l.src : url(l.src); let timer;
      const late = new Promise((ok, no) => { timer = setTimeout(() => no(new Error('no answer after ' + LOAD_TIMEOUT / 1000 + ' s')), LOAD_TIMEOUT); });
      const again = () => new Promise((r) => setTimeout(r, 700)).then(() => import(u)); // one more try: a CDN can fail for a moment
      try { modules[l.name] = await Promise.race([import(u).catch(again), late]); }
      catch (e) { throw new Error('line ' + l.line + ' <module>: cannot load "' + l.name + '" from ' + l.src.slice(0, 200) + ' (' + (e && e.message || e) + '). Libraries need internet.'); }
      finally { clearTimeout(timer); }
    }));
    return new Web(doc, modules, url);
  }

  root.TSVGWeb = { load };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TSVGWeb;
})(typeof window !== 'undefined' ? window : globalThis);

// ── tsvg-player.js ──
// TSVG web player: the reference engine for browsers.
// The .tsvg document carries no HTML/JS; this file is the engine that plays it:
// canvas renderer, video controls modelled on native players (tap shows controls,
// centre play/pause and ±10 s, double-tap sides to skip, scrubber with chapters
// and previews, volume, settings menu with speed / captions / document options,
// fullscreen, sharp zoom) and a WebAudio mixer with voice / music / sfx buses.
// The UI lives in a shadow root, so host-page CSS can't break it and it can't leak out.
(function (root) {
  'use strict';
  const TSVG = root.TSVG;
  const fmtT = (s) => { s = Math.max(0, s); const m = Math.floor(s / 60); return m + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
  const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

  // icons (24×24, currentColor)
  const I = {
    play: '<path d="M8 5.5v13l11-6.5z"/>',
    pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>',
    replay: '<path d="M12 5V2L7 6l5 4V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z"/>',
    back: '<path d="M11.5 5V2l-5 4 5 4V7a6 6 0 1 1-6 6h-2a8 8 0 1 0 8-8z"/><text x="12" y="16.2" font-size="6.6" font-weight="700" text-anchor="middle" font-family="system-ui,sans-serif">10</text>',
    fwd: '<path d="M12.5 5V2l5 4-5 4V7a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8z"/><text x="12" y="16.2" font-size="6.6" font-weight="700" text-anchor="middle" font-family="system-ui,sans-serif">10</text>',
    vol: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    volLow: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    cc: '<rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><text x="12" y="15" font-size="7" font-weight="800" text-anchor="middle" font-family="system-ui,sans-serif">CC</text>',
    gear: '<path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>',
    full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    exitFull: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    chevron: '<path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    left: '<path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  };
  const svg = (name, cls) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${I[name]}</svg>`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // host element only (zero specificity: any page rule wins); everything else is inside the shadow root
  const HOST_CSS = ':where(.tsvgp){display:block;position:relative;width:100%;height:100%;background:#000;overflow:hidden;border-radius:12px;outline:none}' +
    '.tsvgp.tsvgp-pfs{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483647!important;border-radius:0!important}';
  const CSS = `
  :host{-webkit-tap-highlight-color:transparent}
  .p{position:absolute;inset:0;color:#fff;font:14px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;user-select:none;-webkit-user-select:none;overflow:hidden}
  canvas.main{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:default}
  .zoomed canvas.main{cursor:grab}
  button{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;color:#fff;border-radius:50%;flex:none}
  button:focus-visible{outline:2px solid #fff8;outline-offset:2px}
  svg{width:24px;height:24px;display:block}
  .ctl{position:absolute;inset:0;opacity:0;visibility:hidden;transition:opacity .2s,visibility 0s .2s;pointer-events:none}
  .show .ctl{opacity:1;visibility:visible;transition:opacity .15s}
  .show .ctl .hit{pointer-events:auto}
  .scrim{position:absolute;inset:0;background:linear-gradient(#0006,transparent 12%,transparent 76%,#0009)}
  .narrow .scrim{background:#0008}
  .mid{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:clamp(18px,8vw,64px)}
  .mid button{width:56px;height:56px;background:#000a}
  .mid button svg{width:30px;height:30px}
  .mid [data-a=play]{width:72px;height:72px}
  .mid [data-a=play] svg{width:40px;height:40px}
  .wide .mid [data-a=back],.wide .mid [data-a=fwd]{display:none}
  .wide.playing .mid{display:none}
  .bottom{position:absolute;left:0;right:0;bottom:0;padding:0 12px 6px}
  .track{position:relative;height:28px;cursor:pointer;touch-action:none}
  .rail,.fill{position:absolute;left:0;top:12px;height:4px;border-radius:2px;transition:height .12s,top .12s}
  .rail{right:0;background:#ffffff40}
  .fill{background:#ff2d48}
  .track:hover .rail,.track:hover .fill,.drag .rail,.drag .fill{top:11px;height:6px}
  .tick{position:absolute;top:10px;width:3px;height:8px;margin-left:-1px;background:#000b;border-radius:1px}
  .knob{position:absolute;top:7px;width:14px;height:14px;margin-left:-7px;background:#ff2d48;border-radius:50%;transform:scale(.85);transition:transform .12s}
  .track:hover .knob,.drag .knob{transform:scale(1.15)}
  .tip{position:absolute;bottom:30px;transform:translateX(-50%);display:none;text-align:center;pointer-events:none}
  .tip canvas{display:block;border:2px solid #fff;border-radius:8px;background:#000}
  .tip span{display:inline-block;margin-top:5px;padding:2px 7px;background:#000c;border-radius:5px;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap}
  .row{display:flex;align-items:center;gap:2px;height:40px}
  .row button{width:40px;height:40px;border-radius:8px}
  .row button:hover{background:#ffffff1f}
  .time{font-variant-numeric:tabular-nums;font-size:13px;margin:0 8px;white-space:nowrap}
  .chap{opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1;font-size:13px}
  .chap:empty{visibility:hidden}
  .vol{display:flex;align-items:center}
  .vol input{width:0;opacity:0;transition:width .15s,opacity .15s;margin:0;accent-color:#fff;height:4px;cursor:pointer}
  .vol:hover input,.vol:focus-within input{width:72px;opacity:1;margin:0 6px 0 2px}
  [data-a=rate]{font-size:13px;font-weight:600;width:auto!important;padding:0 8px;border-radius:8px}
  .cc-on [data-a=cc]{box-shadow:inset 0 -3px 0 -1px #ff2d48}
  .narrow .wideonly,.wideonly.hidden,.row .hidden{display:none!important}
  .toast{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);display:none;flex-direction:column;align-items:stretch;gap:8px;width:min(340px,calc(100% - 24px));max-height:calc(100% - 24px);overflow:auto;box-sizing:border-box;background:#1c1c1ef5;border-radius:14px;padding:16px;font-size:14px;line-height:1.4;text-align:center;box-shadow:0 6px 24px #0008;pointer-events:auto;z-index:2}
  .toast.on{display:flex}
  .toast .t{font-weight:600;margin:0 18px 4px}
  .toast button{border-radius:10px;padding:10px 12px;font-size:13.5px;font-weight:600;background:#ffffff1f;justify-content:center;text-align:center}
  .toast button:hover{background:#ffffff33}
  .toast button.go{background:#fff;color:#000}
  .toast button.go:hover{background:#e8e8e8}
  .toast .bar{height:6px;border-radius:3px;background:#ffffff26;overflow:hidden;margin:6px 0 2px}
  .toast .bar i{display:block;height:100%;width:0;background:#fff;border-radius:3px;transition:width .25s}
  .toast .bar.ind i{width:35%;animation:tsvgp-ind 1.1s ease-in-out infinite}
  @keyframes tsvgp-ind{from{transform:translateX(-100%)}to{transform:translateX(290%)}}
  .toast .sub{font-size:12px;opacity:.7;font-variant-numeric:tabular-nums;min-height:1.4em}
  .toast button.x{position:absolute;top:6px;right:6px;background:none;opacity:.7;padding:6px 9px}
  .menu .note{padding:8px 14px;font-size:12.5px;opacity:.75;line-height:1.4;white-space:normal;max-width:300px}
  .wide .narrowonly{display:none!important}
  .cc{position:absolute;left:50%;bottom:var(--ccb,16px);transform:translateX(-50%);width:max-content;max-width:86%;text-align:center;pointer-events:none;font-size:var(--ccs,16px);transition:bottom .2s}
  .show .cc{--ccb:var(--ccb-show,80px)}
  .short.show .cc{display:none}
  .cc span{background:#000c;padding:2px 8px;border-radius:4px;line-height:1.55;box-decoration-break:clone;-webkit-box-decoration-break:clone}
  .ripple{position:absolute;top:0;bottom:0;width:34%;display:flex;align-items:center;justify-content:center;gap:8px;font-weight:600;font-size:13px;opacity:0;transition:opacity .35s;pointer-events:none;background:radial-gradient(circle at var(--rx) 50%,#ffffff26 0,#ffffff12 45%,transparent 70%)}
  .ripple.l{left:0;--rx:0%} .ripple.r{right:0;--rx:100%}
  .ripple.on{opacity:1;transition:none}
  .zoomtag{position:absolute;top:10px;left:10px;background:#000b;padding:4px 10px;border-radius:14px;font-size:12px;display:none;pointer-events:auto;cursor:pointer}
  .zoomed .zoomtag{display:block}
  .menu{position:absolute;right:12px;bottom:56px;background:#1c1c1ef5;border-radius:12px;min-width:250px;max-width:calc(100% - 24px);max-height:calc(100% - 72px);overflow:auto;box-shadow:0 10px 40px #000a;display:none;padding:6px 0;pointer-events:auto;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
  .menu.open{display:block}
  .narrow .menu{left:0;right:0;bottom:0;max-width:none;max-height:calc(100% - 8px);border-radius:16px 16px 0 0;padding:6px 0 14px}
  .narrow .menu:before{content:"";display:block;width:36px;height:4px;border-radius:2px;background:#fff5;margin:4px auto 6px}
  .menu .item{display:flex;align-items:center;gap:12px;width:100%;padding:0 14px;height:44px;border-radius:0;font-size:14px;text-align:left;justify-content:flex-start}
  .menu .item:hover{background:#ffffff14}
  .menu .item .k{flex:1}
  .menu .item .v{opacity:.7;font-size:13px}
  .menu .item svg{width:20px;height:20px;opacity:.8}
  .menu .head{font-weight:600;border-bottom:1px solid #ffffff1a;margin-bottom:4px}
  .menu .item .ck{width:20px;display:inline-flex}
  .menu .item:not(.on) .ck svg{visibility:hidden}
  .menu-bg{position:absolute;inset:0;display:none;pointer-events:auto}
  .menu-open .menu-bg{display:block}
  .narrow.menu-open .menu-bg{background:#0006}
  .notice{position:absolute;inset:0;display:none;align-items:center;justify-content:center;padding:24px;text-align:center;font-size:15px;line-height:1.5;white-space:pre-line;color:#ddd}
  .blocked .notice{display:flex} .blocked .ctl,.blocked .cc{display:none}
  .err{position:absolute;left:12px;top:12px;right:12px;color:#ff6b6b;font:13px ui-monospace,monospace;pointer-events:none}`;

  const MAX_DENSITY = 1.5; // canvas pixels per layout unit (before zoom), see draw()
  class Player {
    // files: { path → URL } (e.g. blob URLs from a .tsvg.zip); base: URL the relative paths resolve against;
    // controls: false draws frames only (posters, thumbnails)
    // web: true lets mode="web" documents run their JavaScript (needs web/tsvg-web.js). A script can do whatever this page
    // can, so allow it only for documents you trust, never on a page that opens other people's files. Off by default.
    constructor(host, { files = {}, base, onOptions, controls = true, web = false } = {}) {
      if (!document.getElementById('tsvgp-css')) { const st = document.createElement('style'); st.id = 'tsvgp-css'; st.textContent = HOST_CSS; document.head.appendChild(st); }
      this.host = host; this.allowWeb = web === true; this.web = null; this.blocked = ''; this.files = files; this.base = base || (typeof location !== 'undefined' ? location.href : ''); this.onOptions = onOptions;
      this.t = 0; this.rate = 1; this.playing = false; this.cc = true; this.layoutPref = 'auto'; this.volume = 1; this.muted = false; this.controls = controls;
      this.zoom = 1; this.panX = 0; this.panY = 0; this.images = {}; this.loadedFonts = new Set(); this.lines = [];
      this.el = document.createElement('div'); this.el.className = 'tsvgp'; this.el.tabIndex = 0;
      this.el.setAttribute('role', 'region'); this.el.setAttribute('aria-label', 'Video player');
      const sr = this.el.attachShadow({ mode: 'open' });
      sr.innerHTML = `<style>${CSS}</style><div class="p">
        <canvas class="main"></canvas>
        <div class="cc"></div>
        <div class="ripple l">${svg('back')}<span>10 s</span></div><div class="ripple r"><span>10 s</span>${svg('fwd')}</div>
        <div class="menu-bg"></div>
        <div class="ctl">
          <div class="scrim"></div>
          <div class="mid">
            <button class="hit" data-a="back" aria-label="Back 10 seconds">${svg('back')}</button>
            <button class="hit" data-a="play" aria-label="Play">${svg('play')}</button>
            <button class="hit" data-a="fwd" aria-label="Forward 10 seconds">${svg('fwd')}</button>
          </div>
          <div class="bottom hit">
            <div class="track" role="slider" aria-label="Seek" tabindex="0"><div class="rail"></div><div class="fill"></div><div class="ticks"></div><div class="knob"></div><div class="tip"><canvas></canvas><span></span></div></div>
            <div class="row">
              <button class="wideonly" data-a="play2" aria-label="Play">${svg('play')}</button>
              <div class="vol"><button data-a="mute" aria-label="Mute (m)">${svg('vol')}</button><input class="wideonly" type="range" min="0" max="1" step="0.05" value="1" aria-label="Volume"></div>
              <span class="time"></span><span class="chap"></span>
              <button class="hidden" data-a="voice" aria-label="Narration voice">${svg('mic')}</button>
              <button data-a="cc" aria-label="Captions (c)">${svg('cc')}</button>
              <button class="wideonly" data-a="rate" aria-label="Playback speed">1×</button>
              <button data-a="menu" aria-label="Settings">${svg('gear')}</button>
              <button data-a="fs" aria-label="Fullscreen (f)">${svg('full')}</button>
            </div>
          </div>
        </div>
        <div class="zoomtag" title="Reset zoom"></div>
        <div class="menu" role="menu"></div>
        <div class="toast" role="status"></div>
        <div class="notice" role="status"></div>
        <div class="err"></div>
      </div>`;
      host.appendChild(this.el);
      this.sr = sr; this.p = sr.querySelector('.p');
      this.q = (s) => sr.querySelector(s);
      this.canvas = this.q('canvas.main'); this.ctx = this.canvas.getContext('2d');
      if (!controls) { this.q('.ctl').remove(); this.q('.cc').remove(); this.q('.menu').remove(); }
      else this.wire();
      this.showControls(true);
      new ResizeObserver(() => this.draw()).observe(this.el);
    }

    url(path) { return this.files[path] || new URL(path, this.base).href; }
    // the document as timed for the current options (scene lengths may follow the narration's language)
    get tl() { return TSVG.forOptions(this.doc, this.opts); }
    async load(xml) {
      // imports / components: load the libraries (tsvg:<name> from jsr.io at this engine's version), flatten, serve their files
      if (TSVG.needsLibs(xml)) {
        // root.TSVG_FILES (dist/tsvg-libs.js): the built-in libraries bundled by URL, for pages that cannot fetch (claude.ai artifacts)
        const reg = root.TSVG_FILES || {};
        const o = { base: this.base, fetchText: async (u) => { if (typeof reg[u] === 'string') return reg[u]; const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); } };
        const libs = await TSVG.loadLibs(xml, o); const f = TSVG.flatten(xml, libs, o);
        if (f.errors.length) throw new Error(f.errors[0]);
        const blobOf = (e) => { const s = atob(e.b64); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return URL.createObjectURL(new Blob([b], { type: e.type })); };
        for (const [p, u] of Object.entries(f.files)) if (!this.files[p]) this.files[p] = reg[u] && reg[u].b64 ? blobOf(reg[u]) : u;
        xml = f.xml;
      }
      const doc = TSVG.parse(xml);
      // web mode: libraries load before the first frame; without permission the player says so instead of drawing half a video
      let web = null;
      if (doc.web && !this.allowWeb) this.block('This video needs web mode.\nIt contains JavaScript, and this page does not allow that.');
      else if (doc.web) {
        try { if (!root.TSVGWeb) throw new Error('web mode needs web/tsvg-web.js on this page'); web = await root.TSVGWeb.load(doc, { url: (p) => this.url(p) }); }
        catch (e) { if (!this.doc) this.block('This video could not start.\n' + e.message); throw e; } // a reload that fails keeps the last good video
        this.block('');
      } else this.block('');
      if (this.web) this.web.dispose(); this.web = web; this.dropSound();
      this.xml = xml; // the flattened document (saveWithVoice writes it back)
      this.doc = doc; this.opts = Object.assign(TSVG.defaults(doc), this.keepOpts(doc));
      for (const [id, a] of Object.entries(doc.assets)) {
        if (a.type === 'video') { // a <video> clip: an element the frame drives (seek when paused, play in sync when playing)
          if (!this.images[a.src]) this.images[a.src] = this.makeVideo(a.src);
          this.images[id] = this.images[a.src];
          if (a.poster && !this.images[a.poster]) { const im = new Image(); im.onload = () => this.draw(); im.src = this.url(a.poster); this.images[a.poster] = im; }
          continue;
        }
        if (a.type !== 'image') continue;
        if (!this.images[a.src]) { const im = new Image(); im.onload = () => this.draw(); im.src = this.url(a.src); this.images[a.src] = im; }
        this.images[id] = this.images[a.src];
      }
      this.syncLines();
      await Promise.race([this.loadFonts(), new Promise((r) => setTimeout(r, 3000))]);
      if (this.web) await this.web.prepare(this.doc, this.opts, this.layout());
      this.t = Math.min(this.t, this.tl.duration);
      this.buildTicks(); this.syncLines(); this.renderMenu(); this.draw();
      if (this.controls) { this.q('[data-a=voice]').classList.toggle('hidden', !this.lines.length); if (root.speechSynthesis && !this._vc) { this._vc = 1; speechSynthesis.addEventListener('voiceschanged', () => this.renderMenu()); } }
      if (this.playing) this.ensureAudio().then(() => this.syncAudio(true));
      return doc;
    }
    // show a message in place of the video ('' = show the video)
    block(msg) { this.blocked = msg; this.q('.notice').textContent = msg; this.p.classList.toggle('blocked', !!msg); if (msg && this.playing) this.pause(); }
    // one <video> element per clip node (two nodes may show the same file at different times)
    makeVideo(path) {
      const pl = this; const pool = new Map();
      const make = () => {
        const el = document.createElement('video');
        el.muted = true; el.playsInline = true; el.preload = 'auto'; el.setAttribute('playsinline', ''); el.src = this.url(path);
        el.addEventListener('seeked', () => { if (!pl.playing) pl.draw(); });
        el.addEventListener('loadeddata', () => pl.draw());
        const v = { el, used: 0 }; (pl.videos = pl.videos || []).push(v); return v;
      };
      return { frame(ct, rate, vol, n) {
        const key = n ? (n.line || 0) + '|' + n.a.start + '|' + n.a.rate : '';
        let v = pool.get(key); if (!v) { v = make(); pool.set(key, v); }
        const el = v.el; v.used = pl.drawId;
        if (pl.thumbing) return el.readyState >= 2 ? el : null; // scrub previews never seek the real clip
        el.muted = !(vol > 0) || pl.muted; el.volume = Math.min(1, Math.max(0, (vol || 0) * pl.volume)); el.playbackRate = (rate || 1) * pl.rate;
        const d = el.currentTime - ct;
        if (pl.playing) { if (el.paused) { el.currentTime = ct; el.play().catch(() => {}); } else if (Math.abs(d) > 0.3) el.currentTime = ct; }
        else { if (!el.paused) el.pause(); if (Math.abs(d) > 0.03 && !el.seeking) el.currentTime = ct; }
        return el.readyState >= 2 ? el : null;
      } };
    }
    // .tsvg.zip bytes (or a URL to .tsvg / .tsvg.zip)
    async loadPackage(bytes) {
      const files = await root.TSVGZip.read(bytes);
      for (const u of Object.values(this.files)) if (String(u).startsWith('blob:')) URL.revokeObjectURL(u);
      this.files = {}; this.images = {}; this.loadedFonts = new Set(); for (const v of this.videos || []) { v.el.pause(); v.el.removeAttribute('src'); } this.videos = []; if (this.clipEls) { for (const ce of this.clipEls.values()) ce.el.pause(); this.clipEls.clear(); }
      for (const [path, data] of files) if (path !== root.TSVGZip.MAIN) this.files[path] = URL.createObjectURL(new Blob([data], { type: mimeOf(path) }));
      const EV = 'voice/tiny-voca/'; // tsvg pack --embed-voice: tiny-voca's files inside the package
      if (this.files[EV + 'voice.js']) { Player.embeddedVoice = {}; for (const p of Object.keys(this.files)) if (p.startsWith(EV)) Player.embeddedVoice[p.slice(EV.length)] = this.files[p]; }
      return this.load(root.TSVGZip.text(files.get(root.TSVGZip.MAIN)));
    }
    async open(url) {
      const r = await fetch(url); if (!r.ok) throw new Error('fetch ' + url + ': ' + r.status);
      const b = new Uint8Array(await r.arrayBuffer());
      if (root.TSVGZip && root.TSVGZip.isZip(b)) return this.loadPackage(b);
      this.base = new URL(url, this.base).href; return this.load(new TextDecoder().decode(b));
    }
    async loadFonts() {
      if (typeof FontFace === 'undefined') return;
      await Promise.all(this.doc.fonts.map(async (f) => {
        const key = f.family + '|' + f.weight + '|' + f.style + '|' + f.src; if (this.loadedFonts.has(key)) return;
        try { const ff = new FontFace(f.family, 'url(' + JSON.stringify(this.url(f.src)) + ')', { weight: f.weight, style: f.style }); await ff.load(); document.fonts.add(ff); this.loadedFonts.add(key); }
        catch (e) { console.warn('font', f.family, e); }
      }));
    }
    keepOpts(doc) { const o = {}; if (this.opts) for (const op of doc.options) if (this.opts[op.id] && op.choices.some((c) => c.id === this.opts[op.id])) o[op.id] = this.opts[op.id]; return o; }

    // ── web mode sound ──
    // the script's sound(ac): made in the background once per run of the script, then one more clip on the bus "script"
    makeSound() {
      const run = this.web.key; if (this.soundRun === run) return;
      this.dropSound(); this.soundRun = run;
      const p = this.web.sound(); if (!p) return;
      const done = this.soundWait = p.then((s) => { if (this.soundRun !== run) return; this.soundUrl = URL.createObjectURL(s.blob); this.refreshClips(); },
        (e) => { if (this.soundRun !== run) return; console.error(e); this.soundErr = 'no sound: ' + e.message; if (!this.playing) this.draw(); })
        .then(() => { if (this.soundWait === done) this.soundWait = null; });
    }
    dropSound() { const u = this.soundUrl; this.soundRun = this.soundWait = this.soundUrl = null; this.soundErr = ''; if (u) { this.refreshClips(); URL.revokeObjectURL(u); } }
    refreshClips() { if (this.clipEls && this.doc) { this.buildClips(); this.applyMix(); this.syncAudio(true); } }
    // ── audio ──
    // One <audio> element per clip, routed through WebAudio bus gains (voice / music / sfx / custom) into a
    // master gain (the volume control). Speed belongs to the player, like any video: every element plays
    // at the player's rate, pitch preserved.
    async ensureAudio() {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!this.ac && AC) { this.ac = new AC(); this.master = this.ac.createGain(); this.master.connect(this.ac.destination); this.buses = {}; }
      if (this.ac && this.ac.state === 'suspended') await this.ac.resume().catch(() => {});
      this.buildClips(); this.applyMix();
    }
    bus(name) { if (!this.buses[name]) { const g = this.ac.createGain(); g.connect(this.master); this.buses[name] = g; } return this.buses[name]; }
    buildClips() {
      const want = new Map();
      for (const c of TSVG.audioPlan(this.doc, this.opts).clips) { const path = TSVG.assetPath(this.doc, c.src); if (path) want.set(c.bus + '|' + path + '|' + c.start, Object.assign({}, c, { path })); }
      if (this.soundUrl) want.set('script|' + this.soundUrl, { bus: 'script', src: this.soundUrl, path: this.soundUrl, start: 0, vol: 1 });
      this.clipEls = this.clipEls || new Map();
      for (const [k, ce] of this.clipEls) if (!want.has(k)) { ce.el.pause(); if (ce.clip.bus === 'script') ce.el.removeAttribute('src'); this.clipEls.delete(k); } // the script's clip can be large: let go of it
      for (const [k, c] of want) {
        if (this.clipEls.has(k)) continue;
        const url = this.url(c.path); const el = new Audio();
        el.preload = 'auto'; el.loop = !!c.loop; el.preservesPitch = el.mozPreservesPitch = el.webkitPreservesPitch = true;
        const u = new URL(url, location.href); // file:// media is cross-origin to WebAudio (it would play silent): use element volume
        const local = /^(blob|data):/.test(url) || (u.protocol !== 'file:' && u.origin === location.origin);
        el.src = url;
        const ce = { el, clip: c, gain: null };
        // cross-origin media without CORS would play silent through WebAudio: keep those on element volume
        if (this.ac && local) { try { const src = this.ac.createMediaElementSource(el); const g = this.ac.createGain(); g.gain.value = c.vol == null ? 1 : c.vol; src.connect(g); g.connect(this.bus(c.bus)); ce.gain = g; } catch (e) {} }
        el.addEventListener('loadedmetadata', () => this.syncLines());
        // when the duration is unknown (streams, servers without ranges), 'ended' tells us where the clip stops
        el.addEventListener('ended', () => { if (!c.loop) ce.endedAt = c.start + el.currentTime; });
        this.clipEls.set(k, ce);
      }
    }
    applyMix() {
      const out = this.muted ? 0 : this.volume;
      if (this.master) this.master.gain.setTargetAtTime(out, this.ac.currentTime, 0.03);
      if (!this.clipEls) return;
      const mix = (this.doc && this.doc.mixes[this.opts.mix]) || {};
      const gainOf = (b) => (mix[b] == null ? 1 : mix[b]);
      this.duckK = null; // re-apply ducking on the next sync
      if (this.ac) for (const b in this.buses) this.buses[b].gain.setTargetAtTime(gainOf(b), this.ac.currentTime, 0.05);
      for (const ce of this.clipEls.values()) if (!ce.gain) ce.el.volume = Math.min(1, Math.max(0, (ce.clip.vol == null ? 1 : ce.clip.vol) * gainOf(ce.clip.bus) * out));
    }
    // keep every element where the timeline says it should be; called each frame while playing
    syncAudio(force) {
      if (!this.clipEls) return;
      // ducking: the music bus dips while a line is spoken (mix duck=…)
      const mix = (this.doc && this.doc.mixes[this.opts.mix]) || {};
      if (mix.duck != null) {
        if (!this.duckLines || this.duckKey !== JSON.stringify(this.opts)) { this.duckLines = TSVG.sayLines(this.doc, this.opts); this.duckKey = JSON.stringify(this.opts); }
        const k = TSVG.duckAt(this.doc, this.opts, this.t, this.duckLines);
        if (this.duckK == null || Math.abs(k - this.duckK) > 0.01) { this.duckK = k; const g = (mix.music == null ? 1 : mix.music) * k; if (this.ac && this.buses.music) this.buses.music.gain.setTargetAtTime(g, this.ac.currentTime, 0.04); for (const ce of this.clipEls.values()) if (!ce.gain && ce.clip.bus === 'music') ce.el.volume = Math.min(1, Math.max(0, (ce.clip.vol == null ? 1 : ce.clip.vol) * g * (this.muted ? 0 : this.volume))); }
      }
      for (const ce of this.clipEls.values()) {
        const el = ce.el, c = ce.clip, d = el.duration, known = isFinite(d) && d > 0;
        let local = this.t - c.start; if (c.loop && known && local >= 0) local %= d;
        const active = this.playing && local >= 0 && (c.loop || (known ? local < d - 0.02 : !(ce.endedAt != null && this.t >= ce.endedAt - 0.02)));
        if (!active) { if (!el.paused) el.pause(); continue; }
        if (el.playbackRate !== this.rate) el.playbackRate = this.rate;
        if (el.paused) { try { el.currentTime = local; } catch (e) {} el.play().catch(() => {}); }
        else if (force || Math.abs(el.currentTime - local) > 0.2) el.currentTime = local;
      }
    }
    stopAudio() { this.syncAudio(); if (root.speechSynthesis) speechSynthesis.cancel(); }
    // spoken lines without a baked clip use on-device TTS when a voice exists for the language
    ttsCross(prev, now) {
      if (!root.speechSynthesis || this.muted || this.ttsVoice === 'off') return;
      const mix = this.doc.mixes[this.opts.mix]; if (mix && mix.voice === 0) return;
      for (const l of this.lines) if (!l.clip && prev < l.start && l.start <= now) {
        const vs = speechSynthesis.getVoices(); const v = vs.find((v) => v.voiceURI === this.ttsVoice) || vs.find((v) => v.lang.toLowerCase().startsWith(l.lang)); if (!v) continue;
        const u = new SpeechSynthesisUtterance(l.text); u.voice = v; u.lang = v.lang; u.rate = this.rate; u.volume = this.volume; speechSynthesis.speak(u);
      }
    }
    // ── voice: browser speech voices, or generate clips in this browser (Kokoro / tiny-voca) for every spoken line ──
    voiceRow() {
      const lang = this.opts.lang || 'en', g = this.gen;
      const vs = root.speechSynthesis ? speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang)) : [];
      const made = this.lines.length && this.lines.every((l) => l.clip);
      if (this._dl == null) { this._dl = 0; canDownload().then((ok) => { this._dl = ok; this.renderMenu(); }); } // Kokoro only where it can download
      const choices = Object.entries(VOICE_ENGINES).filter(([id]) => id !== 'kokoro' || this._dl === true).map(([id, e]) => ({ id: 'gen:' + id, label: (made && this.genEngine === id ? 'Made with ' : 'Generate with ') + e.label }))
        .concat(vs.slice(0, 12).map((v) => ({ id: v.voiceURI, label: 'Browser: ' + v.name })), made ? [] : [{ id: 'off', label: 'Captions only (no voice)' }], made && this.genEngine ? [{ id: 'save', label: 'Save video with this voice (.tsvg.zip)' }] : []);
      const cur = g ? g.msg : made ? (this.genEngine ? VOICE_ENGINES[this.genEngine].label.split(' ')[0] : 'Recorded') : this.ttsVoice === 'off' ? 'Captions only' : (vs.find((v) => v.voiceURI === this.ttsVoice) || vs[0] || { name: 'None' }).name;
      const note = g ? g.msg : this.genErr ? this.genErr : made ? 'Every line has a voice clip.' : vs.length ? 'Lines without a clip are read by your browser\'s voice. Generate makes natural voice clips in this browser (nothing is uploaded).' : 'Your browser has no voice for this language. Generate makes voice clips in this browser (nothing is uploaded).';
      return { id: '__voice', label: 'Voice', cur, note, choices, val: made && this.genEngine ? 'gen:' + this.genEngine : this.ttsVoice || (vs[0] && vs[0].voiceURI) };
    }
    // speak every line of the current language with engine (kokoro | voca); clips become blob URLs, <voices> entries
    // join the document (scene timing follows them). Returns { 'key|lang': { src, dur, hash, engine } } (what tsvg bake writes).
    async generateVoices(name) {
      const eng = VOICE_ENGINES[name]; if (!eng || this.gen) return;
      const lang = this.opts.lang || 'en', ENGINE = name + ':' + eng.voice, set = (msg, frac, sub) => { this.gen = { msg: msg + (frac != null ? ' ' + Math.round(frac * 100) + '%' : '') }; this.renderMenu(); if (this._toast === 'gen') this.progress(msg, frac, sub); };
      this.genErr = null;
      try {
        set('Getting the voice ready…', null, 'First time only; your browser keeps it after that.');
        const mb = (n) => (n / 1048576).toFixed(n < 10485760 ? 1 : 0);
        const speak = (Player.speakers[name] = Player.speakers[name] || eng.load((a, b, msg) => (msg ? set(msg, null, 'First time only; your browser keeps it after that.') : set('Downloading the voice…', a / b, mb(a) + ' of ' + mb(b) + ' MB · first time only'))));
        const fn = await speak.catch((e) => { delete Player.speakers[name]; throw e; });
        // caption chunks of one sentence ("b3.0", "b3.1"… with no full stop between them) are voiced together and cut
        // apart afterwards, so the voice keeps one intonation instead of ending every chunk like a sentence
        const lines = this.lines.slice(), out = {}, t0 = performance.now(), groups = [];
        for (const l of lines) {
          const g = groups[groups.length - 1], beat = (k) => k.replace(/\.\d+$/, '');
          if (fn.joined && g && beat(g[0].key) === beat(l.key) && /\.\d+$/.test(l.key) && !/[.!?…]["')\]]?$/.test(g[g.length - 1].speak.trim())) g.push(l); else groups.push([l]);
        }
        let i = 0;
        for (const g of groups) {
          const el = (performance.now() - t0) / 1000, left = i ? Math.ceil((el / i) * (lines.length - i)) : 0;
          set('Making the voice…', i / lines.length, `Line ${i + 1} of ${lines.length}` + (left ? ` · about ${left < 60 ? left + ' s' : Math.ceil(left / 60) + ' min'} left` : ''));
          const whole = g.map((l) => l.speak.trim()).join(' ');
          const hashes = await Promise.all(g.map(async (l, k) => (await sha1(name + '|' + eng.voice + '|' + (g.length > 1 ? whole + '#' + k : l.speak))).slice(0, 10))); // single lines: same hash as tsvg bake
          const paths = hashes.map((h) => 'tts/' + h + '.wav');
          if (paths.some((p) => !Player.clipDur[p] || !this.files[p])) {
            const rs = g.length > 1 ? await fn.joined(g.map((l) => l.speak.trim())) : [await fn(g[0].speak)];
            rs.forEach((r, k) => { this.files[paths[k]] = URL.createObjectURL(wavBlob(r.samples, r.rate)); Player.clipDur[paths[k]] = r.samples.length / r.rate; });
          }
          g.forEach((l, k) => { out[l.key + '|' + lang] = this.doc.voices[l.key + '|' + lang] = { src: paths[k], dur: Player.clipDur[paths[k]], hash: hashes[k], engine: ENGINE }; });
          i += g.length;
        }
        if (this.doc.views) this.doc.views.clear(); // re-time scenes to the new clips
        this.genEngine = name; this.gen = null;
        this.t = Math.min(this.t, this.tl.duration); this.buildTicks(); this.syncLines(); if (this.ac) { this.buildClips(); this.syncAudio(true); }
        this.renderMenu(); this.draw(); return out;
      } catch (e) {
        this.gen = null;
        // engines word a blocked download a dozen ways: ask the page instead (claude.ai artifacts refuse every fetch)
        const blocked = name !== 'voca' && !(await canDownload());
        this.genErr = blocked ? 'This page can\'t download the ' + eng.label.split(' (')[0] + ' voice (claude.ai artifacts block it). Try Quick voice instead.' : 'Voice: ' + (e && e.message || e);
        this.renderMenu(); throw e;
      }
    }
    // the video as a .tsvg.zip with the voice clips made in this browser: main.tsvg gets a <voices> block (as tsvg bake
    // writes it) and every file it uses rides along. Returns the bytes; downloads them unless download === false.
    async saveWithVoice({ download = true, name } = {}) {
      const vs = Object.entries(this.doc.voices).sort();
      const block = '<voices>\n' + vs.map(([k, v]) => { const i = k.lastIndexOf('|'); return `    <voice say="${esc(k.slice(0, i))}" lang="${esc(k.slice(i + 1))}" src="${esc(v.src)}" dur="${(+v.dur).toFixed(2)}" hash="${esc(v.hash || '')}" engine="${esc(v.engine || '')}"/>`; }).join('\n') + '\n  </voices>';
      let xml = this.xml.replace(/<voices\b[\s\S]*?<\/voices>|<voices\s*\/>/, () => block);
      if (xml === this.xml && !/<voices\b/.test(xml)) xml = xml.replace(/\n?<\/tsvg>\s*$/, () => '\n  ' + block + '\n</tsvg>\n');
      const paths = new Set(Object.keys(this.files).filter((p) => p !== 'index.html' && !p.startsWith('voice/tiny-voca/'))); // the old index.html would play the voiceless copy; an embedded voice is done once every line has a clip
      for (const m of xml.matchAll(/\b(?:src|poster)="([^"]+)"/g)) if (!/^(?:[a-z][\w+.-]*:|#|\/\/)/i.test(m[1]) && !m[1].includes('..')) paths.add(m[1]);
      const entries = [{ path: root.TSVGZip.MAIN, data: xml }];
      await Promise.all([...paths].map(async (p) => {
        const u = this.files[p] || new URL(p, this.base || location.href).href;
        try { const r = await fetch(u); if (r.ok) entries.push({ path: p, data: new Uint8Array(await r.arrayBuffer()) }); } catch (e) { /* a file this page can't reach: left out */ }
      }));
      const bytes = root.TSVGZip.write(entries);
      if (download && typeof document !== 'undefined') {
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }));
        a.download = name || ((this.doc.title || 'video').replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '') || 'video') + '.tsvg.zip';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      }
      return bytes;
    }
    // first play of a video with lines that have no clip: a centred card to pick the voice before it starts
    voicePrompt() {
      // tiny-voca is the one engine that runs everywhere (claude.ai artifacts too); Kokoro stays in the Voice menu where it can download
      const captions = () => { this.ttsVoice = 'off'; this.toast(); this.play(); };
      this.toast('This video has narration. Pick a voice:', [
        ['go', Player.embeddedVoice ? 'Voice · tiny-voca (in this video)' : 'Voice · tiny-voca (~32 MB, once)', () => this.makeVoice('voca')],
        ['', 'Captions only', captions],
      ], 0, captions);
    }
    async makeVoice(name) {
      this._toast = 'gen'; this.toast(null); this.progress('Getting the voice ready…', null);
      const go = () => { this.toast(); this.play(); };
      try { await this.generateVoices(name); this._toast = null; this.toast(); this.play(); }
      catch (e) { this._toast = null; this.toast(this.genErr || String(e), [['go', 'Play with captions', go], ['', 'Choose voice', () => { this.toast(); this.openMenu('__voice'); }]], 0, go); }
    }
    // progress card: text, a bar (frac 0–1, or null = still working) and a small line under it
    progress(text, frac, sub) {
      const el = this.q('.toast');
      if (!el.querySelector('.bar')) this.toast(text, []), el.querySelector('.t').insertAdjacentHTML('afterend', '<div class="bar"><i></i></div><span class="sub"></span>');
      el.querySelector('.t').textContent = text; el.querySelector('.sub').textContent = sub || '';
      el.querySelector('.bar').classList.toggle('ind', frac == null); el.querySelector('.bar i').style.width = frac == null ? '' : Math.round(frac * 100) + '%';
    }
    // toast(text, [[cls, label, fn]…], hideAfterMs, onClose): a card in the middle of the player; toast() hides it
    toast(text, buttons, ms, onClose) {
      const el = this.q('.toast'); clearTimeout(this._toastT);
      if (text == null) { el.classList.remove('on'); return; }
      if (buttons !== undefined || !el.classList.contains('on')) {
        el.innerHTML = `<span class="t"></span>` + (buttons || []).map((b, i) => `<button class="${b[0]}" data-i="${i}">${esc(b[1])}</button>`).join('') + (ms ? '' : `<button class="x" data-i="x" aria-label="Dismiss">✕</button>`);
        el.onclick = (e) => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; if (b.dataset.i === 'x') return onClose ? onClose() : this.toast(); buttons[+b.dataset.i][2](); };
        el.onpointerdown = (e) => e.stopPropagation();
      }
      el.querySelector('.t').textContent = text; el.classList.add('on');
      if (ms) this._toastT = setTimeout(() => el.classList.remove('on'), ms);
    }
    setVolume(v) { this.volume = Math.min(1, Math.max(0, v)); if (this.volume > 0) this.muted = false; this.applyMix(); this.ui(); }
    toggleMute() { this.muted = !this.muted; if (!this.muted && this.volume === 0) this.volume = 0.5; this.applyMix(); this.ui(); }

    // ── transport ──
    async play() {
      if (this.blocked) return;
      if (this.controls && !this._asked && this.lines.some((l) => !l.clip)) { this._asked = true; return this.voicePrompt(); }
      if (this.t >= this.tl.duration - 0.05) this.t = 0;
      this.playing = true; this.p.classList.add('playing'); await this.ensureAudio();
      if (this.soundWait) { // the script's sound is not ready yet: start both together
        const id = this.playId = (this.playId || 0) + 1; this.toast('Preparing the sound…', []); await this.soundWait; this.toast();
        if (!this.playing || id !== this.playId) return;
      }
      this.clock = performance.now(); this.syncAudio(true); this.loop(); this.ui(); this.showControls(false);
    }
    pause() { this.playing = false; this.p.classList.remove('playing'); this.stopAudio(); this.ui(); this.showControls(true); }
    toggle() { this.playing ? this.pause() : this.play(); }
    seek(t) { this.t = Math.min(this.tl.duration, Math.max(0, t)); if (this.playing) { this.clock = performance.now(); this.syncAudio(true); } this.draw(); }
    setRate(r) { this.rate = +r; this.syncAudio(true); this.ui(); }
    loop() {
      if (!this.playing) return;
      const now = performance.now(); const prev = this.t;
      this.t += ((now - this.clock) / 1000) * this.rate; this.clock = now;
      this.ttsCross(prev, this.t); this.syncAudio();
      if (this.t >= this.tl.duration) { this.t = this.tl.duration; this.draw(); return this.pause(); }
      this.draw(); requestAnimationFrame(() => this.loop());
    }

    layout() {
      const L = this.doc.layouts; const want = this.layoutPref;
      if (want !== 'auto') return L.find((l) => l.id === want) || L[0];
      const r = this.el.clientWidth / Math.max(1, this.el.clientHeight);
      return L.slice().sort((a, b) => Math.abs(Math.log(a.w / a.h / r)) - Math.abs(Math.log(b.w / b.h / r)))[0];
    }
    syncLines() {
      this.lines = TSVG.sayLines(this.doc, this.opts);
      for (const l of this.lines) { const ce = l.clip && this.clipEls && [...this.clipEls.values()].find((x) => x.clip.path === TSVG.assetPath(this.doc, l.clip)); if (ce && isFinite(ce.el.duration)) l.dur = ce.el.duration + 0.3; }
    }

    draw() {
      if (!this.doc) return;
      const W = this.el.clientWidth, H = this.el.clientHeight; const L = this.layout(); const ctx = this.ctx;
      // web mode: while the script loads its textures and models the last picture stays, then this draws again
      const wait = this.web && !this.blocked && this.web.prepare(this.doc, this.opts, L);
      if (this.web && !this.blocked && !wait) this.makeSound();
      if (wait) { if (this.waiting !== wait) { this.waiting = wait; wait.then(() => { if (this.waiting === wait) { this.waiting = null; this.draw(); } }); } return; }
      // never more than MAX_DENSITY canvas pixels per layout unit: a 1920-wide video on a 3456-pixel Retina screen
      // would paint 3.2× the pixels the document has, for no visible gain (and every frame pays for them)
      const fitK = Math.min(W / L.w, H / L.h) || 1;
      const dpr = Math.max(1, Math.min(root.devicePixelRatio || 1, (MAX_DENSITY * Math.max(1, this.zoom)) / fitK));
      if (this.canvas.width !== Math.round(W * dpr) || this.canvas.height !== Math.round(H * dpr)) { this.canvas.width = Math.round(W * dpr); this.canvas.height = Math.round(H * dpr); }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      if (this.blocked) return;
      const s = Math.min(W / L.w, H / L.h) * dpr * this.zoom;
      const ox = (W * dpr - L.w * s) / 2 + this.panX * dpr, oy = (H * dpr - L.h * s) / 2 + this.panY * dpr;
      ctx.setTransform(s, 0, 0, s, ox, oy);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, L.w, L.h); ctx.clip();
      this.drawId = (this.drawId || 0) + 1;
      try { const fr = TSVG.renderFrame(ctx, this.doc, this.t, this.opts, L, this.images, this.web); this.shown = fr && fr.texts ? fr.texts.join('').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '') : ''; this.err = null; } catch (e) { this.err = e; console.error(e); }
      for (const v of this.videos || []) if (v.used !== this.drawId && !v.el.paused) v.el.pause(); // clips off screen stop
      ctx.restore();
      this.q('.err').textContent = this.err ? 'render error: ' + this.err.message : this.soundErr || '';
      const narrow = W < 600;
      this.p.classList.toggle('narrow', narrow); this.p.classList.toggle('wide', !narrow); this.p.classList.toggle('short', H < 340);
      this.p.style.setProperty('--ccs', Math.max(12, Math.min(22, W * 0.024)) + 'px');
      this.p.style.setProperty('--ccb-show', (narrow ? 84 : 78) + 'px');
      this.p.classList.toggle('zoomed', this.zoom > 1.01);
      this.ui();
    }
    thumb(t) {
      const c = this.q('.tip canvas'); const L = this.layout(); const w = L.w > L.h ? 176 : 96; const h = Math.round((w * L.h) / L.w);
      c.width = w * 2; c.height = h * 2; c.style.width = w + 'px'; c.style.height = h + 'px';
      const ctx = c.getContext('2d'); ctx.setTransform((w * 2) / L.w, 0, 0, (w * 2) / L.w, 0, 0);
      this.thumbing = true; try { TSVG.renderFrame(ctx, this.doc, t, this.opts, L, this.images, this.web); } catch (e) {} this.thumbing = false;
    }

    ui() {
      if (!this.doc || !this.controls) return;
      const d = this.tl.duration, k = d ? this.t / d : 0, ended = !this.playing && this.t >= d - 0.05;
      this.q('.fill').style.width = k * 100 + '%'; this.q('.knob').style.left = k * 100 + '%';
      this.q('.track').setAttribute('aria-valuenow', Math.round(this.t)); this.q('.track').setAttribute('aria-valuemax', Math.round(d));
      this.q('.time').textContent = fmtT(this.t) + ' / ' + fmtT(d);
      const icon = this.playing ? 'pause' : ended ? 'replay' : 'play'; const label = this.playing ? 'Pause' : ended ? 'Replay' : 'Play';
      for (const b of this.sr.querySelectorAll('[data-a=play],[data-a=play2]')) { if (b.dataset.icon !== icon) { b.innerHTML = svg(icon); b.dataset.icon = icon; } b.setAttribute('aria-label', label); b.dataset.state = this.playing ? 'playing' : 'paused'; }
      this.q('[data-a=rate]').textContent = (this.rate === 1 ? '1' : String(this.rate)) + '×';
      this.p.classList.toggle('cc-on', this.cc);
      const vi = this.muted || this.volume === 0 ? 'mute' : this.volume < 0.5 ? 'volLow' : 'vol';
      const mb = this.q('[data-a=mute]'); if (mb.dataset.icon !== vi) { mb.innerHTML = svg(vi); mb.dataset.icon = vi; }
      mb.setAttribute('aria-label', this.muted ? 'Unmute (m)' : 'Mute (m)');
      const vr = this.q('.vol input'); if (this.sr.activeElement !== vr) vr.value = this.muted ? 0 : this.volume;
      const fsOn = !!(document.fullscreenElement || document.webkitFullscreenElement) || this.el.classList.contains('tsvgp-pfs');
      const fb = this.q('[data-a=fs]'); const fi = fsOn ? 'exitFull' : 'full'; if (fb.dataset.icon !== fi) { fb.innerHTML = svg(fi); fb.dataset.icon = fi; }
      const ch = this.tl.chapters.filter((c) => c.t <= this.t + 1e-6).pop();
      this.q('.chap').textContent = ch ? '· ' + this.str(ch.label) : '';
      const line = this.cc && this.lines.find((l) => this.t >= l.start && this.t < l.start + l.dur);
      const cc = this.q('.cc'); const want = line && !this.burned(line.text) ? line.text : '';
      if (cc.dataset.text !== want) { cc.dataset.text = want; cc.innerHTML = want ? '<span></span>' : ''; if (want) cc.firstChild.textContent = want; }
      this.q('.zoomtag').textContent = 'Zoom ' + this.zoom.toFixed(1) + '× · tap to reset';
    }
    // the frame already draws this line (captions burned in by the document): the CC box would cover it
    burned(text) {
      const words = String(text).toLowerCase().split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}]+/gu, '')).filter(Boolean);
      if (words.length < 3 || !this.shown) return false;
      return this.shown.includes(words.slice(0, 5).join(''));
    }
    str(v) { return v && v[0] === '@' ? TSVG.value(v, TSVG.makeEnv(this.doc, this.opts, this.doc.layouts[0], 0), this.doc) : v; }

    // controls overlay: shown while paused; while playing, shown on demand and hidden after a few seconds
    showControls(on) {
      if (!this.controls) return;
      clearTimeout(this._hide);
      const keep = !this.playing || this.p.classList.contains('menu-open') || this._dragging;
      if (on || keep) {
        this.p.classList.add('show');
        if (this.playing && !keep) this._hide = setTimeout(() => this.showControls(false), 3000);
      } else this.p.classList.remove('show');
    }

    buildTicks() { if (this.controls) this.q('.ticks').innerHTML = this.tl.chapters.filter((c) => c.t > 0).map((c) => `<div class="tick" style="left:${(c.t / this.tl.duration) * 100}%"></div>`).join(''); }

    // settings menu: a list of rows (Speed ›, Captions, each document option ›, Layout ›), each opening a submenu
    menuRows() {
      const rows = [{ id: '__rate', label: 'Playback speed', cur: this.rate === 1 ? 'Normal' : this.rate + '×', choices: SPEEDS.map((r) => ({ id: String(r), label: r === 1 ? 'Normal' : r + '×' })), val: String(this.rate) },
        { id: '__cc', label: 'Captions', cur: this.cc ? 'On' : 'Off', choices: [{ id: 'on', label: 'On' }, { id: 'off', label: 'Off' }], val: this.cc ? 'on' : 'off' }];
      for (const o of this.doc.options) { const c = o.choices.find((x) => x.id === this.opts[o.id]); rows.push({ id: o.id, label: this.str(o.label), cur: c ? this.str(c.label) : this.opts[o.id], choices: o.choices.map((x) => ({ id: x.id, label: this.str(x.label) })), val: this.opts[o.id] }); }
      // chapters (0.10): jump to any chapter from the menu
      const chs = this.tl.chapters; if (chs.length > 1) { const cur = chs.filter((c) => c.t <= this.t + 1e-6).pop(); rows.unshift({ id: '__chapter', label: 'Chapters', cur: cur ? this.str(cur.label) : '', choices: chs.map((c, i) => ({ id: String(i), label: fmtT(c.t) + '  ' + this.str(c.label) })), val: cur ? String(chs.indexOf(cur)) : '' }); }
      if (this.lines.length) rows.push(this.voiceRow());
      if (this.doc.layouts.length > 1) rows.push({ id: '__layout', label: 'Layout', cur: this.layoutPref === 'auto' ? 'Auto' : this.layoutPref, choices: [{ id: 'auto', label: 'Auto (fit screen)' }].concat(this.doc.layouts.map((l) => ({ id: l.id, label: l.id + ' · ' + l.w + '×' + l.h }))), val: this.layoutPref });
      return rows;
    }
    renderMenu() {
      if (!this.controls || !this.doc) return;
      const m = this.q('.menu'); const rows = this.menuRows(); const sub = this.menuSub && rows.find((r) => r.id === this.menuSub);
      if (!sub) m.innerHTML = rows.map((r) => `<button class="item" role="menuitem" data-row="${esc(r.id)}"><span class="k">${esc(r.label)}</span><span class="v">${esc(r.cur)}</span>${svg('chevron')}</button>`).join('');
      else m.innerHTML = `<button class="item head" data-back="1">${svg('left')}<span class="k">${esc(sub.label)}</span></button>` +
        (sub.note ? `<div class="note">${esc(sub.note)}</div>` : '') + sub.choices.map((c) => `<button class="item${c.id === sub.val ? ' on' : ''}" role="menuitemradio" aria-checked="${c.id === sub.val}" data-g="${esc(sub.id)}" data-c="${esc(c.id)}"><span class="ck">${svg('check')}</span><span class="k">${esc(c.label)}</span></button>`).join('');
    }
    openMenu(sub) { this.menuSub = sub || null; this.menuDirect = !!sub; this.renderMenu(); this.q('.menu').classList.add('open'); this.p.classList.add('menu-open'); this.showControls(true); }
    closeMenu() { this.q('.menu').classList.remove('open'); this.p.classList.remove('menu-open'); this.menuSub = null; this.showControls(true); }
    setOption(g, c) {
      if (g === '__layout') { this.layoutPref = c; this.zoom = 1; this.panX = this.panY = 0; }
      else if (g === '__rate') { this.setRate(+c); }
      else if (g === '__cc') { this.cc = c === 'on'; }
      else if (g === '__voice') { if (c.startsWith('gen:')) { this.generateVoices(c.slice(4)).catch(() => {}); return; } if (c === 'save') { this.saveWithVoice().catch((e) => this.toast('Save: ' + (e && e.message || e), [], 4000)); return; } this.ttsVoice = c; }
      else if (g === '__chapter') { const ch = this.tl.chapters[+c]; if (ch) this.seek(ch.t); }
      else { this.opts[g] = c; this.t = Math.min(this.t, this.tl.duration); this.buildTicks(); this.syncLines(); if (g === 'mix') this.applyMix(); if (this.playing) this.ensureAudio().then(() => this.syncAudio(true)); }
      if (this.onOptions) this.onOptions(this.opts);
      this.renderMenu(); this.draw();
    }
    // zoom keeping the point (mx, my) — relative to the player centre — fixed on screen
    zoomAt(z, mx = 0, my = 0) {
      z = Math.min(12, Math.max(1, z)); const k = z / this.zoom;
      this.panX = mx - (mx - this.panX) * k; this.panY = my - (my - this.panY) * k; this.zoom = z;
      if (z === 1) this.panX = this.panY = 0; this.draw();
    }
    ripple(side) { const f = this.q('.ripple.' + side); f.classList.add('on'); clearTimeout(f._t); f._t = setTimeout(() => f.classList.remove('on'), 500); }
    fullscreen() {
      const doc = document, el = this.el;
      if (doc.fullscreenElement || doc.webkitFullscreenElement) return (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
      if (el.classList.contains('tsvgp-pfs')) { el.classList.remove('tsvgp-pfs'); return this.draw(); }
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) { const r = req.call(el); if (r && r.catch) r.catch(() => { el.classList.add('tsvgp-pfs'); this.draw(); }); }
      else { el.classList.add('tsvgp-pfs'); this.draw(); } // iPhone Safari: no element fullscreen, fill the viewport instead
    }

    wire() {
      const act = {
        play: () => this.toggle(), play2: () => this.toggle(),
        back: () => { this.seek(this.t - 10); this.ripple('l'); }, fwd: () => { this.seek(this.t + 10); this.ripple('r'); },
        cc: () => { this.cc = !this.cc; this.renderMenu(); this.ui(); },
        rate: () => this.openMenu('__rate'), voice: () => this.openMenu('__voice'), menu: () => (this.p.classList.contains('menu-open') ? this.closeMenu() : this.openMenu()),
        fs: () => this.fullscreen(), mute: () => this.toggleMute(),
      };
      this.sr.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); act[b.dataset.a](); this.showControls(true); }));
      const vr = this.q('.vol input');
      vr.addEventListener('input', (e) => { e.stopPropagation(); this.setVolume(+vr.value); this.showControls(true); });
      vr.addEventListener('pointerdown', (e) => e.stopPropagation());
      // menu
      const menu = this.q('.menu');
      menu.addEventListener('click', (e) => {
        e.stopPropagation(); const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.back) { this.menuSub = null; this.renderMenu(); }
        else if (b.dataset.row) { this.menuSub = b.dataset.row; this.menuDirect = false; this.renderMenu(); }
        else if (b.dataset.g) { this.setOption(b.dataset.g, b.dataset.c); if (b.dataset.c.startsWith('gen:')) return; this.menuSub = null; this.renderMenu(); if (this.menuDirect || this.p.classList.contains('narrow')) this.closeMenu(); }
      });
      this.q('.menu-bg').addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.closeMenu(); });
      // scrubber: drag (mouse or touch) with a live preview frame; hover previews too
      const track = this.q('.track'); const tip = this.q('.tip');
      const at = (e) => { const r = track.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * this.tl.duration; };
      const preview = (t) => {
        const r = track.getBoundingClientRect(); tip.style.display = 'block'; this.thumb(t);
        const half = (tip.offsetWidth || 180) / 2; tip.style.left = Math.min(r.width - half, Math.max(half, (t / this.tl.duration) * r.width)) + 'px';
        const ch = this.tl.chapters.filter((c) => c.t <= t).pop(); tip.querySelector('span').textContent = fmtT(t) + (ch ? ' · ' + this.str(ch.label) : '');
      };
      track.addEventListener('pointerdown', (e) => { e.stopPropagation(); this._dragging = true; this.p.classList.add('drag'); track.setPointerCapture(e.pointerId); this.seek(at(e)); preview(at(e)); this.showControls(true); });
      track.addEventListener('pointermove', (e) => { const t = at(e); if (this._dragging) this.seek(t); if (this._dragging || e.pointerType === 'mouse') preview(t); });
      const end = () => { if (!this._dragging) return; this._dragging = false; this.p.classList.remove('drag'); tip.style.display = 'none'; this.showControls(true); };
      track.addEventListener('pointerup', end); track.addEventListener('pointercancel', end);
      track.addEventListener('pointerleave', () => { if (!this._dragging) tip.style.display = 'none'; });
      track.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); this.seek(this.t + (e.key === 'ArrowLeft' ? -5 : 5)); } });
      // the video surface. Touch: tap shows/hides the controls, double-tap a side skips 10 s.
      // Mouse: click plays/pauses, double-click toggles fullscreen, moving shows the controls.
      // Pinch or Ctrl/⌘ + wheel zooms (re-rendered, never blurry); drag pans while zoomed. A plain wheel scrolls the page.
      const surface = this.p; let lastTap = 0, lastX = 0, pan = null, pinch = null; const pts = new Map();
      const inUi = (e) => e.composedPath().some((n) => n.classList && (n.classList.contains('hit') || n.classList.contains('menu') || n.classList.contains('zoomtag')));
      surface.addEventListener('pointerdown', (e) => {
        if (inUi(e)) return;
        pts.set(e.pointerId, e);
        if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: this.zoom }; pan = null; }
        else pan = { x: e.clientX, y: e.clientY, px: this.panX, py: this.panY, moved: false, type: e.pointerType };
      });
      surface.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'mouse' && !pts.size) { this.showControls(true); return; }
        if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e);
        if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; this.zoom = Math.min(12, Math.max(1, (pinch.z * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) / pinch.d)); if (this.zoom === 1) this.panX = this.panY = 0; this.draw(); return; }
        if (pan) { const dx = e.clientX - pan.x, dy = e.clientY - pan.y; if (Math.abs(dx) + Math.abs(dy) > 6) pan.moved = true; if (this.zoom > 1 && pan.moved) { this.panX = pan.px + dx; this.panY = pan.py + dy; this.draw(); } }
      });
      const up = (e) => {
        if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
        if (pinch) { if (!pts.size) pinch = null; return; }
        if (!pan || pan.moved || e.type === 'pointercancel') { pan = null; return; }
        const r = this.el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width; const now = performance.now(); const type = pan.type; pan = null;
        if (type === 'mouse') { // click = play/pause, double-click = fullscreen
          if (now - lastTap < 300) { clearTimeout(this._tap); act.fs(); lastTap = 0; return; }
          lastTap = now; clearTimeout(this._tap);
          this._tap = setTimeout(() => { if (this.p.classList.contains('menu-open')) this.closeMenu(); else { this.toggle(); this.showControls(true); } }, 220);
          return;
        }
        // touch / pen
        const side = x < 0.35 ? 'l' : x > 0.65 ? 'r' : '';
        if (side && now - lastTap < 320 && Math.abs(x - lastX) < 0.25) { clearTimeout(this._tap); side === 'l' ? act.back() : act.fwd(); lastTap = now; lastX = x; return; }
        lastTap = now; lastX = x; clearTimeout(this._tap);
        this._tap = setTimeout(() => {
          if (this.p.classList.contains('menu-open')) return this.closeMenu();
          if (this.p.classList.contains('show') && this.playing) this.showControls(false); else this.showControls(true);
        }, side ? 300 : 0);
      };
      surface.addEventListener('pointerup', up); surface.addEventListener('pointercancel', up);
      surface.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && this.playing && !this.p.classList.contains('menu-open')) { clearTimeout(this._hide); this._hide = setTimeout(() => this.showControls(false), 600); } });
      // Only a pinch (trackpads send it as wheel + ctrlKey) or Ctrl/⌘ + wheel zooms; a plain wheel scrolls
      // the page, so a player embedded in a long page never traps the scroll.
      this.canvas.addEventListener('wheel', (e) => {
        if (!(e.ctrlKey || e.metaKey) || Math.abs(e.deltaY) < 0.01) return;
        e.preventDefault(); const r = this.el.getBoundingClientRect();
        this.zoomAt(this.zoom * Math.exp(-e.deltaY / 400), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
      }, { passive: false });
      this.q('.zoomtag').addEventListener('click', (e) => { e.stopPropagation(); this.zoomAt(1); });
      for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => this.draw());
      this.el.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.p.classList.contains('menu-open')) { e.preventDefault(); e.stopPropagation(); return this.closeMenu(); }
        if (e.key === 'Escape' && this.el.classList.contains('tsvgp-pfs')) { e.preventDefault(); return this.fullscreen(); }
        const k = { ' ': 'play', k: 'play', j: 'back', ArrowLeft: 'back', l: 'fwd', ArrowRight: 'fwd', c: 'cc', f: 'fs', m: 'mute' }[e.key];
        if (k) { e.preventDefault(); act[k](); this.showControls(true); }
        else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); this.setVolume((this.muted ? 0 : this.volume) + (e.key === 'ArrowUp' ? 0.1 : -0.1)); this.showControls(true); }
        else if (e.key === '>' || e.key === '<') { const i = SPEEDS.indexOf(this.rate); const n = SPEEDS[Math.min(SPEEDS.length - 1, Math.max(0, (i < 0 ? 3 : i) + (e.key === '>' ? 1 : -1)))]; this.setRate(n); this.renderMenu(); }
        else if (/^[0-9]$/.test(e.key)) this.seek((this.tl.duration * +e.key) / 10);
      });
    }
  }
  function mimeOf(p) {
    const e = (p.split('.').pop() || '').toLowerCase();
    return { ogg: 'audio/ogg', opus: 'audio/ogg', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', gif: 'image/gif', ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2', mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', js: 'text/javascript' }[e] || 'application/octet-stream';
  }
  Player.speakers = {}; Player.clipDur = {}; // per page: engines load once, clips are reused across documents
  // in-browser TTS engines, loaded on demand from jsdelivr (Kokoro: same model, voice and hash as `tsvg bake`)
  const KOKORO_ESM = 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm'; // a variable: JSR refuses literal https: imports, this one resolves at run time
  const VOICE_CDN = 'https://cdn.jsdelivr.net/npm/@dixitram/tsvg-voice@0.1.0/', ORT_DIST = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.24.2/dist/', PYODIDE = 'https://cdn.jsdelivr.net/npm/pyodide@0.26.4/';
  // can this page download (models fetched at run time)? claude.ai artifacts refuse every fetch
  let dlProbe = null;
  const canDownload = () => (dlProbe = dlProbe || fetch('https://cdn.jsdelivr.net/npm/pyodide@0.26.4/package.json', { method: 'HEAD' }).then((r) => r.ok, () => false));
  const loadScript = (src) => new Promise((ok, no) => { const el = document.createElement('script'); el.src = src; el.onload = () => { el.remove(); ok(); }; el.onerror = () => no(new Error('Failed to fetch ' + src)); document.head.appendChild(el); });
  // a voice package (scripts/build-voice.mjs): voice.js + parts/<n>.js carry gzipped files as base64; returns { key → bytes }.
  // Each part is decoded the moment it arrives and its text dropped (holding all the base64 at once crashed artifact frames).
  // base: the package URL (…/tsvg-voice@x/), or a function path → URL (a pack that carries it: tsvg pack --embed-voice)
  async function packedFiles(base, onProgress) {
    const urlOf = (p) => (typeof base === 'function' ? base(p) : base + p);
    if (!root.TSVG_VOICE) await loadScript(urlOf('voice.js'));
    const ix = root.TSVG_VOICE, all = new Uint8Array(ix.total); let at = 0, done = 0;
    const dec = Uint8Array.fromBase64 ? (b) => Uint8Array.fromBase64(b) : (b) => { const s = atob(b), u = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) u[k] = s.charCodeAt(k); return u; };
    root.TSVG_VOICE_PART = (n, b64) => { const u = dec(b64); all.set(u, at); at += u.length; };
    for (const p of ix.parts) { onProgress(done, ix.total); await loadScript(urlOf('parts/' + p.n + '.js')); done += p.bytes; }
    onProgress(ix.total, ix.total); delete root.TSVG_VOICE_PART;
    const reg = {};
    await Promise.all(ix.entries.map(async (e) => { reg[e.key] = new Uint8Array(await new Response(new Blob([all.subarray(e.at, e.at + e.gz)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }));
    return reg;
  }
  const VOICE_ENGINES = {
    kokoro: { label: 'Kokoro (best, ~90 MB once)', voice: 'af_heart', async load(onProgress) {
      // ponytail: always WASM q8 (~90 MB, the size the button promises); WebGPU wants fp32 (~310 MB) and fails where navigator.gpu has no adapter
      const { KokoroTTS } = await import(KOKORO_ESM), files = {};
      const t = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'wasm', progress_callback: (e) => {
        if (e.status !== 'progress' || !e.total || !onProgress) return; files[e.file] = [e.loaded, e.total];
        const v = Object.values(files); onProgress(v.reduce((a, f) => a + f[0], 0), v.reduce((a, f) => a + f[1], 0));
      } });
      return async (text) => { const a = await t.generate(text, { voice: 'af_heart' }); return { samples: a.audio, rate: a.sampling_rate }; }; // ponytail: one generate per line (~510 tokens max)
    } },
    voca: { label: 'tiny-voca (quick, ~32 MB once)', voice: 'M2', async load(onProgress) {
      // @dixitram/tsvg-voice (scripts/build-voice.mjs): tiny-voca + its dizione phonemizer on Pyodide + numpy + onnxruntime,
      // all as scripts, so it runs in claude.ai artifacts too. Pyodide and onnxruntime fetch their files; we answer from memory.
      const emb = Player.embeddedVoice; // the open .tsvg.zip carries the voice (voice/tiny-voca/): nothing to download
      const reg = await packedFiles(emb ? (p) => emb[p] : root.TSVG_VOICE_BASE || VOICE_CDN, onProgress);
      const f0 = root.fetch;
      root.fetch = (u, o) => { const k = String((u && u.url) || u), b = reg[k]; return b ? Promise.resolve(new Response(b, { headers: { 'content-type': /\.wasm$/.test(k) ? 'application/wasm' : 'application/octet-stream' } })) : f0(u, o); };
      let py, session;
      try {
        onProgress(0, 0, 'Starting the voice…');
        if (!root.loadPyodide) await loadScript(PYODIDE + 'pyodide.js');
        py = await root.loadPyodide({ indexURL: PYODIDE }); await py.loadPackage('numpy');
        py.FS.mkdirTree('/dizione-data'); py.FS.mkdirTree('/dizione-src/dizione/data');
        for (const [k, b] of Object.entries(reg)) {
          if (k.startsWith('voca:phonemizer/')) py.FS.writeFile('/dizione-data/' + k.slice(16), b);
          else if (k.startsWith('voca:dizione/')) py.FS.writeFile('/dizione-src/dizione/' + k.slice(13), b);
        }
        py.runPython(`
import json, os, sys
os.environ["DIZIONE_DATA"] = "/dizione-data"
sys.path.insert(0, "/dizione-src")
import dizione
def tsvg_phonemize(text):
    try: r = dizione.phonemize(text)
    except ValueError: return "null"
    return json.dumps({"ids": list(r.ids), "stress": list(r.stress)})
tsvg_phonemize("Warm up.")`);
        const ort = await import(ORT_DIST + 'ort.wasm.min.mjs');
        Object.assign(ort.env.wasm, { wasmPaths: ORT_DIST, numThreads: 1 }); // no threads: artifacts aren't cross-origin isolated
        session = await ort.InferenceSession.create(reg['voca:model.onnx'], { executionProviders: ['wasm'] });
        var T = ort.Tensor;
      } finally { root.fetch = f0; }
      const cfg = JSON.parse(new TextDecoder().decode(reg['voca:config.json'])), voice = Math.max(0, cfg.voices.indexOf('M2'));
      const phon = py.globals.get('tsvg_phonemize'), LIMIT = 500; // the model reads up to 512 tokens per call
      const ints = (a) => new T('int64', BigInt64Array.from(a, BigInt), [1, a.length]), one = (v) => new T('float32', Float32Array.from([v]), [1]);
      const pieces = (text, outp) => { // a sentence that phonemizes too long splits at commas, then in halves
        const p = JSON.parse(phon(text)); if (!p) return; if (p.ids.length <= LIMIT) return void outp.push(p);
        const parts = text.split(/(?<=[,;:])\s+/).length > 1 ? text.split(/(?<=[,;:])\s+/) : [text.slice(0, text.length >> 1), text.slice(text.length >> 1)];
        for (const t of parts) pieces(/[.!?,;:]$/.test(t.trim()) ? t : t + '.', outp);
      };
      const vix = (name) => (name && cfg.voices.indexOf(name) >= 0 ? cfg.voices.indexOf(name) : voice); // tiny-voca voices: cfg.voices (M2 default)
      const run = async (p, v = voice) => (await session.run({ tokens: ints(p.ids), stress: ints(p.stress), voice: new T('int64', BigInt64Array.from([BigInt(v)]), [1]), speed: one(1), pitch_shift: one(0), pitch_range: one(1) }));
      const SP = cfg.vocab['<sp>'], HOP = cfg.hop || 256;
      // one sentence given as caption chunks: voice it whole, cut the audio where each chunk's tokens end (durations: frames per token)
      const joined = async (texts) => {
        const whole = texts.join(' '), full = JSON.parse(phon(/[.!?…]["')\]]?$/.test(whole) ? whole : whole + '.'));
        if (!full || full.ids.length > LIMIT) return Promise.all(texts.map((t) => speak(t)));
        const r = await run(full), audio = r.audio.data, dur = r.durations.data, ends = [];
        let pos = 1; // after <bos>; chunks phonemized alone give the same tokens, plus an <sp> where a chunk ends without a mark
        for (let k = 0; k < texts.length; k++) {
          const p = JSON.parse(phon(texts[k])); if (!p) return Promise.all(texts.map((t) => speak(t)));
          pos += p.ids.length - 2; ends.push(pos);
          if (k < texts.length - 1 && full.ids[pos] === SP) pos++;
        }
        if (pos !== full.ids.length - 1) { const n = full.ids.length - 2; for (let k = 0; k < ends.length; k++) ends[k] = 1 + Math.round(((k + 1) / ends.length) * n); } // ponytail: context changed the phones; split evenly by tokens
        const at = (t) => { let f = 0; for (let k = 0; k < t; k++) f += Number(dur[k]); return Math.min(audio.length, f * HOP); };
        let peak = 0; for (let k = 0; k < audio.length; k++) peak = Math.max(peak, Math.abs(audio[k]));
        const g = peak > 0.99 ? 0.99 / peak : 1;
        return ends.map((e, k) => { const a = audio.slice(k ? at(ends[k - 1]) : 0, k === ends.length - 1 ? audio.length : at(e)); if (g !== 1) for (let q = 0; q < a.length; q++) a[q] *= g; return { samples: a, rate: 24000 }; });
      };
      const speak = async (text, voiceName) => {
        const ps = [], chunks = [], v = vix(voiceName);
        for (const sn of text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?…])\s+(?=["'(\[]?[A-Z0-9])/)) pieces(/[.!?…,;:]["')\]]?$/.test(sn) ? sn : sn + '.', ps); // the model wants a closing mark
        for (const p of ps) chunks.push((await run(p, v)).audio.data);
        const n = chunks.reduce((a, c) => a + c.length, 0), out = new Float32Array(n); let o = 0, peak = 0;
        for (const c of chunks) { out.set(c, o); o += c.length; }
        for (let k = 0; k < n; k++) peak = Math.max(peak, Math.abs(out[k]));
        if (peak > 0.99) for (let k = 0; k < n; k++) out[k] *= 0.99 / peak; // the model can peak a little above 1.0
        return { samples: out, rate: 24000 };
      };
      speak.joined = joined;
      return speak;
    } },
  };
  function wavBlob(samples, rate) {
    const b = new DataView(new ArrayBuffer(44 + samples.length * 2)), w = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); b.setUint32(4, 36 + samples.length * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
    b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, samples.length * 2, true);
    for (let i = 0; i < samples.length; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 0x7fff, true);
    return new Blob([b], { type: 'audio/wav' });
  }
  // clip hashes (same as tsvg bake); crypto.subtle only exists on secure pages, so plain http falls back to sha1Js
  async function sha1(t) {
    const bytes = new TextEncoder().encode(t);
    const h = root.crypto && crypto.subtle ? new Uint8Array(await crypto.subtle.digest('SHA-1', bytes)) : sha1Js(bytes);
    return [...h].map((x) => x.toString(16).padStart(2, '0')).join('');
  }
  function sha1Js(m) {
    const n = (((m.length + 8) >> 6) + 1) * 16, w = new Uint32Array(n);
    for (let i = 0; i < m.length; i++) w[i >> 2] |= m[i] << (24 - (i % 4) * 8);
    w[m.length >> 2] |= 0x80 << (24 - (m.length % 4) * 8); w[n - 1] = m.length * 8;
    let a = 0x67452301, b = 0xefcdab89, c = 0x98badcfe, d = 0x10325476, e = 0xc3d2e1f0; const x = new Uint32Array(80);
    const rol = (v, s) => (v << s) | (v >>> (32 - s));
    for (let o = 0; o < n; o += 16) {
      for (let i = 0; i < 80; i++) x[i] = i < 16 ? w[o + i] : rol(x[i - 3] ^ x[i - 8] ^ x[i - 14] ^ x[i - 16], 1);
      let A = a, B = b, C = c, D = d, E = e;
      for (let i = 0; i < 80; i++) {
        const f = i < 20 ? (B & C) | (~B & D) : i < 40 ? B ^ C ^ D : i < 60 ? (B & C) | (B & D) | (C & D) : B ^ C ^ D;
        const k = i < 20 ? 0x5a827999 : i < 40 ? 0x6ed9eba1 : i < 60 ? 0x8f1bbcdc : 0xca62c1d6;
        const t = (rol(A, 5) + f + E + k + x[i]) >>> 0; E = D; D = C; C = rol(B, 30) >>> 0; B = A; A = t;
      }
      a = (a + A) >>> 0; b = (b + B) >>> 0; c = (c + C) >>> 0; d = (d + D) >>> 0; e = (e + E) >>> 0;
    }
    const out = new Uint8Array(20); [a, b, c, d, e].forEach((v, i) => { out[i * 4] = v >>> 24; out[i * 4 + 1] = (v >>> 16) & 255; out[i * 4 + 2] = (v >>> 8) & 255; out[i * 4 + 3] = v & 255; });
    return out;
  }
  Player.voiceEngines = VOICE_ENGINES; Player.wavBlob = wavBlob; Player.sha1 = sha1; // tsvg bake --tts en=voca runs the same engine in Chrome
  root.TSVGPlayer = Player;
})(typeof window !== "undefined" ? window : globalThis);

// ── autoplay ──
(function () {
  if (typeof document === 'undefined') return;
  const go = () => document.querySelectorAll('script[type="text/tsvg"][data-play]').forEach(async (s) => {
    const box = document.createElement('div'); box.style.cssText = 'width:100%;aspect-ratio:16/9;max-height:100vh';
    s.parentNode.insertBefore(box, s);
    try { const p = new TSVGPlayer(box, { base: location.href }); await p.load(s.textContent); window.player = window.player || p; }
    catch (e) { box.style.cssText = 'padding:16px;color:#c33;font:14px monospace;white-space:pre-wrap'; box.textContent = 'TSVG: ' + (e && e.message || e); console.error(e); }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
