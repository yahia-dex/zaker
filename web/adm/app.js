/* ============================================================
   ذاكر — لوحة الإدارة (14 ديسمبر 2026)
   Vanilla, no build step. Reads /api/admin/*, writes nothing the
   chat's own code does not already read (users, chat_*, adm_*).
   ============================================================ */
(function () {
  "use strict";

  var P = {
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
    users: '<path d="M16 20v-1.5a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V20"/><circle cx="9" cy="7.5" r="3.5"/><path d="M22 20v-1.5a4 4 0 0 0-3-3.87"/><path d="M16.5 4.1a3.5 3.5 0 0 1 0 6.8"/>',
    chat: '<path d="M20.5 14.5a2.5 2.5 0 0 1-2.5 2.5H8l-4 3.5V6a2.5 2.5 0 0 1 2.5-2.5H18A2.5 2.5 0 0 1 20.5 6z"/>',
    flag: '<path d="M5 21V4.5"/><path d="M5 5h10.5l-1.6 3.6L15.5 12H5"/>',
    award: '<circle cx="12" cy="9" r="5.2"/><path d="M8.6 13.6 7 21l5-2.6L17 21l-1.6-7.4"/>',
    mega: '<path d="M4 10v4a1.5 1.5 0 0 0 1.5 1.5H7l4 4V4.5l-4 4H5.5A1.5 1.5 0 0 0 4 10z"/><path d="M15.5 8.5a4.5 4.5 0 0 1 0 7"/><path d="M18.5 6a8 8 0 0 1 0 12"/>',
    log: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 4.5V9H8"/><path d="M12 8v4.5l3 1.8"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-3.6-3.6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    trash: '<path d="M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13"/>',
    pin: '<path d="M9 4h6l-1 6 3.5 3.5H6.5L10 10z"/><path d="M12 13.5V20"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    unlock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.2"/><path d="M8 10.5V8a4 4 0 0 1 7.4-2"/>',
    mute: '<path d="M4 9.5v5h3l4 3.5v-12L7 9.5z"/><path d="m16 10 4 4M20 10l-4 4"/>',
    ban: '<circle cx="12" cy="12" r="8.5"/><path d="m6.5 17.5 11-11"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    refresh: '<path d="M20 11.5A8 8 0 0 0 6.2 6.2L4 8.5"/><path d="M4 4.5v4h4"/><path d="M4 12.5a8 8 0 0 0 13.8 5.3L20 15.5"/><path d="M20 19.5v-4h-4"/>',
    ext: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v5.5A1.5 1.5 0 0 1 16.5 21h-11A1.5 1.5 0 0 1 4 19.5v-11A1.5 1.5 0 0 1 5.5 7H11"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
    teacher: '<path d="M3 9.5 12 5l9 4.5-9 4.5z"/><path d="M7 12v4.5c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5V12"/>',
    shield: '<path d="M12 3.5 5 6v5.5c0 4.3 3 7.4 7 9 4-1.6 7-4.7 7-9V6z"/><path d="m9 12 2 2 4-4"/>'
  };
  function ic(n, c) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"' + (c ? ' class="' + c + '"' : "") + ">" + (P[n] || "") + "</svg>";
  }

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var S = { me: null, route: "", q: "", role: "", rstate: "open", thread: "", threadTitle: "", t0: 0 };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(n) { n = Number(n || 0); return n.toLocaleString("en-US"); }
  var MON = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  function d2(n) { return (n < 10 ? "0" : "") + n; }
  function clock(ts) {
    var d = new Date(ts * 1000);
    var h = d.getHours(), m = d.getMinutes();
    var ap = h < 12 ? "ص" : "م";
    var hh = h % 12; if (hh === 0) hh = 12;
    return hh + ":" + d2(m) + " " + ap;
  }
  function day(ts) {
    var d = new Date(ts * 1000);
    return d.getDate() + " " + MON[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? " " + d.getFullYear() : "");
  }
  function ago(ts) {
    if (!ts) return "—";
    var s = Math.floor(Date.now() / 1000 - ts);
    if (s < 60) return "الآن";
    if (s < 3600) return "قبل " + Math.floor(s / 60) + " دقيقة";
    if (s < 86400) return "قبل " + Math.floor(s / 3600) + " ساعة";
    if (s < 172800) return "امبارح " + clock(ts);
    if (s < 604800) return "قبل " + Math.floor(s / 86400) + " أيام";
    return day(ts);
  }
  function full(ts) { return ts ? day(ts) + " · " + clock(ts) : "—"; }

  function api(path, body) {
    var o = { credentials: "same-origin", headers: {} };
    if (body !== undefined) {
      o.method = "POST";
      o.headers["content-type"] = "application/json";
      o.body = JSON.stringify(body);
    }
    return fetch("/api/admin/" + path, o).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok || (d && d.error && !d.ok)) {
          var e = new Error((d && d.message) || "حصلت مشكلة (" + r.status + ")");
          e.data = d; e.status = r.status;
          throw e;
        }
        return d;
      });
    });
  }

  function toast(msg, kind) {
    var w = $("#toasts");
    var t = document.createElement("div");
    t.className = "toast" + (kind ? " " + kind : "");
    t.textContent = msg;
    w.appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; t.style.transition = "opacity .2s"; }, 2400);
    setTimeout(function () { t.remove(); }, 2700);
  }

  var ROLES = { student: "طالب", teacher: "معلم", mod: "مشرف", admin: "أدمن" };
  var BADGES = { founder: "المؤسس", verified: "موثّق", teacher: "معلم" };
  function badgePill(b) {
    if (!b) return "";
    var i = b === "founder" ? "award" : b === "verified" ? "shield" : "teacher";
    return '<span class="pill ' + b + '">' + ic(i) + BADGES[b] + "</span>";
  }
  function rolePill(r) {
    if (!r || r === "student") return "";
    return '<span class="pill role-' + r + '">' + ROLES[r] + "</span>";
  }
  function av(u, cls) {
    if (u && u.uname && Number(u.av) > 0) return '<img class="av ' + (cls || "") + '" src="/api/av?u=' + encodeURIComponent(u.uname) + "&v=" + u.av + '" alt="">';
    var n = (u && (u.name || u.uname)) || "؟";
    return '<span class="av ' + (cls || "") + '">' + esc(n.trim().charAt(0)) + "</span>";
  }

  /* ---------- shell ---------- */
  var NAV = [
    { k: "overview", t: "نظرة عامة", i: "grid" },
    { k: "users", t: "المستخدمين", i: "users" },
    { k: "content", t: "المحتوى", i: "chat" },
    { k: "reports", t: "البلاغات", i: "flag" },
    { k: "badges", t: "الشارات", i: "award" },
    { k: "announce", t: "الإعلانات", i: "mega" },
    { k: "log", t: "سجل التعديلات", i: "log" }
  ];
  var COUNTS = { reports: 0 };

  function paintShell() {
    var m = S.me;
    $("#nav").innerHTML = NAV.map(function (n) {
      var c = n.k === "reports" && COUNTS.reports ? '<span class="ct">' + COUNTS.reports + "</span>" : "";
      return '<button type="button" data-nav="' + n.k + '">' + ic(n.i) + "<span>" + n.t + "</span>" + c + "</button>";
    }).join("");
    $("#me").innerHTML =
      (m.uname && Number(m.av) > 0 ? '<img class="av" src="/api/av?u=' + encodeURIComponent(m.uname) + "&v=" + m.av + '" alt="">' : '<span class="av">' + esc((m.name || "؟").charAt(0)) + "</span>") +
      '<div style="min-width:0"><div class="nm">' + esc(m.name) + '</div><div class="rl">' +
      (m.owner ? "المؤسس · أدمن" : ROLES[m.role] || m.role) + "</div></div>";
    $("#theme").innerHTML = document.documentElement.getAttribute("data-theme") === "dark" ? ic("sun") : ic("moon");
    var site = $('.rail-row a.icobtn');
    if (site) site.innerHTML = ic("ext");
    $("#menu").innerHTML = ic("menu");
    $("#refresh").innerHTML = ic("refresh");
  }

  function setRoute() {
    var h = (location.hash || "#/overview").replace(/^#\/?/, "");
    var parts = h.split("/");
    S.route = parts[0] || "overview";
    if (S.route === "content") S.thread = parts[1] ? decodeURIComponent(parts[1]) : "";
    var item = NAV.filter(function (n) { return n.k === S.route; })[0] || NAV[0];
    S.route = item.k;
    var btns = document.querySelectorAll("#nav button");
    for (var i = 0; i < btns.length; i++) btns[i].setAttribute("aria-current", btns[i].getAttribute("data-nav") === S.route ? "true" : "false");
    $("#ttl").textContent = item.t;
    $("#sub").textContent = "";
    render();
  }

  function render() {
    var v = $("#view");
    if (S.route === "overview") return renderOverview(v);
    if (S.route === "users") return renderUsers(v);
    if (S.route === "content") return renderContent(v);
    if (S.route === "reports") return renderReports(v);
    if (S.route === "badges") return renderBadges(v);
    if (S.route === "announce") return renderAnnounce(v);
    if (S.route === "log") return renderLog(v);
  }
  function loading(v) {
    v.innerHTML = '<div class="card"><div class="bd pad">' +
      '<div class="sk" style="width:40%;margin-bottom:12px"></div><div class="sk" style="width:80%;margin-bottom:8px"></div><div class="sk" style="width:60%"></div>' +
      "</div></div>";
  }
  function fail(v, e) {
    v.innerHTML = '<div class="card"><div class="empty">' + ic("flag") + "<div>" + esc(e && e.message ? e.message : "مش عارفين نجيب البيانات.") + "</div></div></div>";
  }

  /* ---------- overview ---------- */
  function renderOverview(v) {
    loading(v);
    api("overview").then(function (d) {
      COUNTS.reports = d.reportsOpen;
      paintShell();
      var maxM = 1;
      d.series.forEach(function (s) { if (s.msgs > maxM) maxM = s.msgs; });
      var bars = d.series.map(function (s) {
        var h = Math.max(2, Math.round((s.msgs / maxM) * 76));
        return '<div class="col"><div class="bar m" style="height:' + h + 'px"></div><div class="day">' + day(s.d).split(" ")[0] + "</div></div>";
      }).join("");
      var latest = d.latest.map(function (u) {
        return '<div class="row u" data-user="' + esc(u.id) + '" style="cursor:pointer">' + av(u) +
          '<div style="min-width:0"><div class="nm">' + esc(u.name) + "</div>" +
          '<div class="hd2"><span class="u2">' + (u.uname ? "@" + esc(u.uname) : "من غير اسم مستخدم") + "</span></div></div>" +
          '<span class="when hide-sm">' + ago(u.created_at) + "</span><span></span></div>";
      }).join("") || '<div class="empty">مفيش حسابات جديدة.</div>';
      var reps = d.reports.map(function (r) {
        return '<div class="row r" data-report="' + r.id + '" style="cursor:pointer">' +
          '<div style="min-width:0"><div class="nm">' + esc(r.target_uname ? "@" + r.target_uname : r.target_name || "طالب") + "</div>" +
          '<div class="hd2"><span>' + esc(String(r.snapshot || r.reason || "").slice(0, 70)) + "</span></div></div>" +
          '<span class="when">' + ago(r.created_at) + "</span></div>";
      }).join("") || '<div class="empty">' + ic("check") + "<div>مفيش بلاغات مفتوحة.</div></div>";

      v.innerHTML =
        '<div class="kpis">' +
        kpi("users", "المستخدمين", num(d.users), "النهاردة +" + num(d.usersToday) + " · الأسبوع +" + num(d.usersWeek)) +
        kpi("chat", "الرسايل", num(d.msgs), "النهاردة " + num(d.msgsToday)) +
        kpi("flag", "بلاغات مفتوحة", num(d.reportsOpen), "محتاجة قرار", d.reportsOpen > 0) +
        kpi("users", "تفاعل الأسبوع", num(d.activeWeek), "حساب كتب رسالة · " + num(d.groups) + " مجموعة") +
        "</div>" +
        '<div class="two">' +
        '<div class="card"><div class="hd"><h2>الحركة آخر 7 أيام</h2><span class="sp"></span><span class="tagline">' + num(d.msgsToday) + " رسالة النهاردة</span></div>" +
        '<div class="spark">' + bars + "</div>" +
        '<div class="legend"><span><i style="background:var(--nile)"></i>رسايل</span><span><i style="background:var(--goldfill)"></i>حسابات جديدة</span></div>' +
        "</div>" +
        '<div class="card"><div class="hd"><h2>محتاج قرار</h2><span class="sp"></span><button class="more" data-nav="reports">الكل</button></div><div class="bd">' + reps + "</div></div>" +
        "</div>" +
        '<div class="card"><div class="hd"><h2>أحدث الحسابات</h2><span class="sp"></span><button class="more" data-nav="users">كل المستخدمين</button></div><div class="bd">' + latest + "</div></div>" +
        '<div class="card"><div class="bd pad"><div class="tagline">' + ic("shield") + " الكتم والحظر والقفل هنا بيمنعوا الكتابة فعليًا في الشات، مش مجرد علامة." +
        (d.banned || d.muted ? " · " + num(d.banned) + " محظور، " + num(d.muted) + " مكتوم دلوقتي." : "") + "</div></div></div>";
    }).catch(function (e) { fail(v, e); });
  }
  function kpi(i, lb, val, dt, alert) {
    return '<div class="kpi' + (alert ? " alert" : "") + '"><div class="lb">' + ic(i) + lb + "</div><b>" + val + '</b><div class="dt">' + dt + "</div></div>";
  }

  /* ---------- users ---------- */
  function renderUsers(v) {
    var roles = [["", "الكل"], ["student", "طلبة"], ["teacher", "معلمين"], ["mod", "مشرفين"], ["admin", "أدمن"]];
    var chips = roles.map(function (r) {
      return '<button type="button" data-role="' + r[0] + '" aria-pressed="' + (S.role === r[0]) + '">' + r[1] + "</button>";
    }).join("");
    v.innerHTML = '<div class="card"><div class="chips">' + chips + "</div>" +
      '<div class="bd" id="ulist">' + '<div class="empty">بنحمّل…</div>' + "</div></div>";
    loadUsers();
  }
  function loadUsers() {
    var box = $("#ulist");
    if (!box) return;
    var q = "users?q=" + encodeURIComponent(S.q) + "&role=" + encodeURIComponent(S.role);
    api(q).then(function (d) {
      if (!d.users.length) { box.innerHTML = '<div class="empty">' + ic("users") + "<div>مفيش حد بالبحث ده.</div></div>"; return; }
      box.innerHTML = d.users.map(function (u) {
        return '<div class="row u" data-user="' + esc(u.id) + '" style="cursor:pointer">' +
          av(u) +
          '<div style="min-width:0"><div class="nm">' + esc(u.name) + rolePill(u.role) + (u.badges || []).map(badgePill).join("") +
          (u.banned ? '<span class="pill danger">محظور</span>' : u.muted_until > d.now ? '<span class="pill warn">مكتوم</span>' : "") + "</div>" +
          '<div class="hd2"><span class="u2">' + (u.uname ? "@" + esc(u.uname) : "—") + "</span>" +
          '<span class="hide-sm">' + esc(u.email || "") + "</span></div></div>" +
          '<span class="mut hide-sm num">' + num(u.n) + " رسالة</span>" +
          '<span class="when">' + ago(u.created_at) + "</span></div>";
      }).join("");
      $("#sub").textContent = num(d.count) + " حساب";
    }).catch(function (e) { box.innerHTML = '<div class="empty">' + esc(e.message) + "</div>"; });
  }

  function openUser(id) {
    var sh = $("#sheet"), inn = $("#sheet-in");
    sh.hidden = false;
    inn.innerHTML = '<div class="sheet-hd"><h3>الحساب</h3><span style="flex:1"></span><button class="icobtn" data-close>' + ic("x") + '</button></div><div class="sheet-bd"><div class="sk" style="width:50%;margin-bottom:10px"></div><div class="sk" style="width:80%"></div></div>';
    api("user?id=" + encodeURIComponent(id)).then(function (d) {
      var u = d.user, now = d.now;
      var roleBtns = Object.keys(ROLES).map(function (r) {
        return '<button type="button" class="b ' + (d.role === r ? "" : "ghost") + ' sm" data-urole="' + r + '">' + ROLES[r] + "</button>";
      }).join("");
      var badgeBtns = Object.keys(BADGES).map(function (b) {
        var on = (d.badges || []).indexOf(b) >= 0;
        return '<button type="button" class="b ' + (on ? "" : "ghost") + ' sm" data-ubadge="' + b + '" data-on="' + (on ? "1" : "0") + '">' + (on ? ic("check") : "") + BADGES[b] + "</button>";
      }).join("");
      var muted = d.muted_until > now;
      var recent = (d.recent || []).map(function (m) {
        return '<div class="msg"><div></div><div><div class="meta"><span>' + ago(m.created_at) + "</span><span>·</span><span>" + (m.thread_id === "c-room" ? "الساحة" : esc(m.thread_id)) + "</span></div>" +
          '<div class="body-txt">' + esc(String(m.body || "").slice(0, 180)) + "</div></div></div>";
      }).join("") || '<div class="mut">مفيش رسايل.</div>';
      inn.innerHTML =
        '<div class="sheet-hd">' + av({ uname: d.uname, name: u.name, av: d.av }) +
        '<div style="min-width:0"><div class="nm">' + esc(u.name) + rolePill(d.role) + (d.badges || []).map(badgePill).join("") + "</div>" +
        '<div class="hd2"><span class="u2">' + (d.uname ? "@" + esc(d.uname) : "من غير اسم مستخدم") + "</span></div></div>" +
        '<span style="flex:1"></span><button class="icobtn" data-close>' + ic("x") + "</button></div>" +
        '<div class="sheet-bd">' +
        '<dl class="kv">' +
        "<dt>الإيميل</dt><dd>" + esc(u.email || "—") + (u.google ? ' <span class="pill">جوجل</span>' : "") + "</dd>" +
        "<dt>انضم</dt><dd>" + full(u.created_at) + "</dd>" +
        "<dt>آخر نشاط</dt><dd>" + (d.lastAt ? ago(d.lastAt) : "—") + "</dd>" +
        "<dt>الرسايل</dt><dd>" + num(d.msgs) + "</dd>" +
        "<dt>محادثات</dt><dd>" + num(d.threads) + (d.roomMod ? ' · <span class="pill role-mod">مشرف ساحة</span>' : "") + "</dd>" +
        "<dt>أسئلة محلولة</dt><dd>" + num(d.answered) + "</dd>" +
        "<dt>بلاغات ضده</dt><dd>" + (d.openReports ? '<span class="pill danger">' + num(d.openReports) + " مفتوح</span>" : "مفيش") + "</dd>" +
        (muted ? "<dt>مكتوم لحد</dt><dd>" + full(d.muted_until) + "</dd>" : "") +
        (d.banned ? '<dt>الحالة</dt><dd><span class="pill danger">محظور</span></dd>' : "") +
        "</dl>" +
        '<div class="sect">الدور</div><div class="acts-grid">' + roleBtns + "</div>" +
        '<div class="sect">الشارات</div><div class="acts-grid">' + badgeBtns + "</div>" +
        '<div class="sect">الكتم</div><div class="acts-grid">' +
        '<button class="b ghost sm" data-umute="60">ساعة</button>' +
        '<button class="b ghost sm" data-umute="1440">24 ساعة</button>' +
        '<button class="b ghost sm" data-umute="10080">أسبوع</button>' +
        '<button class="b ghost sm" data-umute="0">' + (muted ? "فك الكتم" : "كتم دائم") + "</button>" +
        "</div>" +
        '<div class="sect">الحظر</div><div class="acts-grid">' +
        (d.banned ? '<button class="b ghost sm" data-uban="0">' + ic("unlock") + "فك الحظر</button>"
          : '<button class="b danger sm" data-uban="1">' + ic("ban") + "حظر الحساب</button>") +
        '<button class="b danger sm" data-udelete="1">' + ic("trash") + "حذف الحساب</button>" +
        "</div>" +
        '<div class="sect">ملاحظة داخلية</div>' +
        '<div class="fld"><textarea id="unote" placeholder="ملاحظة للإدارة بس">' + esc(d.note) + "</textarea></div>" +
        '<button class="b ghost sm" data-unote="1">حفظ الملاحظة</button>' +
        '<div class="sect">آخر رسايله</div><div class="bd" style="padding:0">' + recent + "</div>" +
        "</div>";
      inn.setAttribute("data-id", id);
      inn.setAttribute("data-name", u.name || "");
    }).catch(function (e) { inn.innerHTML = '<div class="sheet-bd"><div class="empty">' + esc(e.message) + "</div></div>"; });
  }
  function closeSheet() { $("#sheet").hidden = true; $("#sheet-in").innerHTML = ""; }

  function userAction(body, okMsg) {
    var id = $("#sheet-in").getAttribute("data-id");
    body.id = id;
    return api("user", body).then(function (d) {
      toast(okMsg || "اتعمل", "good");
      if (body.action !== "delete") openUser(id);
      if (S.route === "users") loadUsers();
      return d;
    }).catch(function (e) { toast(e.message, "bad"); throw e; });
  }

  /* ---------- content ---------- */
  var KINDS = { room: "الساحة", group: "مجموعة", dm: "محادثة" };
  function renderContent(v) {
    if (S.thread) return renderThread(v);
    loading(v);
    api("threads").then(function (d) {
      var rows = d.threads.map(function (t) {
        var title = t.id === "c-room" ? "ساحة ذاكر" : (t.kind === "dm" ? "محادثة ثنائية" : (t.title || "مجموعة"));
        return '<div class="row u" data-thread="' + esc(t.id) + '" style="cursor:pointer;grid-template-columns:1fr auto auto">' +
          '<div style="min-width:0"><div class="nm">' + esc(title) +
          ' <span class="pill">' + (KINDS[t.kind] || t.kind) + "</span>" +
          (t.closed ? '<span class="pill danger">' + ic("lock") + "مقفولة</span>" : "") +
          (t.pinned ? '<span class="pill ok">' + ic("pin") + "مثبّت</span>" : "") + "</div>" +
          '<div class="hd2"><span>' + num(t.members) + " عضو · " + num(t.msgs) + " رسالة</span>" +
          (t.last_text ? "<span>· " + esc(String(t.last_text).slice(0, 50)) + "</span>" : "") + "</div></div>" +
          '<span class="when hide-sm">' + (t.lastAt ? ago(t.lastAt) : "—") + "</span>" +
          '<span class="mut">›</span></div>';
      }).join("") || '<div class="empty">مفيش محادثات.</div>';
      v.innerHTML = '<div class="card"><div class="hd"><h2>الساحات والمحادثات</h2><span class="sp"></span><span class="tagline">' + num(d.threads.length) + ' مكان</span></div><div class="bd">' + rows + '</div></div>';
    }).catch(function (e) { fail(v, e); });
  }
  function renderThread(v) {
    loading(v);
    api("messages?thread=" + encodeURIComponent(S.thread) + "&q=" + encodeURIComponent(S.q)).then(function (d) {
      var msgs = d.msgs.map(function (m) {
        var who = m.user_id === "zika" ? "زيكا" : m.user_id === "sys" ? "النظام" : (m.uname ? "@" + m.uname : m.name || "طالب");
        var pinned = d.pinned && Number(d.pinned) === Number(m.id);
        return '<div class="msg" data-mid="' + m.id + '">' +
          '<div class="acts"><button class="icobtn" data-delmsg="' + m.id + '" title="حذف">' + ic("trash") + "</button>" +
          '<button class="icobtn" data-pinmsg="' + m.id + '" data-pinned="' + (pinned ? "1" : "0") + '" title="' + (pinned ? "شيل التثبيت" : "تثبيت") + '">' + ic("pin") + "</button></div>" +
          '<div style="min-width:0"><div class="meta"><b style="font-weight:600;color:var(--ink)">' + esc(who) + "</b><span>" + ago(m.created_at) + "</span>" +
          (pinned ? '<span class="pill ok">' + ic("pin") + "مثبّت</span>" : "") +
          (m.kind !== "text" ? '<span class="pill">' + (m.kind === "image" ? "صورة" : m.kind === "file" ? "ملف" : m.kind) + "</span>" : "") +
          "</div>" + '<div class="body-txt">' + esc(String(m.body || "").slice(0, 400)) + "</div></div></div>";
      }).join("") || '<div class="empty">مفيش رسايل.</div>';
      v.innerHTML =
        '<div class="card"><div class="hd"><button class="icobtn" data-back="1">›</button><h2>' +
        (S.thread === "c-room" ? "ساحة ذاكر" : esc(S.threadTitle || S.thread)) + '</h2><span class="sp"></span>' +
        "</div>" +
        '<div class="chips"><input id="mq" type="search" placeholder="دوّر في الرسايل" value="' + esc(S.q) + '" style="flex:1;min-height:34px;border:1px solid var(--line);border-radius:999px;padding:0 12px;background:var(--paper);font-size:13px">' +
        '<button class="b ghost sm" data-close-room="1">قفل المكان</button><button class="b ghost sm" data-open-room="1">فتح المكان</button></div>' +
        '<div class="bd pad" style="padding-top:6px">' + msgs + "</div></div>";
    }).catch(function (e) { fail(v, e); });
  }

  /* ---------- reports ---------- */
  function renderReports(v) {
    loading(v);
    api("reports?state=" + encodeURIComponent(S.rstate)).then(function (d) {
      var chips = [["open", "مفتوحة"], ["all", "الكل"]].map(function (r) {
        return '<button type="button" data-rstate="' + r[0] + '" aria-pressed="' + (S.rstate === r[0]) + '">' + r[1] + "</button>";
      }).join("");
      var cards = d.reports.map(function (r) {
        var open = r.state === "open";
        return '<div class="card" data-rid="' + r.id + '"><div class="hd">' +
          '<span class="dot ' + (open ? "open" : r.state === "ignored" ? "ign" : "done") + '"></span>' +
          "<h2>" + esc(r.reporter_uname ? "@" + r.reporter_uname : r.reporter_name || "طالب") + " بلّغ عن " +
          esc(r.target_uname ? "@" + r.target_uname : r.target_name || "طالب") + "</h2><span class=\"sp\"></span>" +
          '<span class="when">' + ago(r.created_at) + "</span></div>" +
          '<div class="bd pad">' +
          (r.reason ? '<div class="mut" style="margin-bottom:6px">السبب: ' + esc(r.reason) + "</div>" : "") +
          '<div class="body-txt" style="background:var(--paper2);border-radius:10px;padding:10px 12px">' + esc(String(r.snapshot || "—").slice(0, 300)) + "</div>" +
          '<div class="hd2" style="margin-top:8px"><span>' + (r.thread_title ? esc(r.thread_title) : r.thread_id === "c-room" ? "الساحة" : esc(r.thread_id)) + "</span>" +
          '<span>· رسالة #' + num(r.msg_id) + "</span>" +
          (r.msg_exists ? "" : ' <span class="pill">اتمسحت</span>') +
          (r.target_open > 1 ? ' <span class="pill danger">' + num(r.target_open) + " بلاغ مفتوح ضده</span>" : "") +
          (open ? "" : ' <span class="pill">' + (r.decision === "ignore" ? "اتجاهل" : r.decision === "delete" ? "اتمسح" : r.decision === "mute" ? "اتكتم" : r.decision === "ban" ? "اتحظر" : "اتقفل") + "</span>") +
          "</div>" +
          (open ? '<div class="acts-grid" style="margin-top:12px">' +
            '<button class="b ghost sm" data-rid-act="ignore" data-id="' + r.id + '">' + ic("x") + "تجاهل</button>" +
            '<button class="b ghost sm" data-rid-act="delete" data-id="' + r.id + '">' + ic("trash") + "حذف المحتوى</button>" +
            '<button class="b ghost sm" data-rid-act="mute" data-id="' + r.id + '">' + ic("mute") + "كتم 24 ساعة</button>" +
            '<button class="b danger sm" data-rid-act="ban" data-id="' + r.id + '">' + ic("ban") + "حظر</button>" +
            "</div>" : "") +
          "</div></div>";
      }).join("") || '<div class="card"><div class="empty">' + ic("check") + "<div>مفيش بلاغات هنا.</div></div></div>";
      v.innerHTML = '<div class="card"><div class="chips">' + chips + "</div></div>" + cards;
    }).catch(function (e) { fail(v, e); });
  }

  /* ---------- badges ---------- */
  function renderBadges(v) {
    loading(v);
    api("badges").then(function (d) {
      var groups = { founder: [], verified: [], teacher: [] };
      var staff = [];
      d.people.forEach(function (p) {
        var any = false;
        (p.badges || []).forEach(function (b) { if (groups[b]) { groups[b].push(p); any = true; } });
        if (!any && (p.role === "admin" || p.role === "mod")) staff.push(p);
      });
      function list(arr) {
        return arr.map(function (p) {
          return '<div class="row u" data-user="' + esc(p.id) + '" style="cursor:pointer">' + av(p) +
            '<div style="min-width:0"><div class="nm">' + esc(p.name) + (p.badges || []).map(badgePill).join("") + "</div>" +
            '<div class="hd2"><span class="u2">' + (p.uname ? "@" + esc(p.uname) : "—") + "</span></div></div>" +
            '<span class="when">' + (ROLES[p.role] || "") + "</span><span></span></div>";
        }).join("") || '<div class="empty">محدش لسه.</div>';
      }
      v.innerHTML =
        '<div class="card"><div class="hd"><h2>' + badgePill("founder") + ' المؤسس</h2><span class="sp"></span><span class="tagline">' + num(groups.founder.length) + "</span></div><div class=\"bd\">" + list(groups.founder) + "</div></div>" +
        '<div class="card"><div class="hd"><h2>' + badgePill("verified") + ' موثّق</h2><span class="sp"></span><span class="tagline">' + num(groups.verified.length) + "</span></div><div class=\"bd\">" + list(groups.verified) + "</div></div>" +
        '<div class="card"><div class="hd"><h2>' + badgePill("teacher") + ' معلم</h2><span class="sp"></span><span class="tagline">' + num(groups.teacher.length) + "</span></div><div class=\"bd\">" + list(groups.teacher) + "</div></div>" +
        '<div class="card"><div class="hd"><h2>إدارة ومشرفين</h2></div><div class="bd">' + list(staff) + "</div></div>" +
        '<div class="card"><div class="bd pad"><div class="tagline">' + ic("award") + " الشارات بتتحدد من صفحة الحساب في تبويب المستخدمين، وبتظهر في الشات والبروفايل من نفس البيانات.</div></div></div>";
    }).catch(function (e) { fail(v, e); });
  }

  /* ---------- announcements ---------- */
  function renderAnnounce(v) {
    loading(v);
    api("announce").then(function (d) {
      var items = d.items.map(function (a) {
        return '<div class="row r" style="grid-template-columns:1fr auto;align-items:start">' +
          '<div style="min-width:0"><div class="body-txt">' + esc(a.body) + "</div>" +
          '<div class="hd2"><span class="pill ' + (a.kind === "warn" ? "warn" : a.kind === "good" ? "ok" : "") + '">' + (a.kind === "warn" ? "تنبيه" : a.kind === "good" ? "بشرى" : "خبر") + "</span>" +
          '<span>' + (a.active ? "ظاهر دلوقتي" : "متوقف") + "</span>" +
          (a.until ? "<span>· لحد " + day(a.until) + "</span>" : "") +
          '<span>· ' + ago(a.created_at) + "</span></div></div>" +
          '<div style="display:flex;gap:4px"><button class="b ghost sm" data-ann-toggle="' + a.id + '">' + (a.active ? "وقف" : "شغّل") + "</button>" +
          '<button class="b danger sm" data-ann-del="' + a.id + '">' + ic("trash") + "</button></div></div>";
      }).join("") || '<div class="empty">مفيش إعلانات.</div>';
      v.innerHTML =
        '<div class="card"><div class="hd"><h2>إعلان جديد</h2></div><div class="bd pad">' +
        '<div class="fld"><span>النص</span><textarea id="anbody" maxlength="240" placeholder="مثال: امتحان الفيزياء التجريبي الجمعة 8 بالليل."></textarea></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<label class="fld" style="flex:1;min-width:130px"><span>النوع</span><select id="ankind"><option value="info">خبر</option><option value="warn">تنبيه</option><option value="good">بشرى</option></select></label>' +
        '<label class="fld" style="flex:1;min-width:130px"><span>يختفي بعد (ساعات، 0 = مفتوح)</span><input id="anuntil" type="number" min="0" step="1" value="0"></label>' +
        "</div>" +
        '<button class="b" id="anadd">' + ic("mega") + "انشر الإعلان</button>" +
        "</div></div>" +
        '<div class="card"><div class="hd"><h2>الإعلانات</h2><span class="sp"></span><span class="tagline">' + num(d.items.length) + "</span></div><div class=\"bd\">" + items + "</div></div>";
    }).catch(function (e) { fail(v, e); });
  }

  /* ---------- audit log ---------- */
  var ACT = {
    role: "تغيير دور", badge_on: "شهادة", badge_off: "شيل شهادة", mute: "كتم", unmute: "فك كتم",
    ban: "حظر", unban: "فك حظر", delete_user: "حذف حساب", note: "ملاحظة",
    msg_delete: "حذف رسالة", pin: "تثبيت", unpin: "شيل تثبيت",
    room_close: "قفل مكان", room_open: "فتح مكان",
    report_ignore: "تجاهل بلاغ", report_delete: "حذف بسبب بلاغ", report_mute: "كتم بسبب بلاغ", report_ban: "حظر بسبب بلاغ",
    announce_new: "إعلان جديد", announce_on: "تشغيل إعلان", announce_off: "وقف إعلان", announce_del: "حذف إعلان"
  };
  function renderLog(v) {
    loading(v);
    api("log?limit=120").then(function (d) {
      var rows = d.log.map(function (x) {
        return '<div class="row r" style="grid-template-columns:1fr auto"><div style="min-width:0">' +
          '<div class="nm">' + esc(ACT[x.action] || x.action) + (x.target_name ? ' <span class="mut">· ' + esc(x.target_name) + "</span>" : "") + "</div>" +
          '<div class="hd2"><span>' + esc(x.actor_name || "—") + "</span>" + (x.detail ? "<span>· " + esc(x.detail.slice(0, 90)) + "</span>" : "") + "</div></div>" +
          '<span class="when">' + full(x.at) + "</span></div>";
      }).join("") || '<div class="empty">لسه مفيش عمليات.</div>';
      v.innerHTML = '<div class="card"><div class="hd"><h2>سجل التعديلات</h2><span class="sp"></span><span class="tagline">آخر ' + num(d.log.length) + " عملية</span></div><div class=\"bd\">" + rows + "</div></div>";
    }).catch(function (e) { fail(v, e); });
  }

  /* ---------- dialog ---------- */
  function confirmBox(title, text, okLabel, danger) {
    return new Promise(function (resolve) {
      var dlg = $("#dlg");
      $("#dlg-in").innerHTML = "<h3>" + esc(title) + "</h3><p>" + esc(text) + "</p>" +
        '<div class="acts"><button class="b ' + (danger ? "danger" : "") + '" id="dlg-ok">' + esc(okLabel || "تأكيد") + "</button>" +
        '<button class="b ghost" id="dlg-no">إلغاء</button></div>';
      dlg.hidden = false;
      function done(v) { dlg.hidden = true; $("#dlg-in").innerHTML = ""; resolve(v); }
      $("#dlg-ok").onclick = function () { done(true); };
      $("#dlg-no").onclick = function () { done(false); };
      dlg.onclick = function (e) { if (e.target === dlg) done(false); };
    });
  }

  /* ---------- events ---------- */
  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("[data-nav],[data-user],[data-report],[data-thread],[data-back],[data-delmsg],[data-pinmsg],[data-close-room],[data-open-room],[data-rid-act],[data-urole],[data-ubadge],[data-umute],[data-uban],[data-udelete],[data-unote],[data-ann-toggle],[data-ann-del],[data-rstate],[data-role],[data-close]") : null;
    if (!t) return;

    if (t.hasAttribute("data-close")) { closeSheet(); return; }
    if (t.hasAttribute("data-nav")) { location.hash = "#/" + t.getAttribute("data-nav"); $("#rail").classList.remove("open"); $("#scrim").hidden = true; return; }
    if (t.hasAttribute("data-rstate")) { S.rstate = t.getAttribute("data-rstate"); render(); return; }
    if (t.hasAttribute("data-role")) { S.role = t.getAttribute("data-role"); render(); return; }
    if (t.hasAttribute("data-user")) { openUser(t.getAttribute("data-user")); return; }
    if (t.hasAttribute("data-report")) { location.hash = "#/reports"; return; }
    if (t.hasAttribute("data-thread")) {
      var id = t.getAttribute("data-thread");
      S.thread = id; S.threadTitle = ""; S.q = "";
      location.hash = "#/content/" + encodeURIComponent(id);
      return;
    }
    if (t.hasAttribute("data-back")) { S.thread = ""; S.q = ""; location.hash = "#/content"; return; }

    if (t.hasAttribute("data-delmsg")) {
      var mid = t.getAttribute("data-delmsg");
      confirmBox("حذف الرسالة", "هتتشال من الشات خالص، وبتتسجل في السجل.", "احذف", true).then(function (ok) {
        if (!ok) return;
        api("message", { mid: mid, action: "delete" }).then(function () { toast("اتمسحت", "good"); render(); }).catch(function (er) { toast(er.message, "bad"); });
      });
      return;
    }
    if (t.hasAttribute("data-pinmsg")) {
      var pm = t.getAttribute("data-pinmsg");
      var isPinned = t.getAttribute("data-pinned") === "1";
      api("message", { mid: pm, action: isPinned ? "unpin" : "pin" }).then(function () { toast(isPinned ? "اتشال التثبيت" : "اتثبتت", "good"); render(); }).catch(function (er) { toast(er.message, "bad"); });
      return;
    }
    if (t.hasAttribute("data-close-room") || t.hasAttribute("data-open-room")) {
      var close = t.hasAttribute("data-close-room");
      confirmBox(close ? "قفل المكان" : "فتح المكان", close ? "محدش هيعرف يبعت هنا لحد ما تفتحه تاني." : "هيرجع يشتغل عادي.", close ? "اقفل" : "افتح", close).then(function (ok) {
        if (!ok) return;
        api("thread", { thread: S.thread, action: close ? "close" : "open" }).then(function () { toast(close ? "اتقفل" : "اتفتح", "good"); render(); }).catch(function (er) { toast(er.message, "bad"); });
      });
      return;
    }
    if (t.hasAttribute("data-rid-act")) {
      var act = t.getAttribute("data-rid-act"), rid = t.getAttribute("data-id");
      var label = { ignore: "تجاهل البلاغ", delete: "حذف المحتوى", mute: "كتم 24 ساعة", ban: "حظر الحساب" }[act];
      confirmBox(label, "القرار ده بيتسجل في السجل ومش بيترجع لوحده.", label, act === "ban" || act === "delete").then(function (ok) {
        if (!ok) return;
        api("report", { id: rid, decision: act }).then(function () { toast("اتعمل", "good"); render(); }).catch(function (er) { toast(er.message, "bad"); });
      });
      return;
    }
    if (t.hasAttribute("data-urole")) { userAction({ action: "role", value: t.getAttribute("data-urole") }, "الدور اتغير"); return; }
    if (t.hasAttribute("data-ubadge")) {
      var on = t.getAttribute("data-on") !== "1";
      userAction({ action: "badge", badge: t.getAttribute("data-ubadge"), on: on }, on ? "الشارة اتضافت" : "الشارة اتشالت");
      return;
    }
    if (t.hasAttribute("data-umute")) {
      var mins = parseInt(t.getAttribute("data-umute"), 10) || 0;
      userAction({ action: "mute", minutes: mins }, mins ? "اتكتم " + (mins >= 1440 ? Math.round(mins / 1440) + " يوم" : mins + " دقيقة") : "اتفك الكتم");
      return;
    }
    if (t.hasAttribute("data-uban")) {
      var banOn = t.getAttribute("data-uban") === "1";
      confirmBox(banOn ? "حظر الحساب" : "فك الحظر", banOn ? "مش هيعرف يكتب ولا يبعت في أي مكان." : "هيرجع يكتب عادي.", banOn ? "احظر" : "افك", banOn).then(function (ok) {
        if (!ok) return;
        userAction({ action: "ban", on: banOn }, banOn ? "اتحظر" : "اتفك");
      });
      return;
    }
    if (t.hasAttribute("data-udelete")) {
      var nm = $("#sheet-in").getAttribute("data-name") || "";
      var dlg = $("#dlg");
      $("#dlg-in").innerHTML = "<h3>حذف الحساب</h3><p>هيتشال الحساب وكل رسايله وتقدمه، ومش بيرجع. اكتب «حذف» أو اسم الحساب للتأكيد.</p>" +
        '<div class="fld"><input id="delconf" placeholder="' + esc(nm) + '" autocomplete="off"></div>' +
        '<div class="acts"><button class="b danger" id="dlg-ok">احذف</button><button class="b ghost" id="dlg-no">إلغاء</button></div>';
      dlg.hidden = false;
      $("#dlg-no").onclick = function () { dlg.hidden = true; };
      $("#dlg-ok").onclick = function () {
        var v = ($("#delconf") || {}).value || "";
        dlg.hidden = true;
        userAction({ action: "delete", confirm: v.trim() }, "الحساب اتحذف").then(function () { closeSheet(); if (S.route === "users") loadUsers(); }).catch(function () {});
      };
      return;
    }
    if (t.hasAttribute("data-unote")) {
      userAction({ action: "note", note: ($("#unote") || {}).value || "" }, "الملاحظة اتحفظت");
      return;
    }
    if (t.hasAttribute("data-ann-toggle")) {
      api("announce", { action: "toggle", id: t.getAttribute("data-ann-toggle") }).then(function () { render(); }).catch(function (er) { toast(er.message, "bad"); });
      return;
    }
    if (t.hasAttribute("data-ann-del")) {
      confirmBox("حذف الإعلان", "هيتشال خالص.", "احذف", true).then(function (ok) {
        if (!ok) return;
        api("announce", { action: "delete", id: t.getAttribute("data-ann-del") }).then(function () { toast("اتحذف", "good"); render(); }).catch(function (er) { toast(er.message, "bad"); });
      });
      return;
    }
  });

  document.addEventListener("input", function (e) {
    if (e.target.id === "q") {
      clearTimeout(S.t0);
      S.t0 = setTimeout(function () {
        S.q = e.target.value.trim();
        if (S.route !== "users" && !(S.route === "content" && S.thread)) { location.hash = "#/users"; return; }
        if (S.route === "users") loadUsers();
        else if (S.route === "content" && S.thread) renderThread($("#view"));
      }, 260);
    }
    if (e.target.id === "mq") {
      clearTimeout(S.t0);
      S.t0 = setTimeout(function () { S.q = e.target.value.trim(); renderThread($("#view")); }, 300);
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (!$("#dlg").hidden) { $("#dlg").hidden = true; } else { closeSheet(); $("#rail").classList.remove("open"); $("#scrim").hidden = true; } }
  });

  $("#theme").onclick = function () {
    var d = document.documentElement.getAttribute("data-theme") === "dark";
    document.documentElement.setAttribute("data-theme", d ? "light" : "dark");
    try { localStorage.setItem("zk.theme.v1", d ? "light" : "dark"); } catch (e) {}
    paintShell();
  };
  $("#menu").onclick = function () { $("#rail").classList.add("open"); $("#scrim").hidden = false; };
  $("#scrim").onclick = function () { $("#rail").classList.remove("open"); $("#scrim").hidden = true; };
  $("#refresh").onclick = function () { render(); };
  $("#sheet").onclick = function (e) { if (e.target === $("#sheet")) closeSheet(); };
  window.addEventListener("hashchange", setRoute);

  $("#view").addEventListener("click", function (e) {
    if (e.target.id === "anadd") {
      var body = ($("#anbody") || {}).value || "";
      var kind = ($("#ankind") || {}).value || "info";
      var hrs = parseInt(($("#anuntil") || {}).value || "0", 10) || 0;
      if (!body.trim()) { toast("اكتب نص الإعلان", "bad"); return; }
      api("announce", { action: "create", body: body, kind: kind, until: hrs > 0 ? Math.floor(Date.now() / 1000) + hrs * 3600 : 0 })
        .then(function () { toast("اتنشر", "good"); render(); })
        .catch(function (er) { toast(er.message, "bad"); });
    }
  });

  /* ---------- boot ---------- */
  function gate(msg, href, label) {
    $("#boot").hidden = true;
    $("#gate").hidden = false;
    $("#gate-txt").textContent = msg;
    $("#gate-go").textContent = label || "افتح ذاكر";
    if (href) $("#gate-go").href = href;
  }
  function boot() {
    fetch("/api/admin/me", { credentials: "same-origin" }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, status: r.status, d: d }; });
    }).then(function (res) {
      if (!res.ok) {
        if (res.status === 401) return gate("الصفحة دي للإدارة. ادخل بحسابك من الموقع الأول وبعدين ارجع هنا.", "/", "افتح ذاكر وادخل");
        if (res.status === 403) return gate("الحساب اللي داخل مش أدمن. لو المفروض يبقى معاك صلاحية، كلّم صاحب المنصة.", "/", "ارجع للموقع");
        return gate((res.d && res.d.message) || ("مش عارفين نفتح اللوحة (" + res.status + ")."), "/");
      }
      S.me = res.d.me;
      if (S.me.role !== "admin") return gate("الحساب اللي داخل مش أدمن.", "/");
      $("#boot").hidden = true;
      $("#app").hidden = false;
      paintShell();
      if (!location.hash) location.hash = "#/overview";
      setRoute();
    }).catch(function () { gate("مش عارفين نوصل للسيرفر. جرّب تحديث الصفحة.", "/"); });
  }
  boot();
})();
