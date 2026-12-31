/* TAMIM 528 World — Google login, profile display only (google-login-20261230)
   Firebase Auth (free Spark). No gating, no Firestore, no extra data collection.
   Drawer Admin Panel link for Tamim's own Gmail only (drawer-admin-20261230).
   Login popup only, same page, no redirect (auth-popup-20261230).
   Logout asks first with a polite please-stay modal (logout-confirm-20261230).
   Top bar shows avatar + badge icon only, no name/label (topbar-badge-icon-20261230). */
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
    '.tamim-auth-profile{padding:0 7px 0 4px;gap:5px}',
    '.tamim-auth-photo{width:27px;height:27px;border-radius:50%;object-fit:cover;flex:0 0 auto;display:block}',
    '.tamim-auth-initial{width:27px;height:27px;border-radius:50%;flex:0 0 auto;display:flex;align-items:center;justify-content:center;background:var(--brand,#0b6e4f);color:#fff;font-size:.85rem;font-weight:800}',
    '.tamim-auth-name{max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.tamim-auth-menu{position:absolute;top:calc(100% + 8px);right:0;z-index:999;min-width:210px;max-width:min(280px,86vw);padding:14px;border-radius:14px;border:1px solid var(--line,#d7e3dc);background:var(--surface,#fff);color:var(--ink,#17251f);box-shadow:0 14px 36px rgba(0,0,0,.22)}',
    '.tamim-auth-menu[hidden]{display:none}',
    '.tamim-auth-menu-name{font-weight:800;font-size:.95rem;overflow-wrap:anywhere}',
    '.tamim-auth-menu-email{font-size:.8rem;opacity:.75;margin:3px 0 12px;overflow-wrap:anywhere}',
    '.tamim-auth-toast{position:fixed;left:50%;bottom:84px;transform:translate(-50%,16px);z-index:1200;max-width:90vw;padding:11px 18px;border-radius:999px;background:#17251f;color:#fff;font-size:.88rem;font-weight:700;opacity:0;transition:.25s;pointer-events:none;text-align:center;box-shadow:0 10px 28px rgba(0,0,0,.3)}',
    '.tamim-auth-toast.tamim-auth-show{opacity:1;transform:translate(-50%,0)}',
    '.tamim-auth-logout{width:100%;height:36px;border:0;border-radius:999px;background:var(--brand,#0b6e4f);color:#fff;font:inherit;font-size:.85rem;font-weight:800;cursor:pointer}',
    '.tamim-logout-backdrop{position:fixed;inset:0;z-index:1300;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(10,25,19,.55);backdrop-filter:blur(3px);opacity:0;transition:opacity .22s}',
    '.tamim-logout-backdrop.tamim-logout-show{opacity:1}',
    '.tamim-logout-card{width:min(400px,100%);max-height:calc(100dvh - 36px);overflow:auto;padding:26px 24px 22px;border-radius:22px;border:1px solid var(--line,#d7e3dc);background:var(--surface,#fff);color:var(--ink,#17251f);text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.35);transform:translateY(14px) scale(.97);transition:transform .22s}',
    '.tamim-logout-show .tamim-logout-card{transform:none}',
    '.tamim-logout-emoji{font-size:2.6rem;line-height:1;margin-bottom:10px}',
    '.tamim-logout-title{font-size:1.28rem;font-weight:900;line-height:1.35;margin:0 0 10px}',
    '.tamim-logout-text{font-size:.94rem;line-height:1.75;opacity:.88;margin:0 0 14px}',
    '.tamim-logout-benefits{display:flex;flex-wrap:wrap;gap:7px;justify-content:center;margin:0 0 20px;padding:0;list-style:none}',
    '.tamim-logout-benefits li{padding:5px 11px;border-radius:999px;border:1px solid var(--line,#d7e3dc);font-size:.8rem;font-weight:700}',
    '.tamim-logout-stay{width:100%;min-height:48px;border:0;border-radius:999px;background:linear-gradient(135deg,var(--brand,#0b6e4f),var(--brand-2,#12b76a));color:#fff;font:inherit;font-size:1rem;font-weight:900;cursor:pointer;box-shadow:0 10px 24px -10px var(--brand,#0b6e4f)}',
    '.tamim-logout-stay:hover{filter:brightness(1.07)}',
    '.tamim-logout-yes{width:100%;min-height:42px;margin-top:10px;border:0;border-radius:999px;background:transparent;color:inherit;opacity:.62;font:inherit;font-size:.88rem;font-weight:700;cursor:pointer}',
    '.tamim-logout-yes:hover{opacity:.9;text-decoration:underline}',
    '.tamim-logout-card button:focus-visible{outline:3px solid var(--brand-2,#12b76a);outline-offset:2px}',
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

  /* Logout confirmation (logout-confirm-20261230): a polite please-stay
     request first — signOut only after the explicit "হ্যাঁ, Logout করো".
     Esc / backdrop / "না, থাকছি" all mean stay. */
  var logoutOpen = false;
  function confirmLogout() {
    if (logoutOpen) return;
    logoutOpen = true;
    var name = (currentUser && currentUser.displayName) || '';
    var backdrop = el('div', 'tamim-logout-backdrop');
    var card = el('div', 'tamim-logout-card');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-label', 'Logout confirmation');
    card.appendChild(el('div', 'tamim-logout-emoji', '🥺'));
    card.appendChild(el('h2', 'tamim-logout-title', 'সত্যিই চলে যাবেন?'));
    card.appendChild(el('p', 'tamim-logout-text',
      (name ? name + ', ' : '') +
      'খুব বিনীতভাবে অনুরোধ করছি — দয়া করে Logout করবেন না, আমাদের সঙ্গেই থাকুন। ' +
      'আপনি Login থাকলেই TAMIM 528 World-এর সব সুবিধা পাবেন:'));
    var benefits = el('ul', 'tamim-logout-benefits');
    ['💬 Comment ও Reply', '❤️ Like', '🔖 প্রিয় post', '📖 পড়া post-এর history']
      .forEach(function (b) { benefits.appendChild(el('li', '', b)); });
    card.appendChild(benefits);
    var stay = el('button', 'tamim-logout-stay', 'না, থাকছি ❤️');
    stay.type = 'button';
    var yes = el('button', 'tamim-logout-yes', 'হ্যাঁ, Logout করো');
    yes.type = 'button';
    card.appendChild(stay);
    card.appendChild(yes);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    requestAnimationFrame(function () { backdrop.classList.add('tamim-logout-show'); });
    stay.focus();
    function close() {
      logoutOpen = false;
      backdrop.classList.remove('tamim-logout-show');
      setTimeout(function () { backdrop.remove(); }, 230);
      document.removeEventListener('keydown', onKey, true);
      if (btn) btn.focus();
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      if (e.key === 'Tab') {
        var first = stay, last = yes;
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', onKey, true);
    backdrop.addEventListener('click', function (e) { if (e.target === backdrop) close(); });
    stay.addEventListener('click', function () {
      close();
      toast('❤️ ধন্যবাদ, আমাদের সঙ্গে থাকার জন্য!');
    });
    yes.addEventListener('click', function () {
      close();
      if (!auth) return;
      auth.signOut().then(function () {
        toast('Logout হয়েছে, আবার আসবেন আশা করি 🌿');
      }).catch(function () {
        toast('❌ Logout হয়নি — আবার চেষ্টা করুন।');
      });
    });
  }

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
    link.href = /\/posts\//.test(window.location.pathname) ? '../admin' : 'admin';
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
    /* top bar: avatar only here; member.js adds badge icon. Name+badge label live in dropdown. */
    menu.appendChild(el('div', 'tamim-auth-menu-name', name));
    if (currentUser.email) menu.appendChild(el('div', 'tamim-auth-menu-email', currentUser.email));
    var out = el('button', 'tamim-auth-logout', 'Logout');
    out.type = 'button';
    out.addEventListener('click', function () {
      menu.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      confirmLogout();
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

  var loggingIn = false;
  function toast(msg) {
    var t = el('div', 'tamim-auth-toast', msg);
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('tamim-auth-show'); }, 20);
    setTimeout(function () { t.remove(); }, 5200);
  }
  function loginError(err) {
    var code = err && err.code;
    if (code === 'auth/popup-blocked') {
      toast('⚠️ Login popup খুলতে পারেনি — browser-এ popup allow করে আবার Login চাপো।');
    } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      toast('Login বাতিল হয়েছে — আবার চেষ্টা করতে Login চাপো।');
    } else if (code === 'auth/network-request-failed') {
      toast('❌ ইন্টারনেট সমস্যা — connection দেখে আবার Login চাপো।');
    } else {
      toast('❌ Login হয়নি — আবার Login চাপো।');
    }
  }
  /* Popup only: Google login opens in a popup over this same page and the
     user stays here after login — never a redirect away, no reload, scroll
     position preserved. If the popup is blocked/closed we say so in
     Bengali and the user simply taps Login again. */
  function login() {
    if (loggingIn || currentUser) return;
    loggingIn = true;
    btn.disabled = true;
    var scrollX = window.scrollX, scrollY = window.scrollY;
    function restoreScroll() { window.scrollTo(scrollX, scrollY); }
    function popup(a) {
      var provider = new window.firebase.auth.GoogleAuthProvider();
      return a.signInWithPopup(provider);
    }
    var attempt = auth ? popup(auth) : initAuth().then(popup);
    /* login-fix-20261231: never leave button disabled if popup promise hangs after close */
    var safety = setTimeout(function () {
      if (loggingIn) { loggingIn = false; render(); }
    }, 90000);
    attempt.then(function (result) {
      clearTimeout(safety);
      loggingIn = false;
      currentUser = (result && result.user) || currentUser;
      render();
      restoreScroll();
      toast('✅ Login হয়েছে' + (currentUser && currentUser.displayName ? ', স্বাগতম ' + currentUser.displayName : '') + '!');
    }).catch(function (err) {
      clearTimeout(safety);
      loggingIn = false;
      render();
      restoreScroll();
      loginError(err);
    });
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
    /* Load Firebase right away (async, never blocks reading) so it is ready
       before the Login click — the popup must open from the click itself,
       otherwise mobile browsers may block it. */
    initAuth().catch(function () {});
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
