/* TAMIM 528 World like button — no login/ID needed.
   Count is kept by the free Abacus counter service
   (https://abacus.jasoncameron.dev), one counter per post slug.
   localStorage stops the same browser liking twice. */
(function () {
  'use strict';
  var NS = 'mdtamim528-blog';
  var API = 'https://abacus.jasoncameron.dev';

  var style = document.createElement('style');
  style.textContent =
    '.post-card{cursor:pointer}' +
    '.like-btn{display:inline-flex;align-items:center;gap:7px;margin-top:12px;padding:8px 16px;' +
    'border:2px solid #e11d63;border-radius:999px;background:transparent;color:#e11d63;' +
    'font:inherit;font-weight:800;font-size:.95rem;cursor:pointer;transition:all .15s}' +
    '.like-btn:hover{transform:translateY(-1px)}' +
    '.like-btn.liked{background:#e11d63;color:#fff;cursor:default}' +
    '.like-btn:disabled{opacity:.75;cursor:default}' +
    '.like-box{text-align:center;margin:22px 0 4px}' +
    '.like-box .like-btn{margin-top:0;padding:11px 26px;font-size:1.05rem}';
  document.head.appendChild(style);

  function bn(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; });
  }

  function show(btn, n) {
    var c = btn.querySelector('.like-count');
    if (c) c.textContent = bn(n);
  }

  document.querySelectorAll('[data-like]').forEach(function (btn) {
    var slug = btn.getAttribute('data-like');
    var key = 'tamim-like-' + slug;
    var liked = false;
    try { liked = localStorage.getItem(key) === '1'; } catch (e) {}
    if (liked) { btn.classList.add('liked'); btn.setAttribute('aria-pressed', 'true'); }

    fetch(API + '/get/' + NS + '/like-' + slug)
      .then(function (r) { return r.json(); })
      .then(function (d) { show(btn, (d && typeof d.value === 'number') ? d.value : 0); })
      .catch(function () { show(btn, 0); });

    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (liked || btn.disabled) return;
      btn.disabled = true;
      fetch(API + '/hit/' + NS + '/like-' + slug)
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && typeof d.value === 'number') {
            show(btn, d.value);
            liked = true;
            btn.classList.add('liked');
            btn.setAttribute('aria-pressed', 'true');
            try { localStorage.setItem(key, '1'); } catch (e) {}
          }
        })
        .catch(function () {})
        .then(function () { btn.disabled = false; });
    });
  });

  /* Whole blog card opens the post (like button / links excluded). */
  document.querySelectorAll('.post-card[data-post]').forEach(function (card) {
    card.addEventListener('click', function (ev) {
      if (ev.target.closest('a,button')) return;
      window.location.href = 'posts/' + card.getAttribute('data-post') + '.html';
    });
  });
})();
