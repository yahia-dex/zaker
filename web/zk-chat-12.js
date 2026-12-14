/* ============================================================
   ذاكر — شات الطلاب + زيكا (14 ديسمبر 2026)
   Loaded after the main app script. It owns the #/chat routes and
   renders into the same #app shell, with the same tokens and fonts.
   ============================================================ */
(function () {
  'use strict';

  var IC = {
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12.5c0 3.6-3.6 6.5-8 6.5a9.6 9.6 0 0 1-2.6-.35L5 20.5l1-3.1A6.6 6.6 0 0 1 4 12.5C4 8.9 7.6 6 12 6s8 2.9 8 6.5z"/></svg>',
    group: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="9" r="3.2"/><path d="M3.5 19c.6-2.7 2.8-4.3 5.5-4.3s4.9 1.6 5.5 4.3"/><circle cx="17" cy="10" r="2.4"/><path d="M16 14.6c2.3.2 3.9 1.6 4.4 4"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    img: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="15" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3.5H7.5A2 2 0 0 0 5.5 5.5v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8z"/><path d="M14 3.5V8h4"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l16-7-7 16-2.4-6.6z"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>'
  };

  var ZK_BADGE = '/zika/head-128.webp';
  var ZK_POSE = '/zika/pose-192.webp';
  var ZK_ST = { idle: 'pose-idle', think: 'pose-think', answer: 'pose-answer', happy: 'pose-happy', idea: 'pose-idea' };
  function zkPose(st, size) { return '/zika/' + (ZK_ST[st] || ZK_ST.idle) + '-' + (size || 192) + '.webp'; }
  function zkAv(st, w) { w = w || 26; return '<img class="zkav zk-st-' + st + '" src="' + zkPose(st, 96) + '" alt="" width="' + w + '" height="' + w + '">'; }
  var S = {
    me: null, code: '', username: '', threads: [], unread: {}, blocked: [],
    cur: '', msgs: [], lastId: 0, members: [], thread: null,
    zika: [], zikaBusy: 0, zikaState: 'idle', pending: null, sending: 0
  };
  var pollGen = 0, renderLock = 0;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function getJSON(u) { return fetch(u, { credentials: 'same-origin' }).then(function (r) { return r.json().catch(function () { return {}; }); }); }
  function postJSON(u, b) {
    return fetch(u, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b || {}) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d._code = r.status; return d; }); });
  }
  function initials(n) {
    var t = String(n || '').trim().replace(/^@+/, '');
    if (!t) return '؟';
    var p = t.split(/\s+/);
    if (p.length === 1) return t.replace(/[^A-Za-z0-9\u0621-\u064A]/g, '').slice(0, 2).toUpperCase();
    return (p[0][0] || '') + (p[1] ? p[1][0] : '');
  }
  function avHue(u) {
    var s = String(u || '?'), h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
    return h;
  }
  function avBox(u, ver, name, cls) {
    var k = cls ? ' ' + cls : '';
    if (ver) return '<img class="cz-avt' + k + '" src="/api/av?u=' + encodeURIComponent(String(u || '').toLowerCase()) + '&v=' + ver + '" alt="" loading="lazy" decoding="async">';
    return '<span class="cz-avt ini' + k + '" style="--h:' + avHue(u || name) + '">' + esc(initials(name || u)) + '</span>';
  }
  function avOther(t) {
    var me = S.me && S.me.id;
    return ((t && t.members) || []).filter(function (m) { return m.id !== me; })[0] || {};
  }
  function cropSquare(file) {
    return new Promise(function (res, rej) {
      if (!/^image\//.test(file.type || '')) return rej(new Error('type'));
      if (file.size > 12 * 1024 * 1024) return rej(new Error('big'));
      createImageBitmap(file).then(function (bmp) {
        var s = Math.min(bmp.width, bmp.height);
        var sx = (bmp.width - s) / 2, sy = (bmp.height - s) / 2;
        var sides = [512, 384, 288], qs = [0.86, 0.72, 0.6, 0.48], si = 0;
        var attempt = function () {
          var side = sides[si];
          var cv = document.createElement('canvas'); cv.width = cv.height = side;
          cv.getContext('2d').drawImage(bmp, sx, sy, s, s, 0, 0, side, side);
          var qi = 0;
          var enc = function () {
            cv.toBlob(function (b) {
              if (!b) return rej(new Error('encode'));
              if (b.size <= 200 * 1024 || qi >= qs.length - 1) {
                if (b.size > 200 * 1024 && si < sides.length - 1) { si++; return attempt(); }
                var fr = new FileReader();
                fr.onload = function () { res({ d: String(fr.result), size: b.size }); };
                fr.readAsDataURL(b);
              } else { qi++; enc(); }
            }, 'image/webp', qs[qi]);
          };
          enc();
        };
        attempt();
      }).catch(rej);
    });
  }
  function pickAvatar() {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    inp.setAttribute('capture', 'user');
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      toast('بنظبط الصورة…');
      cropSquare(f).then(function (out) {
        return postJSON('/api/av/set', { d: out.d });
      }).then(function (d) {
        if (d && d.ok) { toast('الصورة اتغيرت'); return loadList().then(drawList); }
        toast((d && d.message) || 'مش عارفين نحفظ الصورة.');
      }).catch(function (e) {
        toast(e && e.message === 'big' ? 'الصورة كبيرة جداً.' : 'مش عارفين نقرا الصورة دي، جرّب غيرها.');
      });
    };
    inp.click();
  }
  function sheetAvatar() {
    var ver = (S.me && S.me.av) || 0;
    sheet('<h2>الصورة الشخصية</h2><div class="sub">بتظهر لصحابك في الشات والمجموعات.</div>' +
      '<div class="cz-avprev" id="prev">' + avBox(S.username, ver, S.name || S.username, 'big') + '</div>' +
      '<button class="go" id="pick">' + (ver ? 'غيّر الصورة' : 'اختار صورة') + '</button>' +
      (ver ? '<button class="go danger" id="rm" style="background:var(--card);color:var(--pen);border:1px solid var(--line)">شيل الصورة</button>' : '') +
      '<button class="cancel">إغلاق</button>', function (w, close) {
      $('#pick', w).onclick = function () { close(); pickAvatar(); };
      if ($('#rm', w)) $('#rm', w).onclick = function () {
        postJSON('/api/av/del', {}).then(function () { close(); return loadList().then(drawList); }).catch(function () { close(); });
      };
    });
  }
  function timeOf(ts) {
    if (!ts) return '';
    var d = new Date(ts * 1000);
    return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' }).format(d);
  }
  function dayOf(ts) {
    if (!ts) return '';
    var d = new Date(ts * 1000), now = new Date();
    var same = function (a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); };
    if (same(d, now)) return 'النهاردة';
    var y = new Date(now.getTime() - 86400000);
    if (same(d, y)) return 'امبارح';
    return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' }).format(d);
  }
  function showAt(t) { return String(t || '').charAt(0) === '@' ? '\u200E' + t : t; }
  function sizeOf(n) {
    n = n || 0;
    if (n < 1024) return n + ' بايت';
    if (n < 1048576) return Math.round(n / 1024) + ' كيلو';
    return (n / 1048576).toFixed(1) + ' ميجا';
  }
  function root() { return document.getElementById('czroot'); }
  function setNav(tab) {
    $$('#nav a').forEach(function (a) { a.classList.toggle('on', a.dataset.t === tab); });
    document.getElementById('nav').hidden = false;
  }
  function mount(html) {
    var app = document.getElementById('app');
    renderLock = 1;
    app.innerHTML = '<div class="cz scr" id="czroot">' + html + '</div>';
    setTimeout(function () { renderLock = 0; }, 60);
    setNav('chat');
    fabSync();
    return root();
  }

  /* ---------- the floating companion ---------- */
  function fabMount() {
    if (document.getElementById('czfab')) return;
    var b = document.createElement('button');
    b.id = 'czfab'; b.className = 'cz-fab'; b.type = 'button';
    b.setAttribute('aria-label', 'زيكا — افتح المساعد');
    b.innerHTML = '<img src="/zika/head-256.webp" alt="" width="54" height="54">';
    b.onclick = function () { location.hash = '#/zika'; };
    document.body.appendChild(b);
  }
  /* keep the companion above the composer, and clear of the last message */
  function fabFit() {
    var b = document.getElementById('czfab');
    if (!b) return;
    var th = document.getElementById('czthread');
    if (!th || !b.classList.contains('on')) {
      b.style.bottom = ''; b.style.left = ''; b.style.right = '';
      b._bottom = b._right = null;
      return;
    }
    var vw = window.innerWidth || document.documentElement.clientWidth;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var form = document.getElementById('czform');
    var fr = form ? form.getBoundingClientRect() : null;
    var bh = b.offsetHeight || 54;
    var above = fr ? Math.max(0, Math.round(vh - fr.top)) : 0;
    var bottom = above + 12;
    if (b._bottom !== bottom) { b.style.bottom = bottom + 'px'; b._bottom = bottom; }
    var tr = th.getBoundingClientRect();
    var gap = Math.round(vw - tr.right);
    var outside = vw >= 1024 && gap >= bh + 20;
    var right = outside ? gap - bh - 14 : 14;
    if (b._right !== right) { b.style.left = 'auto'; b.style.right = right + 'px'; b._right = right; }
    /* on phones the circle floats over the thread, so the thread ends above it */
    var pad = outside ? '' : (bottom + bh + 20) + 'px';
    if (th.style.paddingBottom !== pad) th.style.paddingBottom = pad;
  }
  function fabSync() {
    var h = decodeURIComponent(location.hash || '');
    var inChat = h.indexOf('#/chat') === 0;
    var onZika = h.indexOf('#/zika') === 0;
    var b = document.getElementById('czfab');
    if (!inChat) { if (b) { b.classList.remove('on'); b.classList.remove('tuck'); fabFit(); } return; }
    fabMount();
    b = document.getElementById('czfab');
    if (!b) return;
    b.classList.toggle('on', !onZika);
    var th = document.getElementById('czthread');
    b.classList.toggle('in-thread', !!th);
    if (!th) b.classList.remove('tuck');
    fabFit();
    if (!b._wired) {
      b._wired = 1;
      var tmr = 0;
      window.addEventListener('scroll', function () {
        if (!b.classList.contains('on')) return;
        b.classList.add('tuck');
        clearTimeout(tmr);
        tmr = setTimeout(function () { b.classList.remove('tuck'); }, 620);
      }, { passive: true, capture: true });
      window.addEventListener('resize', function () { fabFit(); }, { passive: true });
    }
  }

  /* ---------- routing ---------- */
  function route() {
    var h = decodeURIComponent(location.hash || '');
    if (h.indexOf('#/chat') !== 0) { stopPoll(); fabSync(); return; }
    var rest = h.replace(/^#\/chat\/?/, '');
    var p = rest.split('/').filter(Boolean);
    if (p[0] === 't' && p[1]) return openThread(p[1]);
    if (p[0] === 'zika') return openZika();
    return openList();
  }
  function ensure() {
    if ((location.hash || '').indexOf('#/chat') !== 0) return;
    if (root() || renderLock) return;
    route();
  }
  window.addEventListener('hashchange', function () { setTimeout(route, 0); fabSync(); });
  setInterval(function () { ensure(); fabSync(); }, 350);

  /* ---------- list ---------- */
  function openList() {
    S.cur = ''; S.msgs = []; S.thread = null;
    mount('<div class="cz-top"><h1>الشات</h1><button class="cz-ico" id="cznew" aria-label="محادثة جديدة">' + IC.plus + '</button></div>' +
      '<div id="czlist" class="cz-body"><div class="cz-empty">بنحمّل المحادثات…</div></div>');
    $('#cznew').onclick = sheetNew;
    loadList().then(function () { startPoll(); });
  }
  var listTries = 0;
  function loadList() {
    return getJSON('/api/chat/list').then(function (d) {
      if (!d || d.error === 'unauthorized') {
        if (listTries++ < 2) return new Promise(function (r) { setTimeout(r, 1200); }).then(loadList);
        needLogin(); return;
      }
      listTries = 0;
      S.me = d.me; S.code = d.me.code; S.username = d.me.username || ''; S.threads = d.threads || []; S.unread = {}; S.blocked = d.blocked || [];
      S.threads.forEach(function (t) { if (t.unread) S.unread[t.id] = t.unread; });
      if (!S.cur) drawList();
      else { S.unread = S.unread; }
    }).catch(function () {
      var l = $('#czlist'); if (l) l.innerHTML = '<div class="cz-empty">النت مش وصل. اسحب وحدّث الصفحة.</div>';
    });
  }
  function drawList() {
    var l = $('#czlist'); if (!l) return;
    var rows = S.threads.map(function (t) {
      var un = S.unread[t.id] || 0;
      var o = avOther(t);
      var av = t.kind === 'room' ? avBox('', 0, 'ساحة', 'room') : t.kind === 'group' ? avBox('', 0, t.title, 'grp') : avBox(o.h || '', o.av || 0, o.h || o.name || t.title, '');
      return '<li><button class="cz-row" data-th="' + esc(t.id) + '">' + av +
        '<span class="m"><b>' + esc(showAt(t.title)) + '</b><span>' + esc(plain(t.last) || 'لسه مفيش رسايل') + '</span></span>' +
        '<span class="r">' + (t.lastAt ? '<time>' + esc(timeOf(t.lastAt)) + '</time>' : '') +
        (un ? '<span class="cz-dot">' + (un > 9 ? '9+' : un) + '</span>' : '') + '</span></button></li>';
    }).join('');
    l.innerHTML = (!S.username ? '<button class="cz-zika" id="czmust" style="border-color:var(--gold)"><span class="emb">' + IC.chat + '</span>' +
      '<span class="t"><b>اختار اسم المستخدم</b><span>محتاجه قبل ما تبعت لحد أو تعمل مجموعة</span></span></button>' : '') +
      '<button class="cz-zika" id="czzika"><img class="zkav" src="' + ZK_BADGE + '" alt="زيكا" width="42" height="42">' +
      '<span class="t"><b>زيكا</b><span>مساعدك في المنهج · اسأل عن أي درس أو سؤال</span></span></button>' +
      '<div class="cz-acts"><button id="czgrp">' + IC.group + 'مجموعة جديدة</button><button id="czadd">' + IC.chat + 'أضف زميل</button></div>' +
      '<div class="cz-code">' + avBox(S.username, (S.me && S.me.av) || 0, S.username || S.name, 'me-av') +
      '<span class="grow"><span class="k">' + (S.username ? 'اسم المستخدم بتاعك · صحابك بيضيفوك بيه' : 'لسه مفيش اسم مستخدم') + '</span><br><b id="czcode"' + (S.username ? ' dir="ltr"' : '') + '>' + (S.username ? '@' + esc(S.username) : 'اختار اسمك') + '</b></span>' +
      '<button class="cz-copy" id="czcopy">' + (S.username ? 'غيّر' : 'اختار') + '</button></div>' +
      (S.threads.length ? '<ul class="cz-list">' + rows + '</ul>' :
        '<div class="cz-wel"><img class="cz-welart" src="' + ZK_POSE + '" alt="زيكا" width="190">' +
        '<h2>أهلاً بيك في الشات</h2>' +
        '<p>زيكا معاك على طول، وأصحابك كمان. ابدأ مجموعة، أو ابعت اسم المستخدم بتاعك لصاحبك وهو يضيفك.</p>' +
        '</div>');
    if ($('#czmust')) $('#czmust').onclick = function () { sheetUname(); };
    $('#czzika').onclick = function () { location.hash = '#/chat/zika'; };
    $('#czgrp').onclick = function () { if (!S.username) return sheetUname(); sheetGroup(); };
    $('#czadd').onclick = function () { if (!S.username) return sheetUname(); sheetAdd(); };
    $('#czcopy').onclick = function () { sheetUname(); };
    if ($('#welgrp')) $('#welgrp').onclick = function () { if (!S.username) return sheetUname(); sheetGroup(); };
    if ($('#weladd')) $('#weladd').onclick = function () { if (!S.username) return sheetUname(); sheetAdd(); };
    var mav = $('.cz-code .me-av');
    if (mav) { mav.style.cursor = 'pointer'; mav.onclick = function () { sheetAvatar(); }; }
    $$('.cz-row').forEach(function (b) { b.onclick = function () { location.hash = '#/chat/t/' + b.dataset.th; }; });
  }
  function copy(t) {
    try {
      if (navigator.clipboard) navigator.clipboard.writeText(t);
      else { var i = document.createElement('textarea'); i.value = t; document.body.appendChild(i); i.select(); document.execCommand('copy'); i.remove(); }
      var b = $('#czcopy'); if (b) { b.textContent = 'اتنسخ'; setTimeout(function () { b.textContent = 'انسخ'; }, 1600); }
    } catch (e) {}
  }
  function needLogin() {
    mount('<div class="cz-top"><h1>الشات</h1></div><div class="cz-body">' +
      '<div class="cz-empty"><b>ادخل حسابك الأول</b>الشات بين الطلاب محتاج حساب على ذاكر، عشان اسمك وتقدمك يفضلوا معاك.</div>' +
      '<div style="padding:0 18px"><a class="btn gold block" href="#/me" style="text-decoration:none">الدخول أو عمل حساب</a></div></div>');
  }

  /* ---------- sheets ---------- */
  function sheet(html, onMount) {
    var w = document.createElement('div');
    w.className = 'cz-sheet';
    w.innerHTML = '<div class="p">' + html + '</div>';
    document.body.appendChild(w);
    var close = function () { w.remove(); };
    w.addEventListener('click', function (e) { if (e.target === w) close(); });
    var c = $('.cancel', w); if (c) c.onclick = close;
    if (onMount) onMount(w, close);
    return { el: w, close: close };
  }
  function sheetNew() {
    sheet('<h2>ابعت لحد</h2><div class="sub">اختار: مجموعة جديدة، ولا تضيف زميل بكوده.</div>' +
      '<button class="go" id="s1">مجموعة جديدة</button><button class="go" id="s2" style="background:var(--card);color:var(--ink);border:1px solid var(--line)">أضف زميل بكوده</button><button class="cancel">إلغاء</button>',
      function (w, close) {
        $('#s1', w).onclick = function () { close(); sheetGroup(); };
        $('#s2', w).onclick = function () { close(); sheetAdd(); };
      });
  }
  function sheetAdd() {
    sheet('<h2>أضف زميل</h2><div class="sub">اكتب اسم المستخدم بتاع صاحبك زي ما هو (مثال: adam_x). الاسم ده هو اللي بيديه للناس، ومفيش إيميلات ظاهرة لحد.</div>' +
      '<input id="cd" placeholder="adam_x" autocapitalize="none" autocomplete="off" spellcheck="false">' +
      '<div class="err" id="er"></div><button class="go" id="ok">ابدأ محادثة</button><button class="cancel">إلغاء</button>',
      function (w, close) {
        var inp = $('#cd', w); inp.focus();
        var go = function () {
          var v = inp.value.trim(); if (!v) return;
          $('#ok', w).disabled = true;
          postJSON('/api/chat/thread', { kind: 'dm', user: v }).then(function (d) {
            if (d && d.id) { close(); location.hash = '#/chat/t/' + d.id; }
            else { $('#er', w).textContent = (d && d.message) || 'مش لاقي الكود ده.'; $('#ok', w).disabled = false; }
          }).catch(function () { $('#er', w).textContent = 'النت قطع، جرّب تاني.'; $('#ok', w).disabled = false; });
        };
        $('#ok', w).onclick = go;
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
      });
  }
  function sheetUname() {
    var has = S.username || '';
    sheet('<h2>' + (has ? 'غيّر اسم المستخدم' : 'اختار اسم المستخدم') + '</h2>' +
      '<div class="sub">الاسم ده هو اللي صحابك بيدوروا بيه عليك في ذاكر. حروف إنجليزي وأرقام و _ ، من ٣ لـ ٢٠ حرف، ويبدأ بحرف. مفيش إيميلات بتظهر لحد.</div>' +
      '<input id="un" placeholder="adam_x" autocapitalize="none" autocomplete="off" spellcheck="false" value="' + (has ? '@' + esc(has) : '') + '">' +
      '<div class="err" id="er">' + (has ? 'تقدر تغيّره مرة كل ٣٠ يوم.' : '') + '</div>' +
      '<button class="go" id="ok">حفظ</button><button class="cancel">إلغاء</button>',
      function (w, close) {
        var inp = $('#un', w), er = $('#er', w), ok = $('#ok', w), t = 0;
        if (!has) inp.focus();
        var check = function () {
          var v = inp.value.trim().replace(/^@+/, '');
          if (v.length < 3) { er.style.color = 'var(--soft)'; er.textContent = ''; return; }
          getJSON('/api/username/check?u=' + encodeURIComponent(v)).then(function (d) {
            if (!d || !d.ok) { er.style.color = 'var(--pen)'; er.textContent = (d && d.reason) || 'الاسم مش مناسب.'; ok.disabled = true; return; }
            if (d.available) { er.style.color = 'var(--ok)'; er.textContent = 'الاسم متاح.'; ok.disabled = false; }
            else { er.style.color = 'var(--pen)'; er.textContent = d.reason || 'الاسم مأخوذ.'; ok.disabled = true; }
          }).catch(function () {});
        };
        inp.addEventListener('input', function () { clearTimeout(t); ok.disabled = false; t = setTimeout(check, 450); });
        ok.onclick = function () {
          var v = inp.value.trim().replace(/^@+/, '');
          if (!v) return;
          ok.disabled = true;
          postJSON('/api/chat/username', { username: v }).then(function (d) {
            if (d && d.ok) {
              S.username = d.username; close();
              if (location.hash.indexOf('#/chat') === 0) route(); else loadList();
              toast('اسم المستخدم: @' + d.username);
            } else {
              er.style.color = 'var(--pen)';
              er.textContent = (d && d.message) || 'مش عارف أحفظ الاسم.';
              ok.disabled = false;
            }
          }).catch(function () { er.textContent = 'النت قطع، جرّب تاني.'; ok.disabled = false; });
        };
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') ok.click(); });
      });
  }
  function sheetGroup() {
    sheet('<h2>مجموعة جديدة</h2><div class="sub">سمّي المجموعة، وحط أسماء المستخدمين بتاعة اللي عايز تضيفهم (بينهم فاصلة أو مسافة).</div>' +
      '<label>اسم المجموعة</label><input id="nm" placeholder="مثال: فيزياء تالتة ثانوي" maxlength="60">' +
      '<label>أسماء المستخدمين</label><textarea id="mb" rows="3" placeholder="adam_x, nour_phy" autocapitalize="none" spellcheck="false"></textarea>' +
      '<div class="err" id="er"></div><button class="go" id="ok">اعمل المجموعة</button><button class="cancel">إلغاء</button>',
      function (w, close) {
        $('#ok', w).onclick = function () {
          var title = $('#nm', w).value.trim();
          var codes = $('#mb', w).value.split(/[\s,،]+/).filter(Boolean);
          if (title.length < 2) { $('#er', w).textContent = 'اكتب اسم للمجموعة.'; return; }
          if (!codes.length) { $('#er', w).textContent = 'حط اسم مستخدم واحد على الأقل.'; return; }
          $('#ok', w).disabled = true;
          postJSON('/api/chat/thread', { kind: 'group', title: title, members: codes }).then(function (d) {
            if (d && d.id) { close(); location.hash = '#/chat/t/' + d.id; }
            else { $('#er', w).textContent = (d && d.message) || 'معرفتش أعمل المجموعة.'; $('#ok', w).disabled = false; }
          }).catch(function () { $('#er', w).textContent = 'النت قطع، جرّب تاني.'; $('#ok', w).disabled = false; });
        };
      });
  }
  function sheetThreadMenu() {
    var t = S.thread || {};
    var isAdmin = (S.members.filter(function (m) { return m.id === S.me.id; })[0] || {}).role === 'admin';
    var other = (S.members.filter(function (m) { return m.id !== S.me.id; })[0] || {});
    var html = '<h2>' + esc(t.kind === 'group' ? 'إدارة المجموعة' : t.kind === 'room' ? 'ساحة ذاكر' : 'المحادثة') + '</h2><div class="sub">' +
      esc(t.kind === 'group' ? 'انت الأدمن، تقدر تضيف ناس أو تسيب المجموعة.' : t.kind === 'room' ? 'ساحة عامة لكل طلبة ذاكر، مفتوحة على طول ومش ممكن حد يسيبها. بلّغ عن أي رسالة مش مناسبة.' : 'تقدر تحظر الطالب لو الكلام مش مناسب.') + '</div>';
    if (t.kind === 'group') html += '<div class="cz-mlist">' + S.members.map(function (m) {
      return '<div class="r">' + avBox(m.h || '', m.av || 0, m.h || m.name, 'sm') + '<b' + (m.h ? ' dir="ltr"' : '') + '>' + esc(m.h ? '@' + m.h : m.name) + '</b>' +
        (m.role === 'admin' ? '<i>أدمن</i>' : '') + '</div>';
    }).join('') + '</div>';
    if (t.kind === 'group' && isAdmin) html += '<button class="go" id="addm">أضف أعضاء</button>';
    if (t.kind === 'dm' && other.id) html += '<button class="go danger" id="blk" style="background:var(--card);color:var(--pen);border:1px solid var(--line)">احظر ' + esc(other.name || 'الطالب') + '</button>';
    if (t.kind === 'room' && S.me && S.me.mod) html += '<div class="cz-modh">إشراف الساحة</div><div class="cz-mlist cz-modl">' + (S.msgs || []).slice(-12).reverse().map(function (m) {
      return '<div class="r"><b>' + esc((m.n || 'طالب') + ': ' + String(m.b || (m.f ? 'ملف' : '')).slice(0, 26)) + '</b><button class="cz-mdel" data-mid="' + m.id + '">امسح</button></div>';
    }).join('') + '</div>';
    if (t.kind !== 'room') html += '<button class="go danger" id="leave" style="background:var(--card);color:var(--pen);border:1px solid var(--line)">' + (t.kind === 'group' ? 'اسيب المجموعة' : 'امسح المحادثة من عندي') + '</button>';
    html += '<button class="cancel">إغلاق</button>';
    sheet(html, function (w, close) {
      if ($('#addm', w)) $('#addm', w).onclick = function () {
        close();
        sheet('<h2>أضف أعضاء</h2><div class="sub">أسماء المستخدمين اللي عايز تضيفهم.</div><textarea id="mb" rows="2" placeholder="adam_x"></textarea><div class="err" id="er"></div><button class="go" id="ok">ضيف</button><button class="cancel">إلغاء</button>', function (w2, c2) {
          $('#ok', w2).onclick = function () {
            var codes = $('#mb', w2).value.split(/[\s,،]+/).filter(Boolean);
            postJSON('/api/chat/members', { thread: S.cur, add: codes }).then(function (d) {
              if (d && d.ok) { c2(); toast('اتضافوا ' + (d.added || 0)); openThread(S.cur); }
              else $('#er', w2).textContent = (d && d.message) || 'مش عارف أضيف.';
            });
          };
        });
      };
      if ($('#blk', w)) $('#blk', w).onclick = function () {
        postJSON('/api/chat/block', { user: other.id }).then(function () { close(); toast('اتحظر'); location.hash = '#/chat'; });
      };
      $$('.cz-mdel', w).forEach(function (btn) {
        btn.onclick = function () {
          var mid = parseInt(btn.dataset.mid, 10);
          sheet('<h2>مسح الرسالة</h2><div class="sub">هتتمسح من الساحة للكل، ومش هينفع ترجع. السجل بيسجّل إنك اللي مسحتها.</div><button class="go danger" id="delok">امسح الرسالة</button><button class="cancel">إلغاء</button>', function (w2, c2) {
            $('#delok', w2).onclick = function () {
              $('#delok', w2).disabled = true;
              postJSON('/api/chat/room-del', { mid: mid }).then(function (d) {
                if (d && d.ok) { c2(); close(); toast('اتمسحت'); openThread(S.cur); }
                else { $('#delok', w2).disabled = false; c2(); toast((d && d.message) || 'مش عارف أمسح.'); }
              });
            };
          });
        };
      });
      $('#leave', w).onclick = function () {
        postJSON('/api/chat/leave', { thread: S.cur }).then(function () { close(); location.hash = '#/chat'; });
      };
    });
  }
  function sheetMsg(m) {
    sheet('<h2>الرسالة</h2><div class="sub">' + esc(String(m.b || '').slice(0, 120)) + '</div>' +
      '<button class="go danger" id="rep" style="background:var(--card);color:var(--pen);border:1px solid var(--line)">بلّغ عن الرسالة</button>' +
      '<button class="go danger" id="blk" style="background:var(--card);color:var(--pen);border:1px solid var(--line)">احظر ' + esc(m.n) + '</button>' +
      '<button class="cancel">إغلاق</button>', function (w, close) {
      $('#rep', w).onclick = function () {
        postJSON('/api/chat/report', { msg: m.id, reason: 'بلاغ من الطالب' }).then(function (d) {
          close(); toast(d && d.ok ? 'وصلنا البلاغ، شكرًا.' : 'معرفتش أبعت البلاغ.');
        });
      };
      $('#blk', w).onclick = function () {
        postJSON('/api/chat/block', { user: m.u }).then(function () { close(); toast('اتحظر'); route(); });
      };
    });
  }
  function toast(t) {
    var e = document.createElement('div');
    e.textContent = t;
    e.style.cssText = 'position:fixed;bottom:calc(var(--bar,64px) + 76px);left:50%;transform:translateX(-50%);background:var(--ink);color:var(--paper);padding:10px 16px;border-radius:12px;font-size:13.5px;z-index:60;max-width:80vw;text-align:center';
    document.body.appendChild(e);
    setTimeout(function () { e.remove(); }, 2200);
  }

  /* ---------- thread ---------- */
  function openThread(id) {
    S.cur = id; S.msgs = []; S.members = []; S.thread = null;
    mount('<div class="cz-gtop" id="czgtop"><div class="cz-gbar">' +
      '<button class="cz-gbtn" id="czback" aria-label="رجوع">' + IC.back + '</button>' +
      '<div class="cz-gmid"><div class="cz-gav" id="czhav"></div>' +
      '<div class="cz-gcap"><span class="cz-gchev" aria-hidden="true">' + IC.chev + '</span>' +
      '<span class="cz-gtxt"><b id="czttl">…</b><span class="cz-sub" id="cztsub"></span></span></div></div>' +
      '<button class="cz-gbtn" id="czmenu" aria-label="خيارات">' + IC.more + '</button></div></div>' +
      '<div class="cz-thread" id="czthread"><div class="cz-stream" id="czstream"><div class="cz-empty">بنفتح المحادثة…</div></div></div>' +
      '<form class="cz-form" id="czform"><div class="in"><button type="button" class="at" id="czimg" aria-label="صورة">' + IC.img + '</button>' +
      '<button type="button" class="at" id="czfile" aria-label="ملف">' + IC.file + '</button>' +
      '<textarea id="czin" rows="1" placeholder="اكتب رسالة…"></textarea>' +
      '<button type="submit" class="send" id="czsend" aria-label="ابعت">' + IC.send + '</button></div>' +
      '<input type="file" id="czpick" accept="image/*" hidden><input type="file" id="czpickf" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.txt" hidden></form>');
    var rt = document.getElementById('czroot'); if (rt) rt.classList.add('is-thread');
    $('#czback').onclick = function () { location.hash = '#/chat'; };
    $('#czmenu').onclick = sheetThreadMenu;
    wireComposer();
    loadThread(id).then(function () { roomCover(); startPoll(); });
  }
  function roomCover() {
    var t = $('#czthread'); if (!t) return;
    if (!S.thread || S.thread.kind !== 'room') return;
    if (t.querySelector('.cz-cover')) return;
    var d = document.createElement('div');
    d.className = 'cz-cover';
    d.innerHTML = '<img src="/room/cover-600.webp" srcset="/room/cover-600.webp 600w,/room/cover-1080.webp 1080w" ' +
      'sizes="(min-width:1024px) 760px, 100vw" width="1080" height="720" alt="ساحة ذاكر" decoding="async">' +
      '<span class="cz-covdim"></span>' +
      '<span class="cz-covtxt"><b>' + esc(S.thread.title || 'ساحة ذاكر') + '</b><span>المكان العام لكل طلبة المنصة</span></span>';
    t.insertBefore(d, t.firstChild);
  }
  function loadThread(id) {
    return getJSON('/api/chat/msgs?thread=' + encodeURIComponent(id)).then(function (d) {
      if (!d || d.error) {
        var t = $('#czstream');
        if (t) t.innerHTML = '<div class="cz-empty">المحادثة دي مش متاحة.</div>';
        return;
      }
      S.thread = d.thread; S.members = d.members || []; S.msgs = d.msgs || [];
      if (!S.me) S.me = { id: d.me };
      if (!S.username && d.myName) S.username = d.myName;
      S.lastId = Math.max(S.lastId, (S.msgs.length ? S.msgs[S.msgs.length - 1].id : 0));
      drawThread(true);
      markRead();
    });
  }
  function drawThread(scroll) {
    var t = $('#czthread'); var stream = $('#czstream');
    if (!t || !stream) return;
    var ttl = $('#czttl');
    if (ttl) {
      var other = S.members.filter(function (m) { return m.id !== S.me.id; })[0] || {};
      var title = S.thread ? (S.thread.kind === 'room' ? S.thread.title : S.thread.kind === 'group' ? S.thread.title : (other.h ? '@' + other.h : other.name)) : '';
      ttl.textContent = showAt(title) || 'محادثة';
      var sub = document.getElementById('cztsub');
      if (sub) sub.textContent = S.thread && S.thread.kind === 'room' ? 'ساحة عامة · الكل هنا' : S.thread && S.thread.kind === 'group' ? S.members.length + ' أعضاء' : '';
      var hav = document.getElementById('czhav');
      if (hav) {
        if (S.thread && S.thread.kind === 'group') hav.innerHTML = avBox('', 0, S.thread.title, 'grp');
        if (S.thread && S.thread.kind === 'room') hav.innerHTML = zkAv('idle', 30);
        else { var o2 = other; hav.innerHTML = avBox(o2.h || '', o2.av || 0, o2.h || o2.name || '', ''); }
      }
    }
    if (!S.msgs.length) {
      stream.innerHTML = '<div class="cz-empty"><b>' + esc(S.thread && S.thread.kind === 'group' ? 'المجموعة جاهزة' : 'ابعت أول رسالة') + '</b>' +
        (S.thread && S.thread.kind === 'group' ? 'قولوا إيه اللي عايزين تراجعوه النهاردة، ولو حبيت اكتب «زيكا» في آخر الرسالة وهو يرد عليكم.' : 'اسأل عن درس، ابعت صورة سؤال، أو ابعت ملف.') + '</div>';
      return;
    }
    var me = S.me && S.me.id;
    var html = S.msgs.length >= 40 ? '<button class="cz-more" id="czolder">حمّل رسايل أقدم</button>' : '';
    if (S.zikaPending) html += '<div class="cz-airow">' + zkAv('think') + '<div class="cz-think">زيكا بيفكر…</div></div>';
    var lastDay = '';
    var lastZk = null;
    for (var zi = S.msgs.length - 1; zi >= 0; zi--) { if (S.msgs[zi].u === 'zika') { lastZk = S.msgs[zi]; break; } }
    S.msgs.forEach(function (m) { m.live = (lastZk && m === lastZk && S.zikaAnim) ? 1 : 0; });
    S.msgs.forEach(function (m) {
      var d = dayOf(m.at);
      if (d !== lastDay) { html += '<div class="cz-day"><span>' + esc(d) + '</span></div>'; lastDay = d; }
      if (m.k === 'sys') { html += '<div class="cz-sys">' + esc(m.b) + '</div>'; return; }
      html += bubble(m, me);
    });
    stream.innerHTML = html;
    $$('img[data-fade]', t).forEach(function (im) {
      if (im.complete) im.classList.add('in');
      else im.addEventListener('load', function () { im.classList.add('in'); }, { once: true });
    });
    $$('.cz-bub[data-mid]', t).forEach(function (b) {
      b.onclick = function () {
        var m = S.msgs.filter(function (x) { return String(x.id) === b.dataset.mid; })[0];
        if (m && m.u !== me) sheetMsg(m);
      };
    });
    var older = $('#czolder', t);
    if (older) older.onclick = function () {
      var first = S.msgs[0].id, h = t.scrollHeight;
      older.disabled = true; older.textContent = 'بنحمّل…';
      getJSON('/api/chat/msgs?thread=' + encodeURIComponent(S.cur) + '&before=' + first).then(function (d) {
        var got = (d && d.msgs) || [];
        if (got.length) { S.msgs = got.concat(S.msgs); drawThread(false); var t2 = $('#czthread'); if (t2) { if (t2.scrollHeight > t2.clientHeight + 4) t2.scrollTop = t2.scrollHeight - h; else window.scrollTo(0, t2.scrollHeight - h); } }
        else { older.textContent = 'مفيش أقدم'; }
      }).catch(function () { older.disabled = false; older.textContent = 'حمّل رسايل أقدم'; });
    };
    if (scroll) setTimeout(function () { t.lastElementChild && t.lastElementChild.scrollIntoView({ block: 'end' }); if (t.scrollHeight > t.clientHeight + 4) t.scrollTop = t.scrollHeight; else window.scrollTo(0, document.body.scrollHeight); }, 40);
  }
  function plain(t) {
    return String(t || '')
      .replace(/\*\*/g, '')
      .replace(/\*([^*\n]{1,40})\*/g, '$1')
      .replace(/^\s*#{1,6}\s*/gm, '')
      .replace(/\\\(|\\\)|\\\[|\\\]/g, '')
      .replace(/`/g, '');
  }
  function bubble(m, me) {
    var mine = m.u === me;
    var cls = 'cz-msg' + (mine ? ' me' : '') + (m.k === 'ai' ? ' ai' : '') + (m.tmp ? ' tmp' : '');
    var body = '';
    if (m.f) {
      if (m.k === 'image') body += '<img src="' + (m.local || ('/api/chat/file?id=' + encodeURIComponent(m.f.id))) + '" alt="' + esc(m.f.name || 'صورة') + '" loading="lazy" data-fade="1">';
      else body += '<a class="cz-f" href="/api/chat/file?id=' + encodeURIComponent(m.f.id) + '" target="_blank" rel="noopener" download="' + esc(m.f.name || 'file') + '">' + IC.file +
        '<span><b>' + esc(m.f.name || 'ملف') + '</b><span>' + esc(sizeOf(m.f.size)) + '</span></span></a>';
    }
    if (m.b) body += (body ? '<div style="height:6px"></div>' : '') + esc(m.k === 'ai' ? plain(m.b) : m.b);
    if (m.k === 'ai') {
      return '<div class="cz-airow">' + zkAv(m.live ? 'answer' : 'idle') +
        '<div class="cz-msg ai"><span class="who">زيكا <i class="cz-tag">ذكاء اصطناعي</i></span>' +
        '<div class="cz-bub">' + body + '</div><span class="tm">' + esc(timeOf(m.at)) + '</span></div></div>';
    }
    var label = m.h ? '@' + m.h : m.n;
    var who = (!mine && S.thread && (S.thread.kind === 'group' || S.thread.kind === 'room')) ? '<span class="who"' + (m.h ? ' dir="ltr"' : '') + '>' + avBox(m.h || '', m.av || 0, m.h || m.n || label, 'xs') + esc(label) + '</span>' : '';
    return '<div class="' + cls + '">' + who + '<div class="cz-bub" data-mid="' + m.id + '">' + body + '</div><span class="tm">' + esc(timeOf(m.at)) + '</span></div>';
  }
  function markRead() {
    if (!S.cur || !S.msgs.length) return;
    var last = S.msgs[S.msgs.length - 1].id;
    postJSON('/api/chat/read', { thread: S.cur, upto: last });
    S.unread[S.cur] = 0;
  }

  /* ---------- composer ---------- */
  function wireComposer() {
    var ta = $('#czin'), form = $('#czform');
    if (!ta) return;
    ta.addEventListener('input', function () {
      ta.style.height = 'auto';
      ta.style.height = Math.min(120, ta.scrollHeight) + 'px';
    });
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && window.innerWidth > 720) { e.preventDefault(); send(); }
    });
    form.onsubmit = function (e) { e.preventDefault(); send(); };
    $('#czimg').onclick = function () { $('#czpick').click(); };
    $('#czfile').onclick = function () { $('#czpickf').click(); };
    $('#czpick').onchange = function (e) { pickFile(e.target.files[0], true); };
    $('#czpickf').onchange = function (e) { pickFile(e.target.files[0], false); };
  }
  function pickFile(f, isImg) {
    if (!f) return;
    if (f.size > 12 * 1024 * 1024) { toast('الملف كبير أوي.'); return; }
    if (isImg) {
      compress(f, function (dataUrl) { S.pending = { name: f.name || 'صورة.jpg', mime: 'image/jpeg', data: dataUrl }; drawAtt(); });
    } else {
      var r = new FileReader();
      r.onload = function () { S.pending = { name: f.name, mime: f.type || 'application/octet-stream', data: String(r.result) }; drawAtt(); };
      r.readAsDataURL(f);
    }
  }
  function compress(f, cb) {
    var url = URL.createObjectURL(f), im = new Image();
    im.onload = function () {
      var max = 1400, w = im.width, h = im.height;
      if (Math.max(w, h) > max) { var k = max / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k); }
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(im, 0, 0, w, h);
      var out = c.toDataURL('image/jpeg', 0.82);
      URL.revokeObjectURL(url);
      cb(out);
    };
    im.onerror = function () { URL.revokeObjectURL(url); toast('الصورة مش مقروءة.'); };
    im.src = url;
  }
  function drawAtt() {
    var f = $('#czform'); if (!f) return;
    var old = $('#czatt'); if (old) old.remove();
    if (!S.pending) return;
    var d = document.createElement('div');
    d.className = 'cz-att'; d.id = 'czatt';
    d.innerHTML = (S.pending.mime.indexOf('image/') === 0 ? '<img src="' + S.pending.data + '" alt="">' : IC.file) +
      '<span>' + esc(S.pending.name) + '</span><button type="button" class="x" id="czattx">شيل</button>';
    f.insertBefore(d, f.firstChild);
    $('#czattx').onclick = function () { S.pending = null; drawAtt(); };
  }
  function send() {
    if (!S.cur || S.sending) return;
    var ta = $('#czin'), text = (ta.value || '').trim();
    if (!text && !S.pending) return;
    var payload = { thread: S.cur, body: text };
    if (S.pending) payload.file = { name: S.pending.name, mime: S.pending.mime, data: S.pending.data };
    S.sending = 1;
    var sb = $('#czsend'); if (sb) sb.disabled = true;
    var mine = { id: 'tmp' + Date.now(), t: S.cur, u: S.me.id, n: S.me.name, b: text, k: S.pending ? (S.pending.mime.indexOf('image/') === 0 ? 'image' : 'file') : 'text', at: Math.floor(Date.now() / 1000), f: S.pending ? { id: '', name: S.pending.name, mime: S.pending.mime, size: 0 } : null, tmp: 1 };
    if (S.pending && mine.k === 'image') mine.local = S.pending.data;
    S.msgs.push(mine); drawThread(true);
    ta.value = ''; ta.style.height = 'auto';
    var hadPending = S.pending; S.pending = null; drawAtt();
    if (/زيكا|@zika/.test(String(payload.body || ''))) { S.zikaPending = 1; setTimeout(function () { if (S.zikaPending) { S.zikaPending = 0; if (S.cur) drawThread(false); } }, 30000); }
    postJSON('/api/chat/send', payload).then(function (d) {
      S.sending = 0; if (sb) sb.disabled = false;
      if (d && d.msg) {
        S.msgs = S.msgs.filter(function (m) { return !m.tmp; });
        S.msgs.push(d.msg);
        S.lastId = Math.max(S.lastId, d.msg.id);
        drawThread(true);
      } else {
        S.msgs = S.msgs.filter(function (m) { return !m.tmp; });
        S.pending = hadPending; drawAtt(); drawThread(false);
        toast((d && d.message) || 'الرسالة مبعتتش، جرّب تاني.');
      }
    }).catch(function () {
      S.sending = 0; if (sb) sb.disabled = false;
      S.msgs = S.msgs.filter(function (m) { return !m.tmp; });
      S.pending = hadPending; drawAtt(); drawThread(false);
      toast('النت قطع، جرّب تاني.');
    });
  }
  function bubbleLocal(m) { return bubble(m, S.me && S.me.id); }

  /* ---------- polling ---------- */
  function stopPoll() { pollGen++; }
  function startPoll() {
    stopPoll();
    var gen = pollGen;
    (function loop() {
      if (gen !== pollGen) return;
      var tid = S.cur;
      var q = '/api/chat/poll?after=' + S.lastId + '&wait=' + (tid ? 9000 : 12000) + (tid ? '&thread=' + encodeURIComponent(tid) : '');
      getJSON(q).then(function (d) {
        if (gen !== pollGen) return;
        if (d && d.error === 'unauthorized') { needLogin(); return; }
        if (d && d.unread) S.unread = d.unread;
        var got = (d && d.msgs) || [];
        var fresh = 0;
        got.forEach(function (m) {
          S.lastId = Math.max(S.lastId, m.id);
          if (tid && m.t === tid) {
            if (!S.msgs.some(function (x) { return x.id === m.id; })) {
              S.msgs.push(m); fresh++;
              if (m.u === 'zika') { S.zikaPending = 0; S.zikaAnim = 1; setTimeout(function () { S.zikaAnim = 0; if (S.cur) drawThread(false); }, 1600); }
            }
          } else if (!tid) fresh++;
        });
        if (fresh && tid) { drawThread(true); markRead(); }
        if (fresh && !tid) { loadList(); }
        setTimeout(loop, 60);
      }).catch(function () { setTimeout(function () { if (gen === pollGen) loop(); }, 3000); });
    })();
  }

  /* ---------- زيكا ---------- */
  function zikaLoad() {
    try { S.zika = JSON.parse(localStorage.getItem('zk.zika.v1') || '[]') || []; } catch (e) { S.zika = []; }
    if (!S.zika.length) S.zika = [{ role: 'assistant', content: 'أنا زيكا، مساعدك في ذاكر. اسألني عن أي درس، أو ابعتلي صورة سؤال، وأنا أشرحلك الفكرة خطوة بخطوة.' }];
  }
  function zikaSave() { try { localStorage.setItem('zk.zika.v1', JSON.stringify(S.zika.slice(-40))); } catch (e) {} }
  function openZika() {
    stopPoll();
    S.cur = '';
    zikaLoad();
    mount('<div class="cz-top"><button class="cz-back" id="czback" aria-label="رجوع">' + IC.back + '</button>' +
      '<img class="zkav zkh" src="' + ZK_BADGE + '" alt="" width="34" height="34">' +
      '<span style="flex:1;min-width:0"><h1 id="czttl">زيكا</h1><span class="cz-sub">ذكاء اصطناعي</span></span></div>' +
      '<div class="cz-zikabody" id="czzbody"></div>' +
      '<form class="cz-form" id="czzform"><div class="in"><textarea id="czzin" rows="1" placeholder="اسأل زيكا…"></textarea>' +
      '<button type="submit" class="send" id="czzsend" aria-label="ابعت">' + IC.send + '</button></div></form>');
    $('#czback').onclick = function () { location.hash = '#/chat'; };
    var ta = $('#czzin');
    ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; });
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && window.innerWidth > 720) { e.preventDefault(); zikaSend(); } });
    $('#czzform').onsubmit = function (e) { e.preventDefault(); zikaSend(); };
    drawZika(true);
  }
  var ZK_FIRST = ['اشرحلي درس صعب', 'امتحني ٣ أسئلة', 'اعمللي خطة الليلة', 'ليه إجابتي غلط؟'];
  var ZK_NEXT = [['امتحني على ده', 'اشرح أبسط', 'مثال تاني'], ['خطوة أولى أصغر', 'أشهر غلطة في الدرس ده', 'امتحني ٣ أسئلة'], ['اشرح بمثال من الحياة', 'قارنلي بينهم', 'خطة مراجعة سريعة']];
  function drawZika(scroll) {
    var b = $('#czzbody'); if (!b) return;
    var turns = S.zika.filter(function (m) { return m.role === 'assistant'; }).length;
    var chips = turns <= 1 ? ZK_FIRST : ZK_NEXT[Math.min(ZK_NEXT.length - 1, turns - 2)];
    var html = '<div class="cz-chips">' + chips.map(function (t, i) {
      return '<button data-chip="' + i + '">' + t + '</button>';
    }).join('') + '</div>';
    var onlyIntro = S.zika.length <= 1;
    if (onlyIntro) {
      html += '<div class="cz-hero"><img id="czzpose" class="zkp zk-st-' + (S.zikaBusy ? 'think' : (S.zikaState || 'idle')) + '" src="' + zkPose(S.zikaBusy ? 'think' : (S.zikaState || 'idle'), 384) + '" alt="زيكا" width="132" height="158">' +
        '<b>أنا زيكا</b><span>مساعدك في ذاكر. بشرحلك الدرس، بحل معاك السؤال اللي قدامك، وبعمللك خطة مذاكرة صغيرة. مش إجابة رسمية من الوزارة.</span></div>';
    }
    S.zika.forEach(function (m) {
      var mine = m.role === 'user';
      if (mine) {
        html += '<div class="cz-msg me"><div class="cz-bub">' + esc(m.content) + '</div></div>';
      } else {
        html += '<div class="cz-airow">' + zkAv('idle') +
          '<div class="cz-msg ai"><span class="who">زيكا <i class="cz-tag">ذكاء اصطناعي</i></span>' +
          '<div class="cz-bub">' + esc(plain(m.content)) + '</div></div></div>';
      }
    });
    if (S.zikaBusy) html += '<div class="cz-airow">' + zkAv('think') + '<div class="cz-think">زيكا بيفكر…</div></div>';
    b.innerHTML = html;
    var firstMap = ['اشرحلي الدرس اللي أنا واقف عنده بطريقة بسيطة', 'امتحني ٣ أسئلة قصيرة على اللي ذاكرته', 'اعمللي خطة مذاكرة لليلة النهاردة', 'اشرحلي أشهر غلطة في الدرس ده وإزاي أتجنبها'];
    var nextMap = [['امتحني على اللي شرحته دلوقتي ب٣ أسئلة', 'اشرحه أبسط من كده، كأني أول مرة أسمع عنه', 'هاتلي مثال تاني مختلف'],
      ['قول لي أصغر خطوة أبدأ بيها دلوقتي', 'إيه أشهر غلطة الطلبة بتغلطها في الدرس ده؟', 'امتحني ٣ أسئلة على اللي فوق'],
      ['اشرح بمثال من الحياة اليومية', 'قارنلي بينهم في جدول صغير', 'اعمللي خطة مراجعة سريعة للدرس ده']];
    $$('[data-chip]', b).forEach(function (btn) {
      btn.onclick = function () {
        var t = turns <= 1 ? firstMap[+btn.dataset.chip] : nextMap[Math.min(nextMap.length - 1, turns - 2)][+btn.dataset.chip];
        var ta = $('#czzin'); ta.value = t || chips[+btn.dataset.chip]; zikaSend();
      };
    });
    if (scroll) setTimeout(function () { window.scrollTo(0, document.body.scrollHeight); }, 30);
  }
  function zikaSend() {
    if (S.zikaBusy) return;
    var ta = $('#czzin'), t = (ta.value || '').trim();
    if (!t) return;
    ta.value = ''; ta.style.height = 'auto';
    S.zika.push({ role: 'user', content: t });
    S.zikaBusy = 1; S.zikaState = 'think'; drawZika(true); zikaSave();
    var msgs = S.zika.filter(function (m) { return m.role === 'user' || m.role === 'assistant'; }).slice(-8)
      .map(function (m) { return { role: m.role, content: m.content }; });
    var qid = '';
    try { qid = sessionStorage.getItem('zk.zika.qid') || ''; } catch (e) {}
    var done = 0;
    var guard = setTimeout(function () {
      if (done) return;
      done = 1; S.zikaBusy = 0; S.zikaState = 'happy';
      S.zika.push({ role: 'assistant', content: 'زيكا بطّأ شوية، جرّب تبعت تاني.' });
      drawZika(true); zikaSave();
    }, 30000);
    postJSON('/api/zika', { msgs: msgs, qid: qid }).then(function (d) {
      if (done) return; done = 1; clearTimeout(guard);
      S.zikaBusy = 0;
      if (d && d.reply) S.zika.push({ role: 'assistant', content: d.reply });
      else S.zika.push({ role: 'assistant', content: (d && d.message) || 'مش قادر أرد دلوقتي، جرّب تاني بعد شوية.' });
      drawZika(true); zikaSave();
    }).catch(function () {
      if (done) return; done = 1; clearTimeout(guard);
      S.zikaBusy = 0; S.zikaState = 'think'; S.zika.push({ role: 'assistant', content: 'النت قطع، جرّب تاني.' }); drawZika(true); zikaSave();
    });
  }

  window.__zkChat = { route: route, S: S };
})();
