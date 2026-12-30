/* Visitor stats (Ludo + blog) — marker visitor-oneline-20261230 — no login/ID needed.
   Counts kept by free Abacus counter service (abacus.jasoncameron.dev),
   namespace mdtamim528-ludo:
   - total-visitors: hit once per unique browser (localStorage flag)
   - daily-YYYY-MM-DD (Asia/Riyadh date): hit once per browser per day
   - online-<minute-bucket>: heartbeat hit once per browser per minute
     while the page is open & visible. Displayed online = max(current
     bucket, previous bucket), so it never drops to 0 at a bucket
     boundary and people who leave fall off within ~1-2 minutes. */
(function () {
  'use strict';
  var firstEl = document.querySelector('[data-visitor-stats]');
  var NS = (firstEl && firstEl.getAttribute('data-visitor-namespace')) || 'mdtamim528-ludo';
  var PREFIX = (firstEl && firstEl.getAttribute('data-visitor-prefix')) || 'tamim-ludo';
  var BLOG = !!(firstEl && firstEl.getAttribute('data-visitor-format') === 'blog');
  var API = 'https://abacus.jasoncameron.dev';
  var els = document.querySelectorAll('[data-visitor-stats]');
  if (!els.length) return;

  var style = document.createElement('style');
  style.textContent =
    '.visitor-stats{display:flex;flex-wrap:nowrap;white-space:nowrap;justify-content:center;gap:4px 10px;' +
    'font-weight:800;font-size:clamp(.66rem,2.6vw,.82rem);color:var(--ink,#1d1b2f)}' +
    '.visitor-stats .vs-dot{display:inline-block;width:9px;height:9px;border-radius:50%;' +
    'background:#00c853;box-shadow:0 0 0 0 rgba(0,200,83,.55);animation:vsPulse 1.6s infinite;vertical-align:middle;margin-right:5px}' +
    '@keyframes vsPulse{0%{box-shadow:0 0 0 0 rgba(0,200,83,.55)}70%{box-shadow:0 0 0 8px rgba(0,200,83,0)}100%{box-shadow:0 0 0 0 rgba(0,200,83,0)}}' +
    '.visitor-pill{position:fixed;left:0;right:0;' +
    'bottom:calc(24px + env(safe-area-inset-bottom,0px));z-index:6;pointer-events:none;' +
    'text-align:center;text-shadow:0 1px 0 rgba(255,244,220,.9)}' +
    '.visitor-pill .visitor-stats{font-size:clamp(.66rem,2.6vw,.78rem)}' +
    '.blog-visitor-bar{margin:10px auto 4px;max-width:640px;background:var(--surface,#fff);border:1px solid var(--line,#dde7e3);' +
    'border-radius:999px;padding:7px 10px;box-shadow:var(--shadow,none);overflow:hidden}' +
    '.blog-visitor-bar .visitor-stats{flex-wrap:nowrap;white-space:nowrap;font-size:clamp(.6rem,2.9vw,.78rem);color:var(--ink,#0f2a24);gap:4px 8px;line-height:1.3}' +
    '.blog-visitor-bar .visitor-stats span{white-space:nowrap}' +
    '.blog-visitor-bar .vs-num{color:var(--brand,#0b6e4f);font-size:1.08em}';
  document.head.appendChild(style);

  function bn(n) {
    return String(Math.max(0, n | 0)).replace(/[0-9]/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; });
  }
  var stats = { online: 1, daily: 0, total: 0 };
  function render() {
    var html = BLOG
      ? '<span>👥 আজ <span class="vs-num">' + bn(stats.daily) + '</span></span><span aria-hidden="true">·</span>' +
        '<span><span class="vs-dot"></span>🟢 Online <span class="vs-num">' + bn(stats.online) + '</span></span><span aria-hidden="true">·</span>' +
        '<span>🌍 মোট <span class="vs-num">' + bn(stats.total) + '</span></span>'
      : '<span><span class="vs-dot"></span>এখন অনলাইনে: ' + bn(stats.online) + ' জন</span>' +
        '<span>📅 আজকের visitor: ' + bn(stats.daily) + ' জন</span>' +
        '<span>👥 মোট visitor: ' + bn(stats.total) + ' জন</span>';
    els.forEach(function (el) { el.innerHTML = html; });
  }
  render();

  function call(path) {
    return fetch(API + path, { signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined })
      .then(function (r) { return r.json(); })
      .then(function (d) { return (d && typeof d.value === 'number') ? d.value : null; })
      .catch(function () { return null; });
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function today() {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date());
    } catch (e) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  /* Total + daily unique visitors */
  var day = today();
  var totalOp = lsGet(PREFIX + '-total-counted')
    ? call('/get/' + NS + '/total-visitors')
    : call('/hit/' + NS + '/total-visitors').then(function (v) {
        if (v !== null) lsSet(PREFIX + '-total-counted', '1');
        return v;
      });
  var dailyOp = lsGet(PREFIX + '-daily') === day
    ? call('/get/' + NS + '/daily-' + day)
    : call('/hit/' + NS + '/daily-' + day).then(function (v) {
        if (v !== null) lsSet(PREFIX + '-daily', day);
        return v;
      });
  totalOp.then(function (v) { if (v !== null) { stats.total = v; render(); } });
  dailyOp.then(function (v) { if (v !== null) { stats.daily = v; render(); } });

  /* Online presence heartbeat (1-minute buckets) */
  function bucket() { return Math.floor(Date.now() / 60000); }
  function heartbeat() {
    if (document.hidden) return;
    var b = bucket();
    var jobs = [];
    if (lsGet(PREFIX + '-bucket') !== String(b)) {
      lsSet(PREFIX + '-bucket', String(b));
      jobs.push(call('/hit/' + NS + '/online-' + b));
    } else {
      jobs.push(call('/get/' + NS + '/online-' + b));
    }
    jobs.push(call('/get/' + NS + '/online-' + (b - 1)));
    Promise.all(jobs).then(function (v) {
      var cur = v[0] || 0, prev = v[1] || 0;
      stats.online = Math.max(1, cur, prev);
      render();
    });
  }
  heartbeat();
  setInterval(heartbeat, 20000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) heartbeat(); });
  window.addEventListener('pageshow', heartbeat);
})();
