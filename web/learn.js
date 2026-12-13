/* ذاكر — نظام التعلم: مسار واحد مرتب لكل مادة. شاشة واحدة في كل مرة. */
(function () {
  'use strict';
  var KEY = 'mahattat.learn.v1';
  var ICONS = {"atom": "M2 12a10 4.5 0 1 0 20 0a10 4.5 0 1 0 -20 0 M12 2a4.5 10 0 1 0 0 20a4.5 10 0 1 0 0 -20 M12 10.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0 -3", "flask": "M9 3h6 M10 3v6.5L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8 -3L14 9.5V3 M7.5 15h9", "leaf": "M5 19C5 10 10 5 20 4c0 10 -5 15 -14 15 M5 19l8 -8", "mountain": "M2 20L9 7l4 7 3 -4 6 10z", "speech": "M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1 -1 1h-9l-5 4v-4H4a1 1 0 0 1 -1 -1V5a1 1 0 0 1 1 -1z M9 14l3 -7 3 7 M10 12h4", "temple": "M3 9l9 -5 9 5z M5 9v9 M9.5 9v9 M14.5 9v9 M19 9v9 M3 21h18 M3 18h18", "book": "M12 6c-2 -1.5 -5 -2 -9 -2v14c4 0 7 .5 9 2 2 -1.5 5 -2 9 -2V4c-4 0 -7 .5 -9 2z M12 6v14", "math": "M4 7h6 M7 4v6 M14 7h6 M4 14l6 6 M10 14l-6 6 M14 15h6 M14 19h6", "calendar": "M4 6h16a1 1 0 0 1 1 1v13a1 1 0 0 1 -1 1H4a1 1 0 0 1 -1 -1V7a1 1 0 0 1 1 -1z M3 11h18 M8 3v5 M16 3v5 M8 15h2 M14 15h2", "compass": "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0 -20 M15.5 8.5l-2 5 -5 2 2 -5z", "bolt": "M13 2L4 14h7l-1 8 9 -12h-7z", "target": "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0 -20 M12 6a6 6 0 1 0 0 12a6 6 0 1 0 0 -12 M12 10.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0 -3", "timer": "M12 7a8 8 0 1 0 0 16a8 8 0 1 0 0 -16 M12 11v5l3 2 M9 2h6 M12 2v5", "moon": "M20 14.5A8.5 8.5 0 1 1 9.5 4 7 7 0 0 0 20 14.5z", "refresh": "M20 11a8 8 0 0 0 -14 -4L4 9 M4 4v5h5 M4 13a8 8 0 0 0 14 4l2 -2 M20 20v-5h-5", "chart": "M3 21h18 M6 17v-5 M11 17V8 M16 17v-9 M21 17V4", "bed": "M3 20V6 M3 14h18v6 M3 14V11a2 2 0 0 1 2 -2h5a3 3 0 0 1 3 3v2"}, EMO = {"⚛️": "atom", "🧪": "flask", "🧬": "leaf", "🪨": "mountain", "🔤": "speech", "🏛️": "temple", "📜": "book", "📐": "math", "🗓️": "calendar", "🧭": "compass", "⚡": "bolt", "🎯": "target", "⏱": "timer", "⏱️": "timer", "🌙": "moon", "↺": "refresh", "📈": "chart", "🛏️": "bed"};
  function IC(k, z) { var d = ICONS[k]; return d ? '<svg viewBox="0 0 24 24" width="' + (z || 30) + '" height="' + (z || 30) + '" fill="none" stroke="#16161d" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>' : ''; }
  function svgify(scope) {
    (scope || document).querySelectorAll('.ic,.ftiles .e').forEach(function (el) {
      if (el.children.length) return; var k = EMO[el.textContent.trim()]; if (k) el.innerHTML = IC(k, el.classList.contains('e') ? 34 : 30);
    });
  }
  var SUBJECTS = [
    { n: 'فيزياء', c: '#2f8573', ico: '⚛️' },
    { n: 'كيمياء', c: '#d1603a', ico: '🧪' },
    { n: 'أحياء', c: '#8a9a52', ico: '🧬' },
    { n: 'جيولوجيا', c: '#6f7fa8', ico: '🪨' },
    { n: 'إنجليزي', c: '#a8794e', ico: '🔤' },
    { n: 'تاريخ', c: '#b0654f', ico: '🏛️' },
    { n: 'عربي', c: '#c8961e', ico: '📜' },
    { n: 'رياضيات', c: '#946e8c', ico: '📐' },
    { n: 'الرياضيات التطبيقية', c: '#7a6aa8', ico: '📐' },
    { n: 'جغرافيا', c: '#3f7fa0', ico: '🧭' },
    { n: 'إحصاء', c: '#a2703f', ico: '📈' },
    { n: 'فرنساوي', c: '#9a5a72', ico: '🔤' },
    { n: 'الرياضيات البحتة', c: '#8a6a9a', ico: '📐' },
    { n: 'علم النفس والاجتماع', c: '#7f8f4f', ico: '🧠' },
    { n: 'الفلسفة والمنطق', c: '#9a7f4f', ico: '🏛️' }
  ];
  var TIERS = [
    { k: 1, n: 'فهم', d: 'أسئلة مباشرة بخطوة واحدة' },
    { k: 2, n: 'تطبيق', d: 'مسائل بخطوتين أو تلاتة' },
    { k: 3, n: 'امتحان', d: 'أسئلة الامتحان الصعبة' }
  ];
  var KEYS = ['a', 'b', 'c', 'd'], LET = ['أ', 'ب', 'ج', 'د'];
  var DAY = 86400000, STEPS = [1, 3, 7];
  var UNIT_RE = /\d+(?:[.,]\d+)?\s?(?:keV|MeV|GeV|eV|kV|mV|Wb|\u03a9|\u03bcF|\u03bcC|mA|kHz|MHz|Hz|kW|kJ|\u00b0C|m\/s|cm|mm|nm|ms|kg|mol|rad|dB|V|A|T|W|J|N|C|F|H|s|m|g|K)\b/g;

  var root, S = load(), cache = {}, run = null;

  function load() {
    var s; try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { s = {}; }
    s.q = s.q || {}; s.diag = s.diag || {}; s.last = s.last || null; s.days = s.days || {};
    return s;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function ar(n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function iso(html) {
    return String(html || '').split('$').map(function (seg, i) {
      return i % 2 ? seg : seg.replace(UNIT_RE, function (m) { return '<span class="ltr">' + m + '</span>'; });
    }).join('$');
  }
  function typeset(el) {
    if (!el || !window.renderMathInElement) return;
    try {
      window.renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }, { left: '\\(', right: '\\)', display: false }], throwOnError: false, strict: false });
    } catch (e) {}
  }
  function sub(n) { return SUBJECTS.filter(function (s) { return s.n === n; })[0] || SUBJECTS[0]; }
  function enc(x) { return encodeURIComponent(x); }
  function today() { return new Date(Date.now() + 2 * 3600000).toISOString().slice(0, 10); }

  /* ---------- data ---------- */
  var INF = {};
  function jget(url) { if (INF[url]) return INF[url]; var p = fetch(url, { credentials: 'same-origin' }).then(function (r) { return r.json(); }); INF[url] = p; var cl = function () { delete INF[url]; }; p.then(cl, cl); return p; }
  function fixT(t) { return t == null ? t : String(t).replace(/\u0627([\u0623\u0625\u0622])\u0644/g, '\u0627\u0644$1').replace(/\\+(["'])/g, '$1').replace(/(\w)"(t|s|re|ll|ve|d|m)\b/g, "$1'$2"); }
  function badQ(q) {
    var ch = KEYS.map(function (k) { return String(q[k] == null ? '' : q[k]).trim(); }), lo = 0;
    ch.forEach(function (c) { if (/^[\u0621-\u064A]{1}\s*[.)]?$/.test(c) || /^[A-Da-d]$/.test(c)) lo++; });
    if (lo >= 3) return true;
    var b = String(q.body || ''), figs = 0; try { figs = JSON.parse(q.figs || '[]').length; } catch (e) {}
    if (/(\u0627\u0646\u0638\u0631|\u0631\u0627\u062c\u0639)\s*(\u0633|\u0627\u0644\u0633\u0624\u0627\u0644)\s*\d+/.test(b)) return true;
    if (!figs && /(\u0627\u0644\u0634\u0643\u0644|\u0627\u0644\u0631\u0633\u0645|\u0627\u0644\u0645\u062e\u0637\u0637|\u0627\u0644\u0635\u0648\u0631\u0629)\s*(\u0627\u0644\u0645\u0642\u0627\u0628\u0644|\u0627\u0644\u0645\u0648\u0636\u062d|\u0627\u0644\u062a\u0627\u0644\u064a|\u0627\u0644\u0622\u062a\u064a|\u0627\u0644\u0645\u062c\u0627\u0648\u0631|\u0627\u0644\u0628\u064a\u0627\u0646\u064a)|\u0628\u0627\u0644\u0634\u0643\u0644|\u0641\u064a \u0627\u0644\u0634\u0643\u0644|\u0645\u0646 \u0627\u0644\u0634\u0643\u0644|\u0628\u0627\u0644\u0631\u0633\u0645|\u0641\u064a \u0627\u0644\u0631\u0633\u0645/.test(b)) return true;
    if (b.length < 250 && /(\u0627\u0644\u0623\u0628\u064a\u0627\u062a|\u0627\u0644\u0627\u0628\u064a\u0627\u062a|\u0627\u0644\u0628\u064a\u062a|\u0627\u0644\u0641\u0642\u0631\u0629|\u0627\u0644\u0642\u0637\u0639\u0629|\u0627\u0644\u0646\u0635)\s*(\u0627\u0644\u0633\u0627\u0628\u0642|\u0627\u0644\u062a\u0627\u0644\u064a|\u0627\u0644\u0622\u062a\u064a|\u0627\u0644\u0645\u0642\u0627\u0628\u0644|\u0627\u0644\u0645\u0630\u0643\u0648\u0631)/.test(b)) return true;
    return false;
  }
  function cleanQs(A) { return (A || []).filter(function (q) { if (!q) return false; ['body', 'a', 'b', 'c', 'd', 'explanation'].forEach(function (k) { if (q[k] != null) q[k] = fixT(q[k]); }); return !badQ(q); }); }
  var FR = false;
  function badge(q) {
    if (q.src === 'ai') return '<div class="ai">🤖 تدريب بالذكاء الاصطناعي · إجابة مش مفتاح رسمي</div>';
    var g = /استرشادي/.test(q.session || ''), ss = q.session && !/استرشادي/.test(q.session) && q.session.length <= 14 ? ' · ' + esc(q.session) : '';
    var t = (g ? '📋 نموذج استرشادي' : '✅ امتحان حقيقي') + (q.year ? ' · ' + ar(q.year) : '') + ss;
    var w = q.src === 'na' || q.src === 'unv' ? 'غير مؤكدة' : q.src === 'tk' ? 'غير رسمية' : '';
    if (q.src === 'na' || q.src === 'unv') return '<div class="ai real unc">\u26a0\ufe0f \u063a\u064a\u0631 \u0645\u0624\u0643\u062f\u0629 \u00b7 ' + (q.year ? ar(q.year) : '\u0633\u0624\u0627\u0644 \u0645\u0646 \u0627\u0645\u062a\u062d\u0627\u0646') + '</div>';
    return '<div class="ai real">' + t + '</div>' + (w ? '<span class="uncert">' + w + '</span>' : '');
  }
  function srcTxt(q) { if (q.src === 'ai') return ''; var t = (q.year ? ar(q.year) : '') + (q.session && q.session.length <= 18 ? ' · ' + q.session : ''); return esc(t); }
  function mode() { return FR ? 'real' : (S.src === 'ai' ? 'ai' : 'real'); }
  function modeBar(rerender) {
    return '<div class="srcbar"><button data-sm="real" class="' + (mode() === 'real' ? 'on' : '') + '">✅ امتحانات حقيقية</button><button data-sm="ai" class="' + (mode() === 'ai' ? 'on' : '') + '">🤖 تدريب AI</button></div>' + (false ? '<div class="hint srcnote">أسئلة حقيقية من امتحانات الوزارة وعيّنات الوزارة، لسه ماعندناش مفتاح إجابتها. بتحل وتشوف الأسئلة من غير تصحيح ومش بتدخل في النتيجة والخريطة.</div>' : mode() === 'ai' ? '<div class="hint srcnote">أسئلة مولّدة بالذكاء الاصطناعي ومراجعة، مش من امتحان وزارة، وإجاباتها مش مفتاح رسمي. مش بتدخل في الامتحان ولا الخريطة.</div>' : '<div class="hint srcnote">أسئلة من امتحانات الثانوية العامة الفعلية بس. <a href="#/learn/past" style="color:inherit;font-weight:800">شوف الامتحانات السابقة</a></div>');
  }
  function bindMode() {
    root.querySelectorAll('[data-sm]').forEach(function (b) { b.onclick = function () { S.src = b.getAttribute('data-sm'); save(); cache = {}; show(); }; });
  }
  function lessons(s) {
    var ck = 'L' + mode() + s;
    if (cache[ck]) return Promise.resolve(cache[ck]);
    return jget('/api/lessons?subject=' + enc(s)).then(function (d) {
      var L = (d.lessons || []).map(function (x) { var y = {}; for (var k in x) y[k] = x[k]; if (x.real != null) y.count = mode() === 'ai' ? (x.ai || 0) : ((x.real || 0) + (x.na || 0)); return y; }).slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
      cache[ck] = L; return L;
    });
  }
  function difficulty(q) {
    var t = (q.body || '') + ' ' + KEYS.map(function (k) { return q[k] || ''; }).join(' ');
    var figs = 0; try { figs = JSON.parse(q.figs || '[]').length; } catch (e) {}
    var nums = (t.match(/\d+(?:[.,]\d+)?/g) || []).length;
    var ex = (q.explanation || '').length;
    var eq = ((q.explanation || '').match(/=/g) || []).length;
    return (figs ? 2 : 0) + Math.min(nums, 8) * 0.35 + Math.min(ex, 500) / 140 + Math.min(eq, 6) * 0.4 + Math.min((q.body || '').length, 300) / 150;
  }
  function questions(s, l) {
    var k = 'Q' + mode() + s + '|' + l;
    if (cache[k]) return Promise.resolve(cache[k]);
    return Promise.all([jget('/api/questions?subject=' + enc(s) + '&lesson=' + enc(l)), diffP]).then(function (rr) {
      var d = rr[0];
      var Q = cleanQs(d.questions || d).filter(function (q) { return q && q.answer && (q.answer === '?' || q[q.answer]) && ((mode() === 'ai' ? q.src === 'ai' : q.src !== 'ai')); });
      Q.forEach(function (q) { q._d = difficulty(q); });
      Q.sort(function (a, b) { return a._d - b._d || String(a.id).localeCompare(String(b.id)); });
      var n = Q.length;
      Q.forEach(function (q, i) { q._t = n < 3 ? 1 : (i < n / 3 ? 1 : (i < 2 * n / 3 ? 2 : 3)); });
      applyLv(Q);
      cache[k] = Q; return Q;
    });
  }
  var DIFF = {}, diffP = fetch('/diffmap.json').then(function (r) { return r.json(); }).catch(function () { return {}; }).then(function (d) { DIFF = d || {}; });
  function applyLv(Q) { Q.forEach(function (q) { var v = DIFF[q.id]; if (v >= 1 && v <= 3) { q._t = v; q._lv = 1; } }); }
  function tierQs(Q, t) { return Q.filter(function (q) { return q._t === t; }); }
  function st(id) { return S.q[id] || null; }
  function solved(q) { var x = st(q.id); return !!(x && x.s >= 1); }
  function dueList(Q) { var now = Date.now(); return Q.filter(function (q) { var x = st(q.id); return x && x.s === 0 && x.d && x.d <= now; }); }
  function wrongCount(Q) { return Q.filter(function (q) { var x = st(q.id); return x && x.s === 0; }).length; }
  function lstats(sn, ln) {
    var n = 0, c = 0;
    Object.keys(S.q).forEach(function (id) { var x = S.q[id]; if (x.sj === sn && x.ln === ln) { n += x.n; c += x.c; } });
    return { n: n, acc: n ? Math.round(100 * c / n) : null, weak: n >= 5 && c / n < 0.6 };
  }
  function pct(Q) { return Q.length ? Math.round(100 * Q.filter(solved).length / Q.length) : 0; }

  function record(q, ok, subj, lesson) {
    var x = S.q[q.id] || { n: 0, c: 0, s: 0, r: 0, d: 0 };
    x.n++; x.t = Date.now(); x.sj = subj; x.ln = lesson;
    if (ok) { x.c++; x.s++; if (x.d && x.s === 1 && x.n > 1) x.r = Math.min(3, x.r + 1); x.d = x.r >= 3 ? 0 : (x.r ? Date.now() + STEPS[x.r - 1] * DAY : 0); }
    else { x.s = 0; x.r = 0; x.d = Date.now() + DAY; }
    S.q[q.id] = x;
    S.base = S.base || {}; S.rec = S.rec || {}; S.dayacc = S.dayacc || {};
    var bb = S.base[subj] = S.base[subj] || { n: 0, c: 0 }; if (bb.n < 10) { bb.n++; if (ok) bb.c++; }
    var rr = S.rec[subj] = S.rec[subj] || []; rr.push(ok ? 1 : 0); if (rr.length > 20) rr.shift();
    var da = S.dayacc[today()] = S.dayacc[today()] || { n: 0, c: 0 }; da.n++; if (ok) da.c++;
    S.days[today()] = (S.days[today()] || 0) + 1;
    save();
    try { if (window.mahattatRecord) window.mahattatRecord({ qid: q.id, ok: ok, subject: subj, lesson: lesson }); } catch (e) {}
  }

  /* ---------- shell ---------- */
  function css() {
    var c = document.createElement('style');
    c.textContent = [
      '#s-learn{min-height:100svh;background:var(--bg);padding:74px 18px 60px}',
      '.spsel,.spin{width:100%;min-height:54px;border:2px solid #16161d;border-radius:14px;background:var(--card);font:800 16px inherit;font-family:inherit;padding:0 12px;color:#16161d}.spin[type=time]{text-align:center}',
      '.stcard{margin-top:18px;background:#fff;border:3px solid #16161d;border-radius:18px;box-shadow:5px 5px 0 #16161d;padding:16px}.sth{font-weight:900;font-size:17px}.stlbl{margin-top:12px;font-size:12px;font-weight:800;color:var(--soft)}.stbig{font-family:Rakkas,serif;font-size:24px;line-height:1.5;margin:4px 0 6px}',
      '.stmi{display:grid;gap:8px;margin:6px 0 10px}.stm{display:flex;gap:10px;align-items:center;text-align:right;min-height:52px;background:var(--card);border:2px solid #16161d;border-radius:12px;padding:8px 12px;font:800 15px inherit;font-family:inherit;color:#16161d}.stk{flex:0 0 24px;height:24px;border:2px solid #16161d;border-radius:8px;background:#fff}.stm.on{background:#d9f5e9}.stm.on .stk{background:#9fe3c8}.stm.on .stk:after{content:"✓";display:block;text-align:center;font-size:15px;line-height:20px}.stprog{min-height:20px;font-weight:800;color:#2a7a5a;text-align:center}',
      '.spai{margin-top:12px;font-size:12px;color:var(--soft);text-align:center}.rmrow{display:flex;gap:8px;margin-bottom:8px}.rmx{flex:0 0 54px;border:2px solid #16161d;border-radius:14px;background:var(--card);font-size:18px}',
      '.spcard{display:block;width:100%;text-align:right;margin:14px 0 4px;background:#fff4c9;border:3px solid #16161d;border-radius:16px;box-shadow:4px 4px 0 #16161d;padding:14px;font-family:inherit;color:#16161d}.spcard b{display:block;font-size:19px}.spcard small{font-size:13px;font-weight:700;color:#5b5240}',
      '#s-learn.calm{background-image:none!important;background-color:#f7f1e6!important}',
      'html.spr .topbar{display:none!important}html.spr #s-learn{padding-top:16px!important}',
      '.spw .sec{margin-top:18px}.spg{display:grid;grid-template-columns:1fr 1fr;gap:10px}.spg.three{grid-template-columns:1fr 1fr 1fr}',
      '.spp{background:var(--card);border:2px solid #16161d;border-radius:14px;padding:12px 8px;min-height:54px;font-weight:900;font-size:15px;color:#16161d;text-align:center}.spp small{display:block;font-size:11px;font-weight:700;color:var(--soft)}.spp b{font-size:20px}',
      '.spp.on{background:#9fe3c8;box-shadow:3px 3px 0 #16161d}',
      '.spsw{display:flex;align-items:center;gap:14px;width:100%;text-align:right;background:var(--card);border:2px solid #16161d;border-radius:16px;padding:12px 14px;margin-top:16px;min-height:60px}',
      '.spsw .kn{flex:0 0 46px;height:26px;border-radius:99px;background:#d9cdb8;border:2px solid #16161d;position:relative}.spsw .kn::after{content:"";position:absolute;top:2px;right:2px;width:18px;height:18px;border-radius:50%;background:#16161d;transition:transform .2s}.spsw.on .kn{background:#9fe3c8}.spsw.on .kn::after{transform:translateX(-20px)}',
      '.spsw .tx b{display:block;font-size:15.5px;font-weight:900}.spsw .tx small{color:var(--soft);font-size:12px;font-weight:700}',
      '.spgo{margin-top:20px;min-height:58px;font-size:17px}',
      '.spst{display:flex;justify-content:space-between;gap:10px;margin:16px 4px 6px;color:var(--soft);font-size:13px;font-weight:800}.spst b{color:#16161d;font-size:15px}',
      '.spwhy{margin-top:14px;background:var(--card);border:1.5px solid var(--line);border-radius:14px;padding:10px 14px;font-size:13.5px}.spwhy summary{font-weight:900;cursor:pointer;min-height:36px;display:flex;align-items:center}.spwhy ul{padding:0 18px 0 0;margin:6px 0}.spwhy p{color:var(--soft);font-size:12px;margin:8px 0 2px}',
      '.sp{max-width:560px;margin:0 auto;padding-bottom:110px}',
      '.sptop{display:flex;align-items:center;gap:10px;margin-bottom:8px}.spx{flex:0 0 44px;height:44px;border-radius:50%;border:2px solid #16161d;background:var(--card);font-size:16px;font-weight:900}',
      '.spseg{flex:1;display:flex;gap:6px}.spseg i{flex:1;height:14px;border-radius:99px;background:#e4d9c5;border:2px solid #16161d}.spseg i.on{background:#ffe680}.spseg i.r{background:#6fd3a6}.spseg i.w{background:#ffc28a}.spseg i.s{background:#cfc6b4}.spseg.big{margin:14px 0}.spseg.big i{height:20px}',
      '.sptm{font-weight:900;font-size:14px;color:var(--soft);min-width:44px;text-align:left}',
      '.spcnt{text-align:center;font-weight:800;color:var(--soft);font-size:14px;margin:4px 0 10px}.spcnt b{font-size:18px;color:#16161d}',
      '.spbar{height:6px;border-radius:9px;background:#e4d9c5;overflow:hidden;margin:0 4px 6px}.spbar i{display:block;height:100%;background:#9fe3c8;transition:width .5s linear}.sptx{text-align:center;color:var(--soft);font-size:12px;font-weight:800;min-height:16px}',
      '.spq{background:#fffdf6;border:2.5px solid #16161d;border-radius:20px;padding:18px 14px 12px;box-shadow:5px 5px 0 #16161d}',
      '.spb{font-size:20px;line-height:2;font-weight:800;margin-bottom:14px;color:#16161d}.spb img{max-width:100%;height:auto;display:block;margin:0 auto 10px}',
      '.spc{display:flex;align-items:center;gap:12px;width:100%;text-align:right;min-height:62px;padding:10px 12px;margin-bottom:10px;border:2px solid #16161d;border-radius:14px;background:#fff;font-size:17px;font-weight:700;color:#16161d}',
      '.spc .lt{flex:0 0 34px;height:34px;border-radius:50%;border:2px solid #16161d;display:grid;place-items:center;font-weight:900;background:#fff4c9}.spc .tt{flex:1;min-width:0}',
      '.spc.ok{background:#b6f0d6}.spc.no{background:#ffd9b0}.spc.dim{opacity:.5}',
      '.spmsg{margin:14px 2px 0;padding:12px 14px;border-radius:14px;font-size:15px;line-height:1.8;border:2px solid #16161d}.spmsg.g{background:#d8f5e6}.spmsg.a{background:#ffe9cc}.spmsg b{display:block;font-size:17px}.spmsg span{display:block;font-size:13px;color:#5b4a3d}',
      '.spex{margin-top:6px}.spex summary{font-weight:900;min-height:34px;display:flex;align-items:center;cursor:pointer}.spex div{font-size:14px;line-height:1.9}',
      '.spact{display:flex;gap:10px;margin-top:14px}.spact button{flex:1;min-height:48px;border-radius:99px;border:2px solid #16161d;background:transparent;font-weight:800;font-size:14px;color:#16161d}',
      '#spnx{position:fixed;left:0;right:0;bottom:0;padding:10px 16px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(180deg,rgba(247,241,230,0),#f7f1e6 40%);max-width:560px;margin:0 auto}.spnb{margin:0;min-height:58px;font-size:17px}',
      '.spend,.spbrk{padding-top:24px}.spres{text-align:center;font-size:17px;font-weight:800}.spres b{font-size:30px;font-family:Rakkas,serif}.spnote{background:#fff4c9;border:2px solid #16161d;border-radius:14px;padding:10px 14px;font-size:14px;font-weight:800;margin:10px 0}',
      '.spbub{width:170px;height:170px;margin:26px auto 10px;border-radius:50%;background:#9fe3c8;border:3px solid #16161d;display:grid;place-items:center;font-weight:900;font-size:20px;transition:transform 4s ease-in-out;transform:scale(.7)}.spbub.in{transform:scale(1)}',
      '.spclock{text-align:center;font-family:Rakkas,serif;font-size:34px;margin-bottom:4px;font-variant-numeric:tabular-nums}',
      '@media (prefers-reduced-motion:reduce){.spbub{transition:none}.spbar i{transition:none}}',
      '#s-learn .wrap{max-width:560px;margin:0 auto}',
      '.lh{display:flex;align-items:center;gap:12px;margin-bottom:18px}',
      '.lh .back{background:var(--card);border:1.5px solid var(--line);font-size:12px;font-weight:800;padding:8px 14px;border-radius:99px}',
      '.lh .ttl{font-family:Rakkas,serif;font-size:26px;line-height:1.3}',
      '.sign{position:relative;margin:0 auto 22px;width:max-content;max-width:100%;background:var(--panel);color:var(--cream);font-weight:900;font-size:15px;padding:12px 26px;border-radius:14px;border-top:9px solid var(--sign);box-shadow:0 10px 24px rgba(67,48,42,.22)}',
      '.big{font-family:Rakkas,serif;font-size:34px;line-height:1.25;margin:4px 0 6px}',
      '.sub{color:var(--soft);font-size:14px;margin-bottom:18px}',
      '.card{display:flex;align-items:center;gap:14px;width:100%;text-align:right;background:var(--card);border:1.5px solid var(--line);border-radius:20px;padding:15px 16px;margin-bottom:12px;box-shadow:0 6px 18px rgba(67,48,42,.07)}',
      '.card .ic{flex:0 0 46px;height:46px;border-radius:14px;display:grid;place-items:center;font-size:22px;color:#fff}',
      '.card .tx{flex:1;min-width:0}.card .tx b{display:block;font-size:16.5px;font-weight:900}.card .tx small{color:var(--soft);font-size:12.5px;font-weight:700}',
      '.card .bar{height:7px;border-radius:9px;background:var(--line);margin-top:8px;overflow:hidden}.card .bar i{display:block;height:100%;border-radius:9px}',
      '.card .go{font-size:18px;color:var(--faint)}',
      '.card.cont{background:var(--panel);color:var(--cream);border-color:var(--panel)}.card.cont small{color:#d8c7ae}.card.cont .go{color:var(--sign)}',
      '.card.rec{border-color:var(--sign);box-shadow:0 0 0 3px rgba(235,165,63,.22)}',
      '.card .num{flex:0 0 46px;height:46px;border-radius:50%;display:grid;place-items:center;font-weight:900;font-size:17px;border:4px solid var(--panel);background:var(--card)}',
      '.ring{flex:0 0 52px;height:52px;border-radius:50%;display:grid;place-items:center;font-weight:900;font-size:12.5px;background:conic-gradient(var(--rc) calc(var(--p)*1%),var(--line) 0)}',
      '.ring span{width:40px;height:40px;border-radius:50%;background:var(--card);display:grid;place-items:center}',
      '.tag{display:inline-block;background:var(--sign);color:var(--panel);font-size:11px;font-weight:900;border-radius:99px;padding:2px 10px;margin-right:6px;vertical-align:middle}',
      '.hint{color:var(--faint);font-size:12px;font-weight:700;margin:6px 4px 16px}',
      '.sec{font-size:13px;font-weight:900;color:var(--soft);margin:22px 4px 10px}',
      '.pbtn{display:block;width:100%;text-align:center;background:var(--sign);color:var(--panel);font-weight:900;font-size:15px;padding:15px;border-radius:99px;box-shadow:0 10px 24px rgba(67,48,42,.22);margin-top:10px}',
      '.pbtn.ghost{background:transparent;color:var(--panel);border:2px solid var(--panel);box-shadow:none}',
      '.stats{display:flex;gap:10px;margin-bottom:6px}.stats div{flex:1;background:var(--card);border:1.5px solid var(--line);border-radius:18px;padding:12px 6px;text-align:center}',
      '.stats b{display:block;font-family:Rakkas,serif;font-size:26px;line-height:1.2}.stats small{color:var(--soft);font-size:11.5px;font-weight:800}',
      /* practice */
      '#s-learn.dark{background:#2c1f19;color:var(--cream)}',
      '.pq{background:var(--card);color:var(--ink);border-radius:22px;padding:18px 16px 12px;box-shadow:0 14px 34px rgba(0,0,0,.35)}',
      '.pq .org{font-size:11.5px;font-weight:800;color:var(--soft);margin-bottom:8px}',
      '.pq .bd{font-size:17.5px;font-weight:700;line-height:1.85;margin-bottom:12px}',
      '.pq .bd img{display:block;max-width:100%;max-height:230px;margin:0 auto 8px;border-radius:12px;border:1.5px solid var(--line);background:#fff;padding:6px}',
      '.pc{display:flex;align-items:center;gap:12px;width:100%;text-align:right;padding:12px 10px;border-radius:14px;font-size:15px;font-weight:700;border:1.5px solid transparent;margin-bottom:4px}',
      '.pc .lt{flex:0 0 28px;height:28px;border-radius:50%;border:2.5px solid var(--faint);display:grid;place-items:center;font-size:12px;font-weight:900;color:var(--soft)}',
      '.pc.ok{background:rgba(47,133,115,.14);border-color:var(--teal)}.pc.ok .lt{background:var(--teal);border-color:var(--teal);color:#fff}',
      '.pc.bad{background:rgba(194,90,74,.13);border-color:var(--rose)}.pc.bad .lt{background:var(--rose);border-color:var(--rose);color:#fff}',
      '.pc.dim{opacity:.45}',
      '.pb{display:flex;gap:5px;margin:2px 0 14px}.pb i{flex:1;height:6px;border-radius:9px;background:rgba(246,239,227,.18)}.pb i.on{background:var(--sign)}.pb i.w{background:var(--rose)}.pb i.r{background:var(--teal)}',
      '.fb{margin-top:12px;border-top:2px dashed var(--line);padding-top:12px;font-size:14.5px;line-height:1.85}',
      '.fb .v{font-weight:900;font-size:15.5px;margin-bottom:6px}.fb .v.ok{color:var(--teal)}.fb .v.bad{color:var(--rose)}',
      '.fb .idea{background:rgba(235,165,63,.15);border-radius:12px;padding:9px 12px;margin-top:8px}',
      '.pc{position:relative}.ink{position:absolute;inset:-4px;width:calc(100% + 8px);height:calc(100% + 8px);pointer-events:none;overflow:visible}.ink path{fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:var(--l,400);stroke-dashoffset:var(--l,400);animation:inkd .55s .1s ease-out forwards}.ink.red path{stroke:#d1362b;stroke-width:3.2}.ink.grn path{stroke:#1f7a57;stroke-width:3.4}@keyframes inkd{to{stroke-dashoffset:0}}',
      '.askq{background:var(--panel)!important;color:var(--cream,#fff)!important;border:2.5px solid #16161d!important;opacity:1!important;font-weight:900;box-shadow:3px 3px 0 #16161d!important}',
      '.chk{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:800;color:#7c6a5b;margin:6px 0 2px}.chk i{width:14px;height:14px;border:2.5px solid #c9b79b;border-top-color:#d1362b;border-radius:50%;animation:spn .8s linear infinite}@keyframes spn{to{transform:rotate(360deg)}}',
      '.sw{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}.sw div{border:2.5px solid #16161d;border-radius:12px;padding:10px 8px;text-align:center;background:#fffaf0}.sw b{display:block;font-size:22px}.sw small{font-weight:800;font-size:12px}.sw .hot{background:#ffd9d2;box-shadow:3px 3px 0 #16161d}',
      '.nb{background:#fffdf5;background-image:repeating-linear-gradient(#fffdf5 0 29px,#cfe0ee 29px 30px);border:2.5px solid #16161d;border-radius:14px;padding:12px 14px 10px 14px;margin:0 0 12px;position:relative;box-shadow:4px 4px 0 #16161d;line-height:30px}.nb:before{content:"";position:absolute;top:0;bottom:0;right:34px;width:2px;background:#e9a9a2}.nb .q{font-weight:800;font-size:14.5px;padding-right:30px;line-height:30px}.nb .a{font-size:13px;color:#1f7a57;font-weight:800;padding-right:30px;line-height:24px}.nb .tg{display:inline-block;font-size:10.5px;font-weight:900;background:#ffd84d;border:1.5px solid #16161d;border-radius:6px;padding:0 6px;line-height:18px;margin-left:6px;transform:rotate(-3deg)}',
      '.uncert{display:inline-block;margin:0 6px 10px 0;font-size:10.5px;font-weight:800;color:#8a6d1d;background:#fff4c9;border:1.5px solid #e2c75a;border-radius:99px;padding:3px 9px}.topbar{position:absolute!important}','.ai{display:inline-block;margin:0 0 10px;background:rgba(148,110,140,.16);border:1.5px solid rgba(148,110,140,.45);color:#7c5a76;font-size:11px;font-weight:900;border-radius:99px;padding:5px 11px}',
      '.ltr{direction:ltr;unicode-bidi:isolate;display:inline-block}',
      '.dk .pbtn{box-shadow:0 10px 24px rgba(0,0,0,.3)}',
      '.dk .lh .back{background:transparent;color:#c8b39e;border-color:rgba(246,239,227,.25)}',
      '#s-learn{background:radial-gradient(120% 60% at 12% -8%,rgba(235,165,63,.28),transparent 60%),radial-gradient(90% 50% at 100% 0,rgba(47,133,115,.10),transparent 55%),linear-gradient(180deg,#f6efe3 0,#f1e6d1 100%);background-attachment:fixed}',
      '#s-learn::before{content:"";position:fixed;left:0;right:0;bottom:0;height:150px;pointer-events:none;z-index:0;background:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 500 150%27 preserveAspectRatio=%27none%27%3E%3Cpath d=%27M0 90 Q90 40 190 78 T380 66 T500 86 V150 H0Z%27 fill=%27%23c8a97c%27 fill-opacity=%27.16%27/%3E%3Cpath d=%27M0 118 Q120 84 240 110 T500 104 V150 H0Z%27 fill=%27%2343302a%27 fill-opacity=%27.07%27/%3E%3C/svg%3E") bottom/100% 100% no-repeat}',
      '#s-learn.dark::before{display:none}',
      '#s-learn .wrap{position:relative;z-index:1}',
      '.scn{display:block;width:100%;height:118px;border-radius:22px;box-shadow:0 14px 30px rgba(67,48,42,.22),inset 0 -2px 0 rgba(0,0,0,.08);margin-bottom:16px}',
      '.card{box-shadow:0 1px 0 #fff inset,0 10px 24px rgba(67,48,42,.10),0 2px 4px rgba(67,48,42,.06);transition:transform .18s,box-shadow .18s}.card:active{transform:translateY(2px) scale(.99);box-shadow:0 4px 10px rgba(67,48,42,.12)}',
      '.card .ic{background-image:linear-gradient(160deg,rgba(255,255,255,.28),transparent 55%);box-shadow:0 6px 14px rgba(67,48,42,.22),inset 0 -3px 0 rgba(0,0,0,.14)}',
      '.sign{box-shadow:0 14px 26px rgba(67,48,42,.28),0 3px 0 rgba(0,0,0,.18)}',
      '.cf{position:absolute;width:8px;height:8px;border-radius:50%;pointer-events:none;animation:cf .85s ease-out forwards;z-index:5}',
      '@keyframes cf{to{transform:translate(var(--dx),var(--dy)) scale(.4);opacity:0}}',
      '@media (prefers-reduced-motion:no-preference){',
      '#s-learn .wrap>*{animation:lr .5s cubic-bezier(.22,.9,.3,1) both}#s-learn .wrap>*:nth-child(2){animation-delay:.05s}#s-learn .wrap>*:nth-child(3){animation-delay:.1s}#s-learn .wrap>*:nth-child(4){animation-delay:.14s}',
      '#sl .card,#ll .card,#lb .card{animation:lr .55s cubic-bezier(.22,.9,.3,1) both}#sl .card:nth-child(2),#ll .card:nth-child(2),#lb .card:nth-child(2){animation-delay:.06s}#sl .card:nth-child(3),#ll .card:nth-child(3),#lb .card:nth-child(3){animation-delay:.12s}#sl .card:nth-child(4),#ll .card:nth-child(4){animation-delay:.18s}#sl .card:nth-child(5),#ll .card:nth-child(5){animation-delay:.24s}#sl .card:nth-child(6){animation-delay:.3s}',
      '@keyframes lr{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}',
      '.pq{animation:qin .5s cubic-bezier(.22,.9,.3,1) both}@keyframes qin{from{opacity:0;transform:translateX(-46px) rotate(-1deg)}to{opacity:1;transform:none}}',
      '.pc.ok{animation:pop .45s cubic-bezier(.3,1.6,.5,1)}@keyframes pop{0%{transform:scale(.96)}60%{transform:scale(1.035)}100%{transform:scale(1)}}',
      '.pc.bad{animation:shk .4s}@keyframes shk{20%{transform:translateX(7px)}40%{transform:translateX(-6px)}60%{transform:translateX(4px)}80%{transform:translateX(-2px)}}',
      '.pb i.r,.pb i.w{animation:pb .4s both}@keyframes pb{from{transform:scaleY(.2)}to{transform:none}}',
      '.res .big{animation:cnt .8s cubic-bezier(.3,1.5,.5,1) both}@keyframes cnt{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}',
      '.scn{animation:scn .7s ease-out both}@keyframes scn{from{transform:scale(1.04);opacity:.4}to{transform:none;opacity:1}}',
      '}',
      '@media (prefers-reduced-motion:no-preference){.fl{animation:fl 6s ease-in-out infinite}@keyframes fl{0%,100%{transform:translate(0,0)}50%{transform:translate(8px,-14px)}}.hl1{animation:hd 9s ease-in-out infinite alternate}@keyframes hd{to{transform:translateX(-14px)}}.swp{animation:swp 5.5s ease-in-out infinite}@keyframes swp{0%{transform:translateX(0)}60%,100%{transform:translateX(780px)}}.bb{animation:bb 3.2s ease-in infinite}@keyframes bb{from{transform:translateY(12px);opacity:.9}to{transform:translateY(-22px);opacity:0}}.orb{animation:orb 4s ease-in-out infinite alternate}@keyframes orb{to{transform:translateX(70px) translateY(30px)}}}',
      '.card:hover{transform:translateY(-2px)}.card .ic{position:relative;overflow:hidden}.card .ic::after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 30% 20%,rgba(255,255,255,.35),transparent 55%)}',
      '.mot{margin:10px 0 14px;padding:12px 14px;border-radius:16px;background:rgba(235,165,63,.16);border:1.5px dashed rgba(200,150,30,.5);font-size:13.5px;font-weight:800;line-height:1.8;color:var(--ink,#43302a)}',
      '.card.dn{opacity:.6}.card.dn .ic{background:var(--teal)!important}',
      '.card.pick .chk{width:26px;height:26px;border-radius:9px;border:2px solid var(--line);display:grid;place-items:center;color:#fff;font-size:15px}.card.pick.on .chk{background:var(--teal);border-color:var(--teal)}.card.pick.on .chk::after{content:"✓"}',
      '.chips{display:flex;gap:8px;margin:0 0 12px;flex-wrap:wrap}.chips button{background:var(--card);border:1.5px solid var(--line);border-radius:99px;padding:8px 14px;font-size:13px;font-weight:800}',
      '.dtin{width:100%;font:inherit;font-size:17px;font-weight:800;padding:14px;border-radius:16px;border:1.5px solid var(--line);background:var(--card);margin-bottom:16px;direction:ltr;text-align:center}',
      '.lvr{display:flex;align-items:center;gap:10px;background:var(--card);border:1.5px solid var(--line);border-radius:16px;padding:11px 14px;margin-bottom:8px;flex-wrap:wrap}.lvr b{font-size:15px}.lvr small{flex-basis:100%;color:var(--soft);font-size:12px;font-weight:800}.lvt{color:#fff;font-size:11.5px;font-weight:900;padding:3px 10px;border-radius:99px}',
      '.gr{background:var(--card);border:1.5px solid var(--line);border-radius:18px;padding:12px 14px;margin-bottom:10px}.gb{display:flex;align-items:center;gap:8px;margin:6px 0;font-size:12px;font-weight:800}.gb span{width:46px;color:var(--soft)}.gb i{display:block;height:10px;border-radius:9px}.gb em{font-style:normal}.gr small{color:var(--soft);font-weight:800;font-size:12.5px}',
      '.spk{display:flex;align-items:flex-end;gap:5px;height:80px;margin-bottom:10px}.spk div{flex:1;display:flex;align-items:flex-end}.spk i{display:block;width:100%;background:var(--teal);border-radius:5px 5px 2px 2px}',
      '.askq{margin-top:10px;font-size:13px}',
      '.emf{margin-top:14px;padding:0 6px;display:flex;flex-direction:column;gap:9px;text-align:center}.emf .or{font-size:12px;font-weight:800;opacity:.7}.emf input{border:3px solid #16161d;border-radius:14px;padding:11px 14px;font:inherit;font-size:15px;background:#fffaf0;color:#16161d;width:100%;box-sizing:border-box}.emf .pbtn{margin:0}.emf .fine{min-height:18px}',
      '.cch{display:flex;flex-direction:column;gap:10px;margin:10px 0 14px}','.cb{max-width:84%;padding:10px 14px;border-radius:18px;font-size:14.5px;font-weight:700;line-height:1.8}','.cb.ai{align-self:flex-start;background:var(--card);border:1.5px solid var(--line)}','.cb.me{align-self:flex-end;background:#43302a;color:#fff6e6}','.cin textarea{width:100%;box-sizing:border-box;border:1.5px solid var(--line);border-radius:16px;padding:12px 14px;font:inherit;font-size:15px;background:var(--card);color:var(--ink,#43302a)}','.ltoast{position:fixed;bottom:40px;left:50%;transform:translateX(-50%);background:#43302a;color:#fff;padding:10px 18px;border-radius:99px;font-size:13px;font-weight:800;z-index:99}',
      '.gate .topbar{display:none}.gate #s-learn{padding-top:26px}',
      '.land{text-align:center}.lscn{height:150px;margin-bottom:20px}.land .big{font-size:30px}.land .sign{margin-bottom:16px}',
      '.lf{display:grid;gap:8px;margin:18px 0}.lf div{display:flex;align-items:center;gap:12px;background:var(--card);border:1.5px solid var(--line);border-radius:16px;padding:11px 14px;text-align:right;font-weight:800;font-size:14px}.lf b{flex:0 0 30px;height:30px;border-radius:10px;background:var(--teal);color:#fff;display:grid;place-items:center;font-family:Rakkas,serif}',
      '.lstat{display:flex;gap:8px;margin-bottom:18px}.lstat div{flex:1;background:var(--card);border:1.5px solid var(--line);border-radius:16px;padding:10px 4px}.lstat b{display:block;font-family:Rakkas,serif;font-size:22px}.lstat small{color:var(--soft);font-size:11.5px;font-weight:800}',
      '.fine{color:var(--soft);font-size:12px;font-weight:700;margin-top:12px}',
      '.agb{display:flex;justify-content:center;margin:22px 0 10px;min-height:44px}.gfake{display:flex;align-items:center;gap:10px;background:#43302a;color:#fff;border-radius:99px;padding:13px 26px;font-size:15px;font-weight:800;box-shadow:0 10px 22px rgba(67,48,42,.28)}.gfake .gl{background:#fff;color:#c0503a;border-radius:50%;width:24px;height:24px;display:grid;place-items:center;font-weight:900}',
      '.skip{margin-top:8px;background:none;color:var(--soft);font-weight:800;font-size:13px;text-decoration:underline;padding:10px}',
      '.gate #s-learn{padding:0 0 60px}.gate #s-learn .wrap{max-width:560px}',
      '.wlogo2{display:inline-flex;align-items:center;gap:10px;background:#f6efe3;border:3px solid #16161d;border-radius:20px;box-shadow:4px 4px 0 #16161d;padding:8px 16px 8px 12px;transform:rotate(-2deg)}.wlogo2 img:first-child{border-radius:50%}',
      '.wl2{text-align:center;color:var(--ink,#43302a)}.hsc{display:block;width:100%;height:330px}.wh{margin-top:-96px;position:relative;padding:0 22px 26px;color:#fff6e6;background:linear-gradient(180deg,rgba(58,40,33,0) 0,#3a2821 80px,#3a2821 100%);border-radius:0 0 28px 28px}.wlogo{display:inline-block;font-family:Rakkas,serif;font-size:34px;background:#eba53f;color:#43302a;padding:2px 22px 4px;border-radius:14px;margin-bottom:12px;box-shadow:0 8px 20px rgba(0,0,0,.3)}',
      '.wh h1{font-family:Rakkas,serif;font-size:34px;line-height:1.35;margin:6px 0 10px;color:#fff6e6;text-shadow:0 2px 12px rgba(0,0,0,.4)}.wh p{font-size:14.5px;line-height:1.9;color:#f3e4cc;margin:0 0 18px;font-weight:700}.wh .skip{color:#e8d4b4}',
      '.ws{padding:34px 18px 0;opacity:0;transform:translateY(22px);transition:opacity .6s,transform .6s cubic-bezier(.22,.9,.3,1)}.ws.in{opacity:1;transform:none}.wk{font-size:12px;font-weight:900;color:var(--teal);letter-spacing:.5px}.wk2{font-family:Rakkas,serif;font-size:24px;margin:2px 0 16px}',
      '.wcmp{display:grid;gap:12px}.wcmp>div{background:var(--card);border:1.5px solid var(--line);border-radius:20px;padding:12px;text-align:right}.wcmp b{display:block;font-size:15px;margin-top:10px}.wcmp small{color:var(--soft);font-weight:700;font-size:12.5px}.mini{width:100%;height:auto;border-radius:14px;display:block}',
      '.dq{background:#43302a;color:#f6efe3;border-radius:22px;padding:16px;text-align:right;box-shadow:0 16px 34px rgba(67,48,42,.3)}.dqb{font-weight:800;line-height:1.9;margin-bottom:12px;font-size:15px}.dq .pc{margin-bottom:8px}.dqf{margin-top:10px;font-weight:800;line-height:1.8;font-size:14px}.dq .idea{margin-top:8px;font-weight:700;font-size:13px;color:#e8d4b4}',
      '.tl{position:relative;text-align:right;padding-right:4px}.tl::before{content:"";position:absolute;right:21px;top:10px;bottom:10px;width:3px;background:repeating-linear-gradient(var(--teal) 0 6px,transparent 6px 12px);opacity:.5}.tli{position:relative;display:flex;gap:14px;align-items:flex-start;margin-bottom:18px}.tli>span{flex:0 0 40px;height:40px;border-radius:14px;background:var(--teal);color:#fff;font-family:Rakkas,serif;font-size:20px;display:grid;place-items:center;box-shadow:0 8px 16px rgba(47,133,115,.35);position:relative}.tli b{display:block;font-size:16px}.tli small{display:block;color:var(--soft);font-weight:700;line-height:1.8;font-size:13px;margin-top:2px}',
      '.wend{padding-bottom:24px}',
      '@media (prefers-reduced-motion:no-preference){.stw{animation:tw 3s ease-in-out infinite;fill:#fff}@keyframes tw{50%{opacity:.2}}.hp{stroke-dashoffset:0;animation:hpd 6s linear infinite}@keyframes hpd{to{stroke-dashoffset:-110}}.flg{transform-origin:392px 112px;animation:fw 2s ease-in-out infinite alternate}@keyframes fw{to{transform:skewY(-8deg)}}.fl2{animation:fl 7s ease-in-out infinite}}',
      '.res{position:relative}.res.good::before{content:"";position:absolute;inset:-10px 0 auto;height:140px;background:radial-gradient(circle at 50% 40%,rgba(235,165,63,.35),transparent 65%);pointer-events:none}',
      '.tag.weak{background:var(--rose);color:#fff}',
      '.tm{margin-right:auto;font-weight:900;font-size:15px;color:var(--sign);direction:ltr}',
      '.dots{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}.dots button{width:26px;height:26px;border-radius:8px;font-size:11px;font-weight:900;background:rgba(246,239,227,.14);color:#e8d9c2}.dots button.ans{background:var(--teal);color:#fff}.dots button.cur{outline:2px solid var(--sign)}',
      '.pc.sel{background:rgba(235,165,63,.2);border-color:var(--sign)}.pc.sel .lt{background:var(--sign);border-color:var(--sign);color:var(--panel)}',
      '.wl{margin-bottom:10px;background:var(--card);border:1.5px solid var(--line);border-radius:16px;padding:12px 14px}.wl .bar{height:7px;border-radius:9px;background:var(--line);margin-top:6px;overflow:hidden}.wl .bar i{display:block;height:100%}',
      '.rq{background:var(--card);border:1.5px solid var(--line);border-radius:18px;padding:14px;margin-bottom:12px;font-size:14.5px;line-height:1.85}',
      '.res{text-align:center;padding:30px 10px}.res .big{font-size:46px;color:var(--sign)}'
,
      '#s-learn{--bg:#f8f4e8;--card:#fff;--panel:#16161d;--panel-2:#2a2a36;--ink:#16161d;--soft:#5b5b68;--faint:#9a9aa6;--line:#ddd6c3;--teal:#16875f;--sign:#ffd84d;--rose:#d9422e;--cream:#fffbef;background-color:#f8f4e8;background-image:linear-gradient(rgba(22,22,29,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(22,22,29,.045) 1px,transparent 1px);background-size:26px 26px}',
      '#s-learn.dark,#s-learn.dk{background-color:#16161d;background-image:linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px)}',
      '#s-learn .card,#s-learn .pq,#s-learn .wl{background:#fff;border:2px solid #16161d;border-radius:16px;box-shadow:4px 4px 0 #16161d;transition:transform .12s,box-shadow .12s;animation:none}',
      '#s-learn .card:hover{transform:none}#s-learn .card:active{transform:translate(3px,3px);box-shadow:1px 1px 0 #16161d}',
      '#s-learn .card .ic{border:2px solid #16161d;border-radius:12px;color:#16161d;box-shadow:none;background-image:none;filter:saturate(.9) brightness(1.18)}#s-learn .card .ic::after{display:none}',
      '#s-learn .card .bar,#s-learn .wl .bar{height:10px;border-radius:5px;background:#fff;border:2px solid #16161d;box-sizing:border-box}#s-learn .card .bar i{border-radius:3px}',
      '#s-learn .pbtn{background:#ffd84d;color:#16161d;border:2px solid #16161d;border-radius:14px;box-shadow:4px 4px 0 #16161d;animation:none}#s-learn .pbtn:active{transform:translate(3px,3px);box-shadow:1px 1px 0 #16161d}',
      '#s-learn .pbtn.ghost{background:transparent;box-shadow:none;border-color:#16161d}',
      '#s-learn.dk .pbtn.ghost{color:#fffbef;border-color:rgba(255,251,239,.5)}',
      '#s-learn .sign{background:#ffd84d;color:#16161d;border:2px solid #16161d;border-top-width:2px;border-radius:12px;box-shadow:4px 4px 0 #16161d;font-family:Rakkas,serif;font-size:17px}',
      '#s-learn .lh .back{background:#fff;border:2px solid #16161d;border-radius:12px;box-shadow:3px 3px 0 #16161d;color:#16161d}',
      '#s-learn .pc{border:2px solid #16161d;border-radius:12px;background:#fff;color:#16161d}#s-learn .pc.ok{background:#b6f0d6}#s-learn .pc.bad{background:#ffc9bf}#s-learn .pc.sel{background:#ffe680}',
      '#s-learn .mot{background:#ffe680;border:2px solid #16161d;border-style:solid;border-radius:14px;color:#16161d}',
      '#s-learn .cb.me{background:#16161d}#s-learn .cb.ai{border:2px solid #16161d;box-shadow:3px 3px 0 #16161d}',
      '#s-learn .ftiles{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:4px 0 16px}#s-learn .ftiles button{text-align:right;border:2px solid #16161d;border-radius:16px;padding:14px 14px 16px;box-shadow:4px 4px 0 #16161d;display:block;color:#16161d}#s-learn .ftiles button:active{transform:translate(3px,3px);box-shadow:1px 1px 0 #16161d}#s-learn .ftiles .e{font-size:28px;display:block}#s-learn .ftiles b{display:block;font-size:16px;font-weight:900;margin-top:8px}#s-learn .ftiles small{font-size:12px;font-weight:700}',
      '#sl .card .ic{flex:0 0 58px;height:58px;border-radius:16px;font-size:30px;transform:rotate(-5deg);box-shadow:3px 3px 0 #16161d;filter:brightness(1.45) saturate(.85)}#sl .card:nth-child(even) .ic{transform:rotate(4deg)}',
      '#s-learn .ic svg,#s-learn .ftiles .e svg{display:block}#s-learn .card .ic{flex-shrink:0}#s-learn .card.cont{background:#16161d}#s-learn .card.cont b{color:#fffbef}#s-learn .card.cont small{color:#d8d2c0}#s-learn .card.cont .go{color:#ffd84d}',
    ].join('\n');
    document.head.appendChild(c);
  }


  /* ---------- illustrated scenes (original, inline SVG) ---------- */
  function scene(n, c) {
    var hills = '<path d="M0 118 Q70 80 150 104 T300 92 T500 110 V150 H0Z" fill="#fff" opacity=".16"/><path d="M0 134 Q90 104 190 124 T360 116 T500 130 V150 H0Z" fill="#fff" opacity=".22"/>';
    var art = {
      'فيزياء': '<g fill="none" stroke="#fff" stroke-width="2.4" opacity=".85"><ellipse cx="360" cy="62" rx="62" ry="22"/><ellipse cx="360" cy="62" rx="62" ry="22" transform="rotate(60 360 62)"/><ellipse cx="360" cy="62" rx="62" ry="22" transform="rotate(-60 360 62)"/></g><circle cx="360" cy="62" r="9" fill="#fff"/><path d="M40 70 q18 -26 36 0 t36 0 t36 0" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>',
      'كيمياء': '<path d="M330 28h40v34l28 52a10 10 0 0 1-9 14H311a10 10 0 0 1-9-14l28-52z" fill="#fff" opacity=".28"/><path d="M318 92h64l14 26a6 6 0 0 1-5 9H309a6 6 0 0 1-5-9z" fill="#fff" opacity=".7"/><g fill="#fff"><circle cx="350" cy="78" r="5" opacity=".9"/><circle cx="366" cy="64" r="3.5" opacity=".8"/><circle cx="342" cy="56" r="3" opacity=".7"/></g><g fill="none" stroke="#fff" stroke-width="2.2" opacity=".6"><circle cx="70" cy="60" r="12"/><circle cx="104" cy="40" r="7"/><circle cx="52" cy="92" r="6"/></g>',
      'أحياء': '<path d="M330 120C330 70 360 40 410 30C412 80 384 118 330 120Z" fill="#fff" opacity=".7"/><path d="M332 118C352 90 376 64 404 40" stroke="' + c + '" stroke-width="2.4" fill="none"/><g stroke="#fff" stroke-width="2.4" fill="none" opacity=".8"><path d="M60 20c30 20 30 40 0 60s-30 40 0 60"/><path d="M96 20c-30 20-30 40 0 60s30 40 0 60"/></g><g stroke="#fff" stroke-width="2" opacity=".6"><path d="M66 38h24M62 60h32M66 82h24M66 104h24"/></g>',
      'جيولوجيا': '<path d="M250 130L330 40L372 84L410 52L480 130Z" fill="#fff" opacity=".3"/><path d="M330 40L352 62L338 66L326 56Z" fill="#fff" opacity=".85"/><g opacity=".6"><rect x="30" y="86" width="150" height="10" rx="5" fill="#fff"/><rect x="42" y="102" width="150" height="10" rx="5" fill="#fff" opacity=".7"/><rect x="24" y="118" width="150" height="10" rx="5" fill="#fff" opacity=".5"/></g>',
      'إنجليزي': '<g fill="#fff"><path d="M300 30h110a14 14 0 0 1 14 14v36a14 14 0 0 1-14 14h-56l-26 20v-20h-28a14 14 0 0 1-14-14V44a14 14 0 0 1 14-14z" opacity=".75"/><path d="M60 52h90a12 12 0 0 1 12 12v26a12 12 0 0 1-12 12h-18v16l-20-16H60a12 12 0 0 1-12-12V64a12 12 0 0 1 12-12z" opacity=".4"/></g><g fill="' + c + '" font-family="Tajawal" font-weight="900" font-size="30"><text x="332" y="82">Aa</text></g>',
      'تاريخ': '<g fill="#fff" opacity=".75"><rect x="300" y="38" width="130" height="10" rx="3"/><rect x="310" y="54" width="14" height="66"/><rect x="342" y="54" width="14" height="66"/><rect x="374" y="54" width="14" height="66"/><rect x="406" y="54" width="14" height="66"/><rect x="296" y="120" width="138" height="9" rx="3"/><path d="M296 38L365 8L434 38Z" opacity=".9"/></g><circle cx="80" cy="56" r="26" fill="#fff" opacity=".35"/>',
      'عربي': '<g fill="none" stroke="#fff" stroke-linecap="round" opacity=".85"><path d="M300 90c30-60 60 20 90-30s40 30 70 6" stroke-width="5"/><path d="M310 112c36-22 70 12 100-8" stroke-width="3" opacity=".6"/></g><circle cx="410" cy="36" r="16" fill="#fff" opacity=".8"/><circle cx="416" cy="32" r="14" fill="' + c + '"/><g fill="#fff" opacity=".5"><circle cx="70" cy="40" r="3"/><circle cx="110" cy="64" r="2.4"/><circle cx="50" cy="84" r="2.4"/></g>',
      'رياضيات': '<g fill="none" stroke="#fff" stroke-width="2.4" opacity=".85"><path d="M310 120V30M300 110h140"/><path d="M316 100Q350 20 390 70T440 40" stroke-width="3.4"/></g><path d="M60 118L110 40L160 118Z" fill="#fff" opacity=".4"/><circle cx="110" cy="80" r="22" fill="none" stroke="#fff" stroke-width="2.4" opacity=".8"/>'
    }[n] || '';
    var far = '<path d="M0 96 Q60 58 130 86 T270 70 T400 90 T500 74 V150 H0Z" fill="#000" opacity=".08"/>';
    var glyph = {'فيزياء':'<circle r="2.4"/>','كيمياء':'<circle r="3.4" fill="none" stroke="#fff" stroke-width="1.2"/>','أحياء':'<path d="M0 0c4-6 9-4 9 1c-5 1-8 0-9-1z"/>','جيولوجيا':'<path d="M0 0l4-3 3 3-3 3z"/>','إنجليزي':'<text font-size="9" font-weight="900" font-family="Tajawal">A</text>','تاريخ':'<path d="M0 3l3-6 3 6z"/>','عربي':'<text font-size="10" font-weight="900" font-family="Tajawal">ع</text>','رياضيات':'<text font-size="9" font-weight="900" font-family="Tajawal">π</text>'}[n] || '<circle r="2"/>';
    var dust = '<g fill="#fff" class="dst">';
    for (var k = 0; k < 9; k++) dust += '<g transform="translate(' + (24 + k * 53) + ' ' + (30 + (k * 37) % 90) + ')" opacity="' + (0.25 + (k % 3) * 0.15) + '"><g class="fl" style="animation-delay:-' + (k * 0.7).toFixed(1) + 's;animation-duration:' + (5 + k % 4) + 's">' + glyph + '</g></g>';
    dust += '</g>';
    var extra = {'فيزياء':'<g stroke="#fff" opacity=".35" stroke-width="1"><path d="M20 130h460" stroke-dasharray="2 6"/><path d="M200 20v110M260 20v110" stroke-dasharray="1 5"/></g><circle class="orb" cx="230" cy="40" r="5" fill="#fff"/>','كيمياء':'<g fill="#fff" opacity=".45"><circle class="bb" cx="352" cy="54" r="3"/><circle class="bb" cx="368" cy="44" r="2" style="animation-delay:-1s"/><circle class="bb" cx="344" cy="40" r="2.4" style="animation-delay:-2s"/></g><path d="M150 120h40M156 108h28" stroke="#fff" opacity=".35" stroke-width="3" stroke-linecap="round"/>','أحياء':'<g fill="#fff" opacity=".35"><ellipse cx="200" cy="100" rx="22" ry="8" transform="rotate(-24 200 100)"/><ellipse cx="236" cy="112" rx="16" ry="6" transform="rotate(20 236 112)"/></g>','جيولوجيا':'<g stroke="#fff" opacity=".4" stroke-width="2" fill="none"><path d="M200 150l10-24 12 10 14-30"/></g><circle cx="150" cy="30" r="14" fill="#fff" opacity=".2"/>','إنجليزي':'<g fill="#fff" opacity=".3"><rect x="200" y="30" width="60" height="6" rx="3"/><rect x="200" y="44" width="42" height="6" rx="3"/><rect x="200" y="58" width="52" height="6" rx="3"/></g>','تاريخ':'<g fill="#fff" opacity=".3"><path d="M180 130v-40h8v-12h8v12h8v-12h8v12h8v40z"/><path d="M110 130l14-34 14 34z"/></g>','عربي':'<g stroke="#fff" opacity=".4" stroke-width="2" fill="none" stroke-linecap="round"><path d="M180 50q20-16 40 0"/><path d="M190 70h24"/></g><circle cx="210" cy="92" r="3" fill="#fff" opacity=".6"/>','رياضيات':'<g fill="#fff" opacity=".4" font-family="Tajawal" font-weight="900" font-size="18"><text x="190" y="52">∑</text><text x="224" y="98">√</text></g>'}[n] || '';
    var defs2 = '<radialGradient id="gl"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><linearGradient id="sw" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><radialGradient id="vg" cx=".5" cy=".4" r=".85"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></radialGradient>';
    return '<svg class="scn" viewBox="0 0 500 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c + '"/><stop offset="1" stop-color="' + c + '" stop-opacity=".78"/></linearGradient>' + defs2 + '</defs><rect width="500" height="150" fill="url(#sg)"/><circle cx="440" cy="26" r="34" fill="#fff" opacity=".1"/><circle cx="440" cy="26" r="62" fill="url(#gl)" opacity=".5"/>' + far + '<g class="hl1">' + hills + '</g>' + art + extra + dust + '<rect class="swp" x="-160" y="0" width="120" height="150" fill="url(#sw)"/><rect width="500" height="150" fill="url(#vg)"/></svg>';
  }
  function burst(el) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var r = el.getBoundingClientRect(), pq = root.querySelector('.pq'); if (!pq) return;
    var pr = pq.getBoundingClientRect(), cols = ['#eba53f', '#2f8573', '#d1603a', '#946e8c', '#8a9a52'];
    for (var i = 0; i < 12; i++) {
      var d = document.createElement('i'); d.className = 'cf';
      var a = (i / 12) * 6.28, dist = 36 + Math.random() * 40;
      d.style.cssText = 'left:' + (r.left - pr.left + 26) + 'px;top:' + (r.top - pr.top + r.height / 2) + 'px;background:' + cols[i % 5] + ';--dx:' + Math.round(Math.cos(a) * dist) + 'px;--dy:' + Math.round(Math.sin(a) * dist - 14) + 'px';
      pq.appendChild(d); setTimeout((function (n) { return function () { n.remove(); }; })(d), 900);
    }
  }

  function setDark(on) { root.classList.toggle('dark', !!on); root.classList.toggle('dk', !!on); }
  function nav(h) { location.hash = '#/learn' + (h ? '/' + h : ''); }
  function parse() {
    var h = (location.hash || '').replace(/^#\//, '');
    var p = h.split('?')[0].split('/').map(decodeURIComponent);
    if (p[0] === 'home' || p[0] === '' || p[0] === 'learn') return p[0] === 'learn' ? p.slice(1) : [];
    return null;
  }

  function show() {
    var p = parse();
    if (p === null) { return; }
    document.querySelectorAll('.screen').forEach(function (x) { x.classList.remove('active'); });
    root.classList.add('active'); document.documentElement.classList.remove('boot');
    var bc = document.getElementById('backchip'); if (bc) bc.classList.remove('show');
    window.scrollTo(0, 0);
    var v = p[0] || 'subjects';
    FR = v === 'map' || v === 'exam' || v === 'auto' || v === 'past' || v === 'mixed' || v === 'sprint' || v === 'start' || v === 'remind';
    document.querySelectorAll('.sheetx').forEach(function (x) { x.remove(); }); document.querySelectorAll('[id$="sheet"].show, .sheet.show').forEach(function (x) { x.classList.remove('show'); });
    if (!/^(exam|year|mixed|review)$/.test(v)) clearInterval(exTimer);
    clearInterval(chTimer); clearInterval(fcT); if (v !== 'sprint' && v !== 'start' && v !== 'remind') { clearInterval(spT); spMode(false); } root.classList.toggle('calm', v === 'sprint' || v === 'start' || v === 'remind'); if (v !== 'chal') CH = null; setDark(v === 'play' || v === 'exam' || v === 'chal' || v === 'focus'); document.documentElement.classList.toggle('gate', v === 'welcome' || v === 'auth');
    var fn = { subjects: vSubjects, subject: vSubjectX, chapter: vChapter, lesson: vLesson, play: vPlay, progress: vProgress, exam: vExam, year: vYear, night: vNight, review: vReview, coach: vCoach, voice: vVoice, map: vMap, auto: vAuto, past: vPast, mixed: vMixed, notebook: vNotebook, chal: vChal, focus: vFocus, sprint: vSprint, start: vStart, remind: vRemind, plan: vPlan, welcome: vWelcome, auth: vAuth }[v] || vSubjects;
    fn(p.slice(1));
  }
  function html(h) { root.innerHTML = '<div class="wrap">' + h + '</div>'; }
  function head(title, backTo) {
    return '<div class="lh"><button class="back" data-nav="' + backTo + '">→ رجوع</button><span class="ttl">' + title + '</span></div>';
  }
  function bind() {
    root.querySelectorAll('[data-nav]').forEach(function (b) { b.onclick = function () { nav(b.getAttribute('data-nav')); }; });
  }

  /* ---------- views ---------- */
  function vSubjects() {
    html('<div class="sign">ذاكر · الثانوية العامة خطوة خطوة</div><div class="big">اختار مادتك</div>' + modeBar() + '<div class="sub">كل مادة ليها مسار واحد مرتب: درس بعد درس، ومن السهل للصعب.</div><div id="cont"></div><div id="sl"></div>' +
      '<div id="nt"></div><button class="pbtn ghost" data-nav="progress">تقدمي</button>');
    var wc = Object.keys(S.q).filter(function (i) { return S.q[i].s === 0 && S.q[i].sj; }).length;
    if (wc) root.querySelector('#nt').innerHTML = '<button class="card cont" data-nav="night"><span class="ic" style="background:var(--rose)">🌙</span><span class="tx"><b>مراجعة ليلة الامتحان</b><small>' + ar(wc) + ' سؤال غلطت فيهم · من الأضعف للأقوى</small></span><span class="go">←</span></button>';
    bindMode(); planCard(root.querySelector('#cont'));
    (function () { var vb = document.createElement('button'); vb.className = 'vp-ban'; vb.setAttribute('data-nav', 'voice'); vb.innerHTML = '<span class="e">🎙️</span><span class="tx"><b>جدولي بالصوت</b><small>سجّل صوتك والذكاء الاصطناعي يرتّب لك جدول المذاكرة</small></span><span class="go">←</span>'; root.querySelector('#cont').appendChild(vb); })();
    (function () { var h = new Date(Date.now() + 2 * 3600000).getUTCHours(), m = document.createElement('div'); m.className = 'mrow'; m.innerHTML = mascot(h >= 23 || h < 5 ? 'sleep' : 'wait') + '<div class="sub" style="margin:0">' + (h >= 23 || h < 5 ? 'متأخر! سؤال واحد وتنام.' : 'يلا نبدأ من خطتك النهاردة.') + '</div>'; root.querySelector('#cont').insertBefore(m, root.querySelector('#cont').firstChild); })();
    var fx = document.createElement('div'); var cs = S.chal || {}, yd0 = new Date(Date.now() + 2 * 3600000 - DAY).toISOString().slice(0, 10), cst = (cs.last === today() || cs.last === yd0) ? cs.streak : 0;
    var T2 = [['sprint', '🧠', '#9fe3c8', 'وضع التركيز', 'جولات قصيرة، سؤال سؤال'], ['notebook', '📓', '#ffb3a7', 'دفتر الغلطات', 'ورقة لكل غلطة'], ['mixed', '🎲', '#ffd84d', 'كل المواد', 'امتحان حقيقي مختلط'], ['plan', '🗓️', '#ffd84d', 'خطتي', 'مهام النهاردة'], ['auto', '📅', '#9cc9ff', 'خطة كاملة', 'جدول لحد الامتحان'], ['past', '📚', '#ffb3a7', 'امتحانات سابقة', 'ثانوية عامة حقيقية'], ['map', '🗺️', '#c3a6ff', 'خريطة الوزارة', 'فين الدرجات'], ['coach', '🧭', '#7adfb8', 'مدرّبي', 'اتكلم معاه'],  ['chal', '⚡', '#ff9a7a', 'تحدّي ٦٠ ثانية', cst ? '🔥 ' + ar(cst) + ' يوم' : 'كل يوم'], ['focus', '⏱️', '#9cc9ff', 'مؤقت ٢٥ دقيقة', 'جلسة تركيز']];
    fx.className = 'ftiles'; fx.innerHTML = T2.map(function (t) { return '<button data-nav="' + t[0] + '" style="background:' + t[2] + '"><span class="e">' + t[1] + '</span><b>' + t[3] + '</b><small>' + t[4] + '</small></button>'; }).join('');
    root.querySelector('#cont').appendChild(fx);
    var sl = root.querySelector('#sl');
    SUBJECTS.forEach(function (s) {
      var b = document.createElement('button');
      b.className = 'card';
      b.innerHTML = '<span class="ic" style="background:' + s.c + '">' + s.ico + '</span><span class="tx"><b>' + s.n + '</b><small class="skel">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</small><div class="bar"><i style="width:0;background:' + s.c + '"></i></div></span><span class="go">‹</span>';
      b.onclick = function () { nav('subject/' + enc(s.n)); };
      sl.appendChild(b);
      subjSummary(s.n).then(function (r) {
        var sm = b.querySelector('small'); sm.classList.remove('skel');
        if (!r.total) { if (!r.err) { delete cache['L' + mode() + s.n]; subjSummary(s.n).then(function (r2) { if (r2.total) { sm.textContent = r2.lessons + ' درس · ' + ar(r2.pct) + '٪'; var bi = b.querySelector('.bar i'); if (bi) bi.style.width = r2.pct + '%'; } else { sm.textContent = 'لسه مفيش أسئلة'; b.style.opacity = '.65'; } }); return; } sm.textContent = 'مش قادر أحمّل، دوس تجرّب تاني'; b.onclick = function () { delete cache['L' + mode() + s.n]; vSubjects(); }; return; }
        b.querySelector('small').textContent = r.lessons + ' درس · ' + ar(r.pct) + '٪';
        b.querySelector('.bar i').style.width = r.pct + '%';
      });
    });
    if (S.last) {
      var l = S.last, s = sub(l.subj), t = TIERS[(l.tier || 1) - 1];
      var c = document.createElement('button');
      c.className = 'card cont';
      c.innerHTML = '<span class="ic" style="background:' + s.c + '">' + s.ico + '</span><span class="tx"><b>كمّل من حيث وقفت</b><small>' + esc(l.subj) + ' · ' + esc(titleOf(l.subj, l.lesson)) + ' · ' + t.n + '</small></span><span class="go">←</span>';
      c.onclick = function () { nav('lesson/' + enc(l.subj) + '/' + enc(l.lesson)); };
      root.querySelector('#cont').appendChild(c);
    }
    bind();
  }
  function subjSummary(sn) {
    return lessons(sn).then(function (L) {
      var total = 0; L.forEach(function (x) { total += x.count; });
      var done = 0; Object.keys(S.q).forEach(function (id) { var x = S.q[id]; if (x.sj === sn && x.s >= 1) done++; });
      return { lessons: ar(L.length), total: total, pct: total ? Math.min(100, Math.round(100 * done / total)) : 0 };
    }).catch(function () { return { lessons: '', total: 0, pct: 0, err: 1 }; });
  }


  /* ---------- curriculum: chapters (باب) > lessons ---------- */
  var CUR = {}, MAPX = {}, curP = Promise.all([
    fetch('/curriculum.json').then(function (r) { return r.json(); }).catch(function () { return {}; }),
    fetch('/lessonmap.json').then(function (r) { return r.json(); }).catch(function () { return {}; })
  ]).then(function (r) { CUR = r[0] || {}; MAPX = r[1] || {}; });
  function hasCur(sn) { return !!(CUR[sn] && CUR[sn].length); }
  function keyOf(sn, q) {
    if (!hasCur(sn)) return q.lesson;
    var m = MAPX[q.id]; return m ? (m.l || 'g' + m.c) : 'g*';
  }
  function allQs(sn) {
    if (cache['A' + mode() + sn]) return Promise.resolve(cache['A' + mode() + sn]);
    return lessons(sn).then(function (L) { return Promise.all(L.map(function (x) { return questions(sn, x.lesson); })); }).then(function (all) {
      var A = [].concat.apply([], all).filter(function (q) { return q.answer !== '?'; }); cache['A' + mode() + sn] = A; return A;
    });
  }
  function lessonQs(sn, key) {
    if (!hasCur(sn) || !/^(g|[a-z]+-)/i.test(key) || key.length > 14 && !/^[a-z]+-/i.test(key)) return questions(sn, key).then(function (Q) { return Q.filter(function (q) { return q.answer !== '?'; }); });
    return allQs(sn).then(function (A) {
      var Q = A.filter(function (q) { return keyOf(sn, q) === key; }).sort(function (a, b) { return a._d - b._d; });
      var n = Q.length; Q.forEach(function (q, i) { q._t = n < 3 ? 1 : (i < n / 3 ? 1 : (i < 2 * n / 3 ? 2 : 3)); });
      applyLv(Q);
      return Q;
    });
  }
  function chOf(sn, key) {
    var C = CUR[sn] || [];
    if (key === 'g*') return -1;
    if (key.charAt(0) === 'g') return +key.slice(1);
    for (var i = 0; i < C.length; i++) for (var k = 0; k < C[i].lessons.length; k++) if (C[i].lessons[k].id === key) return i;
    return -1;
  }
  function titleOf(sn, key) {
    if (!hasCur(sn)) return key;
    if (key === 'g*') return 'أسئلة عامة في المادة';
    if (key.charAt(0) === 'g' && /^g\d+$/.test(key)) return 'أسئلة عامة في الباب';
    var C = CUR[sn];
    for (var i = 0; i < C.length; i++) for (var k = 0; k < C[i].lessons.length; k++) if (C[i].lessons[k].id === key) return C[i].lessons[k].t;
    return key;
  }
  function backOf(sn, key) {
    if (!hasCur(sn)) return 'subject/' + enc(sn);
    var c = chOf(sn, key);
    return c < 0 ? 'subject/' + enc(sn) : 'chapter/' + enc(sn) + '/' + c;
  }
  function vSubjectX(a) { if (hasCur(a[0])) vChapters(a); else vSubject(a); }
  function vChapters(a) {
    var sn = a[0], s = sub(sn), C = CUR[sn];
    html(head(sn, '') + scene(sn, s.c) + modeBar() + '<div class="sub">الأبواب بالترتيب. كل باب فيه دروسه، ومن السهل للصعب جواها.</div>' + (/^(رياضيات|تاريخ|إنجليزي|جيولوجيا)$/.test(sn) ? '<div class="sub" style="font-size:12px;opacity:.75">تقسيم الأسئلة على الأبواب بيتعمل تلقائي حسب محتوى السؤال، وممكن سؤال يتحط في باب مش دقيق ١٠٠٪.</div>' : '') + '<div id="ll">...</div><div class="sec">اختبر نفسك</div><button class="card" data-nav="exam/' + enc(sn) + '"><span class="ic" style="background:' + s.c + '">⏱</span><span class="tx"><b>امتحان تجريبي</b><small>أسئلة حقيقية من كل الأبواب · بتوقيت · النتيجة في الآخر</small></span><span class="go">←</span></button>');
    bind(); bindMode();
    allQs(sn).then(function (A) {
      if (!A.length) { var b0 = root.querySelector('#ll'); if (b0) b0.innerHTML = '<div class="idea"><b>' + (mode() === 'real' ? 'لسه مفيش أسئلة امتحانات حقيقية في ' + esc(sn) : 'مفيش تدريب AI في ' + esc(sn)) + '</b><br>' + (mode() === 'real' ? 'بنجمع امتحانات سابقة من مصادر مسموحة. تقدر تجرب التدريب بالذكاء الاصطناعي من الزر فوق، وهو متعلّم إنه مش من امتحان.' : '') + '</div>'; return; }
      var by = {}; A.forEach(function (q) { var m = MAPX[q.id], c = m ? m.c : -1; (by[c] = by[c] || []).push(q); });
      var box = root.querySelector('#ll'); box.innerHTML = ''; var next = -1, rows = [];
      C.forEach(function (ch, i) { if (by[i] && by[i].length) rows.push(i); });
      rows.forEach(function (i) { if (next < 0 && pct(by[i]) < 70) next = i; });
      rows.forEach(function (i, n) {
        var ch = C[i], Q = by[i], p = pct(Q), b = document.createElement('button');
        b.className = 'card' + (i === next ? ' rec' : '');
        b.innerHTML = '<span class="ring" style="--p:' + p + ';--rc:' + s.c + '"><span>' + ar(p) + '٪</span></span><span class="tx"><b>' + ar(n + 1) + '. ' + esc(ch.t) + (i === next ? '<span class="tag">الجاي</span>' : '') + '</b><small>' + ar(ch.lessons.length) + ' درس</small></span><span class="go">‹</span>';
        b.onclick = function () { nav('chapter/' + enc(sn) + '/' + i); };
        box.appendChild(b);
      });
      var G = by[-1] || [];
      if (G.length) {
        var g = document.createElement('button'); g.className = 'card';
        g.innerHTML = '<span class="ring" style="--p:' + pct(G) + ';--rc:' + s.c + '"><span>' + ar(pct(G)) + '٪</span></span><span class="tx"><b>أسئلة عامة في المادة</b><small>' + ar(G.length) + ' سؤال مش مربوط بباب معين</small></span><span class="go">‹</span>';
        g.onclick = function () { nav('lesson/' + enc(sn) + '/g*'); };
        box.appendChild(g);
      }
    });
  }
  function vChapter(a) {
    var sn = a[0], ci = +a[1], s = sub(sn), ch = CUR[sn][ci];
    html(head(esc(ch.t), 'subject/' + enc(sn)) + scene(sn, s.c) + '<div class="sub">دروس الباب بالترتيب. (تقريبي: ربط الأسئلة بالدروس آلي.)</div><div id="ll">...</div>');
    bind();
    allQs(sn).then(function (A) {
      var box = root.querySelector('#ll'); box.innerHTML = '';
      var keys = ch.lessons.map(function (x) { return x.id; }).concat(['g' + ci]);
      var next = -1, rows = [];
      keys.forEach(function (k) { var Q = A.filter(function (q) { return keyOf(sn, q) === k; }); if (Q.length) rows.push({ k: k, Q: Q }); });
      rows.forEach(function (r, i) { if (next < 0 && pct(r.Q) < 70) next = i; });
      rows.forEach(function (r, i) {
        var p = pct(r.Q), b = document.createElement('button'), gen = r.k === 'g' + ci;
        b.className = 'card' + (i === next ? ' rec' : '');
        b.innerHTML = '<span class="ring" style="--p:' + p + ';--rc:' + s.c + '"><span>' + ar(p) + '٪</span></span><span class="tx"><b>' + (gen ? '' : ar(i + 1) + '. ') + esc(titleOf(sn, r.k)) + (i === next ? '<span class="tag">الجاي</span>' : '') + (lstats(sn, r.k).weak ? '<span class="tag weak">نقطة ضعف</span>' : '') + '</b><small>' + ar(r.Q.length) + ' سؤال من امتحانات سابقة</small></span><span class="go">‹</span>';
        b.onclick = function () { nav('lesson/' + enc(sn) + '/' + enc(r.k)); };
        box.appendChild(b);
      });
    });
  }

  function vSubject(a) {
    var sn = a[0], s = sub(sn);
    html(head(sn, '') + scene(sn, s.c) + modeBar() + '<div class="sub">الدروس بالترتيب. ابدأ من الأول، أو من الدرس اللي عليه علامة "الجاي".</div><div id="ll">...</div><div class="sec">اختبر نفسك</div><button class="card" data-nav="exam/' + enc(sn) + '"><span class="ic" style="background:' + s.c + '">⏱</span><span class="tx"><b>امتحان تجريبي</b><small>أسئلة حقيقية من كل الدروس · بتوقيت · النتيجة في الآخر</small></span><span class="go">←</span></button>');
    bind(); bindMode();
    lessons(sn).then(function (L) {
      if (!L.some(function (x) { return x.count > 0; })) { var bx = root.querySelector('#ll'); if (bx) bx.innerHTML = '<div class="idea"><b>' + (mode() === 'real' ? 'لسه مفيش أسئلة امتحانات حقيقية في ' + esc(sn) : 'مفيش تدريب AI في ' + esc(sn)) + '</b><br>' + (mode() === 'real' ? 'بنجمع امتحانات سابقة من مصادر مسموحة. تقدر تجرب التدريب بالذكاء الاصطناعي من الزر فوق، وهو متعلّم إنه مش من امتحان.' : '') + '</div>'; return; }
      return Promise.all(L.map(function (x) { return questions(sn, x.lesson); })).then(function (all) {
        var next = -1;
        all.forEach(function (Q, i) { if (next < 0 && pct(Q) < 70) next = i; });
        var box = root.querySelector('#ll'); box.innerHTML = '';
        L.forEach(function (x, i) {
          var Q = all[i], p = pct(Q), b = document.createElement('button');
          b.className = 'card' + (i === next ? ' rec' : '');
          b.innerHTML = '<span class="ring" style="--p:' + p + ';--rc:' + s.c + '"><span>' + ar(p) + '٪</span></span><span class="tx"><b>' + ar(i + 1) + '. ' + esc(x.lesson) + (i === next ? '<span class="tag">الجاي</span>' : '') + (lstats(sn, x.lesson).weak ? '<span class="tag weak">نقطة ضعف</span>' : '') + '</b><small>' + ar(Q.length) + ' سؤال من امتحانات سابقة</small></span><span class="go">‹</span>';
          b.onclick = function () { nav('lesson/' + enc(sn) + '/' + enc(x.lesson)); };
          box.appendChild(b);
        });
      });
    });
  }

  function recTier(Q, key) {
    var d = S.diag[key];
    for (var t = (d || 1); t <= 3; t++) { var T = tierQs(Q, t); if (T.length && pct(T) < 70) return t; }
    return 3;
  }

  function vLesson(a) {
    var sn = a[0], ln = a[1], s = sub(sn), key = sn + '|' + ln;
    html(head(esc(titleOf(sn, ln)), backOf(sn, ln)) + scene(sn, s.c) + '<div id="lb">...</div>');
    bind();
    lessonQs(sn, ln).then(function (Q) {
      var rec = recTier(Q, key), due = dueList(Q), box = root.querySelector('#lb'), h = '';
      if (!Q.length) { box.innerHTML = '<div class="sub">مفيش أسئلة في الدرس ده لسه.</div>'; return; }
      if (!S.diag[key] && Q.length >= 9) {
        h += '<button class="card rec" data-play="diag"><span class="ic" style="background:' + s.c + '">🎯</span><span class="tx"><b>اختبار تحديد المستوى</b><small>٨ أسئلة بتتدرج معاك. نعرف نبدأ منين.</small></span><span class="go">←</span></button><div class="hint">ممكن تتخطاه وتبدأ من المرحلة الأولى.</div>';
      } else if (S.diag[key]) {
        h += '<div class="hint">مستواك المبدئي: ' + TIERS[S.diag[key] - 1].n + '</div>';
      }
      if (hasCur(sn) && ln !== 'g*') h += '<div class="hint">تقريبي: ربط الأسئلة بالدروس اتعمل آليا وممكن يغلط في سؤال أو اتنين.</div>';
      h += '<div class="sec">المراحل · من السهل للصعب</div>';
      TIERS.forEach(function (t) {
        var T = tierQs(Q, t.k); if (!T.length) return;
        var p = pct(T), isRec = t.k === rec && (S.diag[key] || t.k === 1 || true);
        h += '<button class="card' + (isRec ? ' rec' : '') + '" data-play="t' + t.k + '"><span class="ring" style="--p:' + p + ';--rc:' + s.c + '"><span>' + ar(p) + '٪</span></span><span class="tx"><b>' + ar(t.k) + '. ' + t.n + (isRec ? '<span class="tag">ابدأ من هنا</span>' : '') + '</b><small>' + t.d + '</small></span><span class="go">←</span></button>';
      });
      h += '<div class="hint">المراحل تقريبية. بتتحدد من خطوات الحل والأشكال، مش من الامتحان نفسه. المرحلة الجاية بتتفتح لما تحل ٧٠٪ من اللي قبلها، بس تقدر تدخل أي مرحلة.</div>';
      if (due.length) h += '<div class="sec">مراجعة</div><button class="card cont" data-play="rev"><span class="ic" style="background:var(--rose)">↺</span><span class="tx"><b>راجع غلطاتك (' + ar(due.length) + ')</b><small>أسئلة غلطت فيها وجه ميعاد إعادتها</small></span><span class="go">←</span></button>';
      else if (wrongCount(Q)) h += '<div class="hint">عندك ' + ar(wrongCount(Q)) + ' غلطة هترجع لك في ميعادها (بعد يوم، ٣ أيام، ٧ أيام).</div>';
      box.innerHTML = h;
      box.querySelectorAll('[data-play]').forEach(function (b) {
        b.onclick = function () { nav('play/' + enc(sn) + '/' + enc(ln) + '/' + b.getAttribute('data-play')); };
      });
    });
  }

  /* ---------- practice ---------- */
  function buildSet(Q, mode, key) {
    if (mode === 'rev') return dueList(Q).slice(0, 10);
    if (mode === 'night') {
      var W = Q.filter(function (q) { var x = st(q.id); return x && x.s === 0; }), acc = {};
      W.forEach(function (q) { var kk = keyOf(run.sn, q), l = lstats(run.sn, kk); acc[kk] = l.acc == null ? 0 : l.acc; });
      return W.sort(function (a, b) { var ca = (st(a.id) || {}).cw ? 0 : 1, cb = (st(b.id) || {}).cw ? 0 : 1; if (ca !== cb) return ca - cb; return acc[keyOf(run.sn, a)] - acc[keyOf(run.sn, b)] || a._d - b._d; }).slice(0, 15);
    }
    if (mode === 'diag') return null;
    var t = parseInt(mode.slice(1), 10), T = tierQs(Q, t);
    var rest = T.filter(function (q) { return !solved(q); });
    return (rest.length ? rest : T).slice(0, 10);
  }
  function pickDiag(Q, lvl, used) {
    var t = Math.max(1, Math.min(3, Math.round(lvl))), T = tierQs(Q, t).filter(function (q) { return used.indexOf(q.id) < 0; });
    if (!T.length) T = Q.filter(function (q) { return used.indexOf(q.id) < 0; });
    if (!T.length) return null;
    return T[Math.floor((T.length - 1) * ((used.length * 0.37) % 1))];
  }

  function vPlay(a) {
    var sn = a[0], ln = a[1], mode = a[2], s = sub(sn), key = sn + '|' + ln;
    html('<div id="pl">...</div>');
    (ln === '*' ? lessons(sn).then(function (L) { return Promise.all(L.map(function (x) { return questions(sn, x.lesson); })).then(function (all) { return [].concat.apply([], all); }); }) : lessonQs(sn, ln)).then(function (Q) {
      var tier = /^t\d$/.test(mode) ? parseInt(mode.slice(1), 10) : 0;
      if (tier) S.last = { subj: sn, lesson: ln, tier: tier }; save();
      run = { sn: sn, ln: ln, mode: mode, Q: Q, i: 0, ok: 0, log: [], lvl: 2, used: [], key: key, s: s };
      if (mode !== 'diag') {
        run.set = buildSet(Q, mode, key);
        if (!run.set.length) { html(head('مفيش أسئلة', 'lesson/' + enc(sn) + '/' + enc(ln)) + '<div class="sub">مفيش حاجة مستنياك هنا دلوقتي.</div>'); bind(); return; }
      }
      nextQ();
    });
  }
  function curQ() {
    if (run.mode === 'diag') {
      if (!run.cur) run.cur = pickDiag(run.Q, run.lvl, run.used);
      return run.cur;
    }
    return run.set[run.i];
  }
  function total() { return run.mode === 'diag' ? Math.min(8, run.Q.length) : run.set.length; }

  function nextQ() {
    run.t0 = Date.now();
    var q = curQ(), n = total();
    if (!q || run.i >= n) return finish();
    var figs = []; try { figs = JSON.parse(q.figs || '[]'); } catch (e) {}
    var bar = ''; for (var i = 0; i < n; i++) bar += '<i class="' + (run.log[i] === true ? 'r' : run.log[i] === false ? 'w' : (i === run.i ? 'on' : '')) + '"></i>';
    var label = run.mode === 'diag' ? 'اختبار تحديد المستوى' : run.mode === 'night' ? 'ليلة الامتحان' : (/^t/.test(run.mode) ? TIERS[parseInt(run.mode.slice(1), 10) - 1].n : 'مراجعة');
    var h = '<div class="lh"><button class="back" data-nav="' + (run.ln === '*' ? 'night' : 'lesson/' + enc(run.sn) + '/' + enc(run.ln)) + '">✕ اخرج</button><span class="ttl" style="font-size:18px">' + (run.ln === '*' ? esc(run.sn) : esc(titleOf(run.sn, run.ln))) + ' · ' + label + ' · ' + ar(run.i + 1) + ' من ' + ar(n) + '</span></div>';
    h += '<div class="pb">' + bar + '</div><div class="pq">';
    h += badge(q);
    h += '<div class="org">' + (q.src === 'ai' ? '' : srcTxt(q)) + '</div><div class="bd">';
    figs.forEach(function (f) { h += '<img src="' + esc(f) + '" alt="" loading="lazy">'; });
    h += iso(q.body || '') + '</div><div id="ch">';
    KEYS.forEach(function (k, idx) { if (q[k] != null && q[k] !== '') h += '<button class="pc" data-k="' + k + '"><span class="lt">' + LET[idx] + '</span><span>' + iso(q[k]) + '</span></button>'; });
    h += '</div><div id="fb"></div></div><div id="nx"></div>';
    html(h); bind(); typeset(root);
    root.querySelectorAll('.pc').forEach(function (b) { b.onclick = function () { pickConf(q, b); }; });
    window.scrollTo(0, 0);
  }
  function pickConf(q, el) {
    var ch = root.querySelector('#ch'); if (ch.dataset.p || ch.dataset.d) return; ch.dataset.p = '1';
    root.querySelectorAll('.pc').forEach(function (b) { if (b !== el) b.classList.add('dim'); }); el.classList.add('on');
    var fb = root.querySelector('#fb'); fb.innerHTML = '<div class="sub" style="margin:8px 0 0"><b>مدى تأكدك؟</b></div><div class="cfc"><button data-c="s">متأكد</button><button data-c="m">بين بين</button><button data-c="g">خمّنت</button></div>';
    fb.querySelectorAll('button').forEach(function (b) { b.onclick = function () { ch.dataset.p = ''; el.classList.remove('on'); answer(q, el, b.getAttribute('data-c')); }; });
    try { fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
  }
  function answer(q, el, cf) {
    var ch = root.querySelector('#ch'); if (ch.dataset.d) return; ch.dataset.d = '1';
    var k = el.getAttribute('data-k'), ok = k === q.answer;
    if (q.answer === '?') {
      root.querySelectorAll('.pc').forEach(function (b) { if (b !== el) b.classList.add('dim'); });
      run.log[run.i] = undefined;
      root.querySelector('#fb').innerHTML = '<div class="fb"><div class="idea"><b>📄 الإجابة الرسمية لسه مش معانا</b><br>اتسجّل اختيارك (' + LET[KEYS.indexOf(k)] + ') من غير تصحيح، ومش داخل في نتيجتك.</div><button class="pbtn ghost askq" id="aq">🤖 اسأل المساعد عن السؤال ده</button></div>';
      var lastN = run.i + 1 >= total();
      root.querySelector('#nx').innerHTML = '<button class="pbtn" id="nb">' + (lastN ? 'خلّصت ← شوف نتيجتك' : 'السؤال الجاي ←') + '</button>';
      root.querySelector('#nb').onclick = function () { run.i++; run.cur = null; nextQ(); };
      root.querySelector('#aq').onclick = function () { askQ(q.id); };
      return;
    }
    root.querySelectorAll('.pc').forEach(function (b) {
      b.classList.add('dim');
      if (b.getAttribute('data-k') === q.answer) { b.classList.remove('dim'); b.classList.add('ok'); }
    });
    if (!ok) { el.classList.remove('dim'); el.classList.add('bad'); } else { burst(el); }
    try {
      var NS = 'http://www.w3.org/2000/svg';
      var ink = function (host, cls, d, len) { var sv = document.createElementNS(NS, 'svg'); sv.setAttribute('class', 'ink ' + cls); sv.setAttribute('viewBox', '0 0 100 40'); sv.setAttribute('preserveAspectRatio', 'none'); var pa = document.createElementNS(NS, 'path'); pa.setAttribute('d', d); pa.setAttribute('vector-effect', 'non-scaling-stroke'); pa.style.setProperty('--l', len); sv.appendChild(pa); host.appendChild(sv); };
      if (!ok) ink(el, 'red', 'M3 7 C30 3 60 12 97 5 M4 20 C35 15 62 26 96 18 M3 34 C32 30 66 38 97 31', 520);
      root.querySelectorAll('.pc.ok').forEach(function (b) { ink(b, 'grn', 'M5 22 C3 6 40 -1 78 4 C100 8 99 34 70 38 C34 42 6 36 5 20', 420); });
    } catch (e) {}
    run.log[run.i] = ok; if (ok) run.ok++;
    record(q, ok, run.sn, run.ln === '*' ? keyOf(run.sn, q) : run.ln); fx(ok);
    (function () { var x = S.q[q.id]; if (x) { x.cf = cf || ''; x.cw = (!ok && cf === 's') ? 1 : (ok ? 0 : x.cw || 0); save(); } })();
    if (run.mode === 'diag') { run.lvl = Math.max(1, Math.min(3, run.lvl + (ok ? 0.5 : -0.5))); run.used.push(q.id); }
    var h = '<div class="fb"><div class="mrow">' + mascot(ok ? 'happy' : 'oops') + '<div class="v ' + (ok ? 'ok' : 'bad') + '">' + (ok ? '✓ صح' : (cf === 's' ? '✗ غلط واثق' : '✗ غلط')) + '</div></div>';
    if (!ok) h += '<div>اختيارك (' + LET[KEYS.indexOf(k)] + ') غلط. الصح (' + LET[KEYS.indexOf(q.answer)] + '): ' + iso(q[q.answer]) + '</div>';
    if (q.explanation) h += '<div class="idea"><b>💡 الفكرة:</b> ' + iso(q.explanation) + '</div>';
    if (!ok) h += '<div class="hint" style="color:#7c6a5b">السؤال ده هيرجع لك بعد يوم، وبعدها بعد ٣ أيام، وبعدها بعد ٧.</div>';
    h += '<button class="pbtn ghost askq" id="aq">🤖 اسأل المساعد: مش فاهم السؤال ده</button>' + (!ok ? '<div id="wyb"></div>' : '') + '</div>';
    root.querySelector('#fb').innerHTML = h; typeset(root.querySelector('#fb'));
    root.querySelector('#aq').onclick = function () { askQ(q.id); };
    if (!ok) whyWrong(q, k, Math.round((Date.now() - (run.t0 || Date.now())) / 1000), root.querySelector('#wyb'));
    var last = run.i + 1 >= total();
    root.querySelector('#nx').innerHTML = '<button class="pbtn" id="nb">' + (last ? 'خلّصت ← شوف نتيجتك' : 'السؤال الجاي ←') + '</button>';
    root.querySelector('#nb').onclick = function () { run.i++; run.cur = null; nextQ(); };
    try { root.querySelector('#fb').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
  }

  function finish() {
    var r = run, n = r.log.length, back = r.ln === '*' ? 'night' : 'lesson/' + enc(r.sn) + '/' + enc(r.ln);
    setDark(false);
    var h = '<div class="res' + (r.ok >= n * 0.7 ? ' good' : '') + '"><div class="big">' + ar(r.ok) + ' من ' + ar(n) + '</div>';
    if (r.mode === 'diag') {
      var t = Math.max(1, Math.min(3, Math.round(r.lvl)));
      S.diag[r.key] = t; save();
      h += '<div class="sub">مستواك المبدئي في الدرس ده: <b>' + TIERS[t - 1].n + '</b>. هنبدأك من هناك.</div>';
    } else {
      h += '<div class="sub">' + (r.ok === n ? 'ممتاز، كله صح.' : r.ok >= n * 0.7 ? 'كويس، فاضل شوية.' : 'عادي، الغلطات بترجع لك بعد يوم للمراجعة.') + '</div>';
    }
    h += '</div>' + (function () { try {
      var g = { sr: 0, sw: 0, mr: 0, mw: 0, gr: 0, gw: 0 };
      (r.Q || []).slice(0, n).forEach(function (q, i) { var x = S.q[q.id], c = x && x.cf; if (!c || r.log[i] === undefined) return; var k = (c === 's' ? 's' : c === 'm' ? 'm' : 'g') + (r.log[i] ? 'r' : 'w'); g[k]++; });
      if (!(g.sr + g.sw + g.mr + g.mw + g.gr + g.gw)) return '';
      return '<div class="sec">مربع التأكد</div><div class="sw"><div><small>متأكد وصح</small><b>' + ar(g.sr) + '</b></div><div class="' + (g.sw ? 'hot' : '') + '"><small>متأكد وغلط ⚠️</small><b>' + ar(g.sw) + '</b></div><div><small>بين بين · صح / غلط</small><b>' + ar(g.mr) + ' / ' + ar(g.mw) + '</b></div><div><small>خمّنت · صح / غلط</small><b>' + ar(g.gr) + ' / ' + ar(g.gw) + '</b></div></div>' + (g.sw ? '<div class="hint">الخانة الحمرا أخطر غلطة: كنت متأكد وغلطت. ذاكرها الأول.</div>' : '');
    } catch (e) { return ''; } })() + motLine(r.ok >= n * 0.7 ? 'done' : 'wrong') + '<button class="pbtn" id="again">' + (r.mode === 'diag' ? 'ابدأ المرحلة' : 'كمّل') + '</button><button class="pbtn ghost" data-nav="' + back + '">رجوع للدرس</button>';
    html(h); bind();
    root.querySelector('#again').onclick = function () {
      if (r.mode === 'diag') nav('play/' + enc(r.sn) + '/' + enc(r.ln) + '/t' + S.diag[r.key]);
      else if (r.mode === 'night') nav('night'); else nav('play/' + enc(r.sn) + '/' + enc(r.ln) + '/' + (r.mode === 'rev' ? 't1' : r.mode));
    };
    window.scrollTo(0, 0);
  }

  /* ---------- progress ---------- */
  function vProgress() {
    var ids = Object.keys(S.q), done = ids.filter(function (i) { return S.q[i].s >= 1; }).length;
    var att = 0, cor = 0; ids.forEach(function (i) { att += S.q[i].n; cor += S.q[i].c; });
    var days = Object.keys(S.days).sort(), streak = 0, d = new Date(Date.now() + 2 * 3600000);
    for (;;) { var k = d.toISOString().slice(0, 10); if (S.days[k]) { streak++; d = new Date(d.getTime() - DAY); } else if (streak === 0 && k === today()) { d = new Date(d.getTime() - DAY); } else break; }
    html(head('تقدمي', '') + '<div class="stats"><div><b>' + ar(done) + '</b><small>سؤال اتحل</small></div><div><b>' + ar(att ? Math.round(100 * cor / att) : 0) + '٪</b><small>دقة الإجابات</small></div><div><b>' + ar(streak) + '</b><small>يوم ورا بعض</small></div></div><div class="sec">كل مادة</div><div id="pg"></div>');
    bind();
    var box = root.querySelector('#pg');
    SUBJECTS.forEach(function (s) {
      var b = document.createElement('button'); b.className = 'card';
      b.innerHTML = '<span class="ic" style="background:' + s.c + '">' + s.ico + '</span><span class="tx"><b>' + s.n + '</b><small class="skel">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</small><div class="bar"><i style="width:0;background:' + s.c + '"></i></div></span><span class="go">‹</span>';
      b.onclick = function () { nav('subject/' + enc(s.n)); };
      box.appendChild(b);
      b.style.display = 'none';
      subjSummary(s.n).then(function (r) { b.querySelector('small').classList.remove('skel'); if (!r.total) { b.style.display = 'none'; return; } b.querySelector('small').textContent = ar(r.pct) + '٪ خلصت'; b.querySelector('.bar i').style.width = r.pct + '%'; });
    });
  }


  /* ---------- exam simulation ---------- */
  var EX = null, exTimer = null;
  function pick(arr, k) { var a = arr.slice(), o = []; while (o.length < k && a.length) o.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]); return o; }
  function vExam(a) {
    var sn = a[0], s = sub(sn);
    clearInterval(exTimer);
    html('<div id="ex">...</div>');
    lessons(sn).then(function (L) {
      return Promise.all(L.map(function (x) { return questions(sn, x.lesson); })).then(function (all) {
        var tot = 0; all.forEach(function (Q) { tot += Q.length; });
        if (!tot) { var ex0 = root.querySelector('#ex'); if (ex0) ex0.innerHTML = '<div class="idea"><b>لسه مفيش أسئلة امتحانات حقيقية في ' + esc(sn) + '</b><br>الامتحان بيتبني من أسئلة الامتحانات الفعلية بس.</div><button class="pbtn ghost" data-nav="past">الامتحانات السابقة</button>'; bind(); return; }
        var N = Math.min(25, tot), set = [];
        all.forEach(function (Q, i) {
          var k = Math.max(1, Math.round(N * Q.length / tot));
          pick(Q, Math.min(k, Q.length)).sort(function (x, y) { return x._d - y._d; }).forEach(function (q) { set.push(q); });
        });
        set = set.slice(0, N);
        EX = { nk: set.filter(function (q) { return q.answer === '?'; }).length, sn: sn, s: s, set: set, ans: {}, i: 0, secs: set.length * 90, L: L };
        exIntro();
      });
    });
  }
  function vYear(a) {
    var sn = a[0], yr = parseInt(a[1], 10), s = sub(sn);
    clearInterval(exTimer);
    html('<div id="ex">...</div>');
    lessons(sn).then(function (L) { return Promise.all(L.map(function (x) { return questions(sn, x.lesson); })); }).then(function (all) {
      var seen = {}, set = [];
      [].concat.apply([], all).forEach(function (q) { if (q.year === yr && !seen[q.id]) { seen[q.id] = 1; set.push(q); } });
      if (set.length < 1) { root.querySelector('#ex').innerHTML = '<div class="idea"><b>مفيش أسئلة ' + esc(sn) + ' لسنة ' + ar(yr) + '</b></div><button class="pbtn" data-nav="past">رجوع</button>'; bind(); return; }
      set.sort(function (x, y) { return String(x.id).localeCompare(String(y.id)); });
      EX = { nk: set.filter(function (q) { return q.answer === '?'; }).length, sn: sn + ' ' + ar(yr), s: s, set: set, ans: {}, i: 0, secs: set.length * 90, L: [], back: 'past' };
      exIntro();
    }).catch(function (err) { console.log('YERR ' + (err && err.stack || err)); var e = root.querySelector('#ex'); if (e) e.innerHTML = '<div class="idea">مش قادر أحمّل، جرّب تاني.</div><button class="pbtn" data-nav="past">رجوع</button>'; bind(); });
  }
  function vMixed() {
    clearInterval(exTimer);
    html('<div id="ex">...</div>');
    Promise.all([jget('/api/mixed?n=60'), diffP]).then(function (rr) {
      var set = cleanQs(rr[0].questions || []).filter(function (q) { return q && (q.answer === '?' || q[q.answer]); }).slice(0, 30);
      if (set.length < 5) { root.querySelector('#ex').innerHTML = '<div class="idea"><b>مش قادر أحمّل أسئلة دلوقتي</b><br>جرّب تاني.</div><button class="pbtn" data-nav="">رجوع</button>'; bind(); return; }
      set.forEach(function (q) { q._d = difficulty(q); q._t = 2; });
      EX = { nk: set.filter(function (q) { return q.answer === '?'; }).length, sn: 'كل المواد', s: { n: 'كل المواد', c: '#ffd84d', ico: '🎲' }, set: set, ans: {}, i: 0, secs: set.length * 90, L: [], mixed: 1 };
      exIntro();
    }).catch(function () { var e = root.querySelector('#ex'); if (e) e.innerHTML = '<div class="idea">مش قادر أحمّل، جرّب تاني.</div><button class="pbtn" data-nav="">رجوع</button>'; bind(); });
  }
  function exIntro() {
    var m = Math.round(EX.secs / 60);
    html(head('امتحان ' + EX.sn, EX.mixed ? '' : (EX.back || 'subject/' + enc(EX.sn))) + '<div class="sub">' + ar(EX.set.length) + ' سؤال' + (EX.nk ? ' (' + ar(EX.set.length - EX.nk) + ' بيتصححوا، و' + ar(EX.nk) + ' من غير مفتاح إجابة: بتحلهم بس مش بيتحسبوا في الدرجة)' : '') + '، ومعاك ' + ar(m) + ' دقيقة. مفيش إجابات ولا شرح لحد ما تخلّص. تقدر ترجع لأي سؤال.</div><button class="pbtn" id="go">ابدأ الامتحان</button>');
    bind();
    root.querySelector('#go').onclick = function () {
      setDark(true); EX.end = Date.now() + EX.secs * 1000;
      exTimer = setInterval(tick, 1000); exQ();
    };
  }
  function tick() {
    var el = root.querySelector('.tm'); if (!EX || !el) { clearInterval(exTimer); return; }
    var left = Math.max(0, Math.round((EX.end - Date.now()) / 1000));
    if (el) el.textContent = Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2);
    if (!left) exFinish();
  }
  function exQ() {
    var q = EX.set[EX.i], n = EX.set.length, figs = []; try { figs = JSON.parse(q.figs || '[]'); } catch (e) {}
    var h = '<div class="lh"><button class="back" id="xq">✕ سلّم</button><span class="ttl" style="font-size:18px">' + ar(EX.i + 1) + '/' + ar(n) + '</span><span class="tm"></span></div><div class="dots">';
    for (var d = 0; d < n; d++) h += '<button data-i="' + d + '" class="' + (EX.ans[EX.set[d].id] ? 'ans ' : '') + (d === EX.i ? 'cur' : '') + '">' + ar(d + 1) + '</button>';
    h += '</div><div class="pq">';
    h += badge(q);
    h += '<div class="org">' + esc(q.lesson === 'كل الأسئلة' ? (q.subject || EX.sn) : ((EX.mixed ? (q.subject || '') + ' · ' : '') + q.lesson)) + '</div>' + (q.answer === '?' ? '<div class="hint" style="margin:0 0 8px">مفيش مفتاح إجابة للسؤال ده، مش هيتحسب في الدرجة.</div>' : '') + '<div class="bd">';
    figs.forEach(function (f) { h += '<img src="' + esc(f) + '" alt="" loading="lazy">'; });
    h += iso(q.body || '') + '</div>';
    KEYS.forEach(function (k, idx) { if (q[k] != null && q[k] !== '') h += '<button class="pc' + (EX.ans[q.id] === k ? ' sel' : '') + '" data-k="' + k + '"><span class="lt">' + LET[idx] + '</span><span>' + iso(q[k]) + '</span></button>'; });
    h += '</div><button class="pbtn" id="nx">' + (EX.i + 1 >= n ? 'سلّم الامتحان' : 'التالي ←') + '</button>' + (EX.i ? '<button class="pbtn ghost" id="pv" style="color:#e8d9c2;border-color:rgba(246,239,227,.3)">→ السابق</button>' : '');
    html(h); typeset(root); tick();
    root.querySelectorAll('.pc').forEach(function (b) { b.onclick = function () { EX.ans[q.id] = b.getAttribute('data-k'); exQ(); }; });
    root.querySelectorAll('.dots button').forEach(function (b) { b.onclick = function () { EX.i = +b.getAttribute('data-i'); exQ(); }; });
    root.querySelector('#nx').onclick = function () { if (EX.i + 1 >= n) exConfirm(); else { EX.i++; exQ(); } };
    var pv = root.querySelector('#pv'); if (pv) pv.onclick = function () { EX.i--; exQ(); };
    root.querySelector('#xq').onclick = exConfirm;
  }
  function sheet(msg, yes, no, cb) {
    var o = document.createElement('div'); o.className = 'sheetx';
    o.innerHTML = '<div class="shb"><p>' + esc(msg) + '</p><button class="pbtn" id="sy">' + esc(yes) + '</button><button class="pbtn ghost" id="sn">' + esc(no) + '</button></div>';
    document.body.appendChild(o);
    o.querySelector('#sy').onclick = function () { o.remove(); cb(); };
    o.querySelector('#sn').onclick = function () { o.remove(); };
  }
  function exConfirm() {
    var left = EX.set.filter(function (q) { return !EX.ans[q.id]; }).length;
    if (left) { sheet('فاضل ' + ar(left) + ' سؤال من غير إجابة. تسلّم؟', 'سلّم', 'كمّل حل', exFinish); return; }
    sheet('تسلّم الامتحان دلوقتي؟', 'سلّم', 'كمّل حل', exFinish);
  }
  function exFinish() { S.lastExam = Date.now(); save();
    if (!EX || EX.done) return; EX.done = true; clearInterval(exTimer); setDark(false);
    var ok = 0, byL = {}, nkn = 0;
    EX.set.forEach(function (q) {
      if (q.answer === '?') { nkn++; return; }
      var good = EX.ans[q.id] === q.answer; var qs = q.subject || EX.sn; record(q, !!EX.ans[q.id] && good, qs, keyOf(qs, q));
      if (good) ok++;
      var lk = EX.mixed ? (q.subject || EX.sn) : (q.lesson === 'كل الأسئلة' ? 'أسئلة عامة' : q.lesson); var b = byL[lk] || (byL[lk] = { n: 0, c: 0 }); b.n++; if (good) b.c++;
    });
    EX.ok = ok;
    var n = EX.set.filter(function (q) { return q.answer !== '?'; }).length, p = n ? Math.round(100 * ok / n) : 0;
    var h = '<div class="res' + (p >= 70 ? ' good' : '') + '"><div class="big">' + ar(ok) + ' من ' + ar(n) + '</div><div class="sub"><span dir="ltr" style="unicode-bidi:isolate">' + ar(p) + '٪</span> · ' + EX.sn + (nkn ? '<br>+ ' + ar(nkn) + ' سؤال من غير مفتاح مش داخلين في الدرجة' : '') + '</div></div><div class="sec">نقاط ضعفك · ' + (EX.mixed ? 'المواد' : 'الدروس') + ' من الأضعف للأقوى</div>';
    Object.keys(byL).sort(function (a, b) { return byL[a].c / byL[a].n - byL[b].c / byL[b].n; }).forEach(function (l) {
      var b = byL[l], pp = Math.round(100 * b.c / b.n);
      h += '<div class="wl"><b>' + esc(l) + (pp < 60 ? '<span class="tag weak">نقطة ضعف</span>' : '') + '</b> <small>' + ar(b.c) + ' من ' + ar(b.n) + '</small><div class="bar"><i style="width:' + pp + '%;background:' + (pp < 60 ? 'var(--rose)' : EX.s.c) + '"></i></div></div>';
    });
    var wrong = EX.set.filter(function (q) { return q.answer !== '?' && EX.ans[q.id] !== q.answer; }).length;
    h += (wrong ? '<button class="pbtn" id="rv">شوف غلطاتك والصح (' + ar(wrong) + ')</button>' : '') + '<button class="pbtn ghost" data-nav="' + (EX.mixed ? '' : (EX.back || 'subject/' + enc(EX.sn))) + '">' + (EX.mixed ? 'رجوع للرئيسية' : 'رجوع للمادة') + '</button>';
    html(h); bind(); window.scrollTo(0, 0);
    var rv = root.querySelector('#rv'); if (rv) rv.onclick = function () { nav('review'); };
  }
  function vReview() {
    if (!EX || !EX.done) return nav('');
    var h = head('غلطاتك في الامتحان', EX.mixed ? '' : (EX.back || 'subject/' + enc(EX.sn)));
    EX.set.forEach(function (q, i) {
      if (q.answer === '?' || EX.ans[q.id] === q.answer) return;
      var mine = EX.ans[q.id];
      var fg = []; try { fg = JSON.parse(q.figs || '[]'); } catch (e) {}
      h += '<div class="rq"><div class="org" style="color:var(--soft);font-size:12px;font-weight:800">' + esc(q.lesson === 'كل الأسئلة' ? (q.subject || EX.sn) : q.lesson) + ' · ' + srcTxt(q) + '</div>' + fg.map(function (f) { return '<img src="' + esc(f) + '" alt="" loading="lazy" style="max-width:100%">'; }).join('') + '<div>' + iso(q.body) + '</div><div style="margin-top:8px"><b style="color:var(--rose)">إجابتك:</b> ' + (mine ? '(' + LET[KEYS.indexOf(mine)] + ') ' + iso(q[mine]) : 'مفيش إجابة') + '</div><div><b style="color:var(--teal)">الصح:</b> (' + LET[KEYS.indexOf(q.answer)] + ') ' + iso(q[q.answer]) + '</div>' + (q.explanation ? '<div class="idea fb" style="margin-top:6px;padding:8px 12px"><b>💡 الفكرة:</b> ' + iso(q.explanation) + '</div>' : '') + '</div>';
    });
    html(h); bind(); typeset(root);
  }

  /* ---------- night-before review ---------- */
  function vNotebook() {
    var ids = Object.keys(S.q).filter(function (i) { return S.q[i].s === 0 && S.q[i].sj; });
    var h = head('دفتر الغلطات', '') + '<div class="sub">كل سؤال غلطت فيه، في ورقة واحدة. الورقة بتتشال لما تحلها صح.</div>';
    if (!ids.length) { html(h + '<div class="idea"><b>الدفتر فاضي</b><br>لسه ما غلطتش في حاجة. حل شوية أسئلة وهتتسجل هنا.</div>'); bind(); return; }
    html(h + '<div id="nbl"><div class="chk"><i></i>بفتح الدفتر</div></div>'); bind();
    var subs = {}; ids.forEach(function (i) { subs[S.q[i].sj] = 1; });
    Promise.all(Object.keys(subs).map(function (sn) { return allQs(sn); })).then(function (arrs) {
      var byId = {}; arrs.forEach(function (A) { A.forEach(function (q) { byId[q.id] = q; }); });
      var list = ids.filter(function (i) { return byId[i]; }).sort(function (a, b) { return (S.q[b].t || 0) - (S.q[a].t || 0); }).slice(0, 40), o = '';
      list.forEach(function (i) {
        var q = byId[i], x = S.q[i], t = String(q.body || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); if (t.length > 130) t = t.slice(0, 130) + '…';
        o += '<div class="nb"><div class="q">' + (x.cf === 's' ? '<span class="tg">كنت متأكد</span>' : '') + esc(q.subject || x.sj) + ' · ' + (q.year ? ar(q.year) : '') + '<br>' + iso(esc(t)) + '</div><div class="a">الصح (' + LET[KEYS.indexOf(q.answer)] + '): ' + iso(esc(String(q[q.answer] || '').slice(0, 70))) + '</div></div>';
      });
      var sn0 = Object.keys(subs)[0];
      o += '<button class="pbtn" data-nav="night">حلّهم تاني (' + ar(ids.length) + ')</button>';
      var el = root.querySelector('#nbl'); if (el) { el.innerHTML = o; bind(); typeset(el); }
    });
  }
  function vNight() {
    var by = {};
    Object.keys(S.q).forEach(function (i) { var x = S.q[i]; if (x.s === 0 && x.sj) by[x.sj] = (by[x.sj] || 0) + 1; });
    var h = head('مراجعة ليلة الامتحان', '') + '<div class="sub">كل الأسئلة اللي غلطت فيها، مرتبة من أضعف درس لأقواهم. اختار المادة.</div>';
    var any = false;
    SUBJECTS.forEach(function (s) {
      if (!by[s.n]) return; any = true;
      h += '<button class="card" data-nav="play/' + enc(s.n) + '/' + enc('*') + '/night"><span class="ic" style="background:' + s.c + '">' + s.ico + '</span><span class="tx"><b>' + s.n + '</b><small>' + ar(by[s.n]) + ' سؤال غلطت فيهم</small></span><span class="go">←</span></button>';
    });
    if (!any) h += '<div class="sub">مفيش غلطات متسجلة. حل أسئلة الأول.</div>';
    html(h); bind();
  }

  /* ---------- study plan, daily tasks, growth, motivation ---------- */
  var MOT = {
    start: ['يلا نبدأ، أول خطوة هي أصعب واحدة وانت عديتها.', 'الخطة جاهزة. دورك تعمل شوية وبس.', 'مفيش حد بقى شاطر في يوم. بس كل يوم شوية.'],
    some: ['حلو، كمّل. الكتاب مش هيذاكر لوحده.', 'شغل نضيف. خد نفس وكمّل.', 'اللي بدأ نص الطريق خلص، والنص التاني ورا الباب.'],
    done: ['خلّصت اليوم. روح اشرب حاجة، انت تستاهل.', 'يوم تمام. بكرة بنفس الهدوء.', 'المهمة اتعملت. الموبايل يقدر يستنى النهاردة.'],
    late: ['الأيام ماشية أسرع من القهوة. نبدأ بدرس واحد صغير.', 'متأخر شوية؟ عادي. درس واحد دلوقتي أحسن من خطة مثالية بكرة.'],
    exam: ['بقالك فترة ما جربتش امتحان تجريبي. ٢٥ سؤال، ومفيش خوف: دي تجربة.', 'الامتحان التجريبي زي بروفة الفرح. أحسن تغلط فيها.'],
    wrong: ['الغلطة هنا ببلاش، في الامتحان الحقيقي بدرجة.', 'كل غلطة اتصلحت هنا مش هتتكرر قدام الورقة.']
  };
  function mot(k) { var a = MOT[k] || MOT.some, d = new Date(Date.now() + 2 * 3600000), i = (d.getUTCDate() + a.length) % a.length; return a[i]; }
  function motLine(k) { return '<div class="mot">' + esc(mot(k)) + '</div>'; }
  function daysLeft() { if (!S.plan || !S.plan.exam) return 60; var t = Date.parse(S.plan.exam + 'T00:00:00Z'), n = Date.parse(today() + 'T00:00:00Z'); return Math.max(1, Math.round((t - n) / DAY)); }
  function unitsOf(sn) {
    if (cache['U' + mode() + sn]) return Promise.resolve(cache['U' + mode() + sn]);
    var p;
    if (hasCur(sn)) {
      p = allQs(sn).then(function (A) {
        var cnt = {}; A.forEach(function (q) { var k = keyOf(sn, q); cnt[k] = (cnt[k] || 0) + 1; });
        var out = [];
        CUR[sn].forEach(function (ch, i) {
          var keys = ch.lessons.map(function (x) { return x.id; }).concat(['g' + i]), tasks = [];
          keys.forEach(function (k) { if (cnt[k]) tasks.push({ sn: sn, key: k, title: titleOf(sn, k), n: cnt[k] }); });
          if (tasks.length) out.push({ id: sn + '#' + i, title: ch.t, tasks: tasks });
        });
        return out;
      });
    } else {
      p = lessons(sn).then(function (L) { return L.filter(function (x) { return x.count > 0; }).map(function (x) { return { id: sn + '#' + x.lesson, title: x.lesson, tasks: [{ sn: sn, key: x.lesson, title: x.lesson, n: x.count }] }; }); });
    }
    return p.then(function (u) { cache['U' + mode() + sn] = u; return u; }).catch(function () { return []; });
  }
  function liveSubjects() {
    return Promise.all(SUBJECTS.map(function (s) { return unitsOf(s.n).then(function (u) { return u.length ? s : null; }); })).then(function (a) { return a.filter(Boolean); });
  }
  function taskDone(t) { return lessonQs(t.sn, t.key).then(function (Q) { return Q.length > 0 && pct(Q) >= 70; }).catch(function () { return false; }); }
  function planTasks() {
    var P = S.plan; if (!P) return Promise.resolve([]);
    return Promise.all(P.subs.map(function (sn) {
      return unitsOf(sn).then(function (U) {
        var skip = P.skip[sn] || [], list = [];
        U.forEach(function (u) { if (skip.indexOf(u.id) < 0) u.tasks.forEach(function (t) { list.push(t); }); });
        return Promise.all(list.map(taskDone)).then(function (d) { return list.map(function (t, i) { t.done = d[i]; return t; }); });
      });
    })).then(function (per) {
      var out = [], i = 0, more = true;
      while (more) { more = false; per.forEach(function (l) { if (i < l.length) { out.push(l[i]); more = true; } }); i++; }
      return out;
    });
  }
  function subAcc(sn) {
    var n = 0, c = 0; Object.keys(S.q).forEach(function (id) { var x = S.q[id]; if (x.sj === sn) { n += x.n; c += x.c; } });
    return { n: n, acc: n ? Math.round(100 * c / n) : null };
  }
  function levelOf(a) { if (a.n < 5) return { t: 'لسه مبدأتش', c: '#b9a78e' }; if (a.acc >= 80) return { t: 'قوي', c: '#2f8573' }; if (a.acc >= 60) return { t: 'كويس', c: '#c8961e' }; return { t: 'محتاج شغل', c: '#c0503a' }; }
  function ensureToday(tasks) {
    var P = S.plan, td = today(), pend = tasks.filter(function (t) { return !t.done; });
    if (!P.today || P.today.d !== td) {
      var quota = Math.max(1, Math.ceil(pend.length / daysLeft()));
      P.today = { d: td, keys: pend.slice(0, quota).map(function (t) { return t.sn + '|' + t.key; }) };
      save();
    }
    return P.today;
  }
  function dueTotal() { var now = Date.now(); return Object.keys(S.q).filter(function (i) { var x = S.q[i]; return x.s === 0 && x.sj && x.d && x.d <= now; }).length; }
  function planCard(box) {
    var c = document.createElement('button'); c.className = 'card cont';
    c.innerHTML = '<span class="ic" style="background:var(--teal)">🗓️</span><span class="tx"><b>' + (S.plan ? 'خطتي · مهام النهاردة' : 'اعمل خطة مذاكرة') + '</b><small>' + (S.plan ? '...' : 'قولنا إيه اللي متأخر فيه، وهنرتب لك الأيام') + '</small></span><span class="go">←</span>';
    c.onclick = function () { nav('plan'); };
    box.appendChild(c);
    if (S.plan) planTasks().then(function (T) {
      var td = ensureToday(T), keys = td.keys, left = 0;
      T.forEach(function (t) { if (keys.indexOf(t.sn + '|' + t.key) >= 0 && !t.done) left++; });
      c.querySelector('small').textContent = left ? ar(left) + ' مهمة فاضلة النهاردة · فاضل ' + ar(daysLeft()) + ' يوم' : 'خلّصت مهام النهاردة ✓';
    });
  }
  function vPlan(a) {
    var step = a[0];
    if (step === 'edit') { S.plan = null; save(); step = 'date'; }
    if (step === 'date') return vPlanDate();
    if (step === 'subjects') return vPlanSubjects();
    if (step === 'units') return vPlanUnits(+a[1] || 0);
    if (step === 'growth') return vGrowth();
    if (!S.plan) return vPlanDate();
    var P = S.plan;
    html(head('خطتي', '') + '<div class="sub">كل يوم مهام قليلة بالترتيب. خلّصها وانت مرتاح.</div><div id="pl">...</div>');
    bind();
    planTasks().then(function (T) {
      var td = ensureToday(T), keys = td.keys, pend = T.filter(function (t) { return !t.done; }), todayT = [];
      keys.forEach(function (k) { T.forEach(function (t) { if (t.sn + '|' + t.key === k) todayT.push(t); }); });
      var left = todayT.filter(function (t) { return !t.done; }).length, due = dueTotal();
      var h = '<div class="stats"><div><b>' + ar(daysLeft()) + '</b><small>يوم للامتحان</small></div><div><b>' + ar(pend.length) + '</b><small>درس فاضل</small></div><div><b>' + ar(todayT.length - left) + '/' + ar(todayT.length) + '</b><small>مهام النهاردة</small></div></div>';
      var mk = left === 0 ? 'done' : (todayT.length - left ? 'some' : (daysLeft() < 20 && pend.length / daysLeft() > 2 ? 'late' : 'start'));
      h += motLine(mk);
      h += '<div class="sec">مهام النهاردة</div><div id="tt"></div>';
      if (due) h += '<div class="sec">مراجعة</div><button class="card" data-nav="night"><span class="ic" style="background:var(--rose)">🌙</span><span class="tx"><b>راجع ' + ar(due) + ' سؤال غلطت فيهم</b><small>' + esc(mot('wrong')) + '</small></span><span class="go">←</span></button>';
      h += '<div class="sec">مستواك في كل مادة</div><div id="lv"></div>';
      h += '<div class="sec">أنا بتحسن؟</div><button class="card" data-nav="plan/growth"><span class="ic" style="background:var(--sign)">📈</span><span class="tx"><b>قبل وبعد</b><small>مستواك لما بدأت ومستواك دلوقتي</small></span><span class="go">←</span></button>';
      h += '<button class="pbtn ghost" data-nav="plan/edit">عدّل الخطة</button>';
      root.querySelector('#pl').innerHTML = h;
      var tt = root.querySelector('#tt');
      todayT.forEach(function (t, i) {
        var s = sub(t.sn), b = document.createElement('button'); b.className = 'card' + (t.done ? ' dn' : '');
        b.innerHTML = '<span class="ic" style="background:' + s.c + '">' + (t.done ? '✓' : ar(i + 1)) + '</span><span class="tx"><b>' + esc(t.title) + '</b><small>' + esc(t.sn) + '</small></span><span class="go">‹</span>';
        b.onclick = function () { nav('lesson/' + enc(t.sn) + '/' + enc(t.key)); };
        tt.appendChild(b);
      });
      if (!todayT.length) tt.innerHTML = '<div class="sub">مفيش مهام. كل الدروس اللي اخترتها خلصت. 🎉</div>';
      var lv = root.querySelector('#lv');
      P.subs.forEach(function (sn) {
        var s = sub(sn), ac = subAcc(sn), L = levelOf(ac), d = document.createElement('div'); d.className = 'lvr';
        d.innerHTML = '<b>' + esc(sn) + '</b><span class="lvt" style="background:' + L.c + '">' + L.t + '</span><small>' + (ac.n ? ar(ac.acc) + '٪ دقة من ' + ar(ac.n) + ' إجابة' : 'ابدأ أي درس') + '</small>';
        lv.appendChild(d);
      });
      bind();
      if (!S.lastExam || Date.now() - S.lastExam > 5 * DAY) { var e = document.createElement('div'); e.className = 'mot'; e.textContent = mot('exam'); root.querySelector('#lv').parentNode.appendChild(e); }
    });
  }
  function vPlanDate() {
    var d = new Date(Date.now() + 2 * 3600000 + 60 * DAY).toISOString().slice(0, 10);
    var cur = (S.planDraft && S.planDraft.exam) || d;
    html(head('خطة جديدة', '') + '<div class="sign">الخطوة ١ من ٣</div><div class="big">امتى امتحانك؟</div><div class="sub">هنقسّم الدروس على الأيام اللي فاضلة.</div>' +
      '<div class="chips" id="pr"><button data-d="30">بعد شهر</button><button data-d="60">بعد شهرين</button><button data-d="100">بعد ٣ شهور</button></div>' +
      '<input id="dt" class="dtin" type="date" value="' + cur + '"><button class="pbtn" id="go">التالي ←</button>');
    bind();
    root.querySelectorAll('#pr button').forEach(function (b) { b.onclick = function () { root.querySelector('#dt').value = new Date(Date.now() + 2 * 3600000 + (+b.getAttribute('data-d')) * DAY).toISOString().slice(0, 10); }; });
    root.querySelector('#go').onclick = function () {
      var v = root.querySelector('#dt').value; if (!v || v <= today()) { root.querySelector('#dt').style.borderColor = 'var(--rose)'; return; }
      S.planDraft = { exam: v, subs: (S.planDraft && S.planDraft.subs) || [], skip: {} }; save(); nav('plan/subjects');
    };
  }
  function vPlanSubjects() {
    if (!S.planDraft) return vPlanDate();
    html(head('خطة جديدة', 'plan/date') + '<div class="sign">الخطوة ٢ من ٣</div><div class="big">إيه المواد اللي عايز تلحقها؟</div><div class="sub">اختار المواد اللي عليها مذاكرة متأخرة.</div><div id="ss">...</div><button class="pbtn" id="go">التالي ←</button>');
    bind();
    liveSubjects().then(function (L) {
      var box = root.querySelector('#ss'); box.innerHTML = '';
      L.forEach(function (s) {
        var b = document.createElement('button'); b.className = 'card pick' + (S.planDraft.subs.indexOf(s.n) >= 0 ? ' on' : '');
        b.innerHTML = '<span class="ic" style="background:' + s.c + '">' + s.ico + '</span><span class="tx"><b>' + s.n + '</b></span><span class="go chk"></span>';
        b.onclick = function () { var i = S.planDraft.subs.indexOf(s.n); if (i >= 0) S.planDraft.subs.splice(i, 1); else S.planDraft.subs.push(s.n); b.classList.toggle('on'); save(); };
        box.appendChild(b);
      });
    });
    root.querySelector('#go').onclick = function () { if (!S.planDraft.subs.length) { toastL('اختار مادة واحدة على الأقل'); return; } nav('plan/units/0'); };
  }

  /* ---------- coach, 60s challenge, focus, why-wrong ---------- */
  function post(url, body) { return fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json().then(function (d) { d._code = r.status; return d; }); }); }
  function vCoach() {
    S.coach = S.coach || [];
    if (!S.coach.length) S.coach.push({ role: 'assistant', content: 'أهلاً بيك يا بطل! أنا مدرّبك. قولي إيه المواد اللي بتذاكرها، وامتحاناتك امتى، وأنا أظبط لك الخطة. نبدأ؟' });
    function draw() {
      var h = head('مدرّبي', '') + '<div class="sub">قوله موادك ومواعيد امتحاناتك وهو يظبط خطتك. ردوده بالذكاء الاصطناعي.</div><div class="cch" id="cl">';
      S.coach.forEach(function (m) { h += '<div class="cb ' + (m.role === 'user' ? 'me' : 'ai') + '">' + esc(m.content) + '</div>'; });
      h += '</div><div class="cin"><textarea id="ct" rows="2" placeholder="اكتب لمدرّبك..."></textarea><button class="pbtn" id="cs">إرسال</button></div>';
      html(h); bind();
      var go = root.querySelector('#cs'), ta = root.querySelector('#ct');
      go.onclick = function () {
        var t = ta.value.trim(); if (!t || go.disabled) return; go.disabled = true;
        S.coach.push({ role: 'user', content: t }); if (S.coach.length > 30) S.coach = S.coach.slice(-30); save(); draw();
        var cl = root.querySelector('#cl'); cl.insertAdjacentHTML('beforeend', '<div class="cb ai">بيفكر...</div>');
        post('/api/coach', { messages: S.coach.slice(-10), today: today(), plan: S.plan ? { date: S.plan.exam, subs: S.plan.subs, exams: S.plan.exams } : null }).then(function (d) {
          var r = d.reply || ('مدرّبك مش متاح دلوقتي (كود ' + d._code + ')');
          if (d._code === 200) { S.coach.push({ role: 'assistant', content: r }); }
          var pl = d.plan;
          if (pl && pl.subs && pl.subs.length && pl.date) {
            S.plan = { exam: pl.date, exams: pl.exams || {}, subs: pl.subs, skip: {}, today: null, made: today() }; save();
            S.coach.push({ role: 'assistant', content: '✓ حطيت الخطة في صفحة خطتي.' });
          }
          save(); draw();
          if (pl) root.querySelector('#cl').insertAdjacentHTML('beforeend', '<button class="pbtn" data-nav="plan" style="margin-top:10px">افتح خطتي</button>'), bind();
        }).catch(function () { S.coach.push({ role: 'assistant', content: 'مفيش نت. جرّب تاني.' }); draw(); });
      };
    }
    draw();
  }

  /* ---------- feedback fx, mascot, ministry map ---------- */
  var AC = null;
  function fx(ok) {
    try { if (S.mute) return; if (navigator.vibrate) navigator.vibrate(ok ? 18 : [30, 40, 30]);
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return; AC = AC || new A(); var t = AC.currentTime;
      (ok ? [[880, 0], [1318, .09]] : [[220, 0], [165, .11]]).forEach(function (n) { var o = AC.createOscillator(), g = AC.createGain(); o.type = ok ? 'triangle' : 'sine'; o.frequency.value = n[0]; g.gain.setValueAtTime(0, t + n[1]); g.gain.linearRampToValueAtTime(ok ? .22 : .16, t + n[1] + .01); g.gain.exponentialRampToValueAtTime(.001, t + n[1] + .22); o.connect(g); g.connect(AC.destination); o.start(t + n[1]); o.stop(t + n[1] + .25); });
    } catch (e) {}
  }
  function mascot(pose) {
    var eyes = { happy: '<path d="M30 40q5-7 10 0M52 40q5-7 10 0" stroke="#111" stroke-width="3" fill="none" stroke-linecap="round"/>', oops: '<circle cx="35" cy="40" r="4" fill="#111"/><circle cx="57" cy="40" r="4" fill="#111"/>', sleep: '<path d="M30 41h10M52 41h10" stroke="#111" stroke-width="3" stroke-linecap="round"/>', wait: '<circle cx="35" cy="40" r="4" fill="#111"/><circle cx="57" cy="40" r="4" fill="#111"/><circle cx="37" cy="38" r="1.4" fill="#fff"/><circle cx="59" cy="38" r="1.4" fill="#fff"/>' }[pose] || '';
    var mouth = { happy: '<path d="M38 52q8 9 16 0" stroke="#111" stroke-width="3" fill="#ff9a7a" stroke-linecap="round"/>', oops: '<path d="M40 56q6-6 12 0" stroke="#111" stroke-width="3" fill="none" stroke-linecap="round"/>', sleep: '<circle cx="46" cy="55" r="3" fill="#111"/>', wait: '<path d="M40 54h12" stroke="#111" stroke-width="3" stroke-linecap="round"/>' }[pose] || '';
    var extra = pose === 'sleep' ? '<text x="70" y="22" font-size="14" font-weight="900" fill="#111">z</text>' : pose === 'oops' ? '<path d="M70 28q3 6 0 9q-3-3 0-9" fill="#9cc9ff" stroke="#111" stroke-width="1.5"/>' : '';
    return '<svg class="mas ' + pose + '" viewBox="0 0 92 84" width="64" height="58" aria-hidden="true"><rect x="14" y="14" width="64" height="56" rx="14" fill="#ffd84d" stroke="#111" stroke-width="3"/><path d="M14 30h64" stroke="#111" stroke-width="3"/>' + eyes + mouth + extra + '</svg>';
  }
  function vMap(a) {
    var sn = a[0] || S.mapSub || 'فيزياء'; S.mapSub = sn; save();
    var chips = SUBJECTS.map(function (x) { return '<button class="mpc' + (x.n === sn ? ' on' : '') + '" data-nav="map/' + enc(x.n) + '">' + x.n + '</button>'; }).join('');
    html(head('خريطة الوزارة', '') + '<div class="sub">كل مربع درس. حجمه على قد عدد أسئلته في الامتحانات اللي عندنا، ولونه على قد إجاباتك.</div><div class="mpcs">' + chips + '</div><div id="mp"><div class="sub">بنرسم الخريطة...</div></div>');
    bind();
    lessons(sn).then(function (L) {
      L = L.filter(function (l) { return l.count > 0; }); var tot = L.reduce(function (m, l) { return m + l.count; }, 0), box = root.querySelector('#mp'); if (!box) return;
      if (!tot) { box.innerHTML = '<div class="mph" style="flex-direction:column;align-items:flex-start;gap:6px"><b>' + sn + ': مفيش أسئلة ' + (mode() === 'real' ? 'امتحانات حقيقية' : 'تدريب') + ' لسه</b><span>لسه ماضفناش امتحانات حقيقية في ' + sn + '. أول ما تتضاف هتظهر هنا خريطة دروسها. تقدر تحطها في الخطة الكاملة والجدول من دلوقتي.</span></div>'; return; }
      var open = 0, three = [], cw = 0;
      var per = L.map(function (l) {
        var n = 0, c = 0, solvedN = 0; Object.keys(S.q).forEach(function (i) { var x = S.q[i]; if (x.sj === sn && x.ln === l.lesson) { n += x.n; c += x.c; if (x.c > 0) solvedN++; if (x.cw) cw++; } });
        var left = Math.max(0, l.count - solvedN); open += left; return { l: l, acc: n >= 3 ? Math.round(100 * c / n) : null, left: left };
      });
      per.slice().sort(function (x, y) { return y.left - x.left; }).slice(0, 3).forEach(function (p) { three.push(p.left); });
      var top3 = three.reduce(function (m, v) { return m + v; }, 0);
      var h = '<div class="mph"><b>' + ar(tot) + ' سؤال · ' + ar(L.length) + ' دروس</b><span>لسه ماحلّتش ' + ar(open) + ' سؤال' + (open ? '، ' + ar(top3) + ' منهم في ٣ دروس بس' : '') + '</span></div>';
      if (cw) h += '<button class="pbtn ghost" data-nav="night">⚠️ ' + ar(cw) + ' غلط واثق (كنت متأكد وغلطت). راجعهم الأول</button>';
      h += '<div class="mpg">';
      per.forEach(function (p) {
        var share = p.l.count / tot, w = Math.max(30, Math.min(100, Math.round(share * 100 * 2.2))), ht = Math.round(86 + Math.min(1, share * 3) * 90), a = p.acc;
        h += '<button class="mpt" data-nav="lesson/' + enc(sn) + '/' + enc(p.l.lesson) + '" style="flex:1 1 calc(' + w + '% - 8px);min-height:' + ht + 'px;background:linear-gradient(to top,' + (a == null ? '#fff' : a >= 70 ? '#7adfb8' : a >= 40 ? '#ffd84d' : '#ff9a7a') + ' ' + (a == null ? 0 : Math.max(12, a)) + '%,#fff ' + (a == null ? 0 : Math.max(12, a)) + '%)"><b>' + esc(titleOf(sn, p.l.lesson)) + '</b><small>' + ar(p.l.count) + ' سؤال' + (p.l.count < 8 ? ' · عينة صغيرة' : '') + '</small><small>' + (a == null ? 'لسه ماجرّبتش' : 'إجاباتك ' + ar(a) + '٪') + '</small></button>';
      });
      box.innerHTML = h + '</div><div class="hint" style="margin-top:12px;color:#7c6a5b">الحجم بعدد الأسئلة في بنك ذاكر لكل درس، مش توقع للامتحان.</div>'; bind();
    });
  }

  function vPast() {
    html(head('امتحانات سابقة', '') + '<div class="sub">أسئلة من امتحانات الثانوية العامة الفعلية اللي اتحمّلت من مصادر مسموحة، بالسنة. اللي مفيهوش أرقام لسه ماتضافش.</div><div id="pa">...</div>');
    bind();
    jget('/api/pastcounts').then(function (d) {
      var by = {}, yrs = {}; (d.rows || []).forEach(function (r) { (by[r.subject] = by[r.subject] || {})[r.year] = r.n; yrs[r.year] = 1; });
      var Y = Object.keys(yrs).sort(), h = '';
      SUBJECTS.forEach(function (x) {
        var m = by[x.n] || {}, tot = Object.keys(m).reduce(function (t, y) { return t + m[y]; }, 0), nn = (d.na || {})[x.n] || 0;
        h += '<div class="pcard"><div class="pt"><b>' + x.ico + ' ' + x.n + '</b><span>' + (tot ? ar(tot) + ' سؤال حقيقي' : 'لسه مفيش بمفتاح') + (nn ? ' · ' + ar(nn) + ' بدون مفتاح' : '') + '</span></div>';
        h += tot ? '<div class="py">' + Y.filter(function (y) { return m[y]; }).map(function (y) { return '<i data-nav="year/' + enc(x.n) + '/' + y + '" role="button" style="cursor:pointer">' + ar(y) + ' · ' + ar(m[y]) + '</i>'; }).join('') + '</div><button class="pbtn ghost" data-nav="subject/' + enc(x.n) + '">افتح ' + x.n + '</button>' : '' + (nn ? '<div class="hint">فيه ' + ar(nn) + ' سؤال من امتحانات الوزارة من غير مفتاح إجابة. شوفهم في "بدون إجابة رسمية".</div><button class="pbtn ghost" data-nav="subject/' + enc(x.n) + '">افتح ' + x.n + '</button>' : '') + '<div class="hint">بنجمعها من الوزارة. لحد ما تتضاف تقدر تتدرب بأسئلة الذكاء الاصطناعي المتعلّمة.</div>';
        h += '</div>';
      });
      var b = root.querySelector('#pa'); if (b) { b.innerHTML = h; bind(); }
    }).catch(function () { var b = root.querySelector('#pa'); if (b) b.textContent = 'مش قادر أحمّل، جرّب تاني'; });
  }

  /* ---------- full auto study plan (no AI: subject + exam dates + daily time + weak lessons) ---------- */
  function addDays(d, n) { var x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
  function diffDays(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000); }
  function lessonAcc(sn, ln) { var n = 0, c = 0, sol = 0; Object.keys(S.q).forEach(function (i) { var x = S.q[i]; if (x.sj === sn && x.ln === ln) { n += x.n; c += x.c; if (x.c > 0) sol++; } }); return { acc: n >= 3 ? c / n : null, sol: sol }; }
  function vAuto() {
    var P = S.ap = S.ap || { subs: [], exams: {}, mins: 120, start: '17:00' };
    var d0 = (S.plan && S.plan.exam) || addDays(today(), 30);
    var h = head('خطة كاملة', '') + '<div class="sub">اختار موادك ومواعيد امتحاناتك والوقت اللي معاك كل يوم، وذاكر بيرتب لك جدول كامل. بيبدأ بالدروس الأضعف عندك. بعدها تعدّله زي ما تحب.</div><div class="vp-day">المواد</div><div class="mpcs" style="flex-wrap:wrap">';
    SUBJECTS.forEach(function (x) { h += '<button class="mpc' + (P.subs.indexOf(x.n) >= 0 ? ' on' : '') + '" data-s="' + x.n + '">' + x.n + '</button>'; });
    h += '</div>';
    P.subs.forEach(function (n) { h += '<div class="vp-it"><div class="r"><b>امتحان ' + n + '</b><input type="date" data-e="' + n + '" value="' + (P.exams[n] || (S.plan && S.plan.exams && S.plan.exams[n]) || d0) + '" min="' + addDays(today(), 1) + '" style="margin-inline-start:auto"></div></div>'; });
    h += '<div class="vp-day">الوقت</div><div class="vp-it"><div class="r"><span>ساعات المذاكرة كل يوم</span><select id="am" style="margin-inline-start:auto">' + [60, 90, 120, 180, 240, 300].map(function (m) { return '<option value="' + m + '"' + (P.mins === m ? ' selected' : '') + '>' + ar(m / 60) + ' س</option>'; }).join('') + '</select></div><div class="r"><span>بتبدأ الساعة</span><input type="time" id="at" value="' + P.start + '" style="margin-inline-start:auto"></div></div>';
    h += '<button class="pbtn" id="ag">رتّب لي الجدول</button><div class="sub" id="am2" style="font-size:12px"></div>';
    html(h); bind();
    root.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { var n = b.getAttribute('data-s'), i = P.subs.indexOf(n); if (i >= 0) P.subs.splice(i, 1); else P.subs.push(n); save(); vAuto(); }; });
    root.querySelectorAll('[data-e]').forEach(function (b) { b.onchange = function () { P.exams[b.getAttribute('data-e')] = b.value; save(); }; });
    root.querySelector('#am').onchange = function () { P.mins = +this.value; save(); };
    root.querySelector('#at').onchange = function () { P.start = this.value || '17:00'; save(); };
    root.querySelector('#ag').onclick = function () {
      if (!P.subs.length) return toastL('اختار مادة واحدة على الأقل');
      P.subs.forEach(function (n) { if (!P.exams[n]) P.exams[n] = d0; });
      var bad = P.subs.filter(function (n) { return P.exams[n] <= today(); }); if (bad.length) return toastL('ميعاد امتحان ' + bad[0] + ' لازم يكون بعد النهاردة');
      var old = (S.vp && S.vp.items || []).length; var btn = this, go = function () { btn.textContent = 'بنرتّب...'; btn.disabled = true;
      Promise.all(P.subs.map(function (n) { return lessons(n); })).then(function (all) { buildAuto(P, all); }); };
      if (old) { sheet('هيتمسح جدولك الحالي (' + old + ' حصة) ويتحط الجدول الجديد. تكمّل؟', 'كمّل', 'لأ', go); return; } go();
    };
  }
  function buildAuto(P, all) {
    var q = {}, need = {};
    P.subs.forEach(function (n, k) {
      var L = all[k].filter(function (l) { return l.count > 0; }).map(function (l) { var a = lessonAcc(n, l.lesson), unsolved = Math.max(0, l.count - a.sol), w = (a.acc == null ? 0.5 : 1 - a.acc) * 0.6 + (unsolved / l.count) * 0.4; return { l: l.lesson, units: Math.max(1, Math.min(4, Math.round(l.count / 40))), w: w, weak: a.acc != null && a.acc < 0.5 }; });
      L.sort(function (x, y) { return y.w - x.w; }); q[n] = []; L.forEach(function (x) { for (var u = 0; u < x.units; u++) q[n].push({ l: x.l, weak: x.weak, u: u }); }); need[n] = q[n].length;
    });
    var items = [], last = P.subs.reduce(function (m, n) { return P.exams[n] > m ? P.exams[n] : m; }, today());
    var slots = Math.max(1, Math.min(6, Math.floor(P.mins / 55))), cwN = Object.keys(S.q).filter(function (i) { return S.q[i].cw; }).length;
    for (var day = today(); day < last && items.length < 160; day = addDays(day, 1)) {
      var live = P.subs.filter(function (n) { return P.exams[n] > day; }); if (!live.length) break;
      var t = parseInt(P.start.slice(0, 2), 10) * 60 + parseInt(P.start.slice(3), 10);
      for (var k = 0; k < slots; k++) {
        if (t + 45 > 23 * 60) break;
        var best = null, bs = -1; live.forEach(function (n) { var dl = Math.max(1, diffDays(day, P.exams[n])), sc = (q[n].length + 1) / dl; if (sc > bs) { bs = sc; best = n; } });
        var dleft = diffDays(day, P.exams[best]), it = q[best].shift(), lesson = it ? it.l : '', note = it ? (it.weak ? 'درس ضعيف عندك، ركّز' : it.u ? 'تمارين وأسئلة' : 'فهم ثم أسئلة') : 'مراجعة عامة';
        if (dleft <= 1) { lesson = ''; note = cwN ? 'مراجعة غلطاتك وأسئلة الواثق الغلط الأول' : 'مراجعة سريعة قبل الامتحان'; }
        items.push({ day: day, start: String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'), mins: 45, subject: best, lesson: lesson, note: note });
        t += 55;
      }
    }
    S.vp = S.vp || {}; S.vp.items = items; S.vp.draft = ''; save();
    toastL('الجدول جاهز: ' + ar(items.length) + ' حصة'); nav('voice');
  }
  /* ---------- voice study schedule + reminders ---------- */
  (function () {
    var st = document.createElement('style');
    st.textContent = '.srcbar{display:flex;gap:8px;margin:10px 0 4px}.srcbar button{flex:1;border:2.5px solid #111;border-radius:14px;background:#fff;padding:10px 6px;font:inherit;font-weight:800;font-size:13px;min-height:44px}.srcbar button.on{background:#7adfb8;box-shadow:3px 3px 0 #111}.srcbar button[data-sm=ai].on{background:#ffd84d}.srcnote{margin:0 0 10px}.ai.real{background:#e1f7ec;color:#14684a;border-color:#14684a}.pcard{border:2.5px solid #111;border-radius:16px;background:#fff;padding:12px;margin:10px 0;box-shadow:3px 3px 0 #111}.pcard .pt{display:flex;justify-content:space-between;align-items:center}.pcard .py{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.pcard .py i{font-style:normal;background:#f3ece0;border-radius:99px;padding:4px 10px;font-size:12px;font-weight:800}.pc.on{outline:3px solid #111}.mpcs{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0;padding-bottom:4px}.mpc{flex:0 0 auto;border:2.5px solid #111;border-radius:99px;background:#fff;padding:6px 14px;font:inherit;font-weight:800}.mpc.on{background:#ffd84d;box-shadow:3px 3px 0 #111}.mph{display:flex;flex-direction:column;gap:2px;margin:6px 0 12px}.mph b{font-size:18px}.mph span{font-size:13px;color:#555;font-weight:700}.mpg{display:flex;flex-wrap:wrap;gap:8px}.mpt{border:3px solid #111;border-radius:14px;box-shadow:3px 3px 0 #111;padding:10px;text-align:right;display:flex;flex-direction:column;justify-content:flex-end;gap:2px;font:inherit;cursor:pointer}.mpt b{font-size:14px;line-height:1.35}.mpt small{font-size:11px;font-weight:700;color:#333}.cfc{display:flex;gap:8px;margin:10px 0}.cfc button{flex:1;border:3px solid #111;border-radius:12px;padding:12px 4px;font:inherit;font-weight:900;background:#fff;box-shadow:3px 3px 0 #111}.cfc button:nth-child(1){background:#7adfb8}.cfc button:nth-child(2){background:#ffd84d}.cfc button:nth-child(3){background:#ffb3d1}.mas{animation:masb 2.4s ease-in-out infinite}.mas.oops{animation:none}@keyframes masb{50%{transform:translateY(-4px)}}@media(prefers-reduced-motion:reduce){.mas{animation:none}}.mrow{display:flex;align-items:center;gap:10px}.vp-ban{display:flex;align-items:center;gap:12px;width:100%;margin:12px 0;padding:14px;border:3px solid #111;border-radius:16px;background:#ffb3d1;box-shadow:4px 4px 0 #111;font:inherit;text-align:right;cursor:pointer}.vp-ban .e{font-size:30px}.vp-ban .tx{flex:1;display:flex;flex-direction:column}.vp-ban b{font-size:17px;color:#111}.vp-ban small{font-size:12px;color:#333;font-weight:700}.vp-ban .go{font-weight:900;font-size:20px}.vp-rec{display:flex;flex-direction:column;align-items:center;gap:10px;margin:14px 0}.vp-mic{width:96px;height:96px;border-radius:50%;border:3px solid #111;background:#ff9a7a;box-shadow:5px 5px 0 #111;font-size:38px;cursor:pointer}.vp-mic.on{background:#ff5a4d;animation:vpp 1s infinite}@keyframes vpp{50%{transform:scale(1.07)}}.vp-it{border:3px solid #111;border-radius:14px;background:#fff;box-shadow:4px 4px 0 #111;padding:10px 12px;margin:10px 0;display:grid;gap:8px}.vp-it .r{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.vp-it input,.vp-it select{font:inherit;font-weight:700;border:2px solid #111;border-radius:8px;padding:6px 8px;background:#fffbe8;min-width:0}.vp-it .x{margin-inline-start:auto;border:2px solid #111;background:#ff9a7a;border-radius:8px;padding:4px 10px;font-weight:900;cursor:pointer}.vp-day{font-weight:900;margin:16px 0 0;font-size:15px}.vp-tr{font-size:13px;color:#555;border:2px dashed #111;border-radius:10px;padding:8px;margin:8px 0;background:#fffbe8}';
    document.head.appendChild(st);
  })();
  function vpItems() { return (S.vp = S.vp || { items: [] }).items; }
  function vpChime() {
    try {
      var A = window.AudioContext || window.webkitAudioContext, c = new A(), t = c.currentTime;
      [[659.25, 0], [783.99, .16], [987.77, .32], [1318.51, .5]].forEach(function (n) {
        var o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0, t + n[1]); g.gain.linearRampToValueAtTime(.35, t + n[1] + .02); g.gain.exponentialRampToValueAtTime(.001, t + n[1] + .7);
        o.connect(g); g.connect(c.destination); o.start(t + n[1]); o.stop(t + n[1] + .75);
      });
    } catch (e) {}
  }
  function vpTick() {
    var now = new Date(Date.now() + 2 * 3600000), d = now.toISOString().slice(0, 10), hm = now.toISOString().slice(11, 16);
    (S.vp && S.vp.items || []).forEach(function (it) {
      if (it.day === d && it.start === hm && it.fired !== d + hm) {
        it.fired = d + hm; save(); vpChime();
        var msg = 'وقت ' + (it.subject || 'المذاكرة') + (it.lesson ? ' · ' + it.lesson : '');
        toastL(msg);
        try { if (window.Notification && Notification.permission === 'granted') new Notification('ذاكر', { body: msg }); } catch (e) {}
      }
    });
  }
  setInterval(vpTick, 20000);
  function vVoice() {
    var items = vpItems(), rec = null, chunks = [], stream = null, timer = null;
    function days() { var m = {}; items.forEach(function (it, i) { (m[it.day] = m[it.day] || []).push(i); }); return Object.keys(m).sort().map(function (k) { return [k, m[k]]; }); }
    function fmtDay(k) { var w = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'][new Date(k + 'T12:00:00Z').getUTCDay()]; return w + ' ' + k.slice(5).replace('-', '/') + (k === today() ? ' · النهاردة' : ''); }
    function draw(msg) {
      var h = head('جدولي بالصوت', '') + '<div class="sub">سجّل رسالة صوتية تقول فيها عندك إيه ومحتاج تذاكر إيه، والذكاء الاصطناعي يرتبها لك في جدول. تعدّله بإيدك زي ما تحب.</div>' +
        '<button class="pbtn ghost" data-nav="auto">📅 خطة كاملة لحد الامتحان (من غير صوت)</button><div class="vp-rec"><button class="vp-mic" id="vm">🎙️</button><div id="vs" class="sub" style="margin:0">' + (msg || 'دوس وابدأ تكلم (لحد دقيقة ونص)') + '</div></div>' +
        '<textarea id="vt" rows="2" style="width:100%;border:3px solid #111;border-radius:12px;padding:8px;font:inherit" placeholder="الكلام اللي هيتحوّل لجدول بيظهر هنا. تقدر تعدّله أو تكتب بنفسك..."></textarea><button class="pbtn" id="vg">رتّب الجدول</button>';
      
      days().forEach(function (g) {
        h += '<div class="vp-day">' + fmtDay(g[0]) + '</div>';
        g[1].forEach(function (i) {
          var it = items[i];
          h += '<div class="vp-it" data-i="' + i + '"><div class="r"><input type="time" data-f="start" value="' + it.start + '"><input type="date" data-f="day" value="' + it.day + '"><button class="x" data-del="' + i + '">حذف</button></div>' +
            '<div class="r"><select data-f="subject"><option value="">مادة</option>' + SUBJECTS.map(function (s) { return '<option' + (s.n === it.subject ? ' selected' : '') + '>' + s.n + '</option>'; }).join('') + '</select>' +
            '<input data-f="lesson" placeholder="الدرس" value="' + esc(it.lesson || '') + '" style="flex:1"><input type="number" data-f="mins" min="10" max="180" value="' + it.mins + '" style="width:64px"><small>دقيقة</small></div></div>';
        });
      });
      h += '<button class="pbtn ghost" id="va">+ أضف حصة</button>';
      if (window.Notification && Notification.permission === 'default') h += '<button class="pbtn ghost" id="vn">فعّل التنبيهات</button>';
      h += '<div class="sub" style="font-size:12px">التنبيه بصوت ذاكر بيشتغل والموقع مفتوح. للتنبيهات في الخلفية استخدم تطبيق ذاكر.</div>';
      html(h); bind(); root.querySelector('#vt').value = (S.vp && S.vp.draft) || ''; root.querySelector('#vt').oninput = function () { S.vp.draft = this.value; };
      var mic = root.querySelector('#vm'), vs = root.querySelector('#vs');
      mic.onclick = function () {
        if (rec) { rec.stop(); return; }
        if (!navigator.mediaDevices || !window.MediaRecorder) return draw('المتصفح ده مش بيسجّل صوت. اكتب كلامك تحت.');
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
          stream = s; chunks = []; rec = new MediaRecorder(s); var t0 = Date.now();
          rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
          rec.onstop = function () {
            clearInterval(timer); stream.getTracks().forEach(function (t) { t.stop(); });
            var blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }); rec = null; mic.classList.remove('on');
            vs.textContent = 'بنسمع ونرتّب... ثواني';
            fetch('/api/voiceplan', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/octet-stream', 'X-Mime': blob.type, 'X-Today': today(), 'X-Step': 'stt' }, body: blob }).then(function (r) { return r.json().then(function (d) { d._code = r.status; return d; }); }).then(gotStt).catch(function () { draw('مفيش نت. جرّب تاني.'); });
          };
          rec.start(); mic.classList.add('on'); vs.textContent = 'بسمعك... دوس تاني عشان تخلّص';
          timer = setInterval(function () { var s2 = Math.round((Date.now() - t0) / 1000); vs.textContent = 'بسمعك ' + ar(s2) + ' ث · دوس تاني للإنهاء'; if (s2 >= 90 && rec) rec.stop(); }, 500);
        }).catch(function () { draw('محتاج إذن الميكروفون. اسمح له أو اكتب كلامك.'); });
      };
      root.querySelector('#vg').onclick = function () {
        var t = root.querySelector('#vt').value.trim(); if (!t) return;
        vs.textContent = 'بنرتّب... ثواني';
        post('/api/voiceplan', { text: t, today: today() }).then(got).catch(function () { draw('مفيش نت. جرّب تاني.'); });
      };
      function gotStt(d) {
        if (d._code !== 200 || !d.transcript) return draw(d.note || 'معرفتش أسمع التسجيل، جرّب تاني أو اكتب كلامك.');
        S.vp.draft = d.transcript; save(); draw('اللي سمعته مكتوب تحت. صحّحه لو فيه غلط وبعدين دوس "رتّب الجدول".');
      }
      function got(d) {
        if (d._code !== 200 || !d.items) { if (d.transcript) { S.vp.tr = d.transcript; save(); } return draw(d.note || 'حصلت مشكلة، جرّب تاني.'); }
        S.vp.items = items = d.items; S.vp.draft = ''; save(); draw(d.note || 'الجدول جاهز. عدّل اللي يعجبك.');
      }
      root.querySelectorAll('.vp-it [data-f]').forEach(function (el) {
        el.onchange = function () { var i = +el.closest('.vp-it').getAttribute('data-i'), f = el.getAttribute('data-f'); items[i][f] = f === 'mins' ? Math.min(180, Math.max(10, +el.value || 45)) : el.value; items[i].fired = ''; items.sort(function (a, b) { return a.day + a.start < b.day + b.start ? -1 : 1; }); save(); if (f === 'day' || f === 'start') draw(); };
      });
      root.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { items.splice(+b.getAttribute('data-del'), 1); save(); draw(); }; });
      root.querySelector('#va').onclick = function () { items.push({ day: today(), start: '17:00', mins: 45, subject: '', lesson: '', note: '' }); save(); draw(); };
      var vn = root.querySelector('#vn'); if (vn) vn.onclick = function () { Notification.requestPermission().then(function () { draw(); }); };
    }
    draw();
  }
  var CH = null, chTimer = null;
  function vChal() {
    clearInterval(chTimer);
    var c = S.chal = S.chal || { streak: 0, last: '', best: 0 };
    var yd = new Date(Date.now() + 2 * 3600000 - DAY).toISOString().slice(0, 10);
    var st = (c.last === today() || c.last === yd) ? c.streak : 0, done = c.last === today();
    html(head('تحدّي ٦٠ ثانية', '') + '<div class="big" style="text-align:center;font-size:44px">🔥 ' + ar(st) + '</div><div class="sub" style="text-align:center">يوم متتالي في التحدّي' + (c.best ? ' · أحسن نتيجة: ' + ar(c.best) : '') + '</div><div class="sub">أسئلة سريعة من الامتحانات الحقيقية. جاوب أكتر عدد تقدر عليه في دقيقة. مرة كل يوم بتزوّد السلسلة.</div>' + (done ? '<div class="sub" style="color:#2f8573;font-weight:800">✓ خلّصت تحدّي النهاردة. العب تاني للتدريب.</div>' : '') + '<button class="pbtn" id="cg">ابدأ التحدّي</button><div id="cm" class="sub"></div>');
    bind();
    var plan = S.plan && S.plan.subs && S.plan.subs.length ? S.plan.subs : SUBJECTS.map(function (x) { return x.n; });
    root.querySelector('#cg').onclick = function () {
      this.textContent = 'بنجهّز الأسئلة...';
      var sn = pick(plan, 1)[0];
      lessons(sn).then(function (L) {
        return Promise.all(pick(L, 3).map(function (x) { return questions(sn, x.lesson); }));
      }).then(function (all) {
        var Q = []; all.forEach(function (a) { Q = Q.concat(a); }); Q = Q.filter(function (q) { return q.answer !== '?'; });
        Q = Q.filter(function (q) { var f = []; try { f = JSON.parse(q.figs || '[]'); } catch (e) {} return q.src !== 'ai' && !f.length && String(q.body || '').length <= 220; });
        if (!Q.length) throw 0;
        CH = { sn: sn, Q: pick(Q, Q.length), i: 0, ok: 0, n: 0, end: Date.now() + 60000 };
        chQ();
      }).catch(function () { root.querySelector('#cm').textContent = 'مفيش نت أو السيرفر مشغول. جرّب تاني.'; root.querySelector('#cg').textContent = 'ابدأ التحدّي'; });
    };
  }
  function chQ() {
    if (CH.i >= CH.Q.length) return chDone();
    var q = CH.Q[CH.i];
    var h = '<div class="lh"><span class="ttl" style="font-size:22px;color:#eba53f" id="ctm">⏱ ٦٠</span><span class="tm">صح ' + ar(CH.ok) + ' من ' + ar(CH.n) + '</span></div><div class="pq"><div class="org">' + esc(q.lesson) + '</div><div class="bd">' + iso(q.body || '') + '</div>';
    KEYS.forEach(function (k, idx) { if (q[k] != null && q[k] !== '') h += '<button class="pc" data-k="' + k + '"><span class="lt">' + LET[idx] + '</span><span>' + iso(q[k]) + '</span></button>'; });
    html(h + '</div>'); typeset(root); setDark(true);
    var lock = false;
    root.querySelectorAll('.pc').forEach(function (b) {
      b.onclick = function () {
        if (lock) return; lock = true; var ok = b.getAttribute('data-k') === q.answer;
        root.querySelectorAll('.pc').forEach(function (x) { x.classList.add('dim'); if (x.getAttribute('data-k') === q.answer) { x.classList.remove('dim'); x.classList.add('ok'); } });
        if (!ok) { b.classList.remove('dim'); b.classList.add('bad'); }
        record(q, ok, CH.sn, q.lesson); CH.n++; if (ok) CH.ok++; CH.i++;
        setTimeout(function () { if (CH) chQ(); }, 450);
      };
    });
    clearInterval(chTimer);
    chTimer = setInterval(function () {
      var left = Math.ceil((CH.end - Date.now()) / 1000), el = root.querySelector('#ctm');
      if (left <= 0) { chDone(); return; } if (el) el.textContent = '⏱ ' + ar(left);
    }, 250);
  }
  function chDone() {
    clearInterval(chTimer); if (!CH) return; var r = CH; CH = null;
    var c = S.chal, yd = new Date(Date.now() + 2 * 3600000 - DAY).toISOString().slice(0, 10);
    if (c.last !== today() && r.n > 0) { c.streak = c.last === yd ? c.streak + 1 : 1; c.last = today(); }
    c.best = Math.max(c.best || 0, r.ok); save();
    html('<div class="big" style="text-align:center;font-size:52px">' + ar(r.ok) + ' / ' + ar(r.n) + '</div><div class="sub" style="text-align:center">' + (r.n ? '🔥 سلسلة التحدّي: ' + ar(c.streak) + ' يوم' : 'الوقت خلص من غير إجابات. جرّب تاني.') + '</div><button class="pbtn" data-nav="chal">العب تاني</button><button class="pbtn ghost" data-nav="" style="color:#e8d9c2;border-color:rgba(246,239,227,.3)">الرئيسية</button>');
    bind(); setDark(true);
  }
  /* ---------- وضع التركيز: جولات قصيرة، سؤال واحد في المرة ---------- */
  var spT = null, SP = null, spSess = 0;
  function spS() { var o = S.sp = S.sp || {}; o.sn = o.sn || 'فيزياء'; o.n = o.n || 5; o.timer = !!o.timer; return o; }
  function spShuf(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function spDays() { return Object.keys(S.days || {}).filter(function (d) { return S.days[d] > 0; }).length; }
  function spSegs(log, n, cur) {
    var h = ''; for (var i = 0; i < n; i++) { var c = log[i] === true ? 'r' : log[i] === false ? 'w' : log[i] === 's' ? 's' : (i === cur ? 'on' : ''); h += '<i class="' + c + '"></i>'; }
    return h;
  }
  function spMode(on) { document.documentElement.classList.toggle('spr', !!on); }
  function spMMSS(s) { s = Math.max(0, Math.round(s)); return ar(Math.floor(s / 60)) + ':' + (s % 60 < 10 ? '٠' : '') + ar(s % 60); }
  function vSprint() {
    clearInterval(spT); SP = null; FR = true;
    var o = spS(); spMode(false);
    var tod = (S.days || {})[today()] || 0;
    var subs = SUBJECTS.map(function (s) { return '<button class="spp' + (s.n === o.sn ? ' on' : '') + '" data-sn="' + s.n + '">' + s.n + '</button>'; }).join('');
    var lens = [3, 5, 8].map(function (n) { return '<button class="spp' + (n === o.n ? ' on' : '') + '" data-n="' + n + '"><b>' + ar(n) + '</b> أسئلة<small>حوالي ' + ar(n) + ' دقايق</small></button>'; }).join('');
    html(head('وضع التركيز', '') +
      '<div class="spw"><div class="big" style="font-size:30px">جولة قصيرة. سؤال واحد في المرة.</div>' +
      '<div class="sub">من غير زحمة ومن غير ضغط. تخلّص جولة وتاخد راحة.</div>' +
      '<button class="spcard" id="spst"><b>مش عارف تبدأ؟ 🚀</b><small>اضغط هنا وهديك أول خطوة، دقيقتين بس</small></button>' +
      '<div class="sec">المادة</div><div class="spg">' + subs + '</div>' +
      '<div class="sec">طول الجولة</div><div class="spg three">' + lens + '</div>' +
      '<button class="spsw' + (o.timer ? ' on' : '') + '" id="sptg" role="switch" aria-checked="' + (o.timer ? 'true' : 'false') + '"><span class="kn"></span><span class="tx"><b>مؤقت هادي</b><small>بيعدّ الوقت من غير ما يوقفك. اختياري.</small></span></button>' +
      '<button class="pbtn spgo" id="spgo">ابدأ الجولة ←</button>' +
      '<div class="spst"><span>النهاردة: <b>' + ar(tod) + '</b> سؤال</span><span>أيام المذاكرة: <b>' + ar(spDays()) + '</b></span></div>' +
      '<button class="spp" id="sprm" style="width:100%;margin-top:14px">🔔 تنبيهات المذاكرة باسمك</button>' +
      '<details class="spwhy"><summary>إزاي الوضع ده بيساعد؟</summary><ul><li>الجولة القصيرة بتخلّي البداية أسهل، وبتشوف آخرها من أول سؤال.</li><li>سؤال واحد في الشاشة، من غير أي حاجة تانية تشتّتك.</li><li>بتعرف صح ولا غلط على طول بعد كل إجابة.</li><li>الراحة بين الجولات جزء من الخطة، مش وقت ضايع.</li><li>أيام المذاكرة بتزيد بس. مفيش حاجة بتتصفّر ولا بتتخصم لو غبت يوم.</li></ul><p>الوضع ده بيسهّل المذاكرة، لكنه مش علاج ومش بديل لدكتور أو متخصص.</p></details></div>');
    bind();
    root.querySelectorAll('[data-sn]').forEach(function (b) { b.onclick = function () { o.sn = b.getAttribute('data-sn'); save(); vSprint(); }; });
    root.querySelectorAll('[data-n]').forEach(function (b) { b.onclick = function () { o.n = +b.getAttribute('data-n'); save(); vSprint(); }; });
    root.querySelector('#sptg').onclick = function () { o.timer = !o.timer; save(); vSprint(); };
    root.querySelector('#spgo').onclick = function () { spStart(); };
    root.querySelector('#spst').onclick = function () { nav('start'); };
    root.querySelector('#sprm').onclick = function () { nav('remind'); };
  }
  function spStart() {
    var o = spS(); var btn = root.querySelector('#spgo'); if (btn) { btn.textContent = 'ثانية واحدة...'; btn.disabled = true; }
    allQs(o.sn).then(function (A) {
      var P = A.filter(function (q) { return q.src !== 'ai' && q.answer && q.answer !== '?' && q[q.answer]; });
      var short = P.filter(function (q) { return (q.body || '').length <= 260 && KEYS.every(function (k) { return String(q[k] || '').length <= 90; }); });
      var pool = short.length >= o.n * 3 ? short : P;
      var fresh = pool.filter(function (q) { return !solved(q); }); if (fresh.length < o.n) fresh = pool;
      if (!fresh.length) { toastL('لسه مفيش أسئلة كفاية في المادة دي. جرّب مادة تانية.'); return vSprint(); }
      var take = spShuf(fresh.slice()).slice(0, Math.max(o.n, Math.min(fresh.length, o.n * 3)));
      take.forEach(function (q) { q._d = q._d != null ? q._d : difficulty(q); });
      take = take.slice(0, o.n).sort(function (a, b) { return a._d - b._d; });
      SP = { sn: o.sn, Q: take, n: take.length, i: 0, ok: 0, log: [], t0: Date.now(), tq: Date.now() };
      spQ();
    }).catch(function () { toastL('النت وحش شوية. جرّب تاني.'); vSprint(); });
  }
  function spTick() {
    clearInterval(spT); if (!spS().timer) return;
    spT = setInterval(function () {
      var el = root.querySelector('#sptm'); if (!el || !SP) { clearInterval(spT); return; }
      var e = (Date.now() - SP.t0) / 1000, tgt = SP.n * 90;
      el.textContent = spMMSS(e);
      var bar = root.querySelector('#spbar i'); if (bar) bar.style.width = Math.max(0, 100 - 100 * e / tgt) + '%';
      var tx = root.querySelector('#sptx'); if (tx) tx.textContent = e > tgt ? 'الوقت المقترح عدّى. كمّل براحتك.' : '';
    }, 500);
  }
  function spQ() {
    var q = SP.Q[SP.i]; if (!q) return spEnd();
    spMode(true); SP.tq = Date.now();
    var figs = []; try { figs = JSON.parse(q.figs || '[]'); } catch (e) {}
    var h = '<div class="sp"><div class="sptop"><button class="spx" id="spx" aria-label="اخرج">✕</button><div class="spseg">' + spSegs(SP.log, SP.n, SP.i) + '</div>' + (spS().timer ? '<div class="sptm" id="sptm">٠:٠٠</div>' : '') + '</div>';
    h += '<div class="spcnt">سؤال <b>' + ar(SP.i + 1) + '</b> من ' + ar(SP.n) + '</div>';
    if (spS().timer) h += '<div class="spbar" id="spbar"><i style="width:100%"></i></div><div class="sptx" id="sptx"></div>';
    h += '<div class="spq"><div class="spb">';
    figs.forEach(function (f) { h += '<img src="' + esc(f) + '" alt="" loading="lazy">'; });
    h += iso(q.body || '') + '</div><div id="spch">';
    KEYS.forEach(function (k, idx) { if (q[k] != null && q[k] !== '') h += '<button class="spc" data-k="' + k + '"><span class="lt">' + LET[idx] + '</span><span class="tt">' + iso(q[k]) + '</span></button>'; });
    h += '</div></div><div id="spfb"></div><div class="spact" id="spact"><button id="spsk">عدّي السؤال ده</button><button id="sppz">استراحة</button></div><div id="spnx"></div></div>';
    html(h); typeset(root); window.scrollTo(0, 0);
    root.querySelector('#spx').onclick = function () { clearInterval(spT); SP = null; nav('sprint'); if (location.hash === '#/learn/sprint') vSprint(); };
    root.querySelectorAll('.spc').forEach(function (b) { b.onclick = function () { spAns(q, b); }; });
    root.querySelector('#spsk').onclick = function () {
      if (!q._sk) { q._sk = 1; SP.Q.push(SP.Q.splice(SP.i, 1)[0]); toastL('هنرجعلك للسؤال ده في الآخر'); spQ(); }
      else { SP.log[SP.i] = 's'; SP.i++; spQ(); }
    };
    root.querySelector('#sppz').onclick = function () { spBreak('mid'); };
    spTick();
  }
  var SP_OK = ['صح', 'ماشي', 'حلو', 'كمّل كده', 'تمام'];
  function spAns(q, el) {
    var ch = root.querySelector('#spch'); if (ch.dataset.d) return; ch.dataset.d = '1';
    var k = el.getAttribute('data-k'), ok = k === q.answer;
    root.querySelectorAll('.spc').forEach(function (b) { b.classList.add('dim'); if (b.getAttribute('data-k') === q.answer) { b.classList.remove('dim'); b.classList.add('ok'); } });
    if (!ok) { el.classList.remove('dim'); el.classList.add('no'); }
    SP.log[SP.i] = ok; if (ok) SP.ok++;
    record(q, ok, SP.sn, keyOf(SP.sn, q)); fx(ok);
    var h = '<div class="spmsg ' + (ok ? 'g' : 'a') + '"><b>' + (ok ? '✓ ' + SP_OK[SP.i % SP_OK.length] : 'لسه. الصح (' + LET[KEYS.indexOf(q.answer)] + ')') + '</b>';
    if (!ok) h += '<span>مفيش مشكلة، السؤال ده هيرجعلك في وقته.</span>';
    if (q.explanation) { var ex = String(q.explanation); h += '<details class="spex"><summary>الفكرة</summary><div>' + iso(ex) + '</div></details>'; }
    h += '</div>';
    root.querySelector('#spfb').innerHTML = h; typeset(root.querySelector('#spfb'));
    var segs = root.querySelector('.spseg'); if (segs) segs.innerHTML = spSegs(SP.log, SP.n, -1);
    root.querySelector('#spact').style.display = 'none';
    var last = SP.i + 1 >= SP.n;
    root.querySelector('#spnx').innerHTML = '<button class="pbtn spnb" id="spnb">' + (last ? 'خلّصت الجولة ←' : 'التالي ←') + '</button>';
    root.querySelector('#spnb').onclick = function () { SP.i++; spQ(); };
    try { root.querySelector('#spnb').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
  }
  function spEnd() {
    clearInterval(spT); spMode(true);
    var o = spS(); o.sprints = (o.sprints || 0) + 1; spSess++; save();
    var answered = SP.log.filter(function (x) { return x === true || x === false; }).length, ok = SP.ok;
    var tod = (S.days || {})[today()] || 0, secs = Math.round((Date.now() - SP.t0) / 1000);
    var msg = !answered ? 'مفيش مشكلة. ابدأ جولة تانية وقت ما تحب.' : ok === answered ? 'كلهم صح. شغل نضيف.' : ok >= answered / 2 ? 'جولة كويسة. اللي غلطت فيه هيرجعلك في وقته.' : 'جولة صعبة شوية، وإنت كملتها. ده المهم.';
    var long = spSess >= 3;
    html('<div class="sp"><div class="spend"><div class="mrow" style="justify-content:center">' + mascot('happy') + '</div><div class="big" style="text-align:center;font-size:30px">خلّصت الجولة</div>' +
      '<div class="spseg big">' + spSegs(SP.log, SP.n, -1) + '</div>' +
      '<div class="spres"><b>' + ar(ok) + '</b> صح من ' + ar(answered) + (secs ? ' · ' + spMMSS(secs) : '') + '</div><div class="sub" style="text-align:center">' + msg + '</div>' +
      '<div class="spst"><span>النهاردة: <b>' + ar(tod) + '</b> سؤال</span><span>أيام المذاكرة: <b>' + ar(spDays()) + '</b></span></div>' +
      (long ? '<div class="spnote">عملت ' + ar(spSess) + ' جولات. تستاهل راحة أطول، حوالي ١٠ دقايق.</div>' : '') +
      '<button class="pbtn" id="spbr">' + (long ? 'خد راحة ١٠ دقايق' : 'خد راحة دقيقتين') + '</button><button class="pbtn ghost" id="spmore">جولة تانية على طول</button><button class="pbtn ghost" id="spdone">كفاية كده النهاردة</button></div></div>');
    root.querySelector('#spbr').onclick = function () { spBreak(long ? 'long' : 'short'); };
    root.querySelector('#spmore').onclick = function () { spStart(); };
    root.querySelector('#spdone').onclick = function () { spMode(false); nav(''); };
  }
  var SP_TIPS = ['اشرب مية.', 'مدّ إيدك ورجلك.', 'بُص من الشباك شوية.', 'قوم وامشي دقيقة.', 'خد نفس عميق.'];
  function spBreak(kind) {
    clearInterval(spT); spMode(true);
    var secs = kind === 'long' ? 600 : kind === 'mid' ? 120 : 120, t0 = Date.now(), resume = kind === 'mid' && SP;
    html('<div class="sp"><div class="spbrk"><div class="big" style="text-align:center;font-size:28px">استراحة</div><div class="spbub" id="spbub"><span id="spbt">شهيق</span></div>' +
      '<div class="spclock" id="spclk">' + spMMSS(secs) + '</div><div class="sub" style="text-align:center" id="sptip">' + SP_TIPS[Math.floor(Math.random() * SP_TIPS.length)] + '</div>' +
      '<button class="pbtn" id="spre">' + (resume ? 'كمّل الجولة ←' : 'جولة جديدة ←') + '</button><button class="pbtn ghost" id="spend">كفاية كده النهاردة</button></div></div>');
    var ph = 0; spT = setInterval(function () {
      var e = (Date.now() - t0) / 1000, left = secs - e, c = root.querySelector('#spclk'); if (!c) { clearInterval(spT); return; }
      c.textContent = spMMSS(left);
      var p = Math.floor(e / 4) % 2, bt = root.querySelector('#spbt'), bb = root.querySelector('#spbub');
      if (bt) bt.textContent = p ? 'زفير' : 'شهيق'; if (bb) bb.classList.toggle('in', !p);
      if (left <= 0) { clearInterval(spT); c.textContent = 'خلصت. جاهز؟'; try { if (navigator.vibrate && !S.mute) navigator.vibrate([60, 60, 60]); } catch (er) {} }
    }, 500);
    root.querySelector('#spre').onclick = function () { clearInterval(spT); if (resume) { SP.t0 += Date.now() - t0; spQ(); } else spStart(); };
    root.querySelector('#spend').onclick = function () { clearInterval(spT); spMode(false); nav(''); };
  }
  /* ---------- ابدأ دلوقتي + تنبيهات ---------- */
  var STT = null, RMT = null;
  function rmS() { var o = S.rm = S.rm || {}; o.times = o.times || ['18:00']; o.nm = o.nm || ''; o.on = !!o.on; o.fired = o.fired || ''; return o; }
  function stName(n) { return String(n || '').replace(/[^\u0600-\u06FFa-zA-Z \-]/g, '').trim().split(/\s+/)[0] || ''; }
  var ST_LOCAL = [
    ['افتح كتاب {s} على أي صفحة. بس افتحه.', ['حط الموبايل بعيد دقيقتين', 'افتح الكتاب أو الملزمة', 'اقرا عنوان أول درس', 'اكتب جملة واحدة فهمتها']],
    ['اقرا عنوان درس {s} وبس. ده كل المطلوب دلوقتي.', ['اقعد في مكان هادي', 'اقرا عنوان الدرس', 'حل سؤال واحد', 'قول لنفسك: بدأت']],
    ['حل سؤال واحد في {s}. لو غلطت عادي.', ['اقعد في مكان هادي', 'افتح سؤال واحد', 'جاوب من غير ما تدوّر كتير', 'بُص على التصحيح']]
  ];
  function stLocal(sn, nm) {
    var t = ST_LOCAL[Math.floor(Math.random() * ST_LOCAL.length)];
    return { hello: nm ? 'يلا يا ' + nm + '، دقيقتين بس.' : 'يلا، دقيقتين بس.', step: t[0].replace('{s}', sn), micro: t[1], ai: false };
  }
  function stLessonOpts(sn) {
    return lessons(sn).then(function (L) { return L.map(function (x) { return x.lesson; }).filter(Boolean); }).catch(function () { return []; });
  }
  function vStart() {
    clearInterval(spT); SP = null; FR = true; spMode(false);
    var o = spS(), r = rmS();
    var subs = SUBJECTS.map(function (s) { return '<button class="spp' + (s.n === o.sn ? ' on' : '') + '" data-sn="' + s.n + '">' + s.n + '</button>'; }).join('');
    html(head('ابدأ دلوقتي', 'sprint') +
      '<div class="spw"><div class="big" style="font-size:30px">' + (r.nm ? 'مش عارف تبدأ يا ' + esc(r.nm) + '؟' : 'مش عارف تبدأ؟') + '</div>' +
      '<div class="sub">مفيش مشكلة. هديك خطوة أولى صغيرة، دقيقتين بس.</div>' +
      '<div class="sec">المادة</div><div class="spg">' + subs + '</div>' +
      '<div class="sec">الدرس (اختياري)</div><select class="spsel" id="stls"><option value="">أي درس</option></select>' +
      '<button class="pbtn spgo" id="stgo">ابدأ دلوقتي ←</button>' +
      '<div id="stout"></div>' +
      '<div class="spai">الاقتراحات بيعملها مساعد ذكي مجاني، وممكن يغلط. لو حاجة مش مظبوطة تجاهلها.</div></div>');
    bind();
    root.querySelectorAll('[data-sn]').forEach(function (b) { b.onclick = function () { o.sn = b.getAttribute('data-sn'); o.lsn = ''; save(); vStart(); }; });
    var sel = root.querySelector('#stls');
    stLessonOpts(o.sn).then(function (L) {
      if (!root.contains(sel)) return;
      sel.innerHTML = '<option value="">أي درس</option>' + L.map(function (l) { return '<option value="' + esc(l) + '"' + (l === o.lsn ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('');
    });
    sel.onchange = function () { o.lsn = sel.value; save(); };
    root.querySelector('#stgo').onclick = function () { stGo('step'); };
  }
  function stGo(kind) {
    var o = spS(), r = rmS(), out = root.querySelector('#stout'), btn = root.querySelector('#stgo');
    if (btn) { btn.disabled = true; btn.textContent = 'ثانية واحدة...'; }
    var done = false;
    function show(d) {
      if (done) return; done = true;
      if (btn) { btn.disabled = false; btn.textContent = 'غيّر الخطوة'; }
      if (!root.contains(out)) return;
      var ticked = 0, m = d.micro || [];
      out.innerHTML = '<div class="stcard"><div class="sth">' + esc(d.hello || '') + '</div><div class="stlbl">خطوتك الأولى · دقيقتين</div><div class="stbig">' + esc(d.step) + '</div>' +
        '<div class="stlbl">وبعدها، واحدة واحدة</div><div class="stmi">' + m.map(function (x, i) { return '<button class="stm" data-i="' + i + '"><span class="stk"></span>' + esc(x) + '</button>'; }).join('') + '</div>' +
        '<div class="stprog" id="stprog"></div>' +
        '<button class="pbtn" id="stq">خلّصت الخطوة، هاتلي سؤال ←</button>' +
        '<div class="spai">' + (d.ai ? 'من المساعد الذكي (مجاني)' : 'اقتراح جاهز') + '</div></div>';
      out.querySelectorAll('.stm').forEach(function (b) {
        b.onclick = function () { b.classList.toggle('on'); ticked = out.querySelectorAll('.stm.on').length; var p = out.querySelector('#stprog'); p.textContent = ticked ? (ticked === m.length ? 'كله تمام. كمّل بسؤال.' : 'تمام، كمّل.') : ''; };
      });
      out.querySelector('#stq').onclick = stQuestion;
      try { out.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
    }
    var nm = stName(r.nm);
    post('/api/start', { sn: o.sn, lesson: o.lsn || '', name: nm, kind: kind }).then(function (d) {
      if (d && d.step && d.micro) { d.ai = true; show(d); } else show(stLocal(o.sn, nm));
    }).catch(function () { show(stLocal(o.sn, nm)); });
    setTimeout(function () { show(stLocal(o.sn, nm)); }, 14000);
  }
  function stQuestion() {
    var o = spS();
    allQs(o.sn).then(function (A) {
      var P = A.filter(function (q) { return q.src !== 'ai' && q.answer && q.answer !== '?' && q[q.answer]; });
      var L = o.lsn ? P.filter(function (q) { return q.lesson === o.lsn; }) : [];
      if (L.length) P = L;
      var short = P.filter(function (q) { return (q.body || '').length <= 200 && KEYS.every(function (k) { return String(q[k] || '').length <= 70; }); });
      var pool = short.length ? short : P;
      var fresh = pool.filter(function (q) { return !solved(q); }); if (!fresh.length) fresh = pool;
      if (!fresh.length) { toastL('مفيش أسئلة كفاية في المادة دي.'); return; }
      fresh.forEach(function (q) { q._d = q._d != null ? q._d : difficulty(q); });
      fresh.sort(function (a, b) { return a._d - b._d; });
      var q = fresh[Math.floor(Math.random() * Math.min(5, fresh.length))];
      SP = { sn: o.sn, Q: [q], n: 1, i: 0, ok: 0, log: [], t0: Date.now(), tq: Date.now() };
      spQ();
    }).catch(function () { toastL('النت وحش شوية. جرّب تاني.'); });
  }

  /* ----- تنبيهات المذاكرة بالاسم ----- */
  function rmEnv() {
    if (window.ZakerNative && window.ZakerNative.setReminders) return 'native';
    if ('serviceWorker' in navigator && window.Notification && !/; wv\)|Version\/[\d.]+ Chrome/.test(navigator.userAgent)) return 'web';
    return 'inapp';
  }
  var RM_BODY = ['دقيقتين بس وتبدأ.', 'سؤال واحد بس. إنت قدها.', 'الجولة الصغيرة مستنياك.', 'ابدأ بأسهل حاجة.', 'خطوة صغيرة النهاردة تكفي.'];
  function rmTitle() { var n = stName(rmS().nm); return n ? 'ذاكر يا ' + n : 'ذاكر'; }
  function rmBody() { return RM_BODY[Math.floor(Math.random() * RM_BODY.length)]; }
  function rmNotify(title, body) {
    toastL(title + ' · ' + body);
    try {
      if (window.Notification && Notification.permission === 'granted' && navigator.serviceWorker) {
        navigator.serviceWorker.ready.then(function (reg) { reg.showNotification(title, { body: body, lang: 'ar', dir: 'rtl', icon: '/icon-192.png', badge: '/icon-192.png', tag: 'zaker-rm', data: { url: '/#/learn/start' } }); });
      }
    } catch (e) {}
  }
  function rmSyncNative() {
    var r = rmS();
    try { if (window.ZakerNative && window.ZakerNative.setReminders) window.ZakerNative.setReminders(JSON.stringify({ on: r.on, title: rmTitle(), bodies: RM_BODY, times: r.times, url: '/#/learn/start' })); } catch (e) {}
  }
  function rmTick() {
    var r = rmS(); if (!r.on) return;
    var d = new Date(), hm = (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes(), key = today() + hm;
    if (r.times.indexOf(hm) > -1 && r.fired !== key) { r.fired = key; save(); rmNotify(rmTitle(), rmBody()); }
  }
  clearInterval(RMT); RMT = setInterval(rmTick, 20000);
  setTimeout(rmSyncNative, 1500);
  function vRemind() {
    clearInterval(spT); SP = null; FR = true; spMode(false);
    var r = rmS(), env = rmEnv();
    var perm = window.Notification ? Notification.permission : 'unsupported';
    var note = env === 'native' ? 'التنبيه هيوصلك حتى لو التطبيق مقفول.' :
      env === 'web' ? 'التنبيه بيوصلك طول ما الموقع أو التطبيق مفتوح (حتى لو في الخلفية). لو اتقفل خالص مش هيوصل.' :
      'في نسخة التطبيق دي التنبيه بيظهر جوه التطبيق وهو مفتوح بس. لو فتحت ذاكر من كروم هتوصلك إشعارات.';
    html(head('تنبيهات المذاكرة', 'sprint') +
      '<div class="spw"><div class="big" style="font-size:30px">' + (stName(r.nm) ? 'ذاكر يا ' + esc(stName(r.nm)) : 'ذاكر يا بطل') + '</div>' +
      '<div class="sub">التنبيه هيناديك باسمك في المواعيد اللي إنت تختارها.</div>' +
      '<div class="sec">اسمك</div><input class="spin" id="rmn" type="text" maxlength="20" autocomplete="given-name" placeholder="اسمك الأول" value="' + esc(r.nm) + '">' +
      '<div class="sec">المواعيد</div><div id="rmt">' + r.times.map(function (t, i) { return '<div class="rmrow"><input class="spin" type="time" data-i="' + i + '" value="' + t + '"><button class="rmx" data-d="' + i + '" aria-label="شيل">✕</button></div>'; }).join('') + '</div>' +
      (r.times.length < 3 ? '<button class="pbtn ghost" id="rmadd">+ ضيف ميعاد</button>' : '') +
      '<button class="spsw' + (r.on ? ' on' : '') + '" id="rmon" role="switch" aria-checked="' + (r.on ? 'true' : 'false') + '"><span class="kn"></span><span class="tx"><b>شغّل التنبيهات</b><small>كل يوم في المواعيد دي.</small></span></button>' +
      '<div class="spnote" id="rmnote">' + note + '</div>' +
      '<button class="pbtn ghost" id="rmtest">جرّب تنبيه دلوقتي</button></div>');
    bind();
    var nmI = root.querySelector('#rmn');
    nmI.onchange = nmI.oninput = function () { r.nm = nmI.value.trim(); save(); rmSyncNative(); };
    root.querySelectorAll('input[type=time]').forEach(function (i) { i.onchange = function () { r.times[+i.getAttribute('data-i')] = i.value || '18:00'; save(); rmSyncNative(); }; });
    root.querySelectorAll('.rmx').forEach(function (b) { b.onclick = function () { r.times.splice(+b.getAttribute('data-d'), 1); if (!r.times.length) r.times = ['18:00']; save(); rmSyncNative(); vRemind(); }; });
    var add = root.querySelector('#rmadd'); if (add) add.onclick = function () { r.times.push('20:00'); save(); vRemind(); };
    root.querySelector('#rmon').onclick = function () {
      r.on = !r.on; save();
      if (r.on && window.Notification && Notification.permission === 'default') { try { Notification.requestPermission().then(function () { rmSyncNative(); vRemind(); }); return; } catch (e) {} }
      rmSyncNative(); vRemind();
    };
    root.querySelector('#rmtest').onclick = function () {
      if (window.Notification && Notification.permission === 'default') { try { Notification.requestPermission().then(function () { rmNotify(rmTitle(), rmBody()); }); return; } catch (e) {} }
      rmNotify(rmTitle(), rmBody());
    };
    if (r.on && perm === 'denied' && env === 'web') root.querySelector('#rmnote').textContent += ' إذن الإشعارات مقفول في المتصفح، افتحه من إعدادات الموقع.';
  }
  var fcT = null;
  function vFocus() {
    clearInterval(fcT);
    var f = S.focus = S.focus || { until: 0, mins: {} };
    function draw() {
      var act = f.until > Date.now();
      html(head('وضع التركيز', '') + '<div class="sub" style="text-align:center">اليوم: ' + ar(f.mins[today()] || 0) + ' دقيقة تركيز</div><div class="big" id="fk" style="text-align:center;font-size:64px;color:#eba53f">٢٥:٠٠</div><div class="sub">٢٥ دقيقة من غير مقاطعة. سيب الموبايل على المذاكرة وبعدها خد راحة. التايمر بيكمل حتى لو قفلت الصفحة.</div><button class="pbtn" id="fb">' + (act ? 'إنهاء التركيز' : 'ابدأ ٢٥ دقيقة') + '</button>');
      bind(); setDark(true);
      root.querySelector('#fb').onclick = function () {
        if (f.until > Date.now()) f.until = 0; else { f.until = Date.now() + 25 * 60000; try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {} }
        save(); draw();
      };
      clearInterval(fcT);
      fcT = setInterval(function () {
        var el = root.querySelector('#fk'); if (!el) { clearInterval(fcT); return; }
        if (f.until) {
          var left = Math.round((f.until - Date.now()) / 1000);
          if (left <= 0) { f.until = 0; f.mins[today()] = (f.mins[today()] || 0) + 25; save(); try { if (window.Notification && Notification.permission === 'granted') new Notification('خلّصت ٢٥ دقيقة تركيز 🎉'); } catch (e) {} toastL('خلّصت ٢٥ دقيقة تركيز 🎉'); draw(); return; }
          el.textContent = ar(Math.floor(left / 60)) + ':' + (left % 60 < 10 ? '٠' : '') + ar(left % 60);
        }
      }, 500);
    }
    draw();
  }
  function whyWrong(q, chosen, secs, host) {
    host.innerHTML = '<div class="chk"><i></i>المدرّس بيراجع غلطتك</div>'; var _to = setTimeout(function () { if (host.querySelector('.chk')) host.innerHTML = ''; }, 9000);
    post('/api/why', { qid: q.id, chosen: chosen, secs: secs }).then(function (d) {
      clearTimeout(_to); if (d._code !== 200 || !d.reason) { host.innerHTML = ''; return; }
      var sm = d.similar, h = '<div class="idea"><b>نوع الغلطة: ' + esc(d.type_ar) + '</b><br>' + esc(d.reason) + '<div class="hint">تحليل بالذكاء الاصطناعي</div></div><div class="pq" style="margin-top:12px"><div class="org">سؤال تدريبي مشابه · من الذكاء الاصطناعي، مش من الامتحانات الرسمية. الإجابة ممكن تحتاج مراجعة</div><div class="bd">' + iso(esc(sm.body)) + '</div>';
      KEYS.forEach(function (k, idx) { h += '<button class="pc" data-k="' + k + '"><span class="lt">' + LET[idx] + '</span><span>' + iso(esc(sm[k])) + '</span></button>'; });
      host.innerHTML = h + '</div>'; typeset(host);
      var lk = false; host.querySelectorAll('.pc').forEach(function (b) { b.onclick = function () { if (lk) return; lk = true; host.querySelectorAll('.pc').forEach(function (x) { if (x.getAttribute('data-k') === sm.answer) x.classList.add('ok'); }); if (b.getAttribute('data-k') !== sm.answer) b.classList.add('bad'); }; });
    }).catch(function () { clearTimeout(_to); host.innerHTML = ''; });
  }
  function toastL(m) { var t = document.createElement('div'); t.className = 'ltoast'; t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2200); }
  function vPlanUnits(i) {
    var D = S.planDraft; if (!D || !D.subs.length) return vPlanDate();
    if (i >= D.subs.length) { S.plan = { exam: D.exam, subs: D.subs.slice(), skip: D.skip, today: null, made: today() }; S.planDraft = null; save(); nav('plan'); return; }
    var sn = D.subs[i], s = sub(sn);
    html(head(sn, i ? 'plan/units/' + (i - 1) : 'plan/subjects') + '<div class="sign">الخطوة ٣ من ٣</div><div class="big">إيه اللي لسه ما ذاكرتوش؟</div><div class="sub">المادة ' + ar(i + 1) + ' من ' + ar(D.subs.length) + '. علّم على الأبواب اللي متأخر فيها. الباقي هنعتبره خلصان.</div><div id="uu">...</div><button class="pbtn" id="go">' + (i + 1 < D.subs.length ? 'المادة الجاية ←' : 'اعمل الخطة ←') + '</button>');
    bind();
    unitsOf(sn).then(function (U) {
      var box = root.querySelector('#uu'); box.innerHTML = '';
      var skip = D.skip[sn] = D.skip[sn] || [];
      U.forEach(function (u, k) {
        var b = document.createElement('button'); b.className = 'card pick' + (skip.indexOf(u.id) < 0 ? ' on' : '');
        b.innerHTML = '<span class="ic" style="background:' + s.c + '">' + ar(k + 1) + '</span><span class="tx"><b>' + esc(u.title) + '</b><small>' + ar(u.tasks.length) + ' درس</small></span><span class="go chk"></span>';
        b.onclick = function () { var j = skip.indexOf(u.id); if (j >= 0) skip.splice(j, 1); else skip.push(u.id); b.classList.toggle('on'); save(); };
        box.appendChild(b);
      });
    });
    root.querySelector('#go').onclick = function () { nav('plan/units/' + (i + 1)); };
  }
  function vGrowth() {
    var subs = (S.plan && S.plan.subs) || SUBJECTS.map(function (s) { return s.n; });
    var h = head('قبل وبعد', 'plan') + '<div class="sub">أول ١٠ إجابات في كل مادة مقابل آخر ٢٠. لو الرقم طلع، يبقى انت بتتحسن.</div>';
    var any = false;
    subs.forEach(function (sn) {
      var b = (S.base || {})[sn], r = (S.rec || {})[sn] || [];
      if (!b || b.n < 10) return;
      any = true;
      var before = Math.round(100 * b.c / b.n), cur = null, txt = 'كمّل شوية عشان نقيس';
      if (r.length >= 10) { cur = Math.round(100 * r.reduce(function (x, y) { return x + y; }, 0) / r.length); var df = cur - before; txt = df >= 5 ? 'اتحسنت ' + ar(df) + '٪ ↑' : df <= -5 ? 'نزلت ' + ar(-df) + '٪ شوية، عادي، راجع الغلطات' : 'ثابت، كمّل'; }
      var s = sub(sn);
      h += '<div class="gr"><b>' + esc(sn) + '</b><div class="gb"><span>قبل</span><i style="width:' + before + '%;background:#b9a78e"></i><em>' + ar(before) + '٪</em></div>' + (cur != null ? '<div class="gb"><span>دلوقتي</span><i style="width:' + cur + '%;background:' + s.c + '"></i><em>' + ar(cur) + '٪</em></div>' : '') + '<small>' + txt + '</small></div>';
    });
    if (!any) h += '<div class="sub">لسه بدري. حل ١٠ أسئلة في أي مادة والمقارنة هتبدأ تظهر.</div>';
    var days = []; for (var i = 13; i >= 0; i--) days.push(new Date(Date.now() + 2 * 3600000 - i * DAY).toISOString().slice(0, 10));
    h += '<div class="sec">آخر ١٤ يوم (دقة الإجابات)</div><div class="spk">';
    days.forEach(function (d) { var x = (S.dayacc || {})[d]; var p = x && x.n ? Math.round(100 * x.c / x.n) : 0; h += '<div title="' + d + '"><i style="height:' + Math.max(4, p * 0.7) + 'px;opacity:' + (x && x.n ? 1 : .25) + '"></i></div>'; });
    h += '</div>' + motLine(any ? 'some' : 'start');
    html(h); bind();
  }
  function askQ(qid) {
    var sheet = document.getElementById('asksheet'), body = document.getElementById('ask-body');
    if (!sheet || !body) { toastL('المساعد مش متاح هنا'); return; }
    sheet.classList.add('show'); body.textContent = 'بفكر معاك… (ثواني)';
    fetch('/api/ask', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ qid: qid }) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) { body.textContent = (x.ok && x.d.answer) ? String(x.d.answer).replace(/[\u3000-\u9fff\uac00-\ud7af\u0400-\u04ff]/g, '') : ((x.d && x.d.message) || 'المساعد مش متاح دلوقتي، جرّب تاني.'); })
      .catch(function () { body.textContent = 'النت قطع، جرّب تاني.'; });
  }


  /* ---------- landing (web) and sign-in gate (app) ---------- */
  var PREV = /\.mahattat\.pages\.dev$/.test(location.hostname);
  function vWelcome() {
    var star = ''; for (var k = 0; k < 16; k++) star += '<circle class="stw" cx="' + (14 + (k * 97) % 480) + '" cy="' + (8 + (k * 53) % 70) + '" r="' + (k % 3 ? 1.1 : 1.7) + '" style="animation-delay:-' + (k % 5) + 's"/>';
    var hero = '<svg class="hsc" viewBox="0 0 500 330" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="hn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1d19"/><stop offset=".55" stop-color="#4a342c"/><stop offset="1" stop-color="#c58a4f"/></linearGradient><radialGradient id="hg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd58a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0"/></radialGradient></defs><rect width="500" height="330" fill="url(#hn)"/><g fill="#fff" opacity=".85">' + star + '</g><circle cx="400" cy="70" r="58" fill="url(#hg)"/><circle cx="400" cy="70" r="26" fill="#fbe7b8"/><circle cx="410" cy="62" r="24" fill="#4a342c" opacity=".0"/>' +
      '<path d="M0 230 Q80 170 170 214 T340 190 T500 214 V330 H0Z" fill="#2c211d" opacity=".55"/><path d="M0 262 Q110 214 230 250 T420 236 T500 252 V330 H0Z" fill="#3a2a24"/><path d="M0 296 Q120 262 250 290 T500 280 V330 H0Z" fill="#241a17"/>' +
      '<path class="hp" d="M70 306 C120 280 150 292 190 270 S270 250 300 226 S360 186 392 150" fill="none" stroke="#ffd58a" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>' +
      '<g fill="#ffd58a"><circle cx="70" cy="306" r="7"/><circle cx="190" cy="270" r="7"/><circle cx="300" cy="226" r="7"/><circle cx="392" cy="150" r="9"/></g><g fill="#fff"><circle cx="70" cy="306" r="3"/><circle cx="190" cy="270" r="3"/><circle cx="300" cy="226" r="3"/></g>' +
      '<path d="M392 150V112" stroke="#ffd58a" stroke-width="3"/><path class="flg" d="M392 112l34 10-34 12z" fill="#eba53f"/><g fill="#ffd58a" opacity=".8" font-family="Tajawal" font-weight="900" font-size="15"><text class="fl2" x="120" y="150">π</text><text class="fl2" x="230" y="120" style="animation-delay:-2s">⚛</text><text class="fl2" x="60" y="210" style="animation-delay:-3s">ع</text><text class="fl2" x="320" y="170" style="animation-delay:-1s">A</text></g></svg>';
    var mess = '<svg viewBox="0 0 200 120" class="mini" aria-hidden="true"><rect width="200" height="120" rx="16" fill="#e9dcc6"/><g stroke="#43302a" stroke-width="1.6" fill="#fffaf0"><rect x="24" y="22" width="62" height="78" rx="4" transform="rotate(-14 55 60)"/><rect x="68" y="14" width="62" height="78" rx="4" transform="rotate(9 100 52)"/><rect x="108" y="30" width="62" height="78" rx="4" transform="rotate(-5 140 70)"/></g><g stroke="#c0503a" stroke-width="2" fill="none"><path d="M40 50q10-8 20 0t20 0"/><path d="M82 40q10-8 20 0"/><path d="M124 62q10-8 20 0t14 0"/></g><text x="150" y="30" font-size="26" font-weight="900" fill="#c0503a" font-family="Tajawal">؟</text></svg>';
    var clean = '<svg viewBox="0 0 200 120" class="mini" aria-hidden="true"><rect width="200" height="120" rx="16" fill="#dcebe5"/><path d="M26 92 C60 92 70 50 104 56 S150 30 176 26" fill="none" stroke="#2f8573" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/><g fill="#2f8573"><circle cx="26" cy="92" r="8"/><circle cx="104" cy="56" r="8"/><circle cx="176" cy="26" r="10"/></g><g fill="#fff"><path d="M22 92l3 3 6-7" stroke="#fff" stroke-width="2" fill="none"/><path d="M100 56l3 3 6-7" stroke="#fff" stroke-width="2" fill="none"/></g><path d="M176 16v-8l12 4-12 4z" fill="#eba53f"/></svg>';
    html('<div class="wl2">' + hero +
      '<div class="wh"><div class="wlogo2" aria-label="ذاكر"><img src="/logo/emblem-96.png" alt="" width="60" height="60"><img src="/logo/name.svg" alt="ذاكر" width="92" height="40"></div><h1>الثانوية العامة مش لخبطة.<br>هي خطوات.</h1><p>بنرتّب لك أسئلة امتحانات السنين اللي فاتت، درس بعد درس، ومن السهل للصعب، وبنفكّرك بغلطاتك في وقتها.</p><button class="pbtn" id="st">ابدأ أول خطوة</button><button class="pbtn ghost" id="vw" style="margin-top:10px">🎙️ جدولي بالصوت</button><button class="skip" id="lg">عندي حساب، ادخل</button></div>' +
      '<div class="ws rv"><div class="wk">جرّب بنفسك</div><div class="wk2">سؤال من الامتحانات، دلوقتي</div><div id="dq" class="dq">...</div></div>' +
      '<div class="ws rv"><div class="wk">قبل</div><div class="wk2">الليلة اللي فاتت</div><div class="wcmp"><div>' + mess + '<b>أسئلة امتحانات حقيقية بالسنة والدرس</b><small>وتدريب AI منفصل ومكتوب عليه.</small></div><div>' + clean + '<b>درس واحد النهاردة</b><small>وبعده اللي بعده. ده كل اللي مطلوب.</small></div></div></div>' +
      '<div class="ws rv"><div class="wk">إزاي بتشتغل</div><div class="wk2">أربع حاجات بس</div><div class="tl">' +
        [['١', 'مسار واحد مرتب', 'كل مادة باب وراء باب، ودرس وراء درس. شاشة واحدة في كل مرة.'], ['٢', 'سهل ثم أصعب', 'بتبدأ بالفهم، بعدين التطبيق، وآخر حاجة أسئلة الامتحان.'], ['٣', 'الغلطة بترجع لك', 'بعد يوم، وبعد ٣ أيام، وبعد ٧. لحد ما تثبت في دماغك.'], ['٤', 'خطة وامتحان بتوقيت', 'قول امتى امتحانك، وإحنا نقسم الدروس على الأيام ونوريك بتتحسن ولا لأ.']].map(function (x) { return '<div class="tli"><span>' + x[0] + '</span><div><b>' + x[1] + '</b><small>' + x[2] + '</small></div></div>'; }).join('') + '</div></div>' +
      '<div class="ws rv"><div class="lstat"><div><b id="wc">…</b><small>مواد</small></div><div><b>+' + ar(1000) + '</b><small>سؤال مرتب بالدرس</small></div><div><b>مجانًا</b><small>من غير كارت</small></div></div><div class="fine">الإجابات اللي ملهاش مفتاح رسمي عليها علامة واضحة: "إجابة بالذكاء الاصطناعي". مفيش حاجة بتتخبى.</div></div>' +
      '<div class="ws rv wend"><div class="wk2" style="font-size:26px">النهاردة هو أحسن يوم تبدأ فيه</div><button class="pbtn" id="st2">ابدأ أول خطوة</button><div class="fine">الدخول بحساب جوجل بيحفظ تقدمك على أي موبايل.</div></div></div><div class="stickycta" id="sc"><button class="pbtn" id="st3">جرّب سؤال دلوقتي</button></div>');
    (function () { var sc = root.querySelector('#sc'), hb = root.querySelector('#st'), d = root.querySelector('#dq'); if (!sc || !hb) return; sc.classList.add('show');
      root.querySelector('#st3').onclick = function () { if (d) d.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
      if ('IntersectionObserver' in window) { var vis = { a: true, b: false }, upd = function () { sc.classList.toggle('show', !vis.a && !vis.b); }; new IntersectionObserver(function (e) { vis.a = e[0].isIntersecting; upd(); }).observe(hb); if (d) new IntersectionObserver(function (e) { vis.b = e[0].isIntersecting; upd(); }).observe(d); } })();
    liveSubjects().then(function (L) { var el = root.querySelector('#wc'); if (el) el.textContent = ar(L.length); });
    var go = function () { try { localStorage.setItem('mh_seen', '1'); } catch (e) {} nav(''); };
    root.querySelector('#vw').onclick = function () { try { localStorage.setItem('mh_seen', '1'); } catch (e) {} nav('voice'); }; root.querySelector('#st').onclick = go; root.querySelector('#st2').onclick = go;
    root.querySelector('#lg').onclick = function () { try { localStorage.setItem('mh_seen', '1'); } catch (e) {} if (PREV) { toastL('الدخول بجوجل بيشتغل على الموقع الأساسي'); } else if (window.openAuth) window.openAuth(); };
    // scroll reveal
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .15 }); root.querySelectorAll('.rv').forEach(function (n) { io.observe(n); }); } else root.querySelectorAll('.rv').forEach(function (n) { n.classList.add('in'); });
    // live demo question
    lessons('فيزياء').then(function (L) { return questions('فيزياء', L[0].lesson); }).then(function (Q) { Q = Q.filter(function (q) { return q.answer !== '?' && !/الشكل|الرسم|المخطط|الصورة/.test(q.body || ''); });
      var pool = Q.filter(function (q) { var t = (q.body || '') + KEYS.map(function (k) { return q[k] || ''; }).join(''); return t.length < 170 && q.answer && !(q.figure || (q.figures && q.figures.length)); });
      var q = pool[3] || pool[0] || Q[0], box = root.querySelector('#dq'); if (!box || !q) return;
      var h = '<div class="dqb">' + iso(q.body) + '</div>';
      KEYS.forEach(function (k, i) { if (q[k]) h += '<button class="pc" data-k="' + k + '"><span class="lt">' + LET[i] + '</span><span>' + iso(q[k]) + '</span></button>'; });
      h += '<div class="dqf" id="dqf"></div>'; box.innerHTML = h; typeset(box);
      box.querySelectorAll('.pc').forEach(function (b) { b.onclick = function () {
        if (box.dataset.d) return; box.dataset.d = '1'; var ok = b.getAttribute('data-k') === q.answer;
        box.querySelectorAll('.pc').forEach(function (x) { x.classList.add('dim'); if (x.getAttribute('data-k') === q.answer) { x.classList.remove('dim'); x.classList.add('ok'); } });
        if (!ok) { b.classList.remove('dim'); b.classList.add('bad'); }
        root.querySelector('#dqf').innerHTML = (ok ? '✓ صح. كده بتبدأ.' : '✗ غلط، وعادي جدًا. هنا الغلطة ببلاش وبترجع لك بعد يوم.') + (q.explanation ? '<div class="idea"><b>💡 الفكرة:</b> ' + iso(q.explanation) + '</div>' : '');
        typeset(root.querySelector('#dqf'));
      }; });
    }).catch(function () { var b = root.querySelector('#dq'); if (b) b.parentNode.style.display = 'none'; });
  }
  function vAuth() {
    html('<div class="land auth"><svg class="scn lscn" viewBox="0 0 500 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="500" height="150" fill="#43302a"/><circle cx="250" cy="150" r="150" fill="#eba53f" opacity=".16"/><circle cx="250" cy="62" r="34" fill="#f6efe3"/><circle cx="250" cy="62" r="17" fill="#eba53f"/><path d="M0 128 Q90 98 190 118 T360 110 T500 124 V150 H0Z" fill="#fff" opacity=".1"/></svg>' +
      '<div class="big">أهلاً في ذاكر</div><div class="sub">سجّل أو ادخل بحسابك عشان تقدمك يتحفظ، وتكمّل من أي موبايل.</div>' +
      '<div id="agbtn" class="agb"></div><div id="agm"></div>' +
      '<div class="emf"><div class="or">أو بالإيميل</div><input id="em" type="email" inputmode="email" autocomplete="email" placeholder="الإيميل" dir="ltr"><input id="pw" type="password" autocomplete="current-password" placeholder="الباسورد (٨ حروف على الأقل)" dir="ltr"><input id="nm" type="text" autocomplete="name" placeholder="اسمك (للحساب الجديد)" style="display:none"><button class="pbtn" id="emgo" type="button">ادخل</button><button class="skip" id="emsw" type="button">معييش حساب، سجّل جديد</button><div class="fine" id="emmsg"></div></div>' +
      '<button class="skip" id="sk">كمّل كضيف دلوقتي</button><div class="fine">الحساب بجوجل أو بالإيميل والباسورد.</div></div>');
    var go = function () { try { localStorage.setItem('mh_seen', '1'); } catch (e) {} nav(''); };
    root.querySelector('#sk').onclick = function () { try { localStorage.setItem('mh_guest', '1'); } catch (e) {} go(); };
    window.addEventListener('mah-signed-in', function once() { window.removeEventListener('mah-signed-in', once); if ((location.hash || '').indexOf('auth') > -1) go(); });
    (function () {
      var reg = false, em = root.querySelector('#em'), pw = root.querySelector('#pw'), nm = root.querySelector('#nm'), go2 = root.querySelector('#emgo'), sw = root.querySelector('#emsw'), msg = root.querySelector('#emmsg');
      var wv = /; wv\)|\bwv\b/.test(navigator.userAgent) || /ZakerApp/i.test(navigator.userAgent);
      if (wv) { var gb = root.querySelector('#agbtn'); if (gb) gb.style.display = 'none'; }
      sw.onclick = function () { reg = !reg; nm.style.display = reg ? '' : 'none'; go2.textContent = reg ? 'سجّل حساب جديد' : 'ادخل'; sw.textContent = reg ? 'عندي حساب، ادخل' : 'معييش حساب، سجّل جديد'; pw.autocomplete = reg ? 'new-password' : 'current-password'; msg.textContent = ''; };
      go2.onclick = function () {
        var e = em.value.trim(), p = pw.value;
        if (!e || !p) { msg.textContent = 'اكتب الإيميل والباسورد'; return; }
        go2.disabled = true; msg.textContent = 'ثواني...';
        var gid = ''; try { gid = localStorage.getItem('mahattat.guestId') || ''; } catch (x) {}
        fetch('/api/auth/' + (reg ? 'register' : 'login'), { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e, password: p, name: reg ? nm.value.trim() : undefined, guestId: gid || undefined }) })
          .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
          .then(function (x) {
            go2.disabled = false;
            if (x.ok && x.d.user) { try { localStorage.setItem('mh_user', '1'); localStorage.setItem('mh_seen', '1'); } catch (y) {} msg.textContent = 'تمام، أهلاً بيك'; location.hash = '#/learn'; setTimeout(function () { location.reload(); }, 300); }
            else msg.textContent = (x.d && x.d.message) || 'الدخول مكمّلش، اتأكد من الإيميل والباسورد';
          }).catch(function () { go2.disabled = false; msg.textContent = 'النت قطع، جرّب تاني'; });
      };
    })();
    var box = root.querySelector('#agbtn');
    if (PREV) { box.innerHTML = '<button class="gfake" type="button"><span class="gl">G</span>متابعة بحساب جوجل</button>'; root.querySelector('#agm').innerHTML = '<div class="fine">(معاينة: الزرار بيشتغل بعد النزول على الموقع الأساسي)</div>'; return; }
    var tries = 0, t = setInterval(function () {
      tries++;
      if (window.google && google.accounts && google.accounts.id && document.getElementById('agbtn')) {
        clearInterval(t);
        try { google.accounts.id.renderButton(document.getElementById('agbtn'), { theme: 'filled_black', shape: 'pill', size: 'large', width: 280, text: 'continue_with', locale: 'ar' }); } catch (e) {}
      } else if (tries > 25) { clearInterval(t); var m = root.querySelector('#agm'); if (m) m.innerHTML = '<div class="fine">الدخول مش جاهز دلوقتي. كمّل كضيف وجرّب بعدين.</div>'; }
    }, 400);
  }
  window.addEventListener('mah-signed-in', function () { try { localStorage.setItem('mh_user', '1'); } catch (e) {} });
  if ('serviceWorker' in navigator && !PREV) { window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); }); }
  else if ('serviceWorker' in navigator) { window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); }); }

  var MYV = (function () { var t = document.querySelector('script[src*="learn.js"]'); var m = t && /v=(\d+)/.exec(t.getAttribute('src')); return m ? m[1] : ''; })();
  function freshCheck() {
    fetch('/index.html', { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
      var m = /learn\.js\?v=(\d+)/.exec(t);
      if (m && MYV && m[1] !== MYV && !sessionStorage.getItem('mahv' + m[1])) { sessionStorage.setItem('mahv' + m[1], '1'); location.reload(); }
    }).catch(function () {});
  }
  function init() {
    root = document.getElementById('s-learn');
    try { new MutationObserver(function () { svgify(root); }).observe(root, { childList: true, subtree: true }); } catch (e) {}
    var h0 = location.hash || ''; if (h0 && !/^#\/learn/.test(h0) && !/[#&?]id=/.test(h0)) { location.hash = '#/learn'; }
    freshCheck(); document.addEventListener('visibilitychange', function () { if (!document.hidden) freshCheck(); });
    if (!root) return;
    css();
    var m = document.querySelector('.topbar .iconbtn'); if (m) { m.onclick = function () { nav('progress'); }; m.title = 'تقدمي'; m.setAttribute('aria-label', 'تقدمي'); m.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#16161d" stroke-width="2.2" stroke-linecap="round"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>'; }
    window.addEventListener('hashchange', function () { setTimeout(show, 0); });
    curP.then(function () { setTimeout(show, 0); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
