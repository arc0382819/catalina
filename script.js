/* Шаблон «Альбом»: живой статус «открыто/закрыто», вкладки меню, «показать ещё», бургер, появление блоков. */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  var CAFE = window.CAFE || {};

  /* ---------- часы работы: время всегда московское ---------- */
  var KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  var ON_DAY = { mon: 'в понедельник', tue: 'во вторник', wed: 'в среду', thu: 'в четверг', fri: 'в пятницу', sat: 'в субботу', sun: 'в воскресенье' };

  function mskNow() {
    var d = new Date();
    return new Date(d.getTime() + d.getTimezoneOffset() * 60000 + 3 * 3600000);
  }
  function mins(s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; }
  function hhmm(s) { return s.replace(/^0(\d)/, '$1'); }

  function getStatus() {
    var H = CAFE.hours;
    if (!H) return null;
    var now = mskNow(), wd = now.getDay(), t = now.getHours() * 60 + now.getMinutes();
    var today = H[KEYS[wd]], yest = H[KEYS[(wd + 6) % 7]];
    // ещё работаем после полуночи по вчерашнему графику
    if (yest && mins(yest[1]) <= mins(yest[0]) && mins(yest[1]) !== 0 && t < mins(yest[1])) {
      return { open: true, until: yest[1], left: mins(yest[1]) - t };
    }
    if (today) {
      var o = mins(today[0]), c = mins(today[1]);
      if (o === 0 && (c === 0 || c === 1440)) return { open: true, allday: true };
      if (c <= o) c += 1440;
      if (t >= o && t < c) return { open: true, until: today[1], left: c - t };
      if (t < o) return { open: false, opens: today[0], when: 'today' };
    }
    for (var i = 1; i <= 7; i++) {
      var k = KEYS[(wd + i) % 7];
      if (H[k]) return { open: false, opens: H[k][0], when: i === 1 ? 'tomorrow' : k };
    }
    return null;
  }

  function statusText(st, long) {
    if (st.open) {
      if (st.allday) return 'Сейчас открыто · круглосуточно';
      var until = st.until === '24:00' || st.until === '00:00' ? 'полуночи' : hhmm(st.until);
      if (st.left <= 60) return 'Скоро закрываемся · до ' + until;
      return (long ? 'Сейчас открыто · до ' : 'Открыто до ') + until;
    }
    var when = st.when === 'today' ? 'сегодня в ' : st.when === 'tomorrow' ? 'завтра в ' : ON_DAY[st.when] + ' в ';
    return (long ? 'Сейчас закрыто · откроемся ' : 'Закрыто · откроемся ') + when + hhmm(st.opens);
  }

  function renderStatus() {
    var st = getStatus();
    if (!st) return;
    document.querySelectorAll('[data-status]').forEach(function (el) {
      el.textContent = statusText(st, el.getAttribute('data-status') === 'long');
      el.classList.toggle('is-open', !!st.open);
      el.classList.toggle('is-closed', !st.open);
      el.hidden = false;
    });
    var key = KEYS[mskNow().getDay()];
    document.querySelectorAll('.hours tr').forEach(function (tr) {
      tr.classList.toggle('is-today', tr.getAttribute('data-day') === key);
    });
  }
  renderStatus();
  setInterval(renderStatus, 60000);

  /* ---------- вкладки меню ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
    if (focus) tab.focus();
    // вкладка видна целиком в прокручиваемой ленте на телефоне
    var bar = tab.parentElement;
    if (bar && bar.scrollWidth > bar.clientWidth) {
      var l = tab.offsetLeft - bar.offsetLeft, r = l + tab.offsetWidth;
      if (l < bar.scrollLeft + 16 || r > bar.scrollLeft + bar.clientWidth - 16) {
        bar.scrollTo({ left: l - 24, behavior: 'smooth' });
      }
    }
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(tab, false); });
    tab.addEventListener('keydown', function (e) {
      var j = null;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = tabs.length - 1;
      if (j !== null) { e.preventDefault(); selectTab(tabs[j], true); }
    });
  });

  /* ---------- «Показать ещё» ---------- */
  document.querySelectorAll('[data-more]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var panel = btn.closest('.menu-panel');
      var collapsed = panel.classList.toggle('is-collapsed');
      btn.textContent = collapsed ? btn.getAttribute('data-more') : 'Свернуть';
      btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      if (collapsed) panel.scrollIntoView({ block: 'start' });
    });
  });

  /* ---------- бургер ---------- */
  var burger = document.querySelector('.burger');
  var nav = document.getElementById('nav');
  function closeNav() {
    if (!nav) return;
    nav.classList.remove('is-open');
    if (burger) { burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Открыть меню'); }
  }
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) closeNav(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeNav(); });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('is-open') && !e.target.closest('.header')) closeNav();
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 860) closeNav(); });
  }

  /* ---------- огромное название: страховка, если шрифт шире расчёта ---------- */
  function fitName() {
    var el = document.querySelector('.hero-name');
    if (!el) return;
    el.style.fontSize = '';
    var size = parseFloat(getComputedStyle(el).fontSize), guard = 0;
    while (el.scrollWidth > el.clientWidth + 1 && guard++ < 30) {
      size *= 0.96;
      el.style.fontSize = size + 'px';
    }
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitName); else fitName();
  var rz;
  window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(fitName, 150); });

  /* ---------- появление блоков при прокрутке ---------- */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }
})();
