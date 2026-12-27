'use strict';
// تصميم الشاشة العريضة: قايمة ثابتة على اليمين، والقراءة والكتابة والإعدادات جنبها
const WIDE = (() => {
  const mq = matchMedia('(min-width:1000px)'), box = () => $('#side'), KF = 'maqalat.focus';
  let hid = false; try { hid = localStorage.getItem(KF) === '1'; } catch (e) { }
  const on = () => mq.matches;
  const mode = () => { const b = document.body; b.classList.toggle('wide', on()); b.classList.toggle('foc', on() && hid && (page === 'view' || page === 'edit')); b.dataset.page = page; };
  function side() { const m = $('#sm'), y = m ? m.scrollTop : 0; listPage(box()); $('#sm').scrollTop = y; }
  function toggle() { hid = !hid; try { localStorage.setItem(KF, hid ? '1' : '0'); } catch (e) { } mode(); lab(); }
  const lab = () => { const b = $('#sb'); if (b) { b.setAttribute('aria-label', hid ? 'إظهار القايمة' : 'إخفاء القايمة'); b.title = b.getAttribute('aria-label'); b.setAttribute('aria-expanded', !hid); } };
  // بتتنادى بعد رسم أي شاشة
  function show() {
    mode(); side(); if (page !== 'view' && page !== 'edit') return;
    const b = document.createElement('button'); b.className = 'ic'; b.id = 'sb'; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M15 4.5v15"/></svg>'; b.onclick = toggle; b.onmousedown = e => e.preventDefault(); $('#app header').prepend(b); lab();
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
