'use strict';
// تاريخ الأحداث: "سنة" أو "سنة-شهر" أو "سنة-شهر-يوم"
const evOk = t => { const m = /^(\d{1,4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?$/.exec(typeof t === 'string' ? t : ''); if (!m || +m[1] < 1) return false; const mo = m[2] && +m[2], d = m[3] && +m[3]; return (!m[2] || mo >= 1 && mo <= 12) && (!m[3] || d >= 1 && d <= [31, +m[1] % 4 || !(+m[1] % 100) && +m[1] % 400 ? 28 : 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1]); };
// النص المنسق: تنظيف، تحويل، قاموس. العلامات واسم المتكلم بيترسموا من القاموس وقت العرض، مش مكتوبين جوه النص
const COL = [['c2', '#a10300', 'أحمر'], ['c5', '#ac4f00', 'برتقالي'], ['c9', '#776b00', 'أصفر دهبي'], ['c10', '#504e00', 'زيتوني'], ['c3', '#077006', 'أخضر'], ['c11', '#003d02', 'أخضر غامق'], ['c6', '#00615a', 'فيروزي'], ['c12', '#0071a0', 'سماوي'], ['c1', '#0055de', 'أزرق'], ['c13', '#131a66', 'كحلي'], ['c4', '#4d1d7f', 'بنفسجي'], ['c14', '#9c00aa', 'فوشيا'], ['c7', '#b11a6b', 'وردي'], ['c15', '#750031', 'عنابي'], ['c16', '#4e1d00', 'بني'], ['c8', '#696a6b', 'رمادي'], ['c17', '#333d41', 'رمادي غامق']];
// درجات النسخ القديمة بتتحول لنفس اللون بدرجته الجديدة
const OLDC = {'#1f5fbf': 'c1', '#b3261e': 'c2', '#1b7a3d': 'c3', '#7b3fb5': 'c4', '#9a5200': 'c5', '#0b6b6b': 'c6', '#a8326e': 'c7', '#5f6b68': 'c8'};
const MARKS = ['', '《》', '«»', '“”', '()', '[]'];
// أنواع الفقرات اللي بتبدأ برمز. النسخة العادية ليها أسماء عامة
const SYM = a => [{ id: 'th', s: '*', n: a ? 'ملاحظة' : 'أفكاري', col: 'c8', i: 1, mg: 1 }, { id: 'msg', s: a ? '+' : '=', n: a ? 'اقتباس' : 'رسالة', lc: 'c1', ln: 1, bg: 1 }, { id: 'fb', s: a ? '-' : '~', n: a ? 'تنبيه' : 'فلاش باك', col: 'c8', mg: 2 }, { id: 'hd', s: '#', n: 'عنوان', b: 1, z: '5', one: 1 }];
// المسارات: إطار بيحتوي جواه أي نوع فقرة. multi = كل عالم ليه عنوانه، والعناوين في worlds
const TRACKS = a => a ? [] : [{ id: 'ts', s: '-', n: 'س', lc: 'c4', bc: 'c4' }, { id: 'ty', s: '+', n: 'ص', lc: 'c5', bc: 'c5', multi: 1 }];
const newDict = a => ({ types: [{ id: 'p', n: 'شخص', m: '《》', b: 1 }, { id: 'l', n: 'مكان', m: '', i: 1, col: 'c3' }], words: [], me: { col: 'c6' }, sym: SYM(a), f: [{ id: 'kw', n: 'كلمات دلالية', t: 'tags' }], hid: [], tracks: TRACKS(a), worlds: [] });
const pubD = d => ({ types: d.types, words: d.words, me: d.me, sym: d.sym, f: d.f, hid: d.hid, tracks: d.tracks, worlds: d.worlds });
// بيكمل الناقص من قاموس قديم وبيتأكد من سلامة أي قاموس جاي من بره
const FT = ['text', 'number', 'date', 'tags', 'choice', 'bool'];
function normD(d, a) {
  const z = newDict(a), c = k => COL.some(q => q[0] === k) ? k : undefined, o = x => { for (const k in x) if (x[k] === undefined || x[k] === 0) delete x[k]; return x; }, t = (v, n = 40) => String(v == null ? '' : v).slice(0, n), ar = v => Array.isArray(v) ? v.filter(x => x && OKID.test(x.id)) : null;
  const types = (ar(d.types) || z.types).map(x => o({ id: x.id, n: t(x.n), m: MARKS.includes(x.m) ? x.m : '', b: +!!x.b, i: +!!x.i, u: +!!x.u, col: c(x.col), r: ['n', 'w', 'v', '-'].includes(x.r) ? x.r : undefined })); for (const x of z.types) if (!types.some(y => y.id === x.id)) types.push(x);
  const r = { types, words: (ar(d.words) || []).map(x => o({ id: x.id, w: t(x.w, 60), ty: types.some(y => y.id === x.ty) ? x.ty : 'l', col: c(x.col), ask: +!!x.ask, del: +!!x.del })), me: { col: c((d.me || {}).col) || 'c6' },
    sym: (ar(d.sym) || z.sym).map(x => o({ id: x.id, s: t(x.s, 3), n: t(x.n), pre: t(x.pre) || undefined, col: c(x.col), lc: c(x.lc), b: +!!x.b, i: +!!x.i, u: +!!x.u, ln: +!!x.ln, bg: +!!x.bg, one: +!!x.one, mg: [1, 2].includes(x.mg) ? x.mg : 0, z: ['2', '5', '6'].includes(x.z) ? x.z : undefined, al: /^(right|center|left|justify)$/.test(x.al || '') ? x.al : undefined })),
    f: (ar(d.f) || z.f).map(x => o({ id: x.id, n: t(x.n), t: FT.includes(x.t) ? x.t : 'text', o: Array.isArray(x.o) ? x.o.map(v => t(v)) : undefined })), hid: (Array.isArray(d.hid) ? d.hid : []).map(v => t(v, 50)) };
  for (const x of r.sym) if (x.s === undefined) x.s = '';
  r.tracks = (ar(d.tracks) || z.tracks).map(x => o({ id: x.id, s: t(x.s, 3), n: t(x.n), lc: c(x.lc) || 'c4', bc: c(x.bc) || c(x.lc) || 'c4', multi: +!!x.multi })); for (const x of r.tracks) if (x.s === undefined) x.s = '';
  r.worlds = (ar(d.worlds) || []).filter(x => r.tracks.some(y => y.id === x.tr)).map(x => o({ id: x.id, tr: x.tr, n: t(x.n, 60), col: c(x.col) }));
  // قاموس من قبل المسارات: الرموز اللي المسارات محتاجاها تتنقل لرموز فاضية
  if (!Array.isArray(d.tracks)) { const used = new Set([...r.sym, ...r.tracks].map(x => x.s)); for (const x of r.sym) if (r.tracks.some(y => y.s === x.s)) { x.s = [x.id === 'msg' ? '=' : '~', '~', '=', '^', '%', '&', '@', '!'].find(k => !used.has(k)) || ''; used.add(x.s); } }
 if (d.prev) r.prev = d.prev; if (d.q && Array.isArray(d.q.p) && Array.isArray(d.q.k)) r.q = { p: d.q.p.map(String), k: d.q.k.map(String), ...(d.q.s === 1 || d.q.s === -1 ? { s: d.q.s } : {}), ...(evOk(d.q.a) ? { a: d.q.a } : {}), ...(evOk(d.q.b) ? { b: d.q.b } : {}) }; return r;
}
const cleanM = m => { if (!m || typeof m !== 'object') return undefined; const r = {}; for (const k in m) if (OKID.test(k)) r[k] = Array.isArray(m[k]) ? m[k].map(v => String(v).slice(0, 60)) : typeof m[k] === 'number' ? m[k] : String(m[k]); return r; };
const escH = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const doc = h => new DOMParser().parseFromString(h, 'text/html').body;
const OKID = /^[\w-]{1,40}$/, LISTS = { UL: 1, OL: 1 }, BLOCK = /^(P|DIV|H[1-6]|BLOCKQUOTE)$/;

// حجم الكلام المحدد: نسبة من حجم العرض وقت الاختيار، فبيكبر ويصغر مع باقي النص. PZ = حجم الكتابة الجاية لحد ما المتصفح يعمل لها عنصر
let PZ = 0; const zCSS = z => `font-size:calc(var(--rd)*${z})`;
const zOf = n => { if (n.getAttribute('size') === '7') return PZ; const m = /font-size:\s*calc\(\s*var\(--rd\)\s*\*\s*(\d+(?:\.\d+)?)\s*\)/.exec(n.getAttribute('style') || ''), z = m ? +m[1] : 0; return z >= .3 && z <= 3 ? z : 0; };
function inl(n) {
  if (n.nodeType === 3) return escH(n.data);
  if (n.nodeType !== 1 || LISTS[n.tagName] || /^(SCRIPT|STYLE)$/.test(n.tagName)) return '';
  if (n.tagName === 'BR') return '<br>';
  const x = [...n.childNodes].map(inl).join(''); if (!x) return '';
  switch (n.tagName) {
    case 'B': case 'STRONG': return `<b>${x}</b>`;
    case 'I': case 'EM': return `<i>${x}</i>`;
    case 'U': return `<u>${x}</u>`;
    case 'FONT': { let c = (n.getAttribute('color') || '').toLowerCase(); if (OLDC[c]) c = COL.find(k => k[0] === OLDC[c])[1]; const s = n.getAttribute('size'), a = (COL.some(k => k[1] === c) ? ` color="${c}"` : '') + (/^[256]$/.test(s) ? ` size="${s}"` : '') + (zOf(n) ? ` style="${zCSS(zOf(n))}"` : ''); return a ? `<font${a}>${x}</font>` : x; }
    case 'SPAN': for (const k of ['w', 'x']) if (OKID.test(n.dataset[k] || '')) return `<span data-${k}="${n.dataset[k]}">${x}</span>`;
  }
  return x;
}
const trk = n => OKID.test(n.dataset.t || '') ? ` data-t="${n.dataset.t}"` : '';
function attrs(n) {
  const al = n.style.textAlign || n.getAttribute('align'), s = n.dataset.s;
  return (n.tagName !== 'LI' && OKID.test(s || '') ? ` data-s="${s}"` : n.tagName === 'P' && OKID.test(n.dataset.k || '') ? ` data-k="${n.dataset.k}"` : n.tagName === 'P' && n.classList.contains('th') ? ' data-k="th"' : '') + (n.getAttribute('dir') === 'ltr' ? ' dir="ltr"' : '') + (/^(right|left|center|justify)$/.test(al || '') ? ` style="text-align:${al}"` : '');
}
const para = n => `<p${trk(n)}${attrs(n)}>${[...n.childNodes].map(inl).join('').replace(n.dataset.s ? /^ +/ : /^$^/, '').replace(/(.)<br>$/s, '$1') || '<br>'}</p>`;
const list = n => { const t = n.tagName.toLowerCase(); return `<${t}${trk(n)}>` + [...n.children].map(c => LISTS[c.tagName] ? list(c) : c.tagName === 'LI' ? `<li${attrs(c)}>${[...c.childNodes].map(inl).join('') || '<br>'}${[...c.children].filter(k => LISTS[k.tagName]).map(list).join('')}</li>` : '').join('') + `</${t}>`; };
function blocks(root, out) {
  let buf = ''; const flush = () => { if (buf.trim()) out.push(`<p>${buf}</p>`); buf = ''; };
  for (const c of root.childNodes) {
    if (c.nodeType === 1 && LISTS[c.tagName]) { flush(); out.push(list(c)); }
    else if (c.nodeType === 1 && BLOCK.test(c.tagName)) { flush(); if (c.querySelector('p,div,ul,ol')) blocks(c, out); else out.push(para(c)); }
    else buf += inl(c);
  }
  flush(); return out;
}
const clean = root => blocks(root, []).join('') || '<p><br></p>';
// بيعلّم أول فقرة في كل مسار (وأول فقرة بعده) عشان العنوان واسم المتكلم يظهروا
function markRuns(root) { let p = ''; for (const c of root.children) { const t = c.dataset.t || ''; if (t !== p) { if (!c.hasAttribute('data-f')) c.setAttribute('data-f', '1'); } else if (c.hasAttribute('data-f')) c.removeAttribute('data-f'); p = t; } }
const trackOf = (d, id) => { const w = d.worlds.find(x => x.id === id), t = d.tracks.find(x => x.id === (w ? w.tr : id)); return t && { t, w, name: w ? `${t.n}: ${w.n}` : t.n }; };
const fromText = t => t.split('\n').map(l => `<p>${escH(l) || '<br>'}</p>`).join('');
const speaker = (d, id) => id === 'me' ? 'أنا' : (d.words.find(w => w.id === id) || {}).w || '';
function toText(root, d, marks) {
  const out = [], tx = n => n.nodeType === 3 ? n.data : n.nodeType !== 1 || LISTS[n.tagName] ? '' : n.tagName === 'BR' ? '\n' : (() => {
    const s = [...n.childNodes].map(tx).join(''), w = marks && n.dataset.w && d.words.find(k => k.id === n.dataset.w && !k.del), m = w ? d.types.find(t => t.id === w.ty).m : ''; return m ? m[0] + s + m[1] : s; })();
  const li = (l, dep) => { let i = 0; for (const c of l.children) if (LISTS[c.tagName]) li(c, dep + 1); else { i++; out.push('  '.repeat(dep) + (l.tagName === 'OL' ? i + '. ' : '• ') + (c.textContent ? tx(c) : '')); for (const k of c.children) if (LISTS[k.tagName]) li(k, dep + 1); } };
  let run = ''; for (const c of root.children) { if (marks) { const k = trackOf(d, c.dataset.t || '') ? c.dataset.t : ''; if (k !== run) { out.push(k ? `[${trackOf(d, k).name}]` : '[رجوع للقصة الأساسية]'); run = k; } } if (LISTS[c.tagName]) li(c, 0); else { const s = c.childNodes.length === 1 && c.firstChild.nodeName === 'BR' ? '' : tx(c); out.push((c.dataset.s ? speaker(d, c.dataset.s) + ': ' : marks && c.dataset.k && (d.sym.find(k => k.id === c.dataset.k) || {}).pre ? d.sym.find(k => k.id === c.dataset.k).pre + ' ' : '') + s); } }
  return out.join('\n');
}

// ---------- القاموس ----------
const TK = '[\\u064B-\\u0652\\u0670\\u0640]*', bare = s => s.replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/\s+/g, ' ').trim();
const live = d => d.words.filter(w => !w.del);
function rx(ws) {
  const a = ws.map(w => bare(w.w)).sort((x, y) => y.length - x.length).map(w => [...w].map(c => c === ' ' ? '\\s+' : c.replace(/[.*+?^${}()|[\]\\\/-]/g, '\\$&') + TK).join(''));
  return new RegExp(`(?<![\\p{L}\\p{N}\\p{M}])([وف]?[بل]?)(${a.join('|')})(?![\\p{L}\\p{N}\\p{M}])`, 'gu');
}
// يفك أي تنسيق قاموس الكلمة بتاعته اتغيرت أو اتمسحت
function tidy(root, d) { const ps = new Set(); root.querySelectorAll('[data-w],[data-x]').forEach(s => { const id = s.dataset.w || s.dataset.x, w = d.words.find(k => k.id === id && !k.del); if (!w || bare(s.textContent) !== bare(w.w)) { ps.add(s.parentNode); s.replaceWith(...s.childNodes); } }); ps.forEach(p => p.normalize()); return ps.size; }
function scan(root, ws) {
  if (!ws.length) return []; const re = rx(ws), out = [], bl = root.matches('p,li') ? [root] : root.querySelectorAll('p,li');
  for (const b of bl) {
    const nodes = []; let full = '', br = 0; const w = document.createTreeWalker(b, 5, n => n.nodeType === 1 ? (LISTS[n.tagName] ? 2 : n.tagName === 'BR' ? 1 : 3) : 1);
    for (let n; n = w.nextNode();) { if (n.nodeType === 1) { full += '\n'; br++; continue; } nodes.push([n, full.length, full.length - br]); full += n.data; }
    for (const m of full.matchAll(re)) {
      const s = m.index + m[1].length, e = m.index + m[0].length, h = nodes.find(([n, o]) => s >= o && e <= o + n.length); if (!h || h[0].parentElement.closest('[data-w],[data-x]')) continue;
      out.push({ node: h[0], s: s - h[1], e: e - h[1], off: e - h[1] + h[2], id: ws.find(k => bare(k.w) === bare(m[2])).id, ctx: [full.slice(Math.max(0, s - 28), s), full.slice(s, e), full.slice(e, e + 28)] });
    }
  }
  return out;
}
function wrap(ms, k = 'w') { for (const m of [...ms].reverse()) { const sp = document.createElement('span'); sp.dataset[k] = m.id; const tail = m.node.splitText(m.e), mid = m.node.splitText(m.s); sp.append(mid); tail.before(sp); m.tail = tail; if (!m.node.data) m.node.remove(); } return ms.length; }
const vc = c => `var(--${c || 'mut'})`, tint = c => `color-mix(in srgb,${vc(c)} 13%,transparent)`;
function symCSS(t) {
  const a = [], l = t.lc || t.col; if (t.col) a.push(`color:${vc(t.col)}`); if (t.z) a.push(`font-size:${{ 2: '.82em', 5: '1.3em', 6: '1.65em' }[t.z]}`, 'line-height:1.5'); if (t.b) a.push('font-weight:700'); if (t.i) a.push('font-style:italic'); if (t.u) a.push('text-decoration:underline'); if (t.al) a.push(`text-align:${t.al}`);
  if (t.mg) a.push(`--km:${t.mg === 2 ? 28 : 12}px`, `margin-inline:${t.mg === 2 ? 28 : 12}px`); if (t.ln) a.push('--bw:3px', `border-inline-start:3px solid ${vc(l)}`, 'padding-inline-start:12px'); if (t.bg) a.push(`background:${tint(l)}`, 'padding-block:.45em', 'padding-inline:14px', 'border-radius:10px', 'width:fit-content', 'min-width:3em'); if (t.one) a.push('margin-top:1.5em'); if (t.bg && t.al === 'center') a.push('margin-inline:auto'); if (t.bg && t.al === 'left') a.push('margin-inline-start:auto'); return a.join(';');
}
const cssq = s => '"' + s.replace(/["\\]/g, '\\$&') + '"';
const trackCSS = (id, name, lc, bc) => { const s = `.tx>[data-t="${id}"]`; return `${s}{position:relative;margin-inline:calc(20px + var(--km,0px)) calc(12px + var(--km,0px))!important}${s}::after{content:"";position:absolute;z-index:-1;pointer-events:none;inset-block:calc(var(--ps)*-1.7) -9px;inset-inline:calc(-20px - var(--km,0px) - var(--bw,0px)) calc(-12px - var(--km,0px));background:color-mix(in srgb,${vc(bc)} var(--tp),var(--bg));border-inline-start:5px solid ${vc(lc)}}${s}[data-f]{margin-top:calc(var(--ps) + var(--rd)*2)!important}${s}[data-f]:first-child{margin-top:calc(var(--rd)*2)!important}${s}[data-f]::after{content:${cssq(name)};top:calc(var(--rd)*-2);padding:.25em 14px;font-size:calc(var(--rd)*.88);font-weight:700;font-style:normal;text-decoration:none;text-align:start;line-height:1.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${vc(lc)}}`; };
function dictCSS(d) {
  const q = s => '"' + s.replace(/["\\]/g, '\\$&') + '"', o = [], v = c => c ? `var(--${c})` : 'inherit';
  for (const w of live(d)) { const t = d.types.find(k => k.id === w.ty), s = `.tx [data-w="${w.id}"]`;
    o.push(`${s}{color:${v(w.col || t.col)}${t.b ? ';font-weight:700' : ''}${t.i ? ';font-style:italic' : ''}${t.u ? ';text-decoration:underline' : ''}}`); if (t.m) { const k = t.m === '《》' ? '«»' : t.m, f = k === t.m ? '' : 'font-family:MQ;'; o.push(`${s}::before{${f}content:${q(k[0])}}${s}::after{${f}content:${q(k[1])}}`); } }
  for (const w of [{ id: 'me', w: 'أنا', col: d.me.col }, ...d.words]) { const s = `.tx p[data-s="${w.id}"]`, c = w.del ? 'var(--c8)' : v(w.col || (d.types.find(k => k.id === w.ty) || {}).col); o.push(`${s}{border-color:${c === 'inherit' ? 'var(--mut)' : c}}${s}::before{content:${q(mk(w) + ':')};color:${c}}${s}+p[data-s="${w.id}"]::before{content:none}${s}[data-f][data-f]::before{content:${q(mk(w) + ':')}}`); }
  for (const t of d.sym) { const s = `.tx p[data-k="${t.id}"]`; o.push(`${s}{${symCSS(t)}}`); // التظليل على قد الكلام، وإطار المسار يفضل بعرض الصفحة كله
    if (t.bg) o.push(`${s}[style*=center]{margin-inline:auto}${s}[style*=left]{margin-inline-start:auto}.tx>p[data-t][data-k="${t.id}"]::after{box-sizing:border-box;inset-inline-end:auto;width:100cqi}${t.al === 'center' || t.al === 'left' ? `.tx>p[data-t][data-k="${t.id}"],` : ''}.tx>p[data-t][data-k="${t.id}"]:is([style*=center],[style*=left]){width:auto}`); if (t.pre) o.push(`${s}::before{content:${q(t.pre)};font-weight:700;margin-inline-end:.4em}${s}+p[data-k="${t.id}"]::before{content:none}`); if (t.one) o.push(`${s}:first-child{margin-top:0}`); }
  for (const t of d.tracks) o.push(trackCSS(t.id, t.n, t.lc, t.bc)); for (const w of d.worlds) { const t = d.tracks.find(x => x.id === w.tr); o.push(trackCSS(w.id, `${t.n}: ${maskT(w.n)}`, w.col || t.lc, w.col || t.bc)); }
  return o.join('\n');
}
