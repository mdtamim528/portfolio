/* TAMIM 528 World like + dislike buttons — no login/ID needed.
   Counts are kept permanently by the free Abacus counter service
   (https://abacus.jasoncameron.dev), one like and one dislike
   counter per post slug, so every visitor in any browser sees the
   same totals. localStorage allows only ONE reaction (like OR
   dislike) per browser per post. Clicking the same button again
   toggles it off (-1): Abacus cannot decrement without an admin
   key, so displayed count = hits - un-hits (unlike/undislike
   counters). Clicking the other button switches the reaction.

   Live/fast loading: Abacus allows 30 requests / 10s per IP, while
   the blog index has 13 cards x 4 counters = 52 reads, so reads go
   through a throttled priority queue (visible cards and clicks
   first, hidden cards deferred until shown), every fetch bypasses
   the HTTP cache, 429s retry after the server delay, last known
   counts render instantly from localStorage and are then replaced
   by the fresh server values, and a post page re-reads its counts
   periodically / on refocus so other people's reactions appear. */
(function () {
  'use strict';
  var NS = 'mdtamim528-blog-v2';
  var API = 'https://abacus.jasoncameron.dev';
  var INVITE = 'পোস্টটি ভালো লাগলে লাইক করতে পারেন, আর ভালো না লাগলে ডিসলাইক করতে পারেন।';

  var style = document.createElement('style');
  style.textContent =
    /* Equal-height cards */
    'section[aria-label="সাম্প্রতিক পোস্ট"]{align-items:stretch!important}' +
    '.post-card{cursor:pointer;display:flex;flex-direction:column;height:100%}' +
    '.post-card .post-body{flex:1;display:flex;flex-direction:column}' +
    /* Card titles wrap in full — never line-clamp/truncate (2026-12-31) */
    '.post-card .post-body h3{display:block;-webkit-line-clamp:none;line-clamp:none;overflow:visible;text-overflow:clip;white-space:normal;overflow-wrap:break-word;min-height:2.7em}' +
    '.post-card .excerpt{min-height:4.05em}' +
    '.post-card .meta{margin-top:auto;padding-top:16px;align-items:center;flex-wrap:wrap;gap:6px 8px;font-size:.8rem}' +
    '.post-card .meta>span{white-space:nowrap;min-width:0}' +
    '.post-card{overflow:hidden}' +
    '@media(min-width:900px){.post-card .meta>span:first-child{display:none}}' +
    '@media(max-width:480px){.post-card .meta>span:first-child{display:none}}' +
    /* Reaction buttons: right side of date / reading-time row */
    '.react-group{margin-left:auto;display:inline-flex;gap:6px;flex:0 0 auto}' +
    '.like-btn,.dislike-btn{display:inline-flex;align-items:center;gap:5px;padding:4px 8px;touch-action:manipulation;-webkit-tap-highlight-color:transparent;' +
    'border-radius:999px;font:inherit;font-weight:800;font-size:.85rem;line-height:1.2;cursor:pointer;' +
    'transition:transform .18s ease,background .18s ease,color .18s ease,box-shadow .18s ease}' +
    '.like-btn{border:2px solid #e11d63;background:#fff0f5;color:#c2184f;box-shadow:0 2px 8px rgba(225,29,99,.18)}' +
    '.dislike-btn{border:2px solid #64748b;background:#f1f5f9;color:#475569;box-shadow:0 2px 8px rgba(100,116,139,.18)}' +
    ':root[data-theme="dark"] .like-btn{background:rgba(225,29,99,.22);color:#fda4af}' +
    ':root[data-theme="dark"] .dislike-btn{background:rgba(100,116,139,.28);color:#cbd5e1}' +
    '.like-btn:hover:not(:disabled),.dislike-btn:hover:not(:disabled){transform:translateY(-2px) scale(1.06)}' +
    '.like-btn:active:not(:disabled),.dislike-btn:active:not(:disabled){transform:scale(.96)}' +
    '.like-btn.liked{background:#e11d63!important;color:#fff!important}' +
    '.dislike-btn.disliked{background:#475569!important;color:#fff!important}' +
    '.like-btn:disabled,.dislike-btn:disabled{opacity:.85;cursor:default}' +
    '.react-invite{text-align:center;font-weight:700;font-size:1rem;line-height:1.6;margin:26px auto 10px;max-width:640px;padding:0 12px}' +
    '.like-box{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;text-align:center;margin:22px 0 4px}' +
    '.react-invite+.like-box{margin-top:6px}' +
    '.nav-post-btn{display:inline-flex;align-items:center;padding:11px 16px;border-radius:999px;border:2px solid #0b6e4f;background:#e6f4ef;color:#0b6e4f;font-weight:800;text-decoration:none;transition:transform .18s ease,background .18s ease}' +
    '.nav-post-btn:hover{transform:translateY(-2px);background:#0b6e4f;color:#fff}' +
    '.nav-disabled{opacity:.35;pointer-events:none}' +
    ':root[data-theme="dark"] .nav-post-btn{background:rgba(11,110,79,.25);color:#6ee7b7}' +
    '@media(max-width:560px){.like-box{justify-content:center}.nav-post-btn{order:2}}' +
    '.like-box .like-btn,.like-box .dislike-btn{padding:11px 24px;font-size:1.05rem}' +
    /* Desktop hover animation */
    '@media(hover:hover) and (min-width:900px){' +
    '.post-card{transition:transform .3s ease,box-shadow .3s ease}' +
    '.post-card:hover{transform:translateY(-6px);box-shadow:0 18px 38px rgba(0,0,0,.22)}' +
    /* Cover stays complete/uncropped: no hover zoom (scale cropped top/bottom) */
    '.post-card .cover{aspect-ratio:40/21;overflow:hidden;position:relative}' +
    '.post-card .cover img{width:100%;height:100%;object-fit:contain;display:block;transform:none}' +
    '.post-card:hover .cover img{transform:none}' +
    '}';
  document.head.appendChild(style);

  /* Invitation line above every post page's like-box (future posts
     get it automatically even if the template forgets it). */
  document.querySelectorAll('.like-box').forEach(function (box) {
    var prev = box.previousElementSibling;
    if (prev && prev.classList.contains('react-invite')) return;
    var p = document.createElement('p');
    p.className = 'react-invite';
    p.textContent = INVITE;
    box.parentNode.insertBefore(p, box);
  });

  function bn(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; });
  }
  function show(btn, n) {
    var c = btn.querySelector('.like-count,.dislike-count');
    if (c) c.textContent = bn(n);
  }
  function delay(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* --- Throttled request queue: stay under 30 req / 10s per IP --- */
  var MAX_STARTS = 24, WINDOW_MS = 10000, MAX_PARALLEL = 6;
  var starts = [], running = 0, queueHi = [], queueLo = [], pumpTimer = null;
  function pump() {
    var now = Date.now();
    starts = starts.filter(function (t) { return now - t < WINDOW_MS; });
    while (running < MAX_PARALLEL && starts.length < MAX_STARTS && (queueHi.length || queueLo.length)) {
      var job = queueHi.length ? queueHi.shift() : queueLo.shift();
      starts.push(Date.now());
      running++;
      job();
    }
    if ((queueHi.length || queueLo.length) && !pumpTimer) {
      var wait = starts.length ? Math.max(50, WINDOW_MS - (Date.now() - starts[0]) + 50) : 100;
      pumpTimer = setTimeout(function () { pumpTimer = null; pump(); }, wait);
    }
  }
  function enqueue(priority, fn) {
    return new Promise(function (resolve, reject) {
      var job = function () {
        fn().then(resolve, reject).then(function () { running--; pump(); });
      };
      (priority === 'hi' ? queueHi : queueLo).push(job);
      pump();
    });
  }

  /* One API call: cache-bypassed, retries 429 (server delay) and
     one network failure. Resolves {value} (404 = counter not yet
     created = 0); rejects only after retries are exhausted. */
  function api(path, priority, attempt) {
    attempt = attempt || 0;
    return enqueue(priority, function () {
      var opts = { cache: 'no-store' };
      if (window.AbortSignal && AbortSignal.timeout) opts.signal = AbortSignal.timeout(8000);
      return fetch(API + path, opts).then(function (r) {
        if (r.status === 404) return { value: 0 };
        if (r.status === 429) {
          var wait = parseInt(r.headers.get('Retry-After') || '', 10);
          if (!wait || isNaN(wait)) wait = 2000;
          if (wait < 100) wait = wait * 1000; /* seconds vs ms */
          var err = new Error('rate-limited'); err.retryAfter = Math.min(wait, 11000);
          throw err;
        }
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      }).then(function (d) {
        if (d && typeof d.value === 'number') return d;
        throw new Error('bad response');
      });
    }).catch(function (err) {
      if (attempt >= 4) throw err;
      var wait = err && err.retryAfter ? err.retryAfter : 600 * (attempt + 1);
      return delay(wait).then(function () { return api(path, priority, attempt + 1); });
    });
  }

  /* Group like+dislike buttons by slug (card and/or post page). */
  var groups = {};
  document.querySelectorAll('[data-like]').forEach(function (btn) {
    var slug = btn.getAttribute('data-like');
    (groups[slug] = groups[slug] || { buttons: [] }).like = btn;
    groups[slug].buttons.push(btn);
  });
  document.querySelectorAll('[data-dislike]').forEach(function (btn) {
    var slug = btn.getAttribute('data-dislike');
    (groups[slug] = groups[slug] || { buttons: [] }).dislike = btn;
    groups[slug].buttons.push(btn);
  });
  var slugs = Object.keys(groups);
  var isPostPage = !!document.querySelector('.like-box');

  slugs.forEach(function (slug) {
    var g = groups[slug];
    var key = 'tamim-react2-' + slug;
    var cacheKey = 'tamim-react-counts-' + slug;
    var reacted = null;
    /* Raw server counters; null = not loaded yet. */
    var raw = { like: null, unlike: null, dislike: null, undislike: null };
    var loaded = false, busy = false, lastRefresh = 0;
    try { reacted = localStorage.getItem(key); } catch (e) {}
    try {
      var cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
      if (cached) ['like', 'unlike', 'dislike', 'undislike'].forEach(function (k) {
        if (typeof cached[k] === 'number') raw[k] = cached[k];
      });
    } catch (e) {}

    function net(kind) {
      var a = raw[kind], b = raw['un' + kind];
      if (a === null && b === null) return null;
      return Math.max(0, (a || 0) - (b || 0));
    }
    function mark() {
      if (g.like) {
        g.like.classList.toggle('liked', reacted === 'like');
        g.like.setAttribute('aria-pressed', reacted === 'like' ? 'true' : 'false');
      }
      if (g.dislike) {
        g.dislike.classList.toggle('disliked', reacted === 'dislike');
        g.dislike.setAttribute('aria-pressed', reacted === 'dislike' ? 'true' : 'false');
      }
    }
    function render() {
      var l = net('like'), d = net('dislike');
      if (g.like && l !== null) show(g.like, l);
      if (g.dislike && d !== null) show(g.dislike, d);
    }
    function saveCache() {
      try { localStorage.setItem(cacheKey, JSON.stringify(raw)); } catch (e) {}
    }
    function visible() {
      return g.buttons.some(function (b) { return b.offsetParent !== null; });
    }
    /* Read all 4 counters: like/dislike first (numbers appear fast),
       then unlike/undislike to make them exact. */
    function refresh(priority) {
      lastRefresh = Date.now();
      var jobs = ['like', 'dislike', 'unlike', 'undislike'].map(function (k, i) {
        return api('/get/' + NS + '/' + k + '-' + slug, i < 2 ? priority : 'lo')
          .then(function (d) { raw[k] = d.value; render(); })
          .catch(function () { /* keep cached/last value, never zero it */ });
      });
      return Promise.all(jobs).then(function () { loaded = true; saveCache(); render(); });
    }
    mark(); render(); /* instant paint from cache */

    if (isPostPage || visible()) refresh('hi');
    else {
      /* Hidden card (pagination page 2): load when it becomes visible. */
      var iv = setInterval(function () {
        if (visible()) { clearInterval(iv); refresh('hi'); }
      }, 800);
      setTimeout(function () { clearInterval(iv); if (!loaded) refresh('lo'); }, 20000);
    }
    if (isPostPage) {
      setInterval(function () {
        if (!document.hidden && !busy) refresh('lo');
      }, 25000);
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && !busy && Date.now() - lastRefresh > 10000 && (isPostPage || visible())) {
        refresh('lo');
      }
    });

    [['like', g.like], ['dislike', g.dislike]].forEach(function (pair) {
      var kind = pair[0], btn = pair[1];
      if (!btn) return;
      btn.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (busy) return;
        busy = true;
        var other = kind === 'like' ? 'dislike' : 'like';
        var ops = [];
        if (reacted === kind) {
          ops.push('un' + kind);               /* toggle off: -1 */
        } else {
          if (reacted === other) ops.push('un' + other);
          ops.push(kind);
        }
        var prevReacted = reacted;
        var prevRaw = JSON.parse(JSON.stringify(raw));
        reacted = reacted === kind ? null : kind;
        ops.forEach(function (k) { raw[k] = (raw[k] || 0) + 1; });
        render(); mark(); /* instant optimistic update */
        if (g.like) g.like.disabled = true;
        if (g.dislike) g.dislike.disabled = true;
        /* Hits run in parallel at top priority; each response's real
           server value replaces the optimistic guess. */
        Promise.all(ops.map(function (k) {
          return api('/hit/' + NS + '/' + k + '-' + slug, 'hi')
            .then(function (d) { raw[k] = d.value; render(); });
        })).then(function () {
          try {
            if (reacted) localStorage.setItem(key, reacted);
            else localStorage.removeItem(key);
          } catch (e) {}
          saveCache(); render();
          /* Confirm against the server so the shown total is exact
             even if other people reacted at the same moment. */
          return refresh('hi');
        }).catch(function () {
          reacted = prevReacted; raw = prevRaw; render(); mark();
        }).then(function () {
          busy = false;
          if (g.like) g.like.disabled = false;
          if (g.dislike) g.dislike.disabled = false;
          mark();
        });
      });
    });
  });

  /* Whole blog card opens the post (reaction buttons / links excluded). */
  document.querySelectorAll('.post-card[data-post]').forEach(function (card) {
    card.addEventListener('click', function (ev) {
      if (ev.target.closest('a,button,.react-group')) return;
      window.location.href = 'posts/' + card.getAttribute('data-post'); /* clean-url-20261231 */
    });
  });
})();
