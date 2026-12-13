/* Mahattat — client data layer + auth
   Offline-first: everything lands in localStorage instantly, syncs to the
   account when there is one (or under a guest id until the student signs in). */
(function () {
  'use strict';

  var LS_STORE = 'mahattat.store';
  var LS_GUEST = 'mahattat.guestId';
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function arNum(n) {
    n = String(n);
    return n.replace(/\d/g, function (d) { return AR[+d]; }).replace(/,/g, '٬');
  }

  // ---------- identity ----------
  function guestId() {
    var g = localStorage.getItem(LS_GUEST);
    if (!g) {
      g = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
      localStorage.setItem(LS_GUEST, g);
    }
    return g;
  }

  // ---------- local store ----------
  function blank() {
    return { progress: {}, answers: [], mistakes: {}, days: {}, exams: [], km: 0 };
  }
  function load() {
    try { return Object.assign(blank(), JSON.parse(localStorage.getItem(LS_STORE) || '{}')); }
    catch (e) { return blank(); }
  }
  function save(s) { localStorage.setItem(LS_STORE, JSON.stringify(s)); }

  var pending = { progress: {}, answers: [], mistakes: [], days: [], exams: [] };

  function cairoDay(ts) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(ts ? new Date(ts) : new Date());
  }

  // ---------- recording ----------
  window.mahattatRecord = function (ev) {
    // ev: {qid, ok, subject, lesson}
    var s = load();
    var now = Date.now();
    var qid = String(ev.qid || 'unknown');
    s.answers.push({ qid: qid, ok: !!ev.ok, ts: now });
    pending.answers.push({ qid: qid, ok: !!ev.ok, ts: now });
    s.km += 1;
    var day = cairoDay();
    s.days[day] = (s.days[day] || 0) + 1;
    if (pending.days.indexOf(day) < 0) pending.days.push(day);
    if (ev.subject && ev.lesson) {
      var k = ev.subject + '|' + ev.lesson;
      var p = s.progress[k] || { subject: ev.subject, lesson: ev.lesson, answered: 0, correct: 0, pct: 0 };
      p.answered++; if (ev.ok) p.correct++;
      p.pct = Math.round(100 * p.correct / p.answered);
      s.progress[k] = p; pending.progress[k] = p;
    }
    if (!ev.ok) {
      var m = s.mistakes[qid] || { qid: qid, tries: 0, fixed: false, note: ev.lesson || '' };
      m.tries++; m.fixed = false; m.note = ev.lesson || m.note;
      s.mistakes[qid] = m; pending.mistakes[qid] = { qid: qid, tries: m.tries, note: m.note };
    } else if (s.mistakes[qid] && !s.mistakes[qid].fixed) {
      s.mistakes[qid].fixed = true;
      pending.mistakes[qid] = { qid: qid, fixed: true };
    }
    save(s);
    renderMe();
    schedulePush();
  };

  window.mahattatExam = function (ex) {
    // ex: {subject, total, correct, seconds}
    var s = load();
    var e = { subject: ex.subject || '', total: ex.total | 0, correct: ex.correct | 0, seconds: ex.seconds | 0, ts: Date.now() };
    s.exams.push(e); pending.exams.push(e);
    save(s); renderMe(); paintBank(); schedulePush();
  };

  // ---------- sync ----------
  var pushTimer = null, pushing = false;
  function schedulePush() {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(push, 2500);
  }
  function push() {
    if (pushing) return;
    if (!pending.answers.length && !pending.exams.length && !pending.days.length &&
        !Object.keys(pending.progress).length && !Object.keys(pending.mistakes).length) return;
    var snapshot = {
      guestId: guestId(),
      progress: Object.keys(pending.progress).map(function (k) { return pending.progress[k]; }),
      answers: pending.answers,
      mistakes: Object.keys(pending.mistakes).map(function (k) { return pending.mistakes[k]; }),
      days: pending.days,
      exams: pending.exams
    };
    pushing = true;
    fetch('/api/sync', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(snapshot)
    }).then(function (r) {
      if (!r.ok) throw new Error('sync ' + r.status);
      pending = { progress: {}, answers: [], mistakes: [], days: [], exams: [] };
    }).catch(function () {
      setTimeout(push, 30000); // retry later; data is safe in localStorage
    }).finally(function () { pushing = false; });
  }

  function pull() {
    return fetch('/api/sync?guest=' + encodeURIComponent(guestId()), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || d.error) return;
        var s = load();
        (d.progress || []).forEach(function (p) {
          var k = p.subject + '|' + p.lesson;
          var cur = s.progress[k];
          if (!cur || cur.answered < p.answered) s.progress[k] = p;
        });
        (d.mistakes || []).forEach(function (m) {
          var cur = s.mistakes[m.qid];
          if (!cur || cur.tries < m.tries_wrong) {
            s.mistakes[m.qid] = { qid: m.qid, tries: m.tries_wrong, fixed: !!m.fixed, note: m.note || '' };
          }
        });
        (d.days || []).forEach(function (day) { if (!s.days[day]) s.days[day] = 1; });
        save(s);
        renderMe();
        paintBank();
      }).catch(function () {});
  }

  // ---------- streak ----------
  function streak() {
    var s = load();
    var days = s.days;
    var fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' });
    var now = new Date();
    var today = fmt.format(now);
    var yest = fmt.format(new Date(now.getTime() - 864e5));
    var start = days[today] ? today : (days[yest] ? yest : null);
    if (!start) return 0;
    var n = 0, d = new Date(start + 'T12:00:00Z');
    while (days[fmt.format(d)]) { n++; d = new Date(d.getTime() - 864e5); }
    return n;
  }

  // ---------- me screen ----------
  function renderMe() {
    var s = load();
    var answered = 0, correct = 0;
    Object.keys(s.progress).forEach(function (k) {
      answered += s.progress[k].answered; correct += s.progress[k].correct;
    });
    if (s.answers.length > answered) { answered = s.answers.length; correct = s.answers.filter(function (a) { return a.ok; }).length; }
    var kmEl = document.getElementById('me-km');
    if (!kmEl) return;
    kmEl.textContent = arNum(s.km);
    document.getElementById('me-streak').textContent = arNum(streak());
    document.getElementById('me-pct').textContent = answered ? arNum(Math.round(100 * correct / answered)) + '٪' : '٠٪';
    var open = Object.keys(s.mistakes).filter(function (q) { return !s.mistakes[q].fixed; });
    var rev = document.querySelector('#s-me .q-actions .btn');
    if (rev) rev.textContent = 'راجع غلطاتك (' + arNum(open.length) + ') ←';
  }

  // ---------- auth ----------
  var currentUser = null;

  window.openAuth = function () { if (PREVIEW) return; document.getElementById('authsheet').classList.add('show'); };
  window.closeAuth = function () { document.getElementById('authsheet').classList.remove('show'); };

  var PREVIEW = /\.mahattat\.pages\.dev$/.test(location.hostname);
  function paintAuth() {
    var chip = document.getElementById('authchip');
    var who = document.getElementById('whoname');
    var title = document.getElementById('me-title');
    if (currentUser) {
      var first = (currentUser.name || '').split(' ')[0] || 'كابتن';
      who.textContent = first;
      if (title) title.textContent = 'باص الموسم · ' + first;
      if (chip) chip.style.display = 'none';
    } else {
      who.textContent = 'ضيف';
      if (title) title.textContent = 'باص الموسم · ضيف';
      if (chip) chip.style.display = PREVIEW ? 'none' : '';
    }
  }

  function onGoogle(resp) {
    fetch('/api/auth/google', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: resp.credential, guestId: guestId() })
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.user) { toast('الدخول مكمّلش، جرّب تاني'); return; }
        currentUser = d.user;
        try { localStorage.setItem('mh_user', '1'); } catch (e) {}
        window.dispatchEvent(new Event('mah-signed-in'));
        closeAuth();
        toast('أهلًا يا كابتن ' + (d.user.name || '').split(' ')[0] + ' 👋 رحلتك اتحفظت');
        paintAuth();
        push();      // push anything pending under the new account
        pull();      // then merge server state back
      }).catch(function () { toast('النت قطع، جرّب تاني'); });
  }

  function initGoogle(clientId, tries) {
    tries = tries || 0;
    if (!window.google || !google.accounts || !google.accounts.id) {
      if (tries < 8) setTimeout(function () { initGoogle(clientId, tries + 1); }, 700);
      return;
    }
    google.accounts.id.initialize({
      client_id: clientId,
      callback: onGoogle,
      auto_select: false
    });
    google.accounts.id.renderButton(document.getElementById('gbtn'), {
      theme: 'filled_black', shape: 'pill', size: 'large', width: 260, text: 'continue_with', locale: 'ar'
    });
  }

  function boot() {
    renderMe();
    paintAuth();
    if (/[?&]auth=1/.test(location.search)) openAuth();
    fetch('/api/config', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (c) { if (c.googleClientId && !PREVIEW) initGoogle(c.googleClientId); })
      .catch(function () {});
    fetch('/api/me', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.user) { currentUser = d.user; paintAuth(); try { localStorage.setItem('mh_user', '1'); } catch (e) {} window.dispatchEvent(new Event('mah-signed-in')); } else { try { localStorage.removeItem('mh_user'); } catch (e) {} }
        pull();
      }).catch(function () {});
    window.addEventListener('online', push);
    window.addEventListener('beforeunload', function () { if (navigator.sendBeacon) { /* pending stays in localStorage for next open */ } });
  }

  // hook the prototype's answer() so every tap records
  var origAnswer = window.answer;
  if (typeof origAnswer === 'function') {
    window.answer = function (el, ok, silent) {
      origAnswer(el, ok, silent);
      if (silent) return;
      var qnum = (document.querySelector('.qnum') || {}).textContent || 'سؤال';
      var tag = (document.querySelector('.qtag') || {}).textContent || '';
      mahattatRecord({
        qid: 'demo-' + qnum.replace(/\s+/g, '-'),
        ok: ok,
        subject: tag.replace(/[^\u0600-\u06FF ]/g, '').trim(),
        lesson: 'التيار الكهربي'
      });
    };
  }

  // ---------- question bank journey (real questions, lesson by lesson, in order) ----------
  var bankState = { lesson: null, questions: [], i: 0, score: 0 };
  var BANK_KEYS = ['a', 'b', 'c', 'd'];
  var BANK_LETTERS = ['أ', 'ب', 'ج', 'د'];

  window.startLesson = function (lesson) {
    toast('بنجهز محطة ' + lesson + '…');
    fetch('/api/questions?subject=' + encodeURIComponent(SUBJ) + '&lesson=' + encodeURIComponent(lesson), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.questions || !d.questions.length) { toast('الأسئلة بتتجهز، جرّب تاني'); return; }
        bankState = { lesson: d.lesson, questions: d.questions, i: 0, score: 0 };
        rideTo('#/q');
        setTimeout(renderBankQ, 60);
      }).catch(function () { toast('النت قطع، جرّب تاني'); });
  };

  // ---------- AI helper ----------
  window.closeAsk = function () { var el = document.getElementById('asksheet'); if (el) el.classList.remove('show'); };
  window.askAI = function () {
    var st = bankState, q = st.questions[st.i];
    var sheet = document.getElementById('asksheet');
    var body = document.getElementById('ask-body');
    if (!q || !q.id) { toast('افتح سؤال الأول'); return; }
    sheet.classList.add('show');
    body.textContent = 'بفكر معاك… (ثواني)';
    fetch('/api/ask', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qid: q.id })
    }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        if (x.ok && x.d.answer) {
          body.textContent = x.d.answer;
        } else {
          body.textContent = (x.d && x.d.message) || 'المساعد مش متاح دلوقتي، جرّب تاني.';
        }
      }).catch(function () { body.textContent = 'النت قطع، جرّب تاني.'; });
  };

  // ---------- "جت في امتحان إيه" + links to the same lesson in other exams ----------
  function qNumOf(q) {
    var m = /س\s*(\d+)/.exec(q.source_page || '');
    if (m) return m[1];
    if (q.num !== undefined && q.num !== null && q.num !== '') return String(q.num);
    return '';
  }
  function stripMath(t) {
    return String(t || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\$[^$]*\$/g, ' ')
      .replace(/\\[a-zA-Z]+\*?(\{[^{}]*\})*/g, ' ')
      .replace(/[{}]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function arabicShare(t) {
    var ar = (t.match(/[\u0600-\u06FF]/g) || []).length;
    return t.length ? ar / t.length : 0;
  }
  // the idea line: a sentence taken from the source explanation, never invented.
  // If every sentence is mostly formulas, return '' so the block stays hidden.
  function ideaLine(expl) {
    if (!expl) return '';
    var plain = stripMath(expl);
    if (!plain) return '';
    var parts = plain.split(/(?<=[.؛!؟])\s+/);
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].trim();
      if (p.length < 18) continue;
      if (arabicShare(p) < 0.55) continue;
      if (p.length > 170) p = p.slice(0, 168).replace(/\s+\S*$/, '') + '…';
      return p;
    }
    return '';
  }

  function sessLabel(v) {
    var t = String(v === undefined || v === null ? '' : v).trim();
    if (t === '1' || t === '١') return 'دور أول';
    if (t === '2' || t === '٢') return 'دور ثانٍ';
    return t;
  }
  function examLabel(q) {
    var se = sessLabel(q.session);
    return arNum(String(q.year || '')) + (se ? ' · ' + se : '');
  }
  var PAPER_ALERTS = {
    'phy-gen': {
      label: 'تدريب فيزياء ٢٠٢٦ — مش امتحان وزارة',
      note: 'دي أسئلة تدريب متجمعة، مش ورقة امتحان رسمية من الوزارة. الإجابات إجابة AI غير رسمية، وترتيب الخيارات مش متحقق منه على مسح رسمي.'
    },
    'chem-gen': {
      label: 'تدريب كيمياء ٢٠٢٦ — مش امتحان وزارة',
      note: 'دي أسئلة تدريب متجمعة، مش ورقة امتحان رسمية من الوزارة. الإجابات إجابة AI غير رسمية، وترتيب الخيارات مش متحقق منه على مسح رسمي.'
    },
    'apm2025-gm1': {
      label: 'تدريبات رياضة تطبيقية ٢٠٢٥ — مصدر غير رسمي',
      note: 'النص منقول من ملزمة مدرّس، مش ورقة امتحان الوزارة. الأسئلة مفيدة للتدريب بس، والمصدر غير رسمي.\nسؤالا ١٦ و١٨ غير موجودين في أي مصدر منشور للورقة — مكانهما فاضي في الملزمة.'
    },
    'apm2022-gm1': {
      label: 'امتحان استاتيكا ٢٠٢٢ دور أول — نسخة معاد بناؤها (مصدر غير رسمي)',
      note: 'الورقة نسخة معاد بناؤها (Print to PDF) من ملف على تعليمك أونلاين، مش سكان وزارة. الإجابة محددة بإطار أحمر في الملف — إجابة مدرّس غير رسمية.\n٦ أسئلة متوسمة «راجع صورة الصفحة»: ٦، ٧، ١٦، ١٨، ٢٠، ٢٤.'
    },
    'apm2022-gm2': {
      label: 'امتحان ديناميكا ٢٠٢٢ دور أول — نسخة معاد بناؤها (مصدر غير رسمي)',
      note: 'الورقة من تجميع مدرّس على منصة كتاتيب، مش سكان وزارة. الإجابة محددة بإطار أخضر في الملف — إجابة مدرّس غير رسمية.\n٦ أسئلة متوسمة «راجع صورة الصفحة»: ٥، ٧، ١٢، ١٤، ١٧، ٢٣. وسؤال ٢٦ سؤال إضافي متداول — عدد الأسئلة المتداول ٢٦ مش ٢٥.'
    },
    'apm2022r2-gm1': {
      label: 'امتحان ٢٠٢٢ دور تاني — استاتيكا — نسخة الوزارة الرسمية (تنسيق دمج ضعاف البصر)',
      note: 'النسخة العادية مش منشورة على موقع الوزارة، دي نسخة الدمج المكبّرة لنفس الامتحان.\nمفيش نموذج إجابة منشور مع الملف — كل الإجابات إجابة AI غير رسمية.'
    },
    'apm2022r2-gm2': {
      label: 'امتحان ٢٠٢٢ دور تاني — ديناميكا — نسخة الوزارة الرسمية (تنسيق دمج ضعاف البصر)',
      note: 'النسخة العادية مش منشورة على موقع الوزارة، دي نسخة الدمج المكبّرة لنفس الامتحان.\nمفيش نموذج إجابة منشور مع الملف — كل الإجابات إجابة AI غير رسمية.\n٣ أسئلة متوسمة «راجع صورة الصفحة»: ١، ٥، ٧. ومفيش صور أشكال مرفقة للورقة.'
    }
  };
  function paintOrigin(st, q) {
    var box = document.getElementById('q-origin');
    if (box) {
      if (q && q.year) {
        var nn = qNumOf(q);
        box.style.display = '';
        var lowc = /ثقة أقل/.test(q.explanation || '');
        var unsure = /غير مؤكدة/.test(q.explanation || '');
        var incomplete = /ناقص في الأصل/.test(q.explanation || '');
        var _fg = [];
        try { _fg = JSON.parse(q.figs || '[]'); } catch (e) { _fg = []; }
        var noCrop = !_fg.length;
        var pa = null, qid = String(q.id || '');
        for (var pk in PAPER_ALERTS) { if (qid.indexOf(pk) === 0) { pa = PAPER_ALERTS[pk]; break; } }
        var al = document.getElementById('q-alert');
        if (!al && box.parentNode) {
          al = document.createElement('div');
          al.id = 'q-alert';
          al.style.cssText = 'margin:10px 0;padding:11px 13px;border-radius:14px;background:#fff3d6;color:#6b3a00;font-weight:700;font-size:13px;line-height:1.7;border:1.5px solid #f0d9a8;white-space:pre-line';
          box.parentNode.insertBefore(al, box);
        }
        if (al) { if (pa) { al.style.display = ''; al.textContent = '⚠️ ' + pa.note; } else { al.style.display = 'none'; } }
        var _bLowc = lowc ? '<span style="display:inline-block;margin-inline-start:6px;background:#f7dca8;color:#7a3b00;border-radius:999px;padding:2px 10px;font-weight:700;font-size:12px">ثقة أقل</span>' : '';
        var _bInc = incomplete ? '<span style="display:inline-block;margin-inline-start:6px;background:#f7dca8;color:#6b3a00;border-radius:999px;padding:2px 10px;font-weight:700;font-size:11.5px">السؤال ناقص في الأصل</span>' : '';
        var _bInc2 = /غير مكتمل في المصدر/.test(q.explanation || '') ? '<span style="display:inline-block;margin-inline-start:6px;background:#f2c9c0;color:#7a2318;border-radius:999px;padding:2px 10px;font-weight:700;font-size:11.5px">سؤال غير مكتمل في المصدر</span>' : '';
        var _bUns = unsure ? '<span style="display:inline-block;margin-inline-start:6px;background:#f2c9c0;color:#7a2318;border-radius:999px;padding:2px 10px;font-weight:700;font-size:11.5px">إجابة غير مؤكدة — راجع صورة الصفحة</span>' : '';
        var _bNoCrop = noCrop ? '<span style="display:inline-block;margin-inline-start:6px;background:#eee5d6;color:#5a4a33;border-radius:999px;padding:2px 10px;font-weight:700;font-size:11.5px">النص مستخرج — راجع صورة الصفحة</span>' : '';
        box.innerHTML = pa
          ? '<span>🚉</span><span>' + pa.label + (nn ? ' — سؤال ' + arNum(nn) : '') + '</span>' + _bLowc + _bInc2 + _bUns
          : '<span>🚉</span><span>جت في: امتحان ' + (q.subject || SUBJ) + ' ' + examLabel(q) +
          (nn ? ' — سؤال ' + arNum(nn) : '') + '</span>' + _bLowc + _bInc + _bUns + _bNoCrop;
      } else {
        box.style.display = 'none';
      }
    }
    var rel = document.getElementById('q-rel');
    if (!rel) return;
    rel.innerHTML = '';
    if (!q || !q.year) return;
    var seen = {}, cur = q.year + '|' + q.session;
    (st.questions || []).forEach(function (x, idx) {
      if (!x.year) return;
      var k = x.year + '|' + x.session;
      if (k === cur || seen[k]) return;
      seen[k] = idx;
    });
    var keys = Object.keys(seen);
    if (!keys.length) return;
    var cap = document.createElement('button');
    cap.disabled = true;
    cap.style.cssText = 'border:none;background:none;padding:7px 0;color:var(--soft);font-weight:800;font-size:11.5px';
    cap.textContent = 'الدرس ده في امتحانات تانية:';
    rel.appendChild(cap);
    keys.sort();
    keys.slice(0, 5).forEach(function (k) {
      var idx = seen[k], x = st.questions[idx];
      var b = document.createElement('button');
      b.textContent = 'سؤال من ' + examLabel(x);
      b.onclick = function () { st.i = idx; renderBankQ(); window.scrollTo(0, 0); };
      rel.appendChild(b);
    });
    var all = document.createElement('button');
    all.textContent = 'كل الامتحانات ←';
    all.onclick = function () { openExams(st.lesson); };
    rel.appendChild(all);
  }

  // ---------- past-exams view: the lesson's questions, exam by exam ----------
  var EXAM_STATE = { lesson: null, questions: [] };
  window.__openExams = function (lesson) { openExams(lesson); };
  function openExams(lesson) {
    if (!lesson) { toast('اختار درس الأول'); return; }
    EXAM_STATE.lesson = lesson;
    rideTo('#/exams?lesson=' + encodeURIComponent(lesson));
    setTimeout(renderExams, 80);
  }
  function renderExams() {
    var lesson = EXAM_STATE.lesson;
    var title = document.getElementById('px-title');
    var sub = document.getElementById('px-sub');
    var list = document.getElementById('px-list');
    if (!list) return;
    if (title) title.textContent = lesson || 'أسئلة الدرس في الامتحانات';
    if (sub) sub.textContent = 'كل سؤال هنا جه فعلاً في امتحان رسمي — السؤال وسنه ودوره.';
    if (!lesson) return;
    list.innerHTML = '<div class="px-card"><div class="px-row"><span class="px-t">بنجهز الامتحانات…</span></div></div>';
    fetch('/api/questions?subject=' + encodeURIComponent(SUBJ) + '&lesson=' + encodeURIComponent(lesson), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var qs = (d && d.questions) || [];
        EXAM_STATE.questions = qs;
        list.innerHTML = '';
        if (!qs.length) { list.innerHTML = '<div class="px-card"><div class="px-row"><span class="px-t">لسه مفيش أسئلة موثقة للدرس ده.</span></div></div>'; return; }
        var groups = {}, order = [];
        qs.forEach(function (q, idx) {
          var k = (q.year || '') + '|' + (q.session || '');
          if (!groups[k]) { groups[k] = []; order.push(k); }
          groups[k].push({ q: q, idx: idx });
        });
        order.sort(function (a, b) {
          var ay = parseInt(String(a).split('|')[0], 10) || 0, by = parseInt(String(b).split('|')[0], 10) || 0;
          return by - ay;
        });
        // observed summary: how this lesson shows up across exams (facts only, no frequency claims)
        var years = qs.map(function (x) { return parseInt(String(x.year || ''), 10) || 0; }).filter(Boolean);
        var how = document.createElement('div');
        how.className = 'px-how';
        var y1 = years.length ? Math.min.apply(null, years) : 0, y2 = years.length ? Math.max.apply(null, years) : 0;
        var hh = '<h4>الدرس ده بييجي إزاي</h4><div class="px-fact"></div>';
        how.innerHTML = hh;
        how.querySelector('.px-fact').textContent = 'ظهر في ' + arNum(order.length) + ' امتحان' +
          (y1 ? ' من ' + arNum(String(y1)) + ' لـ ' + arNum(String(y2)) : '') +
          ' — ' + arNum(qs.length) + ' سؤال موثق.';
        var seenIdea = {};
        qs.forEach(function (x) {
          if (Object.keys(seenIdea).length >= 6) return;
          var line = ideaLine(x.explanation);
          if (!line) return;
          var key = line.slice(0, 40);
          if (seenIdea[key]) return;
          seenIdea[key] = 1;
          var row = document.createElement('div');
          row.className = 'px-idea';
          row.innerHTML = '<b></b><span></span>';
          row.querySelector('b').textContent = arNum(String(x.year || ''));
          row.querySelector('span').textContent = line;
          how.appendChild(row);
        });
        var note = document.createElement('div');
        note.className = 'px-note';
        note.textContent = 'دي أفكار الأسئلة زي ما جت في المصدر — من غير أي توقع إنها هتيجي تاني.';
        how.appendChild(note);
        list.appendChild(how);
        try { typeset(how); } catch (e) {}

        var total = 0;
        order.forEach(function (k) {
          var g = groups[k];
          total += g.length;
          var card = document.createElement('div');
          card.className = 'px-card';
          var head = document.createElement('div');
          head.className = 'px-h';
          var y = g[0].q.year, se = sessLabel(g[0].q.session);
          head.innerHTML = '<b></b><small></small>';
          head.querySelector('b').textContent = 'امتحان ' + arNum(String(y || '')) + (se ? ' · ' + se : '');
          head.querySelector('small').textContent = arNum(g.length) + ' سؤال من الدرس';
          card.appendChild(head);
          g.forEach(function (item) {
            var row = document.createElement('div');
            row.className = 'px-row';
            var nn = qNumOf(item.q);
            row.innerHTML = '<span class="px-n"></span><span class="px-t"></span><span class="px-open">افتح</span>';
            row.querySelector('.px-n').textContent = nn ? ('س ' + arNum(nn)) : 'س';
            row.querySelector('.px-t').textContent = (item.q.src === 'ai' ? '🤖 ' : '') + (item.q.body || '');
            row.onclick = function () {
              var st = bankState;
              if (!st.questions || !st.questions.length || st.lesson !== lesson) {
                fetch('/api/questions?subject=' + encodeURIComponent(SUBJ) + '&lesson=' + encodeURIComponent(lesson), { credentials: 'same-origin' })
                  .then(function (r) { return r.ok ? r.json() : null; })
                  .then(function (dd) {
                    if (!dd || !dd.questions) return;
                    bankState = { lesson: lesson, questions: dd.questions, i: item.idx, score: 0 };
                    rideTo('#/q');
                    setTimeout(renderBankQ, 80);
                  });
                return;
              }
              st.i = item.idx;
              rideTo('#/q');
              setTimeout(renderBankQ, 80);
            };
            card.appendChild(row);
          });
          list.appendChild(card);
        });
        if (sub) sub.textContent = arNum(total) + ' سؤال موثق من الدرس ده، في ' + arNum(order.length) + ' امتحان. كل سؤال وسنه ودوره.';
      }).catch(function () {
        list.innerHTML = '<div class="px-card"><div class="px-row"><span class="px-t">النت قطع، جرّب تاني.</span></div></div>';
      });
  }

  function renderBankQ() {
    var st = bankState, q = st.questions[st.i], n = st.questions.length;
    if (!q) return;
    var tag = document.querySelector('#s-q .qtag');
    if (tag) tag.textContent = '⚛️ ' + st.lesson;
    var qnum = document.querySelector('#s-q .qnum');
    if (qnum) qnum.textContent = 'س ' + arNum(st.i + 1) + ' من ' + arNum(n);
    paintOrigin(st, q);
    var badge = document.getElementById('q-ai');
    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'q-ai';
      badge.className = 'ai-badge';
      var head = document.querySelector('#s-q .qt-head');
      if (head && head.parentNode) head.parentNode.insertBefore(badge, head.nextSibling);
    }
    if (q && q.src === 'ai') {
      badge.textContent = '🤖 إجابة بالذكاء الاصطناعي — مش مفتاح رسمي';
      badge.style.display = '';
    } else { badge.style.display = 'none'; }
    var qt = document.querySelector('#s-q .q-text');
    if (qt) {
      var figs = [];
      try { figs = JSON.parse(q.figs || '[]'); } catch (e) { figs = []; }
      var figHtml = '';
      for (var fi = 0; fi < figs.length; fi++) {
        figHtml += '<img class="q-fig" src="' + figs[fi] + '" alt="" loading="lazy">' +
          '<a class="q-pageopen" href="' + figs[fi] + '" target="_blank" rel="noopener">افتح صورة الصفحة</a>';
      }
      qt.innerHTML = (figHtml ? '<div class="q-figs">' + figHtml + '</div>' : '') + isoBidi(q.body || '');
    }
    var ch = document.getElementById('choices');
    ch.dataset.done = '';
    ch.innerHTML = '';
    var hasOpts = BANK_KEYS.some(function (k) { return String(q[k] || '').trim() !== ''; });
    if (!hasOpts) {
      var rb = document.createElement('button');
      rb.className = 'choice reveal';
      rb.innerHTML = '<span class="ch-txt">شوف الإجابة</span>';
      rb.onclick = function () { revealAnswer(q); };
      ch.appendChild(rb);
    } else
    BANK_KEYS.forEach(function (k, idx) {
      var b = document.createElement('button');
      b.className = 'choice';
      var punch = document.createElement('span');
      punch.className = 'punch';
      punch.textContent = BANK_LETTERS[idx];
      b.appendChild(punch);
      var ctxt = document.createElement('span');
      ctxt.className = 'ch-txt';
      ctxt.innerHTML = isoMath(isoNum(isoBidi(q[k] || '')));
      b.appendChild(ctxt);
      b.onclick = function () { bankAnswer(b, q, k === q.answer, idx); };
      ch.appendChild(b);
    });
    var prog = document.querySelector('#s-q .q-progress');
    if (prog) {
      prog.innerHTML = '';
      for (var j = 0; j < n; j++) {
        var dot = document.createElement('i');
        if (j < st.i) dot.className = 'done';
        if (j === st.i) dot.className = 'cur';
        prog.appendChild(dot);
      }
    }
    document.getElementById('stamp-ok').classList.remove('show');
    document.getElementById('stamp-bad').classList.remove('show');
    document.getElementById('explain').classList.remove('show');
    document.getElementById('mnote').style.display = 'none';
    var nb = document.getElementById('nextbtn');
    nb.style.opacity = .4; nb.style.pointerEvents = 'none';
    nb.textContent = (st.i === n - 1) ? 'نهاية المحطة ✓' : 'المحطة الجاية ←';
    nb.onclick = function (e) { e.preventDefault(); advanceBank(); };
    var sh = document.querySelector('#s-q .q-share');
    if (sh) sh.onclick = function () {
      var link = location.origin + '/old#/q?id=' + q.id;
      if (navigator.clipboard) navigator.clipboard.writeText(link);
      toast('لينك السؤال اتنسخ ✓ ابعته لأي حد');
    };
    var as = document.querySelector('#s-q .a-station');
    if (as) as.textContent = 'محطة: ' + st.lesson + ' · ' + subjLine();
    var ov = document.querySelector('#s-q .a-actions .btn');
    if (ov) ov.onclick = function (e) { e.preventDefault(); advanceBank(); };
    typeset(document.getElementById('s-q'));
  }

  var UNIT_RE=/\d+(?:[.,]\d+)?\s?(?:keV|MeV|GeV|eV|kV|mV|Wb|\u03a9|\u03bcF|\u03bcC|mA|kHz|MHz|Hz|kW|kJ|\u00b0C|m\/s|cm|mm|nm|ms|kg|mol|rad|dB|V|A|T|W|J|N|C|F|H|s|m|g|K)\b/g;
  function isoBidi(html){
    if(!html) return html;
    return String(html).split('$').map(function(seg,i){
      if(i%2) return seg;
      return seg.replace(UNIT_RE,function(m){return '<span class="ltr">'+m+'</span>'});
    }).join('$');
  }
  function isoMath(html){
    if(!html) return html;
    return String(html).replace(/\$\$[\s\S]*?\$\$|\$[^$]*\$/g,function(m){return '<span class="ltr">'+m+'</span>'});
  }
  function isoNum(html){
    if(!html) return html;
    return String(html).replace(/(^|[\s>(])([-\u2212+]\s?\d+(?:[.,]\d+)?)(?=[\s<)\u0600-\u06FF]|$)/g, function(m,p,n){
      return p + '<bdi dir="ltr" class="ltr">' + n.replace('-','\u2212') + '</bdi>';
    });
  }
  function typeset(el) {
    if (!el || !window.renderMathInElement) return;
    try {
      window.renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\(', right: '\\)', display: false }
        ],
        throwOnError: false,
        ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre']
      });
    } catch (e) {}
  }

  function bankAnswer(el, q, ok, idx) {
    var ch = document.getElementById('choices');
    if (ch.dataset.done) return;
    ch.dataset.done = '1';
    Array.prototype.forEach.call(ch.children, function (c) { c.classList.add('dim'); });
    el.classList.remove('dim');
    el.classList.add(ok ? 'ok' : 'bad');
    if (!ok && q.answer) {
      var rightIdx = BANK_KEYS.indexOf(q.answer);
      var right = ch.children[rightIdx];
      if (right) { right.classList.remove('dim'); right.classList.add('ok'); }
    }
    document.getElementById(ok ? 'stamp-ok' : 'stamp-bad').classList.add('show');
    var ex = document.getElementById('explain');
    var p = ex.querySelector('p');
    if (p && q.answer) {
      var ri = BANK_KEYS.indexOf(q.answer);
      p.innerHTML = 'الإجابة الصحيحة: (' + BANK_LETTERS[ri] + ') ' + (q[q.answer] || '');
    }
    var idea = ex.querySelector('.q-idea');
    if (idea) {
      var line = ideaLine(q.explanation);
      if (line) { idea.innerHTML = '💡 <b>الفكرة:</b> ' + line; idea.style.display = ''; }
      else idea.style.display = 'none';
    }
    var trap = ex.querySelector('.trap-why');
    if (trap) {
      if (q.explanation) { trap.innerHTML = 'ليه؟ ' + q.explanation; trap.style.display = ''; }
      else trap.style.display = 'none';
    }
    ex.classList.add('show');
    typeset(ex);
    try { ex.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
    if (!ok) document.getElementById('mnote').style.display = 'block';
    var nb = document.getElementById('nextbtn');
    nb.style.opacity = 1; nb.style.pointerEvents = 'auto';
    mahattatRecord({ qid: q.id, ok: ok, subject: 'فيزياء', lesson: bankState.lesson || q.lesson });
    if (ok) { bankState.score++; setTimeout(arriveNow, 700); }
  }

  function revealAnswer(q) {
    var ch = document.getElementById('choices');
    if (ch.dataset.done) return;
    ch.dataset.done = '1';
    var ex = document.getElementById('explain');
    var p = ex.querySelector('p');
    if (p) {
      if (q.answer && q[q.answer]) { p.innerHTML = 'الإجابة: ' + isoMath(isoBidi(q[q.answer])); p.style.display = ''; }
      else { p.innerHTML = ''; p.style.display = 'none'; }
    }
    var idea = ex.querySelector('.q-idea');
    if (idea) {
      var line = ideaLine(q.explanation);
      if (line) { idea.innerHTML = '💡 <b>الإجابة النموذجية:</b> ' + line; idea.style.display = ''; }
      else idea.style.display = 'none';
    }
    var trap = ex.querySelector('.trap-why');
    if (trap) {
      if (q.explanation) { trap.innerHTML = 'ليه؟ ' + q.explanation; trap.style.display = ''; }
      else trap.style.display = 'none';
    }
    ex.classList.add('show');
    typeset(ex);
    try { ex.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
    var nb = document.getElementById('nextbtn');
    nb.style.opacity = 1; nb.style.pointerEvents = 'auto';
  }

  function advanceBank() {
    if (!bankState.lesson && !bankState.questions.length) return;
    if (bankState.i < bankState.questions.length - 1) {
      bankState.i++;
      closeArrive();
      rideTo('#/q');
      setTimeout(renderBankQ, 60);
    } else {
      closeArrive();
      toast('خلصت المحطة! ' + arNum(bankState.score) + ' من ' + arNum(bankState.questions.length) + ' صح ✓');
      bankState = { lesson: null, questions: [], i: 0, score: 0 };
      rideTo('#/subject');
    }
  }

  // shared question link: #/q?id=phy-...
  function loadSharedQuestion(id) {
    fetch('/api/q/' + encodeURIComponent(id), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.question) return;
        var q = d.question;
        bankState = { lesson: q.lesson, questions: [q], i: 0, score: 0 };
        renderBankQ();
      }).catch(function () {});
  }

  // subject screen: build the line's stops from the real bank
  // ---------- current subject line (physics first, chemistry live) ----------
  var SUBJ = (function(){ try { return localStorage.getItem('mh_subj') || 'فيزياء'; } catch(e){ return 'فيزياء'; } })();
  function setSubject(s) {
    SUBJ = s;
    try { localStorage.setItem('mh_subj', s); } catch (e) {}
    window.__LSN = null;
  }
  window.__setSubject = setSubject;  window.__pickSubject = function (s) {
    setSubject(s);
    document.querySelectorAll('#subj-pick .chip').forEach(function (c) {
      var k = c.getAttribute('data-s') || '';
      c.classList.toggle('on', k === s);
    });
    paintSubjectChrome();
    var fm = document.getElementById('subj-formulas');
    if (fm) fm.style.display = (s === 'فيزياء') ? '' : 'none';
    buildStops();
  };

  window.__getSubject = function () { return SUBJ; };
  function subjLine() { return 'خط ' + SUBJ; }

  function buildStops() {
    fetch('/api/lessons?subject=' + encodeURIComponent(SUBJ), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var route = document.getElementById('route-stops');
        if (!route || !d || !d.lessons || !d.lessons.length) return;
        route.querySelectorAll('.lstop').forEach(function (x) { x.remove(); });
        var tot = 0;
        d.lessons.forEach(function (L) { tot += L.count; });
        window.__LSN = d.lessons;
        var sumEl = document.getElementById('line-summary');
        if (sumEl) sumEl.textContent = arNum(tot) + ' سؤال';
        var LG_ID = { 'فيزياء': 'lg-phys', 'كيمياء': 'lg-chem', 'أحياء': 'lg-bio', 'جيولوجيا': 'lg-geo', 'إنجليزي': 'lg-eng', 'تاريخ': 'lg-hist' };
        var lgId = LG_ID[SUBJ] || 'lg-phys';
        var lgEl = document.getElementById(lgId);
        if (lgEl) lgEl.textContent = arNum(tot) + ' سؤال';
        var s = load();
        var markedNow = false;
        d.lessons.forEach(function (L) {
          var p = s.progress[SUBJ + '|' + L.lesson];
          var pct = p ? p.pct : 0;
          var div = document.createElement('div');
          var isDone = pct >= 100;
          var isNow = !isDone && !markedNow;
          if (isNow) markedNow = true;
          div.className = 'lstop rv' + (isDone ? ' done' : '') + (isNow ? ' now' : '');
          div.style.cursor = 'pointer';
          var inner = '';
          if (isNow) inner += '<span class="you">انت هنا</span>';
          inner += '<span class="ls-dot"></span><h4></h4><div class="meta"></div><span class="pct"></span>';
          div.innerHTML = inner;
          div.querySelector('h4').textContent = L.lesson;
          div.querySelector('.meta').textContent = arNum(L.count) + ' سؤال';
          div.querySelector('.pct').textContent = arNum(pct) + '٪';
          var ex = document.createElement('span');
          ex.className = 'ls-ex';
          ex.textContent = 'شوفها في الامتحانات';
          ex.onclick = function (e) { e.stopPropagation(); openExams(L.lesson); };
          div.appendChild(ex);
          div.onclick = function () { startLesson(L.lesson); };
          route.appendChild(div);
        });
      }).catch(function () {});
  }

  // ---------- accuracy: fill every number on the page from the real bank ----------
  function paintBank() {
    var st = load();
    var answered = st.answers.length || 0;
    var streakN = streak();
    var flame = document.getElementById('home-flame');
    if (flame) flame.textContent = streakN > 0 ? ('🔥 سلسلتك ' + arNum(streakN) + ' يوم') : '🔥 ابدأ سلسلتك النهاردة';
    var kmEl = document.getElementById('elev-km');
    if (kmEl) kmEl.textContent = arNum(answered);

    function paint(ls) {
      if (!ls || !ls.length) return;
      var total = 0, pctSum = 0;
      ls.forEach(function (L) { total += L.count; });
      ls.forEach(function (L) {
        var p = st.progress[SUBJ + '|' + L.lesson];
        pctSum += p ? p.pct : 0;
      });
      var linePct = Math.round(pctSum / ls.length);
      var lg = document.getElementById('lg-phys');
      if (lg) lg.textContent = arNum(total) + ' سؤال';
      var sum = document.getElementById('line-summary');
      if (sum) sum.textContent = arNum(total) + ' سؤال';
      var bar = document.getElementById('line-bar');
      if (bar) {
        if (linePct > 0) {
          bar.style.display = '';
          bar.querySelector('i').style.width = linePct + '%';
          bar.querySelector('span').textContent = arNum(linePct) + '٪';
        } else { bar.style.display = 'none'; }
      }
      var ep = document.getElementById('elev-pct');
      if (ep) ep.textContent = linePct > 0 ? arNum(linePct) + '٪' : '—';
      var last = st.exams && st.exams.length ? st.exams[st.exams.length - 1] : null;
      var el2 = document.getElementById('elev-last');
      if (el2) el2.textContent = last ? arNum(Math.round(100 * (last.correct || 0) / (last.total || 1))) + '٪' : '—';

      var sorted = ls.slice().sort(function (a, b) { return b.count - a.count; });
      var hn = document.getElementById('home-night-list');
      if (hn) {
        hn.innerHTML = '';
        sorted.slice(0, 3).forEach(function (L) {
          var d = document.createElement('div');
          d.className = 'nl';
          d.innerHTML = '<div><b></b><small></small></div>';
          d.querySelector('b').textContent = L.lesson;
          d.querySelector('small').textContent = SUBJ + ' · ' + arNum(L.count) + ' سؤال';
          hn.appendChild(d);
        });
      }
      var nc = document.getElementById('night-chips');
      if (nc) {
        nc.innerHTML = '';
        ['فيزياء', 'كيمياء', 'أحياء', 'جيولوجيا', 'إنجليزي', 'تاريخ'].forEach(function (s) {
          var b = document.createElement('button');
          b.className = 'chip' + (s === SUBJ ? ' on' : '');
          b.textContent = s;
          b.onclick = function () { window.__pickSubject(s); };
          nc.appendChild(b);
        });
      }
      var nl = document.getElementById('night-list');
      if (nl) {
        nl.innerHTML = '';
        sorted.forEach(function (L) {
          var d = document.createElement('div');
          d.className = 'nl';
          d.innerHTML = '<div><b></b><small></small></div><span class="rep"></span>';
          d.querySelector('b').textContent = L.lesson;
          d.querySelector('small').textContent = 'محطة من ' + subjLine();
          d.querySelector('.rep').textContent = arNum(L.count) + ' س';
          d.onclick = function () { startLesson(L.lesson); };
          nl.appendChild(d);
        });
      }
      var cta = document.getElementById('night-cta');
      if (cta) {
        cta.textContent = 'ابدأ المشوار · ' + arNum(total) + ' محطة ←';
        cta.onclick = function (e) { e.preventDefault(); if (sorted[0]) startLesson(sorted[0].lesson); };
      }

      var hist = document.getElementById('me-history');
      if (hist) {
        hist.innerHTML = '';
        var ex = (st.exams || []).slice(-3).reverse();
        if (!ex.length) {
          var d0 = document.createElement('div');
          d0.className = 'nl';
          d0.innerHTML = '<div><b>لسه ماركبتش مشوار</b><small>أول محطة مستنياك على الخط</small></div>';
          hist.appendChild(d0);
        } else {
          ex.forEach(function (e2) {
            var d = document.createElement('div');
            d.className = 'nl';
            d.innerHTML = '<div><b></b><small></small></div><span class="rep"></span>';
            d.querySelector('b').textContent = 'رحلة ' + (e2.subject || 'فيزياء');
            d.querySelector('small').textContent = arNum(e2.correct || 0) + ' من ' + arNum(e2.total || 0) + ' صح';
            d.querySelector('.rep').textContent = arNum(Math.round(100 * (e2.correct || 0) / (e2.total || 1))) + '٪';
            hist.appendChild(d);
          });
        }
      }
      var hnb = document.getElementById('home-notebook');
      if (hnb) {
        hnb.innerHTML = '';
        var hopen = Object.keys(st.mistakes || {}).filter(function (q) { return !st.mistakes[q].fixed; }).slice(0, 3);
        if (!hopen.length) {
          var hr = document.createElement('div');
          hr.className = 'nb-row';
          hr.textContent = 'دفترك فاضي — أول غلطة هتتسجل هنا';
          hnb.appendChild(hr);
        } else {
          hopen.forEach(function (qid) {
            var m = st.mistakes[qid];
            var r = document.createElement('div');
            r.className = 'nb-row';
            r.innerHTML = '<span class="x">✗</span> <span></span> <small></small>';
            r.querySelector('span:nth-child(2)').textContent = m.note || qid;
            r.querySelector('small').textContent = m.tries > 1 ? ('اتعثرت ' + arNum(m.tries) + ' مرات') : 'اتعثرت مرة';
            hnb.appendChild(r);
          });
        }
      }
      var rs = document.getElementById('res-score');
      if (rs) {
        var lastE = (st.exams && st.exams.length) ? st.exams[st.exams.length - 1] : null;
        if (lastE && lastE.total) {
          rs.textContent = arNum(lastE.correct || 0) + '/' + arNum(lastE.total);
          var note = document.getElementById('res-note');
          if (note) note.textContent = 'آخر رحلة متسجلة · ' + arNum(lastE.total) + ' سؤال';
          var tk = document.getElementById('res-ticket');
          if (tk) tk.textContent = 'آخر رحلة';
        } else {
          rs.textContent = '—';
        }
        var rows = document.getElementById('res-rows');
        if (rows) {
          rows.innerHTML = '';
          ls.forEach(function (L, idx) {
            var p = st.progress[SUBJ + '|' + L.lesson];
            var row = document.createElement('div');
            row.className = 'r-row';
            var colors = ['#2f8573', '#d1603a', '#c8961e', '#946e8c', '#8a9a52', '#eba53f'];
            row.innerHTML = '<span class="sd" style="background:' + colors[idx % colors.length] + '"></span><div><b></b><small></small></div><span class="rp"></span>';
            row.querySelector('b').textContent = L.lesson;
            row.querySelector('small').textContent = arNum(L.count) + ' سؤال في البنك';
            row.querySelector('.rp').textContent = p ? (arNum(p.correct || 0) + '/' + arNum(p.answered || 0)) : '—';
            rows.appendChild(row);
          });
        }
      }

      var nb = document.getElementById('me-notebook');
      if (nb) {
        nb.innerHTML = '';
        var open = Object.keys(st.mistakes || {}).filter(function (q) { return !st.mistakes[q].fixed; }).slice(0, 4);
        if (!open.length) {
          var r0 = document.createElement('div');
          r0.className = 'nb-row';
          r0.textContent = 'دفترك فاضي — أي غلطة هتتسجل هنا أوتوماتيك';
          nb.appendChild(r0);
        } else {
          open.forEach(function (qid) {
            var m = st.mistakes[qid];
            var r = document.createElement('div');
            r.className = 'nb-row';
            r.innerHTML = '<span class="x">✗</span> <span></span> <small></small>';
            r.querySelector('span:nth-child(2)').textContent = m.note || qid;
            r.querySelector('small').textContent = m.tries > 1 ? (arNum(m.tries) + ' محاولات') : 'مرة';
            nb.appendChild(r);
          });
        }
      }
    }

    if (window.__LSN) { paint(window.__LSN); return; }
    fetch('/api/lessons?subject=' + encodeURIComponent(SUBJ), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.lessons && d.lessons.length) { window.__LSN = d.lessons; paint(d.lessons); }
      }).catch(function () {});
  }

  function paintSubjectChrome() {
    var t = document.getElementById('subj-title');
    if (t) t.textContent = SUBJ;
    var sg = document.getElementById('subj-sign');
    if (sg) sg.textContent = subjLine();
    var fm = document.getElementById('subj-formulas');
    if (fm) fm.style.display = (SUBJ === 'فيزياء') ? '' : 'none';
    var kick = document.querySelector('#s-subject .kicker');
    var LINE_NO = { 'فيزياء': 'الخط الأول', 'كيمياء': 'الخط التاني', 'أحياء': 'الخط التالت', 'جيولوجيا': 'الخط الرابع', 'إنجليزي': 'الخط الخامس', 'تاريخ': 'الخط السادس' };
    if (kick) kick.textContent = (LINE_NO[SUBJ] || 'خط جديد') + ' · من ٢٠٢١ لـ ٢٠٢٦';
    var svg = document.getElementById('subj-line-art');
    if (svg) svg.style.display = (SUBJ === 'فيزياء') ? '' : 'none';
    document.querySelectorAll('.map-legend .lg').forEach(function (x) { x.classList.remove('on'); });
    var LG_ID2 = { 'فيزياء': 'lg-phys', 'كيمياء': 'lg-chem', 'أحياء': 'lg-bio', 'جيولوجيا': 'lg-geo', 'إنجليزي': 'lg-eng', 'تاريخ': 'lg-hist' };
    var lgc = document.getElementById(LG_ID2[SUBJ] || 'lg-phys');
    if (lgc) lgc.parentNode.classList.add('on');
  }

  window.addEventListener('hashchange', function () {
    var h = location.hash || '';
    var m = h.match(/[#&?]id=([a-z0-9_-]+)/i);
    if (m) loadSharedQuestion(m[1]);
    if (h.indexOf('#/subject') === 0) { paintSubjectChrome(); buildStops(); }
    if (h.indexOf('#/exams') === 0) {
      var lm = /[?&]lesson=([^&]*)/.exec(h);
      if (lm) { EXAM_STATE.lesson = decodeURIComponent(lm[1]); renderExams(); }
    }
  });
  // deep link straight into a screen (the hashchange handler only fires on later navigation)
  setTimeout(function () {
    var h0 = location.hash || '';
    var lm0 = /[?&]lesson=([^&]*)/.exec(h0);
    if (h0.indexOf('#/exams') === 0 && lm0) { EXAM_STATE.lesson = decodeURIComponent(lm0[1]); renderExams(); }
    else if (h0.indexOf('#/subject') === 0) { paintSubjectChrome(); buildStops(); }
    paintBank();
    setTimeout(ensureStation, 120);
  });

  // landing on the question screen without a chosen station: start a real one, never a demo
  function ensureStation() {
    if ((location.hash || '').indexOf('#/q') !== 0) return;
    if (/[#&?]id=/.test(location.hash || '')) return;
    if (bankState && bankState.lesson) return;
    if (window.__LSN && window.__LSN.length) {
      location.hash = '#/subject';
      return;
    }
    fetch('/api/lessons?subject=' + encodeURIComponent(SUBJ), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.lessons && d.lessons.length) {
          window.__LSN = d.lessons;
          location.hash = '#/subject';
        }
      }).catch(function () {});
  }

  var origBoot = boot;
  boot = function () {
    origBoot();
    buildStops();
    paintBank();
    ensureStation();
    var m = (location.hash || '').match(/[#&?]id=([a-z0-9_-]+)/i);
    if (m) loadSharedQuestion(m[1]);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
