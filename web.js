'use strict';
// طبقة الويب: بتقوم مقام الجزء الأصلي في تطبيق أندرويد (حفظ، ملفات، رجوع) وبتزامن مع Google Drive
const WEB = (() => {
  const K = 'maqalat.', get = k => { try { return localStorage.getItem(K + k); } catch (e) { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(K + k) : localStorage.setItem(K + k, v); return true; } catch (e) { return false; } };
  const J = s => { try { return JSON.parse(s); } catch (e) { return null; } };
  // جوه تطبيق أندرويد: البيانات بتفضل في ملف التطبيق نفسه، والملفات والرجوع عن طريقه
  const H = window.Native;
  window.Native = H ? { load: b => H.load(!!b), save(s) { const ok = H.save(s); if (ok) queue(); return ok; }, saveFile: (n, b) => H.saveFile(n, b), pickFile: () => H.pickFile(), exit: () => H.exit(), paint: (c, d) => H.paint(c, !!d) } : {
    load: b => get(b ? 'bak' : 'data') || '',
    save(s) { const o = get('data'); if (o === s) return true; if (o) put('bak', o); if (!put('data', s)) { put('bak', null); if (!put('data', s)) return false; } queue(); return true; },
    saveFile(name, b) { const u = URL.createObjectURL(new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))])), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); onSaved(true); },
    pickFile() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,.zip,.txt,.md'; i.onchange = async () => { const f = i.files[0]; if (f) onPicked(b64(new Uint8Array(await f.arrayBuffer()))); }; i.click(); },
    exit() { }, paint(c) { let m = document.querySelector('meta[name=theme-color]'); if (m) m.content = c; }
  };
  // ---------- المزامنة ----------
  // آخر نسخة اتفقنا عليها مع Drive: في IndexedDB عشان مساحة localStorage تفضل كلها للبيانات
  let dbp = null; const db = () => dbp = dbp || new Promise((ok, no) => { const r = indexedDB.open('maqalat', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const kv = async (m, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('kv', m), r = f(t.objectStore('kv')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
  const baseGet = async () => { let v = null; try { v = await kv('readonly', o => o.get('base')); } catch (e) { } return J(v || get('base')); };
  const baseDel = async () => { put('base', null); try { await kv('readwrite', o => o.delete('base')); } catch (e) { } };
  const baseSet = async v => { try { await kv('readwrite', o => o.put(v, 'base')); put('base', null); } catch (e) { await baseDel(); if (!put('base', v)) { put('bak', null); if (!put('base', v)) toast('مساحة التخزين قربت تخلص'); } } };
  // اللي بيتزامن: المقالات والفصول (مشفرة) والقواميس والترتيب. المظهر والمسودة بيفضلوا على كل جهاز لوحده
  const PART = ['vault', 'dict', 'adict', 'ao'], IK = ['title', 'body', 'p', 'h', 'm', 'cr', 'up', 'del', 'seed', 'man'];
  const canon = v => Array.isArray(v) ? '[' + v.map(canon).join() + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined && v[k] !== null).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join() + '}' : JSON.stringify(v === undefined ? null : v);
  const same = (a, b) => canon(a) === canon(b), pick = s => { const r = { v: 1, items: s.items }; for (const k of PART) if (s[k]) r[k] = s[k]; return JSON.parse(JSON.stringify(r)); };
  // شكل القاموس العادي بيتوحد عشان المقارنة ما تعتبرش قاموس فاضي تغيير
  const norm = s => { const r = pick(s); if (r.adict) { r.adict = pubD(normD(r.adict, 1)); if (same(r.adict, pubD(newDict(1)))) delete r.adict; } return r; };
  let cfg = J(get('sync')), state = cfg ? 'wait' : 'off', busy_ = false, again = false, tm = null, last = +(get('at') || 0), fails = 0;
  const URLRE = /^https:\/\/script\.google\.com\/(?:a\/[^/]+\/)?macros\/s\/[\w-]+\/exec$/;
  const LABEL = { off: 'مش متوصل', wait: 'في انتظار المزامنة', run: 'بيزامن دلوقتي', ok: '', off_: 'مفيش نت، الكتابة محفوظة على الجهاز', bad: 'المفتاح غير صحيح', err: 'المزامنة فشلت، هيحاول تاني', hold: 'فيه تحديث من جهاز تاني، هيتطبق لما تخلص كتابة' };
  const text = () => state === 'ok' ? 'آخر مزامنة ' + new Date(last).toLocaleTimeString('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' }) : LABEL[state];
  const set = s => { state = s; const e = document.querySelector('#gd small'); if (e) e.textContent = text(); };
  async function call(o) { const r = await fetch(cfg.url, { method: 'POST', body: JSON.stringify({ k: cfg.key, ...o }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow', credentials: 'omit' }); const j = J(await r.text()); if (!j) throw Error('reply'); if (j.error) throw Error(j.error); return j; }
  function queue(ms = 3000) { if (!cfg) return; if (state === 'ok') set('wait'); clearTimeout(tm); tm = setTimeout(sync, ms); }
  // نسخة لسه ماتكتبش فيها حاجة، حتى لو اتحط لها مفتاح
  const fresh = s => !s.dict && !(s.adict && !same(s.adict, pubD(newDict(1)))) && s.items.every(x => x.seed && !x.del);
  const enc = s => canon([s.vault, s.dict, s.items.filter(x => x.p).map(x => [x.id, x.p]).sort()]);

  function merge(b, l, r) { // b = آخر نسخة اتفقنا عليها، l = الجهاز، r = Drive
    b = b || { items: [] }; const out = { v: 1 }, M = s => new Map(s.items.map(x => [x.id, x])), B = M(b), L = M(l), R = M(r); let dup = 0, both = false;
    const way = (x, y, z) => same(y, x) ? z : same(z, x) ? y : same(y, z) ? y : undefined;
    let L_ = l; if (!same(l.vault, r.vault)) { if (enc(l) === enc(b)) { L_ = { ...l, vault: r.vault, dict: r.dict, items: l.items.filter(x => !x.p || R.has(x.id)).map(x => x.p ? { ...x, p: R.get(x.id).p } : x) }; } else if (enc(r) !== enc(b)) return null; else { const f = merge(b, r, l); return f; } }
    const LL = M(L_), items = new Map();
    for (const id of new Set([...LL.keys(), ...R.keys()])) { const x = B.get(id), y = LL.get(id), z = R.get(id);
      if (!y || !z) { const k = y || z; if (!x || !same(k, x)) items.set(id, k); continue; }
      const o = { id }; let clash = false; for (const k of IK) { let v = way(x ? x[k] : undefined, y[k], z[k]); if (v === undefined && !same(y[k], z[k]) && !(same(y[k], x && x[k]) || same(z[k], x && x[k]))) { if (k === 'p' || !y.p && (k === 'body' || k === 'h')) clash = true; v = y[k]; } if (v !== undefined && v !== null) o[k] = v; }
      if (clash) { items.set(id, z); const n = uid(); items.set(n, { ...y, id: n, after: id }); dup++; } else items.set(id, o); }
    const ord = s => s.items.map(x => x.id), com = (s, t) => { const h = new Set(ord(t)); return ord(s).filter(i => h.has(i)); }, moved = b.items.length && !same(com(L_, b), com(b, L_)), P = moved ? L_ : r, Q = moved ? r : L_, seq = ord(P).filter(i => items.has(i));
    const add = (id, prev) => { if (!items.has(id) || seq.includes(id)) return; const i = prev ? seq.indexOf(prev) : -1; seq.splice(i < 0 ? (prev === null ? 0 : seq.length) : i + 1, 0, id); };
    ord(Q).forEach((id, i, a) => add(id, i ? a[i - 1] : null)); for (const [id, x] of items) if (x.after) { add(id, x.after); delete x.after; }
    out.items = seq.map(i => items.get(i)); for (const k of PART) { let v = way(b[k], L_[k], r[k]); if (v === undefined && !same(L_[k], r[k]) && !same(L_[k], b[k]) && !same(r[k], b[k])) { v = L_[k]; if (k === 'dict' || k === 'adict') both = true; } if (v !== undefined && v !== null) out[k] = v; }
    return { s: out, dup, both };
  }
  async function take(n, rdict) { // حط الحالة الجديدة في التطبيق المفتوح
    const vc = !same(S.vault, n.vault || null), was = open_(); await flush(); S.items = n.items; for (const k of PART) { if (n[k]) S[k] = n[k]; else if (k === 'vault') S.vault = null; else delete S[k]; }
    if (vc && S.draft) S.draft = null; if (was && !vc && S.vault) { const k = key; await openAll(k); if (rdict) { try { mergeDict(D, await unseal(k, unb64(rdict)), ''); await saveDict(); } catch (e) { } } } else { key = null; pw = null; loadArticles(); }
    persist(); if (page === 'view' && find(cur) && plain.has(cur) && was === open_()) { const y = $('#mn').scrollTop; view(cur); $('#mn').scrollTop = y; } else if (page === 'settings' && was === open_()) settings(); else home();
  }
  const quiet = () => page !== 'edit' && page !== 'order' && !layer.innerHTML && !ddClose && !moving;
  const mark = async (rev, s) => { await baseSet(JSON.stringify(s)); if (!cfg) return; cfg.rev = rev; put('sync', JSON.stringify(cfg)); last = Date.now(); put('at', String(last)); };
  async function sync() {
    if (!cfg) return; if (busy_) { again = true; return; } busy_ = true; clearTimeout(tm); set('run');
    try {
      for (let n = 0; n < 4; n++) {
        const g = await call({ op: 'get', rev: cfg.rev || 0 }), base = await baseGet();
        if (g.data) { // Drive أحدث من اللي عندنا
          if (!quiet()) { set('hold'); busy_ = false; tm = setTimeout(sync, 5000); return; }
          const r = norm(sanState(g.data.data) || { items: [] }), l = norm(S); let m;
          if (fresh(l) && !S.draft && !fresh(r)) m = { s: r }; else if (!cfg.rev && fresh(r) && (l.vault || !r.vault)) m = { s: l }; else { m = merge(cfg.rev ? base : null, l, r); if (!cfg.rev && l.vault && r.vault && !same(l.vault, r.vault)) m = null; }
          if (!m) { busy_ = false; const v = await sheet('<h2>الجهاز وDrive مختلفين</h2><p>المفتاح في المكانين مش واحد، فمينفعش يتدمجوا. تختار أنهي نسخة؟ التانية هتفضل محفوظة في النسخ الاحتياطية على Drive.</p><div class="btns"><button class="btn p" data-v="r">نسخة Drive</button><button class="btn" data-v="l">نسخة الجهاز</button></div>'); busy_ = true;
            if (v === 'l') { await call({ op: 'keep', data: pack(r) }); const p = await call({ op: 'put', rev: g.rev, data: pack(l) }); if (p.stale) continue; await mark(p.rev, l); set('ok'); break; } if (v !== 'r') { set('wait'); break; } await call({ op: 'keep', data: pack(l) }); m = { s: r }; }
          await take(m.s, m.both ? r.dict : null); await mark(g.rev, r); if (m.dup) toast(`${U().a} اتعدل من جهازين، احتفظت بالنسختين`); continue;
        }
        const l = norm(S); if (g.rev && base && same(l, base)) { last = Date.now(); put('at', String(last)); set('ok'); break; }
        const p = await call({ op: 'put', rev: g.rev, data: pack(l) }); if (p.stale) continue; await mark(p.rev, l); set('ok'); break;
      }
      if (state === 'run') queue(2000); fails = 0;
    } catch (e) { fails++; if (e.message === 'key') set('bad'); else { set(navigator.onLine === false ? 'off_' : 'err'); tm = setTimeout(sync, Math.min(120000, 8000 * fails)); } }
    busy_ = false; if (again) { again = false; queue(500); }
  }
  const pack = s => ({ maqalat: 1, at: Date.now(), data: s });
  function parse(s, c) { try { const u = new URL(s.trim()), k = u.searchParams.get('k') || (c || '').trim(); return URLRE.test(u.origin + u.pathname) && k && k.length > 15 ? { url: u.origin + u.pathname, key: k } : null; } catch (e) { return null; } }
  async function setup() {
    if (cfg) { const v = await sheet(`<h2>Google Drive</h2><p>${text()}</p><div class="btns"><button class="btn p" data-v="s">زامن دلوقتي</button><button class="btn" data-v="c">انسخ رابط الربط لجهاز تاني</button><button class="btn d" data-v="x">افصل</button></div>`); if (v === 'c') { try { await navigator.clipboard.writeText(cfg.url + '?k=' + cfg.key); toast('اتنسخ'); } catch (e) { toast('المتصفح منع النسخ'); } } if (v === 's') { await sync(); if (page === 'settings') toast(text()); } if (v === 'x' && await ask('تفصل المزامنة؟', 'اللي على الجهاز وعلى Drive هيفضلوا زي ما هم، بس مش هيتحدثوا مع بعض.', 'افصل')) { cfg = null; clearTimeout(tm); for (const k of ['sync', 'at']) put(k, null); await baseDel(); set('off'); } return; }
    let t = '', kc = ''; const v = await sheet('<h2>ربط Google Drive</h2><p>الصق رابط السكريبت وكود الربط. لو معاك رابط ربط من جهاز تاني، الصقه لوحده وسيب الكود فاضي.</p><div class="fld"><input id="gu" dir="ltr" placeholder="https://script.google.com/…" aria-label="رابط السكريبت" autocomplete="off"></div><div class="fld"><input id="gk" dir="ltr" placeholder="كود الربط" aria-label="كود الربط" autocomplete="off"></div><div class="btns"><button class="btn p" data-v="1">اربط</button><button class="btn" data-v="">إلغاء</button></div>', () => { $('#gu').oninput = e => t = e.target.value; $('#gk').oninput = e => kc = e.target.value; $('#gu').focus(); });
    if (!v) return; const c = parse(t, kc); if (!c) return toast('الرابط ده مش مظبوط'); cfg = { ...c, rev: 0 }; await baseDel(); await sync(); if (state === 'bad' || state === 'err' && !cfg.rev) { const m = text(); cfg = null; clearTimeout(tm); put('sync', null); set('off'); return toast(m === LABEL.bad ? m : 'مقدرتش أوصل للسكريبت، راجع الرابط'); } put('sync', JSON.stringify(cfg)); if (state === 'ok') toast('اتربط بـ Drive');
  }
  // ---------- المتصفح ----------
  addEventListener('online', () => queue(500)); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); if (cfg) document.hidden ? queue(50) : queue(300); }); setInterval(() => { if (cfg && !document.hidden && !busy_ && state !== 'bad') sync(); }, 60000);
  addEventListener('beforeunload', e => { if (typeof page !== 'undefined' && page === 'edit' && ed && dirty()) { queueDraft(true); e.preventDefault(); } });
  addEventListener('popstate', () => { if (page === 'home' && !layer.innerHTML && !ddClose) return history.back(); history.pushState(1, ''); goBack(); });
  addEventListener('keydown', e => { const c = (e.ctrlKey || e.metaKey) && !e.altKey, k = e.code;
    if (c && k === 'KeyS') { e.preventDefault(); if (page === 'edit' && !layer.innerHTML) save(); } else if (c && page === 'edit' && ed && ed.contains(document.activeElement) && (k === 'KeyZ' || k === 'KeyY')) { e.preventDefault(); k === 'KeyY' || e.shiftKey ? redo() : undo(); }
    else if (e.key === 'Escape' && (page !== 'home' || layer.innerHTML || ddClose)) { e.preventDefault(); goBack(); } else if (e.key === 'Enter' && !e.isComposing && e.target.matches && e.target.matches('.sheet input:not(.pq)')) { const b = e.target.closest('.sheet').querySelector('.btn.p'); if (b) { e.preventDefault(); b.click(); } } });
  // ---------- الإصدار ----------
  // version.json مش بيتخزن، فبيقول دايما آخر إصدار منشور
  let newer = '', swapped = false, seen = 0; const idle = () => page === 'home' && !open_() && !layer.innerHTML && !ddClose, later_ = (a, b) => { const p = v => v.split('.').map(Number), [x, y] = [p(a), p(b)]; return x[0] - y[0] || (x[1] || 0) - (y[1] || 0); };
  const badge = () => { const b = document.querySelector('#vr'); if (b) { b.textContent = newer ? 'تحديث ' + newer : VER; b.classList.toggle('nw', !!newer); } };
  async function check(manual) {
    if (!manual && Date.now() - seen < 60000 && !swapped) return; seen = Date.now(); let v = '';
    try { const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); v = String((await r.json()).v || ''); } catch (e) { if (manual) toast(`مقدرتش أتأكد، راجع النت. الإصدار اللي معاك ${VER}`); return; }
    newer = /^\d+\.\d+$/.test(v) && later_(v, VER) > 0 ? v : ''; badge(); if (!newer) { if (manual) toast(`إنت على آخر إصدار: ${VER}`); return; }
    let tried = ''; try { tried = sessionStorage.getItem(K + 'upd'); sessionStorage.setItem(K + 'upd', newer); } catch (e) { tried = newer; } if (manual || idle() && tried !== newer) update(manual);
  }
  async function update(manual) {
    if (page === 'edit') return toast('احفظ اللي بتكتبه الأول'); if (open_() && !await ask(`تحديث للإصدار ${newer}؟`, 'التطبيق هيتفتح من جديد، وهتكتب المفتاح تاني.', 'حدّث')) return;
    await flush(); const sw = navigator.serviceWorker, reg = sw && await sw.getRegistration().catch(() => null); if (!reg || swapped) return location.reload(); if (manual) toast('بينزل الإصدار الجديد');
    const got = new Promise(ok => { sw.addEventListener('controllerchange', () => ok(true), { once: true }); setTimeout(() => ok(false), 25000); }); reg.update().catch(() => { }); if (await got) { if (manual || idle()) location.reload(); } else if (manual) toast('الإصدار الجديد لسه بيتنشر، جرب بعد شوية');
  }
  function start() { if (!H) { history.replaceState(0, ''); history.pushState(1, ''); } boot(); if (cfg) sync(); if ('serviceWorker' in navigator && isSecureContext) { const had = navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; swapped = true; if (idle()) location.reload(); else check(); }); navigator.serviceWorker.register('sw.js').catch(() => { }); } check(); }
  return { app: !!H, start, check, badge, row: it => `<h3>المزامنة</h3><div class="box">${it('gd', 'Google Drive', text())}</div>`, bind: () => $('#gd').onclick = setup, sync, parse, merge, get state() { return state; }, get cfg() { return cfg; } };
})();
window.WEB = WEB;
