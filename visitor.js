/* Ludo visitor stats — no login/ID needed.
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
  var NS = 'mdtamim528-ludo';
  var API = 'https://abacus.jasoncameron.dev';
  var els = document.querySelectorAll('[data-visitor-stats]');
  if (!els.length) return;

  var style = document.createElement('style');
  style.textContent =
    '.visitor-stats{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 14px;' +
    'font-weight:800;font-size:.82rem;color:var(--ink,#1d1b2f)}' +
    '.visitor-stats .vs-dot{display:inline-block;width:9px;height:9px;border-radius:50%;' +
    'background:#00c853;box-shadow:0 0 0 0 rgba(0,200,83,.55);animation:vsPulse 1.6s infinite;vertical-align:middle;margin-right:5px}' +
    '@keyframes vsPulse{0%{box-shadow:0 0 0 0 rgba(0,200,83,.55)}70%{box-shadow:0 0 0 8px rgba(0,200,83,0)}100%{box-shadow:0 0 0 0 rgba(0,200,83,0)}}' +
    '.visitor-pill{position:fixed;left:50%;transform:translateX(-50%);' +
    'bottom:calc(26px + env(safe-area-inset-bottom,0px));z-index:6;pointer-events:none;' +
    'background:rgba(255,255,255,.88);border:2px solid rgba(29,27,47,.25);border-radius:999px;' +
    'padding:5px 14px;box-shadow:0 4px 14px rgba(0,0,0,.18);max-width:96vw;text-align:center}' +
    '.visitor-pill .visitor-stats{font-size:.78rem}';
  document.head.appendChild(style);

  function bn(n) {
    return String(Math.max(0, n | 0)).replace(/[0-9]/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; });
  }
  var stats = { online: 1, daily: 0, total: 0 };
  function render() {
    var html =
      '<span><span class="vs-dot"></span>এখন অনলাইনে: ' + bn(stats.online) + ' জন</span>' +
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
  var totalOp = lsGet('tamim-ludo-total-counted')
    ? call('/get/' + NS + '/total-visitors')
    : call('/hit/' + NS + '/total-visitors').then(function (v) {
        if (v !== null) lsSet('tamim-ludo-total-counted', '1');
        return v;
      });
  var dailyOp = lsGet('tamim-ludo-daily') === day
    ? call('/get/' + NS + '/daily-' + day)
    : call('/hit/' + NS + '/daily-' + day).then(function (v) {
        if (v !== null) lsSet('tamim-ludo-daily', day);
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
    if (lsGet('tamim-ludo-bucket') !== String(b)) {
      lsSet('tamim-ludo-bucket', String(b));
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
