/* TAMIM 528 World — automatic day/night theme for every page.
   Day (06:00–18:00 visitor local time) = light, night = dark.
   If the visitor manually toggles, that choice is remembered for the
   rest of that day on every page; the next day auto takes over again. */
(function () {
  'use strict';
  /* clean-url-strip-20261231: old .html links show clean address, no reload */
try{if(/\.html$/i.test(location.pathname)){history.replaceState(null,'',location.pathname.replace(/\.html$/i,'')+location.search+location.hash);}}catch(e){}

  var KEY = 'tamim-theme-manual';
  var root = document.documentElement;

  function today() {
    var n = new Date();
    return n.getFullYear() + '-' + (n.getMonth() + 1) + '-' + n.getDate();
  }
  function autoTheme() {
    var h = new Date().getHours();
    return (h >= 6 && h < 18) ? 'light' : 'dark';
  }
  function manual() {
    try {
      var m = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (m && m.d === today() && (m.t === 'dark' || m.t === 'light')) return m.t;
      if (m) localStorage.removeItem(KEY);
    } catch (e) {}
    return null;
  }
  var meta = null, metaLight = null;
  function apply(t) {
    root.dataset.theme = t;
    root.style.colorScheme = t;
    if (!meta) {
      meta = document.querySelector('meta[name="theme-color"]');
      if (meta) metaLight = meta.getAttribute('content');
    }
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0e1512' : (metaLight || '#0b6e4f'));
    paintKnown(t);
    try { document.dispatchEvent(new CustomEvent('tamim-theme-change', { detail: t })); } catch (e) {}
  }
  function paintKnown(t) {
    var icon = t === 'dark' ? '☀️' : '🌙';
    ['themeBtn', 'theme'].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.textContent = icon;
    });
    var injected = document.querySelectorAll('.auto-theme-btn');
    for (var i = 0; i < injected.length; i++) injected[i].textContent = icon;
  }
  function current() { return root.dataset.theme === 'dark' ? 'dark' : 'light'; }
  function setManual(t) {
    try { localStorage.setItem(KEY, JSON.stringify({ t: t, d: today() })); } catch (e) {}
    apply(t);
  }
  function refresh() {
    var m = manual();
    var t = m || autoTheme();
    if (t !== current()) apply(t); else paintKnown(t);
  }

  window.TamimTheme = {
    current: current,
    set: setManual,
    toggle: function () { setManual(current() === 'dark' ? 'light' : 'dark'); },
    auto: autoTheme
  };

  apply(manual() || autoTheme());

  /* Cross the 06:00 / 18:00 boundary (or midnight, when a manual
     choice expires) while the page stays open. */
  setInterval(refresh, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
  window.addEventListener('storage', function (e) { if (e.key === KEY) refresh(); });

  /* Pages without their own theme button (blog posts, Ludo) get one. */
  function injectToggle() {
    if (document.querySelector('.auto-theme-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'auto-theme-btn';
    btn.setAttribute('aria-label', 'থিম বদলান');
    btn.title = 'থিম বদলান';
    btn.textContent = current() === 'dark' ? '☀️' : '🌙';
    btn.addEventListener('click', function () { window.TamimTheme.toggle(); });

    var home = document.querySelector('.menu-bar .news-home');
    if (home && home.parentNode) {
      btn.classList.add('theme-btn');
      btn.style.cssText = 'flex:0 0 auto;width:34px;height:34px;border-radius:50%;cursor:pointer;font-size:1rem;line-height:1;';
      home.parentNode.insertBefore(btn, home);
      return;
    }
    var tools = document.querySelector('.tools');
    if (tools) {
      btn.classList.add('btn');
      btn.setAttribute('aria-label', 'থিম বদলান (ডার্ক/লাইট)');
      tools.appendChild(btn);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectToggle);
  else injectToggle();
})();
