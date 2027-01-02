/* TAMIM 528 World — member post submission (post-approval-20261230 inline-photo-20261231)
   Logged-in member submits a post -> Firestore submissions/{id} status:pending.
   Tamim reviews in admin panel (📝 Post Approval) and approves to publish. */
(function () {
  'use strict';
  if (window.__tamimSubmitPostLoaded) return;
  window.__tamimSubmitPostLoaded = true;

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
  /* member-post-features-20270101 : স্বাস্থ্য + অন্যান্য category যোগ */
  var CATEGORIES = ['প্রযুক্তি টিপস', 'Excel টিপস', 'ব্যাংক', 'সরকারি সেবা', 'কাজের অভিজ্ঞতা',
    'প্রবাস জীবন', 'বাংলাদেশ', 'শিক্ষা', 'ইসলামি', 'ইসলামি গল্প', 'স্বাস্থ্য', 'গল্পের আসর', 'অন্যান্য'];
  var user = null, db = null, auth = null, coverDataUrl = '';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  function toast(msg) {
    var t = el('div', 'tsp-toast', msg);
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('tsp-show'); }, 20);
    setTimeout(function () { t.remove(); }, 5600);
  }

  var style = el('style');
  style.textContent = [
    '.tsp-toast{position:fixed;left:50%;bottom:84px;transform:translate(-50%,16px);z-index:1200;max-width:min(92vw,480px);padding:12px 18px;border-radius:14px;background:#0b6e4f;color:#fff;font-weight:700;font-size:.92rem;box-shadow:0 14px 36px rgba(0,0,0,.3);opacity:0;transition:.3s;text-align:center}',
    '.tsp-toast.tsp-show{opacity:1;transform:translate(-50%,0)}',
    '.tsp-overlay{position:fixed;inset:0;z-index:1100;background:rgba(4,20,14,.62);display:flex;align-items:flex-end;justify-content:center;padding:0}',
    '@media(min-width:640px){.tsp-overlay{align-items:center;padding:18px}}',
    '.tsp-panel{background:var(--surface,#fff);color:var(--ink,#17251f);width:min(640px,100%);max-height:92dvh;overflow:auto;border-radius:20px 20px 0 0;padding:20px;box-shadow:0 24px 60px rgba(0,0,0,.35)}',
    '@media(min-width:640px){.tsp-panel{border-radius:20px}}',
    '.tsp-panel h3{margin:0 0 4px;font-size:1.15rem}',
    /* post-form-closefix-20270101: visible top close button, sticky while scrolling the form */
    '.tsp-head{position:sticky;top:-20px;z-index:5;display:flex;align-items:flex-start;gap:12px;background:var(--surface,#fff);padding:14px 0 8px;margin:-14px 0 0}',
    '.tsp-head h3{flex:1;min-width:0;padding-top:8px}',
    '.tsp-close{flex:0 0 auto;width:44px;height:44px;border:1px solid rgba(255,255,255,.55);border-radius:50%;background:#dc2626;color:#fff;font-size:1.15rem;font-weight:800;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,.3)}',
    '.tsp-close:hover{background:#b91c1c}',
    '.tsp-sub{opacity:.78;font-size:.86rem;margin:0 0 14px;line-height:1.6}',
    '.tsp-panel label{display:block;font-weight:800;font-size:.85rem;margin:12px 0 6px}',
    '.tsp-panel input[type=text],.tsp-panel select,.tsp-panel textarea{width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid var(--line,#d7e3dc);border-radius:12px;background:transparent;color:inherit;font:inherit;font-size:.95rem}',
    '.tsp-panel textarea{min-height:180px;line-height:1.7;resize:vertical}',
    '.tsp-hint{font-size:.78rem;opacity:.72;margin-top:5px;line-height:1.55}',
    '.tsp-row{display:flex;gap:10px;margin-top:18px;flex-wrap:wrap}',
    '.tsp-btn{flex:1;min-width:140px;padding:13px;border:0;border-radius:13px;background:linear-gradient(135deg,#0b6e4f,#12b76a);color:#fff;font:inherit;font-weight:800;cursor:pointer}',
    '.tsp-btn[disabled]{opacity:.55;cursor:wait}',
    '.tsp-btn-ghost{background:transparent;color:inherit;border:1px solid var(--line,#d7e3dc)}',
    '.tsp-msg{margin-top:14px;padding:12px 14px;border-radius:12px;font-weight:700;line-height:1.6;display:none}',
    '.tsp-msg.ok{display:block;background:#e7f8ef;color:#065f46}',
    '.tsp-msg.err{display:block;background:#fdecec;color:#991b1b}',
    '.tsp-cover-prev{max-width:100%;border-radius:12px;margin-top:10px;display:none}',
    '.tsp-inline-btn{margin-top:10px;padding:11px 14px;border:1px solid var(--line,#d7e3dc);border-radius:12px;background:transparent;color:inherit;font:inherit;font-weight:800;cursor:pointer}',
    '.tsp-inline-strip{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}',
    '.tsp-inline-item{width:150px;border:1px solid var(--line,#d7e3dc);border-radius:12px;padding:8px}',
    '.tsp-inline-item img{width:100%;height:84px;object-fit:cover;border-radius:9px;display:block}',
    '.tsp-inline-item .tsp-tok{font-weight:800;font-size:.8rem;margin:6px 0 4px}',
    '.tsp-inline-item input[type=text]{padding:8px;font-size:.82rem}',
    '.tsp-inline-item button{margin-top:6px;width:100%;padding:8px;border:1px solid var(--line,#d7e3dc);border-radius:9px;background:transparent;color:inherit;font:inherit;font-size:.82rem;cursor:pointer}',
    '.tsp-drawer-btn{background:linear-gradient(135deg,#b45309,#f59e0b)!important;border:0;cursor:pointer;font:inherit}',
    '.tsp-menu-item{display:block;width:100%;text-align:left;margin:0 0 8px;padding:9px 12px;border:1px solid var(--line,#d7e3dc);border-radius:10px;background:transparent;color:inherit;font:inherit;font-size:.85rem;font-weight:700;cursor:pointer}'
  ].join('');
  document.head.appendChild(style);

  function ensureFirebase() {
    var chain = Promise.resolve();
    if (!window.firebase) chain = chain.then(function () { return loadScript(SDK + 'firebase-app-compat.js'); });
    return chain.then(function () {
      if (!window.firebase.auth) return loadScript(SDK + 'firebase-auth-compat.js');
    }).then(function () {
      if (!window.firebase.firestore) return loadScript(SDK + 'firebase-firestore-compat.js');
    }).then(function () {
      if (!window.firebase.apps.length) window.firebase.initializeApp(CONFIG);
      auth = window.firebase.auth();
      db = window.firebase.firestore();
      auth.onAuthStateChanged(function (u) { user = u; decorate(); });
    });
  }

  function openForm() {
    if (!user) {
      toast('✍️ Post পাঠাতে আগে Google দিয়ে Login করো।');
      var loginBtn = document.querySelector('.tamim-auth-login, [data-tamim-login]');
      if (loginBtn) loginBtn.click();
      return;
    }
    coverDataUrl = '';
    var old = document.querySelector('.tsp-overlay');
    if (old) old.remove();
    var overlay = el('div', 'tsp-overlay');
    var panel = el('div', 'tsp-panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    var head = el('div', 'tsp-head');
    head.appendChild(el('h3', null, '✍️ তোমার Post পাঠাও'));
    var closeBtn = el('button', 'tsp-close', '✕'); closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Form বন্ধ করুন');
    closeBtn.title = 'বন্ধ করুন';
    head.appendChild(closeBtn);
    panel.appendChild(head);
    panel.appendChild(el('p', 'tsp-sub',
      'লেখাটা সরাসরি publish হবে না — আগে Tamim review করবেন। Approve হলে তোমার নাম ও badge সহ blog-এ post হয়ে যাবে।'));

    panel.appendChild(el('label', null, 'Post-এর Title'));
    var title = el('input'); title.type = 'text'; title.maxLength = 140;
    title.placeholder = 'যেমন: প্রবাসে টাকা বাঁচানোর আমার অভিজ্ঞতা';
    panel.appendChild(title);

    panel.appendChild(el('label', null, 'Category'));
    var cat = el('select');
    CATEGORIES.forEach(function (c) {
      var o = el('option', null, c); o.value = c; cat.appendChild(o);
    });
    panel.appendChild(cat);

    panel.appendChild(el('label', null, 'Post-এর লেখা'));
    var body = el('textarea');
    body.placeholder = 'এখানে পুরো লেখাটা লেখো। খালি লাইন দিলে নতুন paragraph হবে। ## লিখলে ছোট শিরোনাম, - লিখলে list, **লেখা** লিখলে bold হবে।';
    panel.appendChild(body);
    panel.appendChild(el('div', 'tsp-hint', 'কমপক্ষে ২০০ অক্ষর লিখো, যাতে পাঠকের কাজে লাগে।'));

    /* inline-photo-20261231 : photos in the middle of the post */
    var inlineImages = [];
    var inlineBtn = el('button', 'tsp-inline-btn', '🖼️ মাঝখানে ছবি যোগ করো');
    inlineBtn.type = 'button';
    panel.appendChild(inlineBtn);
    var inlineFile = el('input'); inlineFile.type = 'file';
    inlineFile.accept = 'image/jpeg,image/png,image/webp'; inlineFile.multiple = true;
    inlineFile.style.display = 'none';
    panel.appendChild(inlineFile);
    panel.appendChild(el('div', 'tsp-hint',
      'যেখানে ছবি চাও লেখার সেখানে cursor রেখে বাটনে চাপ দাও। সর্বোচ্চ ৩টা ছবি। ছবি যোগ হলে লেখায় [[ছবি1]]-এর মতো লাইন বসবে — লাইনটা মুছে দিলে ছবিটা যাবে না।'));
    var inlineStrip = el('div', 'tsp-inline-strip');
    panel.appendChild(inlineStrip);

    function inlineNextToken() {
      var max = 0;
      inlineImages.forEach(function (it) { if (it.token > max) max = it.token; });
      var m, re = /\[\[ছবি(\d+)\]\]/g;
      while ((m = re.exec(body.value)) !== null) { if (+m[1] > max) max = +m[1]; }
      return max + 1;
    }
    function insertInlineToken(token) {
      var tok = '[[ছবি' + token + ']]';
      var start = (typeof body.selectionStart === 'number') ? body.selectionStart : body.value.length;
      var end = (typeof body.selectionEnd === 'number') ? body.selectionEnd : start;
      var before = body.value.slice(0, start), after = body.value.slice(end);
      var pre = before && !/\n\s*\n$/.test(before) ? '\n\n' : '';
      var post = after && !/^\s*\n/.test(after) ? '\n\n' : '\n';
      body.value = before + pre + tok + post + after;
      var pos = (before + pre + tok).length;
      body.focus();
      try { body.setSelectionRange(pos, pos); } catch (e) {}
    }
    function renderInlineStrip() {
      inlineStrip.innerHTML = '';
      inlineImages.slice().sort(function (a, b) { return a.token - b.token; }).forEach(function (it) {
        var box = el('div', 'tsp-inline-item');
        var img = el('img'); img.src = it.dataUrl; img.alt = 'ছবি ' + it.token;
        box.appendChild(img);
        box.appendChild(el('div', 'tsp-tok', '[[ছবি' + it.token + ']]'));
        var cap = el('input'); cap.type = 'text'; cap.maxLength = 160;
        cap.placeholder = 'caption (না দিলেও চলবে)'; cap.value = it.caption || '';
        cap.addEventListener('input', function () { it.caption = cap.value; });
        box.appendChild(cap);
        var rm = el('button', null, '✕ এই ছবি বাদ দাও'); rm.type = 'button';
        rm.addEventListener('click', function () {
          inlineImages = inlineImages.filter(function (x) { return x !== it; });
          body.value = body.value
            .replace(new RegExp('\n*\[\[ছবি' + it.token + '\]\]\n*', 'g'), '\n\n')
            .replace(/\n{3,}/g, '\n\n');
          renderInlineStrip();
        });
        box.appendChild(rm);
        inlineStrip.appendChild(box);
      });
    }
    function compressInline(file) {
      return new Promise(function (resolve, reject) {
        if (!/^image\/(jpeg|png|webp)$/.test(file.type || '')) {
          reject(new Error('শুধু JPG, PNG বা WebP ছবি দাও।')); return;
        }
        var img = new Image();
        var url = URL.createObjectURL(file);
        img.onload = function () {
          URL.revokeObjectURL(url);
          var maxW = 1000;
          function draw(width) {
            var scale = Math.min(1, width / img.width);
            var canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            var ctx = canvas.getContext('2d');
            ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            return canvas;
          }
          var canvas = draw(maxW), q = 0.75, dataUrl = canvas.toDataURL('image/jpeg', q);
          while (dataUrl.length > 200000 && q > 0.35) { q -= 0.1; dataUrl = canvas.toDataURL('image/jpeg', q); }
          while (dataUrl.length > 200000 && maxW > 500) {
            maxW = Math.round(maxW * 0.75); canvas = draw(maxW);
            dataUrl = canvas.toDataURL('image/jpeg', 0.68);
          }
          resolve(dataUrl);
        };
        img.onerror = function () {
          URL.revokeObjectURL(url);
          reject(new Error('ছবিটা পড়া যায়নি, অন্য ছবি দাও।'));
        };
        img.src = url;
      });
    }
    inlineBtn.addEventListener('click', function () { inlineFile.click(); });
    inlineFile.addEventListener('change', function () {
      var list = Array.prototype.slice.call(inlineFile.files || []);
      inlineFile.value = '';
      if (!list.length) return;
      if (inlineImages.length + list.length > 3) {
        msgBox.className = 'tsp-msg err';
        msgBox.textContent = '⚠️ মাঝখানে সর্বোচ্চ ৩টা ছবি দেওয়া যাবে। এখন ' + inlineImages.length + 'টা আছে।';
        return;
      }
      var chain = Promise.resolve();
      list.forEach(function (f) {
        chain = chain.then(function () { return compressInline(f); }).then(function (dataUrl) {
          var token = inlineNextToken();
          inlineImages.push({ token: token, dataUrl: dataUrl, caption: '' });
          insertInlineToken(token);
          renderInlineStrip();
        });
      });
      chain.then(function () {
        msgBox.className = 'tsp-msg ok';
        msgBox.textContent = '✅ ছবি যোগ হয়েছে — লেখায় [[ছবি…]] লাইনটা যেখানে আছে, post-এ ছবিটা সেখানেই দেখাবে।';
      }).catch(function (e) {
        msgBox.className = 'tsp-msg err';
        msgBox.textContent = '❌ ' + e.message;
      });
    });

    panel.appendChild(el('label', null, 'Cover ছবি (না দিলেও চলবে)'));
    var file = el('input'); file.type = 'file'; file.accept = 'image/jpeg,image/png,image/webp';
    panel.appendChild(file);
    var prev = el('img', 'tsp-cover-prev'); prev.alt = 'Cover preview';
    panel.appendChild(prev);
    panel.appendChild(el('div', 'tsp-hint', 'ছবি না দিলে Title দিয়ে সুন্দর cover বানিয়ে দেওয়া হবে।'));

    var msgBox = el('div', 'tsp-msg');
    panel.appendChild(msgBox);

    var row = el('div', 'tsp-row');
    var send = el('button', 'tsp-btn', '📨 Review-এর জন্য পাঠাও'); send.type = 'button';
    var cancel = el('button', 'tsp-btn tsp-btn-ghost', 'বাতিল'); cancel.type = 'button';
    row.appendChild(send); row.appendChild(cancel);
    panel.appendChild(row);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
    title.focus();

    function close() { overlay.remove(); }
    cancel.addEventListener('click', close);
    closeBtn.addEventListener('click', close);
    /* post-form-closefix-20270101: clicking outside the form (or Esc) must NOT close it,
       so typed text is never lost; only the top ✕, বাতিল, or a successful submit closes it */
    overlay.addEventListener('click', function (e) { e.stopPropagation(); });

    file.addEventListener('change', function () {
      coverDataUrl = ''; prev.style.display = 'none';
      var f = file.files && file.files[0];
      if (!f) return;
      var img = new Image();
      var url = URL.createObjectURL(f);
      img.onload = function () {
        var W = 1200, H = 630;
        var canvas = document.createElement('canvas');
        canvas.width = W; canvas.height = H;
        var ctx = canvas.getContext('2d');
        var scale = Math.max(W / img.width, H / img.height);
        var w = img.width * scale, h = img.height * scale;
        ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
        URL.revokeObjectURL(url);
        var q = 0.82, dataUrl = canvas.toDataURL('image/jpeg', q);
        while (dataUrl.length > 680000 && q > 0.35) {
          q -= 0.12; dataUrl = canvas.toDataURL('image/jpeg', q);
        }
        if (dataUrl.length > 720000) {
          msgBox.className = 'tsp-msg err';
          msgBox.textContent = '⚠️ ছবিটা অনেক বড়, cover ছাড়াই পাঠানো হবে।';
          return;
        }
        coverDataUrl = dataUrl;
        prev.src = dataUrl; prev.style.display = 'block';
      };
      img.onerror = function () {
        msgBox.className = 'tsp-msg err';
        msgBox.textContent = '❌ ছবিটা পড়া যায়নি, অন্য ছবি দাও বা cover ছাড়া পাঠাও।';
      };
      img.src = url;
    });

    send.addEventListener('click', function () {
      var t = title.value.trim(), b = body.value.trim();
      if (t.length < 8) {
        msgBox.className = 'tsp-msg err';
        msgBox.textContent = '⚠️ Title আরেকটু বড় করে লেখো (কমপক্ষে ৮ অক্ষর)।';
        title.focus(); return;
      }
      if (b.length < 200) {
        msgBox.className = 'tsp-msg err';
        msgBox.textContent = '⚠️ লেখাটা আরেকটু বড় করো (কমপক্ষে ২০০ অক্ষর, এখন ' + b.length + ' অক্ষর)।';
        body.focus(); return;
      }
      var usedInline = inlineImages.filter(function (it) {
        return b.indexOf('[[ছবি' + it.token + ']]') >= 0;
      });
      var tokenRe = /\[\[ছবি(\d+)\]\]/g, tm, missingToken = 0;
      while ((tm = tokenRe.exec(b)) !== null) {
        if (!usedInline.some(function (it) { return it.token === +tm[1]; })) missingToken = +tm[1];
      }
      if (missingToken) {
        msgBox.className = 'tsp-msg err';
        msgBox.textContent = '⚠️ লেখায় [[ছবি' + missingToken + ']] আছে, কিন্তু ওই ছবিটা যোগ করা হয়নি। ছবিটা যোগ করো অথবা লাইনটা মুছে দাও।';
        body.focus(); return;
      }
      var totalSize = (coverDataUrl || '').length + b.length + t.length +
        usedInline.reduce(function (sum, it) { return sum + it.dataUrl.length + (it.caption || '').length; }, 0);
      if (totalSize > 900000) {
        msgBox.className = 'tsp-msg err';
        msgBox.textContent = '⚠️ ছবিগুলো মিলিয়ে post-টা অনেক বড় হয়ে গেছে। একটা ছবি বাদ দাও অথবা ছোট ছবি দাও, তারপর আবার পাঠাও।';
        return;
      }
      if (b.length > 30000) {
        msgBox.className = 'tsp-msg err';
        msgBox.textContent = '⚠️ লেখাটা অনেক বড় (সর্বোচ্চ ৩০,০০০ অক্ষর)।';
        return;
      }
      send.disabled = true;
      send.textContent = '⏳ পাঠানো হচ্ছে…';
      msgBox.className = 'tsp-msg'; msgBox.textContent = '';
      var u = (auth && auth.currentUser) || user;
      var badgePromise = db.collection('badges').doc(u.uid).get()
        .then(function (doc) { return doc.exists ? doc.data() : null; })
        .catch(function () { return null; });
      badgePromise.then(function (special) {
        var isAdmin = u.email && String(u.email).toLowerCase() === ADMIN_EMAIL;
        var badge = isAdmin ? { emoji: '👑', label: 'Admin', color: '#e11d48' }
          : (special && special.label ? special : { emoji: '⭐', label: 'Member', color: '#e8930c' });
        return db.collection('submissions').add({
          uid: u.uid,
          name: u.displayName || 'Member',
          email: u.email || '',
          photo: u.photoURL || '',
          badge: badge,
          title: t,
          category: cat.value,
          body: b,
          coverDataUrl: coverDataUrl || '',
          inlineImages: usedInline.map(function (it) {
            return { token: it.token, dataUrl: it.dataUrl, caption: String(it.caption || '').trim() };
          }),
          status: 'pending',
          createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
        });
      }).then(function () {
        msgBox.className = 'tsp-msg ok';
        msgBox.textContent = '✅ তোমার post review-এর জন্য পাঠানো হয়েছে! Tamim approve করলেই তোমার নাম ও badge সহ blog-এ publish হয়ে যাবে। ধন্যবাদ ❤️';
        send.textContent = '✅ পাঠানো হয়েছে';
        toast('✅ Post review-এর জন্য পাঠানো হয়েছে');
        setTimeout(close, 3400);
      }).catch(function (e) {
        send.disabled = false;
        send.textContent = '📨 Review-এর জন্য পাঠাও';
        msgBox.className = 'tsp-msg err';
        msgBox.textContent = '❌ পাঠানো যায়নি' + (e && e.code ? ' (' + e.code + ')' : '') +
          ' — ইন্টারনেট দেখে আবার চেষ্টা করো। লেখাটা হারায়নি, এই form-এই আছে।';
      });
    });
  }

  function decorate() {
    /* Blog drawer footer button */
    var foot = document.querySelector('.cat-drawer-foot');
    if (foot && !foot.querySelector('.tsp-drawer-btn')) {
      var b = el('button', 'tsp-drawer-btn');
      b.type = 'button';
      b.innerHTML = '<span style="font-size:1.15rem;line-height:1">✍️</span><span>Post পাঠাও</span>';
      b.style.cssText = 'flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:9px 4px;border-radius:12px;color:#fff;font-size:.72rem;font-weight:700;line-height:1.1';
      b.addEventListener('click', openForm);
      foot.appendChild(b);
    }
    /* Profile menu item (blog + post pages) */
    var menu = document.querySelector('.tamim-auth-menu');
    if (menu && user && !menu.querySelector('.tsp-menu-item')) {
      var item = el('button', 'tsp-menu-item', '✍️ Post পাঠাও');
      item.type = 'button';
      item.addEventListener('click', openForm);
      var logout = menu.querySelector('.tamim-auth-logout');
      if (logout) menu.insertBefore(item, logout); else menu.appendChild(item);
    }
  }

  ensureFirebase().then(function () {
    decorate();
    var tries = 0;
    var iv = setInterval(function () {
      decorate();
      if (++tries > 40) clearInterval(iv);
    }, 500);
    var wrap = document.querySelector('.tamim-auth');
    if (wrap) new MutationObserver(decorate).observe(wrap, { childList: true, subtree: true });
  }).catch(function (e) { console.warn('[submit-post]', e); });

  window.__tamimOpenSubmitPost = openForm;
})();
