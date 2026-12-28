'use strict';
// ---------- التفاصيل والترتيب والفلتر ----------
const num = n => n.toLocaleString('en'), day = t => { if (!t) return ''; const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const nice = s => s ? s.split('-').reverse().join('/') : '';
// عدد مرات كل كلمة في النص وعدد سطور الحوار لكل متكلم
function stats(c) {
  if (c.sh === c.h && c.st) return c.st; const r = { w: {}, s: {} }; doc(c.h).querySelectorAll('[data-w],p[data-s]').forEach(e => { const g = e.dataset.w ? r.w : r.s, k = e.dataset.w || e.dataset.s; g[k] = (g[k] || 0) + 1; });
  Object.defineProperties(c, { st: { value: r, writable: true, configurable: true }, sh: { value: c.h, writable: true, configurable: true } }); return r;
}
const autos = () => [['w', 'عدد الكلمات'], ['t:p', 'الأشخاص'], ['t:l', 'الأماكن'], ...D.types.filter(t => !['p', 'l'].includes(t.id)).map(t => ['t:' + t.id, t.n]), ['cr', 'تاريخ الإنشاء'], ['up', 'آخر تعديل']];
const wordOf = id => id === 'me' ? { id: 'me', w: 'أنا', ty: 'p', col: D.me.col } : (w => w && MM ? { ...w, w: mk(w) } : w)(D.words.find(w => w.id === id && !w.del));
function byType(c, ty) { const s = stats(c), ids = new Set([...Object.keys(s.w), ...Object.keys(s.s)]); return [...ids].map(wordOf).filter(w => w && w.ty === ty).map(w => ({ w, n: s.w[w.id] || 0, l: s.s[w.id] || 0 })).sort((a, b) => b.n + b.l - a.n - a.l); }
// ---------- تاريخ أحداث الفصل ----------
const MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const evOf = x => { const t = open_() && (plain.get(x.id).m || {}).ev; return evOk(t) ? t : ''; }, evKey = (t, e) => { const [y, m, d] = t.split('-').map(Number); return y * 1e4 + (m || (e ? 99 : 0)) * 100 + (d || (e ? 99 : 0)); };
const evNice = t => { const [y, m, d] = t.split('-').map(Number); return [d, m && MON[m - 1], y].filter(Boolean).join(' '); };
const evDay = t => { const [y, m, d] = t.split('-').map(Number); if (!d) return ''; const z = new Date(2000, m - 1, d); z.setFullYear(y); return z.toLocaleDateString('ar-EG', { weekday: 'long' }); };
const evIn = (id, t) => { const [y, m, d] = (t || '').split('-'); return `<div class="ev" id="${id}">${[['d', 'يوم', d], ['m', 'شهر', m], ['y', 'سنة', y]].map(([k, n, v]) => `<div class="fld"><input data-e="${k}" inputmode="numeric" maxlength="${k === 'y' ? 4 : 2}" placeholder="${n}" aria-label="${n}" value="${v || ''}" autocomplete="off"></div>`).join('')}</div>`; };
// f(التاريخ أو ''، الملاحظة): بتتنادى مع كل كتابة
function evBind(h, f) {
  const g = k => h.querySelector(`[data-e=${k}]`), I = ['d', 'm', 'y'].map(g);
  I.forEach((i, n) => { i.onfocus = () => i.select(); i.oninput = () => { const v = i.value.replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632).replace(/\D/g, ''); if (v !== i.value) i.value = v; if (n < 2 && v.length === 2 && document.activeElement === i) I[n + 1].focus();
    const [d, m, y] = I.map(z => +z.value || 0), t = y ? [y, ...(m ? [m, ...(d ? [d] : [])] : [])].join('-') : ''; f(evOk(t) && !(d && !m) ? t : '', !y ? (d || m ? 'اكتب السنة عشان التاريخ يتحفظ.' : '') : d && !m ? 'اكتب الشهر كمان.' : !evOk(t) ? 'التاريخ ده مش موجود.' : ''); }; });
}
// سطر واحد تحت العنوان
function metaLine(x) { const c = plain.get(x.id), who = byType(c, 'p').filter(z => z.w.id !== 'me').slice(0, 3).map(z => z.w.w); return [num(words(c.b)) + ' كلمة', ...who].join('، '); }
const splitTags = s => [...new Set(s.split(/[,،\n]/).map(t => t.trim()).filter(Boolean))];
const tagsOf = (x, f = 'kw') => [].concat((plain.get(x.id).m || {})[f] || []);
const allTags = f => { const m = new Map(); for (const x of docs()) for (const t of tagsOf(x, f)) m.set(t, (m.get(t) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
// قايمة منسدلة ببحث. o: items() → [قيمة, اسم, عدد] و has و flip و make (اختياري لإضافة جديد)
function pickList(host, o) {
  host.innerHTML = `<div class="fld"><input class="pq" placeholder="${o.ph}" aria-label="${o.ph}" autocomplete="off"></div><div class="pl"></div>`; const q = host.querySelector('.pq'), l = host.querySelector('.pl'), first = o.items().sort((a, b) => o.has(b[0]) - o.has(a[0])).map(i => i[0]); // الترتيب يثبت طول ما القايمة مفتوحة
  const draw = () => { const m = new Map(o.items().map(i => [i[0], i])), t = q.value.trim(), b = s => bare(s).toLowerCase(), ks = [...first.filter(k => m.has(k)), ...[...m.keys()].filter(k => !first.includes(k))].filter(k => b(m.get(k)[1]).includes(b(t))), y = l.scrollTop;
    l.innerHTML = (o.make && t && ![...m.values()].some(i => b(i[1]) === b(t)) ? `<button class="po mk">+ أضف "${escH(t)}"</button>` : '') + ks.map(k => { const i = m.get(k), on = o.has(k); return `<button class="po${on ? ' on' : ''}" role="checkbox" aria-checked="${on}" data-x="${escH(k)}"><span class="bx">${on ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 4 4L19 7"/></svg>' : ''}</span><span>${escH(i[1])}</span><small>${num(i[2])}</small></button>`; }).join('') || (l.innerHTML || `<p class="pe">${t ? 'مفيش حاجة بالاسم ده' : 'القايمة فاضية'}</p>`);
    if (!l.children.length) l.innerHTML = `<p class="pe">${t ? 'مفيش حاجة بالاسم ده' : o.make ? 'اكتب كلمة عشان تضيفها' : 'القايمة فاضية'}</p>`; l.scrollTop = y;
    l.querySelectorAll('[data-x]').forEach(z => z.onclick = () => { o.flip(z.dataset.x); draw(); }); const mk = l.querySelector('.mk'); if (mk) mk.onclick = () => { (o.whole ? [t] : splitTags(t)).forEach(o.make); q.value = ''; draw(); }; };
  q.oninput = draw; if (o.make) q.onkeydown = e => { if (e.key === 'Enter' && q.value.trim()) { e.preventDefault(); (o.whole ? [q.value.trim()] : splitTags(q.value)).forEach(t => { if (!o.has(t)) o.make(t); }); q.value = ''; draw(); } }; draw();
}
// ---------- فلتر القايمة: أشخاص وكلمات دلالية ----------
const inDoc = (x, g) => g === 'p' ? byType(plain.get(x.id), 'p').map(z => z.w.id).filter(i => i !== 'me') : tagsOf(x);
const qOff = q => !q.p.length && !q.k.length && !q.s && !q.a && !q.b;
const inTime = (x, q) => { if (!q.a && !q.b) return true; const t = evOf(x); return !!t && (!q.a || evKey(t, 1) >= evKey(q.a)) && (!q.b || evKey(t) <= evKey(q.b, 1)); };
const hit = (x, q) => !q || inTime(x, q) && ['p', 'k'].every(g => { const h = inDoc(x, g); return q[g].every(v => h.includes(v)); });
function filterBar() {
  const T = { p: 'الأشخاص', k: 'كلمات دلالية', t: 'الزمن' }, opts = g => { const m = new Map(), q = D.q || { p: [], k: [] }; for (const x of docs()) for (const v of inDoc(x, g)) m.set(v, (m.get(v) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]).map(([v]) => [v, g === 'p' ? wordOf(v).w : maskT(v), docs().filter(x => hit(x, { ...q, [g]: [...new Set([...q[g], v])] })).length]); };
  const ok = { p: new Set(opts('p').map(i => i[0])), k: new Set(opts('k').map(i => i[0])) }; if (D.q) { for (const g of ['p', 'k']) D.q[g] = D.q[g].filter(v => ok[g].has(v)); if (!docs().some(evOf)) for (const k of ['s', 'a', 'b']) delete D.q[k]; if (qOff(D.q)) delete D.q; }
  let on = null; const dp = $('#dp'), ds = $('#ds'), has = (g, v) => !!D.q && D.q[g].includes(v), flip = (g, v) => { const q = D.q || (D.q = { p: [], k: [] }); q[g] = q[g].includes(v) ? q[g].filter(z => z !== v) : [...q[g], v]; done(); };
  const done = () => { if (D.q && qOff(D.q)) delete D.q; later(() => saveDict()); bar(); paintList(); place(); }, setT = (k, v) => { const q = D.q || (D.q = { p: [], k: [] }); if (v) q[k] = v; else delete q[k]; done(); };
  const place = () => { if (on) dp.style.top = ds.getBoundingClientRect().bottom + 6 + 'px'; };
  const show = g => { on = g; bar(); dp.hidden = !g; ddClose = g ? () => show(null) : null; if (g) { ($('#sm') || $('#mn')).scrollTop = 0; place(); if (g === 't') return timePanel(); pickList(dp, { ph: g === 'p' ? 'دور على شخص' : 'دور على كلمة', items: () => opts(g), has: v => has(g, v), flip: v => flip(g, v) }); } };
  const timePanel = () => { const q = D.q || {}; dp.innerHTML = `<div class="tp"><div class="lb">الترتيب</div><div class="chk">${[[0, 'رقم الفصل'], [1, 'من الأقدم'], [-1, 'من الأحدث']].map(([v, n]) => `<button data-s="${v}" class="${(q.s || 0) === v ? 'on' : ''}">${n}</button>`).join('')}</div><div class="lb">من</div>${evIn('ta', q.a)}<div class="lb">إلى</div>${evIn('tb', q.b)}<p id="tn"></p></div>`;
    dp.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { setT('s', +b.dataset.s); dp.querySelectorAll('[data-s]').forEach(z => z.classList.toggle('on', z === b)); });
    const msg = { a: '', b: '' }, up = (k, t, m) => { msg[k] = m; if (((D.q || {})[k] || '') !== t) setT(k, t); const z = D.q || {}; $('#tn').textContent = msg.a || msg.b || (z.a && z.b && evKey(z.a) > evKey(z.b, 1) ? 'البداية بعد النهاية.' : ''); }; evBind($('#ta'), (t, m) => up('a', t, m)); evBind($('#tb'), (t, m) => up('b', t, m)); };
  const tOn = docs().some(evOf), tChips = () => { const q = D.q || {}, r = [q.a && 'من ' + evNice(q.a), q.b && 'إلى ' + evNice(q.b)].filter(Boolean).join(' '); return [q.s && ['s', q.s > 0 ? 'من الأقدم' : 'من الأحدث'], r && ['r', r]].filter(Boolean).map(([k, n]) => `<button class="chip" data-tm="${k}" aria-label="شيل ${n}">${n}${ic('x')}</button>`).join(''); };
  const bar = () => { ds.innerHTML = ['p', 'k', 't'].filter(g => g === 't' ? tOn : ok[g].size).map(g => `<button class="ddb${on === g ? ' op' : ''}" data-g="${g}" aria-expanded="${on === g}"><span>${T[g]}${g !== 't' && D.q && D.q[g].length ? ` (${num(D.q[g].length)})` : ''}</span>${ic('dn')}</button>`).join('');
    $('#cs').innerHTML = D.q ? tChips() + ['p', 'k'].flatMap(g => D.q[g].map(v => `<button class="chip" data-g="${g}" data-x="${escH(v)}" aria-label="شيل ${escH(g === 'p' ? wordOf(v).w : maskT(v))}">${escH(g === 'p' ? wordOf(v).w : maskT(v))}${ic('x')}</button>`)).join('') : '';
    ds.querySelectorAll('[data-g]').forEach(b => b.onclick = e => { e.stopPropagation(); show(on === b.dataset.g ? null : b.dataset.g); }); $('#cs').querySelectorAll('[data-g]').forEach(b => b.onclick = e => { e.stopPropagation(); const g = on; flip(b.dataset.g, b.dataset.x); if (g) show(g); });
    $('#cs').querySelectorAll('[data-tm]').forEach(b => b.onclick = e => { e.stopPropagation(); const g = on; if (b.dataset.tm === 's') setT('s', 0); else { delete D.q.a; delete D.q.b; done(); } if (g) show(g); }); };
  dp.onclick = e => e.stopPropagation(); $('#ds').parentElement.parentElement.addEventListener('click', e => { if (on && !dp.contains(e.target)) { e.stopPropagation(); e.preventDefault(); show(null); } }, true); bar();
}
// ---------- الترتيب: سحب أو رقم ----------
function orderPage() {
  page = 'order'; ddClose = null; const o = open_();
  app.innerHTML = `<div class="page"><header class="sub"><button class="ic" id="bk" aria-label="رجوع">${ic('back')}</button><h1>رتّب ${U().thes}</h1><button class="hs" id="ok">تم</button></header><main id="mn"><p class="tip">اسحب من المقبض، أو دوس على الرقم واكتب الجديد.</p><div id="ol"></div></main>${quickBtn()}</div>`;
  $('#bk').onclick = $('#ok').onclick = home; if (o && $('#qk')) $('#qk').onclick = quick; const ol = $('#ol'), mn = $('#mn');
  const draw = f => { const l = docs(); ol.innerHTML = l.map((x, i) => `<div class="or" data-id="${x.id}"><input class="on_" type="number" inputmode="numeric" min="1" max="${l.length}" value="${i + 1}" aria-label="رقم ${escH(maskT(cleanT(plain.get(x.id).t)) || U().the)}"><b>${escH((o ? maskT(cleanT(plain.get(x.id).t)) : plain.get(x.id).t) || 'بدون عنوان')}</b><button class="ic gr" aria-label="انقل بالسحب أو بالأسهم">${ic('grip')}</button></div>`).join('');
    ol.querySelectorAll('.or').forEach(r => { const x = find(r.dataset.id), n = r.querySelector('.on_'), g = r.querySelector('.gr'); n.onfocus = () => n.select(); n.onkeydown = e => { if (e.key === 'Enter') n.blur(); };
      n.onchange = () => { const v = Math.round(+n.value), y = mn.scrollTop; if (v >= 1) { moveTo(x, v); persist(); } draw(x.id); mn.scrollTop = y; const t = ol.querySelector('.hl'); if (t) t.scrollIntoView({ block: 'nearest' }); };
      g.onkeydown = e => { const k = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (!k) return; e.preventDefault(); const p = pos(x) + k; if (p < 1 || p > docs().length) return; moveTo(x, p); persist(); draw(x.id); ol.querySelector('.hl .gr').focus(); };
      g.onpointerdown = e => { e.preventDefault(); let Y = e.clientY, raf; r.classList.add('dr'); // الصف نفسه ما بيتحركش من مكانه في الصفحة، الجيران هما اللي بيعدوا
        const step = () => { for (;;) { const p = r.previousElementSibling, q = r.nextElementSibling, pb = p && p.getBoundingClientRect(), qb = q && q.getBoundingClientRect(); if (pb && Y < pb.top + pb.height / 2) { r.after(p); continue; } if (qb && Y > qb.top + qb.height / 2) { r.before(q); continue; } break; } [...ol.children].forEach((c, i) => c.querySelector('.on_').value = i + 1); };
        const auto = () => { const b = mn.getBoundingClientRect(), d = Y < b.top + 70 ? -9 : Y > b.bottom - 90 ? 9 : 0; if (d) { const y = mn.scrollTop; mn.scrollTop += d; if (mn.scrollTop !== y) step(); } raf = requestAnimationFrame(auto); };
        const mv = z => { if (z.pointerId === e.pointerId) { Y = z.clientY; step(); } }, up = z => { if (z.pointerId !== e.pointerId) return; cancelAnimationFrame(raf); for (const [k, f] of [['pointermove', mv], ['pointerup', up], ['pointercancel', up]]) document.removeEventListener(k, f); if (!ol.isConnected) return; r.classList.remove('dr'); setOrder([...ol.children].map(c => find(c.dataset.id))); persist(); };
        document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up); auto(); }; if (f === x.id) r.classList.add('hl'); }); };
  draw(); if (wide()) WIDE.page();
}
// ---------- تفاصيل الفصل أو المقال: كل حاجة بتتحفظ أول ما تتغير ----------
async function detail(x) {
  const c = plain.get(x.id), o = open_(), show_ = k => !D.hid.includes(k); c.m = { ...(c.m || {}) }; let moved = 0;
  const keep = () => later(async () => { for (const k in c.m) if (c.m[k] === undefined || c.m[k] === '' || Array.isArray(c.m[k]) && !c.m[k].length) delete c.m[k]; await store(x); persist(); });
  const col = w => `var(--${w.col || (D.types.find(t => t.id === w.ty) || {}).col || 'ink'})`, ppl = show_('t:p') ? byType(c, 'p') : [], mx = Math.max(1, ...ppl.map(z => z.n + z.l));
  const other = D.types.filter(t => t.id !== 'p' && show_('t:' + t.id)).map(t => [t.id === 'l' ? 'الأماكن' : t.n, byType(c, t.id)]).filter(t => t[1].length);
  const dates = [show_('cr') && c.cr ? 'اتكتب ' + nice(day(c.cr)) : '', show_('up') && c.up ? 'آخر تعديل ' + nice(day(c.up)) : ''].filter(Boolean).join('، ');
  const field = f => f.t === 'tags' ? `<div class="lb">${escH(f.n)}</div><div class="chips" data-tc="${f.id}"></div><div class="tdd" data-td="${f.id}"></div>` : f.t === 'choice' || f.t === 'bool' ? `<div class="lb">${escH(f.n)}</div><div class="chk">${(f.t === 'bool' ? [['1', 'نعم'], ['0', 'لا']] : (f.o || []).map(v => [v, v])).map(v => `<button data-p="${f.id}" data-x="${escH(v[0])}" class="${String(c.m[f.id]) === v[0] ? 'on' : ''}">${escH(v[1])}</button>`).join('')}</div>` : `<div class="lb">${escH(f.n)}</div><div class="fld"><input data-i="${f.id}" type="${f.t}" ${f.t === 'number' ? 'inputmode="decimal" step="any"' : ''} value="${escH(String(c.m[f.id] == null ? '' : c.m[f.id]))}" aria-label="${escH(f.n)}" autocomplete="off"></div>`;
  await sheet(`<h2>${escH(o ? maskT(cleanT(c.t)) || 'التفاصيل' : c.t)}</h2>${show_('w') || dates ? `<p>${[show_('w') ? num(words(c.b)) + ' كلمة' : '', dates].filter(Boolean).join('، ')}</p>` : ''}
    ${o ? `<div class="nr"><span class="lb">رقم الفصل</span><div class="fld"><input id="dn" type="number" inputmode="numeric" min="1" max="${docs().length}" value="${pos(x)}" aria-label="رقم الفصل"></div><span class="lb">من ${num(docs().length)}</span></div><div class="lb">تاريخ الأحداث</div>${evIn('ev', c.m.ev)}<p id="en"></p>` : ''}
    ${D.f.filter(f => f.t === 'tags').map(field).join('')}
    ${ppl.length ? `<div class="lb">الأشخاص</div>${ppl.map(z => `<div class="pr"><div><b style="color:${col(z.w)}">${escH(z.w.w)}</b><small>${[z.n ? num(z.n) + ' ذكر' : '', z.l ? num(z.l) + ' حوار' : ''].filter(Boolean).join('، ')}</small></div><i style="width:${Math.round((z.n + z.l) / mx * 100)}%;background:${col(z.w)}"></i></div>`).join('')}` : ''}
    ${other.map(t => `<div class="lb">${escH(t[0])}</div><div class="chips">${t[1].map(z => `<span class="tg">${escH(z.w.w)} <i>${num(z.n)}</i></span>`).join('')}</div>`).join('')}
    ${D.f.filter(f => f.t !== 'tags').map(field).join('')}<div class="btns"><button class="btn" data-v="">إغلاق</button></div>`, l => {
    const n = l.querySelector('#dn'); if (n) { n.onfocus = () => n.select(); n.onchange = () => { const v = Math.round(+n.value); if (v >= 1) { moveTo(x, v); persist(); moved = 1; toast('بقى رقم ' + pos(x)); } n.value = pos(x); }; }
    if (o) { const en = l.querySelector('#en'), say = (t, m) => en.textContent = m || (t ? [evDay(t), evNice(t)].filter(Boolean).join(' ') : 'السنة لوحدها تكفي، والشهر واليوم لو عايز.'); say(evOf(x), ''); evBind(l.querySelector('#ev'), (t, m) => { say(t, m); if ((c.m.ev || '') !== t) { c.m.ev = t || undefined; keep(); } }); }
    l.querySelectorAll('[data-i]').forEach(i => i.oninput = () => { const f = D.f.find(z => z.id === i.dataset.i), t = i.value.trim(); c.m[f.id] = f.t === 'number' ? (t === '' || isNaN(+t) ? undefined : +t) : t || undefined; keep(); });
    l.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const on = b.classList.contains('on'); b.parentElement.querySelectorAll('button').forEach(z => z.classList.remove('on')); if (on) delete c.m[b.dataset.p]; else { c.m[b.dataset.p] = b.dataset.x; b.classList.add('on'); } keep(); });
    l.querySelectorAll('[data-td]').forEach(h => { const f = h.dataset.td, w = l.querySelector(`[data-tc="${f}"]`); let op = 0; const has = t => tagsOf(x, f).includes(t), flip = t => { c.m[f] = has(t) ? tagsOf(x, f).filter(z => z !== t) : [...tagsOf(x, f), t]; keep(); chips(); };
      const chips = () => { w.innerHTML = tagsOf(x, f).map(t => `<button class="chip" data-t="${escH(t)}" aria-label="شيل ${escH(maskT(t))}">${escH(maskT(t))}${ic('x')}</button>`).join(''); w.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { flip(b.dataset.t); if (op) list(); }); }, list = () => pickList(h.lastElementChild, { ph: 'دور أو اكتب كلمة جديدة', items: () => allTags(f).map(([t, k]) => [t, maskT(t), k]), has, flip, make: t => has(t) || flip(t) });
      h.innerHTML = `<button class="ddb"><span>اختار أو أضف</span>${ic('dn')}</button><div class="inl" hidden></div>`; h.firstElementChild.onclick = () => { op = !op; h.firstElementChild.classList.toggle('op', op); h.lastElementChild.hidden = !op; if (op) { list(); h.scrollIntoView({ block: 'nearest' }); } }; chips(); });
  }, 'dtl');
  await flush(); if (page === 'view' && cur === x.id) { const y = $('#mn').scrollTop; view(x.id); $('#mn').scrollTop = y; }
}
// ---------- ضم فصول في فصل واحد ----------
const headed = h => { const f = doc(h).firstElementChild; return !!f && f.dataset.k === 'hd'; }; // أوله عنوان فرعي: يعني اتضم قبل كده
// البيانات المجمعة: أقدم تاريخ، وكل الكلمات الدلالية من غير تكرار، والنصوص المختلفة جنب بعض، وغير كده أول قيمة مكتوبة
function joinM(ms) {
  const r = { ...ms[0] }, all = k => ms.map(m => m[k]).filter(v => v !== undefined && v !== '');
  for (const f of D.f) { const v = all(f.id); if (!v.length) continue; r[f.id] = f.t === 'tags' ? [...new Set(v.flat())] : f.t === 'text' ? [...new Set(v)].join('، ') : f.t === 'date' ? [...v].sort()[0] : v[0]; }
  const e = all('ev').filter(evOk).sort((a, b) => evKey(a) - evKey(b))[0]; if (e) r.ev = e; else delete r.ev; return r;
}
async function joinSheet(x) {
  if (!await needOff()) return;
  const c = plain.get(x.id), own = cleanT(c.t), rest = chapters().filter(y => y !== x), st = { t: own, h: !!own && !headed(c.h), l: [] };
  for (;;) {
    const v = await sheet(`<h2>ضم فصول</h2><div class="lb">عنوان الفصل المدمج</div><div class="fld"><input id="mt" aria-label="عنوان الفصل المدمج" autocomplete="off"></div>${own ? `<label class="occ"><input type="checkbox" id="mh"><span>«${escH(own)}» يبقى عنوان فرعي في أول الفصل</span></label>` : ''}
      ${rest.length ? `<div class="lb">الفصول اللي هتتضم تحته</div><p>دوس عليها بالترتيب اللي عايزه.</p>${rest.length > 8 ? '<div class="fld"><input id="mq" placeholder="دور على فصل" aria-label="دور على فصل" autocomplete="off"></div>' : ''}<div class="jl">${rest.map(y => `<button class="po" data-j="${y.id}" data-n="${escH(bare(ttl(y)))}" role="checkbox"><span class="bx"></span><span>${escH(ttl(y))}</span>${evOf(y) ? `<small>${evNice(evOf(y))}</small>` : ''}</button>`).join('')}</div>` : ''}
      <div class="btns"><button class="btn p" data-v="1" id="mb"></button><button class="btn" data-v="">إلغاء</button></div>`, l => {
      const q = l.querySelector('#mq'), mh = l.querySelector('#mh'), t = l.querySelector('#mt'), b = l.querySelector('#mb');
      const draw = () => { l.querySelectorAll('[data-j]').forEach(z => { const i = st.l.indexOf(z.dataset.j); z.classList.toggle('on', i >= 0); z.setAttribute('aria-checked', i >= 0); z.firstElementChild.textContent = i < 0 ? '' : num(i + 1); }); b.textContent = st.l.length ? `ضم ${num(st.l.length)}` : 'احفظ العنوان بس'; };
      t.value = st.t; t.onfocus = () => t.select(); t.oninput = () => st.t = t.value; if (mh) { mh.checked = st.h; mh.onchange = () => st.h = mh.checked; }
      if (q) q.oninput = () => l.querySelectorAll('[data-j]').forEach(z => z.hidden = !z.dataset.n.includes(bare(q.value)));
      l.querySelectorAll('[data-j]').forEach(z => z.onclick = () => { st.l = st.l.includes(z.dataset.j) ? st.l.filter(i => i !== z.dataset.j) : [...st.l, z.dataset.j]; draw(); }); draw(); });
    if (!v) return; const l = st.l.map(find), t = cleanT(st.t.trim()); if (!t) { toast('اكتب عنوان الفصل المدمج'); continue; }
    if (!l.length && !st.h && t === own) { toast('مفيش حاجة اتغيرت'); continue; }
    const d = draft && [x, ...l].find(y => y.id === draft.id); if (d) return toast(`فيه كتابة ما اتحفظتش في «${ttl(d)}»، احفظها الأول`);
    if (l.length && !await ask(`ضم ${num(l.length + 1)} فصول؟`, `<b>${escH(t)}</b><br>${[st.h || !headed(c.h) ? own : 'المكتوب فيه دلوقتي', ...l.map(y => cleanT(plain.get(y.id).t) || 'بدون عنوان')].filter(Boolean).map((n, i) => `${i + 1}. ${escH(n)}`).join('<br>')}<br><br>الفصول اللي اتضمت مش هتبقى لوحدها في القايمة، ومقالاتك اللي قدامها هترجع فاضية.`, 'ضم')) continue;
    return joinAll(x, t, st.h, l);
  }
}
async function joinAll(x, t, h, l) {
  await flush(); const old = JSON.stringify(S), pl = new Map([...plain].map(([k, v]) => [k, { ...v }])), c = plain.get(x.id), cs = l.map(y => plain.get(y.id)), prev = dictNow();
  const hd = n => { const p = document.createElement('p'); p.dataset.k = 'hd'; p.textContent = n; return p; }, r = doc(c.h); if (h) r.prepend(hd(cleanT(c.t)));
  cs.forEach(k => { const n = cleanT(k.t); if (n) r.append(hd(n)); r.append(...doc(k.h).childNodes); });
  busy(1);
  try {
    if (!D.sym.some(k => k.id === 'hd')) { const z = { ...SYM().find(k => k.id === 'hd') }; if ([...D.sym, ...D.tracks].some(k => k.s === z.s)) z.s = ''; D.sym.push(z); D.prev = prev; S.dict = await sealB(D); css(); }
    tidy(r, D); wrap(scan(r, live(D).filter(w => !w.ask))); markRuns(r); c.t = t; const m = joinM([c, ...cs].map(k => k.m || {})); if (Object.keys(m).length) c.m = m; else delete c.m;
    c.cr = Math.min(...[c, ...cs].map(k => k.cr || Infinity)); if (c.cr === Infinity) delete c.cr; c.up = Date.now(); await setRoot(x, r); grow(x, words(c.b));
    for (const y of l) { if (stock(y)) S.items = S.items.filter(z => z !== y); else delete y.p; plain.delete(y.id); }
  } finally { busy(0); }
  if (!persist()) { S = JSON.parse(old); plain = pl; return home(); } before = old; view(x.id); toast(l.length ? `اتضموا في فصل واحد` : 'اتحفظ');
}
const TN = { text: 'نص', number: 'رقم', date: 'تاريخ', tags: 'كلمات', choice: 'اختيار من قايمة', bool: 'نعم/لا' };
async function fieldsSheet() {
  for (;;) {
    const v = await sheet(`<h2>الحقول</h2><h3>حقولك</h3><div class="box">${D.f.map(f => `<button class="it" data-v="f:${f.id}"><div>${escH(f.n)}<small>${TN[f.t]}</small></div></button>`).join('')}<button class="it" data-v="+"><div>+ حقل جديد</div></button></div><h3>تلقائي (دوس للإخفاء أو الإظهار)</h3><div class="box">${autos().map(a => `<button class="it" data-v="h:${escH(a[0])}"><div>${escH(a[1])}</div><span style="color:var(--${D.hid.includes(a[0]) ? 'mut' : 'acc'})">${D.hid.includes(a[0]) ? 'مخفي' : 'ظاهر'}</span></button>`).join('')}</div><div class="btns"><button class="btn" data-v="">إغلاق</button></div>`);
    if (!v) return; if (v === '+') await fieldSheet(null); else if (v.startsWith('f:')) await fieldSheet(D.f.find(f => f.id === v.slice(2)));
    else { const k = v.slice(2), prev = dictNow(); D.hid = D.hid.includes(k) ? D.hid.filter(z => z !== k) : [...D.hid, k]; await saveDict(prev); }
  }
}
async function fieldSheet(f) {
  const st = f ? { n: f.n, t: f.t, o: (f.o || []).join('، ') } : { n: '', t: 'text', o: '' };
  const v = await sheet(`<h2>${f ? 'تعديل الحقل' : 'حقل جديد'}</h2><div class="fld"><input id="fn" placeholder="اسم الحقل" aria-label="اسم الحقل" autocomplete="off"></div>${f ? `<p>النوع: ${TN[f.t]}</p>` : `<div class="lb">النوع</div><div class="chk">${FT.map(t => `<button data-k="${t}">${TN[t]}</button>`).join('')}</div>`}<div id="ob"><div class="lb">الاختيارات</div><div class="fld"><input id="fo" placeholder="افصل بينهم بفاصلة" aria-label="الاختيارات" autocomplete="off"></div></div><div class="btns"><button class="btn p" data-v="ok">حفظ</button>${f ? '<button class="btn d" data-v="del">مسح</button>' : ''}<button class="btn" data-v="">إلغاء</button></div>`, l => {
    const d = () => { l.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('on', b.dataset.k === st.t)); $('#ob').hidden = st.t !== 'choice'; }; $('#fn').value = st.n; $('#fo').value = st.o; $('#fn').oninput = e => st.n = e.target.value; $('#fo').oninput = e => st.o = e.target.value; l.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { st.t = b.dataset.k; d(); }); d(); });
  if (v === 'del') { const n = docs().filter(x => { const q = (plain.get(x.id).m || {})[f.id]; return q !== undefined; }).length; if (!await ask(`مسح «${escH(f.n)}»؟`, n ? `مكتوب في ${num(n)} ${n > 2 && n < 11 ? U().many : U().a}. تقدر تتراجع من القاموس.` : 'مش مستخدم في أي مكان.', 'مسح', 1)) return; const prev = dictNow(); D.f = D.f.filter(z => z !== f); await saveDict(prev); return; }
  if (v !== 'ok') return; const n = st.n.trim(), o = splitTags(st.o); if (!n) return toast('اكتب اسم الحقل'); if (st.t === 'choice' && !o.length) return toast('اكتب الاختيارات');
  if (D.f.some(z => z !== f && z.n === n)) return toast('فيه حقل بنفس الاسم');
  const prev = dictNow(), z = f || { id: 'f' + uid(), t: st.t }; z.n = n; if (st.t === 'choice') z.o = o; if (!f) D.f.push(z); await saveDict(prev);
}
