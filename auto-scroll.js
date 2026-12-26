/* Tamim blog auto-scroll 2026-12-26 bottom-flush bar, left round scroll-% ring, right Top button
   Shared by every blog post page: <script src="auto-scroll.js" defer></script>
   Button-started auto scroll with speed control. Does not start on its own. */
(function () {
  'use strict';
  if (window.__tamimAutoScroll) return;

  var SPEEDS = [
    { label: 'খুব ধীর', pxPerSec: 15 },
    { label: 'ধীর', pxPerSec: 25 },
    { label: 'মাঝারি', pxPerSec: 40 },
    { label: 'দ্রুত', pxPerSec: 65 },
    { label: 'খুব দ্রুত', pxPerSec: 105 }
  ];
  var DEFAULT_LEVEL = 2;
  var STORAGE_KEY = 'tamim-auto-scroll-level';

  var level = DEFAULT_LEVEL;
  try {
    var saved = parseInt(window.localStorage.getItem(STORAGE_KEY), 10);
    if (!isNaN(saved) && saved >= 0 && saved < SPEEDS.length) level = saved;
  } catch (e) { /* localStorage unavailable: keep default */ }

  var running = false;
  var rafId = null;
  var lastTime = null;
  var posY = 0;

  var bar, toggleBtn, minusBtn, plusBtn, speedLabel, ringFg, pctLabel, topBtn;

  function maxScroll() {
    var doc = document.documentElement;
    return Math.max(0, doc.scrollHeight - window.innerHeight);
  }

  function render() {
    toggleBtn.textContent = running ? '⏸ থামাও' : '▶ অটো স্ক্রল';
    toggleBtn.setAttribute('aria-pressed', running ? 'true' : 'false');
    toggleBtn.setAttribute('aria-label', running ? 'অটো স্ক্রল থামাও' : 'অটো স্ক্রল শুরু করো');
    speedLabel.textContent = 'গতি: ' + SPEEDS[level].label;
    minusBtn.disabled = level <= 0;
    plusBtn.disabled = level >= SPEEDS.length - 1;
    minusBtn.style.opacity = minusBtn.disabled ? '0.35' : '1';
    plusBtn.style.opacity = plusBtn.disabled ? '0.35' : '1';
  }

  function step(now) {
    if (!running) return;
    if (lastTime === null) lastTime = now;
    var dt = Math.min(now - lastTime, 100) / 1000;
    lastTime = now;
    posY += SPEEDS[level].pxPerSec * dt;
    var max = maxScroll();
    if (posY >= max) {
      window.scrollTo({top:max,behavior:'instant'});
      stop();
      return;
    }
    window.scrollTo({top:posY,behavior:'instant'});
    rafId = window.requestAnimationFrame(step);
  }

  function start() {
    if (running) return;
    if (window.scrollY >= maxScroll() - 2) window.scrollTo({top:0,behavior:'instant'});
    posY = window.scrollY;
    lastTime = null;
    running = true;
    render();
    rafId = window.requestAnimationFrame(step);
  }

  function stop() {
    if (!running) return;
    running = false;
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    rafId = null;
    lastTime = null;
    render();
  }

  function setLevel(next) {
    level = Math.max(0, Math.min(SPEEDS.length - 1, next));
    try { window.localStorage.setItem(STORAGE_KEY, String(level)); } catch (e) {}
    render();
  }

  var RING_C = 2 * Math.PI * 15.5;
  function updateProgress() {
    if (!ringFg) return;
    var max = maxScroll();
    var pct = max > 0 ? Math.round(Math.min(100, Math.max(0, window.scrollY / max * 100))) : 100;
    ringFg.style.strokeDashoffset = String(RING_C * (1 - pct / 100));
    pctLabel.textContent = pct + '%';
    if (topBtn) topBtn.style.opacity = window.scrollY > 300 ? '1' : '.45';
  }

  function build() {
    var style = document.createElement('style');
    style.textContent =
      '.tamim-autoscroll-bar{position:fixed;left:0;right:0;bottom:0;z-index:310;' +
      'display:flex;align-items:center;justify-content:space-between;gap:6px;' +
      'padding:5px 10px calc(5px + env(safe-area-inset-bottom,0px));' +
      'border-radius:16px 16px 0 0;background:rgba(12,26,20,.94);color:#fff;' +
      'border-top:1px solid rgba(255,255,255,.28);box-shadow:0 -6px 18px rgba(0,0,0,.35);' +
      'backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-family:inherit;box-sizing:border-box;}' +
      '.tamim-autoscroll-bar button{border:0;cursor:pointer;font-family:inherit;font-weight:700;' +
      'color:#fff;background:rgba(255,255,255,.14);border-radius:999px;min-height:34px;' +
      'display:inline-flex;align-items:center;justify-content:center;}' +
      '.tamim-autoscroll-bar button:active{background:rgba(255,255,255,.3);}' +
      '.tamim-scroll-ring{position:relative;width:42px;height:42px;flex:0 0 auto;}' +
      '.tamim-scroll-ring svg{width:42px;height:42px;transform:rotate(-90deg);display:block;}' +
      '.tamim-scroll-ring .ring-bg{fill:none;stroke:rgba(255,255,255,.22);stroke-width:4;}' +
      '.tamim-scroll-ring .ring-fg{fill:none;stroke:#2ecc71;stroke-width:4;stroke-linecap:round;transition:stroke-dashoffset .12s linear;}' +
      '.tamim-scroll-pct{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:10.5px;font-weight:800;color:#fff;}' +
      '.tamim-autoscroll-center{display:flex;align-items:center;gap:4px;min-width:0;}' +
      '.tamim-autoscroll-toggle{padding:0 12px;font-size:13px;background:#0b6e4f !important;white-space:nowrap;}' +
      '.tamim-autoscroll-step{width:34px;font-size:17px;line-height:1;flex:0 0 auto;}' +
      '.tamim-autoscroll-speed{font-size:11.5px;font-weight:700;white-space:nowrap;padding:0 1px;min-width:64px;text-align:center;}' +
      '.tamim-top-btn{width:42px;height:42px;flex:0 0 auto;border-radius:50% !important;font-size:11px;flex-direction:column;line-height:1.05;gap:0;background:#0b6e4f !important;}' +
      '@media (max-width:380px){.tamim-autoscroll-speed{display:none;}.tamim-autoscroll-toggle{padding:0 9px;font-size:12px;}}' +
      '@media print{.tamim-autoscroll-bar{display:none !important;}}';
    document.head.appendChild(style);

    bar = document.createElement('div');
    bar.className = 'tamim-autoscroll-bar';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'অটো স্ক্রল নিয়ন্ত্রণ');

    toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'tamim-autoscroll-toggle';
    toggleBtn.addEventListener('click', function () { running ? stop() : start(); });

    minusBtn = document.createElement('button');
    minusBtn.type = 'button';
    minusBtn.className = 'tamim-autoscroll-step';
    minusBtn.textContent = '−';
    minusBtn.setAttribute('aria-label', 'স্ক্রলের গতি কমাও');
    minusBtn.addEventListener('click', function () { setLevel(level - 1); });

    speedLabel = document.createElement('span');
    speedLabel.className = 'tamim-autoscroll-speed';
    speedLabel.setAttribute('aria-live', 'polite');

    plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.className = 'tamim-autoscroll-step';
    plusBtn.textContent = '+';
    plusBtn.setAttribute('aria-label', 'স্ক্রলের গতি বাড়াও');
    plusBtn.addEventListener('click', function () { setLevel(level + 1); });

    var ring = document.createElement('div');
    ring.className = 'tamim-scroll-ring';
    ring.setAttribute('role', 'img');
    ring.setAttribute('aria-label', 'পড়ার অগ্রগতি');
    ring.innerHTML = '<svg viewBox="0 0 42 42"><circle class="ring-bg" cx="21" cy="21" r="15.5"></circle>' +
      '<circle class="ring-fg" cx="21" cy="21" r="15.5" stroke-dasharray="' + RING_C.toFixed(2) + '" stroke-dashoffset="' + RING_C.toFixed(2) + '"></circle></svg>' +
      '<span class="tamim-scroll-pct">0%</span>';
    ringFg = ring.querySelector('.ring-fg');
    pctLabel = ring.querySelector('.tamim-scroll-pct');

    var center = document.createElement('div');
    center.className = 'tamim-autoscroll-center';
    center.appendChild(toggleBtn);
    center.appendChild(minusBtn);
    center.appendChild(speedLabel);
    center.appendChild(plusBtn);

    topBtn = document.createElement('button');
    topBtn.type = 'button';
    topBtn.className = 'tamim-top-btn';
    topBtn.innerHTML = '<span style="font-size:15px">⬆</span><span>Top</span>';
    topBtn.setAttribute('aria-label', 'একদম উপরে যাও');
    topBtn.addEventListener('click', function () { stop(); window.scrollTo({top:0,behavior:'smooth'}); });

    bar.appendChild(ring);
    bar.appendChild(center);
    bar.appendChild(topBtn);
    document.body.appendChild(bar);

    /* Reserve room so the floating bar never covers the footer at page end. */
    var current = parseFloat(window.getComputedStyle(document.body).paddingBottom) || 0;
    document.body.style.paddingBottom = (current + 72) + 'px';

    /* Manual scrolling takes over: stop instead of fighting the reader. */
    function manualScroll(e) {
      if (!running) return;
      if (e.target && bar.contains(e.target)) return;
      stop();
    }
    window.addEventListener('wheel', manualScroll, { passive: true });
    window.addEventListener('scroll', function () {
      updateProgress();
      if (running && Math.abs(window.scrollY - posY) > 6) stop();
    }, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    window.addEventListener('touchmove', manualScroll, { passive: true });
    window.addEventListener('keydown', function (e) {
      if (!running) return;
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].indexOf(e.key) !== -1) stop();
    });

    render();
    updateProgress();
  }

  window.__tamimAutoScroll = {
    start: start,
    stop: stop,
    isRunning: function () { return running; },
    getLevel: function () { return level; },
    getSpeedLabel: function () { return SPEEDS[level].label; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
