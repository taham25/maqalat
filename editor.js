'use strict';
// ---------- المحرر ----------
let base = null, eid = null, H = [], hp = -1, hT = null, tray = '', sv = null;
const css = () => { $('#dc').textContent = dictCSS(D); };
const blockOf = n => { const e = n && (n.nodeType === 1 ? n : n.parentElement); const b = e && e.closest('p,li,div'); return b && ed && ed.contains(b) && b !== ed ? b : null; };
const rng = () => { const s = getSelection(); return s.rangeCount && ed && ed.contains(s.getRangeAt(0).startContainer) ? s.getRangeAt(0) : null; };
function getPos() { const r = rng(); if (!r) return sv; const at = (c, o) => { let t = c; if (t === ed) return [Math.min(o, ed.children.length - 1), 0]; while (t.parentNode !== ed) t = t.parentNode; const q = document.createRange(); q.setStart(t, 0); q.setEnd(c, o); return [[...ed.childNodes].indexOf(t), q.toString().length]; }; return [at(r.startContainer, r.startOffset), at(r.endContainer, r.endOffset)]; }
function setPos(p) {
  if (!p || !ed) return; const to = ([i, o]) => { const t = ed.childNodes[Math.min(i, ed.childNodes.length - 1)]; if (!t) return [ed, 0]; const w = document.createTreeWalker(t, 4); let n, l = null; while (n = w.nextNode()) { l = n; if (o <= n.length) return [n, o]; o -= n.length; } return l ? [l, l.length] : [t.nodeType === 1 && t.querySelector('li') || t, 0]; };
  const r = document.createRange(), a = to(p[0]), b = to(p[1]); r.setStart(...a); r.setEnd(...b); ed.focus({ preventScroll: true }); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
}
function commit(auto) { if (!ed) return; clearTimeout(hT); markRuns(ed); const h = ed.innerHTML; if (hp >= 0 && H[hp].h === h) { H[hp].p = getPos(); return; } H = H.slice(0, hp + 1); H.push({ h, p: getPos(), auto }); if (H.length > 120) H.shift(); hp = H.length - 1; btns(); }
function btns() { if (!ed) return; $('#un').disabled = hp <= 0; $('#re').disabled = hp >= H.length - 1; }
function undo() {
  commit(); if (hp <= 0) return; const a = H[hp].auto; hp--; ed.innerHTML = H[hp].h; setPos(H[hp].p);
  if (a && a.w) { // تراجع عن تنسيق كلمة: تفضل مستثناة
    const b = blockOf(rng() && rng().startContainer), m = [...(b ? [b, b.previousElementSibling] : [])].filter(Boolean).flatMap(k => scan(k, D.words.filter(w => w.id === a.w)).slice(-1))[0];
    if (m) { const p = H[hp].p; wrap([m], 'x'); setPos(p); H[hp].h = ed.innerHTML; H.length = hp + 1; }
  }
  changed();
}
function redo() { if (hp < H.length - 1) { hp++; ed.innerHTML = H[hp].h; setPos(H[hp].p); changed(); } }
function changed() { if (!ed) return; markRuns(ed); const t = ed.textContent; ed.classList.toggle('mt', !t && ed.children.length <= 1 && !ed.querySelector('[data-s],[data-k],[data-t],li')); $('#wc').textContent = words(t && ed.innerText || '').toLocaleString('en') + ' كلمة'; btns(); queueDraft(); }
let newPos = 0;
const snap = () => ({ id: eid, t: $('#t').value, h: clean(ed), ...(newPos ? { pos: newPos } : {}) });
const dirty = () => { const s = snap(); return s.t !== base.t || s.h !== base.h; };
let dT = null;
function queueDraft(now) { clearTimeout(dT); const f = () => { if (page !== 'edit' || !ed) return; const s = snap(); if (s.t === base.t && s.h === base.h) { if (draft) { draft = null; S[open_() ? 'draft' : 'adraft'] = null; persist(); } return; } draft = s; later(async () => { if (!draft) return; if (open_()) S.draft = await sealB(draft); else S.adraft = draft; persist(); }); }; now ? f() : dT = setTimeout(f, 400); }
const dropDraft = async () => { clearTimeout(dT); await flush(); draft = null; S[open_() ? 'draft' : 'adraft'] = null; };
async function offerDraft() {
  if (!draft) return true;
  const v = await sheet(`<h2>فيه كتابة ما اتحفظتش</h2><p>${escH(draft.t || 'بدون عنوان')}، ${words(toText(doc(draft.h), D)).toLocaleString('en')} كلمة</p><div class="btns"><button class="btn p" data-v="1">كمل كتابة</button><button class="btn d" data-v="0">تجاهل</button></div>`);
  if (v === '1') { edit(draft.id && find(draft.id) ? draft.id : null, draft); return false; }
  if (v === '0') { if (!await ask('تتجاهل المسودة؟', 'الكتابة دي مش هترجع.', 'تجاهل', 1)) return false; await dropDraft(); persist(); return true; }
  return false;
}
// فصل جديد برقم: الجاهز آخر رقم، ولو كتبت رقم موجود يدخل مكانه والباقي يتزحزح
async function newChapter(n) {
  if (!await needOff()) return;
  if (draft && !await offerDraft()) return; const l = docs(), last = l.length + 1; let v = n || last, t = '';
  const ok = await sheet(`<h2>فصل جديد</h2><div class="two"><div><div class="lb">الرقم</div><div class="fld"><input id="cn" type="number" inputmode="numeric" min="1" max="${last}" aria-label="رقم الفصل"></div></div><div><div class="lb">العنوان</div><div class="fld"><input id="ct" aria-label="العنوان" autocomplete="off"></div></div></div><p id="ch"></p><div class="btns"><button class="btn p" data-v="1">ابدأ الكتابة</button><button class="btn" data-v="">إلغاء</button></div>`, () => {
    const i = $('#cn'), h = () => { v = Math.max(1, Math.min(last, Math.round(+i.value) || last)); $('#ch').textContent = v < last ? `هيدخل قبل "${ttl(l[v - 1])}"، واللي بعده يتزحزح لوحده.` : 'هيبقى آخر فصل.'; }; i.value = v; i.oninput = h; i.onfocus = () => i.select(); $('#ct').oninput = e => t = e.target.value; h(); });
  if (ok) { await edit(null, null, v < last ? v : 0); if (ed && t.trim()) { $('#t').value = t.trim(); queueDraft(); } }
}
async function edit(id, d, at) {
  if (!await needOff()) return;
  if (!d && draft && !await offerDraft()) return;
  const c = id ? plain.get(id) : { t: '', h: '<p><br></p>' }, m = $('#mn'), ratio = m && m.scrollHeight > m.clientHeight ? m.scrollTop / (m.scrollHeight - m.clientHeight) : 0;
  page = 'edit'; cur = eid = id; look(); base = { t: open_() ? cleanT(c.t) : c.t, h: clean(doc(c.h)) }; newPos = id ? 0 : d && d.pos || at || 0; ddClose = null; H = []; hp = -1; sv = null; const q = d || base;
  const tb = [['blk', ic('talk'), 'نوع الفقرة'], ['typ', ic('tag'), 'نوع الكلمة'], ['dic', ic('book'), 'القاموس'], ['bold', '<b>B</b>', 'بولد'], ['italic', '<i>I</i>', 'إيتاليك'], ['underline', '<u>U</u>', 'خط تحت'], ['size', '<span>ع<small>ع</small></span>', 'الحجم'], ['col', '<span class="sw" style="background:conic-gradient(var(--c2),var(--c5),var(--c3),var(--c1),var(--c4),var(--c2))"></span>', 'اللون'], ['al', ic('right'), 'المحاذاة'], ['ls', ic('ul'), 'القوائم'], ...(open_() ? [['qk', ic('swap'), 'تبديل']] : [])], u = U();
  app.innerHTML = `<div class="page"><header class="sub hd"><button class="ic" id="bk" aria-label="رجوع">${ic('back')}</button><h1 id="wc"></h1><button class="ic" id="re" aria-label="إعادة">${ic('redo')}</button><button class="ic" id="un" aria-label="تراجع">${ic('undo')}</button><button class="ic" id="mo" aria-label="إعدادات المحرر">${ic('more')}</button><button class="hs" id="sv">حفظ</button></header>
  <input class="ttl" id="t" placeholder="${open_() ? (id ? pos(find(id)) : newPos || chapters().length + 1) + '. ' : ''}العنوان" aria-label="عنوان ${u.the}" autocomplete="off"><div class="ed tx" id="b" contenteditable="true" role="textbox" aria-multiline="true" aria-label="نص ${u.the}" data-ph="اكتب ${u.the}" spellcheck="false"></div>
  <div class="strip" id="sp"></div><div class="tb">${tb.map(b => `<button data-c="${b[0]}" aria-label="${b[2]}">${b[1]}</button>`).join('')}</div></div>`;
  ed = $('#b'); $('#t').value = q.t; ed.innerHTML = q.h; document.execCommand('defaultParagraphSeparator', false, 'p'); document.execCommand('styleWithCSS', false, false); tray = '';
  $('#bk').onclick = back; $('#sv').onclick = save; $('#un').onclick = undo; $('#re').onclick = redo; $('#mo').onclick = edMenu; $('#t').oninput = () => queueDraft();
  const keep = e => { if (e.target.closest('button')) e.preventDefault(); };
  for (const x of [$('.tb'), $('#sp'), $('#un'), $('#re')]) { x.addEventListener('mousedown', keep); }
  app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => tool(b.dataset.c));
  PZ = 0; ed.addEventListener('input', e => { if (!e.isComposing) { fixZ(); typed(e.inputType); } changed(); clearTimeout(hT); hT = setTimeout(commit, 500); });
  ed.addEventListener('compositionend', () => setTimeout(() => { if (!ed) return; fixZ(); typed(); changed(); }, 0));
  ed.addEventListener('beforeinput', e => { if (e.inputType === 'historyUndo') { e.preventDefault(); undo(); } if (e.inputType === 'historyRedo') { e.preventDefault(); redo(); } if (e.inputType === 'deleteContentBackward' && e.cancelable) { const r = rng(), b = r && r.collapsed && blockOf(r.startContainer); if (b && b.tagName === 'P' && (b.dataset.s || b.dataset.k || b.dataset.t) && !b.textContent) { e.preventDefault(); if (b.dataset.s || b.dataset.k) plainP(b); else delete b.dataset.t; commit(); changed(); } } });
  ed.addEventListener('paste', e => { e.preventDefault(); const q = e.clipboardData; if (!pasteArt(q.getData('text/plain'), q.getData('text/html'))) paste(q.getData('text/plain')); }); ed.addEventListener('drop', e => e.preventDefault());
  commit(); changed(); if (!id || d) { setPos([[ed.children.length - 1, 1e9], [ed.children.length - 1, 1e9]]); } else ed.scrollTop = ratio * (ed.scrollHeight - ed.clientHeight); if (wide()) WIDE.page();
}
document.addEventListener('selectionchange', () => { if (!ed) return; const r = rng(); if (!r) return; sv = getPos(); for (const k of ['bold', 'italic', 'underline']) { const b = $(`[data-c=${k}]`); if (b) b.classList.toggle('on', document.queryCommandState(k)); } selUI(); });
// لصق مقال كامل بعناوينه في مقال جديد فاضي: العنوان يروح مكانه، والعناوين الفرعية تتنسق
function pasteArt(t, html) {
  if (open_() || ed.textContent.trim()) return false; const ti = $('#t'); let h = '', n = '';
  if (/^#{1,6}\s+\S/m.test(t)) { const L = t.replace(/\r\n?/g, '\n').split('\n'), i = L.findIndex(l => l.trim()); if (!ti.value.trim() && /^#{1,2}\s/.test(L[i])) n = artTitle(L.splice(i, 1)[0]); h = mdHTML(L); }
  else if (/<h[1-6][\s>]/i.test(html || '')) { const d = doc(html), a = d.querySelector('h1,h2,h3,h4,h5,h6'); if (!ti.value.trim() && d.textContent.trim().startsWith(a.textContent.trim())) { n = artTitle(a.textContent); a.remove(); } d.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(z => { const p = document.createElement('p'); p.dataset.k = 'hd'; p.textContent = z.textContent; z.replaceWith(p); }); h = clean(d); }
  if (!h || !doc(h).textContent.trim()) return false;
  commit(); if (n) { ti.value = n; ti.dispatchEvent(new Event('input')); } ed.innerHTML = h; wrap(scan(ed, live(D).filter(w => !w.ask))); const e = ed.children.length - 1; setPos([[e, 1e9], [e, 1e9]]); commit(); changed(); return true;
}
function paste(t) {
  t = t.replace(/\r\n?/g, '\n'); if (!t || !rng()) return; commit(); const L = t.split('\n'), b0 = blockOf(rng().startContainer);
  if (L.length === 1 || !b0 || b0.tagName !== 'P') document.execCommand('insertText', false, L.join(' '));
  else { const r = rng(); r.deleteContents(); const b = blockOf(r.startContainer) || b0, tail = document.createRange(); tail.setStart(r.startContainer, r.startOffset); tail.setEnd(b, b.childNodes.length); const rest = tail.extractContents(); if (b.lastChild && b.lastChild.nodeName === 'BR') b.lastChild.remove(); b.append(L[0]); if (!b.textContent) b.append(document.createElement('br'));
    let p = b; for (const l of L.slice(1)) { const n = document.createElement('p'); if (l) n.append(l); else n.append(document.createElement('br')); p.after(n); p = n; }
    const len = L[L.length - 1].length; if (rest.textContent) { if (p.lastChild.nodeName === 'BR') p.lastChild.remove(); p.append(rest); } const i = [...ed.childNodes].indexOf(p); setPos([[i, len], [i, len]]); }
  const p = getPos(); wrap(scan(ed, live(D).filter(w => !w.ask))); setPos(p); commit(); changed();
}
const plainP = b => { b.removeAttribute('data-s'); b.removeAttribute('data-k'); b.removeAttribute('class'); };
// بتشتغل بعد كل كتابة: حوار، أفكار، وكلمات القاموس
function typed(type) {
  const r = rng(); if (!r || !r.collapsed) return; if (![...ed.children].length) { ed.innerHTML = '<p>' + (escH(ed.textContent) || '<br>') + '</p>'; setPos([[0, 1e9], [0, 1e9]]); }
  let b = blockOf(rng().startContainer); if (!b) return;
  if (type === 'insertParagraph') { const pv = b.previousElementSibling, sp = k => k && k.tagName === 'P' && (k.dataset.s || k.dataset.k) && !k.textContent, one = pv && pv.dataset.k && (D.sym.find(t => t.id === pv.dataset.k) || {}).one;
    if (one && pv.textContent) { plainP(b); b.style.textAlign = ''; auto(pv, true); return; } if (sp(pv) && sp(b)) { commit(); pv.remove(); plainP(b); commit(); return; } if (pv && pv.dataset.t && LISTS[pv.tagName] && b.tagName === 'P' && !b.dataset.t) b.dataset.t = pv.dataset.t;
    // سطر فاضي في سرد المسار + Enter = رجوع للقصة الأساسية
    const em = k => k && k.tagName === 'P' && k.dataset.t && !k.dataset.s && !k.dataset.k && !k.textContent; if (em(pv) && em(b)) { commit(); pv.remove(); delete b.dataset.t; const i = [...ed.childNodes].indexOf(b); setPos([[i, 0], [i, 0]]); commit(); return; }
    if (pv && pv.matches('p,li')) auto(pv, true); return; }
  if (b.tagName === 'P') {
    const q = document.createRange(); q.setStart(b, 0); q.setEnd(rng().startContainer, rng().startOffset); const bf = q.toString();
    if (b.dataset.s && b.textContent === ' ') { b.innerHTML = '<br>'; setPos([[[...ed.childNodes].indexOf(b), 0], [[...ed.childNodes].indexOf(b), 0]]); return; }
    const conv = set => { commit(); q.deleteContents(); b.normalize(); if (!b.textContent) b.innerHTML = '<br>'; plainP(b); set(); const i = [...ed.childNodes].indexOf(b); setPos([[i, 0], [i, 0]]); commit({ s: 1 }); };
    const sy = /^\S{1,3}[ \u00a0]$/.test(bf) && D.sym.find(t => t.s && t.s === bf.slice(0, -1)); if (sy) return conv(() => b.dataset.k = sy.id);
    const tr = /^\S{1,3}[ \u00a0]$/.test(bf) && D.tracks.find(t => t.s && t.s === bf.slice(0, -1)); if (tr && (tr.multi || b.dataset.t !== tr.id)) { startTrack(tr, b, bf.length); return; }
    const m = bf.match(/^\s*([^:.،؟!«»"()\d]{1,30}?)\s*:$/); if (m) { const n = bare(m[1]), w = /^[أا]نا$/.test(n) ? { id: 'me' } : live(D).find(k => k.ty === 'p' && bare(k.w) === n);
      if (w) return conv(() => b.dataset.s = w.id);
      if (n.split(' ').length <= 2 && !/^(و|ف)?(قال|قلت|قالت|قالي|قالتلي|قلتله|قلتلها|رد|ردت|رديت|المهم|يعني|مثلا|ملحوظة|سألته|سألتها|سألني|كتب|كتبت)$/.test(n)) hint(`أضف «${escH(n)}» كشخصية`, async () => { const p = sv; if (await addWord(n, 'p')) { const k = live(D).find(z => bare(z.w) === n); setPos(p); const c = blockOf(rng().startContainer); if (c && k && c.textContent.trim().startsWith(m[1].trim())) { tidyEd(); commit(); const t = document.createRange(), full = c.textContent.indexOf(':') + 1; let left = full; const tw = document.createTreeWalker(c, 4); for (let z; z = tw.nextNode();) { if (left <= z.length) { t.setStart(c, 0); t.setEnd(z, left); break; } left -= z.length; } t.deleteContents(); c.querySelectorAll('span').forEach(z => z.textContent || z.remove()); if (!c.textContent) c.innerHTML = '<br>'; plainP(c); c.dataset.s = k.id; const i = [...ed.childNodes].indexOf(c); setPos([[i, 1e9], [i, 1e9]]); commit({ s: 1 }); changed(); } } }); return; }
  }
  auto(b, false);
}
// بداية مسار برمزه. لو كل عالم ليه عنوان، بيسأل عن العنوان الأول
async function startTrack(tr, b, n) {
  let id = tr.id; if (tr.multi) { commit(); const p = getPos(); id = await pickWorld(tr, ''); if (!ed) return; setPos(p); if (!id) return; b = blockOf(rng().startContainer); if (!b) return; } else commit();
  const w = document.createTreeWalker(b, 4), r = document.createRange(); r.setStart(b, 0); for (let z, left = n; z = w.nextNode();) { if (left <= z.length) { r.setEnd(z, left); break; } left -= z.length; } r.deleteContents(); b.normalize(); if (!b.textContent) b.innerHTML = '<br>';
  plainP(b); b.dataset.t = id; const i = [...ed.childNodes].indexOf(b); setPos([[i, 0], [i, 0]]); commit({ s: 1 }); changed();
}
const worldUse = id => usage([id])[1];
// اختيار عالم من اللي قبل كده أو كتابة عنوان جديد. بيرجع null لو اتلغى
async function pickWorld(tr, cur) {
  let r = null; const done = v => { r = v; sheetDone && sheetDone(1); };
  await sheet(`<h2>عنوان ${escH(tr.n)}</h2><div class="inl" id="wl"></div><div class="btns"><button class="btn" id="wn">من غير عنوان</button><button class="btn" data-v="">إلغاء</button></div>`, () => {
    pickList($('#wl'), { whole: 1, ph: 'اكتب عنوان جديد أو اختار', items: () => D.worlds.filter(w => w.tr === tr.id).map(w => [w.id, w.n, worldUse(w.id)]), has: v => v === cur, flip: done, make: t => { t = t.slice(0, 60); const e = D.worlds.find(w => w.tr === tr.id && bare(w.n) === bare(t)); if (e) return done(e.id); const w = { id: 'x' + uid(), tr: tr.id, n: t }; D.worlds.push(w); css(); later(() => saveDict()); done(w.id); } });
    $('#wn').onclick = () => done(tr.id); $('#wl .pq').maxLength = 60; $('#wl .pq').focus(); });
  return r;
}
const topBlocks = () => { const r = rng(); return r ? [...ed.children].filter(b => r.intersectsNode(b)) : []; };
function setTrack(id) { cmd(() => topBlocks().forEach(b => id ? b.dataset.t = id : delete b.dataset.t)); }
function tidyEd() { const p = getPos(); tidy(ed, D); setPos(p); }
function auto(b, whole) {
  const p = getPos(), bad = [...b.querySelectorAll('[data-w],[data-x]')].some(s => { const w = D.words.find(k => k.id === (s.dataset.w || s.dataset.x)); return !w || bare(w.w) !== bare(s.textContent); });
  if (bad) { tidy(b, D); setPos(p); }
  if (!live(D).length) return; const r = rng(), q = document.createRange(); let car = 1e9; if (!whole) { q.setStart(b, 0); q.setEnd(r.startContainer, r.startOffset); car = q.toString().length; }
  const off = m => m.off;
  const ms = scan(b, live(D)).filter(m => whole || off(m) !== car); if (!ms.length) return;
  const au = ms.filter(m => !D.words.find(w => w.id === m.id).ask);
  if (au.length) { commit(); wrap(au); setPos(p); if (!whole) { const c = rng(), s = c && c.startContainer.parentElement.closest('[data-w]'); if (s && s.nextSibling) { const n = document.createRange(); n.setStart(s.nextSibling, 0); n.collapse(true); const g = getSelection(); g.removeAllRanges(); g.addRange(n); } } commit({ w: au[au.length - 1].id }); return; }
  const a = ms.find(m => off(m) === car - 1); if (a) hint(`نسّق «${escH(a.ctx[1])}»؟`, () => { const k = sv, z = scan(b, D.words.filter(w => w.id === a.id)).find(m => off(m) <= car); if (z) { commit(); wrap([z]); setPos(k); commit({ w: a.id }); changed(); } });
}
let hTm; function hint(t, f) { const s = $('#sp'); tray = 'hint'; s.innerHTML = `<button class="on" id="hy">${t}</button><button id="hn">لأ</button>`; const c = () => { if (tray === 'hint') { s.innerHTML = ''; tray = ''; } }; clearTimeout(hTm); hTm = setTimeout(c, 7000); $('#hy').onclick = () => { c(); f(); }; $('#hn').onclick = c; }

// ---------- شريط الأدوات ----------
// الكلمة المتعلم عليها، من غير علامات الترقيم اللي حواليها
const selWord = () => { const r = rng(), t = r ? r.toString() : ''; if (!t.trim() || /\n/.test(t.trim()) || topBlocks().length > 1) return ''; const w = t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}\p{M}]+$/gu, '').replace(/\s+/g, ' '); return w.length <= 40 && w.split(' ').length <= 5 ? w : ''; };
// حالة الأزرار حسب مكان المؤشر: زرار نوع الكلمة، والحجم الحالي
function selUI() {
  const b = $('[data-c=typ]'); if (b) b.setAttribute('aria-disabled', !selWord()); if (tray !== 'size') return; const r = rng(); if (!r) return;
  let n = r.startContainer; if (n.nodeType === 3 && r.startOffset === n.length && !r.collapsed) { const w = document.createTreeWalker(ed, 4); w.currentNode = n; n = w.nextNode() || n; } if (n.nodeType !== 1) n = n.parentElement;
  const f = FONTS.find(x => x[0] === S.rd.f) || FONTS[0], z = Math.round(parseFloat(getComputedStyle(n).fontSize) / f[3]); $('#sp').querySelectorAll('.zn').forEach(k => k.classList.toggle('on', +k.dataset.q === z));
}
// تغيير حجم حتت نص معينة من غير ما حجم الكلام اللي حواليها يتأثر. z = 0 يعني العادي
const sized = e => e.tagName === 'FONT' && (zOf(e) || /^[256]$/.test(e.getAttribute('size') || ''));
const textsIn = r => { const o = [], w = document.createTreeWalker(r, 4); for (let n; n = w.nextNode();) if (n.data) o.push(n); return o; };
function sizeText(ns, z) {
  const set = new Set(ns), anc = new Set(), up = n => { while (n.parentNode.childNodes.length === 1 && !n.parentNode.matches('p,li,div') && n.parentNode !== ed && !sized(n.parentNode)) n = n.parentNode; return n; };
  const put = (n, f) => { n = up(n); n.replaceWith(f); f.append(n); }, near = n => { let e = n.parentElement; while (e !== ed && !sized(e)) e = e.parentElement; return e; };
  ns.forEach(n => { for (let e = n.parentElement; e && e !== ed; e = e.parentElement) if (sized(e)) anc.add(e); });
  anc.forEach(F => { const rest = textsIn(F).filter(n => !set.has(n) && near(n) === F), like = document.createElement('font'); for (const k of ['size', 'style']) if (F.hasAttribute(k)) like.setAttribute(k, F.getAttribute(k)); F.removeAttribute('size'); F.removeAttribute('style'); rest.forEach(n => put(n, like.cloneNode())); });
  if (z) ns.forEach(n => { const f = document.createElement('font'); f.setAttribute('style', zCSS(z)); put(n, f); });
  const bs = new Set(ns.map(n => n.parentElement.closest('p,li') || ed)); bs.forEach(b => { b.querySelectorAll('font').forEach(f => { if (!f.getAttribute('style') && !f.getAttribute('size') && !f.getAttribute('color')) f.replaceWith(...f.childNodes); });
    b.querySelectorAll('font').forEach(f => { for (let n; (n = f.nextSibling) && n.nodeName === 'FONT' && !n.dataset.w && ['style', 'size', 'color'].every(k => (n.getAttribute(k) || '') === (f.getAttribute(k) || ''));) { f.append(...n.childNodes); n.remove(); } }); b.normalize(); });
}
function setZ(n) {
  const z = n ? Math.round(n / S.size * 1e4) / 1e4 : 0, r = rng(); if (!r) return; if (r.collapsed) { PZ = z; ex('fontSize', '7'); return; }
  const p = getPos(), { startContainer: a, startOffset: i, endContainer: b, endOffset: j } = r, o = []; let l = textsIn(ed).filter(t => r.intersectsNode(t));
  for (let t of l) { let s = t === a ? i : 0, e = t === b ? j : t.length; if (e <= s) continue; if (e < t.length) t.splitText(e); if (s) t = t.splitText(s); o.push(t); }
  sizeText(o, z); setPos(p);
}
// الكتابة الجديدة بعد اختيار حجم من غير تحديد: المتصفح بيعلّمها بـ size=7
function fixZ() { const l = [...ed.querySelectorAll('font[size="7"]')]; if (!l.length) return; const p = getPos(), z = PZ, ns = l.flatMap(textsIn); l.forEach(f => f.removeAttribute('size')); sizeText(ns, z); setPos(p); }
// إضافة كلمة لنوع من شريط التنسيق، أو نقلها لنوع تاني، وبتتنسق في كل الأماكن على طول
async function giveType(t, ty) {
  let x = live(D).find(w => bare(w.w) === bare(t)); const n = (D.types.find(k => k.id === ty) || {}).n;
  if (x) { if (x.ty === ty) return toast(`موجودة في "${n}"`); const prev = dictNow(); if (ty === 'p') x.col = x.col || nextCol(); else if (x.ty === 'p') delete x.col; x.ty = ty; if (!x.ask) await retro([x], true); await saveDict(prev); }
  else { x = await addWord(t, ty, '', '', true); if (!x) return; }
  if (ed) changed(); const u = usage([x.id]); toast(`${x.w} ← ${n}${u[0] ? '، اتنسقت ' + cnt(...u) : ''}`);
}
function cmd(f, hold) { if (!rng()) setPos(sv || [[0, 0], [0, 0]]); commit(); const tk = hold && (topBlocks()[0] || { dataset: {} }).dataset.t; const all = () => [...ed.querySelectorAll('p,li')], r = rng(), at = (c, o) => { const b = blockOf(c); if (!b) return null; const q = document.createRange(); q.setStart(b, 0); q.setEnd(c, o); return [all().indexOf(b), q.toString().length]; }, k = hold && r && [at(r.startContainer, r.startOffset), at(r.endContainer, r.endOffset)]; f(); fixLists();
  if (k && k[0] && k[1]) { const to = ([i, o]) => { const b = all()[i]; if (!b) return [ed, 0]; const w = document.createTreeWalker(b, 4); for (let n; n = w.nextNode();) { if (o <= n.length) return [n, o]; o -= n.length; } return [b, 0]; }, n = document.createRange(), g = getSelection(); n.setStart(...to(k[0])); n.setEnd(...to(k[1])); g.removeAllRanges(); g.addRange(n); }
  if (tk) topBlocks().forEach(b => b.dataset.t = tk); commit(); changed(); }
const ex = (c, v) => document.execCommand(c, false, v);
function fixLists() { const p = getPos(); let hit = 0; ed.querySelectorAll('p>ul,p>ol').forEach(l => { const q = l.parentNode; hit = 1; const o = [...q.childNodes]; q.replaceWith(...o); }); if (hit) setPos(p); }
const selBlocks = () => { const r = rng(); return r ? [...ed.querySelectorAll('p,li')].filter(b => r.intersectsNode(b)) : []; };
function setBlock(k) { cmd(() => { const bs = selBlocks().filter(b => b.tagName === 'P'); if (!bs.length) return toast('شيل القايمة الأول'); bs.forEach(b => { plainP(b); if (k.startsWith('k:')) b.dataset.k = k.slice(2); else if (k) b.dataset.s = k; }); }); }
function tool(c) {
  if (['bold', 'italic', 'underline'].includes(c)) return cmd(() => ex(c));
  if (c === 'dic') return dictTool(); if (c === 'qk') return quick();
  const s = $('#sp'); clearTimeout(hTm); if (tray === c) { tray = ''; s.innerHTML = ''; return; } tray = c;
  const put = (a, f) => { s.innerHTML = a.map(([v, h, l]) => `<button data-q="${v}"${l ? ` aria-label="${l}"` : ''}>${h}</button>`).join(''); s.scrollLeft = 0; s.querySelectorAll('[data-q]').forEach(b => b.onclick = () => f(b.dataset.q)); };
  const dot = k => `<span class="dot" style="background:var(--${k || 'mut'})"></span>`;
  const now = c === 'blk' && topBlocks()[0], nt = now && trackOf(D, now.dataset.t || '');
  if (c === 'blk') put([...(nt ? [['T:', 'القصة الأساسية']] : []), ...D.tracks.map(t => ['T:' + t.id, dot(t.lc) + `<b>${escH(t.n)}</b>`]), ...(nt && nt.t.multi ? [['T!', 'عنوان ' + escH(nt.t.n)]] : []), ['', 'سرد'], ['me', dot(D.me.col) + 'أنا'], ...D.sym.map(t => ['k:' + t.id, `<b>${escH(t.s)}</b> ${escH(t.n)}`]), ...live(D).filter(w => w.ty === 'p').map(w => [w.id, dot(w.col) + escH(w.w)]), ['+', '+ شخصية'], ['k+', '+ نوع برمز']], async v => { if (v.startsWith('T')) { const p = getPos(), t = v === 'T!' ? nt.t : D.tracks.find(z => z.id === v.slice(2)); let id = t ? t.id : ''; if (t && t.multi) { id = await pickWorld(t, now.dataset.t || ''); setPos(p); if (!id) return; } if (v === 'T!') { let a = now, z = now; const o = now.dataset.t; while (a.previousElementSibling && a.previousElementSibling.dataset.t === o) a = a.previousElementSibling; while (z.nextElementSibling && z.nextElementSibling.dataset.t === o) z = z.nextElementSibling; cmd(() => { for (let k = a; k; k = k.nextElementSibling) { k.dataset.t = id; if (k === z) break; } }); } else setTrack(id); } else if (v === '+') { const p = getPos(), w = await wordSheet(null, 'p'); setPos(p); if (w) setBlock(w.id); } else if (v === 'k+') { const p = getPos(), t = await symSheet(null); setPos(p); if (t) setBlock('k:' + t.id); } else setBlock(v); tray = ''; s.innerHTML = ''; });
  if (c === 'size') { put([['', 'عادي'], ...Array.from({ length: ZMAX - ZMIN + 1 }, (_, i) => [String(ZMIN + i), String(ZMIN + i)])], v => { const r = rng(), one = !r || r.collapsed; cmd(() => setZ(+v)); selUI(); if (one) s.querySelectorAll('.zn').forEach(k => k.classList.toggle('on', k.dataset.q === v)); }); s.querySelectorAll('[data-q]').forEach(b => b.dataset.q && b.classList.add('zn')); selUI(); const o = s.querySelector('.on'); if (o) s.scrollLeft += o.getBoundingClientRect().left - s.getBoundingClientRect().left - s.clientWidth / 2; }
  if (c === 'typ') { const t = selWord(), x = t && live(D).find(w => bare(w.w) === bare(t)), p = getPos(); if (!t) { tray = ''; s.innerHTML = ''; return toast('علّم على كلمة الأول'); }
    put([...D.types.map(k => [k.id, dot(k.col || (k.id === 'p' ? 'c1' : '')) + escH(k.n)]), ['+', '+ نوع جديد']], async v => { tray = ''; s.innerHTML = ''; if (v === '+') { const n = D.types.length; await typeSheet(null); if (!ed) return; setPos(p); if (D.types.length === n) return; v = D.types[n].id; } await giveType(t, v); if (ed) { setPos(p); selUI(); } }); if (x) { const b = s.querySelector(`[data-q="${x.ty}"]`); if (b) b.classList.add('on'); } }
  if (c === 'col') put([['#000000', 'عادي'], ...COL.map(k => [k[1], `<span class="sw" style="background:var(--${k[0]})"></span>`, k[2]])], v => cmd(() => ex('foreColor', v)));
  if (c === 'al') put([['justifyRight', ic('right'), 'يمين'], ['justifyCenter', ic('center'), 'وسط'], ['justifyLeft', ic('left'), 'شمال'], ['justifyFull', ic('justify'), 'على الحافتين'], ['dir', 'يمين ⇄ شمال', 'اتجاه الفقرة']], v => cmd(() => v === 'dir' ? selBlocks().forEach(b => { b.style.textAlign = ''; b.getAttribute('dir') === 'ltr' ? b.removeAttribute('dir') : b.setAttribute('dir', 'ltr'); }) : ex(v)));
  if (c === 'ls') put([['insertUnorderedList', '• نقط'], ['insertOrderedList', '1. أرقام'], ['indent', 'مستوى داخلي'], ['outdent', 'مستوى خارجي']], v => cmd(() => { if (/dent/.test(v) && !blockOf(rng().startContainer).closest('li')) return toast('دي للقوائم بس'); if (/List/.test(v)) selBlocks().forEach(plainP); ex(v); }, 1));
}
async function edMenu() {
  const p = getPos(), v = await sheet(`<h2>إعدادات المحرر</h2><div class="box">${[['aa', 'شكل القراءة والكتابة', 'الخط والمسافات والخلفية'], ['dict', 'القاموس والرموز', 'الأشخاص والكلمات وأنواع الفقرات'], ['help', 'شرح الاستخدام', ''], ...(open_() ? [['join', 'ضم فصول', 'بيحفظ اللي كتبته الأول']] : [])].map(a => `<button class="it" data-v="${a[0]}"><div>${a[1]}${a[2] ? `<small>${a[2]}</small>` : ''}</div></button>`).join('')}</div>`);
  if (v === 'aa') await aaSheet(); if (v === 'dict') await dictSheet(); if (v === 'help') await sheet(helpHTML()); if (page === 'edit') sv = p;
  if (v === 'join') { await save(); if (page === 'view' && find(cur)) return joinSheet(find(cur)); }
}
async function save() {
  if (moving) return; moving = true;
  try {
    commit(); tidy(ed, D); wrap(scan(ed, live(D).filter(w => !w.ask)));
    const o = open_(), t = $('#t').value.trim() || (open_() ? '' : 'بدون عنوان'), h = clean(ed), b = toText(doc(h), D); let x = eid && find(eid);
    if (!b.trim()) return toast('اكتب حاجة الأول');
    if (x && !dirty()) { await dropDraft(); persist(); return view(x.id); }
    // الفصل الجديد بياخد أول مقال فاضي زي ما هو بحجمه كامل، ولو خلصوا بياخد من الجاهز
    let took = false, ran = false; if (!x && o && (x = freeArts()[0])) took = true; else if (!x && o) { ran = S.items.some(k => k.man); let c = freeCover(); if (!c) c = await coverSheet({ title: '', body: '' }, 'المقالات الجاهزة خلصت. اكتب مقال عادي يظهر مكان الفصل ده.'); if (!c) return; x = { id: uid(), title: c.t, body: c.b, p: '-' }; putH(x, artH(c.b)); }
    if (!x) x = { id: uid(), title: t, body: b };
    clearTimeout(dT); await flush(); const bak = JSON.stringify(x), old = plain.get(x.id), dk = o ? 'draft' : 'adraft', od = S[dk], now = Date.now();
    plain.set(x.id, { ...(old || { cr: now }), t, h, b, up: now }); await store(x, 1); const nw = !S.items.includes(x); if (nw) S.items.push(x); if (took) delete x.seed; if (o && (took || nw && newPos)) moveTo(x, newPos || chapters().length); if (o) grow(x, words(b)); S[dk] = null;
    if (!persist()) { if (nw) S.items = S.items.filter(y => y !== x); else { for (const k in x) delete x[k]; Object.assign(x, JSON.parse(bak)); } old ? plain.set(x.id, old) : plain.delete(x.id); S[dk] = od; return; }
    draft = null; const k = ed.scrollTop / Math.max(1, ed.scrollHeight - ed.clientHeight); view(x.id); const m = $('#mn'); m.scrollTop = k * (m.scrollHeight - m.clientHeight); toast(ran ? 'اتحفظ. مقالاتك الفاضية خلصت، فاتحط قدامه مقال جاهز' : 'اتحفظ');
  } finally { moving = false; }
}
async function leave() {
  const out = () => eid && plain.has(eid) ? view(eid) : home();
  if (dirty()) { const p = getPos(), v = await sheet('<h2>تحفظ التعديل؟</h2><div class="btns"><button class="btn p" data-v="s">حفظ</button><button class="btn d" data-v="x">تجاهل</button></div><div class="btns"><button class="btn" data-v="">أكمل كتابة</button></div>'); if (v === 's') { moving = false; return save(); } if (v !== 'x') { setPos(p); return; } }
  await dropDraft(); persist(); out();
}

// ---------- القاموس ----------
async function saveDict(prev) { if (prev) D.prev = prev; if (open_()) S.dict = await sealB(D); else S.adict = D; remask(); return persist(); }
const dictNow = () => JSON.stringify(pubD(D));
const chaps = () => S.items.filter(x => plain.has(x.id));
const cnt = (n, c) => `${n.toLocaleString('en')} مرة في ${c.toLocaleString('en')} ${c > 2 && c < 11 ? U().many : U().a}`;
function usage(ids) { let n = 0, c = 0; for (const x of chaps()) { const r = page === 'edit' && x.id === eid ? ed : doc(plain.get(x.id).h), k = [...r.querySelectorAll('[data-w],p[data-s],p[data-k],[data-t]')].filter(e => ['w', 's', 'k', 't'].some(z => ids.includes(e.dataset[z]))).length; n += k; c += !!k; } if (page === 'edit' && !eid) { const k = [...ed.querySelectorAll('[data-w],p[data-s],p[data-k],[data-t]')].filter(e => ['w', 's', 'k', 't'].some(z => ids.includes(e.dataset[z]))).length; n += k; c += !!k; } return [n, c]; }
const setRoot = async (x, r) => { const c = plain.get(x.id); c.h = clean(r); if (open_()) c.b = toText(r, D); await store(x); };
// بأثر رجعي على كل الفصول. بيرجع false لو المستخدم لغى
async function retro(ws, quiet) {
  const T = chaps().map(x => ({ x, r: doc(plain.get(x.id).h), live: 0 })), here = page === 'edit'; T.forEach(t => tidy(t.r, D)); const p = here && getPos();
  if (here) { commit(); tidy(ed, D); T.push({ r: ed, live: 1 }); } T.forEach(t => t.m = scan(t.r, ws));
  const vis = T.filter(t => t.live || !(here && t.x.id === eid)), n = vis.reduce((a, t) => a + t.m.length, 0), c = vis.filter(t => t.m.length).length;
  if (n && !quiet && !(n === 1 && here && !ws[0].ask && T[T.length - 1].m.length)) { // مرة واحدة قدامك في المحرر مش محتاجة سؤال
    if (ws[0].ask) { const all = vis.flatMap(t => t.m.map(m => [t, m])), names = t => t.live ? $('#t').value : plain.get(t.x.id).t; let pick = null;
      await sheet(`<h2>${escH(ws[0].w)}: ${cnt(n, c)}</h2><p>علّم على اللي عايزه يتنسق.</p>${all.map(([t, m], i) => `<label class="occ"><input type="checkbox" data-i="${i}"><span>${escH(m.ctx[0])}<b>${escH(m.ctx[1])}</b>${escH(m.ctx[2])}<br><small style="color:var(--mut)">${escH(names(t))}</small></span></label>`).join('')}<div class="btns"><button class="btn p" id="ok">تمام</button><button class="btn" data-v="">إلغاء</button></div>`, l => l.querySelector('#ok').onclick = () => { pick = new Set([...l.querySelectorAll('[data-i]:checked')].map(i => all[+i.dataset.i][1])); sheetDone(1); });
      if (!pick) return false; T.forEach(t => t.m = t.m.filter(m => pick.has(m)));
    } else if (!await ask(`${escH(ws.map(w => w.w).join('، '))}: ${cnt(n, c)}`, 'التنسيق هيتطبق على كل الأماكن دي. تقدر تتراجع من القاموس.', 'طبّق')) return false;
  }
  for (const t of T) if (t.live) wrap(t.m);
  if (here) { setPos(p); commit(); changed(); }
  const rest = T.filter(t => !t.live && t.m.length); if (rest.length) { busy(1); try { for (const t of rest) { wrap(t.m); await setRoot(t.x, t.r); } } finally { busy(0); } if (here) setPos(p); } return true;
}
// لون لكل شخصية جديدة: الأبعد عن بعض الأول، وبعد ما يخلصوا الأقل استخدامًا
const NEXT = ['c1', 'c2', 'c3', 'c5', 'c4', 'c12', 'c14', 'c16', 'c10', 'c7', 'c13', 'c9', 'c11', 'c15', 'c6'];
const nextCol = () => { const u = live(D).filter(w => w.ty === 'p').map(w => w.col).concat(D.me.col), n = k => u.filter(z => z === k).length; return NEXT.reduce((a, k) => n(k) < n(a) ? k : a); };
async function addWord(w, ty, col, ak, quiet) {
  w = w.replace(/[:《》«»]/g, '').replace(/\s+/g, ' ').trim(); if (!bare(w) || !/^[\p{L}\p{N}]/u.test(w)) { toast('اكتب كلمة أو اسم'); return null; }
  if (live(D).some(k => bare(k.w) === bare(w))) { toast('موجودة في القاموس'); return null; }
  const prev = dictNow(), g = D.words.find(k => k.del && bare(k.w) === bare(w)), x = Object.assign({ id: g ? g.id : 'w' + uid(), w, ty }, (col || ty === 'p') && { col: col || nextCol() }, ak && { ask: 1 }), before = D.words;
  D.words = g ? D.words.map(k => k === g ? x : k) : [...D.words, x];
  if (!await retro([x], quiet)) { D.words = before; return null; } await saveDict(prev); if (!quiet) toast('اتضافت للقاموس'); return x;
}
const swatches = (cur, none) => `<div class="cols">${(none ? [['', '', 'زي النوع']] : []).concat(COL).map(c => `<button data-col="${c[0]}" class="${(cur || '') === c[0] ? 'on' : ''}" aria-label="${c[2]}">${c[0] ? `<span class="sw" style="background:var(--${c[0]})"></span>` : '—'}</button>`).join('')}</div>`;
const pickers = (l, st) => l.querySelectorAll('[data-col],[data-ty],[data-ak],[data-m]').forEach(b => b.onclick = () => { const k = 'col' in b.dataset ? 'col' : 'ty' in b.dataset ? 'ty' : 'ak' in b.dataset ? 'ak' : 'm'; st[k] = b.dataset[k]; b.parentElement.querySelectorAll('button').forEach(z => z.classList.toggle('on', z === b)); });
// كلمة جديدة أو تعديل كلمة
async function wordSheet(x, ty = 'p', pre = '') {
  if (!await needOff()) return null;
  const st = x ? { ty: x.ty, col: x.col || '', ak: x.ask ? '1' : '' } : { ty, col: ty === 'p' ? nextCol() : '', ak: '' }; let w = x ? x.w : pre;
  const v = await sheet(`<h2>${x ? escH(x.w) : 'كلمة جديدة'}</h2>${x ? '' : `<div class="fld"><input id="wi" placeholder="الاسم أو الكلمة" aria-label="الاسم أو الكلمة" autocomplete="off"></div>`}<div class="lb">النوع</div><div class="chk">${D.types.map(t => `<button data-ty="${t.id}" class="${t.id === st.ty ? 'on' : ''}">${escH(t.n)}</button>`).join('')}</div><div class="lb">اللون</div>${swatches(st.col, 1)}<div class="lb">وقت الكتابة</div><div class="chk"><button data-ak="" class="${st.ak ? '' : 'on'}">تلقائي</button><button data-ak="1" class="${st.ak ? 'on' : ''}">يسألني الأول</button></div><div class="btns"><button class="btn p" data-v="ok">حفظ</button>${x ? '<button class="btn d" data-v="del">مسح</button>' : ''}<button class="btn" data-v="">إلغاء</button></div>`, l => { pickers(l, st); const i = l.querySelector('#wi'); if (i) { i.value = pre; i.oninput = () => w = i.value; if (!pre) i.focus(); } });
  if (v === 'ok' && !x) return addWord(w, st.ty, st.col, st.ak);
  if (v === 'ok') { const u = usage([x.id]); if (u[0] && !await ask(escH(x.w), `التغيير هيتطبق على ${cnt(...u)}.`, 'طبّق')) return null; const prev = dictNow(); x.ty = st.ty; if (st.col) x.col = st.col; else delete x.col; if (st.ak) x.ask = 1; else delete x.ask; if (!x.ask) await retro([x], true); await saveDict(prev); toast('اتحفظ'); return x; }
  if (v === 'del') { const u = usage([x.id]); if (!await ask(`مسح «${escH(x.w)}» من القاموس؟`, u[0] ? `التنسيق هيتشال من ${cnt(...u)}، والكلام يفضل. واسمه في الحوار هيفضل ظاهر.` : `الكلام في ${U().thes} مش هيتغير.`, 'مسح', 1)) return null; const prev = dictNow(); x.del = 1; await saveDict(prev); toast('اتمسحت'); }
  return null;
}
async function typeSheet(t) {
  const st = t ? { m: t.m, col: t.col || '', b: t.b, i: t.i, u: t.u } : { m: '', col: 'c1' }; let n = t ? t.n : '';
  const v = await sheet(`<h2>${t ? 'نوع' : 'نوع جديد'}</h2><div class="fld"><input id="ti" placeholder="اسم النوع" aria-label="اسم النوع" autocomplete="off"></div><div class="lb">العلامات</div><div class="chk">${MARKS.map(m => `<button data-m="${escH(m)}" class="${m === st.m ? 'on' : ''}">${m ? m[0] + ' اسم ' + m[1] : 'من غير'}</button>`).join('')}</div><div class="lb">الشكل</div><div class="chk" id="bf">${[['b', '<b>بولد</b>'], ['i', '<i>إيتاليك</i>'], ['u', '<u>خط تحت</u>']].map(k => `<button data-f="${k[0]}" class="${st[k[0]] ? 'on' : ''}">${k[1]}</button>`).join('')}</div>${t && t.id === 'p' ? '<p>كل شخصية ليها لونها من صفحتها.</p>' : `<div class="lb">اللون</div>${swatches(st.col, 0)}`}<div class="btns"><button class="btn p" data-v="ok">حفظ</button>${t && !['p', 'l'].includes(t.id) ? '<button class="btn d" data-v="del">مسح</button>' : ''}<button class="btn" data-v="">إلغاء</button></div>`, l => { pickers(l, st); l.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { st[b.dataset.f] = st[b.dataset.f] ? 0 : 1; b.classList.toggle('on'); }); const i = l.querySelector('#ti'); i.value = n; i.oninput = () => n = i.value; });
  if (v === 'del') { if (live(D).some(w => w.ty === t.id)) return toast('فيه كلمات من النوع ده. غيّر نوعها أو امسحها الأول'); const prev = dictNow(); D.types = D.types.filter(k => k !== t); D.words.forEach(w => { if (w.ty === t.id) w.ty = 'l'; }); return saveDict(prev); }
  if (v !== 'ok') return; if (!n.trim()) return toast('اكتب اسم النوع');
  if (t) { const u = usage(live(D).filter(w => w.ty === t.id).map(w => w.id)); if (u[0] && !await ask(escH(n), `التغيير هيتطبق على ${cnt(...u)}.`, 'طبّق')) return; }
  const prev = dictNow(), z = t || { id: 't' + uid() }; Object.assign(z, { n: n.trim(), m: st.m, b: +!!st.b, i: +!!st.i, u: +!!st.u }); if (st.col) z.col = st.col; if (!t) D.types.push(z); await saveDict(prev); toast('اتحفظ');
}
// كلمات نوع واحد في شاشة لوحدها، والرجوع منها للقاموس
async function typeWords(id) {
  let q = ''; for (;;) {
    const t = D.types.find(k => k.id === id); if (!t) return; const l = live(D).filter(k => k.ty === id).sort((a, b) => bare(mk(a)).localeCompare(bare(mk(b)), 'ar'));
    const v = await sheet(`<div class="hdr"><button class="ic" data-v="" aria-label="رجوع">${ic('back')}</button><h2>${escH(t.n)}</h2><small>${num(l.length)}</small></div><div class="btns" style="margin:4px 0 12px"><button class="btn p" data-v="+">+ كلمة جديدة</button>${l.length > 1 ? '<button class="btn" data-v="mv">نقل كلمات</button>' : ''}</div>${l.length > 8 ? '<div class="fld"><input id="wq" placeholder="دور على كلمة" aria-label="دور على كلمة" autocomplete="off"></div>' : ''}<div class="box" id="wb">${id === 'p' ? `<button class="it" data-v="me"><div><b style="color:var(--${D.me.col})">أنا</b><small>لون كلامك في الحوار</small></div></button>` : ''}${l.map(k => `<button class="it" data-v="w:${k.id}" data-n="${escH(bare(mk(k)))}"><div><span class="tx" style="font-size:17px"><span data-w="${k.id}">${escH(mk(k))}</span></span>${k.ask ? '<small>يسألني الأول</small>' : ''}</div></button>`).join('')}</div>${l.length || id === 'p' ? '' : '<p class="pe">لسه مفيش كلمات من النوع ده.</p>'}<p class="pe" id="wn" hidden>مفيش كلمة بالشكل ده.</p>`, z => {
      const i = z.querySelector('#wq'); if (!i) return; const f = () => { q = i.value; let n = 0; z.querySelectorAll('[data-n]').forEach(b => { b.hidden = !b.dataset.n.includes(bare(q)); n += !b.hidden; }); const m = z.querySelector('[data-v=me]'); if (m) m.hidden = !!bare(q); z.querySelector('#wn').hidden = !!n; }; i.value = q; i.oninput = f; f(); });
    if (!v) return; if (v === '+') await wordSheet(null, id); else if (v === 'mv') await moveWords(id); else if (v === 'me') await meSheet(); else await wordSheet(D.words.find(k => k.id === v.slice(2)));
  }
}
// نقل كذا كلمة مرة واحدة من نوع لنوع. الاختيار بيفضل محفوظ وإنت بتدور
async function moveWords(id) {
  const pick = new Set(); let q = '';
  for (;;) {
    const t = D.types.find(k => k.id === id), l = live(D).filter(k => k.ty === id).sort((a, b) => bare(mk(a)).localeCompare(bare(mk(b)), 'ar')); if (!t || !l.length) return;
    const v = await sheet(`<div class="hdr"><button class="ic" data-v="" aria-label="رجوع">${ic('back')}</button><h2>نقل من ${escH(t.n)}</h2><small id="pn"></small></div>${l.length > 8 ? '<div class="fld"><input id="wq" placeholder="دور على كلمة" aria-label="دور على كلمة" autocomplete="off"></div>' : ''}<div class="jl"><button class="po" id="pa" role="checkbox"><span class="bx"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></span><span></span></button>${l.map(k => `<button class="po" data-j="${k.id}" data-n="${escH(bare(mk(k)))}" role="checkbox"><span class="bx"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></span><span class="tx" style="font-size:17px"><span data-w="${k.id}">${escH(mk(k))}</span></span></button>`).join('')}</div><p class="pe" id="wn" hidden>مفيش كلمة بالشكل ده.</p><div class="btns"><button class="btn p" id="pm"></button><button class="btn" data-v="">إلغاء</button></div>`, z => {
      const B = [...z.querySelectorAll('[data-j]')], a = z.querySelector('#pa'), i = z.querySelector('#wq'), seen = () => B.filter(b => !b.hidden), set = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-checked', on); };
      const draw = () => { B.forEach(b => set(b, pick.has(b.dataset.j))); const s = seen(); set(a, s.length > 0 && s.every(b => pick.has(b.dataset.j))); a.hidden = !s.length; a.lastElementChild.textContent = q.trim() ? `كل اللي ظاهر (${num(s.length)})` : `الكل (${num(s.length)})`; z.querySelector('#wn').hidden = !!s.length; z.querySelector('#pn').textContent = pick.size ? `${num(pick.size)} من ${num(l.length)}` : num(l.length); z.querySelector('#pm').textContent = pick.size ? `انقل ${num(pick.size)}` : 'علّم على الكلمات'; };
      const filt = () => { B.forEach(b => b.hidden = !b.dataset.n.includes(bare(q))); draw(); };
      B.forEach(b => b.onclick = () => { const k = b.dataset.j; pick.has(k) ? pick.delete(k) : pick.add(k); draw(); }); a.onclick = () => { const s = seen(), all = s.every(b => pick.has(b.dataset.j)); s.forEach(b => all ? pick.delete(b.dataset.j) : pick.add(b.dataset.j)); draw(); };
      if (i) { i.value = q; i.oninput = () => { q = i.value; filt(); }; } z.querySelector('#pm').onclick = () => pick.size ? sheetDone('go') : toast('علّم على الكلمات الأول'); filt(); });
    if (!v) return;
    let to = await sheet(`<h2>نقل ${num(pick.size)} لأنهي نوع؟</h2><div class="box">${D.types.filter(k => k.id !== id).map(k => `<button class="it" data-v="${k.id}"><div>${escH(k.n)}</div><small>${num(live(D).filter(w => w.ty === k.id).length)}</small></button>`).join('')}<button class="it" data-v="+"><div>+ نوع جديد</div></button></div>`); if (!to) continue;
    let prev = dictNow(); if (to === '+') { const n = D.types.length; await typeSheet(null); if (D.types.length === n) continue; to = D.types[n].id; }
    const ws = live(D).filter(w => pick.has(w.id)), n = D.types.find(k => k.id === to).n;
    ws.forEach(w => { if (to === 'p') w.col = w.col || nextCol(); else if (w.ty === 'p') delete w.col; w.ty = to; }); await saveDict(prev); toast(`اتنقل ${num(ws.length)} إلى ${n}`); return;
  }
}
async function meSheet() { const st = { col: D.me.col }; if (await sheet(`<h2>لون كلامك</h2>${swatches(st.col, 0)}<div class="btns"><button class="btn p" data-v="1">حفظ</button><button class="btn" data-v="">إلغاء</button></div>`, l => pickers(l, st))) { const prev = dictNow(); D.me.col = st.col; await saveDict(prev); } }
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0] || 1;
// كل نوع كلمات يتبدل بإيه. التخمين من اسم النوع، والاختيار للمستخدم
async function repSheet() {
  const st = Object.fromEntries(D.types.map(t => [t.id, guessRep(t)])), v = await sheet(`<h2>كل نوع يتبدل بإيه؟</h2><p>الفعل بيتبدل بفعل في نفس زمنه وصيغته.</p>${D.types.map(t => `<div class="lb">${escH(t.n)} (${num(live(D).filter(w => w.ty === t.id).length)})</div><div class="chk">${REPS.map(r => `<button data-t="${t.id}" data-r="${r[0]}" class="${st[t.id] === r[0] ? 'on' : ''}">${r[1]}</button>`).join('')}</div>`).join('')}<div class="btns"><button class="btn p" data-v="ok">تمام</button><button class="btn" data-v="">إلغاء</button></div>`, l => l.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { st[b.dataset.t] = b.dataset.r; b.parentElement.querySelectorAll('button').forEach(z => z.classList.toggle('on', z === b)); }));
  if (!v) return false; D.types.forEach(t => t.r = st[t.id]); await saveDict(); return true;
}
async function dictSheet() {
  for (;;) {
    const w = live(D);
    const v = await sheet(`<h2>القاموس والرموز</h2><div class="btns" style="margin:8px 0 4px"><button class="btn p" data-v="+">كلمة جديدة</button>${D.prev ? '<button class="btn" data-v="undo">تراجع عن آخر تعديل</button>' : ''}</div>${open_() && page !== 'edit' && w.length ? `<h3>تبديل الكلمات</h3><div class="box"><button class="it" data-v="m!" role="switch" aria-checked="${masked()}"><div>كلمات عشوائية مكان كلمات القاموس<small>${masked() ? 'شغال. دوس عشان كل كلمة ترجع لأصلها' : 'في العرض بس، والأصل محفوظ زي ما هو'}</small></div><i class="swi"></i></button>${masked() ? '<button class="it" data-v="m~"><div>كلمات عشوائية تانية</div></button>' : ''}<button class="it" data-v="m="><div>كل نوع يتبدل بإيه</div></button></div>` : ''}<h3>الكلمات</h3><div class="box">${D.types.map(t => `<button class="it" data-v="L:${t.id}"><div>${escH(t.n)}</div><small>${num(w.filter(k => k.ty === t.id).length)}</small>${ic('fwd')}</button>`).join('')}</div><h3>أنواع الكلمات</h3><div class="box">${D.types.map(t => `<button class="it" data-v="t:${t.id}"><div>${escH(t.n)}</div></button>`).join('')}<button class="it" data-v="t+"><div>+ نوع جديد</div></button></div><h3>المسارات</h3><div class="box">${D.tracks.map(t => `<button class="it" data-v="T:${t.id}"><b class="sy">${escH(t.s || '؟')}</b><div><b style="color:var(--${t.lc})">${escH(t.n)}</b>${t.multi ? `<small>${num(D.worlds.filter(w => w.tr === t.id).length)} عناوين</small>` : ''}</div></button>`).join('')}<button class="it" data-v="T+"><div>+ مسار جديد</div></button></div><h3>فقرات الرموز</h3><div class="box">${D.sym.map(t => `<button class="it" data-v="s:${t.id}"><b class="sy">${escH(t.s || '؟')}</b><div>${escH(t.n)}</div></button>`).join('')}<button class="it" data-v="s+"><div>+ نوع برمز جديد</div></button></div><div class="btns"><button class="btn" data-v="">إغلاق</button></div>`);
    if (!v) break;
    if (v === 'm!') { if (S.mk) { delete S.mk; persist(); remask(); redraw(); toast('الكلمات رجعت لأصلها'); } else if (D.types.every(t => t.r) || await repSheet()) { S.mk = seed(); persist(); remask(); redraw(); toast('الكلمات اتبدلت'); } } else if (v === 'm~') { S.mk = seed(); persist(); remask(); redraw(); } else if (v === 'm=') await repSheet();
    else if (v === '+') await wordSheet(null); else if (v === 'T+') await trackSheet(null); else if (v.startsWith('T:')) await trackSheet(D.tracks.find(k => k.id === v.slice(2))); else if (v === 's+') await symSheet(null); else if (v.startsWith('s:')) await symSheet(D.sym.find(k => k.id === v.slice(2))); else if (v === 't+') await typeSheet(null); else if (v.startsWith('L:')) await typeWords(v.slice(2)); else if (v[0] === 't') await typeSheet(D.types.find(k => k.id === v.slice(2)));
    else if (v === 'undo' && await needOff() && await ask('تراجع عن آخر تعديل؟', 'القاموس والتنسيق هيرجعوا زي ما كانوا قبله.', 'تراجع')) { const o = normD(JSON.parse(D.prev), !open_()); o.q = D.q; D = o; await retro(live(D).filter(k => !k.ask), true); await saveDict(); toast('رجع زي ما كان'); }
  }
  if (page === 'home') home(); if (page === 'view') view(cur);
}
async function dictTool() {
  const r = rng(), p = getPos(), s = r && (r.startContainer.parentElement.closest('[data-w],[data-x]') || (r.startContainer.nodeType === 1 && r.startContainer.childNodes[r.startOffset] || {}).dataset && r.startContainer.childNodes[r.startOffset]), t = r ? r.toString().trim() : '';
  if (s && s.dataset && (s.dataset.w || s.dataset.x)) { const id = s.dataset.w || s.dataset.x, on = !!s.dataset.w, w = D.words.find(k => k.id === id), v = await sheet(`<h2>${escH(s.textContent)}</h2><div class="box"><button class="it" data-v="t"><div>${on ? 'خليها عادية هنا' : 'رجّع التنسيق هنا'}</div></button><button class="it" data-v="e"><div>تعديل في القاموس</div></button></div>`);
    if (v === 't') { commit(); delete s.dataset[on ? 'w' : 'x']; s.dataset[on ? 'x' : 'w'] = id; setPos(p); commit(); changed(); } if (v === 'e' && w) { await wordSheet(w); setPos(p); } return; }
  if (t && t.length <= 40 && !t.includes('\n')) await wordSheet(null, 'p', t); else await dictSheet(); if (page === 'edit') setPos(p);
}
// دمج قاموس جاي من ملف مستورد في T، وبيرجع النص بعد توحيد الأرقام المميزة
function mergeDict(T, d, h) {
  if (!d) return h; d = normD(d, T === S.adict); const map = {}, art = T === S.adict, same = JSON.stringify(pubD(T)) === JSON.stringify(newDict(art));
  if (same) { Object.assign(T, pubD(d)); return h; }
  for (const k of ['types', 'f', 'tracks']) for (const t of d[k]) if (!T[k].some(z => z.id === t.id)) T[k].push(t);
  for (const t of d.sym) if (!T.sym.some(z => z.id === t.id)) { if ([...T.sym, ...T.tracks].some(z => z.s === t.s)) t.s = ''; T.sym.push(t); }
  for (const w of d.words) { const e = T.words.find(k => bare(k.w) === bare(w.w)); if (e) map[w.id] = e.id; else if (!T.words.some(k => k.id === w.id)) T.words.push(w); }
  for (const w of d.worlds) { const e = T.worlds.find(k => k.tr === w.tr && bare(k.n) === bare(w.n)); if (e) map[w.id] = e.id; else if (!T.worlds.some(k => k.id === w.id)) T.worlds.push(w); }
  if (!h) return h; const r = doc(h); r.querySelectorAll('[data-w],[data-x],[data-s],[data-t]').forEach(e => { for (const k of ['w', 'x', 's', 't']) if (map[e.dataset[k]]) e.dataset[k] = map[e.dataset[k]]; }); return clean(r);
}

// ---------- أنواع الفقرات برمز ----------
async function symSheet(t) {
  const st = t ? { ...t } : { s: '', n: '', lc: 'c5', ln: 1 };
  const chips = (k, a) => `<div class="chk">${a.map(([v, l]) => `<button data-g="${k}" data-x="${v}">${l}</button>`).join('')}</div>`, tog = a => `<div class="chk">${a.map(([k, l]) => `<button data-t="${k}">${l}</button>`).join('')}</div>`, sw = k => `<div class="cols">${[['', '', 'من غير لون']].concat(COL).map(c => `<button data-g="${k}" data-x="${c[0]}" aria-label="${c[2]}">${c[0] ? `<span class="sw" style="background:var(--${c[0]})"></span>` : '—'}</button>`).join('')}</div>`;
  let ok = false; for (;;) {
    const v = await sheet(`<h2>${t ? 'نوع فقرة' : 'نوع فقرة جديد'}</h2><div class="exm"><div class="tx"><p id="pv"></p></div></div><div class="two"><div><div class="lb">الرمز</div><div class="fld"><input id="ys" maxlength="3" aria-label="الرمز" autocomplete="off"></div></div><div><div class="lb">الاسم</div><div class="fld"><input id="yn" aria-label="الاسم" autocomplete="off"></div></div></div>
    <div class="lb">الشكل</div>${tog([['b', '<b>بولد</b>'], ['i', '<i>إيتاليك</i>'], ['u', '<u>خط تحت</u>'], ['ln', 'شريط على اليمين'], ['bg', 'تظليل'], ['one', 'عنوان (سطر واحد)']])}<div class="lb">لون الكلام</div>${sw('col')}<div id="lcw"><div class="lb">لون الشريط والتظليل</div>${sw('lc')}</div><div class="lb">الحجم</div>${chips('z', [['2', 'صغير'], ['', 'عادي'], ['5', 'كبير'], ['6', 'أكبر']])}<div class="lb">المحاذاة</div>${chips('al', [['', 'زي النص'], ['right', 'يمين'], ['center', 'وسط'], ['left', 'شمال']])}<div class="lb">الهامش</div>${chips('mg', [[0, 'من غير'], [1, 'متوسط'], [2, 'واسع']])}<div class="lb">كلمة ثابتة قبل الفقرة (اختياري)</div><div class="fld"><input id="yp" placeholder="زي: رسالة:" aria-label="كلمة ثابتة قبل الفقرة" autocomplete="off"></div>
    <div class="btns"><button class="btn p" data-v="ok">حفظ</button>${t ? '<button class="btn d" data-v="del">مسح</button>' : ''}<button class="btn" data-v="">إلغاء</button></div>`, l => {
      const f = { s: $('#ys'), n: $('#yn'), pre: $('#yp') }, draw = () => { l.querySelectorAll('[data-g]').forEach(b => b.classList.toggle('on', String(st[b.dataset.g] || (b.dataset.g === 'mg' ? 0 : '')) === b.dataset.x)); l.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', !!st[b.dataset.t])); $('#lcw').hidden = !st.ln && !st.bg; const p = $('#pv'); p.style.cssText = 'color:var(--ink);' + symCSS(st) + ';margin-top:0;margin-bottom:0'; p.innerHTML = (st.pre ? `<b>${escH(st.pre)}</b> ` : '') + escH(st.n || 'شكل الفقرة') + ' هيبقى كده.'; };
      for (const k in f) { f[k].value = st[k] || ''; f[k].oninput = () => { st[k] = f[k].value.trim(); draw(); }; }
      l.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { st[b.dataset.g] = b.dataset.g === 'mg' ? +b.dataset.x : b.dataset.x; draw(); }); l.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { st[b.dataset.t] = st[b.dataset.t] ? 0 : 1; draw(); }); draw();
    });
    if (!v) return null;
    if (v === 'del') { const u = usage([t.id]); if (!await ask(`مسح «${escH(t.n)}»؟`, u[0] ? `الشكل هيتشال من ${cnt(...u)}، والكلام يفضل.` : 'مش مستخدم في أي مكان.', 'مسح', 1)) return null; const prev = dictNow(); D.sym = D.sym.filter(k => k !== t); await saveDict(prev); toast('اتمسح'); return null; }
    const bad = !st.n ? 'اكتب اسم النوع' : !st.s ? 'اكتب الرمز' : /[\p{L}\p{N}\p{M}:\s]/u.test(st.s) ? 'الرمز ما ينفعش يكون حرف أو رقم أو نقطتين' : [...D.sym, ...D.tracks].some(k => k !== t && k.s === st.s) ? 'الرمز ده مستخدم في نوع تاني' : '';
    if (!bad) { ok = true; break; } toast(bad);
  }
  if (!ok) return null; if (t) { const u = usage([t.id]); if (u[0] && !await ask(escH(st.n), `التغيير هيتطبق على ${cnt(...u)}.`, 'طبّق')) return null; }
  const prev = dictNow(), z = { ...st, id: t ? t.id : 'k' + uid() }, i = D.sym.indexOf(t); if (i < 0) D.sym.push(z); else D.sym[i] = z; D = normD(D, !open_()); await saveDict(prev); toast('اتحفظ'); return D.sym.find(k => k.id === z.id);
}
// ---------- المسارات ----------
async function trackSheet(t) {
  const st = t ? { ...t } : { s: '', n: '', lc: 'c12', bc: 'c12' }, sw = k => `<div class="cols">${COL.map(c => `<button data-g="${k}" data-x="${c[0]}" aria-label="${c[2]}"><span class="sw" style="background:var(--${c[0]})"></span></button>`).join('')}</div>`;
  for (;;) {
    const ws = t ? D.worlds.filter(w => w.tr === t.id) : [];
    const v = await sheet(`<h2>${t ? 'مسار' : 'مسار جديد'}</h2><style id="ps"></style><div class="exm"><div class="tx"><p data-t="pvw" data-f="1">سرد جوه المسار.</p><p data-t="pvw" data-s="me">وحوار كمان.</p></div></div><div class="two"><div><div class="lb">الرمز</div><div class="fld"><input id="ys" maxlength="3" aria-label="الرمز" autocomplete="off"></div></div><div><div class="lb">الاسم</div><div class="fld"><input id="yn" aria-label="الاسم" autocomplete="off"></div></div></div>
    <div class="chk"><button id="mu">أكتر من عالم، كل واحد بعنوان</button></div>${ws.length ? `<div class="lb">العناوين</div><div class="box" style="margin-bottom:14px">${ws.map(w => `<button class="it" data-v="w:${w.id}"><div>${w.col ? `<b style="color:var(--${w.col})">${escH(w.n)}</b>` : escH(w.n)}<small>في ${num(worldUse(w.id))} ${U().a}</small></div></button>`).join('')}</div>` : ''}<div class="lb">لون الشريط</div>${sw('lc')}<div class="lb">لون الخلفية</div>${sw('bc')}<div class="btns"><button class="btn p" data-v="ok">حفظ</button>${t ? '<button class="btn d" data-v="del">مسح</button>' : ''}<button class="btn" data-v="">إلغاء</button></div>`, l => {
      const f = { s: $('#ys'), n: $('#yn') }, draw = () => { l.querySelectorAll('[data-g]').forEach(b => b.classList.toggle('on', st[b.dataset.g] === b.dataset.x)); $('#mu').classList.toggle('on', !!st.multi); $('#ps').textContent = trackCSS('pvw', (st.n || 'اسم المسار') + (st.multi ? ': عنوان العالم' : ''), st.lc, st.bc); };
      for (const k in f) { f[k].value = st[k] || ''; f[k].oninput = () => { st[k] = f[k].value.trim(); draw(); }; } $('#mu').onclick = () => { st.multi = st.multi ? 0 : 1; draw(); }; l.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { st[b.dataset.g] = b.dataset.x; draw(); }); draw(); });
    if (!v) return; if (v.startsWith('w:')) { await worldSheet(D.worlds.find(w => w.id === v.slice(2))); t = D.tracks.find(k => k.id === t.id); continue; }
    if (v === 'del') { const u = usage([t.id, ...ws.map(w => w.id)]); if (!await ask(`مسح مسار «${escH(t.n)}»؟`, u[0] ? `الإطار هيتشال من ${cnt(...u)}، والكلام يفضل ويبان كأنه من القصة الأساسية.` : 'مش مستخدم في أي مكان.', 'مسح', 1)) continue; const prev = dictNow(); D.tracks = D.tracks.filter(k => k !== t); D.worlds = D.worlds.filter(w => w.tr !== t.id); await saveDict(prev); toast('اتمسح'); return; }
    const bad = !st.n ? 'اكتب اسم المسار' : !st.s ? 'اكتب الرمز' : /[\p{L}\p{N}\p{M}:\s]/u.test(st.s) ? 'الرمز ما ينفعش يكون حرف أو رقم أو نقطتين' : [...D.sym, ...D.tracks].some(k => k !== t && k.s === st.s) ? 'الرمز ده مستخدم في نوع تاني' : ''; if (bad) { toast(bad); continue; }
    if (t) { const u = usage([t.id, ...ws.map(w => w.id)]); if (u[0] && !await ask(escH(st.n), `التغيير هيتطبق على ${cnt(...u)}.`, 'طبّق')) continue; }
    const prev = dictNow(), z = { ...st, id: t ? t.id : 'tr' + uid() }, i = D.tracks.indexOf(t); if (i < 0) D.tracks.push(z); else D.tracks[i] = z; D = normD(D, !open_()); await saveDict(prev); toast('اتحفظ'); return;
  }
}
async function worldSheet(w) {
  let n = w.n; const st = { col: w.col || '' }, u = worldUse(w.id);
  const v = await sheet(`<h2>عنوان</h2><div class="fld"><input id="wi" maxlength="60" aria-label="العنوان" autocomplete="off"></div><div class="lb">لون خاص (— يعني لون المسار)</div>${swatches(st.col, 1)}<div class="btns"><button class="btn p" data-v="ok">حفظ</button><button class="btn d" data-v="del">مسح</button><button class="btn" data-v="">إلغاء</button></div>`, l => { pickers(l, st); const i = l.querySelector('#wi'); i.value = n; i.oninput = () => n = i.value.trim(); });
  if (v === 'del') { if (u) return toast(`مستخدم في ${num(u)} ${u > 2 && u < 11 ? U().many : U().a}. غيّر عنوانه أو انقل الفقرات الأول`); const prev = dictNow(); D.worlds = D.worlds.filter(k => k !== w); await saveDict(prev); }
  if (v !== 'ok') return; if (!n) return toast('اكتب العنوان'); if (D.worlds.some(k => k !== w && k.tr === w.tr && bare(k.n) === bare(n))) return toast('فيه عالم بنفس العنوان');
  if (u && !await ask(escH(n), `التغيير هيتطبق في ${num(u)} ${u > 2 && u < 11 ? U().many : U().a}.`, 'طبّق')) return; const prev = dictNow(); w.n = n; if (st.col) w.col = st.col; else delete w.col; await saveDict(prev); toast('اتحفظ');
}
