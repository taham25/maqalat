'use strict';
const $ = s => document.querySelector(s), app = $('#app'), layer = $('#layer');
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const I = { set: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', back: '<path d="m9 5 7 7-7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', more: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>', book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M9 9h6M9 13h6"/>', undo: '<path d="M4 9h11a5 5 0 0 1 0 10h-4M8 5 4 9l4 4"/>', redo: '<path d="M20 9H9a5 5 0 0 0 0 10h4M16 5l4 4-4 4"/>', tag: '<path d="M4 4h8l8 8-8 8-8-8z"/><circle cx="8.500" cy="8.500" r="1.200"/>', talk: '<path d="M4 5h16v11h-9l-4 4v-4H4z"/>', right: '<path d="M4 6h16M10 12h10M6 18h14"/>', center: '<path d="M4 6h16M7 12h10M5 18h14"/>', left: '<path d="M4 6h16M4 12h10M4 18h14"/>', justify: '<path d="M4 6h16M4 12h16M4 18h16"/>', ul: '<path d="M4 6h11M4 12h11M4 18h11"/><circle cx="19.500" cy="6" r="1"/><circle cx="19.500" cy="12" r="1"/><circle cx="19.500" cy="18" r="1"/>', flt: '<path d="M4 6h16M7 12h10M10 18h4"/>', swap: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 5v4h-4M20 12a8 8 0 0 1-14 5l-2-2M4 19v-4h4"/>', grip: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>', sort: '<path d="M8 4v16M4 16l4 4 4-4M16 20V4M12 8l4-4 4 4"/>', dn: '<path d="m6 9 6 6 6-6"/>', fwd: '<path d="m15 5-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' };
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
// في الويب خانة الباسورد نص مخفي، عشان المتصفح ما يعرضش يحفظها
const PT = window.WEB && !WEB.app && !matchMedia('(pointer:coarse)').matches ? 'text" class="sec' : 'password';
const N = window.Native || { load: b => b ? '' : localStorage.getItem('m') || '', save: s => (localStorage.setItem('m', s), true), saveFile(n, d) { window.lastFile = { n, d }; window.onSaved(true); }, pickFile() { }, exit() { }, paint() { } };

let ddClose = null, S, D = newDict(), draft = null, ed = null, pw = null, key = null, plain = new Map(), page = 'home', cur = null, hiddenAt = 0, readOnly = false;
const uid = () => Date.now().toString(36) + b64(rnd(4)).replace(/\W/g, '');
const open_ = () => key !== null;
const find = id => S.items.find(x => x.id === id);
const chapters = () => S.items.filter(x => x.p && !x.del);
// كلمات الواجهة حسب الوضع: الوضع العادي ما يذكرش الفصول خالص
const U = () => open_() ? { a: 'فصل', the: 'الفصل', many: 'فصول', thes: 'الفصول' } : { a: 'مقال', the: 'المقال', many: 'مقالات', thes: 'المقالات' };
const arts = () => { const l = S.items.filter(x => !x.del).reverse(), o = S.ao || []; return [...l.filter(x => !o.includes(x.id)), ...o.map(i => l.find(x => x.id === i)).filter(Boolean)]; };
const docs = () => open_() ? chapters() : arts();
const flat = b => fromText(b.replace(/\n+/g, '\n'));
const born = x => { if (x.cr) return x.cr; const t = parseInt(x.id.slice(0, 8), 36); return x.id.length > 9 && t > 1.76e12 && t <= Date.now() ? t : 0; };
// تنسيق كلمات قاموس المقالات على نص مقال جاهز
function artH(b) { const d = S.adict, ws = d ? live(d).filter(w => !w.ask) : []; if (!ws.length) return; const r = doc(flat(b)); return wrap(scan(r, ws)) ? clean(r) : undefined; }
const putH = (x, h) => { if (h && h !== flat(x.body)) x.h = h; else delete x.h; };
function loadArticles() { plain = new Map(S.items.filter(x => !x.del).map(x => [x.id, { t: x.title, b: x.body, h: x.h ? clean(doc(x.h)) : flat(x.body), m: x.m, cr: born(x), up: x.up }])); D = S.adict = normD(S.adict || newDict(1), 1); draft = S.adraft || null; ed = null; remask(); }
// العنوان من غير أي رقم مكتوب جواه، والرقم ييجي من مكان الفصل
// ---------- تبديل الكلمات ----------
// العرض بس: النص المحفوظ والمزامنة والتصدير على الأصل دايما. S.mk = رقم العشوائية على الجهاز ده
let MM = null, MT = new Map(), MW = [], MV = new Map(); const masked = () => !!(S && S.mk && open_());
function remask() { MT = new Map(); MM = masked() ? repMap(live(D), D.types, S.mk) : null; MW = []; MV = new Map();
  if (MM) for (const w of live(D)) { const v = MM.get(w.id); if (!v) continue; const t = D.types.find(k => k.id === w.ty), add = (x, y) => { const id = w.id + '|' + x; MW.push({ ...w, id, w: x, v: +(x !== w.w) }); MV.set(id, y); }; add(w.w, v);
    // نفس الكلمة بـ"ال" أو من غيرها أو بعد "لل"
    if (t && guessRep(t) === 'w' && !/\s/.test(w.w)) { const al = /^ال.{3,}/.test(w.w), b = al ? w.w.slice(2) : w.w, c = al ? v.replace(/^ال/, '') : v; if (b.length > 2) { add(al ? b : 'ال' + b, al ? c : 'ال' + c); add('ل' + b, 'ل' + c); } } }
  MW.sort((a, b) => a.v - b.v); css(); } // المكتوبة في القاموس بنفسها قبل المستنتجة
// إعادة رسم اللي ورا القاموس
const redraw = () => { if (page === 'home') home(); else if (page === 'view' && cur) view(cur); };
const mk = w => MM && MM.get(w.id) || w.w;
function maskDom(r) {
  if (!MM) return r; r.querySelectorAll('[data-w],[data-x]').forEach(e => { const v = MM.get(e.dataset.w || e.dataset.x); if (v) e.textContent = v; });
  const ms = scan(r, MW); for (const m of ms.reverse()) m.node.data = m.node.data.slice(0, m.s) + MV.get(m.id) + m.node.data.slice(m.e); return r;
}
function maskT(t) { if (!MM || !t) return t; if (!MT.has(t)) { const r = document.createElement('div'), p = document.createElement('p'); p.textContent = t; r.append(p); MT.set(t, maskDom(r).textContent); } return MT.get(t); }
// الكتابة والتعديل على الكلام الأصلي بس
async function needOff() { if (!masked()) return true; if (!await ask('الكلمات متبدلة دلوقتي', 'لازم ترجع لأصلها الأول عشان تكتب أو تعدّل.', 'رجّعها')) return false; delete S.mk; persist(); remask(); redraw(); return true; }
const cleanT = t => /^(ال)?فصل\s*[\d٠-٩]+\s*$/.test(t) ? '' : t.replace(/^[\d٠-٩]+\s*[.\-:)]\s+/, '');
const pos = x => docs().indexOf(x) + 1;
const ttl = x => { const c = plain.get(x.id); return open_() ? `${pos(x)}. ${maskT(cleanT(c.t))}`.trim() : c.t || 'بدون عنوان'; };
function setOrder(l) { if (!open_()) { S.ao = l.map(x => x.id); return; } const at = l.map(x => S.items.indexOf(x)).sort((a, b) => a - b); at.forEach((i, k) => S.items[i] = l[k]); }
function moveTo(x, n) { const l = docs().filter(y => y !== x); l.splice(Math.max(0, Math.min(l.length, Math.round(n) - 1)), 0, x); setOrder(l); }
const words = s => (s.match(/\S+/g) || []).length;

function boot() {
  let any = false;
  for (const b of [false, true]) { const r = N.load(b); if (!r) continue; any = true; try { S = JSON.parse(r); if (b) persist(); break; } catch (e) { } }
  if (!S) {
    S = { v: 1, size: 19, vault: null, items: SEEDS.map((x, i) => ({ id: 's' + i, title: x.t, body: x.b, seed: 1 })).reverse() };
    if (any) { readOnly = true; toast('تعذر قراءة البيانات المحفوظة'); }
  }
  S.size = Math.min(ZMAX, Math.max(ZMIN, +S.size || 19));
  S.rd = Object.assign({ f: 'plex', lh: 1, ps: 1, al: 'start', mg: 1 }, S.rd);
  if (!BG[S.bg]) S.bg = BG[S.rd.bg] ? S.rd.bg : S.theme === 'dark' || S.theme !== 'light' && matchMedia('(prefers-color-scheme:dark)').matches ? 'night' : 'day';
  delete S.rd.bg; delete S.theme; loadArticles();
  if ('field' in S) { delete S.field; persist(); persist(); } // مرتين عشان النسخة الاحتياطية كمان ما يفضلش فيها حاجة
  home(); if (draft) setTimeout(offerDraft, 60);
}
function persist() {
  if (readOnly) return false;
  let ok = false; try { ok = N.save(JSON.stringify(S)); } catch (e) { }
  if (!ok) toast('الحفظ فشل، راجع مساحة التخزين');
  return ok;
}
const VER = '2.2'; // رقم الإصدار: يزيد مع كل نشر، وبيظهر جنب العنوان
const ZMIN = 12, ZMAX = 32; // حدود حجم الخط في العرض وفي أدوات التنسيق
const FONTS = [['plex', 'بلكس', 'UI', 1, 1], ['readex-pro', 'ريدكس', 'readex-pro', 1, 1], ['vazirmatn', 'وزير متن', 'vazirmatn', 1, 1], ['almarai', 'المراعي', 'almarai', 1, 1], ['cairo', 'كايرو', 'cairo', .97, 1.06], ['markazi-text', 'مركزي', 'markazi-text', 1.2, .92], ['noto-naskh-arabic', 'نسخ', 'noto-naskh-arabic', 1.02, 1.1], ['amiri', 'الأميري', 'amiri', 1.14, 1.08]];
const BG = { day: '#f3f6f5', night: '#101615', paper: '#f4ead3', black: '#000000' };
function look() {
  const bg = S.bg, dark = bg === 'night' || bg === 'black', r = document.documentElement, f = FONTS.find(x => x[0] === S.rd.f) || FONTS[0];
  r.className = (dark ? 'dark' : '') + ' ' + bg;
  const set = (k, v) => r.style.setProperty(k, v);
  set('--rf', f[2]); set('--rd', S.size * f[3] + 'px'); set('--lh', [1.55, 1.8, 2.1][S.rd.lh] * f[4]); set('--ps', ['.55em', '1em', '1.6em'][S.rd.ps]); set('--mg', ['14px', '22px', '36px'][S.rd.mg]); set('--al', S.rd.al);
  N.paint(BG[bg], dark);
}
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
const busy = on => { layer.className = ''; layer.innerHTML = on ? '<div class="busy" role="progressbar"></div>' : ''; };

let sheetDone = null;
function sheet(html, onReady, cls = '') {
  if (document.activeElement) document.activeElement.blur(); layer.className = cls;
  return new Promise(res => {
    sheetDone = v => { sheetDone = null; layer.innerHTML = ''; res(v); };
    layer.innerHTML = `<div class="sheet" role="dialog">${html}</div>`;
    layer.querySelectorAll('[data-v]').forEach(b => b.onclick = () => sheetDone(b.dataset.v));
    onReady && onReady(layer);
  });
}
layer.onclick = e => { if (e.target === layer && sheetDone) sheetDone(null); };
const ask = (h, p, yes, danger) => sheet(`<h2>${h}</h2><p>${p}</p><div class="btns"><button class="btn ${danger ? 'd' : 'p'}" data-v="1">${yes}</button><button class="btn" data-v="">إلغاء</button></div>`);

// ---------- الشاشات ----------
// الشاشة العريضة (نسخة الويب بس): القايمة بتفضل ثابتة في #side، وباقي الشاشات بتتفتح جنبها
const wide = () => !!window.WIDE && WIDE.on();
const quickBtn = () => open_() && !wide() ? `<button class="qk" id="qk" aria-label="تبديل">${ic('swap')}</button>` : '';
function home() {
  page = 'home'; cur = null; ed = null; look(); if (wide()) return WIDE.home(); listPage(app);
}
function listPage(box) {
  ddClose = null; if (D.q && !Array.isArray(D.q.p)) delete D.q;
  const o = open_(), u = U(), w = box !== app, go = w ? WIDE.nav : f => f(), add = `<button class="fab" id="add">${ic('plus')}${u.a} جديد</button>`, sw = o ? `<button class="qk" id="qk" aria-label="تبديل">${ic('swap')}</button>` : '';
  box.innerHTML = `<div class="${w ? 'sd' : 'page'}"><header><h1>${o ? 'الفصول' : 'مقالات'}</h1><button class="ver" id="vr" aria-label="الإصدار ${VER}">${VER}</button>${docs().length > 1 ? `<button class="hb" id="or">${ic('sort')}رتّب</button>` : ''}<button class="ic" id="dk" aria-label="القاموس">${ic('book')}</button><button class="ic" id="st" aria-label="الإعدادات">${ic('set')}</button></header>
  <main id="${w ? 'sm' : 'mn'}"><div class="dds" id="ds"></div><div class="chips" id="cs"></div><div id="ls"></div></main><div class="ddp" id="dp" hidden></div>
  ${w ? `<footer>${add}${sw}</footer>` : add + sw}</div>`;
  $('#st').onclick = () => go(settings); $('#add').onclick = () => go(() => o ? newChapter() : edit(null)); $('#dk').onclick = w ? WIDE.dict : dictSheet; if ($('#or')) $('#or').onclick = () => go(orderPage); if (o) $('#qk').onclick = quick;
  if (window.WEB) { $('#vr').onclick = () => WEB.check(1); WEB.badge(); }
  filterBar(); paintList();
}
function paintList() {
  const o = open_(), all = docs(), list = all.filter(x => hit(x, D.q)), on = D.q && (D.q.p.length || D.q.k.length || D.q.a || D.q.b), s = o && D.q && D.q.s;
  // ترتيب بزمن الأحداث: العرض بس بيتغير، وأرقام الفصول زي ما هي. اللي من غير تاريخ في الآخر
  if (s) { const k = new Map(list.map((x, i) => [x, [evOf(x) ? evKey(evOf(x)) : 0, i]])); list.sort((x, y) => { const a = k.get(x), b = k.get(y); return !a[0] - !b[0] || (a[0] - b[0]) * s || a[1] - b[1]; }); } let yr = null;
  $('#ls').innerHTML = (on ? `<div class="cntr">${num(list.length)} من ${num(all.length)}</div>` : '') + (list.map(x => { const c = plain.get(x.id), who = byType(c, 'p').filter(z => z.w.id !== 'me').slice(0, 4).map(z => z.w.w).join('، ');
    const e = evOf(x), y = s ? (e ? e.split('-')[0] : 'من غير تاريخ') : null, hd = y !== yr ? `<div class="yr">${yr = y}</div>` : '';
    return o ? `${hd}<button class="row ch" data-id="${x.id}"><b>${escH(ttl(x))}</b><small>${e ? evNice(e) + '، ' : ''}${num(words(c.b))} كلمة${who ? '، ' + escH(who) : ''}</small></button>` : `<button class="row" data-id="${x.id}"><b>${escH(ttl(x))}</b><span>${escH(c.b.slice(0, 200))}</span></button>`; }).join('') || `<p class="empty">${on ? `مفيش ${U().a} فيه كل اللي اخترته.` : o ? 'لسه مفيش فصول.<br>ابدأ بأول فصل.' : 'مفيش مقالات.'}</p>`);
  $('#ls').querySelectorAll('.row').forEach(r => { r.onclick = () => wide() ? WIDE.nav(() => view(r.dataset.id)) : view(r.dataset.id); if (r.dataset.id === cur && wide()) { r.classList.add('on'); r.setAttribute('aria-current', 'page'); } });
}
function view(id) {
  page = 'view'; cur = id; ed = null; look(); const x = find(id), c = plain.get(id);
  app.innerHTML = `<div class="page view"><header class="sub"><button class="ic" id="bk" aria-label="رجوع">${ic('back')}</button><h1></h1><button class="ic" id="aa" aria-label="شكل القراءة">Aa</button><button class="ic" id="ed" aria-label="تعديل">${ic('pen')}</button><button class="ic" id="mo" aria-label="خيارات">${ic('more')}</button></header>
  <main id="mn"><h2 class="wt">${escH(ttl(x))}</h2>${open_() ? `<button class="dl ed_" id="de">تاريخ الأحداث: <b>${evOf(x) ? evNice(evOf(x)) : 'أضف'}</b>${ic('fwd')}</button>` : ''}<button class="dl" id="dt">${escH(metaLine(x))}${ic('fwd')}</button><div class="tx">${MM ? maskDom(doc(c.h)).innerHTML : c.h}</div></main>${quickBtn()}</div>`;
  $('#bk').onclick = back; $('#aa').onclick = aaSheet; $('#ed').onclick = () => edit(id); $('#mo').onclick = () => docMenu(x); $('#dt').onclick = () => detail(x); if ($('#de')) $('#de').onclick = () => { detail(x); const i = $('#ev input'); if (i) i.focus(); }; if ($('#qk')) $('#qk').onclick = quick;
  markRuns($('.view .tx')); const m = $('#mn'), v = $('.view'); let last = 0; const t0 = Date.now(); m.onscroll = () => { const y = m.scrollTop; if (Date.now() - t0 < 400) { last = y; return; } if (Math.abs(y - last) < 8) return; v.classList.toggle('hide', y > last && y > 90); last = y; }; m.onclick = () => v.classList.remove('hide'); if (wide()) WIDE.page();
}
// قلب سريع من الفصول للمقالات
async function quick() { if (!open_()) return; if (sheetDone) sheetDone(null); if (page === 'edit') queueDraft(true); document.body.style.visibility = 'hidden'; try { await flush(); } finally { lock(); home(); document.body.style.visibility = ''; } }
const bgRow = at => `<div class="bgs">${[['day', 'نهاري', '#f3f6f5', '#17211f'], ['night', 'ليلي', '#101615', '#e6edeb'], ['paper', 'ورقي', '#f4ead3', '#33291a'], ['black', 'أسود', '#000', '#d3d9d7']].map(b => `<button ${at}="${b[0]}" style="background:${b[2]};color:${b[3]}">${b[1]}</button>`).join('')}</div>`;
function aaSheet() {
  const seg = (k, a) => `<div class="seg">${a.map(([v, l]) => `<button data-k="${k}" data-r="${v}">${l}</button>`).join('')}</div>`, w3 = ['ضيقة', 'متوسطة', 'واسعة'].map((l, i) => [i, l]);
  const row = (l, h) => `<div class="opt"><span>${l}</span>${h}</div>`;
  return sheet(`<div class="fs">${FONTS.map(f => `<button data-k="f" data-r="${f[0]}" style="font-family:${f[2]}">أبجد<small>${f[1]}</small></button>`).join('')}</div>` +
    row('حجم الخط', '<div class="stp"><button id="z1" aria-label="تصغير">−</button><b id="zz"></b><button id="z2" aria-label="تكبير">+</button></div>') + row('السطور', seg('lh', w3)) + row('الفقرات', seg('ps', w3)) + row('التوزيع', seg('al', [['start', 'من اليمين'], ['justify', 'على الحافتين']])) + row('الهوامش', seg('mg', [[0, 'ضيقة'], [1, 'متوسطة'], [2, 'واسعة']])) +
    row('الخلفية', bgRow('data-k="bg" data-r')), l => {
    const show = () => { $('#zz').textContent = S.size; l.querySelectorAll('[data-k]').forEach(b => { const k = b.dataset.k, v = k === 'bg' ? S.bg : S.rd[k]; b.classList.toggle('on', String(v) === b.dataset.r); }); };
    const ch = () => { persist(); look(); show(); }; show();
    l.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === 'bg') S.bg = b.dataset.r; else S.rd[k] = ['lh', 'ps', 'mg'].includes(k) ? +b.dataset.r : b.dataset.r; ch(); });
    $('#z1').onclick = () => { S.size = Math.max(ZMIN, S.size - 1); ch(); }; $('#z2').onclick = () => { S.size = Math.min(ZMAX, S.size + 1); ch(); };
  }, 'clr');
}
let timer = null, pending = null, chain = Promise.resolve();
const later = f => { pending = f; clearTimeout(timer); timer = setTimeout(flush, 500); };
function flush() { clearTimeout(timer); if (pending) { const f = pending; pending = null; chain = chain.then(f).catch(() => toast('الحفظ فشل')); } return chain; }

const freeCover = after => { const used = new Set(S.items.map(x => x.title)), n = COVERS.length, s = after ? COVERS.findIndex(c => c.t === after) + 1 : 0;
  for (let i = 0; i < n; i++) { const c = COVERS[(s + i) % n]; if (!used.has(c.t)) return c; } return null; };
// المقالات الفاضية: مقالات المستخدم اللي مفيش وراها فصل، الأقدم الأول. الجاهزة بتاعة أول تشغيل في الآخر
const freeArts = () => { const l = S.items.filter(x => !x.p && !x.del && x.title && x.body.trim()); return [...l.filter(x => !x.seed), ...l.filter(x => x.seed)]; };
const sealB = async o => b64(await seal(key, unb64(S.vault.salt), o));
const payload = (x, c) => { const o = { id: x.id, t: c.t, b: c.b, h: c.h }; for (const k of ['m', 'cr', 'up']) if (c[k]) o[k] = c[k]; return o; };
async function store(x, man) {
  const c = plain.get(x.id); if (!c) return;
  if (open_()) { x.p = await sealB(payload(x, c)); return; }
  if (man || x.man) { x.man = 1; x.title = c.t; x.body = c.b; delete x.seed; }
  putH(x, c.h); if (c.m) x.m = c.m; if (c.up) x.up = c.up;
}
// المقال يطول مع الفصل: بيزيد فقرات كاملة، ولا بيقصر، ولا بيلمس مقال اتعدل بالإيد
function grow(x, n) {
  const c = !x.man && COVERS.find(k => k.t === x.title); if (!c) return false; const lv = [c.b]; c.more.forEach(p => lv.push(lv[lv.length - 1] + '\n\n' + p));
  const now = lv.indexOf(x.body); if (now < 0) return false; let k = now; while (k < lv.length - 1 && words(lv[k]) < n * .1 - 15) k++;
  if (k > now) { x.body = lv[k]; putH(x, artH(x.body)); } return k > now;
}
const stock = x => ALL.some(c => c.t === x.title); // مقال من اللي جايين مع التطبيق
function giveArt(x, a) {
  const F = ['title', 'body', 'h', 'm', 'up', 'cr', 'man'], own = !stock(x), w = {}; for (const k of F) { w[k] = x[k]; if (a[k] === undefined) delete x[k]; else x[k] = a[k]; }
  if (own) { for (const k of F) if (w[k] === undefined) delete a[k]; else a[k] = w[k]; delete a.seed; } else { delete x.seed; S.items = S.items.filter(y => y !== a); }
}
// نقل كل الفصول اللي ورا مقالات التطبيق القديمة لمقالات المستخدم الفاضية بالترتيب، ومسح القديمة
const movable = () => { const mine = freeArts().filter(a => !stock(a)), old = chapters().filter(stock); return { mine, old, rest: S.items.filter(x => !x.p && !x.del && stock(x)) }; };
async function moveArts() {
  const { mine, old, rest } = movable(), n = Math.min(mine.length, old.length), left = old.length - n; if (!mine.length || !old.length && !rest.length) return toast('مفيش حاجة تتنقل');
  const l = old.slice(0, n).map((x, i) => `${esc(ttl(x))} ← ${esc(mine[i].title)}`);
  if (!await ask('نقل الفصول لمقالاتك؟', `${l.slice(0, 12).join('<br>')}${n > 12 ? '<br>…' : ''}${n ? '<br><br>' : ''}المقالات القديمة هتتمسح، والفصول نفسها مش هتتغير.${left ? ` ${num(left)} من الفصول هيفضلوا ورا القديمة لحد ما تضيف مقالات.` : ''}`, 'انقل')) return;
  await flush(); const old_ = JSON.stringify(S); old.slice(0, n).forEach((x, i) => giveArt(x, mine[i])); S.items = S.items.filter(x => !rest.includes(x));
  if (!persist()) { S = JSON.parse(old_); return home(); } before = old_; toast(`اتنقل ${num(n)}${left ? `، فاضل ${num(left)}` : ''}`); settings();
}
async function docMenu(x) {
  const o = open_(), u = U(), v = await sheet(`<div class="box">${[['meta', 'التفاصيل', o ? 'الرقم والكلمات الدلالية والأشخاص' : 'الكلمات الدلالية والأشخاص'], ...(o ? [['next', 'فصل جديد بعد ده', ''], ['join', 'ضم فصول', 'في فصل واحد، وعناوينهم تبقى عناوين فرعية'], ['cover', 'المقال الظاهر', 'اللي بيبان لما الوضع العادي يكون شغال']] : [])].map(a => `<button class="it" data-v="${a[0]}"><div>${a[1]}${a[2] ? `<small>${a[2]}</small>` : ''}</div></button>`).join('')}<button class="it red" data-v="del"><div>حذف ${u.the}</div></button></div>`);
  if (v === 'meta') return detail(x); if (v === 'next') return newChapter(pos(x) + 1); if (v === 'join') return joinSheet(x);
  if (v === 'cover') { const n = await coverSheet(x), a = n && freeArts().find(k => k.title === n.t && k.body === n.b);
    // اختار مقال فاضي من مقالاته: الفصل ياخده، والمقال القديم لو بتاعه هو يرجع فاضي
    if (a) { giveArt(x, a); persist(); if (page === 'view') view(x.id); }
    else if (n) { if (n.t !== x.title || n.b !== x.body) { delete x.h; delete x.m; delete x.up; const c = COVERS.find(k => k.t === n.t); if (c && n.b.startsWith(c.b)) delete x.man; } x.title = n.t; x.body = n.b; putH(x, x.h || artH(x.body)); grow(x, words(plain.get(x.id).b)); persist(); if (page === 'view') view(x.id); } }
  if (v === 'del' && await ask(`حذف ${u.the}؟`, o ? 'هتلاقيه في المحذوفات في الإعدادات لو حبيت ترجعه.' : escH(ttl(x)), 'حذف', 1)) { if (x.p) x.del = 1; else S.items = S.items.filter(y => y !== x); if (!o) plain.delete(x.id); persist(); home(); }
}
function coverSheet(x, note) {
  return new Promise(res => {
    let out = null;
    sheet(`<h2>المقال الظاهر</h2><p>${note || 'عدّله أو اختار مقال تاني. الفصل نفسه مش هيتغير.'}</p><div class="fld"><input id="ct" placeholder="عنوان المقال" aria-label="عنوان المقال"></div><div class="fld"><textarea id="cb" rows="8" placeholder="نص المقال" aria-label="نص المقال"></textarea></div><div class="btns"><button class="btn p" id="cs">حفظ</button><button class="btn" id="cn">مقال تاني</button></div>`, l => {
      const t = l.querySelector('#ct'), b = l.querySelector('#cb'); t.value = x.title; b.value = x.body;
      let i = 0; const mine = freeArts().filter(k => k !== x); l.querySelector('#cn').onclick = () => { const a = mine[i++], c = a ? { t: a.title, b: a.body } : freeCover(t.value); if (!c) return toast('مفيش مقالات جاهزة تانية'); t.value = c.t; b.value = c.b; };
      l.querySelector('#cs').onclick = () => { if (!t.value.trim() || !b.value.trim()) return toast('اكتب العنوان والنص'); out = { t: strip(t.value), b: strip(b.value) }; sheetDone(1); };
    }).then(() => res(out));
  });
}
function settings() {
  page = 'settings'; look(); const o = open_(), del = S.items.filter(x => x.p && x.del);
  const it = (id, t, s) => `<button class="it" id="${id}"><div>${t}<small>${s}</small></div></button>`;
  app.innerHTML = `<div class="page"><header class="sub"><button class="ic" id="bk" aria-label="رجوع">${ic('back')}</button><h1>الإعدادات</h1></header><main>
  <h3>العرض</h3>${bgRow('data-bg')}
  <h3>اضف API</h3><div class="fld"><input id="api" type="${PT}" dir="auto" placeholder="API key" aria-label="API key" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="ic" id="ey" aria-label="إظهار">${ic('eye')}</button></div><div class="box">${it('cp', 'Change API', 'تغيير المفتاح الحالي بمفتاح جديد')}</div>
  <h3>التفاصيل</h3><div class="box">${it('fs', 'الحقول', 'حقولك الخاصة في تفاصيل كل ' + U().a)}</div>
  ${window.WEB ? WEB.row(it) : ''}<h3>البيانات</h3><div class="box">${it('bx', 'تصدير البيانات', 'نسخة كاملة من التطبيق في ملف واحد')}${it('bi', 'استيراد البيانات', 'من نسخة صدرتها قبل كده')}${it('ba', 'إضافة مقالات من ملف', 'ملف نصي فيه مقال أو أكتر، والمكرر مش بيتضاف')}${before ? it('bu', 'تراجع عن آخر استيراد أو نقل أو ضم', 'البيانات ترجع زي ما كانت قبله') : ''}</div>
  ${o ? `<h3>قفل الفصول بعد ما تسيب التطبيق</h3><div class="chk" id="lk">${LOCKS.map(l => `<button data-lk="${l[0]}" aria-pressed="${l[0] === lockMin()}" class="${l[0] === lockMin() ? 'on' : ''}">${l[1]}</button>`).join('')}</div><h3>الفصول المشفرة</h3><div class="box">${movable().mine.length && (movable().old.length || movable().rest.length) ? it('mv', 'نقل الفصول لمقالاتك', 'ورا مقالاتك الفاضية بالترتيب، ومسح المقالات القديمة') : ''}${it('ex', 'تصدير المقالات المشفرة', 'ملف zip فيه كل فصل جوه مقاله')}${it('al', 'تصدير الألجوريذم والباسورد', 'ملف منفصل، الباسورد مكتوب فيه صريح')}${it('im', 'استيراد مقالات مشفرة', 'لو الملف بباسورد تاني هيطلبه منك')}</div>
  ${del.length ? `<h3>المحذوفات</h3><div class="box">${del.map(x => `<button class="it" data-del="${x.id}"><div>${esc(maskT(plain.get(x.id).t) || 'بدون عنوان')}<small>${esc(x.title)}</small></div></button>`).join('')}</div>` : ''}` : ''}</main>${quickBtn()}</div>`;
  app.querySelectorAll('[data-lk]').forEach(b => b.onclick = () => { S.lk = +b.dataset.lk; persist(); app.querySelectorAll('[data-lk]').forEach(z => { z.classList.toggle('on', z === b); z.setAttribute('aria-pressed', z === b); }); });
  $('#cp').onclick = changeApi; $('#fs').onclick = fieldsSheet; $('#bx').onclick = backup; if (window.WEB) WEB.bind(); $('#bi').onclick = $('#ba').onclick = () => N.pickFile(); if (before) $('#bu').onclick = async () => { if (await ask('تراجع؟', 'البيانات هترجع زي ما كانت قبل آخر استيراد أو نقل أو ضم، وأي كتابة بعده هتروح.', 'تراجع')) swapIn(before, null); }; if (o && $('#qk')) $('#qk').onclick = quick; const paintBg = () => app.querySelectorAll('[data-bg]').forEach(b => b.classList.toggle('on', b.dataset.bg === S.bg)); paintBg();
  $('#bk').onclick = back; $('#ey').onclick = () => { const a = $('#api'); if (PT !== 'password') a.classList.toggle('sec'); else a.type = a.type === 'password' ? 'text' : 'password'; };
  $('#api').onkeydown = e => { if (e.key === 'Enter') back(); };
  app.querySelectorAll('[data-bg]').forEach(b => b.onclick = () => { S.bg = b.dataset.bg; persist(); look(); paintBg(); });
  if (wide()) WIDE.page(); if (!o) return;
  if ($('#mv')) $('#mv').onclick = moveArts; $('#ex').onclick = exportAll; $('#im').onclick = () => N.pickFile();
  $('#al').onclick = async () => { if (await ask('تصدير الباسورد؟', 'أي حد معاه الملف ده والمقالات المشفرة يقدر يقرا القصة. احفظهم في مكانين مختلفين.', 'تصدير')) N.saveFile('algorithm.py', b64(te.encode(algoFile(pw)))); };
  app.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    const x = find(b.dataset.del), v = await sheet(`<h2>${esc(plain.get(x.id).t)}</h2><div class="btns"><button class="btn p" data-v="r">استرجاع</button><button class="btn d" data-v="d">حذف نهائي</button></div>`);
    if (v === 'r') delete x.del; else if (v === 'd' && await ask('حذف نهائي؟', stock(x) ? 'الفصل مش هيرجع بعد كده.' : 'الفصل مش هيرجع بعد كده. المقال اللي قدامه هيفضل موجود وفاضي.', 'حذف', 1)) { if (stock(x)) S.items = S.items.filter(y => y !== x); else { delete x.p; delete x.del; } plain.delete(x.id); } else return;
    persist(); settings();
  });
}

// ---------- الباسورد والقفل ----------
function lock() { $('#toast').classList.remove('on'); $('#toast').textContent = ''; key = null; pw = null; loadArticles(); persist(); }
async function checkKey(v) { const k = await deriveKey(v, unb64(S.vault.salt)); try { await unseal(k, unb64(S.vault.check)); return k; } catch (e) { return null; } }
async function openAll(k, v) {
  const m = new Map(); for (const x of S.items) if (x.p) { const c = await unseal(k, unb64(x.p)); c.h = c.h ? clean(doc(c.h)) : fromText(c.b); c.cr = c.cr || born({ id: c.id }); m.set(x.id, c); }
  const d = normD(S.dict ? await unseal(k, unb64(S.dict)) : newDict()), df = S.draft ? await unseal(k, unb64(S.draft)) : null;
  plain = m; D = d; draft = df; key = k; if (v) pw = v; remask(); S.items.forEach(x => x.p && grow(x, words(m.get(x.id).b)));
}
async function apply(v) {            // بتتنفذ عند الخروج من الإعدادات. الخانة ما بتتحفظش في أي حالة
  if (!v) return true;
  if (open_()) { if (v !== pw) { await flush(); lock(); } toast('تم الحفظ'); return true; }
  if (!S.vault) {
    if ([...v].length < 8) { toast('المفتاح لازم يكون 8 حروف أو أكتر'); return false; }
    const c = await secret('تأكيد المفتاح', 'اكتبه مرة تانية. لو ضاع مفيش طريقة لاسترجاعه.');
    if (c === null) return false;
    if (c !== v) { toast('المفتاحين مش زي بعض'); return false; }
    busy(1); await flush(); const salt = rnd(16), k = await deriveKey(v, salt);
    S.vault = { salt: b64(salt), check: b64(await seal(k, salt, 'ok')) }; key = k; pw = v; plain = new Map(); D = newDict(); draft = null; css(); persist(); busy(0); toast('تم الحفظ'); return true;
  }
  busy(1);
  try {
    await flush(); const k = await checkKey(v);
    if (k) {
      await openAll(k, v); persist(); if (draft) setTimeout(offerDraft, 60);
    }
    toast('تم الحفظ');
  } catch (e) { toast('حصل خطأ، جرب تاني'); } finally { busy(0); }
  return true;
}
const secret = (h, p) => new Promise(res => { let v = null; sheet(`<h2>${h}</h2><p>${p}</p><div class="fld"><input id="sc" type="${PT}" dir="auto" autocomplete="off" aria-label="${h}"></div><div class="btns"><button class="btn p" id="so">تمام</button><button class="btn" data-v="">إلغاء</button></div>`, l => { const i = l.querySelector('#sc'); i.focus(); l.querySelector('#so').onclick = () => { v = i.value; sheetDone(1); }; }).then(() => res(v)); });
async function changeApi() {
  if (!S.vault) return toast('مفيش مفتاح مضاف لسه');
  const o = await secret('المفتاح الحالي', 'اكتب المفتاح المستخدم دلوقتي.'); if (o === null) return;
  busy(1); const ok = await checkKey(o); busy(0); if (!ok) return toast('المفتاح الحالي غير صحيح');
  const a = await secret('المفتاح الجديد', '8 حروف أو أكتر.'); if (a === null) return;
  if ([...a].length < 8) return toast('المفتاح لازم يكون 8 حروف أو أكتر');
  const b = await secret('تأكيد المفتاح الجديد', 'اكتبه مرة تانية. لو ضاع مفيش طريقة لاسترجاعه.'); if (b === null) return; if (a !== b) return toast('المفتاحين مش زي بعض');
  busy(1); await flush(); const old = { dict: S.dict, draft: S.draft, vault: S.vault, p: new Map(S.items.map(x => [x, x.p])) };
  try {
    const salt = rnd(16), k = await deriveKey(a, salt), re = async p => p ? b64(await seal(k, salt, await unseal(ok, unb64(p)))) : p, n = new Map();
    for (const x of S.items) if (x.p) n.set(x, await re(x.p));
    const nd = await re(S.dict), nf = await re(S.draft), check = b64(await seal(k, salt, 'ok'));
    n.forEach((p, x) => x.p = p); S.dict = nd; S.draft = nf; S.vault = { salt: b64(salt), check };
    if (!persist()) throw 0; persist(); if (open_()) { key = k; pw = a; } toast('المفتاح اتغير');
  } catch (e) { old.p.forEach((p, x) => { if (p) x.p = p; }); S.dict = old.dict; S.draft = old.draft; S.vault = old.vault; toast('ما اتغيرش، المفتاح القديم شغال'); }
  busy(0); settings();
}

// ---------- تصدير واستيراد ----------
const fname = s => s.replace(/[\\/:*?"<>|\n]/g, ' ').trim().slice(0, 60);
async function exportAll() {
  busy(1); await flush(); await new Promise(r => setTimeout(r, 30));
  const own = S.items.filter(x => !x.p && (!x.seed || x.h || x.m) && (x.title || x.body)), all = [...chapters(), ...own];
  if (!all.length) { busy(0); return toast('مفيش حاجة تتصدر'); }
  const sl = unb64(S.vault.salt), out = new Map(), ad = pubD(S.adict), extra = x => { const a = {}; for (const k of ['h', 'm', 'up', 'man']) if (x[k]) a[k] = x[k]; return a; };
  for (const x of all) { if (x.p) { const c = plain.get(x.id), a = extra(x), q = { ...payload(x, c), b: toText(doc(c.h), D, true), d: pubD(D) }; if (Object.keys(a).length) { q.a = a; q.ad = ad; } out.set(x, await seal(key, sl, q)); }
    else out.set(x, await seal(key, sl, { k: 'a', id: x.id, t: x.title, b: x.body, h: x.h || flat(x.body), a: extra(x), d: ad })); }
  const z = zip(all.map((x, i) => ({ name: `${String(i + 1).padStart(3, '0')} - ${fname(x.title)}.txt`, data: te.encode(x.title + '\n\n' + hide(x.body || ' ', out.get(x))) })));
  busy(0); N.saveFile('maqalat.zip', b64(z));
}
window.onSaved = ok => toast(ok ? 'الملف اتحفظ' : 'الملف ما اتحفظش');
// نسخة كاملة: نفس ملف التطبيق زي ما هو على الموبايل، واللي متشفر فيه بيفضل متشفر
let before = null;
async function backup() { await flush(); N.saveFile('maqalat-backup.json', b64(te.encode(JSON.stringify({ maqalat: 1, at: Date.now(), data: S })))); }
function sanState(d) {
  if (!d || !Array.isArray(d.items)) return null; const str = v => typeof v === 'string' ? v : '', B = v => typeof v === 'string' && /^[A-Za-z0-9+/=]+$/.test(v) ? v : undefined, ids = new Set(), r = { v: 1, size: Math.min(ZMAX, Math.max(ZMIN, +d.size || 19)), vault: d.vault && B(d.vault.salt) && B(d.vault.check) ? { salt: d.vault.salt, check: d.vault.check } : null, items: [] };
  for (const x of d.items) { if (!x || !OKID.test(x.id || '') || ids.has(x.id)) continue; ids.add(x.id); const o = { id: x.id, title: strip(str(x.title)), body: strip(str(x.body)) }; if (B(x.p) && r.vault) o.p = x.p; if (str(x.h)) o.h = clean(doc(x.h)); if (x.m) o.m = cleanM(x.m); for (const k of ['cr', 'up']) if (+x[k]) o[k] = +x[k]; for (const k of ['del', 'seed', 'man']) if (x[k]) o[k] = 1; r.items.push(o); }
  if (r.vault) { if (B(d.dict)) r.dict = d.dict; if (B(d.draft)) r.draft = d.draft; } if (Array.isArray(d.ao)) r.ao = d.ao.filter(i => ids.has(i)); if (d.adict) r.adict = d.adict; const a = d.adraft; if (a && typeof a.h === 'string') r.adraft = { id: a.id && ids.has(a.id) ? a.id : null, t: str(a.t), h: clean(doc(a.h)) };
  const q = d.rd || {}, n = v => [0, 1, 2].includes(v) ? v : 1; r.rd = { f: FONTS.some(f => f[0] === q.f) ? q.f : 'plex', lh: n(q.lh), ps: n(q.ps), mg: n(q.mg), al: q.al === 'justify' ? 'justify' : 'start' }; r.bg = BG[d.bg] ? d.bg : 'day'; return r;
}
function swapIn(json, keep) { const old = JSON.stringify(S), n = JSON.parse(json); n.lk = S.lk; S = n; key = null; pw = null; loadArticles(); if (!persist()) { S = JSON.parse(old); loadArticles(); home(); return; } before = keep; home(); toast('البيانات اترجعت'); }
async function restore(o) {
  const n = o && o.maqalat === 1 && sanState(o.data); if (!n || !n.items.length) return toast('الملف ده مش نسخة بيانات');
  const c = l => num(l.filter(x => !x.del).length); await flush();
  if (!await ask('استيراد البيانات؟', `النسخة فيها ${c(n.items)} مقال، بتاريخ ${nice(day(+o.at || 0)) || 'مش معروف'}. هتحل محل الموجود دلوقتي (${c(S.items)} مقال). تقدر تتراجع من الإعدادات لحد ما تقفل التطبيق.`, 'استيراد', 1)) return;
  swapIn(JSON.stringify(n), JSON.stringify(S));
}
// مقالات من ملف نصي: كل عنوان # أو ## مقال، و### عنوان فرعي. من غير عناوين: أول سطر هو العنوان
const artTitle = t => strip(t).replace(/\*\*/g, '').replace(/^#+\s*/, '').replace(/^المقال\s*(رقم\s*)?[\d٠-٩]+\s*[:：.\-–)]\s*/, '').trim();
function mdHTML(L) {
  const inl = t => escH(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'), o = []; let st = []; // st = القوايم المفتوحة: [المسافة قبلها، نوعها]
  const end = (n = 0) => { while (st.length > n) o.push(`</${st.pop()[1]}>`); };
  for (const l of L) { const t = l.trim(); let m; if (!t || /^(-{3,}|\*{3,})$/.test(t)) continue;
    if (m = /^(?:([-*•])|\d+[.)])\s+(.+)$/.exec(t)) { const k = m[1] ? 'ul' : 'ol', w = l.replace(/\t/g, '    ').search(/\S/); while (st.length > 1 && w < st[st.length - 1][0]) end(st.length - 1); let p = st[st.length - 1]; if (p && w <= p[0] + 1 && p[1] !== k) { end(st.length - 1); p = st[st.length - 1]; if (p && w <= p[0]) p = null; } if (!p || w > p[0] + 1) { o.push(`<${k}>`); st.push([w, k]); } o.push(`<li>${inl(m[2])}</li>`); continue; }
    end(); m = /^#{1,6}\s+(.+)$/.exec(t); o.push(m ? `<p data-k="hd">${inl(m[1].replace(/\*\*/g, ''))}</p>` : `<p>${inl(t)}</p>`); }
  end(); return clean(doc(o.join('')));
}
function parseArts(s) {
  const L = s.replace(/\r\n?/g, '\n').split('\n'), at = n => L.flatMap((l, i) => new RegExp(`^#{${n}}\\s+\\S`).test(l) ? [i] : []), a = at(1), b = at(2), first = L.findIndex(l => l.trim()); if (first < 0) return [];
  const gap = a.length === 1 && b.length && a[0] === first && !L.slice(a[0] + 1, b[0]).some(l => l.trim() && !/^-{3,}$/.test(l.trim())), h = a.length > 1 || a.length && !gap ? a : b.length && (gap || b[0] === first) ? b : [first];
  return h.map((i, k) => ({ t: artTitle(L[i]), h: mdHTML(L.slice(i + 1, h[k + 1])) })).filter(x => x.t && doc(x.h).textContent.trim());
}
async function addArts(s) {
  const l = parseArts(s), have = new Set(S.items.map(x => bare(x.title))), A = S.adict = normD(S.adict || newDict(1), 1), ws = live(A).filter(w => !w.ask), n = l.filter(x => { const k = bare(x.t); return !have.has(k) && have.add(k); }), old = S.items;
  if (!l.length) return toast('الملف ده مفيهوش مقالات'); if (!n.length) return toast(`كل المقالات دي موجودة قبل كده (${num(l.length)})`);
  if (!await ask('إضافة مقالات؟', `${num(n.length)} مقال جديد${l.length > n.length ? `، و${num(l.length - n.length)} موجودين قبل كده` : ''}:<br>${n.slice(0, 8).map(x => escH(x.t)).join('<br>')}${n.length > 8 ? '<br>…' : ''}`, 'أضف')) return;
  await flush(); const now = Date.now(); S.items = [...old, ...n.map((a, i) => { const r = doc(a.h); wrap(scan(r, ws)); const x = { id: uid(), title: a.t, body: toText(r, A), man: 1, cr: now + i }; putH(x, clean(r)); return x; })];
  if (!persist()) { S.items = old; return; } if (!open_()) loadArticles(); toast(`اتضاف ${num(n.length)} مقال`); if (page === 'settings') settings();
}
window.onPicked = async data => {
  if (!data) return; const raw = unb64(data);
  if (raw[0] === 123) { let o = null; try { o = JSON.parse(td.decode(raw)); } catch (e) { } return restore(o); }
  if (raw[0] !== 80 || raw[1] !== 75) { const s = td.decode(raw); if (/[\0\ufffd]/.test(s)) return toast('الملف ده مش مفهوم'); if (!/[\u200b\u2060]/.test(s)) return addArts(s); }
  if (!open_()) return toast('الملف ده مش نسخة بيانات'); busy(1);
  let add = 0, dup = 0, bad = 0;
  try {
    const u = unb64(data), files = u[0] === 80 && u[1] === 75 ? await unzip(u) : [{ name: 'x.txt', data: u }], keys = {};
    files.sort((a, b) => a.name < b.name ? -1 : 1);
    for (const f of files) {
      if (!/\.txt$/i.test(f.name)) continue;
      const s = td.decode(f.data).replace(/\r\n/g, '\n'), vis = strip(s), n = vis.indexOf('\n'), title = (n < 0 ? vis : vis.slice(0, n)).trim(), body = n < 0 ? '' : vis.slice(n + 1).replace(/^\n/, '');
      const p = reveal(s);
      if (!p) { if (/[\u200b\u2060]/.test(s)) { bad++; continue; } if (S.items.some(x => x.title === title && x.body === body)) dup++; else { S.items.push({ id: uid(), title, body }); add++; } continue; }
      try {
        const sl = b64(saltOf(p)); let c = null;
        if (!(sl in keys)) { let k = sl === S.vault.salt ? key : await deriveKey(pw, saltOf(p));
          for (;;) { try { c = await unseal(k, p); break; } catch (e) { busy(0); const v = await secret('مفتاح الملف', 'الملف ده متشفر بمفتاح تاني. اكتبه.'); if (v === null) { k = null; busy(1); break; } busy(1); k = await deriveKey(v, saltOf(p)); if (await unseal(k, p).then(() => 0, () => 1)) toast('المفتاح غير صحيح'); } } keys[sl] = k; }
        if (!keys[sl]) { bad++; continue; } c = c || await unseal(keys[sl], p); const A = S.adict = normD(S.adict || newDict(1), 1), ex = c.a || {};
        const art = (x, d) => { if (ex.h) x.h = mergeDict(A, d, clean(doc(ex.h))); if (ex.m) x.m = cleanM(ex.m); if (+ex.up) x.up = +ex.up; if (ex.man) x.man = 1; };
        if (c.k === 'a') { const e = S.items.find(x => !x.p && x.title === title && x.body === body); if (c.d && !ex.h) mergeDict(A, c.d, ''); if (e) { art(e, c.d); dup++; } else { const x = { id: find(c.id) ? uid() : c.id, title, body: body.trim() ? body : '' }; art(x, c.d); S.items.push(x); add++; } continue; }
        let h = c.h ? clean(doc(c.h)) : fromText(c.b); if (c.d) h = mergeDict(D, c.d, h); const b = toText(doc(h), D);
        const same = S.items.some(x => x.p && plain.get(x.id).t === c.t && plain.get(x.id).b === b); if (same) { dup++; continue; }
        const x = { id: find(c.id) || !OKID.test(c.id) ? uid() : c.id, title, body, p: '-' }; art(x, c.ad); plain.set(x.id, { t: String(c.t), b, h, m: cleanM(c.m), cr: +c.cr || born({ id: c.id }), up: +c.up || 0 }); await store(x); S.items.push(x); add++;
      } catch (e) { bad++; }
    }
    S.dict = await sealB(D); remask(); persist(); busy(0); toast(`اتضاف ${add}، موجود قبل كده ${dup}، ما اتفكش ${bad}`);
  } catch (e) { busy(0); toast('الملف ده مش مفهوم'); }
  if (page === 'settings') settings();
};

// ---------- رجوع وخلفية ----------
let moving = false;
async function back() {
  if (moving) return; 
  if (layer.innerHTML) { if (sheetDone) sheetDone(null); return; }
  if (ddClose) return ddClose();
  moving = true;
  try {
    if (page === 'home') return N.exit();
    if (page === 'settings') { if (await apply($('#api').value) === false) return; return home(); }
    if (page === 'edit') return leave();
    home();
  } finally { moving = false; }
}
window.goBack = back;
// ---------- قفل الفصول بعد الخروج ----------
const LOCKS = [[0, 'فورًا'], [1, 'دقيقة'], [5, '5 دقايق']], lockMin = () => LOCKS.some(l => l[0] === S.lk) ? S.lk : 5;
let lockT = 0, fileAt = 0, wait_ = 5;
for (const k of ['pickFile', 'saveFile']) { const f = N[k]; if (!window.Native || window.WEB) N[k] = (...a) => { fileAt = Date.now(); return f.apply(N, a); }; }
// لو فيه تشفير أو تصدير شغال يستنى لما يخلص
async function lockIdle() { while (layer.querySelector('.busy')) await new Promise(r => setTimeout(r, 200)); return quick(); }
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) {
    hiddenAt = Date.now(); const a = $('#api'), v = a && a.value;
    if (page === 'edit') queueDraft(true); await flush();
    if (a && open_() && v && v !== pw) return quick();
    // اختيار ملف أو حفظه بيطلّع من التطبيق لحظة، وده مش خروج
    const m = Date.now() - fileAt < 3000 ? 5 : lockMin(); clearTimeout(lockT); if (document.hidden && open_()) { wait_ = m; if (m) lockT = setTimeout(lockIdle, m * 60000); else lockIdle(); }
  } else { clearTimeout(lockT); if (open_() && Date.now() - hiddenAt >= wait_ * 60000) lockIdle(); }
});
