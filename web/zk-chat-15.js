/* ============================================================
   ذاكر — شات الطلاب + زيكا (14 ديسمبر 2026)
   Loaded after the main app script. It owns the #/chat routes and
   renders into the same #app shell, with the same tokens and fonts.
   ============================================================ */
(function () {
  'use strict';

  var IC = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.6-3.6"></path></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.3-3 7.7-7 9-4-1.3-7-4.7-7-9V6z"/><path d="M12 9v4"/><circle cx="12" cy="16.2" r=".7" fill="currentColor"/></svg>',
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
    cur: '', msgs: [], lastId: 0, members: [], thread: null, replyTo: null,
    zika: [], zikaBusy: 0, zikaState: 'idle', pending: null, sending: 0
  };
  var pollGen = 0, renderLock = 0;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function getJSON(u) { return fetch(u, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json().catch(function () { return {}; }); }); }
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
    return root();
  }

  /* ---------- routing ---------- */
  function route() {
    var h = decodeURIComponent(location.hash || '');
    if (h.indexOf('#/chat') !== 0) { stopPoll(); return; }
    var rest = h.replace(/^#\/chat\/?/, '');
    var p = rest.split('/').filter(Boolean);
    if (p[0] === 't' && p[1]) return openThread(p[1]);
    if (p[0] === 'u' && p[1]) return openProfile(decodeURIComponent(p[1]), p[2] || '');
    if (p[0] === 'mods') return openMods();
    if (p[0] === 'zika') return openZika();
    return openList();
  }
  function ensure() {
    if ((location.hash || '').indexOf('#/chat') !== 0) return;
    if (root() || renderLock) return;
    route();
  }
  window.addEventListener('hashchange', function () { setTimeout(route, 0); });
  function resync() { if (S.cur && S.msgs && S.msgs.length) loadThread(S.cur); }
  window.addEventListener('focus', resync);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) resync(); });
  setInterval(function () { ensure(); }, 350);

  /* ---------- list ---------- */
  function openList() {
    S.cur = ''; S.msgs = []; S.thread = null;
    var zkU = (window.ZKUSER ? window.ZKUSER() : null) || (function () { try { var d = JSON.parse(localStorage.getItem('zk2.v1') || '{}'); return d && d.user ? d.user : null; } catch (e) { return null; } })();
    if (!zkU) {
      var ctop = (window.ZKTOP ? window.ZKTOP() : '<div class="cz-top" style="padding-top:16px"><h1>الشات</h1></div>');
      mount(ctop + '<div class="hello"><h1>الشات</h1><small>كلّم الطلاب، واسأل، وتابع المحادثات</small></div><div class="cz-body" style="padding-top:6px"><div class="cz-empty">الشات محتاج حساب. سجّل أو ادخل عشان تكلّم الطلاب وتشوف المحادثات.</div><button class="btn gold block" id="czsign" style="margin:14px 18px;width:calc(100% - 36px)">سجّل أو ادخل</button><button class="skip" id="czback" style="display:block;margin:6px auto 0">رجوع للرئيسية</button></div>');
      var sb = document.getElementById('czsign'), bb = document.getElementById('czback');
      var acx = document.getElementById('acc'); if (acx) acx.onclick = function () { location.hash = '#/account'; };
      if (sb) sb.onclick = function () { location.hash = '#/me'; };
      if (bb) bb.onclick = function () { location.hash = '#/'; };
      return;
    }
    mount('<div class="cz-top"><h1>الشات</h1>' +
      '<button class="cz-me" id="czmeprof" aria-label="بروفايلي">' + avBox(S.username || '', (S.me && S.me.av) || 0, S.username || S.name || 'أنا', 'sm') + '</button>' +
      (S.mod ? '<button class="cz-ico" id="czmods" aria-label="البلاغات">' + IC.shield + '</button>' : '') +
      '<button class="cz-ico" id="cznew" aria-label="محادثة جديدة">' + IC.plus + '</button></div>' +
      '<div class="cz-sbox"><span class="cz-sico">' + IC.search + '</span>' +
      '<input id="czfind" type="search" placeholder="ابحث عن أي طالب بالاسم أو @اليوزر" autocomplete="off" enterkeyhint="search">' +
      '<button type="button" class="cz-sx" id="czfindx" aria-label="مسح البحث" hidden>×</button></div>' +
      '<div class="cz-seg" id="czseg"></div>' +
      '<div id="czlist" class="cz-body"><div class="cz-empty">بنحمّل المحادثات…</div></div>');
    $('#cznew').onclick = sheetNew;
    if ($('#czmods')) $('#czmods').onclick = function () { location.hash = '#/chat/mods'; };
    $('#czmeprof').onclick = function () {
      if (S.username) location.hash = profHash(S.username, 'progress');
      else sheetUname();
    };
    var fin = $('#czfind'), ftmr = 0;
    if (fin) {
      fin.addEventListener('input', function () {
        clearTimeout(ftmr);
        var q = fin.value.trim();
        var x = $('#czfindx'); if (x) x.hidden = !q;
        if (!q) { S.search = ''; drawList(); return; }
        ftmr = setTimeout(function () { doFind(q); }, 180);
      });
      var fx = $('#czfindx');
      if (fx) fx.onclick = function () { fin.value = ''; S.search = ''; fx.hidden = true; drawList(); fin.focus(); };
    }
    if (!S.seg) S.seg = 'in';
    S.search = '';
    drawSeg();
    if (S.threads && S.threads.length) drawList();
    loadList().then(function () { startPoll(); loadReq(true); });
  }
  function doFind(q) {
    var l = $('#czlist'); if (!l) return;
    S.search = q;
    l.innerHTML = '<div class="cz-empty">بندوّر…</div>';
    getJSON('/api/chat/find?q=' + encodeURIComponent(q)).then(function (d) {
      if (S.search !== q) return;
      var box = $('#czlist'); if (!box) return;
      var ppl = (d && d.people) || [];
      if (!ppl.length) {
        box.innerHTML = '<div class="cz-empty"><b>مفيش حد بالاسم ده</b>جرّب اسم تاني أو @اليوزر بالظبط.</div>';
        return;
      }
      box.innerHTML = '<div class="cz-findh">نتايج البحث</div><ul class="cz-list">' + ppl.map(function (p) {
        return '<li><button class="cz-row" data-u="' + esc(p.h || p.id) + '">' + avBox(p.h || '', p.av || 0, p.h || p.name, '') +
          '<span class="m"><b' + (p.h ? ' dir="ltr"' : '') + '>' + esc(p.h ? '@' + p.h : p.name) + '</b>' +
          '<span>' + esc(p.name) + (p.followsMe ? ' · بيتابعك' : '') + '</span></span>' +
          '<span class="r">' + (p.iFollow ? '<span class="cz-rqt">بتتابعه</span>' : '') + '</span></button></li>';
      }).join('') + '</ul>';
      $$('[data-u]', box).forEach(function (b) {
        b.onclick = function () { location.hash = '#/chat/u/' + encodeURIComponent(b.dataset.u); };
      });
    }).catch(function () { var box = $('#czlist'); if (box) box.innerHTML = '<div class="cz-empty">النت قطع، جرّب تاني.</div>'; });
  }
  function drawSeg() {
    var s = $('#czseg'); if (!s) return;
    s.innerHTML = '<button type="button" class="' + (S.seg === 'req' ? '' : 'on') + '" data-seg="in">الرسايل</button>' +
      '<button type="button" class="' + (S.seg === 'req' ? 'on' : '') + '" data-seg="req">الطلبات' + (S.reqCount ? '<i class="cz-segn">' + S.reqCount + '</i>' : '') + '</button>';
    $$('[data-seg]', s).forEach(function (b) {
      b.onclick = function () {
        S.seg = b.dataset.seg;
        drawSeg();
        if (S.seg === 'req') loadReq(false); else loadList();
      };
    });
  }
  function loadReq(silent) {
    return getJSON('/api/chat/requests').then(function (d) {
      S.reqs = (d && d.reqs) || [];
      S.reqCount = S.reqs.length;
      if (silent) { drawSeg(); return; }
      drawSeg();
      var l = $('#czlist'); if (!l) return;
      if (!S.reqs.length) {
        l.innerHTML = '<div class="cz-empty"><b>مفيش طلبات</b>أي حد مش بتتابعه وبيبعتلك أول مرة، رسالته تيجي هنا بدل الإنبوكس. تقدر تقبلها أو تحذفها.</div>';
        return;
      }
      l.innerHTML = '<ul class="cz-list">' + S.reqs.map(function (r) {
        return '<li><button class="cz-row" data-req="' + esc(r.id) + '">' + avBox(r.from.h || '', r.from.av || 0, r.from.h || r.from.name, '') +
          '<span class="m"><b' + (r.from.h ? ' dir="ltr"' : '') + '>' + esc(r.from.h ? '@' + r.from.h : r.from.name) + '</b>' +
          '<span>' + esc(plain(r.last) || 'طلب محادثة') + '</span></span>' +
          '<span class="r">' + (r.at ? '<time>' + esc(timeOf(r.at)) + '</time>' : '') + '<span class="cz-rqt">طلب</span></span></button></li>';
      }).join('') + '</ul>';
      $$('[data-req]', l).forEach(function (b) { b.onclick = function () { location.hash = '#/chat/t/' + b.dataset.req; }; });
    }).catch(function () {});
  }
  var listTries = 0, listPend = null, listAt = 0;
  function loadList() {
    if (listPend && Date.now() - listAt < 1500) return listPend;
    listAt = Date.now();
    listPend = getJSON('/api/chat/list').then(function (d) {
      listPend = null;
      if (!d || d.error === 'unauthorized') {
        if (listTries++ < 2) return new Promise(function (r) { setTimeout(r, 1200); }).then(loadList);
        needLogin(); return;
      }
      listTries = 0;
      S.me = d.me; S.code = d.me.code; S.username = d.me.username || ''; S.threads = d.threads || []; S.unread = {}; S.blocked = d.blocked || []; S.mod = !!d.mod;
      S.threads.forEach(function (t) { if (t.unread) S.unread[t.id] = t.unread; });
      if (!S.cur) drawList();
      else { S.unread = S.unread; }
    }).catch(function () {
      listPend = null;
      var l = $('#czlist'); if (l) l.innerHTML = '<div class="cz-empty">النت مش وصل. اسحب وحدّث الصفحة.</div>';
    });
    return listPend;
  }
  function drawList() {
    if (S.seg === 'req' || S.search) return;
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
      '<div class="cz-code"><button type="button" class="cz-cme" id="czprof">' + avBox(S.username, (S.me && S.me.av) || 0, S.username || S.name, 'me-av') +
      '<span class="grow"><span class="k">' + (S.username ? 'اسم المستخدم بتاعك · دوس تفتح بروفايلك' : 'لسه مفيش اسم مستخدم') + '</span><br><b id="czcode"' + (S.username ? ' dir="ltr"' : '') + '>' + (S.username ? '@' + esc(S.username) : 'اختار اسمك') + '</b></span></button>' +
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
    if ($('#czprof')) $('#czprof').onclick = function () { if (S.username) location.hash = '#/chat/u/' + encodeURIComponent(S.username); else sheetUname(); };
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
    getJSON('/api/chat/followers').then(function (d) {
      var ppl = (d && d.people) || [];
      sheet('<h2>مجموعة جديدة</h2><div class="sub">سمّي المجموعة، واختار الأعضاء من قايمة المتابعين.</div>' +
        '<label>اسم المجموعة</label><input id="nm" placeholder="مثال: فيزياء تالتة ثانوي" maxlength="60">' +
        '<label>الأعضاء</label><div class="cz-pick" id="pk">' + pickerHtml(ppl, null) + '</div>' +
        '<div class="err" id="er"></div><button class="go" id="ok">اعمل المجموعة</button><button class="cancel">إلغاء</button>',
        function (w, close) {
          $('#ok', w).onclick = function () {
            var title = $('#nm', w).value.trim();
            var codes = picked(w);
            if (title.length < 2) { $('#er', w).textContent = 'اكتب اسم للمجموعة.'; return; }
            if (!codes.length) { $('#er', w).textContent = 'اختار عضو واحد على الأقل.'; return; }
            $('#ok', w).disabled = true;
            postJSON('/api/chat/thread', { kind: 'group', title: title, members: codes }).then(function (r) {
              if (r && r.id) { close(); location.hash = '#/chat/t/' + r.id; }
              else { $('#er', w).textContent = (r && r.message) || 'معرفتش أعمل المجموعة.'; $('#ok', w).disabled = false; }
            }).catch(function () { $('#er', w).textContent = 'النت قطع، جرّب تاني.'; $('#ok', w).disabled = false; });
          };
        });
    }).catch(function () { toast('النت قطع، جرّب تاني.'); });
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
    if (t.kind === 'room' && S.me && S.me.mod) html += '<button class="go" id="czreps" style="background:var(--card);color:var(--nile);border:1px solid color-mix(in srgb,var(--nile) 22%,var(--line))">طابور الإبلاغات</button>';
    if (t.kind === 'room' && S.me && S.me.mod) html += '<div class="cz-modh">إشراف الساحة</div><div class="cz-mlist cz-modl">' + (S.msgs || []).slice(-12).reverse().map(function (m) {
      return '<div class="r"><b>' + esc((m.n || 'طالب') + ': ' + String(m.b || (m.f ? 'ملف' : '')).slice(0, 26)) + '</b><button class="cz-mdel" data-mid="' + m.id + '">امسح</button></div>';
    }).join('') + '</div>';
    if (t.kind !== 'room') html += '<button class="go danger" id="leave" style="background:var(--card);color:var(--pen);border:1px solid var(--line)">' + (t.kind === 'group' ? 'اسيب المجموعة' : 'امسح المحادثة من عندي') + '</button>';
    html += '<button class="cancel">إغلاق</button>';
    sheet(html, function (w, close) {
      if ($('#czreps', w)) $('#czreps', w).onclick = function () { close(); location.hash = '#/chat/mods'; };
      if ($('#addm', w)) $('#addm', w).onclick = function () {
        close();
        var have = (S.members || []).map(function (m) { return m.h || m.id; });
        getJSON('/api/chat/followers').then(function (d) {
          var ppl = (d && d.people) || [];
          sheet('<h2>أضف أعضاء</h2><div class="sub">الاختيار من قايمة المتابعين بس.</div>' +
            '<div class="cz-pick" id="pk">' + pickerHtml(ppl, have) + '</div>' +
            '<div class="err" id="er"></div><button class="go" id="ok">ضيف</button><button class="cancel">إلغاء</button>', function (w2, c2) {
            $('#ok', w2).onclick = function () {
              var codes = picked(w2);
              if (!codes.length) { $('#er', w2).textContent = 'اختار حد الأول.'; return; }
              postJSON('/api/chat/members', { thread: S.cur, add: codes }).then(function (r) {
                if (r && r.ok) { c2(); toast('اتضافوا ' + (r.added || 0)); openThread(S.cur); }
                else $('#er', w2).textContent = (r && r.message) || 'مش عارف أضيف.';
              });
            };
          });
        }).catch(function () { toast('النت قطع، جرّب تاني.'); });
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
  function drawReqBar() {
    var old = document.getElementById('czreq'); if (old) old.remove();
    var t = S.thread, ta = $('#czin');
    if (ta) { ta.disabled = false; ta.placeholder = 'اكتب رسالة…'; }
    if (!t || !t.reqTo) return;
    var mine = S.me && t.reqTo === S.me.id;
    var el = document.createElement('div');
    el.id = 'czreq';
    el.className = 'cz-reqbar';
    if (mine) {
      el.innerHTML = '<b>طلب محادثة</b><span>لو قبلت، المحادثة هتتفتح وتفضل مفتوحة. لو حذفت، الطلب هيختفي.</span>' +
        '<div class="a"><button type="button" class="go" id="reqok">قبول</button><button type="button" class="cancel" id="reqno">حذف الطلب</button></div>';
    } else {
      el.innerHTML = '<b>الطلب مستني قبول</b><span>رسايلك هتوصل له أول ما يقبل المحادثة.</span>';
    }
    var th = document.getElementById('czthread');
    if (th) th.insertBefore(el, th.firstChild);
    else { var top = document.getElementById('czgtop'); if (top && top.parentNode) top.parentNode.insertBefore(el, top.nextSibling); }
    if (mine && ta) { ta.disabled = true; ta.placeholder = 'اقبل الطلب الأول عشان ترد'; }
    if ($('#reqok')) $('#reqok').onclick = function () {
      postJSON('/api/chat/req', { thread: S.cur, act: 'accept' }).then(function (r) {
        if (r && r.ok) { S.thread.reqTo = ''; drawReqBar(); toast('اتقبلت، المحادثة اتفتحت.'); }
        else toast((r && r.message) || 'معرفتش أقبل.');
      });
    };
    if ($('#reqno')) $('#reqno').onclick = function () {
      postJSON('/api/chat/req', { thread: S.cur, act: 'decline' }).then(function () { toast('الطلب اتشال.'); location.hash = '#/chat'; });
    };
  }
  function openThread(id) {
    S.cur = id; S.msgs = []; S.members = []; S.thread = null;
    mount('<div class="cz-gtop" id="czgtop"><div class="cz-gbar">' +
      '<button class="cz-gbtn" id="czback" aria-label="رجوع">' + IC.back + '</button>' +
      '<div class="cz-gmid"><div class="cz-gav" id="czhav"></div>' +
      '<div class="cz-gcap"><span class="cz-gchev" aria-hidden="true">' + IC.chev + '</span>' +
      '<span class="cz-gtxt"><b id="czttl">…</b><span class="cz-sub" id="cztsub"></span></span></div></div>' +
      '<button class="cz-gbtn" id="czmenu" aria-label="خيارات">' + IC.more + '</button></div></div>' +
      '<div class="cz-thread" id="czthread"><div class="cz-stream" id="czstream"><div class="cz-empty">بنفتح المحادثة…</div></div></div>' +
      '<form class="cz-form" id="czform"><div class="cz-rep" id="czrep" hidden></div><div class="in"><button type="button" class="at" id="czimg" aria-label="صورة">' + IC.img + '</button>' +
      '<button type="button" class="at" id="czfile" aria-label="ملف">' + IC.file + '</button>' +
      '<textarea id="czin" rows="1" placeholder="اكتب رسالة…"></textarea>' +
      '<button type="submit" class="send" id="czsend" aria-label="ابعت">' + IC.send + '</button></div>' +
      '<input type="file" id="czpick" accept="image/*" hidden><input type="file" id="czpickf" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.txt" hidden></form>');
    var rt = document.getElementById('czroot'); if (rt) rt.classList.add('is-thread');
    $('#czback').onclick = function () { location.hash = '#/chat'; };
    $('#czmenu').onclick = sheetThreadMenu;
    wireComposer();
    S.replyTo = null; drawReply();
    loadThread(id).then(function () { startPoll(); });
  }
  function loadThread(id) {
    return getJSON('/api/chat/msgs?thread=' + encodeURIComponent(id)).then(function (d) {
      if (!d || d.error) {
        var t = $('#czstream');
        if (t) t.innerHTML = '<div class="cz-empty">المحادثة دي مش متاحة.</div>';
        return;
      }
      S.thread = d.thread; S.members = d.members || []; S.msgs = d.msgs || [];
      S.rxAt = d.rxt || 0;
      drawReqBar();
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
      var cap = document.getElementById('czgcap');
      if (cap) cap.onclick = function () {
        if (S.thread && S.thread.kind === 'dm' && other && (other.h || other.id)) location.hash = '#/chat/u/' + encodeURIComponent(other.h || other.id);
        else sheetThreadMenu();
      };
      var hav = document.getElementById('czhav');
      if (hav) {
        if (S.thread && S.thread.kind === 'group') hav.innerHTML = avBox('', 0, S.thread.title, 'grp');
        if (S.thread && S.thread.kind === 'room') hav.innerHTML = '<img class="zkav roomav" src="/room/room-av-320.webp?v=4" alt="" decoding="async">';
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
    var prevM = null;
    S.msgs.forEach(function (m) {
      var d = dayOf(m.at);
      if (d !== lastDay) { html += '<div class="cz-day"><span>' + esc(d) + '</span></div>'; lastDay = d; prevM = null; }
      if (m.k === 'sys') { html += '<div class="cz-sys">' + esc(m.b) + '</div>'; prevM = null; return; }
      var grp = !!(prevM && prevM.u === m.u && !prevM.del && !m.del && !m.rp && m.k === 'text' && prevM.k === 'text' && (m.at - prevM.at) < 300);
      html += bubble(m, me, grp);
      prevM = m;
    });
    stream.innerHTML = html;
    $$('img[data-fade]', t).forEach(function (im) {
      if (im.complete) im.classList.add('in');
      else im.addEventListener('load', function () { im.classList.add('in'); }, { once: true });
    });
    $$('.cz-msg[data-mid]', stream).forEach(function (row) { wirePress(row); });
    $$('.cz-mmore', stream).forEach(function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var r = b.getBoundingClientRect();
        openMsgMenu(b.dataset.mid, r.left + r.width / 2, r.bottom + 4);
      };
    });
    $$('.who[data-prof]', stream).forEach(function (w) {
      w.onclick = function (e) { e.stopPropagation(); location.hash = '#/chat/u/' + encodeURIComponent(w.dataset.prof); };
    });
    $$('.cz-rxc', stream).forEach(function (c) {
      c.onclick = function (e) {
        e.stopPropagation();
        reactTo(c.dataset.mid, c.dataset.e);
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
  /* ---------- البروفايل: تاب واحدة فيها التقدم والمتابعات ---------- */
  function profHash(h, tab) { return '#/chat/u/' + encodeURIComponent(h) + (tab ? '/' + tab : ''); }
  function openProfile(h, tab) {
    stopPoll();
    S.cur = '';
    mount('<div class="cz-prof"><div class="cz-pbar"><button class="cz-back" id="pback" aria-label="رجوع">' + IC.back + '</button>' +
      '<b id="pttl">البروفايل</b><span class="cz-pbarsp"></span>' +
      '<button class="cz-ico" id="pmore" aria-label="خيارات" hidden>⋯</button></div>' +
      '<div class="cz-pbody" id="pbody"><div class="cz-empty">بنفتح البروفايل…</div></div></div>');
    $('#pback').onclick = function () { location.hash = '#/chat'; };
    getJSON('/api/chat/user?u=' + encodeURIComponent(h)).then(function (d) {
      var b = $('#pbody'); if (!b) return;
      if (!d || d.error) { b.innerHTML = '<div class="cz-empty">' + esc((d && d.message) || 'مفيش طالب بالاسم ده.') + '</div>'; return; }
      var ttl = $('#pttl'); if (ttl) { if (d.h) ttl.innerHTML = '<bdi dir="ltr">@' + esc(d.h) + '</bdi>'; else ttl.textContent = d.name || 'البروفايل'; }
      var joined = d.joined ? new Date(d.joined * 1000).toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' }) : '';
      var tabs = d.isMe ? ['progress', 'followers', 'following'] : ['followers', 'following'];
      var cur = tabs.indexOf(tab) > -1 ? tab : (d.isMe ? 'progress' : 'followers');
      b.innerHTML =
        '<div class="cz-pcover"><span class="cz-pcovl"></span></div>' +
        '<div class="cz-pid"><div class="cz-pavw">' + avBox(d.h || '', d.av || 0, d.h || d.name, 'pbig') + '</div></div>' +
        '<div class="cz-pmain">' +
          '<div class="cz-prow1"><b class="cz-pname">' + esc(d.name) + '</b>' +
          (d.h ? '<span class="cz-ph" dir="ltr">@' + esc(d.h) + '</span>' : '<span class="cz-ph">مفيش اسم مستخدم</span>') + '</div>' +
          '<div class="cz-pnums">' +
            '<span class="cz-pn"><b>' + (d.msgs || 0) + '</b> رسايل</span>' +
            '<button type="button" class="cz-pn" data-ptab="followers"><b>' + (d.followers || 0) + '</b> متابع</button>' +
            '<button type="button" class="cz-pn" data-ptab="following"><b>' + (d.following || 0) + '</b> بيتابع</button>' +
          '</div>' +
          '<div class="cz-pbio">' + (joined ? 'طالب في ذاكر · معانا من ' + esc(joined) : 'طالب في ذاكر') +
            (d.followsMe && !d.isMe ? '<i class="cz-pfollows">بيتابعك</i>' : '') + '</div>' +
        '</div>' +
        '<div class="cz-pcta">' + (d.isMe
          ? '<button type="button" class="cz-fbtn big" id="pedit">غيّر اسم المستخدم</button>'
          : '<button type="button" class="cz-fbtn big' + (d.iFollow ? ' on' : '') + '" id="pfollow">' + (d.iFollow ? 'بتتابعه' : 'متابعة') + '</button>' +
            '<button type="button" class="cz-msgbtn" id="pmsg" aria-label="ابعت رسالة">' + IC.chat + '</button>') +
        '</div>' +
        '<div class="cz-ptabs" id="ptabs">' + tabs.map(function (t) {
          var lab = t === 'progress' ? 'التقدم' : t === 'followers' ? 'المتابعين' : 'بيتابع';
          var n = t === 'followers' ? (d.followers || 0) : t === 'following' ? (d.following || 0) : 0;
          return '<button type="button" data-ptab="' + t + '">' + lab + (t === 'progress' ? '' : ' <i class="num">' + (n) + '</i>') + '</button>';
        }).join('') + '</div>' +
        '<div id="pgrid"></div>';
      var target = d.h || d.id;
      var pick = function (t) {
        S.ptab = t;
        $$('#ptabs button', b).forEach(function (x) { x.classList.toggle('on', x.dataset.ptab === t); });
        if (t === 'progress') loadProg($('#pgrid'));
        else loadPpl(target, t);
      };
      $$('[data-ptab]', b).forEach(function (x) { x.onclick = function () { pick(x.dataset.ptab); }; });
      pick(cur);
      if ($('#pfollow')) $('#pfollow').onclick = function () {
        var btn = $('#pfollow'); btn.disabled = true;
        postJSON('/api/chat/follow', { u: target, off: !!d.iFollow }).then(function (r) {
          btn.disabled = false;
          if (r && r.ok) openProfile(h, S.ptab);
          else toast((r && r.message) || 'معرفتش أعمل كده.');
        }).catch(function () { btn.disabled = false; toast('النت قطع، جرّب تاني.'); });
      };
      if ($('#pedit')) $('#pedit').onclick = function () { sheetUname(); };
      if ($('#pmsg')) $('#pmsg').onclick = function () {
        postJSON('/api/chat/thread', { kind: 'dm', user: target }).then(function (r) {
          if (r && r.id) location.hash = '#/chat/t/' + r.id;
          else toast((r && r.message) || 'معرفتش أفتح محادثة.');
        });
      };
      var more = $('#pmore');
      if (more && !d.isMe) { more.hidden = false; more.onclick = function () { sheetReportUser(d); }; }
    }).catch(function () {
      var b = $('#pbody'); if (b) b.innerHTML = '<div class="cz-empty">النت قطع، جرّب تاني.</div>';
    });
  }

  /* تاب التقدم جوه البروفايل */
  function loadProg(box) {
    if (!box) return;
    box.className = 'cz-prog';
    box.innerHTML = '<div class="cz-empty">بنجيب تقدمك…</div>';
    var goal = 10;
    try { var ls = JSON.parse(localStorage.getItem('zk2.v1') || '{}'); if (ls && ls.goal) goal = ls.goal; } catch (e) {}
    getJSON('/api/me').then(function (d) {
      var st = (d && d.stats) || {};
      var ans = st.answered || 0, ok = st.correct || 0;
      var pct = ans ? Math.round(100 * ok / ans) : 0;
      var streak = st.streak || 0, days = st.daysStudied || 0;
      var today = Math.min(ans, goal);
      var subs = (d && d.subjects) || [];
      var h = '<div class="cz-pkpis">' +
        '<div class="cz-pk"><b class="num">' + (ans) + '</b><span>سؤال محلول</span></div>' +
        '<div class="cz-pk"><b class="num">' + (ans ? (pct) + '٪' : '—') + '</b><span>نسبة الصح</span></div>' +
        '<div class="cz-pk"><b class="num">' + (streak) + '</b><span>يوم متتالي</span></div>' +
        '<div class="cz-pk"><b class="num">' + (days) + '</b><span>يوم مذاكرة</span></div>' +
        '</div>' +
        '<div class="cz-pgoal"><div class="cz-pgh"><b>هدف النهاردة</b><span class="num">' + (today) + '/' + (goal) + '</span></div>' +
        '<div class="cz-pgbar"><i style="width:' + (goal ? Math.min(100, Math.round(100 * today / goal)) : 0) + '%"></i></div></div>';
      if (subs.length) {
        h += '<div class="cz-psec"><b>موادك</b></div><div class="cz-psubs">' + subs.map(function (r) {
          var p = r.answered ? Math.round(100 * r.correct / r.answered) : 0;
          return '<div class="cz-psub"><div class="cz-psh"><b>' + esc(r.subject) + '</b><span class="num">' + (r.answered) + ' محلول · ' + (p) + '٪ صح</span></div>' +
            '<div class="cz-pbar"><i style="width:' + p + '%"></i></div></div>';
        }).join('') + '</div>';
      } else {
        h += '<div class="cz-empty">أول ما تحل أسئلة، تقدمك يظهر هنا.</div>';
      }
      box.innerHTML = h;
    }).catch(function () {
      if (box) box.innerHTML = '<div class="cz-empty">النت قطع، جرّب تاني.</div>';
    });
  }

  /* قايمة المتابعين: صفوف مرتبة + رد المتابعة */
  function loadPpl(target, kind) {
    var box = $('#pgrid'); if (!box) return;
    box.className = 'cz-plist';
    box.innerHTML = '<div class="cz-empty">بنحمّل…</div>';
    getJSON('/api/chat/followers?u=' + encodeURIComponent(target) + '&kind=' + encodeURIComponent(kind)).then(function (d) {
      var ppl = (d && d.people) || [];
      if (!ppl.length) {
        box.innerHTML = '<div class="cz-empty">' + (kind === 'followers' ? 'مفيش متابعين لسه.' : 'لسه بيتابعش حد.') + '</div>';
        return;
      }
      box.innerHTML = ppl.map(function (p) {
        var key = esc(p.h || p.id);
        var act = p.followsMe && !p.iFollow
          ? '<button type="button" class="cz-fb gold" data-fb="' + key + '">رد المتابعة</button>'
          : p.iFollow ? '<span class="cz-fb on">بتتابعه</span>'
            : '<button type="button" class="cz-fb" data-fb="' + key + '">متابعة</button>';
        return '<div class="cz-prow"><button type="button" class="cz-pwho" data-open="' + key + '">' +
          avBox(p.h || '', p.av || 0, p.h || p.name, 'ptile') +
          '<span class="grow"><b>' + esc(p.name) + '</b>' +
          (p.h ? '<small dir="ltr">@' + esc(p.h) + '</small>' : '') + '</span>' +
          (p.followsMe ? '<i class="cz-pchip">بيتابعك</i>' : '') + '</button>' + act + '</div>';
      }).join('');
      $$('[data-open]', box).forEach(function (x) {
        x.onclick = function () { location.hash = profHash(x.dataset.open); };
      });
      $$('[data-fb]', box).forEach(function (btn) {
        btn.onclick = function () {
          var u = btn.dataset.fb, isOn = btn.classList.contains('gold') ? false : true;
          btn.disabled = true;
          postJSON('/api/chat/follow', { u: u, off: isOn }).then(function (r) {
            if (r && r.ok) loadPpl(target, kind);
            else { btn.disabled = false; toast((r && r.message) || 'معرفتش أعمل كده.'); }
          }).catch(function () { btn.disabled = false; toast('النت قطع، جرّب تاني.'); });
        };
      });
    }).catch(function () { var bb = $('#pgrid'); if (bb) bb.innerHTML = '<div class="cz-empty">النت قطع، جرّب تاني.</div>'; });
  }
  var REPORT_WHY = ['سب أو إساءة', 'تحرش', 'محتوى جنسي', 'تهديد', 'عنصرية', 'سبام', 'حاجة تانية'];
  function sheetReportUser(d) {
    sheet('<h2>بلّغ عن ' + esc(d.h ? '@' + d.h : d.name) + '</h2><div class="sub">البلاغ بيروح لطابور المراجعة، والحرس بيراجعه كمان.</div>' +
      '<div class="cz-pick">' + REPORT_WHY.map(function (r, i) {
        return '<label class="cz-pk"><input type="radio" name="why" value="' + esc(r) + '"' + (i === 0 ? ' checked' : '') + '><span class="t"><b>' + esc(r) + '</b></span></label>';
      }).join('') + '</div><button class="go" id="ok">ابعت البلاغ</button><button class="cancel">إلغاء</button>',
      function (w, close) {
        $('#ok', w).onclick = function () {
          var sel = (w.querySelector('input[name=why]:checked') || {}).value || REPORT_WHY[0];
          $('#ok', w).disabled = true;
          postJSON('/api/chat/report', { user: d.h || d.id, reason: sel }).then(function (r) {
            close();
            toast(r && r.ok ? 'وصلنا البلاغ، شكراً.' : ((r && r.message) || 'معرفتش أبعت البلاغ.'));
          }).catch(function () { $('#ok', w).disabled = false; });
        };
      });
  }

  /* ---------- الضغط المطول: قائمة الرسالة ---------- */
  var MENU_QUICK = ['❤️', '😂', '👍', '😮', '😢', '🔥'];
  var MENU_ALL = ['❤️', '😂', '👍', '😮', '😢', '🔥', '🙏', '👏', '💯', '😍', '🤔', '😭', '😡', '🤝', '✅', '✨', '🎉', '👌', '🙌', '😎', '🤯', '😴', '🥳', '📚', '✏️', '🧠', '💡', '🏆', '⭐', '🌙', '☀️', '☕', '😇', '🫡', '💪', '🙃', '😬', '🤍', '👀', '🤲'];
  function closeMenu() { var e = document.getElementById('czmmenu'); if (e) e.remove(); }
  function wirePress(row) {
    var timer = 0, sx = 0, sy = 0, fired = 0;
    row.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest('.cz-mmore')) return;
      sx = e.clientX; sy = e.clientY; fired = 0;
      clearTimeout(timer);
      timer = setTimeout(function () { fired = 1; openMsgMenu(row.dataset.mid, sx, sy); }, 460);
    });
    row.addEventListener('pointermove', function (e) {
      if (Math.abs(e.clientX - sx) > 12 || Math.abs(e.clientY - sy) > 12) clearTimeout(timer);
    });
    row.addEventListener('pointerup', function (e) {
      clearTimeout(timer);
      if (fired) e.preventDefault();
    });
    row.addEventListener('pointercancel', function () { clearTimeout(timer); });
    row.addEventListener('contextmenu', function (e) { e.preventDefault(); openMsgMenu(row.dataset.mid, e.clientX, e.clientY); });
  }
  function openMsgMenu(mid, x, y) {
    var m = S.msgs.filter(function (a) { return String(a.id) === String(mid); })[0];
    if (!m || m.tmp || m.del) return;
    closeMenu();
    var mine = m.u === (S.me && S.me.id);
    var el = document.createElement('div');
    el.className = 'cz-mmenu';
    el.id = 'czmmenu';
    el.innerHTML = '<div class="cz-q" id="czq">' + MENU_QUICK.map(function (e) { return '<button type="button" data-e="' + e + '">' + e + '</button>'; }).join('') +
        '<button type="button" class="more" data-more="1" aria-label="كل الإيموجي">⋯</button></div>' +
      '<div class="cz-mitems">' +
        '<button type="button" data-a="reply">رد</button>' +
        (mine && m.k === 'text' ? '<button type="button" data-a="edit">تعديل</button>' : '') +
        '<button type="button" data-a="copy">نسخ</button>' +
        (mine ? '<button type="button" data-a="del" class="danger">حذف</button>' : '') +
        (!mine ? '<button type="button" data-a="report" class="danger">ابلاغ</button>' : '') +
        (!mine && m.h ? '<button type="button" data-a="prof">البروفايل</button>' : '') +
      '</div>';
    document.body.appendChild(el);
    var w = el.offsetWidth, h = el.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
    var left = Math.min(Math.max(8, x - w / 2), vw - w - 8);
    var below = (y - h - 12) < 8;
    var top = below ? Math.min(y + 14, vh - h - 8) : (y - h - 12);
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
    el.style.transformOrigin = Math.round(x - left) + 'px ' + (below ? '0' : '100%') + 'px';
    requestAnimationFrame(function () { el.classList.add('in'); });
    el.querySelectorAll('[data-e]').forEach(function (b) {
      b.onclick = function () { reactTo(m.id, b.dataset.e); closeMenu(); };
    });
    var more = el.querySelector('[data-more]');
    if (more) more.onclick = function () {
      var q = el.querySelector('#czq');
      q.classList.add('all');
      q.innerHTML = MENU_ALL.map(function (e) { return '<button type="button" data-e="' + e + '">' + e + '</button>'; }).join('');
      q.querySelectorAll('[data-e]').forEach(function (b) {
        b.onclick = function () { reactTo(m.id, b.dataset.e); closeMenu(); };
      });
      var r2 = el.getBoundingClientRect();
      if (r2.bottom > window.innerHeight - 8) el.style.top = Math.max(8, window.innerHeight - r2.height - 8) + 'px';
    };
    el.querySelectorAll('[data-a]').forEach(function (b) {
      b.onclick = function () {
        var a = b.dataset.a;
        closeMenu();
        if (a === 'reply') {
          S.replyTo = { id: m.id, n: m.h ? '@' + m.h : (m.n || 'طالب'), b: m.b || (m.f ? 'ملف' : '') };
          drawReply();
          var ta = $('#czin'); if (ta) ta.focus();
        } else if (a === 'edit') sheetEditMsg(m);
        else if (a === 'copy') {
          var txt = String(m.b || '');
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { toast('اتنقلت.'); }).catch(function () { toast('معرفتش أنسخ.'); });
          else toast('النسخ مش متاح هنا.');
        } else if (a === 'del') sheetDelMsg(m);
        else if (a === 'report') {
          postJSON('/api/chat/report', { msg: m.id, reason: 'بلاغ من الطالب' }).then(function (r) {
            toast(r && r.ok ? 'وصلنا البلاغ، شكراً.' : ((r && r.message) || 'معرفتش أبعت البلاغ.'));
          });
        } else if (a === 'prof') location.hash = '#/chat/u/' + encodeURIComponent(m.h || m.u);
      };
    });
    setTimeout(function () {
      document.addEventListener('pointerdown', function off(e) {
        if (!document.getElementById('czmmenu')) { document.removeEventListener('pointerdown', off); return; }
        if (!e.target.closest || !e.target.closest('#czmmenu')) { closeMenu(); document.removeEventListener('pointerdown', off); }
      });
    }, 30);
  }
  function sheetEditMsg(m) {
    sheet('<h2>تعديل الرسالة</h2><div class="sub">التعديل بيبان للكل، وبيتكتب جنبها إنها اتعدلت.</div>' +
      '<textarea id="ed" rows="3" maxlength="1200">' + esc(m.b || '') + '</textarea>' +
      '<div class="err" id="er"></div><button class="go" id="ok">حفظ</button><button class="cancel">إلغاء</button>',
      function (w, close) {
        var ta = $('#ed', w); ta.focus();
        $('#ok', w).onclick = function () {
          var v = ta.value.trim(); if (!v) return;
          $('#ok', w).disabled = true;
          postJSON('/api/chat/edit', { mid: m.id, body: v }).then(function (r) {
            if (r && r.ok) { m.b = r.b; m.ed = r.ed; close(); drawThread(false); toast('اتعدلت.'); }
            else { $('#er', w).textContent = (r && r.message) || 'معرفتش أعدل.'; $('#ok', w).disabled = false; }
          }).catch(function () { $('#er', w).textContent = 'النت قطع، جرّب تاني.'; $('#ok', w).disabled = false; });
        };
      });
  }
  function sheetDelMsg(m) {
    sheet('<h2>حذف الرسالة</h2><div class="sub">هتتشال من عند الكل، ومش هينفع ترجع.</div><button class="go danger" id="ok">احذف</button><button class="cancel">إلغاء</button>',
      function (w, close) {
        $('#ok', w).onclick = function () {
          $('#ok', w).disabled = true;
          postJSON('/api/chat/msg-del', { mid: m.id }).then(function (r) {
            var wasGone = !!(r && (r.gone || r.error === 'not_found' || r.error === 'gone'));
            if (r && (r.ok || wasGone)) {
              m.del = 1; m.b = ''; close(); drawThread(false);
              toast(wasGone ? 'الرسالة دي كانت متمسحة خلاص.' : 'اتمسحت.');
              if (wasGone && S.cur) loadThread(S.cur);
            } else { $('#ok', w).disabled = false; toast((r && r.message) || 'معرفتش أمسح.'); }
          }).catch(function () { $('#ok', w).disabled = false; });
        };
      });
  }
  function reactTo(mid, emoji) {
    postJSON('/api/chat/react', { mid: parseInt(mid, 10), emoji: emoji || '' }).then(function (d) {
      if (!d || !d.ok) { toast((d && d.message) || 'معرفتش أعمل ريأكت.'); return; }
      var m = S.msgs.filter(function (x) { return String(x.id) === String(mid); })[0];
      if (d.rxt) S.rxAt = Math.max(S.rxAt || 0, d.rxt);
      if (m) { m.rx = (d.rx && d.rx.length) ? d.rx : null; drawThread(false); }
    }).catch(function () { toast('النت قطع، جرّب تاني.'); });
  }
  function drawReply() {
    var el = $('#czrep'); if (!el) return;
    var r = S.replyTo;
    if (!r) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = '<span class="k">بترد على</span><b>' + esc(r.n) + '</b><span class="q">' + esc(String(r.b || '').slice(0, 60)) + '</span>' +
      '<button type="button" id="czrepx" aria-label="إلغاء الرد">×</button>';
    $('#czrepx').onclick = function () { S.replyTo = null; drawReply(); };
  }

  /* ---------- اختيار الأعضاء من المتابعين ---------- */
  function pickRow(p) {
    var av = p.av ? '<img class="cz-pkav" src="/api/av?u=' + encodeURIComponent(String(p.h || p.id).toLowerCase()) + '&v=' + p.av + '" alt="">'
      : '<span class="cz-pkav ini">' + esc(initials(p.name)) + '</span>';
    return '<label class="cz-pk"><input type="checkbox" value="' + esc(p.h || p.id) + '">' + av +
      '<span class="t"><b' + (p.h ? ' dir="ltr"' : '') + '>' + esc(p.h ? '@' + p.h : p.name) + '</b><span>' + esc(p.name) + '</span></span></label>';
  }
  function picked(w) {
    return Array.prototype.slice.call(w.querySelectorAll('.cz-pk input:checked')).map(function (i) { return i.value; });
  }
  function pickerHtml(people, skip) {
    var list = people.filter(function (p) { return !skip || skip.indexOf(p.h || p.id) < 0; });
    if (!list.length) return '<div class="sub">مفيش حد متاح في قايمة المتابعين.</div>';
    return list.map(pickRow).join('');
  }

  /* ---------- طابور الإبلاغات ---------- */
  function sheetReports() {
    getJSON('/api/chat/reports').then(function (d) {
      if (!d || d.error) { toast((d && d.message) || 'الإبلاغات مش متاحة.'); return; }
      var rows = (d.reports || []).map(function (r) {
        return '<div class="cz-rep1"><div class="h"><b>' + esc(r.reporter) + '</b> بلّغ عن <b>' + esc(r.target) + '</b>' +
          '<div class="s">' + esc(String(r.snap || r.reason || '').slice(0, 120)) + '</div>' +
          '<div class="a"><button data-act="del" data-id="' + r.id + '">امسح الرسالة</button>' +
          '<button data-act="dismiss" data-id="' + r.id + '">تجاهل</button></div></div>';
      }).join('') || '<div class="sub">مفيش بلاغات مفتوحة.</div>';
      sheet('<h2>طابور الإبلاغات</h2><div class="sub">' + (d.count || 0) + ' بلاغ مفتوح.</div>' +
        '<div class="cz-repl">' + rows + '</div><button class="cancel">إغلاق</button>', function (w, close) {
        $$('.cz-rep1 [data-act]', w).forEach(function (b) {
          b.onclick = function () {
            b.disabled = true;
            postJSON('/api/chat/report-close', { id: parseInt(b.dataset.id, 10), act: b.dataset.act }).then(function (r) {
              if (r && r.ok) { close(); toast('اتنفذ.'); if (S.cur) openThread(S.cur); }
              else { b.disabled = false; toast((r && r.message) || 'معرفتش أنفذ.'); }
            }).catch(function () { b.disabled = false; });
          };
        });
      });
    }).catch(function () { toast('النت قطع، جرّب تاني.'); });
  }

  function bubble(m, me, grp) {
    var mine = m.u === me;
    if (m.del) {
      return '<div class="cz-msg gone' + (mine ? ' me' : '') + (grp ? ' grp' : '') + '"><div class="cz-bub cz-dead">الرسالة دي اتمسحت</div></div>';
    }
    var cls = 'cz-msg' + (mine ? ' me' : '') + (m.k === 'ai' ? ' ai' : '') + (m.tmp ? ' tmp' : '') + (grp ? ' grp' : '');
    var body = '';
    if (m.rp && m.rp.b) body += '<div class="cz-quote"><b>' + esc(m.rp.n || '') + '</b><span>' + esc(m.rp.b) + '</span></div>';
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
    var prof = esc(m.h || m.u || '');
    var who = (!mine && !grp && S.thread && (S.thread.kind === 'group' || S.thread.kind === 'room')) ? '<button class="who" data-prof="' + prof + '"><span' + (m.h ? ' dir="ltr"' : '') + '>' + esc(label) + '</span></button>' : '';
    var rxs = '';
    if (m.rx && m.rx.length) {
      rxs = '<div class="cz-rx">' + m.rx.map(function (r) {
        return '<button class="cz-rxc' + (r.me ? ' on' : '') + '" data-mid="' + m.id + '" data-e="' + esc(r.e) + '">' + r.e + (r.n > 1 ? '<b>' + r.n + '</b>' : '') + '</button>';
      }).join('') + '</div>';
    }
    var tm = esc(timeOf(m.at)) + (m.ed ? ' · اتعدلت' : '');
    var core = '<div class="' + cls + '" data-mid="' + m.id + '">' + who + '<div class="cz-bub" data-mid="' + m.id + '">' + body + '</div>' + rxs +
      '<button type="button" class="cz-mmore" data-mid="' + m.id + '" aria-label="خيارات الرسالة">⋯</button>' +
      '<span class="tm">' + tm + '</span></div>';
    if (mine) return core;
    return '<div class="cz-inrow' + (grp ? ' grp' : '') + '"><span class="cz-iav">' + avBox(m.h || '', m.av || 0, m.h || m.n || label, 'sm') + '</span>' + core + '</div>';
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
    if (S.replyTo) payload.reply = S.replyTo.id;
    if (S.pending) payload.file = { name: S.pending.name, mime: S.pending.mime, data: S.pending.data };
    S.sending = 1;
    var sb = $('#czsend'); if (sb) sb.disabled = true;
    var mine = { id: 'tmp' + Date.now(), t: S.cur, u: S.me.id, n: S.me.name, b: text, k: S.pending ? (S.pending.mime.indexOf('image/') === 0 ? 'image' : 'file') : 'text', at: Math.floor(Date.now() / 1000), f: S.pending ? { id: '', name: S.pending.name, mime: S.pending.mime, size: 0 } : null, tmp: 1 };
    if (S.pending && mine.k === 'image') mine.local = S.pending.data;
    S.msgs.push(mine); drawThread(true);
    ta.value = ''; ta.style.height = 'auto';
    var hadReply = S.replyTo;
    S.replyTo = null; drawReply();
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
        S.pending = hadPending; S.replyTo = hadReply; drawAtt(); drawReply(); drawThread(false);
        toast((d && d.message) || 'الرسالة مبعتتش، جرّب تاني.');
      }
    }).catch(function () {
      S.sending = 0; if (sb) sb.disabled = false;
      S.msgs = S.msgs.filter(function (m) { return !m.tmp; });
      S.pending = hadPending; S.replyTo = hadReply; drawAtt(); drawReply(); drawThread(false);
      toast('النت قطع، جرّب تاني.');
    });
  }
  function bubbleLocal(m) { return bubble(m, S.me && S.me.id); }

  /* ---------- polling ---------- */
  function stopPoll() { pollGen++; }
  var pollTicks = 0;
  function startPoll() {
    stopPoll();
    var gen = pollGen;
    (function loop() {
      if (gen !== pollGen) return;
      var tid = S.cur;
      pollTicks++;
      if (tid && pollTicks % 12 === 0) { loadThread(tid); }
      var q = '/api/chat/poll?after=' + S.lastId + '&wait=' + (tid ? 9000 : 12000) + (tid ? '&thread=' + encodeURIComponent(tid) + '&rx=' + (S.rxAt || 0) : '');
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
        if (tid && d && d.rx && d.rx.length) {
          var rxHit = 0;
          d.rx.forEach(function (x) {
            var mm = S.msgs.filter(function (y) { return y.id === x.id; })[0];
            if (mm) { mm.rx = (x.rx && x.rx.length) ? x.rx : null; rxHit++; }
          });
          if (d.rxt) S.rxAt = d.rxt;
          if (rxHit && !fresh) drawThread(false);
        } else if (tid && d && d.rxt) S.rxAt = d.rxt;
        if (fresh && tid) { drawThread(true); markRead(); }
        if (fresh && !tid) { loadList(); loadReq(S.seg !== 'req'); }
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
  /* ---------- شاشة البلاغات (للمشرفين) ---------- */
  function openMods() {
    stopPoll();
    S.cur = '';
    mount('<div class="cz-top"><button class="cz-back" id="mbk" aria-label="رجوع">' + IC.back + '</button><h1>البلاغات</h1><span class="cz-modc" id="modc"></span></div>' +
      '<div class="cz-body" id="czmodb"><div class="cz-empty">بنحمّل البلاغات…</div></div>');
    $('#mbk').onclick = function () { location.hash = '#/chat'; };
    loadMods();
  }
  function loadMods() {
    getJSON('/api/chat/reports').then(function (d) {
      var box = $('#czmodb'); if (!box) return;
      if (!d || d.error) {
        box.innerHTML = '<div class="cz-empty"><b>مش متاح</b>' + esc((d && d.message) || 'الإبلاغات للمشرفين بس.') + '</div>';
        return;
      }
      var c = $('#modc'); if (c) c.textContent = d.count ? d.count + ' مفتوح' : '';
      var list = d.reports || [];
      if (!list.length) {
        box.innerHTML = '<div class="cz-empty"><b>مفيش بلاغات مفتوحة</b>أي بلاغ جديد على رسالة أو طالب هيظهر هنا.</div>';
        return;
      }
      box.innerHTML = list.map(function (r) {
        var where = r.tkind === 'room' ? 'ساحة ذاكر' : r.tkind === 'group' ? (r.ttitle || 'مجموعة') : r.tkind === 'dm' ? 'محادثة فردية' : 'بلاغ على حساب';
        var kindTxt = r.mkind === 'image' ? 'صورة' : r.mkind === 'file' ? 'ملف' : 'رسالة';
        var state = r.alive === 0 ? 'الرسالة اتشالت' : r.alive === 1 ? kindTxt + ' لسه موجودة' : 'بلاغ على الحساب';
        return '<article class="cz-mod" data-id="' + r.id + '" data-user="' + esc(r.targetId || '') + '">' +
          '<div class="cz-modh"><b>' + esc(r.target) + '</b><span class="cz-modn">' + (r.targetOpen > 1 ? r.targetOpen + ' بلاغات' : 'بلاغ') + '</span></div>' +
          '<div class="cz-modq">' + esc(String(r.snap || '—').slice(0, 240)) + '</div>' +
          '<div class="cz-modm">' + esc(where) + ' · ' + esc(state) + ' · من ' + esc(r.reporter) + (r.reason ? ' · ' + esc(r.reason) : '') + '</div>' +
          '<div class="cz-moda">' +
          (r.alive ? '<button class="del" data-act="del">شيل الرسالة</button>' : '') +
          (r.banned ? '<button class="gh" data-act="unban">فك البلوك</button>' : '<button class="blk" data-act="block">بلوك المستخدم</button>') +
          '<button class="gh" data-act="dismiss">تجاهل</button>' +
          '</div></article>';
      }).join('');
      $$('.cz-mod [data-act]', box).forEach(function (btn) {
        btn.onclick = function () { modAct(btn.closest('.cz-mod'), btn.dataset.act, btn); };
      });
    }).catch(function () { var x = $('#czmodb'); if (x) x.innerHTML = '<div class="cz-empty">النت قطع، جرّب تاني.</div>'; });
  }
  function modAct(card, act, btn) {
    if (!card) return;
    var id = parseInt(card.dataset.id, 10), user = card.dataset.user || '';
    var run = function () {
      btn.disabled = true;
      postJSON('/api/chat/report-close', { id: id, act: act, user: user }).then(function (r) {
        if (r && r.ok) {
          toast(act === 'block' ? 'اتعمل بلوك' : act === 'del' ? 'الرسالة اتشالت' : act === 'unban' ? 'اتفك البلوك' : 'اتجاهل');
          loadMods();
        } else { btn.disabled = false; toast((r && r.message) || 'معرفتش أنفذ.'); }
      }).catch(function () { btn.disabled = false; toast('النت قطع، جرّب تاني.'); });
    };
    if (act === 'block') {
      var who = card.querySelector('.cz-modh b');
      sheet('<h2>بلوك ' + esc(who ? who.textContent : 'الطالب') + '؟</h2><div class="sub">مش هيقدر يبعت في الشات ولا يقرا الساحة، ورسالته اللي عليها البلاغ هتتشال.</div>' +
        '<button class="go" id="bok" style="background:var(--pen)">بلوك</button><button class="cancel">إلغاء</button>', function (w, close) {
        $('#bok', w).onclick = function () { close(); run(); };
      });
      return;
    }
    run();
  }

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
