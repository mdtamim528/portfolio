/* TAMIM 528 World — member features (member-features-20261230 member-profile-20261230 admin-badge-20261230 comment-fix-20261230 comment-reply-like-20261230 share-card-20261230 admin-comment-fix-20261230 auth-popup-20261230 special-badge-20261230 topbar-badge-icon-20261230)
   Bookmark, comments with replies + comment likes, member like, read history, member badge.
   Firebase Auth + Firestore (free Spark). All user text via textContent. */
(function () {
  'use strict';
  if (window.__tamimMemberLoaded) return;
  window.__tamimMemberLoaded = true;

  var CONFIG = {
    apiKey: 'AIzaSyAexn9CdZVH044s2XJXXvHzkeNZe7w7-K0',
    authDomain: 'tamim-528-world.firebaseapp.com',
    projectId: 'tamim-528-world',
    storageBucket: 'tamim-528-world.firebasestorage.app',
    messagingSenderId: '35053880552',
    appId: '1:35053880552:web:a9a1be71796b1b8d90755d'
  };
  var SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
  var ADMIN_EMAIL = 'tamimtalukdar663@gmail.com';

  var m = location.pathname.match(/\/posts\/([^\/]+?)(?:\.html)?$/);
  var slug = m ? decodeURIComponent(m[1]) : null;
  var og = document.querySelector('meta[property="og:title"]');
  var title = og ? og.getAttribute('content') : document.title.split('|')[0].trim();
  var pageUrl = location.origin + location.pathname;

  var user = null, db = null, auth = null;
  var unsubs = [];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function bnNum(n) { return String(n).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; }); }
  function fmtTime(ts) {
    if (!ts || !ts.toDate) return 'এইমাত্র';
    try {
      return ts.toDate().toLocaleString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
    } catch (e) { return ts.toDate().toLocaleString(); }
  }
  function toast(msg) {
    var t = el('div', 'tm-toast', msg);
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('tm-show'); }, 20);
    setTimeout(function () { t.remove(); }, 5200);
  }
  function fail(e) {
    console.warn('[member]', e);
    var code = e && e.code ? ' (' + e.code + ')' : '';
    toast('❌ হয়নি' + code + ' — ইন্টারনেট দেখে আবার চেষ্টা করো।');
  }
  function isAdminEmail(email) { return !!email && String(email).toLowerCase() === ADMIN_EMAIL; }
  /* Admin fix: members could comment/reply/like but the admin account could
     not, although payloads were identical apart from the email value — so the
     rules path keyed on the admin email rejects the write. Retry ladder:
     full payload -> same without email (badge:'admin' keeps the crown) ->
     minimal fields -> minimal without badge. Only on permission-denied. */
  function freshUser() { return (auth && auth.currentUser) || user; }
  function refreshToken() {
    var u = freshUser();
    if (u && u.getIdToken) return u.getIdToken(true).catch(function () {});
    return Promise.resolve();
  }
  function payloadVariants(data) {
    var admin = isAdminEmail(data.email);
    var noEmail = Object.assign({}, data); delete noEmail.email;
    if (admin) noEmail.badge = 'admin';
    var minimal = {};
    ['uid', 'name', 'text', 'parentId', 'ts'].forEach(function (k) {
      if (data[k] !== undefined) minimal[k] = data[k];
    });
    var minimalBadge = Object.assign({}, minimal);
    if (admin) minimalBadge.badge = 'admin';
    var seen = {}, out = [];
    [data, noEmail, minimalBadge, minimal].forEach(function (v) {
      var key = Object.keys(v).sort().join(',');
      if (!seen[key]) { seen[key] = 1; out.push(v); }
    });
    return out;
  }
  function writeWithRetry(data, attempt) {
    var variants = payloadVariants(data);
    function go(i) {
      return attempt(variants[i]).catch(function (e) {
        if (e && e.code === 'permission-denied' && i + 1 < variants.length) return go(i + 1);
        throw e;
      });
    }
    return refreshToken().then(function () { return go(0); });
  }
  function badgeNode(email, extraCls, badgeField, iconOnly) {
    var admin = isAdminEmail(email) || badgeField === 'admin';
    var n = el('span', 'tm-badge' + (admin ? ' tm-badge-admin' : '') + (iconOnly ? ' tm-badge-icon' : '') + (extraCls ? ' ' + extraCls : ''),
      iconOnly ? (admin ? '👑' : '⭐') : (admin ? '👑 Admin' : '⭐ Member'));
    if (iconOnly) { n.title = admin ? 'Admin' : 'Member'; n.setAttribute('aria-label', n.title); }
    return n;
  }
  function syncBadge(parent, email, extraCls, iconOnly) {
    if (!parent) return;
    var want = badgeNode(email, extraCls, null, iconOnly);
    var cur = parent.querySelector('.tm-badge:not(.tm-special-badge)');
    if (!cur) { parent.appendChild(want); }
    else if (cur.textContent !== want.textContent || cur.className !== want.className) cur.replaceWith(want);
    syncSpecialBadge(parent, email, iconOnly);
  }

  /* Special badges assigned by Tamim in admin panel (special-badge-20261230 topbar-badge-icon-20261230).
     Stored on users/{uid}.specialBadge + public badges/{uid} mirror so every
     visitor can see them; also snapshotted into new comments/likes. */
  var mySpecial = null;
  var specialCache = {};
  function validSpecial(sb) {
    return !!(sb && typeof sb.label === 'string' && sb.label.trim());
  }
  function specialBadgeNode(sb, extraCls, iconOnly) {
    var n = el('span', 'tm-badge tm-special-badge' + (iconOnly ? ' tm-badge-icon' : '') + (extraCls ? ' ' + extraCls : ''),
      iconOnly ? (sb.emoji || '🎖️') : ((sb.emoji || '🎖️') + ' ' + sb.label).trim());
    if (iconOnly) { n.title = sb.label; n.setAttribute('aria-label', sb.label); }
    if (sb.color && /^#[0-9a-fA-F]{3,8}$/.test(sb.color)) n.style.background = sb.color;
    return n;
  }
  function syncSpecialBadge(parent, email, iconOnly) {
    var cur = parent.querySelector('.tm-special-badge');
    var sb = (user && email && String(email).toLowerCase() === String(user.email || '').toLowerCase()) ? mySpecial : null;
    if (!validSpecial(sb)) { if (cur) cur.remove(); return; }
    var want = specialBadgeNode(sb, iconOnly ? 'tm-badge-inbtn' : null, iconOnly);
    if (!cur) parent.appendChild(want);
    else if (cur.textContent !== want.textContent || cur.className !== want.className) cur.replaceWith(want);
  }
  function fetchSpecial(uid) {
    if (!uid || !db) return Promise.resolve(null);
    if (uid in specialCache) return Promise.resolve(specialCache[uid]);
    specialCache[uid] = null;
    return db.collection('badges').doc(uid).get().then(function (doc) {
      var sb = doc.exists ? doc.data() : null;
      specialCache[uid] = validSpecial(sb) ? sb : null;
      return specialCache[uid];
    }).catch(function () { return null; });
  }
  function fillSpecialSlot(slot, uid, snapshot) {
    if (validSpecial(snapshot)) { slot.replaceWith(specialBadgeNode(snapshot)); return; }
    fetchSpecial(uid).then(function (sb) {
      if (validSpecial(sb) && slot.isConnected) slot.replaceWith(specialBadgeNode(sb));
      else if (slot.isConnected) slot.remove();
    });
  }

  var css = [
    '.tm-badge{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:999px;background:linear-gradient(135deg,#f5c542,#e8930c);color:#3a2703;font-size:.68rem;font-weight:800;white-space:nowrap;line-height:1.5}',
    '.tm-special-badge{background:#7c3aed;color:#fff;box-shadow:0 1px 6px rgba(124,58,237,.4)}',
    '.tm-badge-admin{background:linear-gradient(135deg,#e11d48,#f59e0b);color:#fff;box-shadow:0 1px 6px rgba(225,29,72,.45)}',
    '.tm-badge-icon{padding:2px 6px;font-size:.8rem;line-height:1.35}',
    '.tm-menu-item{display:block;width:100%;text-align:left;margin:0 0 8px;padding:9px 12px;border:1px solid var(--line,#d7e3dc);border-radius:10px;background:transparent;color:inherit;font:inherit;font-size:.85rem;font-weight:700;cursor:pointer}',
    '.tm-menu-item:hover{border-color:var(--brand,#0b6e4f)}',
    '.tm-menu-badge{margin:0 0 10px}',
    '.tm-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;margin:14px auto;max-width:820px;padding:0 12px}',
    '.tm-btn{display:inline-flex;align-items:center;gap:7px;min-height:38px;padding:0 16px;border-radius:999px;border:1px solid var(--line,#d7e3dc);background:var(--surface,#fff);color:var(--ink,#17251f);font:inherit;font-size:.88rem;font-weight:700;cursor:pointer}',
    '.tm-btn:hover{border-color:var(--brand,#0b6e4f)}',
    '.tm-btn.tm-on{background:var(--brand,#0b6e4f);border-color:var(--brand,#0b6e4f);color:#fff}',
    '.tm-like-names{width:100%;text-align:center;font-size:.82rem;opacity:.8}',
    '.tm-comments{max-width:820px;margin:22px auto 96px;padding:18px;border:1px solid var(--line,#d7e3dc);border-radius:16px;background:var(--surface,#fff);color:var(--ink,#17251f)}',
    '.tm-comments h3{margin:0 0 14px;font-size:1.05rem}',
    '.tm-comment{display:flex;gap:10px;padding:11px 0;border-top:1px solid var(--line,#e3ece7)}',
    '.tm-comment:first-of-type{border-top:0}',
    '.tm-avatar{width:36px;height:36px;border-radius:50%;object-fit:cover;flex:0 0 auto}',
    '.tm-avatar-init{width:36px;height:36px;border-radius:50%;flex:0 0 auto;display:flex;align-items:center;justify-content:center;background:var(--brand,#0b6e4f);color:#fff;font-weight:800}',
    '.tm-c-body{flex:1;min-width:0}',
    '.tm-c-head{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:.82rem}',
    '.tm-c-name{font-weight:800}',
    '.tm-c-time{opacity:.65}',
    '.tm-c-text{margin-top:3px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55}',
    '.tm-c-del{margin-left:auto;border:0;background:none;color:#c0392b;font:inherit;font-size:.78rem;font-weight:700;cursor:pointer;padding:2px 4px}',
    '.tm-c-actions{display:flex;gap:6px;align-items:center;margin-top:6px}',
    '.tm-c-act{border:1px solid var(--line,#d7e3dc);background:transparent;color:inherit;font:inherit;font-size:.8rem;font-weight:700;cursor:pointer;padding:4px 12px;border-radius:999px;min-height:30px}',
    '.tm-c-act:hover{border-color:var(--brand,#0b6e4f)}',
    '.tm-c-act.tm-on{background:#fdecec;border-color:#f3b3ad;color:#b42318}',
    '.tm-replies{margin-left:18px;padding-left:12px;border-left:2px solid var(--line,#e3ece7)}',
    '.tm-replies .tm-comment{padding:9px 0}',
    '.tm-replies .tm-avatar,.tm-replies .tm-avatar-init{width:30px;height:30px;font-size:.85rem}',
    '.tm-reply-form{margin-top:10px}',
    '.tm-reply-form textarea{min-height:56px}',
    '.tm-c-cancel{border:0;background:none;color:inherit;opacity:.75;font:inherit;font-size:.85rem;font-weight:700;cursor:pointer;padding:4px 6px}',
    '@media(max-width:640px){.tm-replies{margin-left:8px;padding-left:9px}}',
    '.tm-c-empty{opacity:.7;font-size:.9rem;padding:6px 0}',
    '.tm-c-form{margin-top:14px}',
    '.tm-c-form textarea{width:100%;box-sizing:border-box;min-height:74px;padding:11px 12px;border:1px solid var(--line,#d7e3dc);border-radius:12px;background:transparent;color:inherit;font:inherit;resize:vertical}',
    '.tm-c-row{display:flex;gap:10px;align-items:center;justify-content:space-between;margin-top:9px}',
    '.tm-c-count{font-size:.78rem;opacity:.65}',
    '.tm-c-submit{min-height:38px;padding:0 20px;border:0;border-radius:999px;background:var(--brand,#0b6e4f);color:#fff;font:inherit;font-weight:800;cursor:pointer}',
    '.tm-c-submit:disabled{opacity:.55;cursor:wait}',
    '.tm-c-status{margin-top:10px;padding:10px 12px;border-radius:10px;font-weight:800;font-size:.9rem;display:none}',
    '.tm-c-status.tm-ok{display:block;background:#e6f7ee;color:#0b6e4f;border:1px solid #9adbb8}',
    '.tm-c-status.tm-err{display:block;background:#fdecec;color:#b42318;border:1px solid #f3b3ad}',
    '.tm-login-cta{margin-top:14px;text-align:center}',
    '.tm-overlay{position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px}',
    '.tm-panel{width:min(560px,100%);max-height:86vh;overflow:auto;border-radius:18px;background:var(--surface,#fff);color:var(--ink,#17251f);padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.3)}',
    '.tm-panel-head{display:flex;gap:12px;align-items:center}',
    '.tm-panel-head img{width:48px;height:48px;border-radius:50%;object-fit:cover}',
    '.tm-panel-name{font-weight:800;font-size:1.05rem;overflow-wrap:anywhere}',
    '.tm-panel-email{font-size:.82rem;opacity:.7;overflow-wrap:anywhere}',
    '.tm-close{margin-left:auto;border:0;background:none;font-size:1.25rem;cursor:pointer;color:inherit;padding:4px 8px}',
    '.tm-tabs{display:flex;gap:8px;margin:16px 0 6px}',
    '.tm-tab{flex:1;min-height:38px;border-radius:999px;border:1px solid var(--line,#d7e3dc);background:transparent;color:inherit;font:inherit;font-weight:800;cursor:pointer}',
    '.tm-tab.tm-on{background:var(--brand,#0b6e4f);border-color:var(--brand,#0b6e4f);color:#fff}',
    '.tm-list-item{display:flex;gap:10px;align-items:center;padding:11px 2px;border-top:1px solid var(--line,#e3ece7)}',
    '.tm-list-item a{flex:1;min-width:0;color:inherit;text-decoration:none;font-weight:700;overflow-wrap:anywhere}',
    '.tm-list-item a:hover{text-decoration:underline}',
    '.tm-list-time{font-size:.75rem;opacity:.65;white-space:nowrap}',
    '.tm-remove{border:0;background:none;color:#c0392b;font:inherit;font-size:.8rem;font-weight:700;cursor:pointer}',
    /* member-post-features-20270101 : আমার পাঠানো post list */
    '.tm-mine-item{padding:12px 2px;border-top:1px solid var(--line,#e3ece7)}',
    '.tm-mine-title{font-weight:800;overflow-wrap:anywhere}',
    '.tm-mine-meta{font-size:.8rem;opacity:.75;margin-top:3px}',
    '.tm-mine-status{display:inline-block;margin-top:7px;padding:3px 11px;border-radius:999px;font-size:.78rem;font-weight:800}',
    '.tm-mine-pending{background:#fef3c7;color:#92400e}',
    '.tm-mine-approved{background:#d1fae5;color:#065f46}',
    '.tm-mine-rejected{background:#fee2e2;color:#991b1b}',
    '.tm-mine-note{margin-top:8px;padding:10px 12px;border-radius:12px;background:rgba(220,38,38,.08);font-size:.9rem;line-height:1.55;overflow-wrap:anywhere}',
    '.tm-mine-link{display:inline-block;margin-top:8px;font-weight:800;color:var(--brand,#0b6e4f)}',
    '.tm-toast{position:fixed;left:50%;bottom:84px;transform:translate(-50%,16px);z-index:1100;max-width:90vw;padding:11px 18px;border-radius:999px;background:#17251f;color:#fff;font-size:.88rem;font-weight:700;opacity:0;transition:.25s;pointer-events:none;text-align:center}',
    '.tm-toast.tm-show{opacity:1;transform:translate(-50%,0)}',
    /* Post bottom share card: like/bookmark/member-like/share/prev-next in one card (2026-12-30) */
    '.tm-share-card{box-sizing:border-box;text-align:center}',
    '.tm-share-card .react-invite{margin:0 auto 12px;padding:0;font-size:.92rem;line-height:1.55;color:var(--ink-soft,#3d5550)}',
    '.tm-react-row{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:center}',
    '.tm-react-row .like-btn,.tm-react-row .dislike-btn{padding:11px 24px;font-size:1.02rem;min-height:46px}',
    '.tm-share-card .tm-bar{margin:12px auto 0;padding:0;max-width:none}',
    '.tm-share-card .tm-like-names{color:var(--ink-soft,#3d5550);opacity:1;margin-top:2px}',
    '.tm-share-divider{border:0;border-top:1px solid var(--line,#dde7e3);margin:18px 0 16px}',
    '.tm-share-card h4{margin:0 0 14px}',
    '.tm-nav-row{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:18px;padding-top:16px;border-top:1px solid var(--line,#dde7e3)}',
    '.tm-nav-row .nav-post-btn{min-height:44px;box-sizing:border-box;justify-content:center}',
    '.tm-nav-row .next-post-btn{margin-left:auto}',
    '@media(max-width:640px){.tm-share-card{padding:16px 12px}.tm-react-row .like-btn,.tm-react-row .dislike-btn{flex:1 1 140px;justify-content:center;padding:11px 10px;font-size:.98rem}.tm-share-card .tm-bar .tm-btn{flex:1 1 140px;justify-content:center}.tm-nav-row .nav-post-btn{flex:1 1 0;padding:11px 8px;font-size:.9rem;text-align:center}.tm-share-card .share-row a,.tm-share-card .share-row button{flex:1 1 30%;justify-content:center;padding:10px 8px}}'
  ].join('\n');

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  function ensureFirebase() {
    var chain = Promise.resolve();
    if (!window.firebase) chain = chain.then(function () { return loadScript(SDK + 'firebase-app-compat.js'); });
    chain = chain.then(function () {
      if (!window.firebase.auth) return loadScript(SDK + 'firebase-auth-compat.js');
    }).then(function () {
      if (!window.firebase.firestore) return loadScript(SDK + 'firebase-firestore-compat.js');
    }).then(function () {
      if (!window.firebase.apps.length) window.firebase.initializeApp(CONFIG);
      auth = window.firebase.auth();
      db = window.firebase.firestore();
    });
    return chain;
  }
  /* Popup only, same page — never redirect away (auth-popup-20261230). */
  function login() {
    if (!auth) { toast('একটু অপেক্ষা করে আবার Login চাপো।'); return; }
    var scrollX = window.scrollX, scrollY = window.scrollY;
    var provider = new window.firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(provider).then(function () {
      window.scrollTo(scrollX, scrollY);
    }).catch(function (err) {
      window.scrollTo(scrollX, scrollY);
      var code = err && err.code;
      if (code === 'auth/popup-blocked') {
        toast('⚠️ Login popup খুলতে পারেনি — browser-এ popup allow করে আবার Login চাপো।');
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        toast('Login বাতিল হয়েছে — আবার চেষ্টা করতে Login চাপো।');
      } else {
        fail(err);
      }
    });
  }
  function requireLogin() {
    if (user) return true;
    toast('আগে Google দিয়ে Login করো');
    login();
    return false;
  }
  function avatarNode(photo, name, cls) {
    if (photo) {
      var img = el('img', cls || 'tm-avatar');
      img.src = photo; img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
      img.onerror = function () { img.replaceWith(el('span', 'tm-avatar-init', (name || '?').charAt(0).toUpperCase())); };
      return img;
    }
    return el('span', 'tm-avatar-init', (name || '?').charAt(0).toUpperCase());
  }

  /* ---------- member badge + profile menu ---------- */
  function decorateAuth() {
    var wrap = document.querySelector('.tamim-auth');
    if (!wrap || !user) return;
    var btn = wrap.querySelector('.tamim-auth-profile');
    if (btn) {
      var nameEl = btn.querySelector('.tamim-auth-name');
      if (nameEl) nameEl.remove();
      syncBadge(btn, user.email, 'tm-badge-inbtn', true);
    }
    var menu = wrap.querySelector('.tamim-auth-menu');
    if (menu && !menu.querySelector('.tm-menu-item')) {
      var badgeRow = el('div', 'tm-menu-badge');
      badgeRow.appendChild(badgeNode(user.email)); syncSpecialBadge(badgeRow, user.email);
      var fav = el('button', 'tm-menu-item', '🔖 আমার প্রিয় post');
      fav.type = 'button';
      fav.addEventListener('click', function () { openPanel('fav'); });
      var read = el('button', 'tm-menu-item', '📖 পড়া post');
      read.type = 'button';
      read.addEventListener('click', function () { openPanel('read'); });
      var mine = el('button', 'tm-menu-item', '📝 আমার পাঠানো post');
      mine.type = 'button';
      mine.addEventListener('click', function () { openPanel('mine'); });
      var logout = menu.querySelector('.tamim-auth-logout');
      menu.insertBefore(badgeRow, logout);
      menu.insertBefore(fav, logout);
      menu.insertBefore(read, logout);
      menu.insertBefore(mine, logout);
    } else if (menu) {
      var row = menu.querySelector('.tm-menu-badge');
      if (row) syncBadge(row, user.email);
    }
  }
  function watchAuthDom() {
    var tries = 0;
    var iv = setInterval(function () {
      var wrap = document.querySelector('.tamim-auth');
      if (wrap) {
        clearInterval(iv);
        new MutationObserver(decorateAuth).observe(wrap, { childList: true, subtree: true });
        decorateAuth();
      } else if (++tries > 40) clearInterval(iv);
    }, 300);
  }

  /* ---------- profile panel ---------- */
  function openPanel(tab) {
    if (!requireLogin()) return;
    var old = document.querySelector('.tm-overlay');
    if (old) old.remove();
    var overlay = el('div', 'tm-overlay');
    var panel = el('div', 'tm-panel');
    var head = el('div', 'tm-panel-head');
    head.appendChild(avatarNode(user.photoURL, user.displayName));
    var who = el('div');
    var nameRow = el('div', 'tm-panel-name', user.displayName || 'Member');
    who.appendChild(nameRow);
    who.appendChild(el('div', 'tm-panel-email', user.email || ''));
    var b = badgeNode(user.email);
    b.style.marginTop = '5px';
    who.appendChild(b);
    if (validSpecial(mySpecial)) {
      var sbn = specialBadgeNode(mySpecial);
      sbn.style.marginTop = '5px'; sbn.style.marginLeft = '6px';
      who.appendChild(sbn);
    }
    head.appendChild(who);
    var close = el('button', 'tm-close', '✕');
    close.type = 'button'; close.setAttribute('aria-label', 'বন্ধ করো');
    close.addEventListener('click', function () { overlay.remove(); });
    head.appendChild(close);
    panel.appendChild(head);

    var tabs = el('div', 'tm-tabs');
    var favTab = el('button', 'tm-tab', '🔖 প্রিয়');
    var readTab = el('button', 'tm-tab', '📖 পড়া');
    var mineTab = el('button', 'tm-tab', '📝 আমার post');
    favTab.type = readTab.type = mineTab.type = 'button';
    tabs.appendChild(favTab); tabs.appendChild(readTab); tabs.appendChild(mineTab);
    panel.appendChild(tabs);
    var list = el('div');
    panel.appendChild(list);
    overlay.appendChild(panel);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);

    function showMine() {
      list.innerHTML = '';
      list.appendChild(el('p', 'tm-c-empty', 'লোড হচ্ছে…'));
      db.collection('submissions').where('uid', '==', user.uid).limit(100).get()
        .then(function (snap) {
          var items = [];
          snap.forEach(function (doc) { items.push(doc.data() || {}); });
          items.sort(function (a, b) {
            var ta = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0;
            var tb = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0;
            return tb - ta;
          });
          list.innerHTML = '';
          if (!items.length) {
            list.appendChild(el('p', 'tm-c-empty', 'তুমি এখনো কোনো post পাঠাওনি।'));
            return;
          }
          items.forEach(function (d) {
            var row = el('div', 'tm-mine-item');
            row.appendChild(el('div', 'tm-mine-title', d.title || '(শিরোনাম নেই)'));
            row.appendChild(el('div', 'tm-mine-meta',
              (d.finalCategory || d.category || '') + ' • ' + fmtTime(d.createdAt)));
            var st = d.status || 'pending';
            var badge = el('span', 'tm-mine-status ' +
              (st === 'approved' ? 'tm-mine-approved' : st === 'rejected' ? 'tm-mine-rejected' : 'tm-mine-pending'),
              st === 'approved' ? '✅ প্রকাশ হয়েছে' : st === 'rejected' ? '❌ Reject হয়েছে' : '⏳ অপেক্ষায় আছে');
            row.appendChild(badge);
            if (st === 'approved' && (d.publishedUrl || d.publishedSlug || d.slug)) {
              var a = el('a', 'tm-mine-link', 'প্রকাশিত post-টা দেখো →');
              a.href = d.publishedUrl || ('https://mdtamim528.dpdns.org/posts/' + (d.publishedSlug || d.slug));
              a.target = '_blank'; a.rel = 'noopener';
              row.appendChild(el('br')); row.appendChild(a);
            }
            if (st === 'rejected') {
              row.appendChild(el('div', 'tm-mine-note',
                'Reject-এর কারণ: ' + (String(d.rejectNote || '').trim() || 'কারণ জানানো হয়নি')));
            }
            list.appendChild(row);
          });
        }).catch(function (e) {
          list.innerHTML = '';
          list.appendChild(el('p', 'tm-c-empty', 'লোড করা যায়নি, আবার চেষ্টা করো।'));
          console.warn('[member]', e);
        });
    }
    function show(which) {
      favTab.classList.toggle('tm-on', which === 'fav');
      readTab.classList.toggle('tm-on', which === 'read');
      mineTab.classList.toggle('tm-on', which === 'mine');
      if (which === 'mine') { showMine(); return; }
      list.innerHTML = '';
      list.appendChild(el('p', 'tm-c-empty', 'লোড হচ্ছে…'));
      var coll = which === 'fav' ? 'bookmarks' : 'reads';
      db.collection('users').doc(user.uid).collection(coll)
        .orderBy('ts', 'desc').limit(50).get()
        .then(function (snap) {
          list.innerHTML = '';
          if (snap.empty) {
            list.appendChild(el('p', 'tm-c-empty', which === 'fav'
              ? 'এখনো কোনো post প্রিয়তে save করা হয়নি।'
              : 'এখনো কোনো post পড়া হয়নি।'));
            return;
          }
          snap.forEach(function (doc) {
            var d = doc.data();
            var row = el('div', 'tm-list-item');
            var a = el('a', null, d.title || doc.id);
            a.href = d.url || ('posts/' + doc.id);
            row.appendChild(a);
            row.appendChild(el('span', 'tm-list-time', fmtTime(d.ts)));
            if (which === 'fav') {
              var rm = el('button', 'tm-remove', 'সরাও');
              rm.type = 'button';
              rm.addEventListener('click', function () {
                doc.ref.delete().then(function () { row.remove(); toast('প্রিয় থেকে সরানো হয়েছে'); }).catch(fail);
              });
              row.appendChild(rm);
            }
            list.appendChild(row);
          });
        }).catch(function (e) {
          list.innerHTML = '';
          list.appendChild(el('p', 'tm-c-empty', 'লোড করা যায়নি, আবার চেষ্টা করো।'));
          console.warn('[member]', e);
        });
    }
    favTab.addEventListener('click', function () { show('fav'); });
    readTab.addEventListener('click', function () { show('read'); });
    mineTab.addEventListener('click', function () { show('mine'); });
    show(tab || 'fav');
  }

  /* ---------- post page features ---------- */
  var bookmarkBtn, likeBtn, likeNames, commentList, commentFormWrap;
  var bookmarked = false, liked = false;

  function buildPostUi() {
    if (!slug) return;
    var likeBox = document.querySelector('.like-box');
    if (!likeBox) return;
    var bar = el('div', 'tm-bar');
    bookmarkBtn = el('button', 'tm-btn', '🔖 প্রিয়তে save করো');
    bookmarkBtn.type = 'button';
    bookmarkBtn.addEventListener('click', toggleBookmark);
    likeBtn = el('button', 'tm-btn', '❤️ Member Like');
    likeBtn.type = 'button';
    likeBtn.addEventListener('click', toggleLike);
    likeNames = el('div', 'tm-like-names');
    bar.appendChild(bookmarkBtn);
    bar.appendChild(likeBtn);
    bar.appendChild(likeNames);

    var share = document.querySelector('.share-box');
    if (share) {
      /* One tidy card: invite, like/dislike, bookmark + member like,
         divider, share heading + buttons, prev/next at the bottom.
         Existing nodes are moved, so handlers/counts/links stay intact. */
      share.classList.add('tm-share-card');
      var heading = share.querySelector('h4');
      var invite = document.querySelector('.react-invite');
      if (invite) share.insertBefore(invite, heading);
      var reactRow = el('div', 'tm-react-row');
      var reactBtns = likeBox.querySelectorAll('.like-btn,.dislike-btn');
      reactBtns.forEach(function (b) { reactRow.appendChild(b); });
      share.insertBefore(reactRow, heading);
      share.insertBefore(bar, heading);
      var divider = el('hr', 'tm-share-divider');
      share.insertBefore(divider, heading);
      var navRow = el('div', 'tm-nav-row');
      var navBtns = likeBox.querySelectorAll('.nav-post-btn');
      navBtns.forEach(function (b) {
        if (/পরের/.test(b.textContent)) b.classList.add('next-post-btn');
        navRow.appendChild(b);
      });
      if (navBtns.length) share.appendChild(navRow);
      likeBox.remove();
    } else {
      likeBox.parentNode.insertBefore(bar, likeBox.nextSibling);
    }

    var section = el('section', 'tm-comments');
    section.setAttribute('aria-label', 'মন্তব্য');
    section.appendChild(el('h3', null, '💬 মন্তব্য'));
    commentList = el('div');
    commentList.appendChild(el('p', 'tm-c-empty', 'লোড হচ্ছে…'));
    section.appendChild(commentList);
    commentFormWrap = el('div');
    section.appendChild(commentFormWrap);
    var anchor = share || bar;
    anchor.parentNode.insertBefore(section, anchor.nextSibling);
    renderCommentForm();
  }

  var commentDraft = '';
  function renderCommentForm() {
    if (!commentFormWrap) return;
    var oldTa = commentFormWrap.querySelector('textarea');
    if (oldTa) commentDraft = oldTa.value;
    commentFormWrap.innerHTML = '';
    if (!user) {
      var cta = el('div', 'tm-login-cta');
      var b = el('button', 'tm-btn', 'Comment করতে Google দিয়ে Login করো');
      b.type = 'button';
      b.addEventListener('click', login);
      cta.appendChild(b);
      commentFormWrap.appendChild(cta);
      return;
    }
    var form = el('form', 'tm-c-form');
    var ta = el('textarea');
    ta.maxLength = 1000;
    ta.placeholder = 'তোমার মন্তব্য লেখো…';
    ta.value = commentDraft;
    ta.setAttribute('aria-label', 'তোমার মন্তব্য');
    var row = el('div', 'tm-c-row');
    var count = el('span', 'tm-c-count', '০/১০০০');
    count.textContent = bnNum(ta.value.length) + '/১০০০';
    ta.addEventListener('input', function () { commentDraft = ta.value; count.textContent = bnNum(ta.value.length) + '/১০০০'; });
    var submit = el('button', 'tm-c-submit', 'মন্তব্য পাঠাও');
    submit.type = 'submit';
    row.appendChild(count);
    row.appendChild(submit);
    var status = el('div', 'tm-c-status');
    status.setAttribute('role', 'status');
    form.appendChild(ta);
    form.appendChild(row);
    form.appendChild(status);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = ta.value.trim();
      if (!text) { toast('আগে কিছু লেখো'); return; }
      submit.disabled = true;
      status.className = 'tm-c-status tm-ok';
      status.textContent = '⏳ comment পাঠানো হচ্ছে…';
      var u = freshUser() || user;
      addCommentDoc({
        uid: u.uid,
        name: u.displayName || 'Member',
        email: u.email || '', specialBadge: validSpecial(mySpecial) ? mySpecial : null,
        photo: u.photoURL || '',
        text: text.slice(0, 1000),
        ts: window.firebase.firestore.FieldValue.serverTimestamp()
      }).then(function () {
        ta.value = ''; commentDraft = ''; count.textContent = '০/১০০০';
        status.className = 'tm-c-status tm-ok';
        status.textContent = '✅ আপনার comment প্রকাশ হয়েছে';
        toast('✅ আপনার comment প্রকাশ হয়েছে');
        if (commentList) commentList.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }).catch(function (e) {
        console.warn('[member]', e);
        status.className = 'tm-c-status tm-err';
        status.textContent = '❌ comment প্রকাশ হয়নি' + (e && e.code ? ' (' + e.code + ')' : '') + ' — আবার চেষ্টা করো।';
        fail(e);
      }).then(function () { submit.disabled = false; });
    });
    commentFormWrap.appendChild(form);
  }

  /* Comment replies: same comments collection, reply docs carry parentId
     (the top-level comment id; replies to replies attach to that root).
     Comment likes: posts/{slug}/comments/{id}/likes/{uid} subcollection. */
  var commentLikeUnsubs = [];
  var openReplyFor = null;   /* comment id whose reply form is open */
  var replyDrafts = {};      /* comment id -> draft text, survives re-render */

  function addCommentDoc(data) {
    var coll = db.collection('posts').doc(slug).collection('comments');
    return writeWithRetry(data, function (v) { return coll.add(v); });
  }


  function toggleCommentLike(doc, btn) {
    if (!requireLogin()) return;
    var u = freshUser() || user;
    var ref = doc.ref.collection('likes').doc(u.uid);
    if (btn.classList.contains('tm-on')) {
      ref.delete().catch(fail);
    } else {
      writeWithRetry({
        uid: u.uid, name: u.displayName || 'Member', email: u.email || '', specialBadge: validSpecial(mySpecial) ? mySpecial : null,
        ts: window.firebase.firestore.FieldValue.serverTimestamp()
      }, function (v) { return ref.set(v); }).catch(fail);
    }
  }

  function buildReplyForm(doc, rootId) {
    var d = doc.data();
    var form = el('form', 'tm-c-form tm-reply-form');
    var ta = el('textarea');
    ta.maxLength = 1000;
    ta.placeholder = (d.name || 'Member') + '-কে reply লেখো…';
    ta.value = replyDrafts[doc.id] || '';
    ta.setAttribute('aria-label', 'Reply লেখো');
    var row = el('div', 'tm-c-row');
    var count = el('span', 'tm-c-count', bnNum(ta.value.length) + '/১০০০');
    ta.addEventListener('input', function () {
      replyDrafts[doc.id] = ta.value;
      count.textContent = bnNum(ta.value.length) + '/১০০০';
    });
    var btns = el('span');
    var cancel = el('button', 'tm-c-cancel', 'বাতিল');
    cancel.type = 'button';
    cancel.addEventListener('click', function () {
      openReplyFor = null;
      delete replyDrafts[doc.id];
      form.remove();
    });
    var submit = el('button', 'tm-c-submit', 'Reply পাঠাও');
    submit.type = 'submit';
    btns.appendChild(cancel);
    btns.appendChild(submit);
    row.appendChild(count);
    row.appendChild(btns);
    var status = el('div', 'tm-c-status');
    status.setAttribute('role', 'status');
    form.appendChild(ta);
    form.appendChild(row);
    form.appendChild(status);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!requireLogin()) return;
      var text = ta.value.trim();
      if (!text) { toast('আগে কিছু লেখো'); return; }
      submit.disabled = true;
      status.className = 'tm-c-status tm-ok';
      status.textContent = '⏳ reply পাঠানো হচ্ছে…';
      var u = freshUser() || user;
      addCommentDoc({
        uid: u.uid,
        name: u.displayName || 'Member',
        email: u.email || '', specialBadge: validSpecial(mySpecial) ? mySpecial : null,
        photo: u.photoURL || '',
        text: text.slice(0, 1000),
        parentId: rootId,
        replyToName: d.name || 'Member',
        ts: window.firebase.firestore.FieldValue.serverTimestamp()
      }).then(function () {
        delete replyDrafts[doc.id];
        openReplyFor = null;
        status.className = 'tm-c-status tm-ok';
        status.textContent = '✅ আপনার reply প্রকাশ হয়েছে';
        toast('✅ আপনার reply প্রকাশ হয়েছে');
        /* List is realtime; the reply appears nested under the parent. */
      }).catch(function (e) {
        console.warn('[member]', e);
        status.className = 'tm-c-status tm-err';
        status.textContent = '❌ reply প্রকাশ হয়নি' + (e && e.code ? ' (' + e.code + ')' : '') + ' — আবার চেষ্টা করো।';
        fail(e);
      }).then(function () { submit.disabled = false; });
    });
    return form;
  }

  function renderComment(doc, rootId) {
    var d = doc.data();
    var row = el('div', 'tm-comment');
    row.appendChild(avatarNode(d.photo, d.name));
    var body = el('div', 'tm-c-body');
    var head = el('div', 'tm-c-head');
    head.appendChild(el('span', 'tm-c-name', d.name || 'Member'));
    head.appendChild(badgeNode(d.email, null, d.badge));
    var spSlot = el('span', 'tm-special-slot');
    head.appendChild(spSlot);
    fillSpecialSlot(spSlot, d.uid, d.specialBadge);
    head.appendChild(el('span', 'tm-c-time', fmtTime(d.ts)));
    if (user && (d.uid === user.uid || isAdminEmail(user.email))) {
      var del = el('button', 'tm-c-del', 'মুছে ফেলো');
      del.type = 'button';
      del.addEventListener('click', function () {
        if (confirm('এই মন্তব্যটা মুছে ফেলবে?')) {
          doc.ref.delete().then(function () { toast('মন্তব্য মোছা হয়েছে'); }).catch(fail);
        }
      });
      head.appendChild(del);
    }
    body.appendChild(head);
    var text = d.text || '';
    if (d.replyToName && rootId !== doc.id) text = '@' + d.replyToName + ' ' + text;
    body.appendChild(el('div', 'tm-c-text', text));

    var actions = el('div', 'tm-c-actions');
    var likeBtnC = el('button', 'tm-c-act', '🤍 ০');
    likeBtnC.type = 'button';
    likeBtnC.setAttribute('aria-label', 'এই comment-এ like দাও');
    likeBtnC.addEventListener('click', function () { toggleCommentLike(doc, likeBtnC); });
    commentLikeUnsubs.push(doc.ref.collection('likes').onSnapshot(function (snap) {
      var mine = false;
      snap.forEach(function (ld) { if (user && ld.id === user.uid) mine = true; });
      likeBtnC.textContent = (mine ? '❤️ ' : '🤍 ') + bnNum(snap.size);
      likeBtnC.classList.toggle('tm-on', mine);
    }, function (e) { console.warn('[member]', e); }));
    actions.appendChild(likeBtnC);

    var replyBtn = el('button', 'tm-c-act', '↩️ Reply');
    replyBtn.type = 'button';
    replyBtn.addEventListener('click', function () {
      if (!requireLogin()) return;
      var existing = body.querySelector('.tm-reply-form');
      if (existing) {
        openReplyFor = null;
        existing.remove();
        return;
      }
      openReplyFor = doc.id;
      var form = buildReplyForm(doc, rootId);
      body.appendChild(form);
      form.querySelector('textarea').focus();
    });
    actions.appendChild(replyBtn);
    body.appendChild(actions);

    if (openReplyFor === doc.id && user) {
      body.appendChild(buildReplyForm(doc, rootId));
    }
    row.appendChild(body);
    return row;
  }

  function listenComments() {
    var q = db.collection('posts').doc(slug).collection('comments')
      .orderBy('ts', 'desc').limit(100);
    unsubs.push(q.onSnapshot(function (snap) {
      commentLikeUnsubs.forEach(function (f) { try { f(); } catch (e) {} });
      commentLikeUnsubs = [];
      /* Keep an open reply form's draft across re-renders. */
      var openTa = commentList.querySelector('.tm-reply-form textarea');
      if (openTa && openReplyFor) replyDrafts[openReplyFor] = openTa.value;
      commentList.innerHTML = '';
      if (snap.empty) {
        commentList.appendChild(el('p', 'tm-c-empty', 'এখনো কোনো মন্তব্য নেই।'));
        return;
      }
      var docs = [];
      snap.forEach(function (doc) { docs.push(doc); });
      var byId = {};
      docs.forEach(function (doc) { byId[doc.id] = doc; });
      var repliesOf = {};
      var roots = [];
      docs.forEach(function (doc) {
        var pid = doc.data().parentId;
        if (pid && byId[pid]) {
          (repliesOf[pid] = repliesOf[pid] || []).push(doc);
        } else {
          roots.push(doc); /* top-level, or orphan reply whose parent is gone */
        }
      });
      /* Roots stay newest-first; replies read oldest-first like a thread. */
      Object.keys(repliesOf).forEach(function (pid) { repliesOf[pid].reverse(); });
      roots.forEach(function (doc) {
        commentList.appendChild(renderComment(doc, doc.id));
        var replies = repliesOf[doc.id];
        if (replies && replies.length) {
          var wrap = el('div', 'tm-replies');
          replies.forEach(function (rdoc) { wrap.appendChild(renderComment(rdoc, doc.id)); });
          commentList.appendChild(wrap);
        }
      });
    }, function (e) {
      commentList.innerHTML = '';
      commentList.appendChild(el('p', 'tm-c-empty', 'মন্তব্য লোড করা যায়নি।'));
      console.warn('[member]', e);
    }));
  }

  var lastLikesSnap = null;
  function listenLikesRefresh() { if (lastLikesSnap) renderLikes(lastLikesSnap); }
  function renderLikes(snap) {
    lastLikesSnap = snap;
    {
      var names = [];
      liked = false;
      var needFetch = [];
      snap.forEach(function (doc) {
        var d = doc.data();
        if (d.name) {
          var sp = validSpecial(d.specialBadge) ? d.specialBadge : specialCache[doc.id];
          names.push(((isAdminEmail(d.email) || d.badge === 'admin') ? '👑 ' : (sp ? (sp.emoji || '🎖️') + ' ' : '')) + d.name);
          if (!validSpecial(d.specialBadge) && !(doc.id in specialCache)) needFetch.push(doc.id);
        }
        if (user && doc.id === user.uid) liked = true;
      });
      likeBtn.textContent = '❤️ Member Like · ' + bnNum(snap.size);
      likeBtn.classList.toggle('tm-on', liked);
      if (!snap.size) likeNames.textContent = '';
      else if (names.length <= 3) likeNames.textContent = names.join(', ') + ' like করেছেন';
      else likeNames.textContent = names.slice(0, 3).join(', ') + ' সহ ' + bnNum(snap.size) + ' জন like করেছেন';
      if (needFetch.length) Promise.all(needFetch.map(fetchSpecial)).then(function () {
        if (needFetch.some(function (id) { return validSpecial(specialCache[id]); })) listenLikesRefresh();
      });
    }
  }
  function listenLikes() {
    var q = db.collection('posts').doc(slug).collection('likes');
    unsubs.push(q.onSnapshot(renderLikes, function (e) { console.warn('[member]', e); }));
  }
  function toggleLike() {
    if (!requireLogin()) return;
    var u = freshUser() || user;
    var ref = db.collection('posts').doc(slug).collection('likes').doc(u.uid);
    if (liked) ref.delete().catch(fail);
    else writeWithRetry({
      uid: u.uid, name: u.displayName || 'Member', email: u.email || '', specialBadge: validSpecial(mySpecial) ? mySpecial : null, photo: u.photoURL || '',
      ts: window.firebase.firestore.FieldValue.serverTimestamp()
    }, function (v) { return ref.set(v); }).catch(fail);
  }

  function listenBookmark() {
    if (!user) { setBookmarkUi(false); return; }
    var ref = db.collection('users').doc(user.uid).collection('bookmarks').doc(slug);
    unsubs.push(ref.onSnapshot(function (doc) { setBookmarkUi(doc.exists); },
      function (e) { console.warn('[member]', e); }));
  }
  function setBookmarkUi(on) {
    bookmarked = on;
    if (!bookmarkBtn) return;
    bookmarkBtn.textContent = on ? '🔖 প্রিয়তে save করা আছে' : '🔖 প্রিয়তে save করো';
    bookmarkBtn.classList.toggle('tm-on', on);
  }
  function toggleBookmark() {
    if (!requireLogin()) return;
    var ref = db.collection('users').doc(user.uid).collection('bookmarks').doc(slug);
    if (bookmarked) {
      ref.delete().then(function () { toast('প্রিয় থেকে সরানো হয়েছে'); }).catch(fail);
    } else {
      ref.set({ title: title, url: pageUrl, ts: window.firebase.firestore.FieldValue.serverTimestamp() })
        .then(function () { toast('প্রিয়তে save হয়েছে 🔖'); }).catch(fail);
    }
  }

  function recordRead() {
    if (!user || !slug) return;
    db.collection('users').doc(user.uid).collection('reads').doc(slug).set({
      title: title, url: pageUrl,
      ts: window.firebase.firestore.FieldValue.serverTimestamp()
    }).catch(function (e) { console.warn('[member]', e); });
  }

  function saveProfile() {
    if (!user || !db) return;
    var ref = db.collection('users').doc(user.uid);
    ref.get().then(function (doc) {
      var data = {
        name: user.displayName || 'Member',
        email: user.email || '',
        photo: user.photoURL || '',
        lastSeen: window.firebase.firestore.FieldValue.serverTimestamp()
      };
      if (!doc.exists || !doc.data().joined) {
        data.joined = window.firebase.firestore.FieldValue.serverTimestamp();
      }
      return ref.set(data, { merge: true });
    }).catch(function (e) { console.warn('[member]', e); });
  }

  function onUser(u) {
    user = u;
    if (!u) mySpecial = null;
    saveProfile();
    unsubs.forEach(function (f) { try { f(); } catch (e) {} });
    unsubs = [];
    commentLikeUnsubs.forEach(function (f) { try { f(); } catch (e) {} });
    commentLikeUnsubs = [];
    if (u && db) {
      unsubs.push(db.collection('users').doc(u.uid).onSnapshot(function (doc) {
        var sb = doc.exists ? doc.data().specialBadge : null;
        mySpecial = validSpecial(sb) ? sb : null;
        specialCache[u.uid] = mySpecial;
        decorateAuth();
      }, function () {}));
    }
    decorateAuth();
    if (slug) {
      renderCommentForm();
      listenComments();
      listenLikes();
      listenBookmark();
      recordRead();
    }
  }

  function init() {
    var style = el('style');
    style.id = 'tamim-member-style';
    style.textContent = css;
    document.head.appendChild(style);
    buildPostUi();
    watchAuthDom();
    ensureFirebase().then(function () {
      auth.getRedirectResult().catch(function () {});
      auth.onAuthStateChanged(onUser);
    }).catch(function (e) {
      console.warn('[member]', e);
      if (commentList) {
        commentList.innerHTML = '';
        commentList.appendChild(el('p', 'tm-c-empty', 'মন্তব্য লোড করা যায়নি।'));
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
