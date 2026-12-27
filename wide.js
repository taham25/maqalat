'use strict';
// تصميم الشاشة العريضة: قايمة ثابتة على اليمين، والقراءة والكتابة والإعدادات جنبها
const WIDE = (() => {
  const mq = matchMedia('(min-width:1000px)'), box = () => $('#side'), KF = 'maqalat.focus';
  let hid = false; try { hid = localStorage.getItem(KF) === '1'; } catch (e) { }
  const on = () => mq.matches, root = document.documentElement;
  // عرض القايمة بالبكسل، وعرض الكتابة نسبة من المساحة اللي في النص، فبتتفرد وتتلم معاها
  const lim = { sw: [250, 560], tw: [.3, 1] }, z = {}, num_ = (k, d) => { let v = NaN; try { v = parseFloat(localStorage.getItem('maqalat.' + k)); } catch (e) { } return v >= lim[k][0] && v <= lim[k][1] ? v : d; };
  const put = (k, v, keep) => { if (v === null) { delete z[k]; root.style.removeProperty('--' + k); } else { z[k] = Math.min(lim[k][1], Math.max(lim[k][0], v)); root.style.setProperty('--' + k, k === 'sw' ? z[k] + 'px' : z[k]); } if (keep) try { v === null ? localStorage.removeItem('maqalat.' + k) : localStorage.setItem('maqalat.' + k, z[k]); } catch (e) { } };
  put('sw', num_('sw', null)); put('tw', num_('tw', null));
  // مقبض سحب: at(x) بيحول مكان الماوس لقيمة. دوستين بيرجعوه لأصله
  function grip(id, k, label, at, cur_, step) {
    const g = document.createElement('div'); g.id = id; g.className = 'gp'; g.tabIndex = 0; g.title = label + ' (دوستين للرجوع للأصل)'; g.setAttribute('role', 'separator'); g.setAttribute('aria-orientation', 'vertical'); g.setAttribute('aria-label', label);
    g.onmousedown = e => e.preventDefault(); g.ondblclick = () => put(k, null, 1);
    g.onpointerdown = e => { if (e.button) return; const x0 = e.clientX; let mv = 0; g.setPointerCapture(e.pointerId); g.classList.add('dg'); document.body.classList.add('rz');
      g.onpointermove = m => { if (mv || Math.abs(m.clientX - x0) > 3) { mv = 1; put(k, at(m.clientX)); } }; g.onpointerup = g.onpointercancel = () => { g.onpointermove = g.onpointerup = g.onpointercancel = null; g.classList.remove('dg'); document.body.classList.remove('rz'); if (mv) put(k, z[k], 1); }; };
    g.onkeydown = e => { const d = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0; if (d) { e.preventDefault(); put(k, cur_() + d * step, 1); } }; return g;
  }
  const sideGrip = () => grip('sg', 'sw', 'عرض القايمة', x => innerWidth - x, () => box().offsetWidth, 20);
  const textGrip = () => grip('tg', 'tw', 'عرض الكتابة', x => { const r = app.getBoundingClientRect(), m = parseFloat(getComputedStyle($('#app .view main') || $('#b')).paddingRight); return (r.right - m - x) / (r.width - 2 * m); }, () => z.tw || 1, .04);
  const mode = () => { const b = document.body; b.classList.toggle('wide', on()); b.classList.toggle('foc', on() && hid && (page === 'view' || page === 'edit')); b.dataset.page = page; };
  function side() { const m = $('#sm'), y = m ? m.scrollTop : 0; listPage(box()); box().append(sideGrip()); $('#sm').scrollTop = y; }
  function toggle() { hid = !hid; try { localStorage.setItem(KF, hid ? '1' : '0'); } catch (e) { } mode(); lab(); }
  const lab = () => { const b = $('#sb'); if (b) { b.setAttribute('aria-label', hid ? 'إظهار القايمة' : 'إخفاء القايمة'); b.title = b.getAttribute('aria-label'); b.setAttribute('aria-expanded', !hid); } };
  // بتتنادى بعد رسم أي شاشة
  function show() {
    mode(); side(); if (page !== 'view' && page !== 'edit') return;
    const b = document.createElement('button'); b.className = 'ic'; b.id = 'sb'; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M15 4.5v15"/></svg>'; b.onclick = toggle; b.onmousedown = e => e.preventDefault(); $('#app header').prepend(b); lab(); $('#app .page').append(textGrip());
    app.querySelectorAll('header .ic,.tb button').forEach(z => { if (!z.title) z.title = z.getAttribute('aria-label') || ''; });
  }
  function home() {
    const n = docs().length, u = U();
    app.innerHTML = `<div class="page mt0"><div>${ic('book')}<p>${n ? `اختار ${u.a} من القايمة` : `لسه مفيش ${u.many || u.a}`}</p></div></div>`; show();
  }
  // أي خروج من الشاشة الحالية عن طريق القايمة: التعديل بيتسأل عليه، وخانة الإعدادات بتتنفذ زي زرار الرجوع
  async function nav(f) {
    if (moving) return; moving = true; const was = open_();
    try {
      if (page === 'edit') { await leave(); if (page === 'edit') return; }
      else if (page === 'settings') { if (await apply($('#api').value) === false) return; if (was !== open_()) return window.home(); }
    } finally { moving = false; }
    f();
  }
  async function dict() { const p = page === 'edit' && getPos(); await dictSheet(); if (page === 'edit') sv = p; else if (page === 'view') { const y = $('#mn').scrollTop; view(cur); $('#mn').scrollTop = y; } side(); }
  document.addEventListener('pointerdown', e => { if (on() && ddClose && !e.target.closest('#dp,#ds,#cs')) ddClose(); });
  mq.addEventListener('change', () => { if (typeof S === 'undefined' || !S) return; ddClose = null; mode(); if (!on()) { box().innerHTML = ''; const b = $('#sb'); if (b) b.remove(); }
    if (page === 'home') return window.home(); if (page === 'view') { const m = $('#mn'), k = m.scrollTop / Math.max(1, m.scrollHeight - m.clientHeight); view(cur); const z = $('#mn'); z.scrollTop = k * (z.scrollHeight - z.clientHeight); return; } if (on()) show(); });
  return { on, home, nav, dict, page: show };
})();
window.WIDE = WIDE;
