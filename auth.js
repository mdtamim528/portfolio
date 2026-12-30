/* TAMIM 528 World — Google login, profile display only (google-login-20261230)
   Firebase Auth (free Spark). No gating, no Firestore, no extra data collection.
   Drawer Admin Panel link for Tamim's own Gmail only (drawer-admin-20261230). */
(function () {
  'use strict';
  if (window.__tamimAuthLoaded) return;
  window.__tamimAuthLoaded = true;

  var CONFIG = {
    apiKey: 'AIzaSyAexn9CdZVH044s2XJXXvHzkeNZe7w7-K0',
    authDomain: 'tamim-528-world.firebaseapp.com',
    projectId: 'tamim-528-world',
    storageBucket: 'tamim-528-world.firebasestorage.app',
    messagingSenderId: '35053880552',
    appId: '1:35053880552:web:a9a1be71796b1b8d90755d'
  };
  var SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';

  var css = [
    '.tamim-auth{position:relative;flex:0 0 auto;order:1;display:flex;align-items:center}',
    '.tamim-auth-btn{display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 12px;border-radius:999px;border:1px solid var(--line,#d7e3dc);background:var(--surface,#fff);color:var(--ink,#17251f);font:inherit;font-size:.82rem;font-weight:700;cursor:pointer;white-space:nowrap;line-height:1}',
    '.tamim-auth-btn:hover{border-color:var(--brand,#0b6e4f)}',
    '.tamim-auth-btn:disabled{opacity:.6;cursor:wait}',
    '.tamim-auth-g{flex:0 0 auto;display:block}',
    '.tamim-auth-profile{padding:0 10px 0 4px;gap:7px}',
    '.tamim-auth-photo{width:27px;height:27px;border-radius:50%;object-fit:cover;flex:0 0 auto;display:block}',
    '.tamim-auth-initial{width:27px;height:27px;border-radius:50%;flex:0 0 auto;display:flex;align-items:center;justify-content:center;background:var(--brand,#0b6e4f);color:#fff;font-size:.85rem;font-weight:800}',
    '.tamim-auth-name{max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.tamim-auth-menu{position:absolute;top:calc(100% + 8px);right:0;z-index:999;min-width:210px;max-width:min(280px,86vw);padding:14px;border-radius:14px;border:1px solid var(--line,#d7e3dc);background:var(--surface,#fff);color:var(--ink,#17251f);box-shadow:0 14px 36px rgba(0,0,0,.22)}',
    '.tamim-auth-menu[hidden]{display:none}',
    '.tamim-auth-menu-name{font-weight:800;font-size:.95rem;overflow-wrap:anywhere}',
    '.tamim-auth-menu-email{font-size:.8rem;opacity:.75;margin:3px 0 12px;overflow-wrap:anywhere}',
    '.tamim-auth-logout{width:100%;height:36px;border:0;border-radius:999px;background:var(--brand,#0b6e4f);color:#fff;font:inherit;font-size:.85rem;font-weight:800;cursor:pointer}',
    '.tamim-drawer-admin{flex:0 0 auto;display:flex;align-items:center;gap:12px;padding:13px 14px;margin:0 0 12px;border-radius:14px;background:linear-gradient(135deg,var(--brand,#0b6e4f),var(--brand-2,#12b76a));color:#fff;text-decoration:none;font-weight:800;font-size:1rem;line-height:1.25;box-shadow:0 8px 20px -10px var(--brand,#0b6e4f)}',
    '.tamim-drawer-admin:hover{filter:brightness(1.07)}',
    '.tamim-drawer-admin small{display:block;font-size:.76rem;font-weight:600;opacity:.88}',
    '.tamim-drawer-admin .tamim-drawer-admin-icon{font-size:1.25rem;width:26px;text-align:center;flex:0 0 auto}',
    '@media(max-width:640px){.tamim-auth-btn{height:30px;padding:0 9px;font-size:.76rem}.tamim-auth-long{display:none}.tamim-auth-name{display:none}.tamim-auth-profile{padding:0 5px 0 3px}.tamim-auth-photo,.tamim-auth-initial{width:24px;height:24px}}'
  ].join('\n');

  var G_ICON = '<svg class="tamim-auth-g" width="17" height="17" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.7-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z"/></svg>';

  var wrap, btn, menu, auth = null, loading = null, currentUser = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var ADMIN_EMAIL = 'tamimtalukdar663@gmail.com';

  /* Admin Panel link at the top of the blog drawer, only for Tamim's own
     Gmail. Hidden for every other user and when logged out. */
  function renderAdminLink() {
    var drawer = document.querySelector('.cat-drawer');
    if (!drawer) return;
    var existing = drawer.querySelector('.tamim-drawer-admin');
    var isAdmin = !!(currentUser && currentUser.email &&
      String(currentUser.email).toLowerCase() === ADMIN_EMAIL);
    if (!isAdmin) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;
    var link = el('a', 'tamim-drawer-admin');
    link.href = /\/posts\//.test(window.location.pathname) ? '../admin.html' : 'admin.html';
    link.setAttribute('aria-label', 'Admin Panel');
    link.appendChild(el('span', 'tamim-drawer-admin-icon', '🛠️'));
    var text = el('span');
    text.appendChild(el('span', '', 'Admin Panel'));
    text.appendChild(el('small', '', 'শুধু তোমার জন্য, Tamim'));
    link.appendChild(text);
    var folders = drawer.querySelector('.folders');
    if (folders) drawer.insertBefore(link, folders);
    else drawer.appendChild(link);
  }

  function render() {
    renderAdminLink();
    if (!btn) return;
    btn.disabled = false;
    btn.innerHTML = '';
    menu.innerHTML = '';
    menu.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    if (!currentUser) {
      btn.className = 'tamim-auth-btn';
      btn.setAttribute('aria-label', 'Google দিয়ে Login');
      btn.removeAttribute('aria-haspopup');
      btn.innerHTML = G_ICON;
      var long = el('span', 'tamim-auth-long', 'Google দিয়ে ');
      btn.appendChild(long);
      btn.appendChild(el('span', '', 'Login'));
      return;
    }
    var name = currentUser.displayName || 'ব্যবহারকারী';
    btn.className = 'tamim-auth-btn tamim-auth-profile';
    btn.setAttribute('aria-label', name + ' — profile');
    btn.setAttribute('aria-haspopup', 'true');
    if (currentUser.photoURL) {
      var img = el('img', 'tamim-auth-photo');
      img.src = currentUser.photoURL;
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.onerror = function () { img.replaceWith(el('span', 'tamim-auth-initial', name.charAt(0).toUpperCase())); };
      btn.appendChild(img);
    } else {
      btn.appendChild(el('span', 'tamim-auth-initial', name.charAt(0).toUpperCase()));
    }
    btn.appendChild(el('span', 'tamim-auth-name', name));
    menu.appendChild(el('div', 'tamim-auth-menu-name', name));
    if (currentUser.email) menu.appendChild(el('div', 'tamim-auth-menu-email', currentUser.email));
    var out = el('button', 'tamim-auth-logout', 'Logout');
    out.type = 'button';
    out.addEventListener('click', function () {
      menu.hidden = true;
      if (auth) auth.signOut().catch(function () {});
    });
    menu.appendChild(out);
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function initAuth() {
    if (auth) return Promise.resolve(auth);
    if (loading) return loading;
    loading = loadScript(SDK + 'firebase-app-compat.js')
      .then(function () { return loadScript(SDK + 'firebase-auth-compat.js'); })
      .then(function () {
        if (!window.firebase.apps.length) window.firebase.initializeApp(CONFIG);
        auth = window.firebase.auth();
        auth.getRedirectResult().catch(function () {});
        auth.onAuthStateChanged(function (user) { currentUser = user; render(); });
        return auth;
      })
      .catch(function (e) { loading = null; throw e; });
    return loading;
  }

  function login() {
    btn.disabled = true;
    initAuth().then(function (a) {
      var provider = new window.firebase.auth.GoogleAuthProvider();
      return a.signInWithPopup(provider).catch(function (err) {
        var code = err && err.code;
        if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
          return a.signInWithRedirect(provider);
        }
        throw err;
      });
    }).catch(function () { render(); });
  }

  function mount() {
    var bar = document.querySelector('.menu-bar');
    if (!bar || bar.querySelector('.tamim-auth')) return;
    var style = el('style');
    style.id = 'tamim-auth-style';
    style.textContent = css;
    document.head.appendChild(style);
    wrap = el('div', 'tamim-auth');
    btn = el('button', 'tamim-auth-btn');
    btn.type = 'button';
    menu = el('div', 'tamim-auth-menu');
    menu.hidden = true;
    wrap.appendChild(btn);
    wrap.appendChild(menu);
    bar.appendChild(wrap);
    render();
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!currentUser) { login(); return; }
      menu.hidden = !menu.hidden;
      btn.setAttribute('aria-expanded', String(!menu.hidden));
    });
    document.addEventListener('click', function (e) {
      if (!menu.hidden && !wrap.contains(e.target)) {
        menu.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) {
        menu.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
        btn.focus();
      }
    });
    /* Load Firebase lazily after the page settles, so it never blocks reading. */
    var start = function () { initAuth().catch(function () {}); };
    if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 4000 });
    else setTimeout(start, 1200);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
