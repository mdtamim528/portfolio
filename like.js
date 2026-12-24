/* TAMIM 528 World like + dislike buttons — no login/ID needed.
   Counts are kept by the free Abacus counter service
   (https://abacus.jasoncameron.dev), one like and one dislike
   counter per post slug. localStorage allows only ONE reaction
   (like OR dislike) per browser per post. Clicking the same button
   again toggles it off (-1): Abacus cannot decrement without an
   admin key, so displayed count = hits - un-hits (unlike/undislike
   counters). Clicking the other button switches the reaction. */
(function () {
  'use strict';
  var NS = 'mdtamim528-blog-v2'; /* reset: fresh counters */
  var API = 'https://abacus.jasoncameron.dev';

  var style = document.createElement('style');
  style.textContent =
    /* Equal-height cards */
    'section[aria-label="সাম্প্রতিক পোস্ট"]{align-items:stretch!important}' +
    '.post-card{cursor:pointer;display:flex;flex-direction:column;height:100%}' +
    '.post-card .post-body{flex:1;display:flex;flex-direction:column}' +
    '.post-card .post-body h3{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.7em}' +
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
    '.like-box{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;text-align:center;margin:22px 0 4px}' +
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
    '.post-card .cover img{transition:transform .45s ease}' +
    '.post-card:hover .cover img{transform:scale(1.06)}' +
    '}';
  document.head.appendChild(style);

  function bn(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; });
  }
  function show(btn, n) {
    var c = btn.querySelector('.like-count,.dislike-count');
    if (c) c.textContent = bn(n);
  }
  function fetchValue(path) {
    return fetch(API + path, {signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined})
      .then(function (r) { return r.json(); })
      .then(function (d) { return (d && typeof d.value === 'number') ? d.value : 0; })
      .catch(function () { return 0; });
  }

  /* Group like+dislike buttons by slug (card and/or post page). */
  var groups = {};
  document.querySelectorAll('[data-like]').forEach(function (btn) {
    var slug = btn.getAttribute('data-like');
    (groups[slug] = groups[slug] || {}).like = btn;
  });
  document.querySelectorAll('[data-dislike]').forEach(function (btn) {
    var slug = btn.getAttribute('data-dislike');
    (groups[slug] = groups[slug] || {}).dislike = btn;
  });

  Object.keys(groups).forEach(function (slug) {
    var g = groups[slug];
    var key = 'tamim-react2-' + slug;
    var reacted = null;
    var counts = { like: 0, dislike: 0 };
    try {
      reacted = localStorage.getItem(key);
    } catch (e) {}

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
      if (g.like) show(g.like, Math.max(0, counts.like));
      if (g.dislike) show(g.dislike, Math.max(0, counts.dislike));
    }
    function load(kind) {
      return Promise.all([
        fetchValue('/get/' + NS + '/' + kind + '-' + slug),
        fetchValue('/get/' + NS + '/un' + kind + '-' + slug)
      ]).then(function (v) { counts[kind] = v[0] - v[1]; });
    }
    mark();
    Promise.all([load('like'), load('dislike')]).then(render);

    [['like', g.like], ['dislike', g.dislike]].forEach(function (pair) {
      var kind = pair[0], btn = pair[1];
      if (!btn) return;
      btn.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (btn.disabled) return;
        var other = kind === 'like' ? 'dislike' : 'like';
        var ops = [];
        if (reacted === kind) {
          /* Toggle off: -1 */
          ops.push({ path: '/hit/' + NS + '/un' + kind + '-' + slug, kind: kind, delta: -1 });
        } else {
          if (reacted === other) {
            ops.push({ path: '/hit/' + NS + '/un' + other + '-' + slug, kind: other, delta: -1 });
          }
          ops.push({ path: '/hit/' + NS + '/' + kind + '-' + slug, kind: kind, delta: 1 });
        }
        var prevReacted = reacted;
        reacted = reacted === kind ? null : kind;
        ops.forEach(function(op){ counts[op.kind]+=op.delta; });
        render(); mark();
        if (g.like) g.like.disabled = true;
        if (g.dislike) g.dislike.disabled = true;
        var chain = Promise.resolve(true);
        ops.forEach(function (op) {
          chain = chain.then(function (ok) {
            if (!ok) return false;
            return fetch(API + op.path, {signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined})
              .then(function (r) { return r.json(); })
              .then(function (d) {
                if (d && typeof d.value === 'number') { return true; }
                return false;
              })
              .catch(function () { return false; });
          });
        });
        chain.then(function (ok) {
          if (!ok) { reacted = prevReacted; ops.forEach(function(op){ counts[op.kind]-=op.delta; }); render(); }
          if (ok) {
            try {
              if (reacted) localStorage.setItem(key, reacted);
              else localStorage.removeItem(key);
            } catch (e) {}
            render();
          }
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
      window.location.href = 'posts/' + card.getAttribute('data-post') + '.html';
    });
  });
})();
