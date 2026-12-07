/* Catalina — «День в Catalina» */
(() => {
  const d = document;
  const root = d.documentElement;
  const hasIO = 'IntersectionObserver' in window;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (hasIO) root.classList.add('js');

  /* ---------- фаза дня (шапка, шкала) и подсветка пункта меню ---------- */
  const navLinks = [...d.querySelectorAll('.site-nav a[href^="#"]')];
  if (hasIO) {
    const phaseIO = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target;
        root.dataset.phase = el.dataset.phase;
        const id = el.hasAttribute('data-nav') ? el.id : '';
        navLinks.forEach((a) => {
          if (id && a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      }
    }, { rootMargin: '-46% 0px -53% 0px' });
    d.querySelectorAll('[data-phase]:not(html)').forEach((s) => phaseIO.observe(s));
  }

  /* ---------- плавное появление ---------- */
  const reveals = d.querySelectorAll('.reveal');
  if (hasIO && !reduce.matches) {
    const revealIO = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); }
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    reveals.forEach((el) => revealIO.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in'));
  }

  /* ---------- гирлянда загорается один раз ---------- */
  const garland = d.querySelector('.garland');
  if (garland && hasIO) {
    const gIO = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { garland.classList.add('on'); gIO.disconnect(); }
    }, { threshold: 0.35 });
    gIO.observe(garland);
  }

  /* ---------- живое время в Новоселье ---------- */
  const OPEN = { 0: [9, 21], 1: [8, 21], 2: [8, 21], 3: [8, 21], 4: [8, 21], 5: [8, 21], 6: [9, 21] };
  const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  let fmt = null;
  try {
    fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Moscow', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  } catch (err) { fmt = null; }
  const live = d.querySelector('[data-live]');
  const liveText = d.querySelector('[data-live-text]');
  const neon = d.querySelector('[data-neon]');

  function nowMsk() {
    const parts = {};
    fmt.formatToParts(new Date()).forEach((p) => { parts[p.type] = p.value; });
    return { wd: WD[parts.weekday], h: parseInt(parts.hour, 10) % 24, m: parseInt(parts.minute, 10) };
  }

  function updateLive() {
    if (!fmt) return;
    const { wd, h, m } = nowMsk();
    if (wd === undefined || Number.isNaN(h)) return;
    const [o, c] = OPEN[wd];
    const mins = h * 60 + m;
    const isOpen = mins >= o * 60 && mins < c * 60;
    const hhmm = h + ':' + String(m).padStart(2, '0');
    let tail;
    if (isOpen) tail = 'открыто до ' + c + ':00';
    else if (mins < o * 60) tail = 'откроемся в ' + o + ':00';
    else tail = 'откроемся завтра в ' + OPEN[(wd + 1) % 7][0] + ':00';
    if (liveText) {
      const wide = d.createElement('span'); wide.className = 'lp-wide'; wide.textContent = 'В Новоселье ';
      liveText.textContent = '';
      liveText.append(wide, d.createTextNode(hhmm + ' · ' + tail));
    }
    if (live) live.dataset.open = String(isOpen);
    if (neon) { neon.textContent = tail; neon.toggleAttribute('data-off', !isOpen); }
    const part = (h >= 5 && h < 12) ? 'morning' : (h >= 12 && h < 17) ? 'day' : 'evening';
    d.querySelectorAll('.daytimes a').forEach((a) => a.toggleAttribute('data-now', a.dataset.part === part));
    d.querySelectorAll('.hours tr[data-days]').forEach((tr) => {
      tr.toggleAttribute('data-today', tr.dataset.days.split(',').includes(String(wd)));
    });
  }
  updateLive();
  setInterval(updateLive, 30000);

  /* ---------- вкладки меню ---------- */
  d.querySelectorAll('[data-tabs]').forEach((box) => {
    const tabs = [...box.querySelectorAll('[role="tab"]')];
    const panels = [...box.querySelectorAll('[role="tabpanel"]')];
    const list = box.querySelector('[role="tablist"]');

    function select(i, focus) {
      tabs.forEach((t, k) => {
        const on = k === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach((p, k) => {
        if (k === i) { p.removeAttribute('hidden'); p.tabIndex = 0; }
        else { p.setAttribute('hidden', 'until-found'); p.removeAttribute('tabindex'); }
      });
      if (focus) tabs[i].focus();
      const t = tabs[i];
      if (list && (t.offsetLeft < list.scrollLeft || t.offsetLeft + t.offsetWidth > list.scrollLeft + list.clientWidth)) {
        list.scrollTo({ left: Math.max(0, t.offsetLeft - 12), behavior: reduce.matches ? 'auto' : 'smooth' });
      }
    }
    box._select = select;

    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(i, false));
      t.addEventListener('keydown', (e) => {
        let n = null;
        if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = tabs.length - 1;
        if (n !== null) { e.preventDefault(); select(n, true); }
      });
    });
    panels.forEach((p, i) => p.addEventListener('beforematch', () => select(i, false)));

    // затухание краёв у вкладок, если браузер не умеет scroll-driven animations
    if (list && hasIO && !(window.CSS && CSS.supports('animation-timeline', 'scroll()'))) {
      const first = tabs[0]; const last = tabs[tabs.length - 1];
      const edgeIO = new IntersectionObserver((entries) => {
        for (const { target, intersectionRatio } of entries) {
          list.classList.toggle(target === first ? 'more-start' : 'more-end', intersectionRatio < 1);
        }
      }, { root: list, threshold: 1, rootMargin: '1px' });
      edgeIO.observe(first); edgeIO.observe(last);
    }
  });

  d.querySelectorAll('[data-open-tab]').forEach((a) => {
    a.addEventListener('click', () => {
      const box = d.querySelector('[data-tabs]');
      if (box && box._select) box._select(parseInt(a.dataset.openTab, 10) || 0, false);
    });
  });

  /* ---------- витрина: карусель ---------- */
  d.querySelectorAll('[data-shelf]').forEach((shelf) => {
    const track = shelf.querySelector('.shelf-track');
    const slides = [...track.children];
    const prev = shelf.querySelector('[data-dir="prev"]');
    const next = shelf.querySelector('[data-dir="next"]');
    const status = shelf.querySelector('[role="status"]');
    let settled = 0;

    const padStart = () => parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
    const maxScroll = () => track.scrollWidth - track.clientWidth;
    const target = (i) => Math.max(0, Math.min(slides[i].offsetLeft - padStart(), maxScroll()));
    function nearest() {
      const x = track.scrollLeft;
      let best = 0; let dist = Infinity;
      slides.forEach((s, i) => { const dd = Math.abs(target(i) - x); if (dd < dist) { dist = dd; best = i; } });
      return best;
    }
    // Шаг всегда не меньше полкарточки: в конце ленты последние карточки упираются в край,
    // и их точки прокрутки стоят почти вплотную — по ним «назад» сдвигал бы на пару пикселей.
    let pendingX = null;
    function go(dir) {
      const x = pendingX !== null ? pendingX : track.scrollLeft;
      const step = slides[0].offsetWidth * 0.5;
      const max = maxScroll();
      let tx = null;
      if (dir > 0) {
        for (let i = 0; i < slides.length; i++) { const v = target(i); if (v > x + step) { tx = v; break; } }
        if (tx === null && max > x + 2) tx = max;
      } else {
        for (let i = slides.length - 1; i >= 0; i--) { const v = target(i); if (v < x - step) { tx = v; break; } }
        if (tx === null && x > 2) tx = 0;
      }
      if (tx === null) return;
      pendingX = tx;
      track.scrollTo({ left: tx, behavior: reduce.matches ? 'auto' : 'smooth' });
    }
    function settle() {
      pendingX = null;
      const x = track.scrollLeft;
      const atStart = x <= 2;
      const atEnd = x >= maxScroll() - 2;
      const active = d.activeElement;
      prev.disabled = atStart;
      next.disabled = atEnd;
      if (active === prev && atStart) next.focus();
      else if (active === next && atEnd) prev.focus();
      const c = atEnd ? slides.length - 1 : nearest();
      if (c !== settled) {
        settled = c;
        if (status) status.textContent = slides[c].getAttribute('aria-label') || '';
      }
    }
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    if ('onscrollend' in window) {
      track.addEventListener('scrollend', settle);
    } else {
      let timer;
      track.addEventListener('scroll', () => { clearTimeout(timer); timer = setTimeout(settle, 140); }, { passive: true });
    }
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(settle, 200); });
    // Safari иногда запускает скрипт раньше, чем применил стили: лента ещё не в ряд,
    // и «вперёд» выключилась бы навсегда. Пересчитываем после загрузки и при изменении размеров.
    window.addEventListener('load', settle);
    if ('ResizeObserver' in window) new ResizeObserver(() => settle()).observe(track);
    settle();
  });
})();
