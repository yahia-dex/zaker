(function () {
  'use strict';
  var API = '';
  var viewEpoch=0;
  var KEY = 'zk2.v1';
  var ZK_WAS_NEW = !!localStorage.getItem(KEY);
  var THEME_K = 'zk.theme.v1';
  function themeGet() { try { return localStorage.getItem(THEME_K) || 'auto'; } catch (e) { return 'auto'; } }
  function themeSet(v) { try { if (v === 'auto') localStorage.removeItem(THEME_K); else localStorage.setItem(THEME_K, v); } catch (e) {} themeApply(); }
  function themeApply() {
    var v = themeGet(), dark = v === 'dark' || (v === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  }
  try { if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (themeGet() === 'auto') themeApply(); }); } catch (e) {}
  /* the rail: one direction now, and it remembers whether it is folded */
  var NAVC_K = 'zk.navc';
  function navcGet() { try { return localStorage.getItem(NAVC_K) === '1'; } catch (e) { return false; } }
  function navcSet(v) { try { localStorage.setItem(NAVC_K, v ? '1' : '0'); } catch (e) {} }
  if (navcGet()) document.documentElement.setAttribute('data-navc', '1');
  var app = document.getElementById('app'), navEl = document.getElementById('nav');

  /* ---------- helpers ---------- */
  function ar(n) { return String(n == null ? '' : n); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function enc(s) { return encodeURIComponent(s); }

  /* ---------- digits + inline math ---------- */
  function ard(x) { return String(x == null ? '' : x); }
  function west(x) { return String(x == null ? '' : x).replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }).replace(/\u066b/g, '.').replace(/\u066c/g, ','); }
  function rdec(s) {
    return String(s == null ? '' : s).replace(/([\d\u0660-\u0669]+)[.\u066b]([\d\u0660-\u0669]{6,})/g, function (m, ip, fp) {
      var n = parseFloat(west(ip) + '.' + west(fp));
      if (!isFinite(n)) return m;
      return String(Math.round(n * 100) / 100);
    });
  }
  function westAll(root) {
    if (!root || !root.ownerDocument) return;
    var w = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      var p = n.parentNode; while (p && p !== root) { if (/^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION)$/.test(p.nodeName)) return NodeFilter.FILTER_REJECT; p = p.parentNode; }
      return /[\u0660-\u0669]/.test(n.nodeValue || '') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
    var ns = [], n; while ((n = w.nextNode())) ns.push(n);
    ns.forEach(function (t) { t.nodeValue = west(t.nodeValue); });
  }
  function cleanMath(root) {
    if (!root || !root.querySelectorAll) return;
    var mm = root.querySelectorAll('.katex-mathml');
    for (var i = 0; i < mm.length; i++) if (mm[i].parentNode) mm[i].parentNode.removeChild(mm[i]);
    var ks = root.querySelectorAll('.katex'), list = [];
    for (var j = 0; j < ks.length; j++) list.push(ks[j]);
    list.forEach(function (k) {
      if (!k.parentNode || (k.parentNode.classList && k.parentNode.classList.contains('miso'))) return;
      var w = document.createElement('span'); w.className = 'miso'; w.setAttribute('dir', 'ltr');
      k.parentNode.insertBefore(w, k); w.appendChild(k);
      var tw = document.createTreeWalker(k, NodeFilter.SHOW_TEXT, null), n;
      while ((n = tw.nextNode())) { if (/[\u0660-\u0669]/.test(n.nodeValue)) n.nodeValue = west(n.nodeValue); }
    });
  }
  function optHtml(raw) {
    var src = String(raw == null ? '' : raw);
    if (src.indexOf('$') >= 0) {
      return src.split(/(\$[^$]{1,160}\$)/).map(function (seg, i) {
        if (i % 2) return '<span class="miso" dir="ltr">' + esc(seg) + '</span>';
        return optPlain(seg);
      }).join('');
    }
    return optPlain(src);
  }
  function optPlain(src) {
    var t = rdec(esc(String(src == null ? '' : src))).replace(/&amp;#36;/g, '&#36;');
    t = t.replace(/_\{([^{}]{1,16})\}/g, '<sub>$1</sub>')
         .replace(/_([A-Za-z0-9\u0660-\u0669]{1,6})/g, '<sub>$1</sub>')
         .replace(/\^\{([^{}]{1,16})\}/g, '<sup>$1</sup>')
         .replace(/\^([A-Za-z0-9\u0660-\u0669]{1,6})/g, '<sup>$1</sup>');
    var parts = t.split(/(\s+)/), out = [], buf = [];
    function isMath(x) { return /[A-Za-z]/.test(x) || /<\/?su[bp]>/.test(x); }
    function isOp(x) { return /^[=+\-\u2212\u00d7\u00f7\/,.:;()\[\]\u00b7%\u2192\u2248\u2260]+$/.test(x); }
    function isNum(x) { return /^[0-9\u0660-\u0669.\u066b]+$/.test(x); }
    function flush() {
      if (!buf.length) return;
      out.push('<span class="math" dir="ltr">' + west(buf.join('')) + '</span>');
      buf = [];
    }
    parts.forEach(function (x) {
      if (!x) return;
      if (/^\s+$/.test(x)) { if (buf.length) buf.push(' '); else out.push(' '); return; }
      if (isMath(x) || isOp(x) || (buf.length && isNum(x))) buf.push(x);
      else { flush(); out.push(x); }
    });
    flush();
    return out.join('');
  }
  function a11y(root) {
    if (!root || !root.querySelectorAll) return;
    var opts = root.querySelectorAll('.opts');
    for (var i = 0; i < opts.length; i++) { opts[i].setAttribute('role', 'radiogroup'); opts[i].setAttribute('aria-label', 'الاختيارات'); }
    var bs = root.querySelectorAll('.op');
    for (var j = 0; j < bs.length; j++) {
      var b = bs[j], bub = b.querySelector('.bub');
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', b.classList.contains('sel') ? 'true' : 'false');
      if (bub && bub.textContent) b.setAttribute('aria-label', 'الإجابة ' + bub.textContent);
    }
    var xs = root.querySelectorAll('.x');
    for (var k = 0; k < xs.length; k++) if (!xs[k].getAttribute('aria-label')) xs[k].setAttribute('aria-label', 'إغلاق');
    var bks = root.querySelectorAll('.bk,.bk2');
    for (var l = 0; l < bks.length; l++) if (!bks[l].getAttribute('aria-label')) bks[l].setAttribute('aria-label', 'رجوع');
    var ck = root.querySelector('#ck');
    if (ck && !ck.getAttribute('aria-label')) ck.setAttribute('aria-label', 'تحقق من الإجابة');
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function dkey(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var UNIT_RE = /\d+(?:[.,]\d+)?\s?(?:keV|MeV|GeV|eV|kV|mV|Wb|\u03a9|\u03bcF|\u03bcC|mA|kHz|MHz|Hz|kW|kJ|\u00b0C|m\/s|cm|mm|nm|ms|kg|mol|rad|dB|V|A|T|W|J|N|C|F|H|s|m|g|K)\b/g;
  function brfix(t) { return String(t == null ? '' : t).replace(/<br\s*\/?\s*>/gi, '\n'); }
  function iso2(t) { return iso(esc(brfix(t))).replace(/\n/g, '<br>'); }
  function md(t) {
    var s = esc(brfix(t == null ? '' : t));
    s = s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/__([^_]+)__/g, '<b>$1</b>');
    s = s.replace(/`([^`]+)`/g, '$1').replace(/\*\*/g, '').replace(/__/g, '');
    s = s.replace(/(^|\n)\s*[-*\u2022]\s+/g, '$1\u2022 ');
    s = s.replace(/(^|\n)#{1,6}\s*/g, '$1');
    return iso(s).replace(/\n/g, '<br>');
  }
  var RATIO_RE = /[0-9\u0660-\u0669]+(?:[.,\u066b][0-9\u0660-\u0669]+)?(?:\s*[:\uff1a]\s*[0-9\u0660-\u0669]+(?:[.,\u066b][0-9\u0660-\u0669]+)?)+/g;
  function iso(html) { return String(html || '').split('$').map(function (seg, i) { return i % 2 ? seg : rdec(seg.replace(RATIO_RE, function (m) { return '<span class="ltr">' + m + '</span>'; }).replace(UNIT_RE, function (m) { return '<span class="ltr">' + m + '</span>'; })); }).join('$'); }
  function fixT(t) { return t == null ? t : String(t).replace(/\u0627([\u0623\u0625\u0622])\u0644/g, '\u0627\u0644$1').replace(/\\+(["'])/g, '$1').replace(/(\w)"(t|s|re|ll|ve|d|m)\b/g, "$1'$2"); }
  function jget(u) { return fetch(API + u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function jgetR(u, n) {
    n = n || 3;
    return jget(u).then(function (d) { if (d && d.error === 'db') throw new Error('db'); return d; }).catch(function (e) {
      if (n <= 1) throw e;
      return new Promise(function (res) { setTimeout(res, 500); }).then(function () { return jgetR(u, n - 1); });
    });
  }

  function isFigPath(p) { return /^(https?:\/\/|\/|figures\/)[^\s]*\.(png|jpe?g|webp|gif|svg)$/i.test(String(p || '').trim()); }
  function figParse(q) {
    var paths = [], caps = [], seen = {}, i;
    try { var a = JSON.parse(q.figs || '[]'); if (Array.isArray(a)) { for (i = 0; i < a.length; i++) { var x = String(a[i] || '').trim(); if (x && !seen[x]) { seen[x] = 1; paths.push(x); } } } } catch (e) {}
    var b = String(q.body || ''), re = /\[صورة:\s*([^\]]+)\]/g, m;
    while ((m = re.exec(b)) !== null) {
      var v = String(m[1] || '').trim(); if (!v) continue;
      if (isFigPath(v)) { if (!seen[v]) { seen[v] = 1; paths.push(v); } } else { caps.push(v); }
    }
    return { paths: paths, caps: caps };
  }
  function figMiss(el) { try { el.style.display = 'none'; var b = el.parentNode; if (b && !b.querySelector('.figmiss')) { var d = document.createElement('div'); d.className = 'figmiss'; d.textContent = 'صورة السؤال مش متاحة دلوقتي'; b.appendChild(d); } } catch (e) {} }
  window.figMiss = figMiss;
  function figBlock(q) {
    var f = figParse(q), h = '', i;
    if (!f.paths.length && !f.caps.length) return '';
    h = '<figure class="figbox">';
    for (i = 0; i < f.paths.length; i++) h += '<img loading="lazy" src="' + esc(absFig(f.paths[i])) + '" alt="شكل السؤال" onerror="figMiss(this)">';
    for (i = 0; i < f.caps.length; i++) h += '<figcaption class="figcap">' + esc(f.caps[i]) + '</figcaption>';
    h += '</figure>';
    return h;
  }
  function qbParas(b) {
    var t = stripFigMarkers(b).replace(/([.:؟!])\s*(?=\(?[أبج]\))/g, '$1\n');
    var ps = t.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (ps.length < 2) return iso(t);
    return ps.map(function (x) { return '<p>' + iso(x) + '</p>'; }).join('');
  }
  function stripFigMarkers(b) { return String(b || '').replace(/\[صورة:\s*[^\]]+\]/g, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim(); }
  // The bank bodies carry an automatic "[شكل: ...]" / "[جدول: ...]" description of the
  // figure next to the figure itself. When the real image is on screen the description
  // only repeats it, so it is dropped from the question text.
  function figDescStrip(b) {
    var pairs = { '[': ']', '(': ')', '{': '}' };
    var kw = /^(?:ال)?(?:أشكال|شكلان|شكلين|شكل|رسوم|رسمان|رسم|جداول|جدولان|جدول|مخططات|مخططان|مخطط)(?=$|[\s:：،\-])/;
    var s = String(b || ''), out = '', i = 0, n = s.length;
    while (i < n) {
      var ch = s.charAt(i), close = pairs[ch];
      if (close) {
        var depth = 0, j = i, end = -1;
        for (; j < n; j++) {
          if (s.charAt(j) === ch) depth++;
          else if (s.charAt(j) === close) { depth--; if (!depth) { end = j; break; } }
        }
        var inner = end > i ? s.slice(i + 1, end).replace(/^\s+/, '') : '';
        if (end > i && (kw.test(inner) || /^figure\s*$/i.test(inner))) {
          var pv = out.slice(-1), nx = s.charAt(end + 1);
          if (/[،.؟!:؛]/.test(nx)) out = out.replace(/[ \t]+$/, '');
          else if (pv && nx && !/\s/.test(pv) && !/\s/.test(nx)) out += ' ';
          i = end + 1; continue;
        }
      }
      out += ch; i++;
    }
    return out.replace(/^[ \t]+$/gm, '').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').replace(/^[\s،]+/, '').trim();
  }
  function hasFig(it) {
    if (!it) return false;
    if (it.image) return true;
    try { return figParse(it).paths.length > 0; } catch (e) { return false; }
  }
  function qBody(it) { var b = String((it && it.body) || ''); return hasFig(it) ? figDescStrip(b) : b; }
  function absFig(p) { return /^https?:/.test(p) ? p : API + p; }

  /* ---------- icons ---------- */
  var IC = {
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.2 8.2 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>',
    expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4H4v5M15 4h5v5M15 20h5v-5M9 20H4v-5"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7.5L21 11"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/></svg>',
    books: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="16" rx="1"/><path d="M16.5 6.5l4 1-3.4 12.6-4-1"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>',
    flame: '<svg viewBox="0 0 24 24"><path d="M12 2.5c.6 3.2 4.5 5.2 4.5 10.2A4.5 4.5 0 0 1 12 17.2a4.5 4.5 0 0 1-4.5-4.5c0-1.8.8-2.9 1.7-3.9.2 1.3.9 2 1.6 2.3C10.2 8.2 10.4 5 12 2.5z" fill="#d2452f"/><path d="M12 21.5a6.2 6.2 0 0 0 6.2-6.2c0-2.2-1-3.7-1.9-4.7.1 3.9-2.6 5.6-4.3 5.6s-3.7-1.2-3.9-3.6c-.9 1.1-2.3 2.6-2.3 4.7a6.2 6.2 0 0 0 6.2 4.2z" fill="#e8892a" opacity=".0"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
    crown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17.5 2.8 7.6l4.9 3.2L12 5l4.3 5.8 4.9-3.2L20 17.5z"/><path d="M4.4 20h15.2"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    lamp: '<svg viewBox="0 0 48 48"><path d="M24 4c1.4 5.6 8 9 8 16a8 8 0 0 1-16 0c0-3.6 2-5.4 3.6-7.4.4 2.4 1.6 3.8 3 4.2C21.6 12.6 21.4 8 24 4z" fill="#c8962a"/><path d="M7 31h34l-3 12H10z" fill="currentColor"/><path d="M12 31c0-3.5 5-6 12-6s12 2.5 12 6" fill="none" stroke="currentColor" stroke-width="3"/></svg>',
    person: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 20c.9-3.6 3.7-5.6 7.2-5.6s6.3 2 7.2 5.6"/></svg>',
    penOk: '<svg class="pen" viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16c3 2 5 5 7 8 3-8 8-15 15-20"/></svg>',
    penNo: '<svg class="pen" viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6c6 6 12 12 18 18"/><path d="M24 5C18 11 12 18 5 25"/></svg>'
  };
  var GL = {
    atom: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="5"><ellipse cx="50" cy="50" rx="42" ry="16"/><ellipse cx="50" cy="50" rx="42" ry="16" transform="rotate(60 50 50)"/><ellipse cx="50" cy="50" rx="42" ry="16" transform="rotate(120 50 50)"/><circle cx="50" cy="50" r="7" fill="currentColor"/></svg>',
    flask: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M38 14h24M42 14v26L16 84a6 6 0 0 0 5 9h58a6 6 0 0 0 5-9L58 40V14"/><path d="M28 66h44"/></svg>',
    leaf: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 82C14 40 40 14 86 14c0 46-26 72-62 66"/><path d="M18 82C34 58 52 42 70 30"/></svg>',
    rock: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M6 84L36 30l16 26 14-18 28 46z"/><path d="M6 84h88M22 72h26M56 72h26"/></svg>',
    book: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M50 28C42 22 32 20 16 20v50c16 0 26 2 34 8 8-6 18-8 34-8V20c-16 0-26 2-34 8z"/><path d="M50 28v50"/></svg>',
    col: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M10 34L50 12l40 22z"/><path d="M22 44v34M42 44v34M62 44v34M82 44v34M12 88h76"/></svg>',
    pen: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M64 12l24 24-42 42-28 8 8-28z"/><path d="M50 34l16 16"/><path d="M22 78l10 10"/></svg>',
    setsq: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M12 88h76L12 26z"/><path d="M28 76h26"/><path d="M60 76l8-12"/></svg>',
    curve: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 12v76h76"/><path d="M24 74c16 0 18-48 34-48s14 32 26 32"/><circle cx="58" cy="26" r="6" fill="currentColor" stroke="none"/></svg>',
    globe: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"><circle cx="50" cy="50" r="36"/><path d="M14 50h72"/><path d="M50 14c11 11 17 23 17 36s-6 25-17 36c-11-11-17-23-17-36s6-25 17-36z"/></svg>',
    chart: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 12v76h76"/><path d="M32 76V50M52 76V30M72 76V58"/></svg>',
    flagFr: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"><rect x="16" y="26" width="68" height="48" rx="8"/><path d="M39 26v48M61 26v48"/></svg>',
    flagDe: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"><rect x="16" y="26" width="68" height="48" rx="8"/><path d="M16 42h68M16 58h68"/></svg>',
    flagIt: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"><rect x="16" y="26" width="68" height="48" rx="8"/><path d="M39 26v48M61 26v48"/><rect x="39" y="26" width="22" height="48" fill="currentColor" stroke="none" opacity=".85"/></svg>',
    flagEs: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"><rect x="16" y="26" width="68" height="48" rx="8"/><path d="M16 44h68M16 56h68"/><circle cx="32" cy="50" r="6" fill="currentColor" stroke="none"/></svg>',
    brain: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"><path d="M46 16c-9 0-16 6-16 14-9 2-14 8-14 16 0 6 3 11 8 14-1 9 6 16 15 16 4 0 7-1 10-3V16z"/><path d="M58 16c9 0 16 6 16 14 9 2 14 8 14 16 0 6-3 11-8 14 1 9-6 16-15 16-4 0-7-1-10-3V16z"/></svg>',
    thought: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M36 58a14 14 0 0 1-2-27 17 17 0 0 1 31-6 14 14 0 0 1 3 27"/><path d="M34 58h30"/><circle cx="30" cy="74" r="5"/><circle cx="22" cy="88" r="3.5"/></svg>',
    lang: null
  };
  function gl(g) {
    if (GL[g]) return GL[g];
    if (g && g.indexOf('lang:') === 0) return langIcon(g.slice(5));
    if (g && g.indexOf('em:') === 0) return langIcon(g.slice(3));
    return GL.atom;
  }
  var SUBJECTS = [
    { n: 'فيزياء', c: '#1f7a6a', g: 'atom' }, { n: 'كيمياء', c: '#c45a34', g: 'flask' },
    { n: 'أحياء', c: '#76903f', g: 'leaf' }, { n: 'جيولوجيا', c: '#5d6f9e', g: 'rock' },
    { n: 'إنجليزي', c: '#97693c', g: 'book' }, { n: 'تاريخ', c: '#a5574a', g: 'col' },
    { n: 'عربي', c: '#b0840f', g: 'pen' },
    { n: 'الرياضيات التطبيقية', c: '#7a6aa8', g: 'setsq' },
    { n: 'الرياضيات البحتة', c: '#8a6a9a', g: 'curve' },
    { n: 'جغرافيا', c: '#3f7fa0', g: 'globe' },
    { n: 'إحصاء', c: '#a2703f', g: 'chart' },
    { n: 'فرنساوي', c: '#9a5a72', g: 'flagFr' },
    { n: 'علم النفس والاجتماع', c: '#7f8f4f', g: 'brain' },
    { n: 'الفلسفة والمنطق', c: '#9a7f4f', g: 'thought' },
    { n: 'ألماني', c: '#5b6f8a', g: 'flagDe' },
    { n: 'إيطالي', c: '#6f8a5b', g: 'flagIt' },
    { n: 'إسباني', c: '#a8643f', g: 'flagEs' },
    { n: 'التربية الدينية الإسلامية', c: '#4f7a5e', g: 'book' },
    { n: 'التربية الدينية المسيحية', c: '#6a5a8a', g: 'book' },
    { n: 'الاقتصاد', c: '#3f6a7a', g: 'chart' },
    { n: 'التربية الوطنية', c: '#7a5a4a', g: 'col' }
  ];
  function sub(n) { return SUBJECTS.filter(function (s) { return s.n === n; })[0] || SUBJECTS[0]; }
  var SCI = ['فيزياء', 'كيمياء', 'أحياء', 'جيولوجيا', 'الرياضيات التطبيقية', 'الرياضيات البحتة', 'إحصاء'];
  function icColor(n) { return SCI.indexOf(n) >= 0 ? 'var(--nile)' : 'var(--gold)'; }
  var MCOL = ['#e3d5ad', '#9fc3b6', '#3f8f87', '#0e4a5a'], MNAME = ['لسه', 'بدأت', 'فاهم', 'متمكّن', 'مُتقن'];
  var TIERS = [{ k: 1, n: 'فهم', d: 'سؤال مباشر' }, { k: 2, n: 'تطبيق', d: 'خطوتين أو تلاتة' }, { k: 3, n: 'امتحان', d: 'الصعب' }];
  var KEYS = ['a', 'b', 'c', 'd'], LET = ['أ', 'ب', 'ج', 'د'];

  /* ---------- state ---------- */
  var S = (function () { var s; try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { s = {}; } s.q = s.q || {}; s.days = s.days || {}; s.goal = s.goal || 10; s.src = s.src || 'real'; s.tier = s.tier || 2; s.track = s.track || ''; return s; })();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} try { if (S.user) syncPush(); } catch (e) {} try { rmSyncNative(); } catch (e) {} }
  function streak() { var n = 0, d = new Date(); if (!S.days[dkey(d)]) d.setDate(d.getDate() - 1); while (S.days[dkey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
  function todayN() { return S.days[dkey()] || 0; }

  /* ---------- content cleaning (same rules as the main site) ---------- */
  function badQ(q) {
    var ch = KEYS.map(function (k) { return String(q[k] == null ? '' : q[k]).trim(); }), lo = 0;
    ch.forEach(function (c) { if (/^[\u0621-\u064A]{1}\s*[.)]?$/.test(c) || /^[A-Da-d]$/.test(c)) lo++; });
    if (lo >= 3) return true;
    var b = String(q.body || ''), figs = 0; try { figs = JSON.parse(q.figs || '[]').length; } catch (e) {}
    if (/(\u0627\u0646\u0638\u0631|\u0631\u0627\u062c\u0639)\s*(\u0633|\u0627\u0644\u0633\u0624\u0627\u0644)\s*\d+/.test(b)) return true;
    if (!figs && /(\u0627\u0644\u0634\u0643\u0644|\u0627\u0644\u0631\u0633\u0645|\u0627\u0644\u0645\u062e\u0637\u0637|\u0627\u0644\u0635\u0648\u0631\u0629)\s*(\u0627\u0644\u0645\u0642\u0627\u0628\u0644|\u0627\u0644\u0645\u0648\u0636\u062d|\u0627\u0644\u062a\u0627\u0644\u064a|\u0627\u0644\u0622\u062a\u064a)/.test(b)) return true;
    return false;
  }
  function cleanQs(A, allowUnknown) { return (A || []).filter(function (q) { if (!q) return false; ['body', 'a', 'b', 'c', 'd', 'explanation'].forEach(function (k) { if (q[k] != null) q[k] = fixT(q[k]); }); q._nokey = !(q.answer && q.answer !== '?' && q[q.answer]); return true; }); }
  function difficulty(q) {
    var t = (q.body || '') + ' ' + KEYS.map(function (k) { return q[k] || ''; }).join(' '), figs = 0; try { figs = JSON.parse(q.figs || '[]').length; } catch (e) {}
    var nums = (t.match(/\d+(?:[.,]\d+)?/g) || []).length, ex = (q.explanation || '').length, eq = ((q.explanation || '').match(/=/g) || []).length;
    return (figs ? 2 : 0) + Math.min(nums, 8) * 0.35 + Math.min(ex, 500) / 140 + Math.min(eq, 6) * 0.4 + Math.min((q.body || '').length, 300) / 150;
  }

  /* ---------- data ---------- */
  var CUR = null, MAPX = null, curP = null, D = {}, LC = {};
  function loadCur() { if (!curP) curP = Promise.all([jget('/curriculum.json').catch(function () { return {}; }), jget('/lessonmap2.json').catch(function () { return {}; })]).then(function (r) { CUR = r[0]; MAPX = r[1]; }); return curP; }
  function lessonCounts(sn) { if (LC[sn]) return LC[sn]; return LC[sn] = jget('/api/lessons?subject=' + enc(sn)).then(function (d) { return d.lessons || []; }).catch(function () { return []; }); }
  function totals(sn) { return lessonCounts(sn).then(function (L) { var r = 0, a = 0; L.forEach(function (x) { r += (x.real || 0) + (x.na || 0); a += x.ai || 0; }); return { real: r, ai: a }; }); }
  function keyOf(sn, q) { var m = MAPX[q.id]; return m ? (m.l || 'g' + m.c) : 'g*'; }
  function loadSubject(sn, raw) {
    var cacheKey = (raw ? 'raw:' : '') + sn;
    if (D[cacheKey]) return D[cacheKey];
    var real = Promise.all([loadCur(), lessonCounts(sn)]).then(function (r) {
      return Promise.all(r[1].map(function (l) { return jget('/api/questions?subject=' + enc(sn) + '&lesson=' + enc(l.lesson)).then(function (d) { return d.questions || d; }).catch(function () { return []; }); }));
    }).then(function (all) {
      var seen = {}, A = cleanQs([].concat.apply([], all), raw).filter(function (q) { if (seen[q.id]) return false; seen[q.id] = 1; return true; });
      A.forEach(function (q) { q._d = difficulty(q); q._s = sn; });
      return A;
    });
    var tmo = new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, 15000); });
    return D[cacheKey] = Promise.race([real, tmo]);
  }
  function nodesOf(sn, A, src) {
    var C = CUR[sn] || [], by = {};
    A.filter(function (q) { return src === 'ai' ? q.src === 'ai' : true; }).forEach(function (q) { var k = keyOf(sn, q); (by[k] = by[k] || []).push(q); });
    var out = [];
    function dispT(x) { return String(x == null ? '' : x).replace(/الكهربي(?!ة)/g, 'الكهربائي'); }
  function mk(k, title, ci) {
    title = dispT(title);
      var Q = (by[k] || []).sort(function (a, b) { return a._d - b._d; }), n = Q.length;
      if (!n) return;
      Q.forEach(function (q, i) { q._t = n < 3 ? 1 : (i < n / 3 ? 1 : (i < 2 * n / 3 ? 2 : 3)); });
      out.push({ key: k, title: title, ci: ci, qs: Q });
    }
    C.forEach(function (ch, ci) { var start = out.length; ch.lessons.forEach(function (l) { mk(l.id, l.t, ci); }); mk('g' + ci, 'أسئلة عامة في الباب', ci); out.forEach(function (n) { if (n.ci === ci) n.chap = ch.t; }); });
    mk('g*', 'أسئلة عامة في المادة', -1); out.forEach(function (n) { if (n.ci < 0) n.chap = 'عام'; });
    return out;
  }

  function bucketNodes(sn, A) {
    var by = {}, order = [];
    A.forEach(function (q) { var k = String(q.lesson || 'عام'); if (!by[k]) { by[k] = []; order.push(k); } by[k].push(q); });
    return order.map(function (k, i) {
      var Q = by[k].sort(function (a, b) { return a._d - b._d; }), n = Q.length;
      Q.forEach(function (q, j) { q._t = n < 3 ? 1 : (j < n / 3 ? 1 : (j < 2 * n / 3 ? 2 : 3)); });
      return { key: 'b:' + k, title: k, ci: i, chap: '', qs: Q };
    });
  }
  function nodesFor(sn, A) {
    var out = nodesOf(sn, A, 'all'), tot = A.length, got = 0;
    out.forEach(function (n) { if (n.key !== 'g*') got += n.qs.length; });
    if (!out.length) return bucketNodes(sn, A);
    return out;
  }
  function stat(qs) {
    var done = 0, ok = 0; qs.forEach(function (q) { var r = S.q[q.id]; if (r) { done++; if (r.ok) ok++; } });
    var n = qs.length, p = n ? ok / n : 0, lv = !done ? 0 : p >= .85 ? 4 : p >= .55 ? 3 : p >= .25 ? 2 : 1;
    return { n: n, done: done, ok: ok, p: Math.round(p * 100), lv: lv };
  }

  /* ---------- katex ---------- */
  var kx = null;
  function loadScript(u) { return new Promise(function (res) { var s = document.createElement('script'); s.src = u; s.onload = res; s.onerror = res; document.head.appendChild(s); }); }

  /* ---------- exponents / charges -> real <sup> (display only) ---------- */
  var SUPRE = /([\w.\u0660-\u0669]+|\([^()\s]{1,20}\))?\^\s*(\{[^{}]{1,14}\}|[-+\u2212]?[0-9\u0660-\u0669]{1,3}(?![0-9\u0660-\u0669])|[-+\u2212]?[A-Za-z](?![A-Za-z]))|([A-Z][a-z]?)([2-4])([+\-\u2212])(?![\w+\-])|(^|[\s(/\u00D7\d])((?:m\/s|[cmdk]?m|s))([23])(?![\w.\u0660-\u0669])/g;
  function supify(root) {
    if (!root || !root.ownerDocument) return;
    var w = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      var t = n.nodeValue; if (!t || (t.indexOf('^') < 0 && !/[A-Z][a-z]?[2-4][+\-\u2212]|(^|[\s(/\u00D7\d])(?:[cmdk]?m|s)[23]/.test(t))) return NodeFilter.FILTER_REJECT;
      var p = n.parentNode; while (p && p !== root) { if (/^(SCRIPT|STYLE|SUP|TEXTAREA|INPUT)$/.test(p.nodeName) || (p.classList && (p.classList.contains('katex') || p.classList.contains('nosup')))) return NodeFilter.FILTER_REJECT; p = p.parentNode; }
      return NodeFilter.FILTER_ACCEPT; } });
    var nodes = [], n; while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (tn) {
      var t = tn.nodeValue; if (t.indexOf('$') >= 0) return;
      SUPRE.lastIndex = 0; var m, last = 0, frag = document.createDocumentFragment(), hit = false;
      var unit = function (base, x) { var u = document.createElement('span'); u.className = 'ux'; u.appendChild(document.createTextNode(base)); var e = document.createElement('sup'); e.textContent = x.replace(/^\{|\}$/g, '').replace(/-/g, '\u2212'); u.appendChild(e); frag.appendChild(u); };
      while ((m = SUPRE.exec(t))) {
        hit = true;
        if (m[2] != null) { frag.appendChild(document.createTextNode(t.slice(last, m.index))); unit(m[1] || '', m[2]); last = m.index + m[0].length; }
        else if (m[3] != null) { frag.appendChild(document.createTextNode(t.slice(last, m.index))); unit(m[3], m[4] + m[5]); last = m.index + m[0].length; }
        else { frag.appendChild(document.createTextNode(t.slice(last, m.index) + m[6])); unit(m[7], m[8]); last = m.index + m[0].length; }
      }
      if (!hit) return; frag.appendChild(document.createTextNode(t.slice(last))); tn.parentNode.replaceChild(frag, tn);
    });
  }
  function texfix(root) {
    if (!root || !root.ownerDocument) return;
    var w = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      var p = n.parentNode; while (p && p !== root) { if (/^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(p.nodeName) || (p.classList && p.classList.contains('katex'))) return NodeFilter.FILTER_REJECT; p = p.parentNode; }
      return /\\[a-zA-Z]{2,}/.test(n.nodeValue || '') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
    var ns = [], n; while ((n = w.nextNode())) ns.push(n);
    var CMD = /\\[a-zA-Z]{2,}(?:\s*\{[^{}]*\}){0,2}(?:\s*[\^_]\{[^}]*\})?/g;
    ns.forEach(function (t) {
      var s = t.nodeValue;
      var segs = s.split('$'), out = document.createDocumentFragment(), changed = false;
      segs.forEach(function (seg, idx) {
        if (idx % 2 === 1) { out.appendChild(document.createTextNode('$' + seg + '$')); return; }
        CMD.lastIndex = 0; var m, last = 0, hit = false;
        while ((m = CMD.exec(seg)) !== null) {
          hit = true;
          if (m.index > last) out.appendChild(document.createTextNode(seg.slice(last, m.index)));
          var sp = document.createElement('span'); sp.textContent = '$' + m[0] + '$'; out.appendChild(sp);
          last = m.index + m[0].length;
        }
        if (hit) changed = true;
        out.appendChild(document.createTextNode(seg.slice(last)));
      });
      if (!changed) return;
      t.parentNode.replaceChild(out, t);
    });
  }
  function typeset(el) {
    try { texfix(el); } catch (e) {}
    try { westAll(el); } catch (e) {}
    try { supify(el); } catch (e) {}
    if (!el || !/\$|\\\(/.test(el.textContent)) return;
    if (!kx) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = API + '/katex/katex.min.css'; document.head.appendChild(l); kx = loadScript(API + '/katex/katex.min.js').then(function () { return loadScript(API + '/katex/contrib/auto-render.min.js'); }); }
    kx.then(function () { if (window.renderMathInElement) try { window.renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }, { left: '\\(', right: '\\)', display: false }], throwOnError: false, output: 'html' }); } catch (e) {} cleanMath(el); });
  }

  /* ---------- shell ---------- */

  function cprReveal(el) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { el.classList.add('in'); return; }
    try {
      var io = new IntersectionObserver(function (es) {
        for (var i = 0; i < es.length; i++) if (es[i].isIntersecting) { el.classList.add('in'); io.disconnect(); }
      }, { threshold: 0.9 });
      io.observe(el);
    } catch (e) { el.classList.add('in'); }
  }
  function render(h, opt) { opt = opt || {}; app.innerHTML = '<div class="scr' + (opt.still ? ' still' : '') + '">' + h + '<div class="cpr"><span class="cprk">© 2026</span> <span class="sig">يحيى رضا</span><span class="cprk"> · جميع الحقوق محفوظة</span></div></div>'; document.body.classList.toggle('noNav', !!opt.noNav); document.body.classList.toggle('gate-full', h.indexOf('class="gate2"') !== -1); cprReveal(app.querySelector('.cpr')); navEl.hidden = !!opt.noNav; $$('#nav a, #navd a').forEach(function (a) { a.classList.toggle('on', a.dataset.t === opt.tab); }); navPaint(); window.scrollTo(0, 0); a11y(app); setTimeout(fitFoot, 0); var ac = $('#acc'); if (ac) ac.onclick = function () { go('#/account'); }; try { bindCrown(); } catch (e) {} typeset(app); }
  function go(h) { location.hash = h; }
  function toast(t) { var e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.appendChild(e); setTimeout(function () { e.remove(); }, 2200); }
  function isIOS() { var u = navigator.userAgent; return /iPhone|iPad|iPod/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function isStandalone() { return window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches); }
  function iosBtn() { return (isIOS() && !isStandalone()) ? '<button class="btn ghost block" id="iosb" style="margin-top:10px">تثبيت على الآيفون</button>' : ''; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#iosb'); if (!b) return;
    var safari = !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(navigator.userAgent);
    sheet('<h2>تثبيت ذاكر على الآيفون</h2><div class="sub">من غير App Store، ببلاش ومن Safari.</div>' +
      (safari ? '' : '<div class="note" style="margin:0 0 10px;color:var(--pen)">افتح الموقع من Safari الأول، التثبيت بيشتغل من هناك بس.</div>') +
      '<ol class="iosg"><li>افتح zaker-eg.pages.dev في <b>Safari</b></li><li>دوس على زر <b>المشاركة</b> (المربع اللي فيه سهم لفوق) تحت</li><li>اسحب لتحت واختار <b>إضافة إلى الشاشة الرئيسية</b></li><li>دوس <b>إضافة</b>، وذاكر هيظهر زي أي تطبيق</li></ol><button class="btn block" id="iosok">تمام</button>',
      function (el) { $('#iosok', el).onclick = closeSheet; });
  });
  function sheet(h, onMount) {
    closeSheet(); var v = document.createElement('div'); v.className = 'veil'; v.id = 'veil'; var s = document.createElement('div'); s.className = 'sheet'; s.id = 'sheet'; s.innerHTML = '<div class="grab"></div><button class="shx" type="button" aria-label="اقفل">✕</button>' + h;
    v.onclick = closeSheet; document.body.appendChild(v); document.body.appendChild(s); var xb = s.querySelector('.shx'); if (xb) xb.onclick = closeSheet; if (onMount) onMount(s); typeset(s);
  }
  function closeSheet() { $$('#veil,#sheet').forEach(function (e) { e.remove(); }); }

  /* ---------- views ---------- */
  var days = ['أحد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'];
  var daysFull = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
  var months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  function topbar(streakOn) {
    var ini = S.user ? esc(String(S.user.name || S.user.email || '؟').trim().slice(0, 1)) : '';
    return '<div class="top"><button class="mnb" id="mnb" aria-label="القائمة" aria-expanded="false" aria-controls="navd"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16"></path><path d="M4 12h16"></path><path d="M4 17h16"></path></svg></button><div class="brand"><span class="lg nbl"><img class="wm" src="/logo/brand-wordmark-light.svg" alt="ذاكر" decoding="async"><img class="em" src="/logo/brand-emblem-light.svg" alt="" decoding="async"></span><span class="lg nbd"><img class="wm" src="/logo/brand-wordmark-dark.svg" alt="ذاكر" decoding="async"><img class="em" src="/logo/brand-emblem-dark.svg" alt="" decoding="async"></span></div><div class="topr">' + crownBtn() + themeBtn() + (streakOn ? streakChip() : '') + (S.user ? '<button class="ava in" id="acc" aria-label="حسابك">' + ini + '</button>' : '<button class="ava guest" id="acc" aria-label="حسابك — داخل كضيف">ضيف</button>') + '</div></div>';
  }

  /* ---------- auth (same endpoints as the main site, through the worker proxy) ---------- */
  function post(u, body) { return fetch(u, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d._code = r.status; return d; }); }); }
  function onGoogle(resp) {
    var m = $('#amsg'); if (m) m.textContent = 'ثواني...';
    post('/api/auth/google', { credential: resp.credential }).then(function (d) {
      if (d && d.user) { afterAuth(d.user).then(function () { go('#/'); route(); }); } else if (m) m.textContent = 'الدخول بجوجل مكمّلش، جرّب تاني أو ادخل بالإيميل';
    }).catch(function () { if (m) m.textContent = 'النت قطع، جرّب تاني'; });
  }
  function initGoogle(id, tries) {
    tries = tries || 0; var box = $('#gbtn'); if (!box) return;
    if (!window.google || !google.accounts || !google.accounts.id) { if (tries < 10) setTimeout(function () { initGoogle(id, tries + 1); }, 600); else box.innerHTML = '<div class="gnote">جوجل مش متاح دلوقتي</div>'; return; }
    google.accounts.id.initialize({ client_id: id, callback: onGoogle, auto_select: false });
    google.accounts.id.renderButton(box, { theme: 'outline', shape: 'pill', size: 'large', width: Math.min(320, innerWidth - 44), text: 'continue_with', locale: 'ar' });
  }
  function mountGoogle(boxId, msgId) {
    jget('/api/config').then(function (cf) {
      if (!cf.googleClientId) { var g = $('#' + boxId); if (g) g.innerHTML = ''; var od = $('#ordiv'); if (od) od.style.display = 'none'; return; }
      var start = function () { initGoogle(cf.googleClientId); };
      if (window.google && google.accounts && google.accounts.id) return start();
      var sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true;
      sc.onload = start; sc.onerror = function () { var g = $('#' + boxId); if (g) g.innerHTML = '<div class="gnote">جوجل مش متاح دلوقتي</div>'; };
      document.head.appendChild(sc);
    }).catch(function () {});
  }
  var syncT = null;
  function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function qRows() {
    var out = [], same = !!(S.user && S.pushUid && S.pushUid === S.user.id), since = same ? (S.pushAt || 0) : 0;
    for (var id in S.q) {
      var r = S.q[id]; if (!r || !r.at) continue;
      if (r.at <= since) continue;
      out.push({ qid: id, s: r.s || '', k: r.k || '', t: r.t || '', n: r.n || 1, ok: r.ok ? 1 : 0, at: r.at });
    }
    out.sort(function (a, b) { return a.at - b.at; });
    return out;
  }
  function syncPush(now) {
    if (!S.user) return Promise.resolve();
    clearTimeout(syncT);
    return new Promise(function (done) {
      syncT = setTimeout(function () {
        if (!S.user) { done(); return; }
        var rows = qRows();
        var days = Object.keys(S.days || {}).filter(function (d) { return S.days[d] > 0; }).slice(-90);
        var exams = (S.px || []).slice(-20);
        var chunks = [], i;
        for (i = 0; i < rows.length; i += 250) chunks.push(rows.slice(i, i + 250));
        if (!chunks.length) chunks.push([]);
        var k = 0;
        (function next() {
          if (k >= chunks.length) { S.px = []; S.syncAt = Date.now(); S.syncErr = 0; saveLocal(); done(); return; }
          var part = chunks[k], first = k === 0; k++;
          var body = { q: part };
          if (first) { body.days = days; if (exams.length) body.exams = exams; }
          post('/api/sync', body).then(function (d) {
            if (!d || !d.ok) { S.syncErr = 1; saveLocal(); done(); return; }
            var mx = 0; part.forEach(function (r) { if (r.at > mx) mx = r.at; });
            if (mx) {
              if (!S.pushUid || S.pushUid !== S.user.id) { S.pushUid = S.user.id; S.pushAt = mx; }
              else if (mx > (S.pushAt || 0)) S.pushAt = mx;
            }
            saveLocal(); next();
          }).catch(function () { S.syncErr = 1; saveLocal(); done(); });
        })();
      }, now ? 0 : 1200);
    });
  }
  function syncPull(since) {
    if (!S.user) return Promise.resolve(null);
    var url = '/api/sync' + (since ? '?since=' + Math.floor(since / 1000) : '');
    return jget(url).then(function (d) {
      if (!d || d.error) return null;
      var changed = 0, maxAt = 0;
      if (d.resetAt && d.resetAt > (S.resetAt || 0)) { S.q = {}; S.resetAt = d.resetAt; S.pushAt = 0; S.pushUid = S.user.id; changed++; }
      (d.q || []).forEach(function (row) {
        if (!row || !row.qid) return;
        var at = (row.at || 0) * 1000, r = S.q[row.qid];
        if (!r) { S.q[row.qid] = { n: row.n || 1, ok: row.ok ? 1 : 0, s: row.s || '', k: row.k || '', t: row.t || '', at: at }; changed++; }
        else {
          if ((row.n || 1) > (r.n || 1)) { r.n = row.n; changed++; }
          if (at > (r.at || 0)) { r.ok = row.ok ? 1 : 0; r.at = at; changed++; }
          if (row.s && !r.s) { r.s = row.s; changed++; }
          if (row.k && !r.k) { r.k = row.k; changed++; }
          if (row.t && !r.t) { r.t = row.t; changed++; }
        }
        if (at > maxAt) maxAt = at;
      });
      (d.days || []).forEach(function (day) { if (day && !S.days[day]) { S.days[day] = 1; changed++; } });
      if (maxAt > (S.qAt || 0)) S.qAt = maxAt;
      if (d.resetAt && d.resetAt > (S.resetAt || 0)) S.resetAt = d.resetAt;
      S.syncAt = Date.now(); S.syncErr = 0;
      if (changed) saveLocal();
      return d;
    }).catch(function () { return null; });
  }
  function afterAuth(u) {
    var prev = S.owner || '', sameDevice = !prev || prev === u.id;
    S.user = { id: u.id, name: u.name || '', email: u.email || '', at: u.created_at || 0 };
    if (u.name) S.name = String(u.name).split(' ')[0];
    S.seen = 1; S.guest = 0;
    if (!sameDevice) { S.q = {}; S.qAt = 0; S.resetAt = 0; S.pushAt = 0; S.pushUid = u.id; }
    S.owner = u.id;
    saveLocal();
    return syncPush(true).then(function () { return syncPull(S.qAt || 0); }).then(function (d) {
      if (d && d.resetAt && d.resetAt > (S.resetAt || 0)) { S.resetAt = d.resetAt; }
      saveLocal(); return d;
    });
  }
  function doLogout() {
    var uid0 = S.user && S.user.id;
    var fin = function () {
      fetch('/api/logout', { method: 'POST', credentials: 'same-origin' }).catch(function () {}).then(function () {
        S.user = null; S.guest = 1; S.seen = 1;
        if (!S.syncErr) { S.q = {}; S.days = {}; S.qAt = 0; S.resetAt = 0; S.pushAt = 0; S.pushUid = ''; S.owner = ''; }
        else { S.owner = uid0 || S.owner; S.pushAt = 0; }
        saveLocal();
        toast('خرجت من الحساب'); go('#/'); route();
      });
    };
    if (S.user) syncPush(true).then(fin); else fin();
  }
  function boot() {
    /* paint from what we already have, so a refresh lands where the person was
       and never on the landing copy, then reconcile with the server */
    try { route(); } catch (e) {}
    jget('/api/me').then(function (d) {
      if (d && d.user) {
        var prev = S.owner || '';
        S.user = { id: d.user.id, name: d.user.name || '', email: d.user.email || '', at: d.user.created_at || 0, username: d.username || '', av: (typeof d.av === 'number' ? d.av : 0) };
        S.guest = 0; S.seen = 1;
        if (d.user.name) S.name = String(d.user.name).split(' ')[0];
        if (prev && prev !== d.user.id) { S.q = {}; S.qAt = 0; S.resetAt = 0; S.pushAt = 0; }
        S.owner = d.user.id; saveLocal();
        return syncPull(S.qAt || 0);
      }
      if (S.user) { S.user = null; saveLocal(); }
      return null;
    }).catch(function () {}).then(function () { route(); });
  }
  var SHARH = [
    { s: 'العربي', g: 0, n: 32, c: '#0e4a5a', l: [
      { id: 'PLJ6cW0_n2QnBA4Ssd-U8KIXjQ0qrT8g8C', t: 'العربي تالتة ثانوي، دفعة 2026', by: 'الخبير أسامة عز الدين' },
      { id: 'PLBsxNqayvozrxdTKlSYgdf4GWFx2v9kyc', t: 'العربي تالتة ثانوي، دفعة 2026 (قائمة تانية)', by: 'أ. رضا الفاروق' },
      { id: 'PLBsxNqayvozr2kVgT8ZzKLoeX5XJqhxUI', t: 'النحو والبلاغة، الكورس التأسيسي', by: 'أ. رضا الفاروق' } ] },
    { s: 'الإنجليزي', g: 0, n: 19, c: '#2b7a58', l: [
      { id: 'PLchtCcAAGA9DGU4xnn-QH-U6dGaBnuM9_', t: 'إنجليزي تالتة ثانوي، المنهج الجديد', by: 'د. عمر أحمد عبدالفتاح' } ] },
    { s: 'الفيزياء', g: 1, n: 69, c: '#2d5fa8', l: [
      { id: 'PLNy3-VmloDCL8nhGm13Xlg8HWzEnfntfM', t: 'شرح منهج الفيزياء كامل، دفعة 2026', by: 'م. محمود صلاح (المُهندس في الفيزياء)' } ] },
    { s: 'الكيمياء', g: 1, n: 42, c: '#c8573a', l: [
      { id: 'PLhtPvWcm13GqO5v3bZ8VcDBQEvMlI_eyX', t: 'شرح منهج الكيمياء، دفعة 2026', by: 'مستر أحمد صبحي' } ] },
    { s: 'الأحياء', g: 1, n: 80, c: '#7a8f2e', l: [
      { id: 'PL5oLG_oU5VxHwOlFcmQukZPC8CIgmgX8Z', t: 'شرح منهج الأحياء، النظام الحديث', by: 'د. أحمد الجوهري' },
      { id: 'PLrfUbqHkYDah6joGgvCVx3-BAY-ciIzbV', t: 'شرح الأحياء، دفعة 2027', by: 'الموسوعة محمد صالح' } ] },
    { s: 'الجيولوجيا', g: 1, n: 35, c: '#8a6a3a', l: [
      { id: 'PLRKtU3XzCbC2Axl3kUhlXsIIaOMlAuVkY', t: 'جيولوجيا تالتة ثانوي، المنهج كامل (2024)', by: 'أ. إبراهيم الغندور', old: 1 },
      { id: 'PLrfUbqHkYDagppn7E4n0k8hSKEJncPNxd', t: 'جيولوجيا دفعة 2027', by: 'الموسوعة محمد صالح', note: 'قائمة جزئية' } ] },
    { s: 'التفاضل والتكامل', g: 1, n: 38, c: '#1f6f8b', l: [
      { id: 'PLBJj4C-KNyOSHqql0gRyNtyCnMGpjy_yG', k: 'PLBJj4C-KNyOSHqql0gRyNtyCnMGpjy_yG#t', t: 'التفاضل، دفعة 2026', by: 'م. رفيق مسلم' },
      { id: 'PLBJj4C-KNyOSHqql0gRyNtyCnMGpjy_yG', k: 'PLBJj4C-KNyOSHqql0gRyNtyCnMGpjy_yG#i', t: 'التكامل، دفعة 2026', by: 'م. رفيق مسلم' },
      { id: 'PLBJj4C-KNyOSHqql0gRyNtyCnMGpjy_yG', k: 'PLBJj4C-KNyOSHqql0gRyNtyCnMGpjy_yG#y', t: 'التفاضل، محاضرات دفعة 2027', by: 'م. رفيق مسلم' },
      { id: 'PLBJj4C-KNyOSHqql0gRyNtyCnMGpjy_yG', k: 'PLBJj4C-KNyOSHqql0gRyNtyCnMGpjy_yG#r', t: 'مراجعة', by: 'م. رفيق مسلم' } ] },
    { s: 'الاستاتيكا', g: 1, n: 16, c: '#5a7a3a', l: [
      { id: 'PLBJj4C-KNyOQVtb7xUybPJ5QnT2QAzPUe', t: 'استاتيكا تالتة ثانوي، علمي رياضة 2026', by: 'م. رفيق مسلم' } ] },
    { s: 'الديناميكا', g: 1, n: 17, c: '#a8552d', l: [
      { id: 'PLBJj4C-KNyOTaJiZpwd52rx0nQoKpCr_h', t: 'ديناميكا تالتة ثانوي، 2026', by: 'م. رفيق مسلم' } ] },
    { s: 'الجبر والهندسة الفراغية', g: 1, n: 12, c: '#6b5b8a', l: [
      { id: 'PLy9znMTKIHru-CSde9d16mW8BenHmMe_P', t: 'الجبر والهندسة الفراغية', by: 'أ. حسن ممدوح' } ] },
    { s: 'الجغرافيا', g: 2, n: 36, c: '#2f7f8f', l: [
      { id: 'PLepRXljGxItprxyRXkiTQF9YPxNx6YFZB', t: 'جغرافيا تالتة ثانوي', by: 'السلطان | ELSultan', note: 'فيها بعض حلول امتحانات جوه الشرح' } ] },
    { s: 'التاريخ', g: 2, n: 69, c: '#9a6a2a', l: [
      { id: 'PLOaBXQIiBOYqdyFcdeKFa2zFkGquoHM3j', t: 'تاريخ تالتة ثانوي، دفعة 2027', by: 'المؤرخاتي وليد العربي', note: 'قائمة جزئية' },
      { id: 'PLzS41cAGfgTwupmGs3uQfj-2LIhpcVgx6', t: 'شرح منهج التاريخ، الفصول 1 إلى 7', by: 'الباشا | ElPasha', old: 1 } ] },
    { s: 'الفلسفة والمنطق', g: 2, n: 21, c: '#7a4a6e', l: [
      { id: 'PL4YHkaY0mu9Cp3ItTuntDNZkfY1y3NiYc', t: 'منهج الفلسفة والمنطق كامل', by: 'طه رمضان', old: 1 } ] },
    { s: 'علم النفس والاجتماع', g: 2, n: 21, c: '#a14b5b', l: [
      { id: 'PL4YHkaY0mu9BeuhiGYkmC1lZA4X8PEE7W', t: 'منهج علم النفس والاجتماع كامل', by: 'طه رمضان', old: 1 } ] },
    { s: 'الفرنساوي', g: 3, n: 31, c: '#2c5aa0', l: [
      { id: 'PL4yyJB3JnB-CwajG3mVYF4MRiuEl_v-rV', t: 'شرح وحل برافو، دفعة 2027', by: 'مسيو السيد الصيفي' } ] },
    { s: 'الألماني', g: 3, n: 15, c: '#4a4a4a', l: [
      { id: 'PLs-sE02QB2BDSquP4Rsz_VMjL9d3Pxo4D', t: 'ألماني تالتة ثانوي', by: 'عصام خطاب', old: 1 } ] },
    { s: 'الإيطالي', g: 3, n: 18, c: '#3a8a4a', l: [
      { id: 'PL9nB3ycoTG2vdMwVs6-Exggh07kHBXOs-', t: 'إيطالي تالتة ثانوي', by: 'سنيور مدحت غانم' } ] },
    { s: 'الأسباني', g: 3, n: 12, c: '#b8452e', l: [
      { id: 'PLucnAjsctIU6h62UzklA5hbq3kemsfMJu', t: 'الإسبانية تالتة ثانوي', by: 'مدرستنا الثانوية', old: 1 } ] }
  ];
  var SHG = ['مواد مشتركة', 'علمي', 'أدبي', 'لغة أجنبية تانية'];
  var SHD = {};
  function shAll(g) { var a = []; g.l.forEach(function (p) { (SHD[p.k || p.id] || []).forEach(function (v) { a.push({ id: v[0], t: v[1], p: p }); }); }); return a; }
  var SWK = 'zk.sharh.v1';
  function swAll() { try { return JSON.parse(localStorage.getItem(SWK) || '{}'); } catch (e) { return {}; } }
  function swGet(i) { return swAll()[i] || {}; }
  function swMark(i, id, title) {
    var a = swAll(), o = a[i] = a[i] || { ids: {}, n: 0 };
    if (id && !o.ids[id]) { o.ids[id] = 1; o.n = (o.n || 0) + 1; }
    if (title) o.last = title;
    try { localStorage.setItem(SWK, JSON.stringify(a)); } catch (e) {}
  }
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M17 7H9M17 7v8"/></svg>';
  var PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
  var SHNOTE = '<div class="note shnote">ملحوظة: المنهج ممكن يختلف لدفعة 2027. شوف الشرح ده كمراجعة، وطابقه مع المنهج المعلن من الوزارة.</div>';
  function sharhLoad(si, ok, bad) {
    var g = SHARH[si];
    if (SHD[(g.l[0].k || g.l[0].id)]) return ok();
    var t = 0, done = 0;
    (function go() {
      fetch('/sharh/s' + si + '.json?v=1', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { for (var k in d) SHD[k] = d[k]; ok(); })
        .catch(function () { if (++t < 3) setTimeout(go, 700); else bad(); });
    })();
  }
  function vSharh(si, vid) {
    var ep = viewEpoch;
    if (si == null || !SHARH[si]) {
      var totV = 0, totS = 0;
      SHARH.forEach(function (g, i) { totV += g.n || 0; totS += (swGet(i).n || 0); });
      var h = head('شرح', '#/') + '<div class="lead">اختار المادة، وبعدين الدرس، والفيديو بيشتغل جوه ذاكر.</div>' +
        '<div class="shsum">شفت <b class="num">' + ar(totS) + '</b> من <b class="num">' + ar(totV) + '</b> فيديو</div>' + SHNOTE;
      SHG.forEach(function (gn, gi) {
        var inG = [];
        SHARH.forEach(function (g, i) { if (g.g === gi) inG.push({ g: g, i: i }); });
        if (!inG.length) return;
        var gv = 0;
        inG.forEach(function (o) { gv += o.g.n || 0; });
        h += '<div class="shgh"><h3>' + esc(gn) + '</h3><span class="num">' + ar(inG.length) + ' مادة · ' + ar(gv) + ' فيديو</span></div><div class="shg">';
        inG.forEach(function (o) {
          var g = o.g, w = swGet(o.i), pc = g.n ? Math.min(100, Math.round((w.n || 0) / g.n * 100)) : 0;
          h += '<a class="shs" href="#/sharh/' + o.i + '" style="--sc:' + g.c + '">' +
            '<span class="shi"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span>' +
            '<span class="shsb"><b>' + esc(g.s) + '</b><small class="num">' + ar(g.n) + ' فيديو' + (w.n ? ' · شفت ' + ar(w.n) : '') + '</small>' +
            (w.last ? '<i class="shsl">كمّل: ' + esc(w.last) + '</i>' : '') +
            (pc ? '<span class="shpb"><i style="width:' + pc + '%"></i></span>' : '') + '</span>' +
            '<span class="shsa">' + IC.back + '</span></a>';
        });
        h += '</div>';
      });
      render(h, { tab: 'sharh' }); bindHead(app); return;
    }
    var g = SHARH[si];
    render(head(g.s, '#/sharh') + '<div class="sk" style="height:70px"></div><div class="sk" style="height:70px"></div><div class="sk" style="height:70px"></div>', { tab: 'sharh' }); bindHead(app);
    sharhLoad(si, function () {
      if (ep !== viewEpoch) return;
      var all = shAll(g), cur = -1;
      if (vid) all.forEach(function (v, k) { if (v.id === vid) cur = k; });
      var h = head(g.s, cur >= 0 ? '#/sharh/' + si : '#/sharh');
      var card = '', pl = '';
      if (cur >= 0) {
        var v = all[cur];
        swMark(si, v.id, v.t.length > 34 ? v.t.slice(0, 34) + '…' : v.t);
        card = '<div class="shpl" style="--sc:' + g.c + '"><div class="shfr"><iframe src="https://www.youtube-nocookie.com/embed/' + v.id + '?rel=0&playsinline=1" title="' + esc(v.t) + '" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>' +
          '<div class="shvm"><div class="shvr"><span class="shvi num"><b>' + ar(cur + 1) + '</b> من ' + ar(all.length) + '</span><button class="shfe" id="shfs">' + IC.expand + 'ملء الشاشة</button></div>' +
          '<h2 class="shti">' + esc(v.t) + '</h2><div class="shby">' + esc(v.p.by) + '</div>' +
          '<a class="shyt" href="https://www.youtube.com/watch?v=' + v.id + '" target="_blank" rel="noopener">افتح على يوتيوب' + ARROW + '</a></div>' +
          '<div class="shbt">' +
          (cur > 0 ? '<a class="shnv pv" href="#/sharh/' + si + '/' + all[cur - 1].id + '">' + IC.back + '<span>السابق</span></a>' : '<span class="shnv pv dis" aria-hidden="true">' + IC.back + '<span>السابق</span></span>') +
          (cur < all.length - 1 ? '<a class="shnv nx" href="#/sharh/' + si + '/' + all[cur + 1].id + '"><span class="shnl"><b>التالي</b><small>' + esc(all[cur + 1].t) + '</small></span>' + IC.back + '</a>' : '<span class="shnv nx dis" aria-hidden="true"><span class="shnl"><b>التالي</b><small>آخر درس في المادة</small></span>' + IC.back + '</span>') +
          '</div></div>';
      } else pl += '<div class="lead"><span class="num">' + ar(all.length) + '</span> فيديو. دوس على الدرس يشتغل جوه التطبيق.</div>' + SHNOTE;
      var wAll = swGet(si), seen = 0;
      all.forEach(function (x) { if (wAll.ids && wAll.ids[x.id]) seen++; });
      pl += '<div class="shpg"><div class="shpgt"><b>دروس ' + esc(g.s) + '</b><span class="num">' + ar(seen) + ' من ' + ar(all.length) + '</span></div><div class="shpb"><i style="width:' + (all.length ? Math.round(seen / all.length * 100) : 0) + '%"></i></div></div>';
      var last = null, n = 0;
      all.forEach(function (v, k) {
        if (v.p !== last) { last = v.p; pl += '<div class="shlg"><h3>' + esc(v.p.t) + '</h3><a class="shyq" href="https://www.youtube.com/playlist?list=' + v.p.id + '" target="_blank" rel="noopener">القائمة' + ARROW + '</a></div>' + (v.p.old ? '<div class="shold">شرح قديم، راجعه مع المنهج</div>' : '') + (v.p.note ? '<div class="shold">' + esc(v.p.note) + '</div>' : ''); n = 0; }
        n++;
        var wt = !!(wAll.ids && wAll.ids[v.id]);
        pl += '<a class="shl' + (k === cur ? ' on' : '') + (wt ? ' wt' : '') + '" style="--sc:' + g.c + '" href="#/sharh/' + si + '/' + v.id + '"><span class="shk num">' + (k === cur ? PLAY : (wt ? IC.check : ar(n))) + '</span><span class="sht">' + esc(v.t) + '</span></a>';
      });
      h += cur >= 0 ? '<div class="shvw"><div class="shvc">' + card + '</div><div class="shvp">' + pl + '</div></div>' : pl;
      render(h, { tab: 'sharh' }); bindHead(app);
      if (cur >= 0) { var fb = $('#shfs'); if (fb) fb.onclick = function () { fullVideo(all[cur].id, all[cur].t); }; }
    }, function () {
      if (ep !== viewEpoch) return;
      render(head(g.s, '#/sharh') + '<div class="empty">النت تقيل ومقدرناش نحمّل الدروس. <button class="btn" id="shr">جرّب تاني</button><br><br>' + g.l.map(function (p) { return '<a href="https://www.youtube.com/playlist?list=' + p.id + '" target="_blank" rel="noopener">' + esc(p.t) + ' على يوتيوب</a>'; }).join('<br>') + '</div>', { tab: 'sharh' }); bindHead(app);
      $('#shr').onclick = function () { vSharh(si, vid); };
    });
  }
  function vAbout() {
    var h = head('عن المنصة', '#/account') +
      '<div class="lead">ذاكر بنك أسئلة الثانوية العامة الحقيقية، مرتّبة بالمادة وبالدرس، عشان تذاكر من اللي بييجي فعلاً في الامتحان.</div>' +
      '<div class="dev"><img src="/logo/yahia.webp" width="88" height="88" alt="يحيى رضا" loading="lazy" decoding="async"><div><small>عن المطور</small><b>يحيى رضا</b><span>المؤسس</span></div></div>';
    render(h, { tab: 'me' }); bindHead(app);
  }
  var AC_IC = {
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M13.5 7.5l3 3"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10" width="15" height="10.5" rx="2.6"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/><circle cx="12" cy="15.3" r="1.2" fill="currentColor"/></svg>',
    eraser: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 19.5H20"/><path d="M5.2 15.6l8.3-8.3a2 2 0 0 1 2.8 0l1.9 1.9a2 2 0 0 1 0 2.8l-6.2 6.2H7.6l-2.4-2.6z"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4.5h3.5A1.5 1.5 0 0 1 20 6v12a1.5 1.5 0 0 1-1.5 1.5H15"/><path d="M10.5 8L6.5 12l4 4"/><path d="M6.5 12H16"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7h15"/><path d="M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7"/><path d="M6.5 7l.9 12a1.6 1.6 0 0 0 1.6 1.5h6a1.6 1.6 0 0 0 1.6-1.5L17.5 7"/><path d="M10 11v6M14 11v6"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.2"/><path d="M12 11v5.5"/><circle cx="12" cy="7.9" r="1" fill="currentColor"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="3.6"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/></svg>'
  };
  function monthYear(ts) {
    var m = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    var d = new Date((ts || 0) * 1000);
    return m[d.getMonth()] + ' ' + d.getFullYear();
  }
  function accIni() { return String((S.user && (S.user.name || S.user.email)) || '؟').trim().slice(0, 1); }
  function avSrc() {
    var u = (S.user && S.user.username) || '', v = (S.user && S.user.av) || 0;
    if (!u || !v) return '';
    return '/api/av?u=' + encodeURIComponent(u) + '&v=' + v;
  }
  function paintRail(p) {
    p = p || '';
    var a = document.getElementById(p + 'va'); if (!a) return;
    if (!S.user) {
      a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="3.4"/><path d="M5.5 20c.6-3.6 3.3-5.6 6.5-5.6s5.9 2 6.5 5.6"/></svg>';
    } else {
      a.innerHTML = avHtml();
    }
    var n = document.getElementById(p + 'vn'), u = document.getElementById(p + 'vu');
    if (n) n.textContent = S.user ? (String(S.user.name || '').trim() || 'حسابك') : 'حسابك';
    if (u) u.textContent = (S.user && S.user.username) ? '@' + S.user.username : (S.user ? '' : 'ضيف');
    var goal = S.goal || 10, today = todayN(), pc = Math.min(100, Math.round(100 * today / goal));
    var gn = document.getElementById(p + 'gn');
    if (gn) gn.textContent = ar(today) + '/' + ar(goal);
    var gp = document.getElementById(p + 'gp');
    if (gp) gp.style.width = pc + '%';
    var gx = document.getElementById(p + 'gnx');
    if (gx) {
      var tot = 0, bys = {};
      for (var qid in S.q) { var rr = S.q[qid]; if (!rr) continue; tot++;
        if (rr.s) { var o = bys[rr.s] = bys[rr.s] || { n: 0, ok: 0 }; o.n++; if (rr.ok) o.ok++; } }
      var list = Object.keys(bys).map(function (k) { return { s: k, n: bys[k].n, ok: bys[k].ok }; }).filter(function (x) { return x.n >= 5; });
      list.sort(function (a, b) { return (a.ok / a.n) - (b.ok / b.n); });
      var weak = list[0];
      if (!tot) gx.textContent = 'ابدأ أول جولة، ١٠ أسئلة وبس.';
      else if (weak && weak.ok / weak.n < 0.7) gx.textContent = 'راجع غلطاتك في ' + weak.s + '.';
      else if (today < goal) gx.textContent = 'فاضل ' + ar(goal - today) + ' سؤال على هدف النهاردة.';
      else gx.textContent = 'هدف النهاردة خلص. تمام.';
    }
    var ring = document.getElementById(p + 'vrp');
    if (ring) {
      var C = 2 * Math.PI * 15.5, frac = Math.min(1, goal ? today / goal : 0);
      ring.style.strokeDasharray = C.toFixed(1);
      ring.style.strokeDashoffset = (C * (1 - frac)).toFixed(1);
    }
  }
  function navPaint() { paintRail(''); paintRail('d'); }
  function avHtml() {
    var src = avSrc();
    if (src) return '<img class="acc-avi" src="' + esc(src) + '" alt="">';
    return esc(accIni());
  }
  function accKpi(v, t) { return '<div class="acc-k"><b class="num">' + esc(v) + '</b><span>' + esc(t) + '</span></div>'; }
  function accRow(icon, label, id, cls, val) {
    return '<button class="acc-row" id="' + id + '"><span class="acc-ri">' + icon + '</span><span class="acc-rl">' + esc(label) + '</span>' +
      '<span class="acc-rv num" id="' + id + 'v" dir="ltr"' + (val ? '' : ' hidden') + '>' + esc(val || '') + '</span><span class="acc-rc">' + IC.back + '</span></button>';
  }
  function unBad(v) {
    if (!v) return 'اختار اسم مستخدم';
    if (v.length < 3 || v.length > 20) return 'اسم المستخدم لازم من ٣ لـ ٢٠ حرف';
    if (!/^[A-Za-z]/.test(v)) return 'لازم يبدأ بحرف';
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(v)) return 'مسموح حروف إنجليزي وأرقام و _ بس';
    if (/^(zaker|zika|admin|administrator|support|help|helpdesk|teacher|moderator|official|root|system|instinct|owner|staff|security|team|info|contact|api|www|mail|null|undefined|user|test|mod|zaker_eg|zakereg)$/i.test(v)) return 'الاسم ده محجوز، اختار غيره';
    return '';
  }
  function unCheck(v) {
    return fetch('/api/username/check?u=' + encodeURIComponent(v)).then(function (r) { return r.json(); }).catch(function () { return null; });
  }
  function unSet(v) { return post('/api/chat/username', { username: v }); }
  function accSyncLine() {
    var el = $('#sy'); if (!el) return;
    if (S.syncErr) el.innerHTML = '<span class="acc-dot bad"></span><span>التزامن واقف دلوقتي. أول ما النت يرجع هيكمّل لوحده.</span><button id="sry" type="button">جرّب</button>';
    else if (S.syncAt) el.innerHTML = '<span class="acc-dot"></span><span>متزامن على حسابك · آخر مرة ' + esc(new Date(S.syncAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })) + '</span>';
    else el.innerHTML = '<span class="acc-dot"></span><span>تقدمك محفوظ على حسابك، وتفتح من أي موبايل تكمل من نفس المكان.</span>';
    var b = $('#sry'); if (b) b.onclick = function () { S.syncErr = 0; saveLocal(); syncPush(true).then(function () { accSyncLine(); }); };
  }
  function progStats() {
    var tot = 0, ok = 0, bys = {};
    for (var id in S.q) { var r = S.q[id]; if (!r) continue; tot++; if (r.ok) ok++;
      if (r.s) { var o = bys[r.s] = bys[r.s] || { subject: r.s, answered: 0, correct: 0 }; o.answered++; if (r.ok) o.correct++; } }
    return { answered: tot, correct: ok, streak: streak(), days: Object.keys(S.days).length,
      subjects: Object.keys(bys).map(function (k) { return bys[k]; }).sort(function (a, b) { return b.answered - a.answered; }), exams: [] };
  }
  function heatHtml() {
    var h = '', t0 = new Date();
    for (var i = 27; i >= 0; i--) { var x = new Date(); x.setDate(t0.getDate() - i); var n = S.days[dkey(x)] || 0;
      h += '<i class="' + (n ? n >= 30 ? 'a4' : n >= 15 ? 'a3' : n >= 7 ? 'a2' : 'a1' : '') + '"></i>'; }
    return h;
  }
  function nextStep(st) {
    var tot = st.answered || 0, goal = S.goal || 10, today = todayN(), left = Math.max(0, goal - today);
    var subs = (st.subjects || []).filter(function (s) { return s.answered >= 5; });
    var weak = subs.slice().sort(function (a, b) { return (a.correct / a.answered) - (b.correct / b.answered); })[0];
    if (!tot) return { d: 'ابدأ بجولة صغيرة، ١٠ أسئلة وبس، ونشوف منين نكمّل.', b: 'ابدأ جولة', h: '#/quick' };
    if (weak && weak.correct / weak.answered < 0.7) return { d: 'أضعف حاجة عندك دلوقتي ' + weak.subject + '. راجع غلطاتك فيها قبل ما تكمّل جديد.', b: 'راجع غلطاتك', h: '#/weak' };
    if (left) return { d: 'فاضل ' + ar(left) + (left === 1 ? ' سؤال' : ' أسئلة') + ' وتكون خلّصت هدف النهاردة.', b: 'كمّل', h: '#/quick' };
    return { d: 'هدف النهاردة خلص. جولة امتحان صغيرة تثبّت اللي ذاكرته؟', b: 'امتحان سريع', h: '#/exam' };
  }
  function paintProg(st) {
    st = st || progStats();
    var answered = st.answered || 0, correct = st.correct || 0, acc = answered ? Math.round(100 * correct / answered) : 0;
    var k = $('#kpis');
    if (k) k.innerHTML = accKpi(answered, 'أسئلة محلولة') + accKpi(answered ? acc + '٪' : '·', 'نسبة الصح') +
      accKpi(st.streak || 0, 'أيام متتالية') + accKpi(st.days || 0, 'أيام مذاكرة');
    var nx = $('#nx');
    if (nx) {
      var s2 = nextStep(st);
      nx.innerHTML = '<span class="acc-nl">اللي بعده</span><p>' + esc(s2.d) + '</p><button class="acc-nb" data-go2="' + s2.h + '">' + esc(s2.b) + '</button>';
      var b2 = $('[data-go2]', nx); if (b2) b2.onclick = function () { go(b2.dataset.go2); };
    }
    var g = $('#goal');
    if (g) { var goal = S.goal || 10, today = todayN(), p2 = Math.min(100, Math.round(100 * today / goal));
      g.innerHTML = '<div class="acc-gl"><span>هدف النهاردة</span><b class="num">' + ar(today) + '/' + ar(goal) + '</b></div><div class="acc-gb"><i style="width:' + p2 + '%"></i></div>'; }
    var hm = $('#heat'); if (hm) hm.innerHTML = heatHtml();
    var hs = $('#hsum');
    if (hs) { var d28 = 0, t0 = new Date(); for (var i = 0; i < 28; i++) { var x = new Date(); x.setDate(t0.getDate() - i); if (S.days[dkey(x)]) d28++; }
      hs.textContent = d28 ? ar(d28) + ' يوم فيهم مذاكرة' : 'لسه ما بدأتش'; }
  }
  function vAccount() {
    if (!S.user) return vAccountGuest();
    var h = head('حسابك', '#/');
    h += '<div class="acc-me">' +
      '<button class="acc-ava num" id="acav" type="button" aria-label="صورة الحساب">' + avHtml() + '</button>' +
      '<div class="acc-id"><b>' + esc(S.user.name || 'من غير اسم') + '</b><span class="acc-un" id="unh" dir="ltr"' + (S.user.username ? '' : ' hidden') + '>' + (S.user.username ? '@' + esc(S.user.username) : '') + '</span><span class="acc-mail" dir="ltr">' + esc(S.user.email || '') + '</span><small id="jnd">' + (S.user.at ? 'معانا من ' + esc(monthYear(S.user.at)) : '') + '</small></div>' +
      '<button class="acc-edit" id="edn" aria-label="تغيير الاسم">' + AC_IC.pen + '</button></div>';
    h += '<div class="sec"><h3>تقدّمك</h3></div>';
    h += '<div class="acc-next" id="nx"></div>';
    h += '<div class="acc-kpis" id="kpis"></div>';
    h += '<div class="acc-goal" id="goal"></div>';
    h += '<div class="acc-heat"><div class="acc-hh"><b>آخر ٢٨ يوم</b><span id="hsum"></span></div><div class="heat" id="heat"></div></div>';
    h += '<div class="acc-sync" id="sy"><span class="acc-dot"></span><span>تقدمك محفوظ على حسابك.</span></div>';
    h += '<div class="sec"><h3>التوثيق</h3></div><div id="vfy"></div>';
    h += '<div class="sec"><h3>خطتك</h3></div><div id="pln"></div>';
    h += '<div class="sec"><h3>المواد</h3></div><div class="acc-list" id="sb"><div class="acc-wait"><span class="sp"></span>بنجيب تقدمك…</div></div>';
    h += '<div class="sec"><h3>امتحاناتك</h3></div><div class="acc-list" id="ex"><div class="acc-wait">بنجيب امتحاناتك…</div></div>';
    h += '<div class="sec"><h3>إعدادات</h3></div><div class="acc-acts">' +
      accRow(AC_IC.pen, 'تغيير الاسم', 'enm') +
      accRow(AC_IC.pen, 'اسم المستخدم', 'cun', '', S.user.username ? '@' + S.user.username : 'اختار') +
      accRow(AC_IC.lock, 'تغيير الباسورد', 'cpw') +
      accRow(AC_IC.target, 'هدفك اليومي', 'cgl', '', ar(S.goal || 10) + ' سؤال') +
      accRow(IC.moon, 'الوضع الليلي', 'cth') +
      accRow(AC_IC.eraser, 'مسح تقدمي من الحساب', 'crs') +
      accRow(AC_IC.out, 'تسجيل خروج', 'clo') +
      accRow(AC_IC.trash, 'حذف الحساب', 'cdl') +
      accRow(AC_IC.info, 'عن المنصة', 'cab') +
      '</div>';
    render(h, { tab: 'me' }); bindHead(app);
    paintProg(); navPaint();
    accSyncLine();
    try { initVerify(); } catch (e) {}
    try { initPlan(); } catch (e) {}

    function localStats() {
      var tot = 0, ok = 0, bys = {};
      for (var id in S.q) {
        var r = S.q[id]; if (!r) continue;
        tot++; if (r.ok) ok++;
        if (r.s) { var o = bys[r.s] = bys[r.s] || { subject: r.s, answered: 0, correct: 0 }; o.answered++; if (r.ok) o.correct++; }
      }
      return { answered: tot, correct: ok, subjects: Object.keys(bys).map(function (k) { return bys[k]; }).sort(function (a, b) { return b.answered - a.answered; }), exams: [] };
    }
    function fill(d) {
      var st = d && d.stats ? d.stats : null, loc = localStats();
      var answered = st ? st.answered : loc.answered, correct = st ? st.correct : loc.correct;
      paintProg({ answered: answered, correct: correct,
        streak: st ? st.streak : streak(), days: st ? st.daysStudied : Object.keys(S.days).length,
        subjects: (d && d.subjects && d.subjects.length) ? d.subjects : loc.subjects });
      if (d && d.user && d.user.created_at) { var j = $('#jnd'); if (j) j.textContent = 'معانا من ' + monthYear(d.user.created_at); }
      if (d && d.user && typeof d.user.av === 'number') { S.user.av = d.user.av; saveLocal(); var av = $('#acav'); if (av) av.innerHTML = avHtml(); }
      if (d && typeof d.username === 'string') {
        S.user.username = d.username; saveLocal();
        var uh = $('#unh'), uv = $('#cunv');
        if (uh) { uh.textContent = d.username ? '@' + d.username : ''; uh.hidden = !d.username; }
        if (uv) { uv.textContent = d.username ? '@' + d.username : 'اختار'; uv.hidden = false; }
        var av3 = $('#acav'); if (av3) av3.innerHTML = avHtml();
        navPaint();
      }
      var subs = (d && d.subjects && d.subjects.length) ? d.subjects : loc.subjects, sb = $('#sb');
      if (!subs.length) sb.innerHTML = '<div class="acc-wait">أول ما تحل أسئلة، تقدمك يظهر هنا.</div>';
      else sb.innerHTML = subs.map(function (r) {
        var p = r.answered ? Math.round(100 * r.correct / r.answered) : 0;
        return '<div class="acc-sub"><div class="acc-sh"><b>' + esc(r.subject) + '</b><span class="num">' + r.answered + ' محلول · ' + p + '٪ صح</span></div><div class="acc-bar"><i style="width:' + p + '%;background:' + sub(r.subject).c + '"></i></div></div>';
      }).join('');
      var ex = (d && d.exams) || [], el = $('#ex');
      el.innerHTML = ex.length ? ex.map(function (e) {
        var p = e.total ? Math.round(100 * e.correct / e.total) : 0;
        return '<div class="acc-ex"><b>' + esc(e.subject || 'امتحان') + '</b><span class="num">' + e.correct + ' من ' + e.total + ' · ' + p + '٪</span><small class="num">' + esc(dkey(new Date((e.ts || 0) * 1000))) + '</small></div>';
      }).join('') : '<div class="acc-wait">لسه ما عملتش امتحان تجريبي. فيه امتحان جاهز في «أدوات».</div>';
      accSyncLine();
    }
    fill(null);
    jget('/api/me').then(function (d) {
      if (!d || !d.user) { toast('الحساب مش مفتوح، ادخل تاني'); S.user = null; saveLocal(); go('#/account'); route(); return; }
      fill(d);
    }).catch(function () { accSyncLine(); });

    $('#acav').onclick = function () {
      var f = document.createElement('input');
      f.type = 'file'; f.accept = 'image/*';
      f.onchange = function () {
        var file = f.files && f.files[0];
        if (!file) return;
        var fr = new FileReader();
        fr.onload = function () {
          var im = new Image();
          im.onload = function () {
            var c = document.createElement('canvas'), n = 256;
            c.width = n; c.height = n;
            var g = c.getContext('2d'), side = Math.min(im.width, im.height);
            g.drawImage(im, (im.width - side) / 2, (im.height - side) / 2, side, side, 0, 0, n, n);
            var d = c.toDataURL('image/webp', .86);
            if (d.indexOf('data:image/webp') !== 0) d = c.toDataURL('image/jpeg', .88);
            toast('بنحفظ الصورة…');
            post('/api/av/set', { d: d }).then(function (r) {
              if (r && r.ok) { S.user.av = r.ver || 1; saveLocal(); var av = $('#acav'); if (av) av.innerHTML = avHtml(); toast('اتحفظت'); }
              else toast((r && r.message) || 'مش عارف أحفظ الصورة');
            }).catch(function () { toast('النت قطع، جرّب تاني'); });
          };
          im.onerror = function () { toast('الصورة دي مش مقروءة'); };
          im.src = String(fr.result || '');
        };
        fr.readAsDataURL(file);
      };
      f.click();
    };
    $('#cgl').onclick = function () {
      sheet('<h2>هدفك اليومي</h2><div class="sub">عدد الأسئلة اللي بتحاول تخلصه كل يوم. بسيط، ويكفي.</div><div class="seg" id="gl2">' +
        [5, 10, 20, 30].map(function (g) { return '<button data-g2="' + g + '" class="' + ((S.goal || 10) === g ? 'on' : '') + '">' + ar(g) + '</button>'; }).join('') + '</div>',
        function (el) {
          $$('[data-g2]', el).forEach(function (b) {
            b.onclick = function () { S.goal = +b.dataset.g2; save(); closeSheet(); vAccount(); };
          });
        });
    };
    $('#enm').onclick = $('#edn').onclick = function () {
      sheet('<h2>اسمك</h2><div class="sub">بيظهر على حسابك وعلى الرئيسية.</div><div class="fld"><input id="ni" value="' + esc(S.user.name || '') + '" maxlength="40" autocomplete="name"></div><div id="nmsg" class="amsg" role="alert"></div><button class="btn block" id="sv">حفظ</button>', function (el) {
        var inp = $('#ni', el); try { inp.focus(); } catch (e) {}
        inp.onkeydown = function (e) { if (e.key === 'Enter') $('#sv', el).click(); };
        $('#sv', el).onclick = function () {
          var n = inp.value.trim(), b = this;
          if (!n) { $('#nmsg', el).textContent = 'اكتب اسم'; return; }
          b.disabled = true; b.innerHTML = '<span class="sp"></span>ثواني...';
          post('/api/profile', { name: n }).then(function (d) {
            if (d && d.ok) { S.user.name = n; S.name = n.split(' ')[0]; saveLocal(); closeSheet(); toast('اتحفظ'); vAccount(); }
            else { b.disabled = false; b.textContent = 'حفظ'; $('#nmsg', el).textContent = (d && d.message) || 'مش عارف أحفظ دلوقتي'; }
          }).catch(function () { b.disabled = false; b.textContent = 'حفظ'; $('#nmsg', el).textContent = 'النت قطع، جرّب تاني'; });
        };
      });
    };
    $('#cun').onclick = function () {
      var cur = S.user.username || '';
      sheet('<h2>اسم المستخدم</h2><div class="sub">الناس هتشوفك بيه على زاكر، وتقدر تغيّره مرة كل ٣٠ يوم.</div>' +
        '<div class="fld un-fld"><i class="g2-at" aria-hidden="true">@</i><input id="ui" dir="ltr" maxlength="20" autocapitalize="none" spellcheck="false" autocomplete="username" value="' + esc(cur) + '" aria-label="اسم المستخدم"></div>' +
        '<em class="un-st" id="ust" aria-live="polite"></em>' +
        '<div id="umsg" class="amsg" role="alert"></div>' +
        '<button class="btn gold block" id="uok">احفظ</button>', function (el) {
        var inp = $('#ui', el), st = $('#ust', el), msg = $('#umsg', el), b = $('#uok', el), t = 0, okv = '';
        try { inp.focus(); } catch (e) {}
        function show(kind, text) { st.className = 'un-st' + (kind ? ' ' + kind : ''); st.textContent = text || ''; }
        function probe() {
          clearTimeout(t);
          var v = inp.value.trim();
          okv = '';
          if (!v) { show('', ''); return; }
          var bad = unBad(v);
          if (bad) { show('bad', bad); return; }
          if (v.toLowerCase() === cur.toLowerCase()) { okv = v.toLowerCase(); show('', 'ده اسمك الحالي'); return; }
          show('', 'بنتأكد…');
          t = setTimeout(function () {
            unCheck(v).then(function (d) {
              if (inp.value.trim() !== v) return;
              if (d && d.available) { okv = v.toLowerCase(); show('ok', 'متاح'); }
              else { okv = ''; show('bad', (d && d.reason) || 'الاسم مش متاح'); }
            });
          }, 450);
        }
        inp.oninput = function () { msg.textContent = ''; probe(); };
        inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); b.click(); } };
        probe();
        b.onclick = function () {
          var v = inp.value.trim(), bad = unBad(v);
          if (bad) { show('bad', bad); return; }
          if (!okv && v.toLowerCase() !== cur.toLowerCase()) { msg.textContent = 'استنى نتأكد من الاسم'; probe(); return; }
          b.disabled = true; b.innerHTML = '<span class="sp"></span>ثواني...';
          unSet(v).then(function (d) {
            if (d && d.ok) {
              S.user.username = d.username || v.toLowerCase(); saveLocal();
              closeSheet(); toast('اتحفظ اسم المستخدم'); vAccount(); return;
            }
            b.disabled = false; b.textContent = 'احفظ';
            var m = (d && d.message) || 'مش عارف أحفظ الاسم دلوقتي';
            if (d && d.error === 'uname_locked') { msg.textContent = m; show('', ''); }
            else { msg.textContent = m; }
          }).catch(function () { b.disabled = false; b.textContent = 'احفظ'; msg.textContent = 'النت قطع، جرّب تاني'; });
        };
      });
    };
    $('#cpw').onclick = function () {
      sheet('<h2>تغيير الباسورد</h2><div class="sub">اكتب الباسورد الحالي، وبعدين الجديد.</div>' +
        '<div class="fld"><input id="c0" type="password" dir="ltr" placeholder="الباسورد الحالي" autocomplete="current-password"></div>' +
        '<div class="fld"><input id="c1" type="password" dir="ltr" placeholder="الباسورد الجديد" autocomplete="new-password"></div>' +
        '<div class="fld"><input id="c2" type="password" dir="ltr" placeholder="الجديد تاني" autocomplete="new-password"></div>' +
        '<div id="cmsg" class="amsg" role="alert"></div><button class="btn gold block" id="cok">احفظ</button>', function (el) {
        $('#cok', el).onclick = function () {
          var a = $('#c0', el).value, b1 = $('#c1', el).value, b2 = $('#c2', el).value, msg = $('#cmsg', el), b = this;
          if (b1.length < 8) { msg.textContent = 'الباسورد الجديد لازم ٨ حروف على الأقل'; return; }
          if (b1 !== b2) { msg.textContent = 'الجديد مش زي التاني'; return; }
          b.disabled = true; b.innerHTML = '<span class="sp"></span>ثواني...';
          post('/api/auth/password', { current: a, next: b1 }).then(function (d) {
            if (d && d.ok) { closeSheet(); toast('الباسورد اتغير'); }
            else { b.disabled = false; b.textContent = 'احفظ'; msg.textContent = (d && d.message) || 'مش عارف أغيّره دلوقتي'; }
          }).catch(function () { b.disabled = false; b.textContent = 'احفظ'; msg.textContent = 'النت قطع، جرّب تاني'; });
        };
      });
    };
    $('#cth').onclick = function () {
      sheet('<h2>الوضع الليلي</h2><div class="sub">بيتحفظ على الجهاز ده.</div><div class="seg" id="thseg">' +
        [['auto', 'زي الجهاز'], ['light', 'نهاري'], ['dark', 'ليلي']].map(function (v) { return '<button type="button" data-v="' + v[0] + '" class="' + (themeGet() === v[0] ? 'on' : '') + '">' + v[1] + '</button>'; }).join('') + '</div>', function (el) {
        $$('#thseg button', el).forEach(function (b) {
          b.onclick = function () { themeSet(b.dataset.v); $$('#thseg button', el).forEach(function (x) { x.classList.toggle('on', x === b); }); syncThemeBtns(); };
        });
      });
    };
    $('#crs').onclick = function () {
      sheet('<h2>تمسح تقدمك؟</h2><div class="sub">الأسئلة اللي حليتها هتتشال من حسابك على كل الأجهزة. أيام المذاكرة هتفضل.</div><button class="btn block" id="y" style="background:var(--pen)">امسح</button><button class="skip" id="n">لا</button>', function (el) {
        $('#n', el).onclick = closeSheet;
        $('#y', el).onclick = function () {
          var b = this; b.disabled = true; b.innerHTML = '<span class="sp"></span>ثواني...';
          post('/api/sync', { reset: true }).then(function (d) {
            if (d && d.ok) { S.q = {}; S.pushAt = 0; S.pushUid = S.user.id; S.resetAt = d.now || 0; saveLocal(); closeSheet(); toast('اتمسح'); vAccount(); }
            else { b.disabled = false; b.textContent = 'امسح'; toast('مش عارف أمسح دلوقتي'); }
          }).catch(function () { b.disabled = false; b.textContent = 'امسح'; toast('النت قطع، جرّب تاني'); });
        };
      });
    };
    $('#clo').onclick = function () {
      sheet('<h2>تسجيل خروج؟</h2><div class="sub">تقدمك على حسابك هيفضل زي ما هو، وتقدر تدخل تاني في أي وقت.</div><button class="btn block" id="y">اخرج</button><button class="skip" id="n">لا</button>', function (el) {
        $('#y', el).onclick = function () { closeSheet(); doLogout(); }; $('#n', el).onclick = closeSheet;
      });
    };
    $('#cdl').onclick = function () {
      sheet('<h2>تحذف حسابك؟</h2><div class="sub">هيتشال اسمك وتقدمك وكل حاجة عليه، ومش هينفع نرجّعه.</div>' +
        '<div class="fld"><input id="dp" type="password" dir="ltr" placeholder="الباسورد" autocomplete="current-password"></div>' +
        '<div id="dmsg" class="amsg" role="alert"></div>' +
        '<button class="btn block" id="y" style="background:var(--pen)">امسح حسابي</button><button class="skip" id="n">لا، خليني</button>', function (el) {
        $('#n', el).onclick = closeSheet;
        $('#y', el).onclick = function () {
          var b = this, p = $('#dp', el).value;
          b.disabled = true; b.innerHTML = '<span class="sp"></span>ثواني...';
          post('/api/auth/delete', { password: p, confirm: p ? '' : 'delete' }).then(function (d) {
            if (d && d.ok) { S.q = {}; S.days = {}; S.user = null; S.owner = ''; S.pushAt = 0; S.pushUid = ''; saveLocal(); closeSheet(); toast('اتمسح الحساب'); go('#/'); route(); }
            else { b.disabled = false; b.textContent = 'امسح حسابي'; $('#dmsg', el).textContent = (d && d.message) || 'مش عارف أمسح الحساب دلوقتي'; }
          }).catch(function () { b.disabled = false; b.textContent = 'امسح حسابي'; $('#dmsg', el).textContent = 'النت قطع، جرّب تاني'; });
        };
      });
    };
    $('#cab').onclick = function () { go('#/about'); };
  }
  function vAccountGuest() {
    var h = head('حسابك', '#/');
    h += '<div class="guestbar"><span class="gbadge">ضيف</span><span>تقدمك محفوظ على الجهاز ده بس. اعمل حساب مجاني، وتقدمك يتحفظ معاك على أي موبايل.</span></div>';
    h += '<div class="sec"><h3>تقدّمك على الجهاز ده</h3></div>';
    h += '<div class="acc-kpis" id="kpis"></div>';
    h += '<div class="acc-goal" id="goal"></div>';
    h += '<div class="acc-heat"><div class="acc-hh"><b>آخر ٢٨ يوم</b><span id="hsum"></span></div><div class="heat" id="heat"></div></div>';
    h += '<div class="acc-guest">' +
      '<div class="acc-gh"><b>تقدمك دلوقتي على الجهاز ده بس</b><span>اعمل حساب مجاني، وتقدمك يتحفظ على حسابك وتكمّل من أي موبايل تدخل منه بنفس الحساب.</span></div>' +
      authMarkup('up') + '</div>';
    h += '<a class="aboutlink" href="#/about">عن المنصة</a>';
    render(h, { tab: 'me' }); bindHead(app);
    paintProg(); navPaint();
    bindAuth(app, 'up', function (u) {
      afterAuth(u).then(function () { toast('أهلاً ' + (u.name || '')); go('#/account'); route(); });
    });
    mountGoogle('gbtn', 'amsg');
  }
  var AUTH_EYE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2.5 12s3.6-6.5 9.5-6.5S21.5 12 21.5 12 17.9 18.5 12 18.5 2.5 12 2.5 12z"></path><circle cx="12" cy="12" r="2.7"></circle></svg>';
  function authMarkup(mode) {
    var up = mode === 'up';
    return '<div class="g2-title" id="gtit">' + (up ? 'إنشاء حساب' : 'دخول') + '</div>' +
      '<div id="gbtn" class="g2-google"><span class="gnote">بنحمّل زر جوجل…</span></div>' +
      '<div class="g2-or" id="ordiv"><span>أو</span></div>' +
      '<div class="g2-form" id="gform">' +
      '<div class="g2-f g2-nm' + (up ? ' on' : '') + '" id="nmw"><span>الاسم الكامل</span><input id="nm" type="text" maxlength="40" autocomplete="name" aria-label="الاسم الكامل" tabindex="' + (up ? '0' : '-1') + '"></div>' +
      '<div class="g2-f"><span>البريد الإلكتروني</span><input id="em" type="email" dir="ltr" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" aria-label="البريد الإلكتروني"></div>' +
      '<div class="g2-unw' + (up ? ' on' : '') + '" id="unw"' + (up ? '' : ' style="display:none" aria-hidden="true"') + '><div class="g2-f g2-un"><span>اسم المستخدم</span><input id="un" type="text" dir="ltr" maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" aria-label="اسم المستخدم" tabindex="' + (up ? '0' : '-1') + '"><i class="g2-at" aria-hidden="true">@</i></div><em class="g2-unk" id="unk" aria-live="polite"></em></div>' +
      '<div class="g2-pwgrp">' +
      '<div class="g2-f pw"><span>كلمة المرور</span><input id="pw" type="password" dir="ltr" autocomplete="' + (up ? 'new-password' : 'current-password') + '" aria-label="كلمة المرور"><button type="button" class="g2-eye" id="eye" aria-label="إظهار كلمة المرور">' + AUTH_EYE + '</button></div>' +
      '<div class="g2-hint" id="ph"' + (up ? '' : ' hidden') + '>٨ حروف على الأقل</div>' +
      '</div>' +
      '<div id="amsg" class="g2-msg" role="alert"></div>' +
      '<button class="g2-go" id="go" type="button">' + (up ? 'سجّل وابدأ' : 'ادخل') + '</button>' +
      '</div>' +
      '<button class="g2-forgot" id="fgt" type="button"' + (up ? ' hidden' : '') + '>نسيت كلمة المرور؟</button>' +
      '<button class="g2-switch" id="sw" type="button">' + (up ? 'عندي حساب بالفعل' : 'معييش حساب، اعمل حساب جديد') + '</button>';
  }
  function bindAuth(root, mode0, onUser) {
    root = root || document;
    var mode = mode0 || 'in', BUSY = 0, swapT = 0;
    var em = $('#em', root), pw = $('#pw', root), nm = $('#nm', root), msg = $('#amsg', root), goB = $('#go', root),
      eye = $('#eye', root), hint = $('#ph', root), nmw = $('#nmw', root), sw = $('#sw', root), form = $('#gform', root), tit = $('#gtit', root),
      un = $('#un', root), unk = $('#unk', root), unw = $('#unw', root), fgt = $('#fgt', root);
    var NEWUSER = null, UNOK = '', UNDT = 0;
    if (!em || !goB) return;
    function fld(el) { return el && el.closest ? el.closest('.g2-f') : null; }
    function clearErr() {
      if (msg) msg.textContent = '';
      [em, pw, nm].forEach(function (i) { var f = fld(i); if (f) f.classList.remove('bad'); });
    }
    function err(t, el) {
      if (msg) msg.textContent = t;
      var f = fld(el); if (f) f.classList.add('bad');
      if (el && el.focus) { try { el.focus(); } catch (e) {} }
    }
    function apply(m) {
      mode = m;
      var up = m === 'up';
      if (tit) tit.textContent = up ? 'إنشاء حساب' : 'دخول';
      if (sw) sw.textContent = up ? 'عندي حساب بالفعل' : 'معييش حساب، اعمل حساب جديد';
      if (fgt) fgt.hidden = up;
      if (nmw) { nmw.classList.toggle('on', up); nmw.style.display = up ? '' : 'none'; if (nm) nm.tabIndex = up ? 0 : -1; }
      if (unw) { unw.classList.toggle('on', up); unw.style.display = up ? '' : 'none'; unw.setAttribute('aria-hidden', up ? 'false' : 'true'); if (un) { un.tabIndex = up ? 0 : -1; un.disabled = !up; } }
      if (hint) { hint.hidden = true;
        if (pw && !hint.getAttribute('data-w')) { hint.setAttribute('data-w','1');
          pw.addEventListener('focus', function(){ if (mode === 'up') hint.hidden = false; });
          pw.addEventListener('input', function(){ if (pw.value) hint.hidden = false; });
          pw.addEventListener('blur', function(){ if (!pw.value) hint.hidden = true; });
        } }
      if (goB) goB.textContent = up ? 'سجّل وابدأ' : 'ادخل';
      if (pw) pw.setAttribute('autocomplete', up ? 'new-password' : 'current-password');
      clearErr();
    }
    function setMode(m, focus) {
      if (m === mode) { if (focus && nm && m === 'up') { try { nm.focus(); } catch (e) {} } return; }
      clearTimeout(swapT);
      if (form) form.classList.add('swap');
      if (tit) tit.style.opacity = '.25';
      swapT = setTimeout(function () {
        apply(m);
        if (form) form.classList.remove('swap');
        if (tit) tit.style.opacity = '';
        if (m === 'up' && nm && focus) setTimeout(function () { try { nm.focus(); } catch (e) {} }, 190);
      }, 150);
    }
    apply(mode);
    if (sw) sw.onclick = function () { setMode(mode === 'up' ? 'in' : 'up', 1); };
    if (fgt) fgt.onclick = function () { go('#/forgot'); };
    function unShow(kind, text) {
      if (!unk) return;
      unk.className = 'g2-unk' + (kind ? ' ' + kind : '');
      unk.textContent = text || '';
    }
    function unProbe() {
      clearTimeout(UNDT);
      UNOK = '';
      if (!un) return;
      var v = un.value.trim();
      if (!v) { unShow('', ''); return; }
      var bad = unBad(v);
      if (bad) { unShow('bad', bad); return; }
      unShow('', 'بنتأكد…');
      UNDT = setTimeout(function () {
        unCheck(v).then(function (d) {
          if (!un || un.value.trim() !== v) return;
          if (d && d.available) { UNOK = v.toLowerCase(); unShow('ok', 'متاح'); }
          else { UNOK = ''; unShow('bad', (d && d.reason) || 'الاسم مش متاح'); }
        });
      }, 450);
    }
    if (un) un.oninput = function () { var f = fld(un); if (f) f.classList.remove('bad'); if (msg && msg.textContent) msg.textContent = ''; unProbe(); };
    [em, pw, nm].forEach(function (i) {
      if (!i) return;
      i.oninput = function () { var f = fld(i); if (f) f.classList.remove('bad'); if (msg && msg.textContent) msg.textContent = ''; };
      i.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); goB.click(); } };
    });
    if (eye) eye.onclick = function () {
      var sh = pw.type === 'password'; pw.type = sh ? 'text' : 'password';
      eye.classList.toggle('on', sh); eye.setAttribute('aria-label', sh ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور');
    };
    goB.onclick = function () {
      if (BUSY) return;
      clearErr();
      var e = em.value.trim().toLowerCase(), p = pw.value, n = nm ? nm.value.trim() : '', uv = un ? un.value.trim() : '';
      if (NEWUSER) {
        var ub2 = unBad(uv);
        if (ub2) { err(ub2, un); return; }
        BUSY = 1; goB.disabled = true; goB.innerHTML = '<span class="sp"></span>ثواني...';
        unSet(uv).then(function (r) {
          BUSY = 0; goB.disabled = false; goB.textContent = 'سجّل وابدأ';
          if (r && r.ok) { var u0 = NEWUSER; NEWUSER = null; onUser(u0); return; }
          err((r && r.message) || 'مش عارف أحفظ اسم المستخدم', un);
        }).catch(function () { BUSY = 0; goB.disabled = false; goB.textContent = 'سجّل وابدأ'; err('النت قطع، جرّب تاني'); });
        return;
      }
      if (mode === 'up') {
        var ub0 = unBad(uv);
        if (ub0) { err(ub0, un); return; }
        if (!UNOK || UNOK !== uv.toLowerCase()) { unProbe(); err('استنى نتأكد من اسم المستخدم', un); return; }
      }
      if (!e) { err('اكتب البريد الإلكتروني', em); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) { err('البريد الإلكتروني ده مش مظبوط', em); return; }
      if (!p) { err('اكتب كلمة المرور', pw); return; }
      if (mode === 'up' && p.length < 8) { err('كلمة المرور لازم ٨ حروف على الأقل', pw); return; }
      BUSY = 1; goB.disabled = true; goB.classList.add('busy');
      var was = goB.textContent; goB.innerHTML = '<span class="sp"></span>ثواني...';
      em.disabled = pw.disabled = true; if (nm) nm.disabled = true; if (un) un.disabled = true;
      function done() {
        BUSY = 0; goB.disabled = false; goB.classList.remove('busy'); goB.textContent = was;
        em.disabled = pw.disabled = false; if (nm) nm.disabled = false; if (un) un.disabled = false;
      }
      post('/api/auth/' + (mode === 'up' ? 'register' : 'login'), { email: e, password: p, name: mode === 'up' ? n : undefined }).then(function (d) {
        if (d && d.user && mode === 'up') {
          unSet(uv).then(function (r) {
            done();
            if (r && r.ok) { onUser(d.user); return; }
            NEWUSER = d.user;
            err((r && r.message) || 'مش عارف أحفظ اسم المستخدم', un);
          }).catch(function () { done(); onUser(d.user); });
          return;
        }
        if (d && d.user) { done(); onUser(d.user); return; }
        done();
        var m = (d && d.message) || '';
        if (/باسورد|password/i.test(m)) err(m, pw);
        else if (/ايميل|إيميل|email|مسجل|مستخدم/i.test(m)) err(m, em);
        else err(m || 'البريد الإلكتروني أو كلمة المرور غلط', em);
      }).catch(function () { done(); err('النت قطع، جرّب تاني'); });
    };
  }

  var G2_WATCH = 0;
  function g2MotionWatch() {
    if (G2_WATCH) return;
    G2_WATCH = 1;
    document.addEventListener('visibilitychange', function () {
      document.documentElement.classList.toggle('g2-paused', !!document.hidden);
    });
  }
  function g2Count(el, to, reduce) {
    if (!el) return;
    if (reduce) { el.textContent = String(to); return; }
    var t0 = 0, dur = 950;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(to * e));
      if (p < 1) requestAnimationFrame(step);
    }
    el.textContent = '0';
    requestAnimationFrame(step);
  }

  function vWelcome() {
    var wv = /; wv\)|\bwv\b/.test(navigator.userAgent) || /ZakerApp/i.test(navigator.userAgent);
    var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    document.documentElement.classList.toggle('g2-nomotion', reduce);
    g2MotionWatch();
    render('<div class="gate2">' +
      '<div class="g2-breathe" aria-hidden="true"></div>' +
      '<div class="g2-inner">' +
      '<div class="g2-top">' +
      '<span class="g2-word">ذاكر</span>' +
      '<h1 class="g2-h">ذاكر من الامتحانات نفسها</h1>' +
      '<p class="g2-sub"><b id="g2num">11930</b> سؤال حقيقي بالسنة والدرس</p>' +
      '</div>' +
      '<div class="g2-sheet">' + authMarkup('up') +
      '<button class="g2-skip" id="gs" type="button">كمّل كضيف، من غير حساب</button>' +
      '<div class="g2-legal">بالمتابعة أنت موافق على <a href="/privacy.html">سياسة الخصوصية</a></div>' +
      '</div>' +
      '</div></div>', { noNav: true });
    var cpr = app.querySelector('.cpr'); if (cpr && cpr.parentNode) cpr.parentNode.removeChild(cpr);
    bindAuth(app, 'up', function (u) {
      afterAuth(u).then(function () { toast('أهلاً ' + (u.name || '')); go('#/'); route(); });
    });
    g2Count($('#g2num'), 11930, reduce);
    if (!wv) mountGoogle('gbtn', 'amsg');
    var gs = $('#gs');
    if (gs) gs.onclick = function () { S.seen = 1; S.guest = 1; S.owner = S.owner || ''; saveLocal(); go('#/'); route(); };
  }

  /* ---------- B: tracks, streak chip, subject progress ---------- */
  var TRACKS = [
    { id: 'sci', n: 'علمي علوم', d: 'فيزياء، كيمياء، أحياء، جيولوجيا' },
    { id: 'math', n: 'علمي رياضة', d: 'فيزياء، كيمياء، رياضة بحتة وتطبيقية' },
    { id: 'lit', n: 'أدبي', d: 'تاريخ، جغرافيا، فلسفة، علم النفس' }
  ];
  var COMMON_SUBS = ['عربي', 'إنجليزي', 'فرنساوي', 'ألماني', 'إيطالي', 'إسباني'];
  var TRACK_SUBS = {
    sci: ['فيزياء', 'كيمياء', 'أحياء', 'جيولوجيا'],
    math: ['فيزياء', 'كيمياء', 'الرياضيات البحتة', 'الرياضيات التطبيقية'],
    lit: ['تاريخ', 'جغرافيا', 'الفلسفة والمنطق', 'علم النفس والاجتماع', 'إحصاء']
  };
  /* كل مادة بتظهر مرة واحدة. التقسيم بيبان بس لما يكون فيه فرق حقيقي في المنهج:
     مواد كل الشعب، وبعدها اللي بيتشرك فيه العلميين، وبعدها اللي بيخص شعبة. */
  var SUB_GROUPS = [
    { id: 'all', n: 'مواد كل الشعب', mine: ['sci', 'math', 'lit'], list: ['عربي', 'إنجليزي'] },
    { id: 'sci', n: 'علمي علوم', mine: ['sci'], list: ['أحياء', 'جيولوجيا'] },
    { id: 'math', n: 'علمي رياضة', mine: ['math'], list: ['الرياضيات البحتة', 'الرياضيات التطبيقية'] },
    { id: 'sciboth', n: 'علمي علوم ورياضة', mine: ['sci', 'math'], list: ['فيزياء', 'كيمياء'] },
    { id: 'lit', n: 'أدبي', mine: ['lit'], list: ['تاريخ', 'جغرافيا', 'الفلسفة والمنطق', 'علم النفس والاجتماع', 'إحصاء'] },
    { id: 'lang', n: 'لغة أجنبية تانية', mine: [], list: ['فرنساوي', 'ألماني', 'إيطالي', 'إسباني'] },
    { id: '', n: 'مواد تانية', mine: [], list: ['التربية الدينية الإسلامية', 'التربية الدينية المسيحية', 'الاقتصاد', 'التربية الوطنية'] }
  ];
  function trackName() { for (var i = 0; i < TRACKS.length; i++) if (TRACKS[i].id === S.track) return TRACKS[i].n; return ''; }
  function coreList() { var ids = (TRACK_SUBS[S.track] || TRACK_SUBS.sci).slice(0, 4); return ids.concat(['عربي', 'إنجليزي']).map(function (n) { return sub(n); }); }
  function streakChip() {
    var n = streak();
    if (!n) return '<div class="chip zero" title="أيام متتالية">' + IC.flame + '<span class="zl">ابدأ سلسلة النهاردة</span></div>';
    return '<div class="chip num" title="أيام متتالية">' + IC.flame + ar(n) + '</div>';
  }
  function bring(p) {
    var size = 56, r = 24, c = 2 * Math.PI * r, off = c * (1 - p / 100);
    return '<div class="bring"><svg width="' + size + '" height="' + size + '" aria-hidden="true">' +
      '<circle cx="28" cy="28" r="' + r + '" fill="none" stroke="#e9e6dc" stroke-width="6"></circle>' +
      '<circle cx="28" cy="28" r="' + r + '" fill="none" stroke="#0e7c74" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"></circle></svg>' +
      '<span class="num">' + ar(p) + '٪</span></div>';
  }
  function trackSheet() {
    var cards = TRACKS.map(function (t) { return '<button class="btrack' + (S.track === t.id ? ' on' : '') + '" data-track="' + t.id + '"><span class="ic">' + IC.books + '</span><span><b>' + t.n + '</b><small>' + t.d + '</small></span></button>'; }).join('');
    sheet('<h2>اختار شعبتك</h2><div class="sub">هنعرض لك مواد شعبتك الأساسية بس، وتقدر تغيّرها في أي وقت.</div><div class="btracks">' + cards + '</div><button class="btn gold block" id="trok">تمام</button>', function (el) {
      var pick = S.track;
      $$('.btrack', el).forEach(function (b) { b.onclick = function () { pick = b.dataset.track; $$('.btrack', el).forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
      $('#trok', el).onclick = function () { if (pick) S.track = pick; save(); closeSheet(); route(); };
    });
  }
  function bCounts() {
    if (window.__CNT) return Promise.resolve(window.__CNT);
    if (!window.__BCOUNT) window.__BCOUNT = jget('/api/subjcounts').then(function (d) {
      var m = {}; (d.rows || []).forEach(function (r) { var o = m[r.subject] = m[r.subject] || { real: 0, ai: 0 }; if (r.ai) o.ai += (r.n || 0); else o.real += (r.n || 0); }); return m;
    }).catch(function () { return {}; });
    return window.__BCOUNT;
  }
  function bFill() {
    var cards = $$('.bsub-i'), rows = $$('.brow');
    if (!cards.length && !rows.length) return;
    bCounts().then(function (m) {
      cards.forEach(function (c) {
        var sn = c.dataset.s, t = m[sn] || {}, n = (t.real || 0) + (t.ai || 0), p = subjProgress(sn, n), pct = n ? Math.min(100, Math.round(p.done / n * 100)) : 0;
        var cnt = c.querySelector('.cnt'), dn = c.querySelector('.dn'), pc = c.querySelector('.bsub-pc'), bar = c.querySelector('.pb i');
        if (cnt) cnt.textContent = n ? ar(n) + ' سؤال' : 'قريب';
        if (dn) { if (p.done) { dn.textContent = ' · حليت ' + ar(p.done); dn.hidden = false; } else dn.hidden = true; }
        if (pc) pc.textContent = n ? ar(pct) + '٪' : '';
        if (bar) bar.style.width = pct + '%';
      });
      rows.forEach(function (r) {
        var sn = r.dataset.s, t = m[sn] || {}, n = (t.real || 0) + (t.ai || 0), p = subjProgress(sn, n), pct = n ? Math.min(100, Math.round(p.done / n * 100)) : 0;
        var cnt = r.querySelector('.cnt'), dn = r.querySelector('.dn'), pc = r.querySelector('.pc');
        if (cnt) cnt.textContent = n ? ar(n) + ' سؤال' : 'قريب';
        if (dn) { if (p.done) { dn.textContent = ' · حليت ' + ar(p.done); dn.hidden = false; } else dn.hidden = true; }
        if (pc) { pc.textContent = p.done ? ' · ' + ar(pct) + '٪ صح' : ''; pc.hidden = !p.done; }
      });
    });
  }

  function vHome() {
    var d = new Date(), g = d.getHours() < 12 ? 'صباح الخير' : d.getHours() < 18 ? 'مساء النور' : 'مساء الخير';
    var qn = 0, qok = 0; for (var qi in S.q) { qn++; if (S.q[qi].ok) qok++; }
    var tn = todayN(), goal = S.goal || 10, left = Math.max(0, goal - tn);
    var goalPct = goal ? Math.min(100, Math.round(tn / goal * 100)) : 0;
    var last = S.last, resume;
    if (last && qn) {
      resume = '<section class="bresume">' + bring(goalPct) + '<div class="btxt"><div class="bk">متابعة من حيث وقفت</div><h2>' + esc(last.title) + '</h2><div class="bs num">' + esc(last.sn) + ' · ' + (left ? 'فاضل ' + ar(left) + ' على هدف النهاردة' : 'خلّصت هدف النهاردة') + '</div></div></section>' +
        '<button class="btn gold bcta" id="resume">كمّل الدرس</button>';
    } else {
      resume = '<section class="bresume"><span class="bic">' + IC.lamp + '</span><div class="btxt"><div class="bk">أول خطوة</div><h2>ابدأ أول سؤال</h2><div class="bs num">هدفك النهاردة ' + ar(goal) + ' أسئلة بس</div></div></section>' +
        '<button class="btn gold bcta" id="pick">اختار المادة</button>';
    }
    var stats = '<div class="bstat3"><div><b class="num">' + ar(tn) + '</b><small>سؤال النهاردة</small></div><div><b class="num">' + (qn ? ar(Math.round(qok / qn * 100)) + '٪' : 'لسه') + '</b><small>نسبة الصح</small></div><div><b class="num">' + ar(streak()) + '</b><small>يوم متتالي</small></div></div>';
    var hint = S.track ? '' : '<button class="tracklink" id="picktrack"><span class="tl-i">' + IC.books + '</span><span class="tl-t"><b>اختار شعبتك</b><small>عشان نعرض لك موادك الأساسية بس</small></span><span class="tl-c">' + IC.back + '</span></button>';
    var subs = S.track ? coreList() : SUBJECTS.slice(0, 6);
    var grid = subs.map(function (s) { return '<button class="bsub-i" data-s="' + s.n + '"><span class="bsub-h"><b>' + esc(s.n) + '</b><span class="bsub-pc num"></span></span><span class="bsub-ct" id="mt-' + s.n + '"><span class="cnt num">…</span><span class="dn num" hidden></span></span><span class="pb"><i></i></span></button>'; }).join('');
    render(topbar(1) + '<div class="hello"><small>' + daysFull[d.getDay()] + ' ' + ar(d.getDate()) + ' ' + months[d.getMonth()] + '</small><h1>' + g + (S.name ? '، ' + esc(S.name) : '') + '</h1></div>' + '<div class="bhero"><div class="bcol">' + resume + '</div>' + stats + '</div>' + hint +
      '<div class="sec"><h3>الأدوات</h3><a href="#/tools">الكل</a></div><div class="trow">' +
      '<button class="tbtn" data-go="#/focus"><span style="color:#0e7c74">' + FI.focus + '</span>تركيز</button>' +
      '<button class="tbtn" data-go="#/notebook"><span style="color:#0e7c74">' + FI.book + '</span>الغلطات</button>' +
      '<button class="tbtn" data-go="#/exam"><span style="color:#0e7c74">' + FI.exam + '</span>امتحان</button>' +
      '<button class="tbtn" data-go="#/plan"><span style="color:#0e7c74">' + FI.cal + '</span>خطتي</button></div>' +
      '<div class="sec"><h3>موادك' + (S.track ? ' · ' + trackName() : '') + '</h3><a href="#/subjects">كل المواد</a></div><div class="bsub">' + grid + '</div>', { tab: 'home', still: true });
    if ($('#resume')) $('#resume').onclick = function () { openNodeByKey(last.sn, last.key); };
    if ($('#pick')) $('#pick').onclick = function () { go('#/subjects'); };
    if ($('#picktrack')) $('#picktrack').onclick = trackSheet;
    $$('.bsub-i').forEach(function (b) { b.onclick = function () { go('#/s/' + enc(b.dataset.s)); }; });
    bFill();
    bindTools(app);
  }

  function subjProgress(sn, tot) {
    var ok = 0, done = 0; for (var id in S.q) { var r = S.q[id]; if (r.s === sn) { done++; if (r.ok) ok++; } }
    return { ok: ok, done: done, pct: tot ? Math.min(100, Math.round(ok / tot * 100)) : 0 };
  }
  var SC = null;
  function fillCoverOne(s, t) {
    var el = document.getElementById('mt-' + s.n); if (!el) return;
    var n = (t.real || 0) + (t.ai || 0), p = subjProgress(s.n, n);
    var box = el.closest('.scard') || el.closest('.cover');
    if (box) { if (!n) box.classList.add('soon'); else box.classList.remove('soon'); }
    var cnt = el.querySelector('.cnt'), dn = el.querySelector('.dn'), bar = box ? box.querySelector('.pb i') : null;
    if (cnt) {
      cnt.textContent = n ? ar(n) + ' سؤال' : 'قريب';
      if (dn) { if (p.done) { dn.textContent = 'حليت ' + ar(p.done); dn.hidden = false; } else { dn.hidden = true; } }
      if (bar) bar.style.width = (n && p.done ? Math.min(100, Math.round(p.done / n * 100)) : 0) + '%';
      return;
    }
    el.textContent = n ? ar(n) + ' سؤال' : 'قريب';
    if (p.done) el.textContent += ' · حليت ' + ar(p.done);
  }
  function cntRefresh() {
    if (window.__CNTR) return; window.__CNTR = 1;
    setTimeout(function () {
      jget('/api/subjcounts').then(function (d) {
        var m = {};
        (d.rows || []).forEach(function (r) { var o = m[r.subject] = m[r.subject] || { real: 0, ai: 0 }; if (r.ai) o.ai += (r.n || 0); else o.real += (r.n || 0); });
        if (JSON.stringify(m) !== JSON.stringify(SC)) { SC = m; SUBJECTS.forEach(function (s) { fillCoverOne(s, m[s.n] || {}); }); }
      }).catch(function () {});
    }, 4000);
  }
  function fillCovers() {
    if (!SC && window.__CNT) { SC = window.__CNT; cntRefresh(); }
    if (SC) { SUBJECTS.forEach(function (s) { fillCoverOne(s, SC[s.n] || {}); }); return; }
    jget('/api/subjcounts').then(function (d) {
      var m = {};
      (d.rows || []).forEach(function (r) { var o = m[r.subject] = m[r.subject] || { real: 0, ai: 0 }; if (r.ai) o.ai += (r.n || 0); else o.real += (r.n || 0); });
      SC = m;
      SUBJECTS.forEach(function (s) { fillCoverOne(s, m[s.n] || {}); });
    }).catch(function () {
      SUBJECTS.forEach(function (s) { totals(s.n).then(function (t) { fillCoverOne(s, t); }); });
    });
  }
  function weakList() {
    var el0 = $('#weak'); if (!el0) return;
    if (!Object.keys(S.q).length) { el0.innerHTML = ''; return; }
    var by = {}; for (var id in S.q) { var r = S.q[id]; if (!r.k) continue; var k = r.s + '|' + r.k, o = by[k] = by[k] || { s: r.s, k: r.k, t: r.t, n: 0, bad: 0 }; o.n++; if (!r.ok) o.bad++; }
    var arr = Object.keys(by).map(function (k) { return by[k]; }).filter(function (o) { return o.n >= 3 && o.bad / o.n >= .4; }).sort(function (a, b) { return b.bad / b.n - a.bad / a.n; }).slice(0, 4);
    var el = $('#weak'); if (!el) return;
    el.innerHTML = '<div class="sec"><h3>محتاج مراجعة</h3></div>' + (arr.length ? '<div class="list">' + arr.map(function (o) { return '<button class="li" data-s="' + esc(o.s) + '" data-k="' + esc(o.k) + '"><span class="dot" style="background:' + sub(o.s).c + '"></span><span class="t"><b>' + esc(o.t || o.k) + '</b><small>' + esc(o.s) + '</small></span><span class="pc num">' + ar(Math.round(o.bad / o.n * 100)) + '٪ غلط</span></button>'; }).join('') + '</div>' : '<div class="empty">لسه مفيش. أول ما تحل كام سؤال هنوريك الدروس اللي تحتاج رجوع.</div>');
    $$('.li', el).forEach(function (b) { b.onclick = function () { openNodeByKey(b.dataset.s, b.dataset.k); }; });
  }

  function vSubjects() {
    var h = '';
    SUB_GROUPS.forEach(function (g) {
      var list = g.list.map(function (n) { return SUBJECTS.filter(function (x) { return x.n === n; })[0]; }).filter(Boolean);
      if (!list.length) return;
      h += '<div class="btrackhead"><h2>' + g.n + '</h2>' + (g.mine.indexOf(S.track) >= 0 ? '<span class="btag">شعبتك</span>' : '') + '</div><div class="brows">' +
        list.map(function (s) { return '<button class="brow" data-s="' + s.n + '"><span class="n ic">' + gl(s.g) + '</span><span class="b"><b>' + esc(s.n) + '</b><small class="num" id="mt-' + s.n + '"><span class="cnt num">…</span><span class="dn num" hidden></span><span class="pc num" hidden></span></small></span><span class="hg">' + IC.back + '</span></button>'; }).join('') + '</div>';
    });
    render(topbar() + '<div class="hello"><h1>المواد</h1><small>اختار المادة وبعدها الدرس</small></div>' + h, { tab: 'subjects' });
    $$('.brow').forEach(function (b) { b.onclick = function () { go('#/s/' + enc(b.dataset.s)); }; });
    bFill();
  }

  var SUBJ_NODES = {};
  function vSubject(sn) {
    var s = sub(sn);
    render('<div class="sh" style="background:' + s.c + '"><span class="gl">' + gl(s.g) + '</span><button class="bk" id="bk">' + IC.back + '</button><h1>' + esc(sn) + '</h1><p id="sp">بنجهّز الدروس…</p><div class="mix" id="mix"></div><div class="legend" id="lg"></div></div><div id="path"><div class="sk" style="margin-top:20px"></div><div class="sk"></div><div class="sk"></div></div>', { tab: 'subjects' });
    $('#bk').onclick = function () { go('#/subjects'); };
    loadSubject(sn).then(function (A) {
      if (!$('#path')) return;
      var nodes = nodesFor(sn, A); SUBJ_NODES[sn] = nodes;
      var tot = 0, lv = [0, 0, 0, 0, 0]; nodes.forEach(function (n) { tot += n.qs.length; lv[stat(n.qs).lv]++; });
      var allq = [].concat.apply([], nodes.map(function (n) { return n.qs; })), st = stat(allq);
      $('#sp').textContent = ar(tot) + ' سؤال في ' + ar(nodes.length) + ' درس · حليت صح ' + ar(st.ok);
      $('#mix').innerHTML = [4, 3, 2, 1].map(function (l) { return '<i style="width:' + (nodes.length ? lv[l] / nodes.length * 100 : 0) + '%;background:' + ['', '#e3d5ad', '#9fc3b6', '#3f8f87', '#fff'][l] + '"></i>'; }).join('');
      $('#lg').innerHTML = '<span><s style="background:#fff"></s>مُتقن ' + ar(lv[4]) + '</span><span><s style="background:#3f8f87"></s>متمكّن ' + ar(lv[3]) + '</span><span><s style="background:#9fc3b6"></s>فاهم ' + ar(lv[2]) + '</span><span><s style="background:#e3d5ad"></s>بدأت ' + ar(lv[1]) + '</span>';
      var lgc = document.getElementById('lg');
      if (lgc && !document.getElementById('lgi')) { var lgb = document.createElement('button'); lgb.className = 'lgi'; lgb.id = 'lgi'; lgb.type = 'button'; lgb.textContent = '؟'; lgb.setAttribute('aria-label', 'إزاي بيتحسب مستواك؟'); lgc.appendChild(lgb); }
      $('#lgi').onclick = function () {
        sheet('<h2>إزاي بيتحسب مستواك؟</h2><div class="sub">المستوى بيتحسب من نسبة اللي بتحله صح في الدرس.</div><ul class="lgl"><li><s style="background:#c8962a"></s><b>مُتقن</b><span>٨٥٪ وأكتر</span></li><li><s style="background:#3f8f87"></s><b>متمكّن</b><span>٥٥–٨٥٪</span></li><li><s style="background:#9fc3b6"></s><b>فاهم</b><span>٢٥–٥٥٪</span></li><li><s style="background:#e3d5ad"></s><b>بدأت</b><span>أقل من ٢٥٪</span></li></ul>');
      };
      if (!nodes.length) { $('#path').innerHTML = '<div class="empty" style="margin-top:22px">' + 'لسه مفيش أسئلة في المادة دي.' + '</div>'; return; }
      var next = -1; nodes.forEach(function (n, i) { if (next < 0 && stat(n.qs).lv < 3) next = i; });
      var h = '', lastCi = -2, offs = [0, 26, 48, 26, 0, -0], c = 0;
      nodes.forEach(function (n, i) {
        if (n.chap && n.ci !== lastCi) { if (lastCi !== -2) h += '</div>'; lastCi = n.ci; c = 0; h += '<div class="chap"><span class="n">' + (n.ci < 0 ? 'عام' : 'الباب ' + ar(n.ci + 1)) + '</span><b>' + esc(String(n.chap).replace(/^[^:]{0,22}:\s*/, '')) + '</b></div><div class="trail">'; }
        var q = stat(n.qs), off = offs[c % 5]; c++;
        h += '<button class="nd' + (q.lv >= 3 ? ' done' : '') + (i === next ? ' next' : '') + '" data-i="' + i + '" style="--sc:' + s.c + ';--p:' + q.p + '"><span class="c" style="--off:' + off + '"><span class="rg"></span><span class="in num">' + (q.lv >= 3 ? IC.check.replace('<svg', '<svg width="26" height="26"') : ar(c)) + '</span></span><span class="tx"><b>' + esc(n.title) + '</b><small>' + ar(q.n) + ' سؤال' + (q.done ? ' · ' + MNAME[q.lv] : '') + '</small><span class="lvl">' + [1, 2, 3, 4].map(function (l) { return '<i class="' + (q.lv >= l ? 'f' : '') + '"></i>'; }).join('') + '</span></span></button>';
      });
      $('#path').innerHTML = h + '</div>';
      $$('.nd').forEach(function (b) { b.onclick = function () { openNode(sn, nodes[+b.dataset.i]); }; });
      drawRiver();
      var nx = $('.nd.next'); if (nx) setTimeout(function () { var r = nx.getBoundingClientRect(); if (r.top > innerHeight * .7) window.scrollTo({ top: scrollY + r.top - innerHeight * .4, behavior: 'smooth' }); }, 250);
    }).catch(function () { var p = $('#path'); if (p) p.innerHTML = '<div class="empty" style="margin-top:22px">النت واقف. جرّب تاني.<br><br><button class="btn" id="rt">حاول تاني</button></div>'; if ($('#rt')) $('#rt').onclick = function () { D[sn] = null; vSubject(sn); }; });
  }
  function drawRiver() {
    $$('.trail').forEach(function (t) {
      var cs = $$('.c', t); if (cs.length < 2) return; var tr = t.getBoundingClientRect(), pts = cs.map(function (c) { var r = c.getBoundingClientRect(); return [r.left - tr.left + r.width / 2, r.top - tr.top + r.height / 2]; });
      var d = 'M' + pts[0][0] + ' ' + pts[0][1]; for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], my = (a[1] + b[1]) / 2; d += ' C' + a[0] + ' ' + my + ' ' + b[0] + ' ' + my + ' ' + b[0] + ' ' + b[1]; }
      var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'riv'); s.innerHTML = '<path d="' + d + '" fill="none" stroke="#cfc4ac" stroke-width="5" stroke-dasharray="2 11" stroke-linecap="round"/>'; t.insertBefore(s, t.firstChild);
    });
  }
  function openNodeByKey(sn, key) { go('#/s/' + enc(sn)); loadSubject(sn).then(function (A) { var nodes = nodesFor(sn, A), n = nodes.filter(function (x) { return x.key === key; })[0]; if (n) setTimeout(function () { openNode(sn, n); }, 80); }); }

  function openNode(sn, n) {
    var s = sub(sn), st = stat(n.qs), cnt = [0, 0, 0, 0]; n.qs.forEach(function (q) { cnt[q._t]++; });
    var tier = S.tier;
    sheet('<h2>' + esc(n.title) + '</h2><div class="sub">' + esc(sn) + ' · ' + ar(st.n) + ' سؤال · ' + (st.done ? 'حليت ' + ar(st.done) + ' وصح ' + ar(st.ok) : 'لسه ما بدأتش') + '</div><div class="tiers" style="--sc:' + s.c + '">' + TIERS.map(function (t) { return '<button class="tier' + (t.k === tier ? ' on' : '') + '" data-t="' + t.k + '">' + t.n + '<small>' + t.d + '<br>' + ar(cnt[t.k]) + ' سؤال</small></button>'; }).join('') + '</div>' + '' + '<button class="btn gold block" id="st">ابدأ الجولة</button>', function (el) {
      $$('.tier', el).forEach(function (b) { b.onclick = function () { tier = +b.dataset.t; S.tier = tier; save(); $$('.tier', el).forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
      $('#st', el).onclick = function () { closeSheet(); startRun(sn, n, tier); };
    });
  }

  /* ---------- play (normal / calm focus / exam / mixed) ---------- */
  var run = null;
  function pickRound(n, tier, size) {
    var pool = n.qs.filter(function (q) { return q._t === tier; }); if (pool.length < size) pool = pool.concat(shuffle(n.qs.filter(function (q) { return q._t !== tier && Math.abs(q._t - tier) === 1; }))); if (pool.length < size) pool = n.qs.slice();
    var uns = shuffle(pool.filter(function (q) { return !S.q[q.id]; })), wr = shuffle(pool.filter(function (q) { return S.q[q.id] && !S.q[q.id].ok; })), rt = shuffle(pool.filter(function (q) { return S.q[q.id] && S.q[q.id].ok; }));
    return uns.concat(wr, rt).slice(0, size);
  }
  function startCustom(o) {
    if (!o.qs || !o.qs.length) { toast('مفيش أسئلة هنا'); return; }
    o.qs.forEach(function (q) { if (!q._s) q._s = q.subject || o.sn || ''; });
    run = { sn: o.sn || '', n: { key: o.key || '*', title: o.title || '', qs: o.nodeQs || o.qs }, tier: o.tier || 2, qs: o.qs, i: 0, sel: null, checked: false, res: [], s: { c: o.color || (o.sn ? sub(o.sn).c : '#0e4a5a') }, mode: o.mode || 'normal', back: o.back || ('#/s/' + enc(o.sn || '')), t0: Date.now(), secs: o.secs || 0, ans: {}, small: o.small };
    if (run.mode === 'normal' && o.sn) { S.last = { sn: o.sn, key: run.n.key, title: run.n.title }; save(); }
    if ((location.hash || '') === '#/play') vPlay(); else go('#/play');
  }
  function startRun(sn, n, tier, qs) { startCustom({ sn: sn, key: n.key, title: n.title, tier: tier, qs: qs || pickRound(n, tier, 8), nodeQs: n.qs, mode: 'normal' }); }
  var PAPER_NOTES = { 'chm2025-gm2': 'الورقة ناقصة · 17 سؤال من صور موبايل', 'phs2022-gm1': 'الورقة ناقصة · 41 سؤال', 'psy2022-gm1': 'الورقة ناقصة · 26 سؤال', 'geo2022-gm1': 'الورقة ناقصة · 37 من 50 سؤال، الخرايط ناقصة', 'phy2026-gm2': 'الورقة ناقصة جدًا · 8 أسئلة من 46', 'chm2026-gm2': 'الورقة ناقصة · 29 من 46 سؤال' };
  function paperNote(q) { var m = /^(.*)-\d+$/.exec(q.id || ''); return m && PAPER_NOTES[m[1]] ? PAPER_NOTES[m[1]] : ''; }
  function srcStamp(q) {
    if (q.src === 'ai') return '<span class="stamp ai">تدريب بالذكاء الاصطناعي</span>';
    var g = /استرشادي/.test(q.session || ''), ss = q.session && !/استرشادي/.test(q.session) && q.session.length <= 14 ? ' · ' + ard(esc(q.session)) : '';
    var unc = q.src === 'na' || q.src === 'unv';
    var pn = paperNote(q), lc = /ثقة أقل/.test(q.explanation || '');
    return '<span class="stamp' + (unc ? ' unc' : '') + '">' + (unc ? 'إجابة غير مؤكدة' : g ? 'نموذج استرشادي' : 'ثانوية عامة') + (q.year ? ' ' + ar(q.year) : '') + ss + '</span>' + (lc ? '<span class="stamp unc" style="margin-inline-start:6px">ثقة أقل</span>' : '') + (pn ? '<span class="stamp unc" style="margin-inline-start:6px">' + esc(pn) + '</span>' : '');
  }
  var exT = null;
  function qk(q){ var k=q.kind||''; if(k==='truefalse'||k==='fill'||k==='match'||k==='essay'||k==='mcq') return k; return (q.a||q.b||q.c||q.d)?'mcq':'essay'; }
  function normAr(s){ s=String(s==null?'':s).toLowerCase(); s=s.replace(/[\u064B-\u0652\u0640]/g,'').replace(/[\u0623\u0625\u0622\u0671]/g,'\u0627').replace(/\u0649/g,'\u064A').replace(/\u0629/g,'\u0647'); s=s.replace(/[^\u0621-\u064A0-9a-z]+/g,' ').replace(/\s+/g,' ').trim(); return s; }
  function lev(a,b){ var m=a.length,n=b.length,i,j,d=[]; for(i=0;i<=m;i++){d[i]=[i];} for(j=0;j<=n;j++){d[0][j]=j;} for(i=1;i<=m;i++){for(j=1;j<=n;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a.charAt(i-1)===b.charAt(j-1)?0:1));}} return d[m][n]; }
  function closeAns(x,y){ var a=normAr(x),b=normAr(y); if(!a||!b) return false; if(a===b) return true; if(a.indexOf(b)>=0||b.indexOf(a)>=0) return true; return lev(a,b)<=1; }
  function modelOf(q){ var k=qk(q); if(k==='fill'||k==='match') return q.a||''; if(q.answer&&String(q.answer).length>1&&k!=='mcq'&&k!=='truefalse') return String(q.answer); return q.explanation||''; }
  var TKSTYLE='width:100%;box-sizing:border-box;border:1px solid #d8d8e0;border-radius:14px;padding:12px;font:inherit;font-size:16px;line-height:1.7;background:#fff;resize:vertical';
  function matchBody(b) {
    var t = String(b || '');
    if (t.indexOf('@@COL') >= 0) {
      var blocks = t.split('@@COL');
      var head = blocks.shift() || '';
      var cols = blocks.map(function (blk) {
        var lines = blk.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
        var title = '';
        if (lines.length && lines[0].indexOf('##') === 0) title = lines.shift().slice(2).trim();
        return { t: title, items: lines };
      }).filter(function (c) { return c.items.length; });
      var n = cols.length || 1;
      var colHtml = cols.map(function (c, ci) {
        return '<div style="flex:1 1 150px;min-width:0;font-size:14px;line-height:1.85' + (ci ? ';border-inline-start:1px solid #e6e6e6;padding-inline-start:10px' : '') + '">'
          + (c.t ? '<div style="font-weight:700;margin-bottom:6px">' + iso(c.t) + '</div>' : '')
          + c.items.map(function (x) { return '<div style="margin-bottom:6px">' + iso(x) + '</div>'; }).join('') + '</div>';
      }).join('');
      return iso(head) + '<div style="display:flex;flex-wrap:wrap;gap:10px 12px;margin-top:10px;align-items:flex-start">' + colHtml + '</div>';
    }
    var i = t.lastIndexOf('المجموعة (ب)');
    if (i < 0) return iso(t);
    var left = t.slice(0, i), right = t.slice(i).replace('المجموعة (ب)', '');
    var parts = left.split(' / '), head2 = parts.shift() || '';
    var rows = [], re = /\(([أبجدوز]|هـ)\)\s*([^()]*)/g, m;
    while ((m = re.exec(right)) !== null) rows.push('(' + m[1] + ') ' + m[2].trim());
    return iso(head2) + '<div style="display:flex;gap:12px;margin-top:10px;align-items:flex-start"><div style="flex:1 1 0;min-width:0;font-size:14px;line-height:1.9">' + parts.map(function (x) { return '<div style="margin-bottom:6px">' + iso(x.trim()) + '</div>'; }).join('') + '</div><div style="flex:0 0 42%;font-size:14px;line-height:1.9;border-inline-start:1px solid #e6e6e6;padding-inline-start:10px">' + rows.map(function (x) { return '<div>' + iso(x) + '</div>'; }).join('') + '</div></div>';
  }
  function tkBox(kd,val){ if(kd==='essay') return '<textarea id="tk" rows="4" placeholder="\u0627\u0643\u062a\u0628 \u0625\u062c\u0627\u0628\u062a\u0643\u2026" style="'+TKSTYLE+'">'+esc(val||'')+'</textarea>'; return '<input id="tk" type="text" autocomplete="off" value="'+esc(val||'')+'" placeholder="'+(kd==='match'?'\u0627\u0643\u062a\u0628 \u0627\u0644\u062a\u0648\u0635\u064a\u0644\u060c \u0645\u062b\u0627\u0644: \u0661-\u062c\u060c \u0662-\u062f\u2026':'\u0627\u0643\u062a\u0628 \u0625\u062c\u0627\u0628\u062a\u0643\u2026')+'" style="'+TKSTYLE+'">'; }
  function fitFoot() {
    var sq = document.querySelector('.sheetq');
    if (!sq) return;
    var fb = document.getElementById('fb'), grow = document.querySelector('.play > .grow');
    if (fb) { sq.style.paddingBottom = '6px'; sq.style.marginBottom = '0px'; if (grow) grow.style.display = 'none'; return; }
    sq.style.marginBottom = '';
    if (grow) grow.style.display = '';
    var f = document.getElementById('foot');
    if (!f) return;
    var h = Math.round(f.getBoundingClientRect().height);
    if (h > 0) sq.style.paddingBottom = (h + 14) + 'px';
  }
  function mmss(s) { s = Math.max(0, Math.round(s)); return ar(Math.floor(s / 60)) + ':' + (s % 60 < 10 ? '0' : '') + ar(s % 60); }
  function vPlay() {
    clearInterval(exT);
    if (!run) return go('#/subjects');
    if (run.i >= run.qs.length) return vEnd();
    if (run.mode === 'exam') return examQ();
    var q = run.qs[run.i], c = run.s.c, tot = run.qs.length, calm = run.mode === 'calm', exam = run.mode === 'exam';
    var segs = ''; for (var i = 0; i < tot; i++) segs += '<i class="' + (i < run.i ? (exam ? 'd' : run.res[i] ? 'd' : 'w') : i === run.i ? 'cur' : '') + '"></i>';
    var _kd = qk(q);
    var opts = (_kd === 'fill' || _kd === 'match' || _kd === 'essay') ? tkBox(_kd, '') : KEYS.map(function (k, i) { if (q[k] == null || q[k] === '') return ''; return '<button class="op" data-k="' + k + '"><span class="bub">' + LET[i] + '</span><span class="tx">' + optHtml(q[k]) + '</span></button>'; }).join('');
    var lbl = run.mode === 'mixed' || !run.n.title ? (q._s || '') : run.n.title;
    render('<div class="play' + (calm ? ' calm' : '') + '" style="--sc:' + c + '"><div class="pt"><button class="x" id="x">' + IC.close + '</button><div class="segs">' + segs + '</div>' + (exam ? '<span class="ct num" id="tm">' + mmss(run.secs - (Date.now() - run.t0) / 1000) + '</span>' : '<span class="ct num">' + ar(run.i + 1) + '/' + ar(tot) + '</span>') + '</div><div class="sheetq">' + (calm ? '' : '<div class="qh">' + srcStamp(q) + '<span>' + esc(lbl.length > 26 ? lbl.slice(0, 26) + '…' : lbl) + '</span></div>') + '<div class="qb">' + (qk(q) === 'match' ? matchBody(stripFigMarkers(q.body)) : qbParas(q.body)) + figBlock(q) + '</div><div class="opts" id="opts">' + opts + '</div></div><div class="grow"></div><div class="foot" id="foot"><button class="btn gold block" id="ck" disabled>' + (exam ? 'التالي' : 'تحقق') + '</button><div class="skrow"><button class="skip" id="sk">' + (exam ? 'سيب السؤال ده' : calm ? 'عدّي السؤال ده' : 'معرفش، عدّي') + '</button>' + (calm ? '<button class="skip" id="pz">استراحة</button>' : '') + '</div></div></div>', { noNav: true });
    if (exam) { exT = setInterval(function () { var left = run.secs - (Date.now() - run.t0) / 1000, el = $('#tm'); if (!el) { clearInterval(exT); return; } if (left <= 0) { clearInterval(exT); run.i = run.qs.length; vEnd(); return; } el.textContent = mmss(left); }, 500); }
    $('#x').onclick = function () { sheet('<h2>تخرج من الجولة؟</h2><div class="sub">اللي حليته اتحفظ.</div><button class="btn block" id="yes">اخرج</button><button class="skip" id="no">كمّل</button>', function (el) { $('#yes', el).onclick = function () { closeSheet(); clearInterval(exT); var b = run.back; run = null; go(b); }; $('#no', el).onclick = closeSheet; }); };
    $$('.op').forEach(function (b) { b.onclick = function () { if (run.checked) return; run.sel = b.dataset.k; $$('.op').forEach(function (x) { x.classList.toggle('sel', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false'); }); $('#ck').disabled = false; }; });
    if ($('#tk')) { $('#tk').oninput = function () { var v = String(this.value || '').trim(); $('#ck').disabled = !v; $('#ck').textContent = (_kd === 'essay') ? '\u0634\u0648\u0641 \u0627\u0644\u0625\u062c\u0627\u0628\u0629' : '\u062a\u062d\u0642\u0642'; }; }
    $('#ck').onclick = function () { check(q); };
    $('#sk').onclick = function () { run.sel = '-'; check(q, true); };
    if ($('#pz')) $('#pz').onclick = function () { calmBreak('mid'); };
    run.tq = Date.now();
  }
  function examQ() {
    clearInterval(exT);
    var r = run, q = r.qs[r.i]; if (!q) return finishExam();
    render('<div class="play" style="--sc:'+r.s.c+'"><div class="pt"><button class="x" id="submitex">سلّم</button><div style="flex:1;text-align:center">'+ar(r.i+1)+' / '+ar(r.qs.length)+'</div><span class="ct num" id="tm"></span></div><div class="exdots">'+r.qs.map(function(x,i){return '<button data-i="'+i+'" class="'+(r.ans[x.id]?'answered ':'')+(i===r.i?'current':'')+'">'+ar(i+1)+'</button>';}).join('')+'</div><div class="sheetq"><div class="qh">'+srcStamp(q)+'<span>'+esc(q._s||r.sn)+'</span></div><div class="qb">'+(qk(q)==='match'?matchBody(stripFigMarkers(q.body)):qbParas(q.body))+figBlock(q)+'</div><div class="opts">'+(function(){var kd=qk(q);if(kd!=='mcq'&&kd!=='truefalse')return tkBox(kd,r.ans[q.id]&&r.ans[q.id]!=='-'?r.ans[q.id]:'');return KEYS.map(function(k,i){return q[k]?'<button class="op'+(r.ans[q.id]===k?' sel':'')+'" data-k="'+k+'"><span class="bub">'+LET[i]+'</span><span class="tx">'+iso(q[k])+'</span></button>':'';}).join('');})()+'</div></div><div class="grow"></div><div class="foot"><button class="btn gold block" id="nextx">'+(r.i===r.qs.length-1?'سلّم الامتحان':'التالي')+'</button>'+(r.i?'<button class="skip" id="prevx">السابق</button>':'')+'</div></div>',{noNav:true});
    $$('.op').forEach(function(b){b.onclick=function(){r.ans[q.id]=b.dataset.k; $$('.op').forEach(function(x){x.classList.toggle('sel',x===b);x.setAttribute('aria-checked',x===b?'true':'false');});};});
    if($('#tk')){var _t=$('#tk');_t.oninput=function(){var v=String(this.value||'');r.ans[q.id]=v;var d=$$('.exdots button')[r.i];if(d)d.classList.toggle('answered',!!v.trim());};}
    $$('.exdots button').forEach(function(b){b.onclick=function(){r.i=+b.dataset.i;examQ();};});
    $('#nextx').onclick=function(){if(r.i===r.qs.length-1) confirmExam(); else {r.i++;examQ();}};
    if($('#prevx')) $('#prevx').onclick=function(){r.i--;examQ();};
    $('#submitex').onclick=confirmExam;
    function tick(){var left=r.secs-(Date.now()-r.t0)/1000; if(left<=0)return finishExam();if($('#tm'))$('#tm').textContent=mmss(left);else clearInterval(exT);}
    tick();exT=setInterval(tick,500);
  }
  function confirmExam(){var left=run.qs.filter(function(q){return !run.ans[q.id];}).length;sheet('<h2>تسلّم الامتحان؟</h2><div class="sub">'+(left?'فاضل '+ar(left)+' سؤال من غير إجابة.':'راجع إجاباتك لو لسه معاك وقت.')+'</div><button class="btn block" id="sx">سلّم</button><button class="skip" id="cx">كمّل</button>',function(el){$('#sx',el).onclick=function(){closeSheet();finishExam();};$('#cx',el).onclick=closeSheet;});}
  function finishExam(){clearInterval(exT);if(!run||run.done)return;run.done=true;run.res=[];run.qs.forEach(function(q,i){if(q.answer==='?'){run.res[i]=null;return;}var kd=qk(q);if(kd==='essay'||kd==='match'){run.res[i]=null;return;}var ok;if(kd==='fill'){var v=run.ans[q.id];ok=!!v&&v!=='-'&&closeAns(v,modelOf(q));}else{ok=run.ans[q.id]===q.answer;}run.res[i]=ok;record(q,ok);});run.i=run.qs.length;S.lastExam=Date.now();try{var _t=run.qs.length,_c=0;run.res.forEach(function(x){if(x===true)_c++;});S.px=(S.px||[]).concat([{subject:run.sn||'',total:_t,correct:_c,seconds:Math.round((Date.now()-run.t0)/1000),ts:Math.floor(Date.now()/1000)}]);if(S.px.length>20)S.px=S.px.slice(-20);}catch(e){}save();vEnd();}

  var BASE_N = 10;
  function record(q, ok) {
    var sn = q._s || run && run.sn || '', r = S.q[q.id] || { n: 0 };
    r.n++; r.ok = ok ? 1 : 0; r.s = sn; r.k = (run && run.mode === 'normal' && run.n.key !== '*' ? run.n.key : (CUR && MAPX ? keyOf(sn, q) : 'g*')); r.t = (run && run.mode === 'normal' && run.n.key !== '*' ? run.n.title : (CUR ? titleOf(sn, r.k) : '')); r.at = Date.now(); S.q[q.id] = r;
    r.cw = 0;
    S.days[dkey()] = (S.days[dkey()] || 0) + 1;
    var da = S.dayacc = S.dayacc || {}, dk0 = dkey(), dd = da[dk0] = da[dk0] || { n: 0, c: 0 }; dd.n++; if (ok) dd.c++;
    var b = S.base = S.base || {}, bb = b[sn] = b[sn] || { n: 0, c: 0 }; if (bb.n < BASE_N) { bb.n++; if (ok) bb.c++; }
    var rc = S.rec = S.rec || {}, rr = rc[sn] = rc[sn] || []; rr.push(ok ? 1 : 0); if (rr.length > 20) rr.shift();
    save();
  }
  function titleOf(sn, key) {
    if (key === 'g*') return 'أسئلة عامة في المادة'; if (/^g\d+$/.test(key)) return 'أسئلة عامة في الباب';
    var C = (CUR && CUR[sn]) || []; for (var i = 0; i < C.length; i++) for (var k = 0; k < C[i].lessons.length; k++) if (C[i].lessons[k].id === key) return C[i].lessons[k].t; return key;
  }
  function check(q, skipped) {
    run.checked = true;
    var _k = qk(q);
    if (_k === 'fill' || _k === 'match' || _k === 'essay') {
      var el = $('#tk'), val = el ? String(el.value || '').trim() : '', model = modelOf(q), okT = false, skp = skipped || !val;
      if (_k === 'fill') okT = !skp && closeAns(val, model);
      run.res[run.i] = (_k === 'essay' || _k === 'match') ? null : okT; run.ans[q.id] = val || '-';
      if (run.mode === 'exam') { run.i++; run.sel = null; run.checked = false; return vPlay(); }
      if (_k === 'fill') record(q, okT);
      if (el) { el.disabled = true; el.style.background = '#f6f4ee'; }
      var fT = $('#foot'); if (!fT) return;
      var hT = _k === 'essay' ? 'شوف إجابتك' : okT ? '\u062a\u0645\u0627\u0645 \u0643\u062f\u0647' : skp ? '\u0639\u0627\u062f\u064a\u060c \u0634\u0648\u0641 \u0627\u0644\u0625\u062c\u0627\u0628\u0629' : '\u0642\u0631\u064a\u0628\u060c \u0634\u0648\u0641 \u0627\u0644\u0625\u062c\u0627\u0628\u0629';
      var lT = run.i === run.qs.length - 1;
      fT.outerHTML = '<div class="fb ' + (okT ? 'ok' : 'no') + '" id="fb"><h3>' + hT + '</h3>' + (_k === 'essay' ? '<div class="ex"><span class="lab">إجابتك</span>' + (val ? iso(val) : '<span class="muted">سيبتها</span>') + '</div>' : '') + (model ? '<div class="ex"><span class="lab">\u0627\u0644\u0625\u062c\u0627\u0628\u0629 \u0627\u0644\u0646\u0645\u0648\u0630\u062c\u064a\u0629</span>' + iso(model) + '</div>' : '') + (q.explanation && _k !== 'essay' ? '<div class="ex"><span class="lab">\u0644\u064a\u0647\u061f</span>' + iso(q.explanation) + '</div>' : '') + '<div class="fbt"><button class="why" id="ask">\u0627\u0633\u0623\u0644 \u0627\u0644\u0645\u0633\u0627\u0639\u062f</button></div><div id="exb"></div><button class="btn block" id="nx">' + (lT ? '\u062e\u0644\u0651\u0635\u062a' : '\u0627\u0644\u062a\u0627\u0644\u064a') + '</button></div>';
      $('#ask').onclick = function () { var b = $('#exb'); b.innerHTML = '<div class="ex"><span class="lab">\u0627\u0644\u0645\u0633\u0627\u0639\u062f</span>\u0628\u0641\u0643\u0631 \u0645\u0639\u0627\u0643\u2026 \u062b\u0648\u0627\u0646\u064a</div>'; post('/api/ask', { qid: q.id }).then(function (d) { var t = d.answer ? String(d.answer).replace(/[\u3000-\u9fff\uac00-\ud7af\u0400-\u04ff]/g, '') : (d.message || '\u0627\u0644\u0645\u0633\u0627\u0639\u062f \u0645\u0634 \u0645\u062a\u0627\u062d \u062f\u0644\u0648\u0642\u062a\u064a\u060c \u062c\u0631\u0651\u0628 \u062a\u0627\u0646\u064a.'); b.innerHTML = '<div class="ex"><span class="lab">\u0627\u0644\u0645\u0633\u0627\u0639\u062f \u00b7 \u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064a\u060c \u0645\u0645\u0643\u0646 \u064a\u063a\u0644\u0637</span>' + iso(esc(t)).replace(/\n/g, '<br>') + '</div>'; }).catch(function () { b.innerHTML = '<div class="ex">\u0627\u0644\u0646\u062a \u0642\u0637\u0639\u060c \u062c\u0631\u0651\u0628 \u062a\u0627\u0646\u064a.</div>'; }); };
      $('#nx').onclick = function () { run.i++; run.sel = null; run.checked = false; vPlay(); };
      setTimeout(fitFoot, 0);
      setTimeout(fitFoot, 0);
    $('#fb').scrollIntoView({ block: 'end', behavior: 'smooth' });
      return;
    }
    if (q._nokey) {
      run.res[run.i] = null; run.ans[q.id] = run.sel || '-';
      $$('.op').forEach(function (b) { b.disabled = true; b.classList.add('dim'); });
      var ex2 = q.explanation ? '<div class="ex"><span class="lab">ليه؟</span>' + iso(q.explanation) + '</div>' : '';
      var last2 = run.i === run.qs.length - 1, f2 = $('#foot'); if (!f2) return;
      f2.outerHTML = '<div class="fb" id="fb"><h3>السؤال ده مفيش له مفتاح رسمي</h3><p>بنسيبه في التدريب عشان تشوفه، وبتقيّم نفسك فيه. مش بيتحسب غلط.</p><div class="fbt">' + (q.explanation ? '<button class="why" id="why">ليه؟</button>' : '') + '<button class="why" id="ask">اسأل المساعد</button></div><div id="exb"></div><button class="btn block" id="nx">' + (last2 ? 'خلّصت' : 'التالي') + '</button></div>';
      var box2 = function (h) { var b = $('#exb'); b.innerHTML = h; typeset(b); return b; };
      if ($('#why')) $('#why').onclick = function () { var b = box2(ex2); setTimeout(function () { b.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 60); };
      if ($('#ask')) $('#ask').onclick = function () { box2('<div class="ex"><span class="lab">المساعد</span>بفكر معاك… ثواني</div>'); post('/api/ask', { qid: q.id }).then(function (d) { var tx = d.answer ? String(d.answer).replace(/[\u3000-\u9fff\uac00-\ud7af\u0400-\u04ff]/g, '') : (d.message || 'المساعد مش متاح دلوقتي، جرّب تاني.'); box2('<div class="ex"><span class="lab">المساعد · ذكاء اصطناعي، ممكن يغلط</span>' + iso(esc(tx)).replace(/\n/g, '<br>') + '</div>'); }).catch(function () { box2('<div class="ex">النت قطع، جرّب تاني.</div>'); }); };
      $('#nx').onclick = function () { run.i++; run.sel = null; run.checked = false; vPlay(); };
      return;
    }
    var ok = !skipped && run.sel === q.answer, secs = Math.round((Date.now() - (run.tq || Date.now())) / 1000);
    run.res[run.i] = ok; run.ans[q.id] = run.sel; record(q, ok);
    if (run.mode === 'exam') { run.i++; run.sel = null; run.checked = false; return vPlay(); }
    $$('.op').forEach(function (b) {
      var k = b.dataset.k; b.disabled = true;
      if (k === q.answer) { b.classList.add('good'); b.insertAdjacentHTML('beforeend', IC.penOk); }
      else if (k === run.sel) { b.classList.add('bad'); b.insertAdjacentHTML('beforeend', IC.penNo); }
      else b.classList.add('dim');
    });
    if (navigator.vibrate && !S.mute) try { navigator.vibrate(ok ? 20 : [30, 40, 30]); } catch (e) {}
    var ex = q.explanation ? '<div class="ex"><span class="lab">ليه؟</span>' + md(q.explanation) + '</div>' : '';
    var lt = LET[KEYS.indexOf(q.answer)], msgs = ['تمام كده', 'ممتاز', 'حلو', 'بالظبط'], last = run.i === run.qs.length - 1, calm = run.mode === 'calm';
    var f = $('#foot'); if (!f) return;
    var mineK = run.sel && run.sel !== '-' ? run.sel : '', lt2 = lt;
    var mineT = mineK ? optHtml(String(q[mineK] || '')) : '<span class="muted">سيبتها</span>';
    var rightT = optHtml(String(q[q.answer] || ''));
    f.outerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '" id="fb"><div class="fbh"><h3><span class="fbi">' + (ok ? IC.penOk : IC.penNo) + '</span>' + (ok ? msgs[run.i % 4] : skipped ? 'شوفنا الإجابة' : 'الإجابة الصح مختلفة') + '</h3></div>' + '<div class="fbr"><div><small>إجابتك</small><b><i class="lbadge sm">' + (mineK ? LET[KEYS.indexOf(mineK)] : '·') + '</i>' + mineT + '</b></div><div><small>الصحيحة</small><b><i class="lbadge sm okb">' + lt2 + '</i>' + rightT + '</b></div></div>' + '<p>' + (ok ? 'تمام، كمّل.' : calm ? 'مفيش مشكلة، السؤال ده هيرجعلك في وقته.' : 'شوف السبب وكمّل.') + '</p>' + '<button class="btn block" id="nx">' + (last ? 'خلّصت' : 'كمّل') + '</button>' + '<div class="fbt"><button class="why ghost2" id="why">ليه؟</button></div><div id="exb"></div></div>';
    try { typeset($('#fb')); } catch (e) {}
    var box = function (h) { var b = $('#exb'); b.innerHTML = h; typeset(b); return b; };
    var wireAsk = function () { if ($('#ask')) $('#ask').onclick = askNow; };
    if ($('#why')) $('#why').onclick = function () {
      if (q.explanation) { var b = box(ex + '<div class="fbt" style="padding:0 0 4px"><button class="why ghost2" id="ask">اسأل المساعد</button></div>'); wireAsk(); setTimeout(function () { b.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 60); return; }
      whyAI();
      setTimeout(function () { var b2 = $('#exb'); if (b2) b2.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 120);
    };
    var askNow = function () { box('<div class="ex"><span class="lab">المساعد</span>بفكر معاك… ثواني</div>'); post('/api/ask', { qid: q.id }).then(function (d) { var t = d.answer ? String(d.answer).replace(/[\u3000-\u9fff\uac00-\ud7af\u0400-\u04ff]/g, '') : (d.message || 'المساعد مش متاح دلوقتي، جرّب تاني.'); box('<div class="ex"><span class="lab">المساعد · ذكاء اصطناعي، ممكن يغلط</span>' + md(t) + '</div>'); }).catch(function () { box('<div class="ex">النت قطع، جرّب تاني.</div>'); }); };
    var whyAI = function () {
      box('<div class="ex"><span class="lab">المدرّس</span>بيراجع غلطتك…</div>');
      post('/api/why', { qid: q.id, chosen: run.sel, secs: secs }).then(function (d) {
        if (d._code !== 200 || !d.reason) return box('<div class="ex">مقدرتش أحلل الغلطة دي. اقرا "ليه؟".</div>');
        var sm = d.similar, h = '<div class="ex"><span class="lab">نوع الغلطة: ' + esc(d.type_ar) + '</span>' + md(d.reason) + '<div class="aihint">تحليل بالذكاء الاصطناعي</div></div>';
        if (sm && sm.body) { h += '<div class="ex"><span class="lab">سؤال مشابه · من الذكاء الاصطناعي، مش من الامتحانات الرسمية</span>' + md(sm.body) + '<div class="sopts">' + KEYS.map(function (k, i) { return sm[k] ? '<button class="sop" data-k="' + k + '"><b>' + LET[i] + '</b>' + md(sm[k]) + '</button>' : ''; }).join('') + '</div></div>'; }
        var b = box(h); var lk = false; $$('.sop', b).forEach(function (x) { x.onclick = function () { if (lk) return; lk = true; $$('.sop', b).forEach(function (y) { if (y.dataset.k === sm.answer) y.classList.add('good'); }); if (x.dataset.k !== sm.answer) x.classList.add('bad'); }; });
      }).catch(function () { box('<div class="ex">النت قطع، جرّب تاني.</div>'); });
    };
    $('#nx').onclick = function () { run.i++; run.sel = null; run.checked = false; vPlay(); };
    setTimeout(fitFoot, 0);
    $('#fb').scrollIntoView({ block: 'end', behavior: 'smooth' });
  }
  function calmBreak(kind) {
    var secs = kind === 'long' ? 600 : 120, t0 = Date.now(), resume = kind === 'mid' && run && run.i < run.qs.length;
    var tips = ['اشرب مية.', 'مدّ إيدك ورجلك.', 'بُص من الشباك شوية.', 'قوم وامشي دقيقة.', 'خد نفس عميق.'];
    render('<div class="play calm brk"><h1>استراحة</h1><div class="bub2" id="bb"><span id="bt">شهيق</span></div><div class="clk num" id="ck2">' + mmss(secs) + '</div><p id="tip">' + tips[Math.floor(Math.random() * tips.length)] + '</p><button class="btn gold block" id="re">' + (resume ? 'كمّل الجولة' : 'جولة جديدة') + '</button><button class="skip" id="en">كفاية كده النهاردة</button></div>', { noNav: true });
    var T = setInterval(function () { var e = (Date.now() - t0) / 1000, left = secs - e, c = $('#ck2'); if (!c) { clearInterval(T); return; } c.textContent = mmss(left); var p = Math.floor(e / 4) % 2; $('#bt').textContent = p ? 'زفير' : 'شهيق'; $('#bb').classList.toggle('in', !p); if (left <= 0) { clearInterval(T); c.textContent = 'خلصت. جاهز؟'; try { if (navigator.vibrate) navigator.vibrate([60, 60, 60]); } catch (er) {} } }, 500);
    $('#re').onclick = function () { clearInterval(T); if (resume) vPlay(); else { var b = run && run.again; if (b) b(); else go('#/focus'); } };
    $('#en').onclick = function () { clearInterval(T); run = null; go('#/'); };
  }
  var sprSess = 0;
  function vEnd() {
    clearInterval(exT);
    var tot = run.qs.filter(function(q){var k=qk(q);return !q._nokey && k!=='essay' && k!=='match';}).length || run.qs.length, ans = run.qs.filter(function (q) { return run.ans[q.id] && run.ans[q.id] !== '-'; }), ok = run.res.filter(Boolean).length, p = Math.round(ok / tot * 100), c = run.s.c;
    var wrong = run.qs.filter(function (q, i) { return !q._nokey && run.res[i] === false; });
    var r = run;
    if (r.mode === 'friday') {
      var fok = r.res.filter(Boolean).length, ftot = r.qs.length, fsecs = Math.round((Date.now() - r.t0) / 1000);
      var fans = {}; r.qs.forEach(function (q) { var a = r.ans[q.id]; if (a && a !== '-') fans[q.id] = a; });
      var sid = (FRI && FRI.data && FRI.data.exam) ? FRI.data.exam.id : '';
      render('<div class="end" style="--sc:#c8962a"><div class="ring" style="--p:' + Math.round(fok / ftot * 100) + '"><div><span><b class="num">' + ar(fok) + '/' + ar(ftot) + '</b><small>صح</small></span></div></div><h1>سلّمت الامتحان</h1><p id="frmsg">بنجهز ترتيبك…</p><div id="frres"></div></div>', { noNav: true });
      post('/api/friday/submit', { exam_id: sid, answers: fans, seconds: fsecs, who: fridayWho(), name: (S.user && S.user.name) || S.name || '' }).then(function (d) {
        var box = $('#frres'); if (!box) return;
        if (d.error === 'already') { $('#frmsg').textContent = 'إنت سلّمت الامتحان ده قبل كده. النتيجة بتظهر مرة واحدة.'; box.innerHTML = '<button class="btn ghost block" id="frback">رجوع</button>'; $('#frback').onclick = function () { run = null; go('#/friday'); }; return; }
        if (d.error) { $('#frmsg').textContent = 'التسليم مكمّلش (' + (d.error === 'closed' ? 'الوقت قفل' : 'مشكلة في الشبكة') + '). جرّب تاني.'; box.innerHTML = '<button class="btn ghost block" id="frback">رجوع</button>'; $('#frback').onclick = function () { run = null; go('#/friday'); }; return; }
        var pctxt = d.percentile == null ? 'إنت من أول اللي امتحنوا. الترتيب بيبقى أدق لما العدد يكبر.' : 'إنت أحسن من ' + ar(d.percentile) + '٪ من اللي امتحنوا.';
        $('#frmsg').textContent = 'ترتيبك ' + ar(d.rank) + ' من ' + ar(d.sitters) + '. ' + pctxt;
        var hard = (d.hardest || []).map(function (h) {
          var q = r.qs.filter(function (x) { return x.id === h.qid; })[0];
          var t = q ? String(q.body || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90) : h.qid;
          return '<div class="mrow"><div class="h"><b>' + iso(esc(t)) + '…</b><span class="num">' + ar(h.pct) + '٪ غلطوا</span></div></div>';
        }).join('');
        var share = 'امتحان الجمعة · ' + (FRI.data ? FRI.data.exam.subject : '') + '\n' + ar(fok) + '/' + ar(ftot) + ' · ترتيبي ' + ar(d.rank) + ' من ' + ar(d.sitters) + '\n' + (d.percentile == null ? '' : 'أحسن من ' + ar(d.percentile) + '٪\n') + 'ذاكر: zaker-eg.pages.dev';
        box.innerHTML = (hard ? '<div class="sec"><h3>أصعب ٣ أسئلة</h3></div><div class="list" style="margin:0">' + hard + '</div>' : '') + '<button class="btn gold block" id="fshare" style="margin-top:14px">شارك نتيجتك على واتساب</button><button class="btn ghost block" id="frev">راجع غلطاتك</button><button class="skip" id="frback">رجوع</button>';
        $('#fshare').onclick = function () { var u = 'https://wa.me/?text=' + encodeURIComponent(share); try { window.open(u, '_blank'); } catch (e) { location.href = u; } };
        $('#frev').onclick = function () { var wrong = r.qs.filter(function (q, i) { return r.res[i] === false; }); if (wrong.length) vReviewList(r, wrong); };
        $('#frback').onclick = function () { run = null; go('#/friday'); };
      }).catch(function () { var box = $('#frres'); if (box) box.innerHTML = '<div class="note">التسليم مكمّلش. جرّب تاني بعد شوية.</div>'; });
      return;
    }
    if (r.mode === 'exam') {
      var by = {}; r.qs.forEach(function (q, i) { if(q._nokey)return; var k = q.lesson || q._s || 'عام'; var o = by[k] = by[k] || { n: 0, c: 0 }; o.n++; if (r.res[i]) o.c++; });
      var rows = Object.keys(by).map(function (k) { return [k, by[k]]; }).sort(function (a, b) { return a[1].c / a[1].n - b[1].c / b[1].n; }).slice(0, 6).map(function (x) { var pp = Math.round(x[1].c / x[1].n * 100); return '<div class="mrow"><div class="h"><b>' + esc(x[0]) + '</b><span class="num">' + ar(x[1].c) + '/' + ar(x[1].n) + '</span></div><div class="bar"><i style="width:' + pp + '%;background:' + c + '"></i></div></div>'; }).join('');
      render('<div class="end" style="--sc:' + c + '"><div class="ring" style="--p:' + p + '"><div><span><b class="num">' + ar(p) + '٪</b><small>' + ar(ok) + ' من ' + ar(tot) + '</small></span></div></div><h1>خلّصت الامتحان</h1><p>الوقت: ' + mmss((Date.now() - r.t0) / 1000) + '. ده تدريب، مش درجتك الحقيقية.' + (r.qs.length>tot?' فيه أسئلة من غير مفتاح مش داخلة في الدرجة.':'') + '</p><div class="sec" style="padding:8px 0"><h3>أضعف الدروس</h3></div><div class="list" style="margin:0;text-align:right">' + rows + '</div><div style="height:14px"></div>' + (wrong.length ? '<button class="btn gold block" id="rev">راجع ' + ar(wrong.length) + ' غلطة بالشرح</button><div style="height:10px"></div>' : '') + '<button class="skip" id="home">رجوع</button></div>', { noNav: true });
      if ($('#rev')) $('#rev').onclick = function () { vReviewList(r, wrong); };
      $('#home').onclick = function () { run = null; go(r.back); };
      return;
    }
    if (r.mode === 'calm') {
      sprSess++; var long = sprSess >= 3, answered = ans.length || tot, msg = ok === tot ? 'كلهم صح. شغل نضيف.' : ok >= tot / 2 ? 'جولة كويسة. اللي غلطت فيه هيرجعلك في وقته.' : 'جولة صعبة شوية، وإنت كملتها. ده المهم.';
      render('<div class="end calm" style="--sc:' + c + '"><div class="ring" style="--p:' + p + '"><div><span><b class="num">' + ar(ok) + '/' + ar(tot) + '</b><small>صح</small></span></div></div><h1>خلّصت الجولة</h1><p>' + msg + '</p><div class="stats"><div class="st"><b class="num">' + ar(todayN()) + '</b><small>النهاردة</small></div><div class="st"><b class="num">' + ar(Object.keys(S.days).filter(function (d) { return S.days[d] > 0; }).length) + '</b><small>أيام المذاكرة</small></div></div>' + (long ? '<div class="note" style="margin:0 0 12px">عملت ' + ar(sprSess) + ' جولات. تستاهل راحة أطول، حوالي 10 دقايق.</div>' : '') + '<button class="btn gold block" id="br">' + (long ? 'خد راحة 10 دقايق' : 'خد راحة دقيقتين') + '</button><div style="height:10px"></div><button class="btn ghost block" id="more">جولة تانية على طول</button><button class="skip" id="done">كفاية كده النهاردة</button></div>', { noNav: true });
      $('#br').onclick = function () { calmBreak(long ? 'long' : 'short'); }; $('#more').onclick = function () { if (r.again) r.again(); else go('#/focus'); }; $('#done').onclick = function () { run = null; go('#/'); };
      return;
    }
    var msg2 = p >= 85 ? 'جولة قوية. كمّل على طول.' : p >= 55 ? 'كويس. الغلط هيتكرر لك عشان يثبت.' : 'عادي. الجولة الجاية أخف لو رجعت للأسئلة اللي غلطت فيها.';
    var q0 = stat(r.n.qs || r.qs);
    render('<div class="end" style="--sc:' + c + '"><div class="ring" style="--p:' + p + '"><div><span><b class="num">' + ar(ok) + '/' + ar(tot) + '</b><small>صح</small></span></div></div><h1>' + (p >= 85 ? 'تسلم إيدك' : 'خلّصت الجولة') + '</h1><p>' + msg2 + '</p><div class="stats"><div class="st"><b class="num">' + ar(todayN()) + '</b><small>النهاردة</small></div><div class="st"><b class="num">' + ar(streak()) + '</b><small>أيام متتالية</small></div><div class="st"><b>' + MNAME[q0.lv] + '</b><small>مستواك في الدرس</small></div></div>' +
      '<button class="btn gold block" id="again">جولة تانية</button><div style="height:10px"></div>' + (wrong.length ? '<button class="btn ghost block" id="rev">راجع ' + ar(wrong.length) + ' غلطة</button><div style="height:10px"></div>' : '') + '<button class="skip" id="home">رجوع</button></div>', { noNav: true });
    $('#again').onclick = function () { if (r.again) r.again(); else if (r.sn && r.n && r.n.qs && r.mode === 'normal') startRun(r.sn, r.n, r.tier); else go(r.back); };
    if ($('#rev')) $('#rev').onclick = function () { if (r.mode === 'normal') startRun(r.sn, r.n, r.tier, wrong); else vReviewList(r, wrong); };
    $('#home').onclick = function () { run = null; go(r.back); };
  }
  function vReviewList(r, wrong) {
    render('<div class="top"><button class="bk2" id="bk">' + IC.back + '</button><div class="brand" style="font-size:20px">راجع غلطاتك</div><span></span></div>' + wrong.map(function (q) { var mine = r.ans[q.id], kd = qk(q), mc = (kd === 'mcq' || kd === 'truefalse'); var mt = mine && mine !== '-' ? (mc ? LET[KEYS.indexOf(mine)] + ' ' + iso(String(q[mine] || '')) : iso(esc(String(mine)))) : 'مجاوبتش'; var rt = mc ? LET[KEYS.indexOf(q.answer)] + ': ' + iso(String(q[q.answer] || '')) : iso(esc(modelOf(q))); return '<div class="ex rv"><span class="lab">' + esc(q._s || '') + (q.year ? ' · ' + ar(q.year) : '') + '</span>' + (kd === 'match' ? matchBody(stripFigMarkers(q.body)) : iso(stripFigMarkers(q.body))) + figBlock(q) + '<div class="rva">إجابتك: ' + mt + '</div><div class="rvg">الصح: ' + rt + '</div>' + (q.explanation ? '<div class="rvx">' + iso(q.explanation) + '</div>' : '') + '</div>'; }).join(''), { noNav: true });
    $('#bk').onclick = function () { run = null; go(r.back); };
  }

  /* ---------- progress ---------- */
  function vMe() {
    var tot = 0, ok = 0, subs = {}; for (var id in S.q) { var r = S.q[id]; tot++; if (r.ok) ok++; var o = subs[r.s] = subs[r.s] || { n: 0, ok: 0 }; o.n++; if (r.ok) o.ok++; }
    var heat = '', t0 = new Date(); for (var i = 27; i >= 0; i--) { var x = new Date(); x.setDate(t0.getDate() - i); var n = S.days[dkey(x)] || 0; heat += '<i class="' + (n ? n >= 30 ? 'a4' : n >= 15 ? 'a3' : n >= 7 ? 'a2' : 'a1' : '') + '"></i>'; }
    var rows = SUBJECTS.filter(function (s) { return subs[s.n]; }).map(function (s) { var o = subs[s.n], p = Math.round(o.ok / o.n * 100); return '<div class="mrow"><div class="h"><b>' + s.n + '</b><span class="num">' + ar(o.n) + ' محلول · ' + ar(p) + '٪ صح</span></div><div class="bar"><i style="width:' + p + '%;background:' + s.c + '"></i></div></div>'; }).join('');
    render(topbar() + '<div class="hello"><h1>تقدّمك' + (S.name ? '، ' + esc(S.name) : '') + '</h1></div><div class="big"><div class="kpi"><b class="num">' + ar(streak()) + '</b><small>أيام متتالية</small></div><div class="kpi"><b class="num">' + ar(tot) + '</b><small>سؤال حليته</small></div><div class="kpi"><b class="num">' + ar(tot ? Math.round(ok / tot * 100) : 0) + '٪</b><small>نسبة الصح</small></div><div class="kpi"><b class="num">' + ar(todayN()) + '/' + ar(S.goal) + '</b><small>هدف النهاردة</small></div></div>' +
      '<div class="sec"><h3>آخر 28 يوم</h3></div><div class="heat">' + heat + '</div><div class="sec"><h3>كل مادة</h3></div>' + (rows ? '<div class="list">' + rows + '</div>' : '<div class="empty">لسه ما حليتش حاجة. أول جولة هتظهر هنا.</div>') +
      '<div class="sec"><h3>هدفك اليومي</h3></div><div class="seg" id="gl">' + [5, 10, 20, 30].map(function (g) { return '<button data-g="' + g + '" class="' + (S.goal === g ? 'on' : '') + '">' + ar(g) + '</button>'; }).join('') + '</div><div class="sec"><button id="nm">غيّر اسمك</button><button id="rs" style="color:var(--pen)">امسح تقدمي</button></div>', { tab: 'me' });
    var account = document.createElement('div'); account.className = 'pcard'; account.style.marginTop = '18px';
    account.innerHTML = '<div class="ph"><b>' + (S.user ? esc(S.user.name || 'حسابك') : 'مش مسجّل دخول') + '</b><span>' + (S.user ? 'مسجّل' : 'ضيف') + '</span></div><div class="note" style="margin:6px 0 10px">' + (S.user ? esc(S.user.email) : 'سجّل دخول بجوجل أو بالإيميل، أو كمّل كضيف') + '<br>' + (S.user ? 'تقدمك محفوظ على حسابك، وبيبان على أي جهاز تدخل منه.' : 'التقدم محفوظ على الجهاز ده بس، اعمل حساب يتحفظ معاك.') + '</div><button class="btn ghost block" id="lg">حسابك وإعداداته</button><a class="btn ghost block" href="https://zaker-app.pages.dev/zaker.apk" download="zaker.apk" style="margin-top:10px;text-decoration:none">تنزيل التطبيق (أندرويد)</a>' + iosBtn();
    var fs0 = $('.scr .sec'); if (fs0) fs0.parentNode.insertBefore(account, fs0); else $('.scr').appendChild(account);
    if ($('#lg')) $('#lg').onclick = function () { go('#/account'); };
    $$('#gl button').forEach(function (b) { b.onclick = function () { S.goal = +b.dataset.g; save(); vMe(); }; });
    $('#nm').onclick = function () { sheet('<h2>اسمك</h2><div class="sub">&nbsp;</div><input id="ni" value="' + esc(S.name || '') + '" maxlength="24" style="width:100%;height:52px;border:2px solid var(--line);border-radius:13px;padding:0 14px;font:inherit;font-size:17px;margin-bottom:14px"><button class="btn block" id="sv">حفظ</button>', function (el) { $('#sv', el).onclick = function () { S.name = $('#ni', el).value.trim(); save(); closeSheet(); vMe(); }; }); };
    $('#rs').onclick = function () { sheet('<h2>تمسح كل تقدمك؟</h2><div class="sub">الأسئلة اللي حليتها هتتمسح. أيام المذاكرة هتفضل محفوظة.</div><button class="btn block" id="y" style="background:var(--pen)">امسح</button><button class="skip" id="n">لا</button>', function (el) { $('#y', el).onclick = function () { S.q = {}; S.last = null; S.pushAt = 0; if (S.user) post('/api/sync', { reset: true }).then(function (d) { if (d && d.ok) { S.resetAt = d.now || 0; S.pushUid = S.user.id; saveLocal(); } }); save(); closeSheet(); vMe(); }; $('#n', el).onclick = closeSheet; }); };
  }

  /* ---------- feature helpers ---------- */
  var DAY = 86400000;
  function addDays(d, n) { var x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return dkey(x); }
  function diffDays(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / DAY); }
  function pickN(a, n) { return shuffle(a).slice(0, n); }
  function wrongIds(sn) { var o = []; for (var id in S.q) { var r = S.q[id]; if (r.ok === 0 && r.s && (!sn || r.s === sn)) o.push(id); } return o; }
  function keyAcc(sn, key) { var n = 0, ok = 0; for (var id in S.q) { var r = S.q[id]; if (r.s === sn && r.k === key) { n++; if (r.ok) ok++; } } return { n: n, acc: n ? ok / n : null }; }
  function realOf(A) { return (A || []).filter(function (q) { return S.src === 'ai' ? q.src === 'ai' : true; }); }
  function mot(k) {
    var M = {
      start: ['يلا نبدأ، أول خطوة هي أصعب واحدة وانت عديتها.', 'الخطة جاهزة. دورك تعمل شوية وبس.', 'مفيش حد بقى شاطر في يوم. بس كل يوم شوية.'],
      some: ['حلو، كمّل.', 'شغل نضيف. خد نفس وكمّل.', 'اللي بدأ نص الطريق خلص، والنص التاني ورا الباب.'],
      done: ['خلّصت النهاردة. روح اشرب حاجة.', 'يوم تمام. بكرة بنفس الهدوء.', 'المهمة اتعملت. الموبايل يقدر يستنى.'],
      late: ['الأيام ماشية أسرع من القهوة. نبدأ بدرس واحد صغير.', 'متأخر شوية؟ عادي. درس واحد دلوقتي أحسن من خطة مثالية بكرة.'],
      exam: ['بقالك فترة ما جربتش امتحان تجريبي. 25 سؤال ومفيش خوف.', 'الامتحان التجريبي بروفة. أحسن تغلط فيها.'],
      wrong: ['الغلطة هنا ببلاش، في الامتحان الحقيقي بدرجة.', 'كل غلطة اتصلحت هنا مش هتتكرر قدام الورقة.']
    };
    var a = M[k] || M.some, d = new Date(), i = (d.getDate() + a.length) % a.length; return a[i];
  }
  function motLine(k) { return '<div class="mot">' + esc(mot(k)) + '</div>'; }
  function daysLeft() { if (!S.plan || !S.plan.exam) return 60; return Math.max(1, diffDays(dkey(), S.plan.exam)); }

  var FI = {
    focus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M5 5.5h6.5a2.5 2.5 0 0 1 2.5 2.5V19a2 2 0 0 0-2-2H5z"/><path d="M19 5.5h-6.5A2.5 2.5 0 0 0 10 8v11"/></svg>',
    exam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4.5" y="3.5" width="15" height="17" rx="2.4"/><path d="M8 8h8M8 12h5"/><circle cx="15.6" cy="16.4" r="2.4"/></svg>',
    dice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 14.5A8 8 0 0 1 9.5 4a8.2 8.2 0 1 0 10.5 10.5z"/></svg>',
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 6.5 9.5 4l5 2.5L20 4v13.5L14.5 20l-5-2.5L4 20z"/><path d="M9.5 4v13.5M14.5 6.5V20"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M13.5 3 6 13.5h4.5L10 21l7.5-10.5H13z"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="5.5" width="16" height="14.5" rx="2.4"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="9" y="3.5" width="6" height="10" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>',
    coach: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 5.5h16v10H9l-5 4z"/><path d="M8.5 10.5h7"/></svg>',
    grow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 19h16M7 19v-6M12 19V7M17 19v-9"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6.5 16.5v-5a5.5 5.5 0 0 1 11 0v5l1.5 2H5z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/></svg>',
    timer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4.5l3 2M9 2.5h6"/></svg>'
  };
  IC.grid = FI.grid;
  var TSTAT = { ok: { t: 'متاح', c: 'ok' }, exp: { t: 'تجريبي', c: 'exp' }, draft: { t: 'مسودة', c: 'drf' }, soon: { t: 'قريبًا', c: 'soon' } };
  function tile(o) {
    var k = o.st || 'ok', st = TSTAT[k] || TSTAT.ok, soon = k === 'soon';
    return '<button class="tool' + (soon ? ' off' : '') + '" data-go="' + (soon ? '' : o.h) + '"' + (soon ? ' aria-disabled="true"' : '') + ' style="--tc:' + (o.c || 'var(--nile)') + '"><span class="ti">' + (FI[o.i] || FI.grid) + '</span><span class="tx"><b>' + esc(o.t) + '<em class="tst ' + st.c + '">' + st.t + '</em></b><small>' + esc(o.d) + '</small></span></button>';
  }
  function bindTools(root) { $$('[data-go]', root).forEach(function (b) { if (!b.dataset.go) return; b.onclick = function () { go(b.dataset.go); }; }); }
  function head(t, back) { return '<div class="top"><button class="bk2" data-back="' + esc(back == null ? '#/' : back) + '">' + IC.back + '</button><div class="brand" style="font-size:21px">' + esc(t) + '</div>' + themeBtn() + '</div>'; }
  function bindHead(root) { $$('[data-back]', root).forEach(function (b) { b.onclick = function () { go(b.dataset.back); }; }); }

  /* ---------- theme toggle button (visible, sticks across reloads) ---------- */
  function themeDark() { return document.documentElement.getAttribute('data-theme') === 'dark'; }
  /* زر التاج: بيفتح الباقات. بيهتز مرة واحدة لما الماوس يعدّي عليه، ومرة واحدة
     أول ما يظهر على شاشة باللمس، ومش بيلف في حلقة. */
  function crownBtn() {
    return '<button class="crn" id="crn" type="button" aria-label="الباقات: المجاني و Plus" title="الباقات">' + IC.crown + '</button>';
  }
  function crownNudge(el) {
    if (!el || el.dataset.nudged) return;
    el.dataset.nudged = '1';
    el.classList.add('nudge');
    setTimeout(function () { el.classList.remove('nudge'); }, 900);
  }
  function bindCrown() {
    var el = document.getElementById('crn');
    if (!el) return;
    el.onclick = function () { go('#/plans'); };
    var touch = false;
    try { touch = window.matchMedia && window.matchMedia('(hover: none)').matches; } catch (e) { touch = false; }
    var seen = '';
    try { seen = localStorage.getItem('zk.crn.v1') || ''; } catch (e) { seen = ''; }
    if (touch && !seen) {
      try { localStorage.setItem('zk.crn.v1', '1'); } catch (e) {}
      /* الريندر بيعيد بناء الهيدر بعد ما الجلسة تتأكد، فبنجيب الزر من جديد */
      setTimeout(function () { crownNudge(document.getElementById('crn')); }, 800);
    }
  }
  function themeBtn() { return '<button class="thb" id="thb" aria-label="' + (themeDark() ? 'الوضع النهاري' : 'الوضع الليلي') + '">' + (themeDark() ? IC.sun : IC.moon) + '</button>'; }
  function syncThemeBtns() { var d = themeDark(), l = document.querySelectorAll('#thb'); for (var i = 0; i < l.length; i++) { l[i].innerHTML = d ? IC.sun : IC.moon; l[i].setAttribute('aria-label', d ? 'الوضع النهاري' : 'الوضع الليلي'); } }
  document.addEventListener('click', function (e) {
    var t = e.target, b = t && t.closest ? t.closest('#thb') : null;
    if (!b) return;
    e.preventDefault(); themeSet(themeDark() ? 'light' : 'dark'); syncThemeBtns();
    var sel = document.getElementById('thm'); if (sel) sel.value = themeDark() ? 'dark' : 'light';
  }, true);

  /* ---------- sharh: full-screen video ---------- */
  function fullVideo(id, title) {
    var d = document.createElement('div'); d.className = 'shfull';
    d.innerHTML = '<button class="shfx" aria-label="اقفل الفيديو">' + IC.close + '</button>' +
      '<div class="shwrap"><div class="shfv"><div class="shfw"><iframe src="https://www.youtube-nocookie.com/embed/' + id + '?rel=0&playsinline=1&autoplay=1" title="' + esc(title) + '" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe><div class="shft">' + esc(title) + '</div></div></div></div>';
    document.body.appendChild(d); document.body.classList.add('noscr');
    var locked = 0;
    function portrait() { return window.innerHeight > window.innerWidth; }
    if (portrait()) d.classList.add('land');
    (function () {
      var p1 = d.requestFullscreen ? d.requestFullscreen() : Promise.reject();
      Promise.resolve(p1).catch(function () {}).then(function () {
        try { if (screen.orientation && screen.orientation.lock) { return screen.orientation.lock('landscape').then(function () { locked = 1; d.classList.remove('land'); }); } } catch (e) {}
      }).catch(function () {});
    })();
    function shut() {
      try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
      try { if (document.exitFullscreen && document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
      if (d.parentNode) d.parentNode.removeChild(d);
      document.body.classList.remove('noscr');
      document.removeEventListener('keydown', key);
    }
    function key(ev) { if (ev.key === 'Escape') shut(); }
    d.querySelector('.shfx').onclick = shut;
    document.addEventListener('keydown', key);
    window.addEventListener('orientationchange', function () { if (!locked && portrait()) d.classList.add('land'); });
  }

  /* ---------- tools hub ---------- */
  function vTools() {
    var groups = [
      { t: 'المذاكرة', items: [
        { t: 'وضع التركيز', d: 'جولات 3 أو 5 أو 8 أسئلة + مؤقت 25 دقيقة', i: 'focus', h: '#/focus', c: '#0e4a5a' },
        
        { t: 'مش عارف تبدأ؟', d: 'خطوة أولى صغيرة في دقيقتين', i: 'bolt', h: '#/start', c: '#c8962a' },
        { t: 'تنبيهات المذاكرة', d: 'يناديك باسمك في المواعيد اللي تختارها', i: 'bell', h: '#/remind', c: '#a25b3a' }
      ] },
      { t: 'التدريب', items: [
        { t: 'اختبار سريع', d: '١٠ أسئلة · ٣٠ ثانية للسؤال · درجة ومراجعة', i: 'timer', h: '#/quick', c: '#c8962a' },
        { t: 'امتحان الجمعة', d: 'نفس الامتحان لكل الطلاب، ٨ بالليل', i: 'exam', h: '#/friday', c: '#c8962a' },
        { t: 'امتحان تجريبي', d: '25 سؤال بوقت، وتحليل أضعف الدروس', i: 'exam', h: '#/exam', c: '#0e4a5a' },
        { t: 'جولة من كل المواد', d: '30 سؤال متنوّع، 45 دقيقة', i: 'dice', h: '#/mixed', c: '#3f8f87' },
        { t: 'امتحانات سابقة', d: 'أسئلة امتحانات حقيقية بالسنة', i: 'book', h: '#/past', c: '#6b5b8a' },
        { t: 'أخبار الوزارة', d: 'إعلانات رسمية تخص المذاكرة', i: 'bell', h: '#/news', c: '#0e4a5a' },
        { t: 'بنك الأسئلة', d: 'أسئلة كتب الوزارة والامتحانات', i: 'exam', h: '#/bank', c: '#2b7a58', st: 'draft' },
        { t: 'تحدّي 60 ثانية', d: 'أقصى عدد صح في دقيقة', i: 'timer', h: '#/chal', c: '#c8962a' }
      ] },
      { t: 'المراجعة', items: [
        { t: 'أضعف الفصول', d: 'الدروس اللي نسبتك فيها أقل', i: 'chart', h: '#/weak', c: '#d2452f' },
        { t: 'دفتر الغلطات', d: 'كل سؤال غلطت فيه في ورقة واحدة', i: 'book', h: '#/notebook', c: '#d2452f' },
        { t: 'مراجعة ليلة الامتحان', d: 'غلطاتك مرتبة من أضعف درس', i: 'moon', h: '#/night', c: '#4a4a6a' },
        { t: 'خريطة الوزارة', d: 'كل درس وحجمه في البنك ومستواك', i: 'map', h: '#/map', c: '#3f8f87' }
      ] },
      { t: 'التخطيط', items: [
        { t: 'خطتي', d: 'مهام يومية لحد الامتحان', i: 'cal', h: '#/plan', c: '#0e4a5a' },
        { t: 'خطة كاملة تلقائي', d: 'موادك ومواعيد امتحاناتك ووقتك', i: 'cal', h: '#/auto', c: '#3f8f87' },
        { t: 'جدولي بالصوت', d: 'اتكلم وهو يرتب الجدول', i: 'mic', h: '#/voice', c: '#a25b3a' },
        { t: 'مدرّبي', d: 'مساعد بيفهم خطتك ويرتبها معاك', i: 'coach', h: '#/coach', c: '#6b5b8a' },
        { t: 'قبل وبعد', d: 'مستواك أول ما بدأت ومستواك دلوقتي', i: 'grow', h: '#/growth', c: '#2b7a58' },
        { t: 'خطط ذاكر', d: 'المجاني كامل، وPlus للمساعد والتحليل', i: 'chart', h: '#/plans', c: '#c8962a' }
      ] }
    ];
    var h = topbar() + '<div class="hello"><h1>الأدوات</h1><small>تركيز وتدريب ومراجعة وخطة، كل أداة في مكانها</small></div>';
    groups.forEach(function (g) { h += '<div class="sec"><h3>' + g.t + '</h3></div><div class="tools">' + g.items.map(tile).join('') + '</div>'; });
    render(h, { tab: 'tools' });
    bindTools(app);
  }

  /* ---------- notebook ---------- */
  function vNotebook() {
    var epoch=viewEpoch;
    var ids = wrongIds();
    var h = head('دفتر الغلطات', '#/tools') + '<div class="lead">كل سؤال غلطت فيه، في ورقة واحدة. الورقة بتتشال لوحدها لما تحله صح.</div>';
    if (!ids.length) { render(h + '<div class="empty">الدفتر فاضي. لسه ما غلطتش في حاجة.</div>', { tab: 'tools' }); bindHead(app); return; }
    var subs = []; ids.forEach(function (i) { if (subs.indexOf(S.q[i].s) < 0) subs.push(S.q[i].s); });
    render(h + '<div class="sk" style="height:90px"></div><div class="sk" style="height:90px"></div>', { tab: 'tools' }); bindHead(app);
    Promise.all(subs.map(function (sn) { return loadSubject(sn).catch(function () { return []; }); })).then(function (arrs) {
      if(epoch!==viewEpoch)return;
      var by = {}; arrs.forEach(function (A) { A.forEach(function (q) { by[q.id] = q; }); });
      var list = ids.filter(function (i) { return by[i]; }).sort(function (a, b) { return (S.q[b].at || 0) - (S.q[a].at || 0); });
      if (!list.length) { var e = $('.empty'); if (e) e.textContent = 'مش قادر أجيب نص الأسئلة دلوقتي. جرّب تاني.'; return; }
      var shown = list.slice(0, 40), h2 = '';
      shown.forEach(function (i) {
        var q = by[i], x = S.q[i], t = String(q.body || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        if (t.length > 120) t = t.slice(0, 120) + '…';
        h2 += '<div class="nbk"><div class="nbh"><span class="nbs" style="background:' + sub(x.s).c + '">' + esc(x.s) + '</span>' + (x.cw ? '<span class="tagcw">كنت متأكد</span>' : '') + '<span class="nbw num">' + (q.year ? ar(q.year) : '') + '</span></div><div class="nbt">' + iso(esc(t)) + '</div><div class="nba"><b>الصح (' + LET[KEYS.indexOf(q.answer)] + ')</b>' + iso(esc(String(q[q.answer] || '').slice(0, 80))) + '</div></div>';
      });
      var hh = head('دفتر الغلطات', '#/tools') + '<div class="lead">' + ar(list.length) + ' سؤال غلطت فيهم. الورقة بتتشال لما تحلها صح.</div>' +
        '<button class="btn gold block" id="redo" style="margin:4px 18px 6px;width:calc(100% - 36px)">حلّهم تاني (' + ar(Math.min(12, list.length)) + ')</button>' +
        '<div class="pad">' + h2 + '</div>';
      render(hh, { tab: 'tools' }); bindHead(app); typeset(app);
      $('#redo').onclick = function () {
        var qs = pickN(list.map(function (i) { return by[i]; }), Math.min(12, list.length));
        startCustom({ sn: '', key: '*', title: 'دفتر الغلطات', tier: 2, qs: qs, mode: 'normal', back: '#/notebook', color: '#d2452f' });
      };
    });
  }

  /* ---------- night before exam ---------- */
  function vNight() {
    var by = {};
    wrongIds().forEach(function (i) { var r = S.q[i]; by[r.s] = (by[r.s] || 0) + 1; });
    var h = head('مراجعة ليلة الامتحان', '#/tools') + '<div class="lead">اختار المادة، وهنجيب لك الأسئلة اللي غلطت فيها من أضعف درس لأقواهم.</div>';
    var any = false;
    SUBJECTS.forEach(function (s) {
      if (!by[s.n]) return; any = true;
      h += '<button class="hcard" data-sn="' + esc(s.n) + '"><span class="hi" style="background:' + s.c + '">' + ar(by[s.n]) + '</span><span class="hx"><b>' + esc(s.n) + '</b><small>' + ar(by[s.n]) + ' سؤال غلطت فيهم</small></span><span class="hg">' + IC.back + '</span></button>';
    });
    if (!any) h += '<div class="empty">مفيش غلطات متسجلة. حل أسئلة الأول.</div>';
    render(h, { tab: 'tools' }); bindHead(app);
    $$('.hcard').forEach(function (b) {
      b.onclick = function () {
        var sn = b.dataset.sn;
        render(head(sn, '#/night') + '<div class="sk" style="height:80px"></div>', { tab: 'tools' }); bindHead(app);
        loadSubject(sn).then(function (A) {
          var byId = {}; A.forEach(function (q) { byId[q.id] = q; });
          var list = wrongIds(sn).map(function (i) { return byId[i]; }).filter(Boolean);
          list.sort(function (a, b) { var ka = keyAcc(sn, keyOf(sn, a)).acc, kb = keyAcc(sn, keyOf(sn, b)).acc; return (ka == null ? 1 : ka) - (kb == null ? 1 : kb); });
          if (!list.length) { render(head(sn, '#/night') + '<div class="empty">الأسئلة مش موجودة دلوقتي. جرّب تاني.</div>', { tab: 'tools' }); bindHead(app); return; }
          startCustom({ sn: sn, key: '*', title: 'مراجعة ليلة الامتحان · ' + sn, tier: 2, qs: list.slice(0, 20), nodeQs: list, mode: 'normal', back: '#/night', color: sub(sn).c });
        }).catch(function () { toast('النت واقف، جرّب تاني'); go('#/night'); });
      };
    });
  }

  /* ---------- exams: trial, mixed, past years ---------- */
  function examIntro(o) {
    var mins = Math.round(o.secs / 60);
    var _un = (o.qs || []).filter(function (q) { return q.src !== 'verified'; }).length;
    var _srcN = (o.qs && o.qs.length && _un === o.qs.length) ? 'إجابات الورقة دي غير رسمية (اجتهاد، مش مفتاح وزارة)، ممكن تغلط.' : '';
    var _note = [o.note, _srcN].filter(Boolean).join('<br>');
    render(head(o.title, o.back) + '<div class="lead">' + ar(o.qs.length) + ' سؤال' + (o.nk ? ' (' + ar(o.qs.length - o.nk) + ' بيتصححوا، و' + ar(o.nk) + ' من غير مفتاح إجابة: بتحلهم بس مش بيتحسبوا في الدرجة)' : '') + '، ومعاك ' + ar(mins) + ' دقيقة. مفيش إجابات ولا شرح لحد ما تخلّص.' + (_note ? '<br>' + _note : '') + '</div>' +
      '<div class="rules"><div><b>1</b><span>الوقت بيبدأ أول ما تدوس ابدأ.</span></div><div><b>2</b><span>تقدر تسيب سؤال وتكمّل، وترجع له من الزراير فوق.</span></div><div><b>3</b><span>في آخر سؤال اضغط "سلّم" تشوف درجتك وأضعف دروسك.</span></div></div>' +
      '<button class="btn gold block" id="exgo" style="width:calc(100% - 36px);margin:6px 18px 0">ابدأ</button>', { tab: 'tools' });
    bindHead(app);
    $('#exgo').onclick = function () {
      startCustom({ sn: o.sn || '', key: '*', title: o.title, tier: 2, qs: o.qs, nodeQs: o.qs, mode: o.mode || 'exam', secs: o.secs, back: o.back, color: o.color || '#0e4a5a' });
    };
  }
  function vExamPick() {
    var h = head('امتحان تجريبي', '#/tools') + '<div class="lead">امتحان بوقت من أسئلة الامتحانات الحقيقية. اختار المادة.</div>';
    SUBJECTS.forEach(function (s) { h += '<button class="hcard" data-sn="' + esc(s.n) + '"><span class="hi" style="background:' + s.c + '">' + gl(s.g).replace('<svg', '<svg width="22" height="22"') + '</span><span class="hx"><b>' + esc(s.n) + '</b><small>25 سؤال · 37 دقيقة</small></span><span class="hg">' + IC.back + '</span></button>'; });
    render(h, { tab: 'tools' }); bindHead(app);
    $$('.hcard').forEach(function (b) { b.onclick = function () { buildExam(b.dataset.sn); }; });
  }
  function buildExam(sn) {
    render(head('امتحان ' + sn, '#/exam') + '<div class="sk" style="height:80px"></div><div class="sk" style="height:80px"></div>', { tab: 'tools' }); bindHead(app);
    loadSubject(sn).then(function (A) {
      var Q = A.filter(function (q) { return q.src !== 'ai' && q.answer && q[q.answer]; });
      if (!Q.length) { render(head('امتحان ' + sn, '#/exam') + '<div class="empty">لسه مفيش أسئلة امتحانات حقيقية في ' + esc(sn) + '.<br><br>الامتحان بيتبني من أسئلة الامتحانات الفعلية بس.</div>', { tab: 'tools' }); bindHead(app); return; }
      var by = {}; Q.forEach(function (q) { var k = keyOf(sn, q); (by[k] = by[k] || []).push(q); });
      var N = Math.min(25, Q.length), set = [];
      Object.keys(by).forEach(function (k) { var L = by[k], n = Math.max(1, Math.round(N * L.length / Q.length)); pickN(L, Math.min(n, L.length)).forEach(function (q) { set.push(q); }); });
      set = shuffle(set).slice(0, N);
      var nk = set.filter(function (q) { return !q.answer || !q[q.answer]; }).length;
      examIntro({ sn: sn, title: 'امتحان ' + sn, qs: set, secs: set.length * 90, back: '#/exam', color: sub(sn).c, nk: nk });
    }).catch(function () { toast('النت واقف، جرّب تاني'); go('#/exam'); });
  }
  function vMixed() {
    render(head('جولة من كل المواد', '#/tools') + '<div class="sk" style="height:80px"></div><div class="sk" style="height:80px"></div>', { tab: 'tools' }); bindHead(app);
    jget('/api/mixed?n=60').then(function (d) {
      var set = cleanQs(d.questions || [], true).filter(function (q) { return q && (q.answer === '?' || q[q.answer]); }).slice(0, 30);
      if (set.length < 5) { render(head('جولة من كل المواد', '#/tools') + '<div class="empty">مش قادر أحمّل أسئلة دلوقتي. جرّب تاني.</div>', { tab: 'tools' }); bindHead(app); return; }
      set.forEach(function (q) { q._d = difficulty(q); q._t = 2; if (!q._s) q._s = q.subject || ''; });
      var nk = set.filter(function (q) { return q.answer === '?'; }).length;
      examIntro({ sn: '', title: 'جولة من كل المواد', qs: set, secs: set.length * 90, back: '#/tools', color: '#c8962a', nk: nk, note: 'أسئلة من كل موادك، مش من مادة واحدة.' });
    }).catch(function () { toast('النت واقف، جرّب تاني'); go('#/tools'); });
  }
  function vNews() {
    render(head('أخبار الوزارة', '#/tools') + '<div class="lead">إعلانات رسمية من وزارة التربية والتعليم، بروابطها الأصلية. بننشر اللي يخص المذاكرة بس: مواعيد الامتحانات، النتائج، تغييرات المناهج، التسجيل، والإجازات اللي بتأثر على الدراسة.</div><div id="nwl"><div class="sk" style="height:80px"></div></div>', { tab: 'tools' });
    bindHead(app);
    jget('/api/news').then(function (d) {
      var b = $('#nwl'); if (!b) return;
      var it = (d && d.items) || [];
      if (!it.length) { b.innerHTML = '<div class="empty">مفيش أخبار منشورة لسه.</div>'; return; }
      b.innerHTML = '<div class="list" style="margin:0">' + it.map(function (x) {
        var dt = String(x.published_at || '').slice(0, 10);
        var tags = [x.subject, x.stage].filter(Boolean).map(function (t) { return '<span class="stamp">' + esc(t) + '</span>'; }).join(' ');
        return '<a href="' + esc(x.url) + '" target="_blank" rel="noopener" style="display:block;padding:14px 16px;text-decoration:none;color:inherit;border-bottom:1px solid #eee"><b style="display:block;font-size:15px;line-height:1.7;font-weight:600">' + esc(x.title) + '</b>' + (x.summary ? '<small style="display:block;color:#666;font-size:13px;line-height:1.8;margin-top:4px">' + esc(x.summary) + '</small>' : '') + '<small style="display:block;color:#999;font-size:12px;margin-top:6px">' + (dt ? esc(dt) + ' · ' : '') + esc(x.source || 'وزارة التربية والتعليم') + '</small>' + (tags ? '<div style="margin-top:6px">' + tags + '</div>' : '') + '</a>';
      }).join('') + '</div>';
    }).catch(function () { var b = $('#nwl'); if (b) b.innerHTML = '<div class="empty">مش قادر أحمّل الأخبار، جرّب تاني.</div>'; });
  }
  function vPast() {
    var h = head('امتحانات سابقة', '#/tools') + '<div class="lead">أسئلة من امتحانات الثانوية العامة الفعلية، بالسنة. اللي مفيهوش أرقام لسه ما اتضافش.</div><div id="pa"><div class="sk" style="height:80px"></div></div>';
    render(h, { tab: 'tools' }); bindHead(app);
    jget('/api/pastcounts').then(function (d) {
      var by = {}, yrs = {};
      (d.rows || []).forEach(function (r) { (by[r.subject] = by[r.subject] || {})[r.year] = r.n; yrs[r.year] = 1; });
      var Y = Object.keys(yrs).sort(), hh = '';
      SUBJECTS.forEach(function (x) {
        var m = by[x.n] || {}, tot = Object.keys(m).reduce(function (t, y) { return t + m[y]; }, 0), nn = (d.na || {})[x.n] || 0;
        if (!tot && !nn) return;
        hh += '<div class="pcard"><div class="ph"><b>' + esc(x.n) + '</b><span>' + (tot ? ar(tot) + ' سؤال بمفتاح' : 'لسه مفيش بمفتاح') + (nn ? ' · ' + ar(nn) + ' بدون مفتاح' : '') + '</span></div>';
        if (tot) hh += '<div class="ychips">' + Y.filter(function (y) { return m[y]; }).map(function (y) { return '<button class="ych" data-sn="' + esc(x.n) + '" data-y="' + y + '">' + ar(y) + '<small>' + ar(m[y]) + '</small></button>'; }).join('') + '</div>';
        hh += '</div>';
      });
      var b = $('#pa'); if (!b) return; b.innerHTML = hh || '<div class="empty">مفيش امتحانات سابقة متضافة لسه.</div>';
      $$('.ych').forEach(function (c) { c.onclick = function () { buildYear(c.dataset.sn, +c.dataset.y); }; });
    }).catch(function () { var b = $('#pa'); if (b) b.innerHTML = '<div class="empty">مش قادر أحمّل، جرّب تاني.</div>'; });
  }
  function buildYear(sn, yr) {
    render(head(sn + ' ' + ar(yr), '#/past') + '<div class="sk" style="height:80px"></div>', { tab: 'tools' }); bindHead(app);
    loadSubject(sn, true).then(function (A) {
      var seen = {}, set = [];
      A.forEach(function (q) { if (q.year === yr && !seen[q.id]) { seen[q.id] = 1; set.push(q); } });
      if (!set.length) { render(head(sn + ' ' + ar(yr), '#/past') + '<div class="empty">مفيش أسئلة ' + esc(sn) + ' لسنة ' + ar(yr) + '.</div>', { tab: 'tools' }); bindHead(app); return; }
      set.sort(function (a, b) { return String(a.id).localeCompare(String(b.id)); });
      var nk = set.filter(function (q) { return !q.answer || !q[q.answer]; }).length;
      examIntro({ sn: sn, title: 'امتحان ' + sn + ' ' + ar(yr), qs: set, secs: set.length * 90, back: '#/past', color: sub(sn).c, nk: nk });
    }).catch(function () { toast('النت واقف، جرّب تاني'); go('#/past'); });
  }

  /* ---------- ministry map ---------- */
  function vMap(sn) {
    sn = sn || S.mapSub || 'فيزياء'; S.mapSub = sn; save();
    var chips = SUBJECTS.map(function (x) { return '<button class="mchip' + (x.n === sn ? ' on' : '') + '" data-sn="' + esc(x.n) + '">' + esc(x.n) + '</button>'; }).join('');
    render(head('خريطة الوزارة', '#/tools') + '<div class="lead">كل مربع درس. حجمه على قد عدد أسئلته في البنك، ولونه على قد إجاباتك.</div><div class="chips">' + chips + '</div><div id="mp"><div class="sk" style="height:120px"></div></div>', { tab: 'tools' });
    bindHead(app);
    $$('.mchip').forEach(function (b) { b.onclick = function () { go('#/map/' + enc(b.dataset.sn)); }; });
    loadSubject(sn).then(function (A) {
      var Q = realOf(A), by = {}; Q.forEach(function (q) { var k = keyOf(sn, q); (by[k] = by[k] || []).push(q); });
      var keys = Object.keys(by); if (!keys.length) { var m0 = $('#mp'); if (m0) m0.innerHTML = '<div class="empty">مفيش أسئلة في المادة دي لسه.</div>'; return; }
      var tot = Q.length, open = 0, three = [];
      var per = keys.map(function (k) {
        var list = by[k], solved = 0; list.forEach(function (q) { if (S.q[q.id]) solved++; });
        var a = keyAcc(sn, k), left = Math.max(0, list.length - solved); open += left;
        return { k: k, title: titleOf(sn, k), n: list.length, left: left, acc: a.acc };
      });
      per.slice().sort(function (x, y) { return y.left - x.left; }).slice(0, 3).forEach(function (p) { three.push(p.left); });
      var top3 = three.reduce(function (a, b) { return a + b; }, 0);
      var h = '<div class="mph"><b>' + ar(tot) + ' سؤال · ' + ar(per.length) + ' درس</b><span>لسه ماحلّتش ' + ar(open) + ' سؤال' + (open ? '، ' + ar(top3) + ' منهم في 3 دروس بس' : '') + '</span></div><div class="mpg">';
      per.forEach(function (p) {
        var share = p.n / tot, w = Math.max(31, Math.min(100, Math.round(share * 100 * 2.2))), ht = Math.round(84 + Math.min(1, share * 3) * 88), a = p.acc == null ? null : Math.round(p.acc * 100);
        var col = a == null ? '#f3ecdc' : a >= 70 ? '#7fc0a4' : a >= 40 ? '#e3c273' : '#e39a86';
        h += '<button class="mpt" data-k="' + esc(p.k) + '" style="flex:1 1 calc(' + w + '% - 8px);min-height:' + ht + 'px;background:' + col + '"><b>' + esc(p.title) + '</b><small>' + ar(p.n) + ' سؤال' + (a == null ? '' : ' · ' + ar(a) + '٪') + '</small></button>';
      });
      h += '</div><div class="note" style="margin:12px 0 0">الحجم بعدد الأسئلة في بنك ذاكر لكل درس، مش توقع للامتحان.</div>';
      var m = $('#mp'); if (!m) return; m.innerHTML = h;
      $$('.mpt').forEach(function (b) { b.onclick = function () { openNodeByKey(sn, b.dataset.k); }; });
    }).catch(function () { var m = $('#mp'); if (m) m.innerHTML = '<div class="empty">مش قادر أحمّل، جرّب تاني.</div>'; });
  }

  /* ---------- 60 second challenge ---------- */
  var CH = null, chT = null;
  function vChal() {
    clearInterval(chT);
    var c = S.chal = S.chal || { streak: 0, last: '', best: 0 };
    var yd = addDays(dkey(), -1), st = (c.last === dkey() || c.last === yd) ? c.streak : 0, done = c.last === dkey();
    render(head('تحدّي 60 ثانية', '#/tools') + '<div class="chal"><div class="flame num">' + ar(st) + '</div><div class="lead" style="text-align:center;margin:0">يوم متتالي' + (c.best ? ' · أحسن نتيجة ' + ar(c.best) : '') + '</div></div>' +
      '<div class="lead">أقصى عدد أسئلة صح في دقيقة. الأسئلة قصيرة ومن غير صور. ' + (done ? 'عملت تحدّي النهاردة، تقدر تعيده.' : '') + '</div>' +
      '<div id="cm" class="note" style="margin:0 18px 10px"></div><button class="btn gold block" id="cg" style="width:calc(100% - 36px);margin:0 18px">ابدأ التحدّي</button>', { tab: 'tools' });
    bindHead(app);
    $('#cg').onclick = function () {
      var btn = this; btn.textContent = 'بنجهّز الأسئلة...'; btn.disabled = true;
      var plan = (S.plan && S.plan.subs && S.plan.subs.length) ? S.plan.subs : SUBJECTS.map(function (x) { return x.n; });
      var sn = pickN(plan, 1)[0];
      loadSubject(sn).then(function (A) {
        var Q = realOf(A).filter(function (q) { return q.answer && q[q.answer] && q.src !== 'ai' && (!q.figs || q.figs === '[]') && String(q.body || '').length <= 220; });
        if (Q.length < 5) throw 0;
        CH = { sn: sn, Q: shuffle(Q), i: 0, ok: 0, n: 0, end: Date.now() + 60000 };
        chQ();
      }).catch(function () { var m = $('#cm'); if (m) m.textContent = 'مفيش أسئلة كفاية في المادة دي. جرّب مادة تانية.'; btn.textContent = 'ابدأ التحدّي'; btn.disabled = false; });
    };
  }
  function chQ() {
    if (!CH) return;
    if (CH.i >= CH.Q.length || Date.now() > CH.end) return chDone();
    var q = CH.Q[CH.i], figs = [];
    var h = '<div class="play" style="--sc:#c8962a"><div class="pt"><button class="x" id="xq">' + IC.close + '</button><div class="segs"><i class="cur"></i></div><span class="ct num" id="ctm">' + ar(60) + '</span></div><div class="sheetq"><div class="qh"><span class="stamp">صح ' + ar(CH.ok) + ' من ' + ar(CH.n) + '</span><span>' + esc(q._s || '') + '</span></div><div class="qb">' + iso(q.body || '') + '</div><div class="opts">';
    KEYS.forEach(function (k, i) { if (q[k] != null && q[k] !== '') h += '<button class="op" data-k="' + k + '"><span class="bub">' + LET[i] + '</span><span class="tx">' + optHtml(q[k]) + '</span></button>'; });
    render(h + '</div></div><div class="grow"></div><div class="foot"><div class="note" style="text-align:center">دقيقة واحدة. مفيش شرح هنا، بس الدرجة.</div></div></div>', { noNav: true });
    typeset(app);
    var lock = false;
    $$('.op').forEach(function (b) {
      b.onclick = function () {
        if (lock) return; lock = true;
        var ok = b.dataset.k === q.answer;
        $$('.op').forEach(function (x) { x.classList.add('dim'); if (x.dataset.k === q.answer) { x.classList.remove('dim'); x.classList.add('good'); } });
        if (!ok) { b.classList.remove('dim'); b.classList.add('bad'); }
        record(q, ok); CH.n++; if (ok) CH.ok++; CH.i++;
        setTimeout(function () { if (CH) chQ(); }, 420);
      };
    });
    $('#xq').onclick = function () { chDone(); };
    clearInterval(chT);
    chT = setInterval(function () {
      if (!CH) { clearInterval(chT); return; }
      var left = Math.ceil((CH.end - Date.now()) / 1000), el = $('#ctm');
      if (left <= 0) { chDone(); return; }
      if (el) el.textContent = ar(left);
    }, 250);
  }
  function chDone() {
    clearInterval(chT); if (!CH) return; var r = CH; CH = null;
    var c = S.chal = S.chal || { streak: 0, last: '', best: 0 }, yd = addDays(dkey(), -1);
    if (c.last !== dkey() && r.n > 0) { c.streak = c.last === yd ? (c.streak || 0) + 1 : 1; c.last = dkey(); }
    c.best = Math.max(c.best || 0, r.ok); save();
    render('<div class="end" style="--sc:#c8962a"><div class="ring" style="--p:' + (r.n ? Math.round(r.ok / r.n * 100) : 0) + '"><div><span><b class="num">' + ar(r.ok) + '/' + ar(r.n) + '</b><small>صح</small></span></div></div><h1>' + (r.ok >= 10 ? 'سريع وعارف' : 'تمام') + '</h1><p>' + (r.n ? 'سلسلة التحدّي: ' + ar(c.streak) + ' يوم.' : 'الوقت خلص من غير إجابات. جرّب تاني.') + '</p><button class="btn gold block" id="ag">تحدّي تاني</button><div style="height:10px"></div><button class="btn ghost block" id="hm">رجوع</button></div>', { noNav: true });
    $('#ag').onclick = function () { go('#/chal'); vChal(); };
    $('#hm').onclick = function () { go('#/tools'); };
  }

  /* ---------- focus hub: sprints, start-now, reminders, 25-min timer ---------- */
  function spS() { var o = S.sp = S.sp || {}; o.sn = o.sn || 'فيزياء'; o.n = o.n || 5; return o; }
  var fcT = null;
  function vFocus() {
    clearInterval(fcT);
    var o = spS(), f = S.focus = S.focus || { until: 0, mins: {} }, act = f.until > Date.now();
    var chips = SUBJECTS.map(function (s) { return '<button class="mchip' + (s.n === o.sn ? ' on' : '') + '" data-sn="' + esc(s.n) + '">' + esc(s.n) + '</button>'; }).join('');
    render(head('وضع التركيز', '#/tools') + '<div class="lead">جولة قصيرة، سؤال واحد في المرة، وراحة لما تحتاج. من غير أي ضغط.</div>' +
      '<div class="focuscard"><div class="fc-top"><span class="fcl">مؤقت 25 دقيقة</span><span class="fcm num">النهاردة: ' + ar(f.mins[dkey()] || 0) + ' دقيقة</span></div><div class="fbig num" id="fk">' + (act ? mmss((f.until - Date.now()) / 1000) : '25:00') + '</div><button class="btn ' + (act ? 'ghost' : 'gold') + ' block" id="fb">' + (act ? 'وقّف المؤقت' : 'ابدأ 25 دقيقة تركيز') + '</button><div class="note" style="margin:10px 0 0">المؤقت بيشتغل والموقع مفتوح. وقت النهاية محفوظ لو رجعت للصفحة، بس التنبيه محتاجها مفتوحة.</div></div>' +
      '<div class="sec"><h3>جولة تركيز</h3><span class="num" style="font-size:13px;color:var(--soft)">' + ar(o.n) + ' أسئلة</span></div><div class="chips">' + chips + '</div>' +
      '<div class="rounds"><button class="rnd" data-n="3"><b class="num">3</b><small>أسئلة · دقيقتين</small></button><button class="rnd on" data-n="5"><b class="num">5</b><small>أسئلة · 5 دقايق</small></button><button class="rnd" data-n="8"><b class="num">8</b><small>أسئلة · 8 دقايق</small></button></div>' +
      '<div class="pad"><button class="btn gold block" id="spgo">ابدأ الجولة</button></div>' +
      '<div class="sec"><h3>محتاج مساعدة تبدأ؟</h3></div><div class="tools"><button class="tool" data-go="#/start"><span class="ti" style="color:#c8962a">' + FI.bolt + '</span><span class="tx"><b>مش عارف تبدأ</b><small>خطوة أولى صغيرة في دقيقتين</small></span></button><button class="tool" data-go="#/remind"><span class="ti" style="color:#a25b3a">' + FI.bell + '</span><span class="tx"><b>تنبيهات باسمك</b><small>يناديك في المواعيد اللي تختارها</small></span></button></div>', { tab: 'tools' });
    bindHead(app); bindTools(app);
    $$('.mchip').forEach(function (b) { b.onclick = function () { o.sn = b.dataset.sn; save(); vFocus(); }; });
    $$('.rnd').forEach(function (b) { b.classList.toggle('on', +b.dataset.n === o.n); b.onclick = function () { o.n = +b.dataset.n; save(); vFocus(); }; });
    $('#spgo').onclick = function () { launchSprint(o.n); };
    $('#fb').onclick = function () {
      if (f.until > Date.now()) f.until = 0; else { f.until = Date.now() + 25 * 60000; try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {} }
      save(); vFocus();
    };
    if (act) {
      fcT = setInterval(function () {
        var el = $('#fk'); if (!el) { clearInterval(fcT); return; }
        var left = Math.round((f.until - Date.now()) / 1000);
        if (left <= 0) { f.until = 0; f.mins[dkey()] = (f.mins[dkey()] || 0) + 25; save(); clearInterval(fcT); try { if (window.Notification && Notification.permission === 'granted') new Notification('خلّصت 25 دقيقة تركيز'); } catch (e) {} toast('خلّصت 25 دقيقة تركيز. تستاهل راحة.'); vFocus(); return; }
        el.textContent = mmss(left);
      }, 500);
    }
  }
  function launchSprint(n) {
    var o = spS(), sn = o.sn;
    toast('بنجهّز الجولة…');
    loadSubject(sn).then(function (A) {
      var Q = realOf(A).filter(function (q) { return q.answer && q[q.answer]; });
      if (!Q.length) { toast('مفيش أسئلة في المادة دي'); return; }
      var wr = shuffle(Q.filter(function (q) { return S.q[q.id] && S.q[q.id].ok === 0; }));
      var un = shuffle(Q.filter(function (q) { return !S.q[q.id]; }));
      var rt = shuffle(Q.filter(function (q) { return S.q[q.id] && S.q[q.id].ok; }));
      var set = wr.concat(un, rt).slice(0, n);
      startCustom({ sn: sn, key: '*', title: 'جولة تركيز · ' + sn, tier: 2, qs: set, nodeQs: Q, mode: 'calm', back: '#/focus', color: sub(sn).c });
      if (run) run.again = function () { launchSprint(n); };
    }).catch(function () { toast('النت واقف، جرّب تاني'); });
  }

  /* ---------- start now helper ---------- */
  var ST_LOCAL = {
    hi: ['تمام، نبدأ صغير.', 'مش محتاج تبدأ كبير. دقيقتين وبس.', 'أول خطوة هي أصعب حاجة، وهنخليها سهلة.'],
    steps: ['افتح درس «{L}» واقرا أول فقرة بس.', 'اكتب على ورقة اسم الدرس وتلات حاجات فاكرها منه.', 'اقرا سؤالين من «{L}» من غير ما تحل.', 'افتح الدرس وشوف عنوانين فرعيين بس.', 'خد نفس، واقرا السؤال الأول بصوت واطي.'],
    micro: ['اقرا أول سطرين', 'علّم على كلمة مش فاهمها', 'اقرا التعريف', 'شوف مثال محلول', 'اقفل الموبايل دقيقة', 'ابدأ بسؤال واحد']
  };
  function stLocal(sn, nm) {
    var L = (S.sp && S.sp.lsn) || 'الدرس', i = new Date().getDate() % ST_LOCAL.steps.length;
    return { hello: (nm ? 'يا ' + nm + '، ' : '') + ST_LOCAL.hi[i % ST_LOCAL.hi.length], step: ST_LOCAL.steps[i].replace('{L}', L), micro: ST_LOCAL.micro.slice(0, 4), ai: false };
  }
  function stName(n) { return (n || (S.rem && S.rem.nm) || S.name || '').trim(); }
  function vStart() {
    var o = spS();
    var chips = SUBJECTS.map(function (s) { return '<button class="mchip' + (s.n === o.sn ? ' on' : '') + '" data-sn="' + esc(s.n) + '">' + esc(s.n) + '</button>'; }).join('');
    render(head('ابدأ دلوقتي', '#/focus') + '<div class="lead">' + (stName() ? 'مش عارف تبدأ يا ' + esc(stName()) + '؟' : 'مش عارف تبدأ؟') + ' هديك خطوة أولى صغيرة، دقيقتين بس.</div>' +
      '<div class="sec"><h3>المادة</h3></div><div class="chips">' + chips + '</div>' +
      '<div class="sec"><h3>الدرس (اختياري)</h3></div><div class="pad"><select class="selin" id="stls"><option value="">أي درس</option></select></div>' +
      '<div class="pad" style="margin-top:14px"><button class="btn gold block" id="stgo">ابدأ دلوقتي</button></div><div id="stout" class="pad"></div>' +
      '<div class="note" style="margin:16px 18px 0">الاقتراحات بيعملها مساعد ذكي مجاني، وممكن يغلط. لو حاجة مش مظبوطة تجاهلها.</div>', { tab: 'tools' });
    bindHead(app);
    $$('.mchip').forEach(function (b) { b.onclick = function () { o.sn = b.dataset.sn; o.lsn = ''; save(); vStart(); }; });
    var sel = $('#stls');
    lessonCounts(o.sn).then(function (L) {
      if (!$('#stls')) return;
      $('#stls').innerHTML = '<option value="">أي درس</option>' + L.filter(function (l) { return (l.real || 0) + (l.na || 0) > 0; }).map(function (l) { return '<option value="' + esc(l.lesson) + '"' + (l.lesson === o.lsn ? ' selected' : '') + '>' + esc(l.lesson) + '</option>'; }).join('');
      $('#stls').onchange = function () { o.lsn = this.value; save(); };
    });
    $('#stgo').onclick = function () { stGo(); };
  }
  function stGo() {
    var o = spS(), btn = $('#stgo'), out = $('#stout'), done = false;
    if (btn) { btn.disabled = true; btn.textContent = 'ثانية واحدة...'; }
    function show(d) {
      if (done) return; done = true;
      if (btn) { btn.disabled = false; btn.textContent = 'غيّر الخطوة'; }
      if (!out || !document.body.contains(out)) return;
      var m = d.micro || [];
      out.innerHTML = '<div class="stcard"><div class="sth">' + esc(d.hello || '') + '</div><div class="stlbl">خطوتك الأولى · دقيقتين</div><div class="stbig">' + esc(d.step || '') + '</div><div class="stlbl">وبعدها، واحدة واحدة</div>' + m.map(function (x) { return '<button class="stm"><span class="stk"></span>' + esc(x) + '</button>'; }).join('') + '<button class="btn gold block" id="stq" style="margin-top:12px">خلّصت الخطوة، هاتلي سؤال</button><div class="note" style="margin:10px 0 0">' + (d.ai ? 'من المساعد الذكي (مجاني)' : 'اقتراح جاهز') + '</div></div>';
      $$('.stm', out).forEach(function (b) { b.onclick = function () { b.classList.toggle('on'); }; });
      $('#stq', out).onclick = stQuestion;
      try { out.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
    }
    var nm = stName();
    post('/api/start', { sn: o.sn, lesson: o.lsn || '', name: nm, kind: 'step' }).then(function (d) {
      if (d && d.step) { d.ai = true; show(d); } else show(stLocal(o.sn, nm));
    }).catch(function () { show(stLocal(o.sn, nm)); });
    setTimeout(function () { show(stLocal(o.sn, nm)); }, 14000);
  }
  function stQuestion() {
    var o = spS();
    loadSubject(o.sn).then(function (A) {
      var P = realOf(A).filter(function (q) { return q.answer && q[q.answer] && q[q.answer]; });
      var L = o.lsn ? P.filter(function (q) { return q.lesson === o.lsn; }) : [];
      if (L.length) P = L;
      var short = P.filter(function (q) { return String(q.body || '').length <= 200 && KEYS.every(function (k) { return String(q[k] || '').length <= 70; }); });
      var pool = short.length ? short : P;
      var fresh = pool.filter(function (q) { return !S.q[q.id]; }); if (!fresh.length) fresh = pool;
      if (!fresh.length) { toast('مفيش أسئلة كفاية في المادة دي.'); return; }
      fresh.forEach(function (q) { if (q._d == null) q._d = difficulty(q); });
      fresh.sort(function (a, b) { return a._d - b._d; });
      var q = fresh[Math.floor(Math.random() * Math.min(5, fresh.length))];
      startCustom({ sn: o.sn, key: keyOf(o.sn, q), title: titleOf(o.sn, keyOf(o.sn, q)), tier: 1, qs: [q], mode: 'calm', back: '#/start', color: sub(o.sn).c });
      if (run) run.again = stQuestion;
    }).catch(function () { toast('النت وحش شوية. جرّب تاني.'); });
  }

  /* ---------- reminders ---------- */
  function rmS() { var r = S.rem = S.rem || {}; r.times = r.times && r.times.length ? r.times : ['18:00']; r.nm = r.nm || ''; r.on = r.on ? 1 : 0; return r; }
  var RM_BODY = ['دقيقتين بس وتبدأ.', 'سؤال واحد بس. إنت قدها.', 'الجولة الصغيرة مستنياك.', 'ابدأ بأسهل حاجة.', 'خطوة صغيرة النهاردة تكفي.'];
  function rmTitle() { var n = stName(rmS().nm); return n ? 'ذاكر يا ' + n : 'ذاكر'; }
  function rmNotify(title, body) {
    toast(title + ' · ' + body);
    try { if (window.Notification && Notification.permission === 'granted') new Notification(title, { body: body, lang: 'ar', dir: 'rtl', tag: 'zaker-rm' }); } catch (e) {}
  }
  function rmTick() {
    var r = rmS(); if (!r.on) return;
    var d = new Date(), hm = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2), key = dkey() + hm;
    if (r.times.indexOf(hm) > -1 && r.fired !== key) { r.fired = key; save(); rmNotify(rmTitle(), RM_BODY[Math.floor(Math.random() * RM_BODY.length)]); }
  }
  function vRemind() {
    var r = rmS(), perm = window.Notification ? Notification.permission : 'unsupported';
    render(head('تنبيهات المذاكرة', '#/focus') + '<div class="lead">التنبيه هيناديك باسمك في المواعيد اللي إنت تختارها، ويفتح لك جولة صغيرة.</div>' +
      '<div class="sec"><h3>اسمك</h3></div><div class="pad"><input class="selin" id="rmn" type="text" maxlength="20" placeholder="اسمك الأول" value="' + esc(r.nm) + '"></div>' +
      '<div class="sec"><h3>المواعيد</h3><span class="num" style="font-size:13px;color:var(--soft)">لحد 3</span></div><div class="pad" id="rmt">' + r.times.map(function (t, i) { return '<div class="rmrow"><input class="selin" type="time" data-i="' + i + '" value="' + t + '"><button class="rmx" data-d="' + i + '">✕</button></div>'; }).join('') + '</div>' +
      (r.times.length < 3 ? '<div class="pad" style="margin-top:8px"><button class="btn ghost block" id="rmadd">+ ضيف ميعاد</button></div>' : '') +
      '<div class="pad" style="margin-top:14px"><button class="sw' + (r.on ? ' on' : '') + '" id="rmon"><span class="kn"></span><span class="tx"><b>شغّل التنبيهات</b><small>كل يوم في المواعيد دي</small></span></button></div>' +
      '<div class="note" style="margin:14px 18px 0">' + ({native:'التنبيه هيوصلك حتى لو التطبيق مقفول.', web:'التنبيه بيوصلك طول ما الموقع مفتوح (حتى في الخلفية). لو اتقفل خالص مش هيوصل.', inapp:'التنبيه بيظهر جوه الصفحة وهي مفتوحة بس. مش بديل عن منبه الموبايل.'})[rmEnv()] + '</div>' +
      '<div class="pad" style="margin-top:14px"><button class="btn ghost block" id="rmtest">جرّب تنبيه دلوقتي</button></div>', { tab: 'tools' });
    bindHead(app);
    var nmI = $('#rmn');
    nmI.oninput = function () { r.nm = nmI.value.trim(); save(); };
    $$('input[type=time]').forEach(function (i) { i.onchange = function () { r.times[+i.dataset.i] = i.value || '18:00'; save(); }; });
    $$('.rmx').forEach(function (b) { b.onclick = function () { r.times.splice(+b.dataset.d, 1); if (!r.times.length) r.times = ['18:00']; save(); vRemind(); }; });
    if ($('#rmadd')) $('#rmadd').onclick = function () { r.times.push('20:00'); save(); vRemind(); };
    $('#rmon').onclick = function () {
      r.on = r.on ? 0 : 1; save();
      if (r.on && window.Notification && Notification.permission === 'default') { try { Notification.requestPermission().then(function () { vRemind(); }); return; } catch (e) {} }
      vRemind();
    };
    $('#rmtest').onclick = function () {
      if (window.Notification && Notification.permission === 'default') { try { Notification.requestPermission().then(function () { rmNotify(rmTitle(), RM_BODY[0]); }); return; } catch (e) {} }
      rmNotify(rmTitle(), RM_BODY[0]);
    };
    if (r.on && perm === 'denied') { var n = $('#rmtest'); if (n) n.insertAdjacentHTML('afterend', '<div class="note" style="margin:10px 18px 0">إذن الإشعارات مقفول في المتصفح، افتحه من إعدادات الموقع. التنبيه هيظهر جوه الصفحة بس.</div>'); }
  }

  /* ---------- coach ---------- */
  function vCoach() {
    var myEpoch=viewEpoch;
    S.coach = S.coach || [];
    if (!S.coach.length) S.coach.push({ role: 'assistant', content: 'أهلاً. أنا مدرّبك. قولي بتذاكر إيه وامتحاناتك امتى، وأنا أرتّب لك الخطة.' });
    function draw(thinking) {
      if(myEpoch!==viewEpoch)return;
      var h = head('مدرّبي', '#/tools') + '<div class="lead">قوله موادك ومواعيد امتحاناتك، وهو يرتّب خطتك. ردوده بالذكاء الاصطناعي.</div><div class="chat" id="cl">';
      S.coach.forEach(function (m) { h += '<div class="msg ' + (m.role === 'user' ? 'me' : 'ai') + '">' + esc(m.content) + '</div>'; });
      if (thinking) h += '<div class="msg ai dim">بيفكر…</div>';
      h += '</div><div class="cin"><textarea id="ct" rows="1" placeholder="اكتب لمدرّبك…"></textarea><button class="snd" id="cs">إرسال</button></div><div class="note" style="margin:8px 18px 0">ردود المدرّب من ذكاء اصطناعي، ممكن يغلط. الخطة اللي بيقترحها بتتحفظ في "خطتي" وتقدر تعدّلها.</div>';
      render(h, { tab: 'tools' }); bindHead(app);
      var ta = $('#ct');
      $('#cs').onclick = function () {
        var t = ta.value.trim(); if (!t || this.disabled) return;
        S.coach.push({ role: 'user', content: t }); if (S.coach.length > 30) S.coach = S.coach.slice(-30); save();
        draw(true);
        post('/api/coach', { messages: S.coach.slice(-10), today: dkey(), plan: S.plan ? { date: S.plan.exam, subs: S.plan.subs, exams: S.plan.exams } : null }).then(function (d) {
          var r = d.reply || ('مدرّبك مش متاح دلوقتي (كود ' + d._code + ')');
          if (d._code === 200) S.coach.push({ role: 'assistant', content: r });
          var pl = d.plan;
          if (pl && pl.subs && pl.subs.length && pl.date) { S.plan = { exam: pl.date, exams: pl.exams || {}, subs: pl.subs, skip: {}, today: null, made: dkey() }; S.coach.push({ role: 'assistant', content: '✓ حطيت الخطة في صفحة خطتي.' }); }
          save(); draw();
          if (pl) { var cl = $('#cl'); if (cl) { cl.insertAdjacentHTML('beforeend', '<button class="btn ghost block" id="op" style="margin-top:10px">افتح خطتي</button>'); $('#op').onclick = function () { go('#/plan'); }; } }
        }).catch(function () { S.coach.push({ role: 'assistant', content: 'مفيش نت. جرّب تاني.' }); save(); draw(); });
      };
      var cl = $('#cl'); if (cl) cl.scrollTop = cl.scrollHeight;
    }
    draw();
  }

  /* ---------- plan ---------- */
  var UC = {};
  function unitsOf(sn) {
    if (UC[sn]) return UC[sn];
    return UC[sn] = loadSubject(sn).then(function (A) {
      var cnt = {}; realOf(A).forEach(function (q) { var k = keyOf(sn, q); cnt[k] = (cnt[k] || 0) + 1; });
      var C = (CUR && CUR[sn]) || [], out = [];
      C.forEach(function (ch, i) {
        var keys = ch.lessons.map(function (x) { return x.id; }).concat(['g' + i]), tasks = [];
        keys.forEach(function (k) { if (cnt[k]) tasks.push({ sn: sn, key: k, title: titleOf(sn, k), n: cnt[k] }); });
        if (tasks.length) out.push({ id: sn + '#' + i, title: ch.t, tasks: tasks });
      });
      return out;
    }).catch(function () { return []; });
  }
  function liveSubjects() { return Promise.all(SUBJECTS.map(function (s) { return unitsOf(s.n).then(function (u) { return u.length ? s : null; }); })).then(function (a) { return a.filter(Boolean); }); }
  function taskDone(t) { var a = keyAcc(t.sn, t.key); return a.n >= 3 && a.acc >= .7; }
  function planTasks() {
    var P = S.plan; if (!P) return Promise.resolve([]);
    return Promise.all(P.subs.map(function (sn) {
      return unitsOf(sn).then(function (U) {
        var skip = P.skip[sn] || [], list = [];
        U.forEach(function (u) { if (skip.indexOf(u.id) < 0) u.tasks.forEach(function (t) { list.push({ sn: t.sn, key: t.key, title: t.title, n: t.n }); }); });
        list.forEach(function (t) { t.done = (function(){var n=0;for(var id in S.q){var r=S.q[id];if(r.s===t.sn&&r.k===t.key&&r.ok)n++;}return n>=t.n*.7;})(); });
        return list;
      });
    })).then(function (per) {
      var out = [], i = 0, more = true;
      while (more) { more = false; per.forEach(function (l) { if (i < l.length) { out.push(l[i]); more = true; } }); i++; }
      return out;
    });
  }
  function subAcc(sn) { var n = 0, ok = 0; for (var id in S.q) { var r = S.q[id]; if (r.s === sn) { n++; if (r.ok) ok++; } } return { n: n, acc: n ? Math.round(100 * ok / n) : null }; }
  function levelOf(a) { if (a.n < 5) return { t: 'لسه مبدأتش', c: '#b9a78e' }; if (a.acc >= 80) return { t: 'قوي', c: '#2b7a58' }; if (a.acc >= 60) return { t: 'كويس', c: '#c8962a' }; return { t: 'محتاج شغل', c: '#d2452f' }; }
  function ensureToday(T) {
    var P = S.plan, td = dkey(), pend = T.filter(function (t) { return !t.done; });
    if (!P.today || P.today.d !== td) { var quota = Math.max(1, Math.ceil(pend.length / daysLeft())); P.today = { d: td, keys: pend.slice(0, quota).map(function (t) { return t.sn + '|' + t.key; }) }; save(); }
    return P.today;
  }
  function vPlan() {
    if (!S.plan) return vPlanDate();
    var P = S.plan;
    render(head('خطتي', '#/tools') + '<div id="pl"><div class="sk" style="height:80px"></div><div class="sk" style="height:120px"></div></div>', { tab: 'tools' }); bindHead(app);
    planTasks().then(function (T) {
      var td = ensureToday(T), todayT = [];
      td.keys.forEach(function (k) { T.forEach(function (t) { if (t.sn + '|' + t.key === k) todayT.push(t); }); });
      var left = todayT.filter(function (t) { return !t.done; }).length, pend = T.filter(function (t) { return !t.done; }), due = wrongIds().length;
      var mk = left === 0 ? 'done' : (todayT.length - left ? 'some' : (daysLeft() < 20 && pend.length / daysLeft() > 2 ? 'late' : 'start'));
      var h = '<div class="big"><div class="kpi"><b class="num">' + ar(daysLeft()) + '</b><small>يوم للامتحان</small></div><div class="kpi"><b class="num">' + ar(pend.length) + '</b><small>درس فاضل</small></div><div class="kpi"><b class="num">' + ar(todayT.length - left) + '/' + ar(todayT.length) + '</b><small>مهام النهاردة</small></div></div>' + motLine(mk);
      h += '<div class="sec"><h3>مهام النهاردة</h3><span style="font-size:13px;color:var(--soft)">' + esc(P.exam) + '</span></div>';
      if (todayT.length) { h += '<div class="pad">' + todayT.map(function (t, i) { var s = sub(t.sn); return '<button class="hcard' + (t.done ? ' dn' : '') + '" data-sn="' + esc(t.sn) + '" data-k="' + esc(t.key) + '"><span class="hi" style="background:' + (t.done ? '#2b7a58' : s.c) + '">' + (t.done ? IC.check.replace('<svg', '<svg width="20" height="20"') : ar(i + 1)) + '</span><span class="hx"><b>' + esc(t.title) + '</b><small>' + esc(t.sn) + '</small></span><span class="hg">' + IC.back + '</span></button>'; }).join('') + '</div>'; }
      else h += '<div class="pad"><div class="empty">مفيش مهام. كل الدروس اللي اخترتها خلصت.</div></div>';
      if (due) h += '<div class="sec"><h3>مراجعة</h3></div><div class="pad"><button class="hcard" data-go="#/night"><span class="hi" style="background:#d2452f">' + FI.moon + '</span><span class="hx"><b>راجع ' + ar(due) + ' سؤال غلطت فيهم</b><small>' + esc(mot('wrong')) + '</small></span><span class="hg">' + IC.back + '</span></button></div>';
      h += '<div class="sec"><h3>مستواك في كل مادة</h3></div><div class="pad">' + P.subs.map(function (sn) { var a = subAcc(sn), L = levelOf(a); return '<div class="lvr"><b>' + esc(sn) + '</b><span class="lvt" style="background:' + L.c + '">' + L.t + '</span><small>' + (a.n ? ar(a.acc) + '٪ دقة من ' + ar(a.n) + ' إجابة' : 'ابدأ أي درس') + '</small></div>'; }).join('') + '</div>';
      h += '<div class="pad" style="margin-top:16px"><button class="btn ghost block" data-go="#/growth">أنا بتحسن؟ قبل وبعد</button></div><div class="pad" style="margin-top:10px"><button class="btn ghost block" id="pedit">عدّل الخطة</button></div>';
      $('#pl').innerHTML = h; bindHead(app); bindTools($('#pl'));
      $$('#pl .hcard').forEach(function (b) { if (b.dataset.sn) b.onclick = function () { openNodeByKey(b.dataset.sn, b.dataset.k); }; });
      $('#pedit').onclick = function () { S.plan = null; save(); vPlanDate(); };
    }).catch(function () { var p = $('#pl'); if (p) p.innerHTML = '<div class="empty">مش قادر أحمّل الخطة. جرّب تاني.</div>'; });
  }
  function vPlanDate() {
    var d = addDays(dkey(), 60), cur = (S.planDraft && S.planDraft.exam) || d;
    render(head('خطة جديدة', '#/plan') + '<div class="sign">الخطوة 1 من 3</div><div class="bigq">امتى امتحانك؟</div><div class="lead">هنقسّم الدروس على الأيام اللي فاضلة.</div>' +
      '<div class="chips">' + [30, 60, 100].map(function (n) { return '<button class="mchip" data-d="' + n + '">' + (n === 30 ? 'بعد شهر' : n === 60 ? 'بعد شهرين' : 'بعد 3 شهور') + '</button>'; }).join('') + '</div>' +
      '<div class="pad"><input class="selin" id="dt" type="date" value="' + cur + '"></div><div class="pad" style="margin-top:14px"><button class="btn gold block" id="go">التالي</button></div>', { tab: 'tools' });
    bindHead(app);
    $$('.mchip').forEach(function (b) { b.onclick = function () { $('#dt').value = addDays(dkey(), +b.dataset.d); }; });
    $('#go').onclick = function () {
      var v = $('#dt').value; if (!v || v <= dkey()) { $('#dt').style.borderColor = 'var(--pen)'; return; }
      S.planDraft = { exam: v, subs: (S.planDraft && S.planDraft.subs) || [], skip: {} }; save(); go('#/plan/subs');
    };
  }
  function vPlanSubs() {
    if (!S.planDraft) return vPlanDate();
    render(head('خطة جديدة', '#/plan') + '<div class="sign">الخطوة 2 من 3</div><div class="bigq">إيه المواد اللي عايز تلحقها؟</div><div class="lead">اختار المواد اللي عليها مذاكرة متأخرة.</div><div class="pad" id="ss"><div class="sk" style="height:60px"></div><div class="sk" style="height:60px"></div></div><div class="pad" style="margin-top:14px"><button class="btn gold block" id="go">التالي</button></div>', { tab: 'tools' });
    bindHead(app);
    liveSubjects().then(function (L) {
      var box = $('#ss'); if (!box) return;
      box.innerHTML = L.map(function (s) { return '<button class="hcard pick' + (S.planDraft.subs.indexOf(s.n) >= 0 ? ' on' : '') + '" data-sn="' + esc(s.n) + '"><span class="hi" style="background:' + s.c + '">' + gl(s.g).replace('<svg', '<svg width="20" height="20"') + '</span><span class="hx"><b>' + esc(s.n) + '</b></span><span class="chk"></span></button>'; }).join('');
      $$('.hcard', box).forEach(function (b) {
        b.onclick = function () { var i = S.planDraft.subs.indexOf(b.dataset.sn); if (i >= 0) S.planDraft.subs.splice(i, 1); else S.planDraft.subs.push(b.dataset.sn); b.classList.toggle('on'); save(); };
      });
    });
    $('#go').onclick = function () { if (!S.planDraft.subs.length) { toast('اختار مادة واحدة على الأقل'); return; } go('#/plan/units/0'); };
  }
  function vPlanUnits(i) {
    var Dr = S.planDraft; if (!Dr || !Dr.subs.length) return vPlanDate();
    if (i >= Dr.subs.length) { S.plan = { exam: Dr.exam, exams: Dr.exams || {}, subs: Dr.subs.slice(), skip: Dr.skip, today: null, made: dkey() }; S.planDraft = null; save(); go('#/plan'); return; }
    var sn = Dr.subs[i], s = sub(sn);
    render(head(sn, '#/plan') + '<div class="sign">الخطوة 3 من 3 · ' + ar(i + 1) + ' من ' + ar(Dr.subs.length) + '</div><div class="bigq">إيه اللي لسه ما ذاكرتوش؟</div><div class="lead">شيل اللي خلص، وهنحسب الباقي على الأيام.</div><div class="pad" id="uu"><div class="sk" style="height:60px"></div><div class="sk" style="height:60px"></div></div><div class="pad" style="margin-top:14px"><button class="btn gold block" id="go">' + (i + 1 >= Dr.subs.length ? 'خلّص الخطة' : 'المادة اللي بعدها') + '</button></div>', { tab: 'tools' });
    bindHead(app);
    unitsOf(sn).then(function (U) {
      var box = $('#uu'); if (!box) return;
      var skip = Dr.skip[sn] = Dr.skip[sn] || [];
      box.innerHTML = U.map(function (u, k) { return '<button class="hcard pick' + (skip.indexOf(u.id) < 0 ? ' on' : '') + '" data-id="' + esc(u.id) + '"><span class="hi" style="background:' + s.c + '">' + ar(k + 1) + '</span><span class="hx"><b>' + esc(u.title) + '</b><small>' + ar(u.tasks.length) + ' درس</small></span><span class="chk"></span></button>'; }).join('');
      $$('.hcard', box).forEach(function (b) { b.onclick = function () { var j = skip.indexOf(b.dataset.id); if (j >= 0) skip.splice(j, 1); else skip.push(b.dataset.id); b.classList.toggle('on'); save(); }; });
    });
    $('#go').onclick = function () { go('#/plan/units/' + (i + 1)); };
  }

  /* ---------- full auto plan ---------- */
  function vAuto() {
    var P = S.ap = S.ap || { subs: [], exams: {}, mins: 120, start: '17:00' };
    var d0 = (S.plan && S.plan.exam) || addDays(dkey(), 30);
    var h = head('خطة كاملة', '#/tools') + '<div class="lead">اختار موادك ومواعيد امتحاناتك والوقت اللي معاك كل يوم. هنرتّب جدول كامل، ويبدأ بالدروس الأضعف عندك.</div>' +
      '<div class="sec"><h3>المواد</h3></div><div class="chips">' + SUBJECTS.map(function (x) { return '<button class="mchip' + (P.subs.indexOf(x.n) >= 0 ? ' on' : '') + '" data-sn="' + esc(x.n) + '">' + esc(x.n) + '</button>'; }).join('') + '</div>';
    if (P.subs.length) {
      h += '<div class="sec"><h3>مواعيد الامتحانات</h3></div><div class="pad">' + P.subs.map(function (n) { return '<div class="drow"><b>' + esc(n) + '</b><input class="selin" type="date" data-e="' + esc(n) + '" value="' + (P.exams[n] || d0) + '" min="' + addDays(dkey(), 1) + '"></div>'; }).join('') + '</div>';
    }
    h += '<div class="sec"><h3>الوقت</h3></div><div class="pad"><div class="drow"><b>ساعات المذاكرة كل يوم</b><select class="selin" id="am" style="max-width:110px">' + [60, 90, 120, 180, 240, 300].map(function (m) { return '<option value="' + m + '"' + (P.mins === m ? ' selected' : '') + '>' + ar(m / 60) + ' ساعات</option>'; }).join('') + '</select></div><div class="drow"><b>بتبدأ الساعة</b><input class="selin" type="time" id="at" value="' + P.start + '" style="max-width:130px"></div></div>' +
      '<div class="pad" style="margin-top:14px"><button class="btn gold block" id="ag">رتّب لي الجدول</button></div><div class="note" style="margin:12px 18px 0">الجدول بيبدأ بالدروس الأضعف، وبيراجع غلطاتك قبل الامتحان بيوم. تقدر تعدّل كل حصة بعد كده.</div>';
    render(h, { tab: 'tools' }); bindHead(app);
    $$('.mchip').forEach(function (b) { b.onclick = function () { var n = b.dataset.sn, i = P.subs.indexOf(n); if (i >= 0) P.subs.splice(i, 1); else P.subs.push(n); save(); vAuto(); }; });
    $$('[data-e]').forEach(function (b) { b.onchange = function () { P.exams[b.dataset.e] = b.value; save(); }; });
    $('#am').onchange = function () { P.mins = +this.value; save(); };
    $('#at').onchange = function () { P.start = this.value || '17:00'; save(); };
    $('#ag').onclick = function () {
      if (!P.subs.length) { toast('اختار مادة واحدة على الأقل'); return; }
      P.subs.forEach(function (n) { if (!P.exams[n]) P.exams[n] = d0; });
      var bad = P.subs.filter(function (n) { return P.exams[n] <= dkey(); });
      if (bad.length) { toast('ميعاد امتحان ' + bad[0] + ' لازم يكون بعد النهاردة'); return; }
      var btn = this; btn.disabled = true; btn.textContent = 'بنرتّب...';
      Promise.all(P.subs.map(function (n) { return loadSubject(n); })).then(function (all) { buildAuto(P, all); });
    };
  }
  function buildAuto(P, all) {
    var q = {};
    P.subs.forEach(function (n, k) {
      var A = realOf(all[k]), by = {};
      A.forEach(function (x) { var kk = keyOf(n, x); (by[kk] = by[kk] || []).push(x); });
      var L = Object.keys(by).map(function (kk) {
        var Q = by[kk], sol = 0; Q.forEach(function (x) { if (S.q[x.id]) sol++; });
        var a = keyAcc(n, kk), unsolved = Math.max(0, Q.length - sol);
        var w = (a.acc == null ? .5 : 1 - a.acc) * .6 + (unsolved / Q.length) * .4;
        return { l: kk, title: titleOf(n, kk), units: Math.max(1, Math.min(4, Math.round(Q.length / 40))), w: w, weak: a.acc != null && a.acc < .5 };
      });
      L.sort(function (x, y) { return y.w - x.w; });
      q[n] = []; L.forEach(function (x) { for (var u = 0; u < x.units; u++) q[n].push({ l: x.l, title: x.title, weak: x.weak, u: u }); });
    });
    var items = [], last = P.subs.reduce(function (m, n) { return P.exams[n] > m ? P.exams[n] : m; }, dkey());
    var slots = Math.max(1, Math.min(6, Math.floor(P.mins / 55)));
    for (var day = dkey(); day < last && items.length < 160; day = addDays(day, 1)) {
      var live = P.subs.filter(function (n) { return P.exams[n] > day; }); if (!live.length) break;
      var t = parseInt(P.start.slice(0, 2), 10) * 60 + parseInt(P.start.slice(3), 10);
      for (var k = 0; k < slots; k++) {
        if (t + 45 > 23 * 60) break;
        var best = null, bs = -1;
        live.forEach(function (n) { var dl = Math.max(1, diffDays(day, P.exams[n])), sc = (q[n].length + 1) / dl; if (sc > bs) { bs = sc; best = n; } });
        var dleft = diffDays(day, P.exams[best]), it = q[best].shift();
        var lesson = it ? it.l : '', note = it ? (it.weak ? 'درس ضعيف عندك، ركّز' : it.u ? 'تمارين وأسئلة' : 'فهم ثم أسئلة') : 'مراجعة عامة';
        if (dleft <= 1) { lesson = ''; note = 'مراجعة غلطاتك قبل الامتحان'; }
        items.push({ day: day, start: ('0' + Math.floor(t / 60)).slice(-2) + ':' + ('0' + (t % 60)).slice(-2), mins: 45, subject: best, lesson: lesson, lessonTitle: it ? it.title : '', note: note });
        t += 55;
      }
    }
    S.vp = S.vp || {}; S.vp.items = items; S.vp.draft = ''; save();
    toast('الجدول جاهز: ' + ar(items.length) + ' حصة');
    go('#/voice');
  }

  /* ---------- voice schedule ---------- */
  function vpItems() { return (S.vp = S.vp || { items: [] }).items || (S.vp.items = []); }
  function vpChime() {
    try {
      var A = window.AudioContext || window.webkitAudioContext, c = new A(), t = c.currentTime;
      [[659.25, 0], [783.99, .16], [987.77, .32], [1318.51, .5]].forEach(function (n) {
        var o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0, t + n[1]); g.gain.linearRampToValueAtTime(.3, t + n[1] + .02); g.gain.exponentialRampToValueAtTime(.001, t + n[1] + .7);
        o.connect(g); g.connect(c.destination); o.start(t + n[1]); o.stop(t + n[1] + .75);
      });
    } catch (e) {}
  }
  function vpTick() {
    var now = new Date(), d = dkey(now), hm = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
    (S.vp && S.vp.items || []).forEach(function (it) {
      if (it.day === d && it.start === hm && it.fired !== d + hm) {
        it.fired = d + hm; save(); vpChime();
        var msg = 'وقت ' + (it.subject || 'المذاكرة') + (it.lessonTitle || it.lesson ? ' · ' + (it.lessonTitle || it.lesson) : '');
        toast(msg);
        try { if (window.Notification && Notification.permission === 'granted') new Notification('ذاكر', { body: msg, lang: 'ar', dir: 'rtl' }); } catch (e) {}
      }
    });
  }
  function vVoice() {
    var myEpoch=viewEpoch;
    var items = vpItems();
    function days() { var m = {}; items.forEach(function (it, i) { (m[it.day] = m[it.day] || []).push(i); }); return Object.keys(m).sort().map(function (k) { return [k, m[k]]; }); }
    function fmtDay(k) { var w = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'][new Date(k + 'T12:00:00').getDay()]; return w + ' ' + k.slice(5).replace('-', '/') + (k === dkey() ? ' · النهاردة' : ''); }
    function draw(msg) {
      if(myEpoch!==viewEpoch)return;
      var h = head('جدولي بالصوت', '#/tools') + '<div class="lead">سجّل رسالة صوتية تقول فيها عندك إيه ومحتاج تذاكر إيه، والذكاء الاصطناعي يرتّبها جدول. تعدّله بإيدك زي ما تحب.</div>' +
        '<div class="pad"><button class="btn ghost block" data-go="#/auto">خطة كاملة لحد الامتحان (من غير صوت)</button></div>' +
        '<div class="rec"><button class="mic" id="vm">' + FI.mic + '</button><div id="vs" class="note" style="margin:8px 0 0;text-align:center">' + (msg || 'دوس واتكلم (لحد 90 ثانية)') + '</div></div>' +
        '<div class="pad"><textarea id="vt" class="selin" rows="2" placeholder="الكلام اللي هيتحوّل لجدول بيظهر هنا. تقدر تعدّله أو تكتب بنفسك…"></textarea><button class="btn gold block" id="vg" style="margin-top:10px">رتّب الجدول</button></div>';
      if (items.length) {
        days().forEach(function (g) {
          h += '<div class="sec"><h3>' + fmtDay(g[0]) + '</h3><span class="num" style="font-size:13px;color:var(--soft)">' + ar(g[1].length) + ' حصة</span></div>';
          g[1].forEach(function (i) {
            var it = items[i];
            h += '<div class="sess" data-i="' + i + '"><div class="srow when"><input class="selin" type="time" data-f="start" value="' + it.start + '"><input class="selin" type="date" data-f="day" value="' + it.day + '"><button class="rmx" data-del="' + i + '">✕</button></div><div class="srow"><select class="selin" data-f="subject"><option value="">مادة</option>' + SUBJECTS.map(function (s) { return '<option' + (s.n === it.subject ? ' selected' : '') + '>' + s.n + '</option>'; }).join('') + '</select><input class="selin" data-f="lesson" placeholder="الدرس" value="' + esc(it.lessonTitle || it.lesson || '') + '" style="flex:1"><input class="selin num" type="number" data-f="mins" min="10" max="180" value="' + it.mins + '" style="width:66px"></div>' + (it.note ? '<div class="snote">' + esc(it.note) + '</div>' : '') + '</div>';
          });
        });
        h += '<div class="pad" style="margin-top:12px"><button class="btn ghost block" id="va">+ أضف حصة</button></div>';
      }
      if (!items.length) h += '<div class="pad" style="margin-top:12px"><button class="btn ghost block" id="va">+ أضف حصة بإيدك</button></div>';
      if (window.Notification && Notification.permission === 'default') h += '<div class="pad" style="margin-top:10px"><button class="btn ghost block" id="vn">فعّل التنبيهات</button></div>';
      h += '<div class="note" style="margin:14px 18px 0">التنبيه بيشتغل والموقع مفتوح. لو قفلت الموقع مش هيشتغل، استخدم منبّه الموبايل كمان.</div>';
      render(h, { tab: 'tools' }); bindHead(app); bindTools(app);
      $('#vt').value = (S.vp && S.vp.draft) || '';
      $('#vt').oninput = function () { S.vp.draft = this.value; };
      var rec = null, chunks = [], stream = null, timer = null, mic = $('#vm'), vs = $('#vs');
      mic.onclick = function () {
        if (rec) { rec.stop(); return; }
        if (!navigator.mediaDevices || !window.MediaRecorder) return draw('المتصفح ده مش بيسجّل صوت. اكتب كلامك تحت.');
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
          stream = s; chunks = []; rec = new MediaRecorder(s); var t0 = Date.now();
          rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
          rec.onstop = function () {
            clearInterval(timer); stream.getTracks().forEach(function (t) { t.stop(); });
            var blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }); rec = null; mic.classList.remove('on');
            vs.textContent = 'بنسمع ونرتّب… ثواني';
            fetch('/api/voiceplan', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/octet-stream', 'X-Mime': blob.type, 'X-Today': dkey(), 'X-Step': 'stt' }, body: blob })
              .then(function (r) { return r.json().then(function (d) { d._code = r.status; return d; }); })
              .then(function (d) { if (d._code !== 200 || !d.transcript) return draw(d.note || 'معرفتش أسمع التسجيل، جرّب تاني أو اكتب كلامك.'); S.vp.draft = d.transcript; save(); draw('اللي سمعته مكتوب تحت. صحّحه وبعدين دوس "رتّب الجدول".'); })
              .catch(function () { draw('مفيش نت. جرّب تاني.'); });
          };
          rec.start(); mic.classList.add('on'); vs.textContent = 'بسمعك… دوس تاني عشان تخلّص';
          timer = setInterval(function () { var s2 = Math.round((Date.now() - t0) / 1000); vs.textContent = 'بسمعك ' + ar(s2) + ' ث · دوس تاني للإنهاء'; if (s2 >= 90 && rec) rec.stop(); }, 500);
        }).catch(function () { draw('محتاج إذن الميكروفون. اسمح له أو اكتب كلامك.'); });
      };
      $('#vg').onclick = function () {
        var t = $('#vt').value.trim(); if (!t) return;
        vs.textContent = 'بنرتّب… ثواني';
        post('/api/voiceplan', { text: t, today: dkey() }).then(function (d) {
          if (d._code !== 200 || !d.items) return draw(d.note || 'حصلت مشكلة، جرّب تاني.');
          S.vp.items = items = d.items; S.vp.draft = ''; save(); draw(d.note || 'الجدول جاهز. عدّل اللي يعجبك.');
        }).catch(function () { draw('مفيش نت. جرّب تاني.'); });
      };
      $$('.sess [data-f]').forEach(function (el) {
        el.onchange = function () {
          var i = +el.closest('.sess').dataset.i, f = el.dataset.f;
          items[i][f] = f === 'mins' ? Math.min(180, Math.max(10, +el.value || 45)) : el.value;
          if(f==='lesson')items[i].lessonTitle='';
          items[i].fired = '';
          items.sort(function (a, b) { return (a.day + a.start) < (b.day + b.start) ? -1 : 1; });
          save(); draw();
        };
      });
      $$('[data-del]').forEach(function (b) { b.onclick = function () { items.splice(+b.dataset.del, 1); save(); draw(); }; });
      if ($('#va')) $('#va').onclick = function () { items.push({ day: dkey(), start: '17:00', mins: 45, subject: '', lesson: '', note: '' }); save(); draw(); };
      if ($('#vn')) $('#vn').onclick = function () { Notification.requestPermission().then(function () { draw(); }); };
    }
    draw();
  }

  /* ---------- before / after ---------- */
  function vGrowth() {
    var subs = (S.plan && S.plan.subs) || SUBJECTS.map(function (s) { return s.n; });
    var h = head('قبل وبعد', '#/tools') + '<div class="lead">أول 10 إجابات في كل مادة مقابل آخر 20. لو الرقم طلع، يبقى إنت بتتحسن.</div>';
    var any = false;
    subs.forEach(function (sn) {
      var b = (S.base || {})[sn], r = (S.rec || {})[sn] || [];
      if (!b || b.n < 10) return;
      any = true;
      var before = Math.round(100 * b.c / b.n), cur = null, txt = 'كمّل شوية عشان نقيس';
      if (r.length >= 10) { cur = Math.round(100 * r.reduce(function (x, y) { return x + y; }, 0) / r.length); var df = cur - before; txt = df >= 5 ? 'اتحسنت ' + ar(df) + '٪' : df <= -5 ? 'نزلت ' + ar(-df) + '٪ شوية، عادي، راجع الغلطات' : 'ثابت، كمّل'; }
      var s = sub(sn);
      h += '<div class="pad"><div class="grw"><b>' + esc(sn) + '</b><div class="gb"><span>قبل</span><i style="width:' + before + '%;background:#b9a78e"></i><em class="num">' + ar(before) + '٪</em></div>' + (cur != null ? '<div class="gb"><span>دلوقتي</span><i style="width:' + cur + '%;background:' + s.c + '"></i><em class="num">' + ar(cur) + '٪</em></div>' : '') + '<small>' + txt + '</small></div></div>';
    });
    if (!any) h += '<div class="empty">لسه بدري. حل 10 أسئلة في أي مادة والمقارنة هتبدأ تظهر.</div>';
    h += '<div class="sec"><h3>آخر 14 يوم · دقة الإجابات</h3></div><div class="spk">';
    for (var i = 13; i >= 0; i--) { var d = addDays(dkey(), -i), x = (S.dayacc || {})[d], p = x && x.n ? Math.round(100 * x.c / x.n) : 0; h += '<div title="' + d + '"><i style="height:' + Math.max(4, p * .7) + 'px;opacity:' + (x && x.n ? 1 : .25) + '"></i></div>'; }
    h += '</div>' + motLine(any ? 'some' : 'start');
    render(h, { tab: 'tools' }); bindHead(app);
  }

  /* native reminders bridge (Android app) */
  function rmSyncNative() {
    if (!(window.ZakerNative && window.ZakerNative.setReminders) || !S.rem) return;
    var r = rmS();
    window.ZakerNative.setReminders(JSON.stringify({ on: r.on ? true : false, title: rmTitle(), bodies: RM_BODY, times: r.times, url: '/#/start' }));
  }
  function rmEnv() {
    if (window.ZakerNative && window.ZakerNative.setReminders) return 'native';
    if ('serviceWorker' in navigator && window.Notification && !/; wv\)|Version\/[\d.]+ Chrome/.test(navigator.userAgent)) return 'web';
    return 'inapp';
  }
  (function migrate() {
    if (ZK_WAS_NEW) return;
    try {
      var o = JSON.parse(localStorage.getItem('mahattat.learn.v1') || 'null'); if (!o) return;
      if (o.days) for (var k in o.days) S.days[k] = Math.max(S.days[k] || 0, o.days[k]);
      if (o.rm && o.rm.nm) { S.rem = S.rem || {}; S.rem.nm = o.rm.nm; S.rem.times = o.rm.times || ['18:00']; S.rem.on = o.rm.on ? 1 : 0; }
      S.seen = 1; save();
    } catch (e) {}
  })();
  setTimeout(function () { try { rmSyncNative(); } catch (e) {} }, 1500);
  setInterval(function () { vpTick(); rmTick(); }, 20000);

  /* ---------- question bank: ministry books (drafts) + exams ---------- */
  var BK = { kind: 'book', stream: '' };
  function bkBadges(it) {
    var b = '';
    if (it.year) b += '<span class="bb">' + esc(String(it.year)) + '</span>';
    if (it.math_review) b += '<span class="bb rev">محتاج مراجعة (أرقام/رموز)</span>';
    if (it.note) b += '<span class="bb vis">' + esc(it.note) + '</span>';
    if (it.needs_visual) b += '<span class="bb vis">فيه شكل أو جدول ناقص</span>';
    (it.streams || []).forEach(function (s) { b += '<span class="bb bbs">' + esc(s === 'أزهر' ? 'أزهر' : 'عام') + '</span>'; });
    return b;
  }
  function bkCard(it) {
    var h = '<div class="bq"><div class="bqh">' + bkBadges(it) + '</div>';
    if (it.image) h += '<img class="bqi" loading="lazy" src="' + esc(absFig(it.image)) + '" alt="سؤال">';
    var qbt = qBody(it);
    if (qbt) h += '<div class="bqt">' + (it.pool === 'q' ? iso(qbt) : iso2(qbt)) + '</div>';
    if (it.choices && it.choices.length) h += '<ul class="bqc">' + it.choices.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>';
    var m = [];
    if (it.lesson) m.push(it.lesson);
    if (it.source_label) m.push(it.source_label);
    if (m.length) h += '<div class="bqm">' + esc(m.join(' · ')) + '</div>';
    if (it.answer) h += '<div class="bqa">الإجابة الرسمية: ' + esc(it.answer) + '</div>';
    if (it.book_answer) h += '<div class="bqa bqbk">إجابة الكتاب: ' + esc(it.book_answer) + '</div>';
    if (it.ai_answer || it.ai_answer_text) {
      var cf = it.ai_confidence === 'high' ? 'عالية' : (it.ai_confidence === 'medium' ? 'متوسطة' : (it.ai_confidence === 'low' ? 'أقل' : ''));
      h += '<div class="bqai"><div class="bqaih"><span>إجابة ذكاء اصطناعي، غير رسمية</span>' + (cf ? '<span class="bqaic">ثقة ' + cf + '</span>' : '') + '</div>';
      var at = (it.ai_answer_text || '').trim();
      if (!at && it.ai_answer) at = it.ai_answer;
      if (at) h += '<div class="bqais">' + esc(at) + '</div>';
      if (it.ai_explanation) h += '<div class="bqaie">' + esc(it.ai_explanation) + '</div>';
      h += '</div>';
    } else if (!it.book_answer && !it.answer) {
      h += '<div class="bqm">مفيش إجابة.</div>';
    }
    return h + '</div>';
  }
  function vBank() {
    render(head('بنك الأسئلة', '#/tools') + '<div class="lead">أسئلة كتب الوزارة مكتوبة بالقراءة الآلية، فهي <b>مسودة غير مؤكدة</b> وملهاش إجابات رسمية، وممكن فيها أخطاء أو أشكال ناقصة. استخدمها للتدريب مش كمصدر نهائي.</div><div class="seg" id="bseg"><button data-v="book">كتب الوزارة (مسودة)</button><button data-v="exam">امتحانات</button></div><div id="bst"></div><div id="bk"><div class="sk" style="height:80px"></div></div>', { tab: 'tools' }); bindHead(app);
    jget('/api/bankcounts').then(function (d) {
      var rows = d.rows || [], streams = {};
      rows.forEach(function (r) { streams[r.stream] = 1; });
      function draw() {
        $$('#bseg button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === BK.kind); });
        var sk = Object.keys(streams), st = '';
        if (sk.length > 1) st = '<div class="chips"><button class="chip' + (BK.stream ? '' : ' on') + '" data-st="">الكل</button>' + sk.map(function (s) { return '<button class="chip' + (BK.stream === s ? ' on' : '') + '" data-st="' + esc(s) + '">' + esc(s === 'أزهر' ? 'أزهر' : 'عام') + '</button>'; }).join('') + '</div>';
        $('#bst').innerHTML = st;
        $$('#bst .chip').forEach(function (c) { c.onclick = function () { BK.stream = c.dataset.st; draw(); }; });
        var by = {};
        rows.filter(function (r) { return r.kind === BK.kind && (!BK.stream || r.stream === BK.stream); }).forEach(function (r) { var k = r.section + '|' + r.subject; by[k] = by[k] || { section: r.section, subject: r.subject, n: 0, m: 0 }; by[k].n += r.n; by[k].m += (r.m || 0); });
        var list = Object.keys(by).map(function (k) { return by[k]; }), h = '';
        ['مشترك', 'علمي', 'أدبي'].forEach(function (sec) {
          var L = list.filter(function (x) { return x.section === sec; }); if (!L.length) return;
          h += '<div class="sec"><h3>' + (sec === 'مشترك' ? 'مواد مشتركة' : sec) + '</h3></div>';
          L.forEach(function (x) { h += '<button class="tool bks" data-sn="' + esc(x.subject) + '"><span class="ti" style="color:#6b5b8a">' + FI.book + '</span><span style="flex:1"><b>' + esc(x.subject) + '</b><small style="display:block;color:var(--soft)">' + ar(x.n) + ' سؤال' + (x.m ? ' · محتاج مراجعة' : '') + '</small></span><span class="trg">تدريب</span></button>'; });
        });
        $('#bk').innerHTML = h || '<div class="empty">لسه مفيش أسئلة هنا.</div>';
        $$('.bks').forEach(function (b) { b.onclick = function (ev) { if (ev && ev.target && ev.target.closest && ev.target.closest('.trg')) { go('#/train/' + BK.kind + '/' + enc(b.dataset.sn)); return; } go('#/bank/' + BK.kind + '/' + enc(b.dataset.sn)); }; });
      }
      $$('#bseg button').forEach(function (b) { b.onclick = function () { BK.kind = b.dataset.v; draw(); }; });
      draw();
    }).catch(function () { var b = $('#bk'); if (b) b.innerHTML = '<div class="empty">مش قادر أحمّل، جرّب تاني.</div>'; });
  }
  function vBankList(kind, sn) {
    var off = 0;
    render(head(sn, '#/bank') + '<div class="lead">' + (kind === 'book' ? 'مسودة من كتاب الوزارة. الإجابات ذكاء اصطناعي، غير رسمية.' : 'أسئلة امتحانات حقيقية. الإجابة بتظهر بعد ما تجاوب.') + '</div><div class="pad"><button class="btn block" id="bktrain">ابدأ تدريب · سؤال ورا سؤال</button>' + (kind === 'exam' ? '<button class="btn ghost block" id="bkessay" style="margin-top:8px">أسئلة مقالية · اكتب إجابتك</button>' : '') + '</div><div id="bl"></div><div class="pad"><button class="btn ghost block" id="bmore" hidden>حمّل أكتر</button></div>', { tab: 'tools' }); bindHead(app);
    var tb = $('#bktrain'); if (tb) tb.onclick = function () { go('#/train/' + kind + '/' + enc(sn)); };
    var eb = $('#bkessay'); if (eb) eb.onclick = function () { go('#/train/essay/' + enc(sn)); };
    function more() {
      var bt = $('#bmore'); if (bt) bt.disabled = true;
      jget('/api/bank?kind=' + kind + '&subject=' + enc(sn) + '&offset=' + off + (BK.stream ? '&stream=' + enc(BK.stream) : '')).then(function (d) {
        var bl = $('#bl'); if (!bl) return;
        bl.insertAdjacentHTML('beforeend', (d.items || []).map(bkCard).join('') || (off ? '' : '<div class="empty">لسه مفيش أسئلة هنا.</div>'));
        off += (d.items || []).length; typeset(bl);
        var b2 = $('#bmore'); if (b2) { b2.hidden = !d.more; b2.disabled = false; b2.onclick = more; }
      }).catch(function () { toast('النت واقف، جرّب تاني'); var b2 = $('#bmore'); if (b2) { b2.hidden = false; b2.disabled = false; b2.onclick = more; } });
    }
    more();
  }

  /* ---------- personal assistant chat ---------- */
  var CHAT = { open: 0, msgs: [], busy: 0 };
  function chatCtxUid() { return TRN && TRN.items && TRN.items[TRN.i] ? TRN.items[TRN.i].uid : ''; }
  function chatEl() { return $('#chatp'); }
  function chatFab() {
    if ($('#chatfab')) return;
    var b = document.createElement('button');
    b.id = 'chatfab'; b.className = 'chatfab'; b.textContent = 'زيكا';
    b.onclick = chatToggle;
    document.body.appendChild(b);
  }
  function chatPanel() {
    if (chatEl()) return;
    var d = document.createElement('div');
    d.id = 'chatp'; d.className = 'chatp'; d.hidden = true;
    d.innerHTML = '<div class="chh"><b>زيكا</b><span>ذكاء اصطناعي · مش مصدر رسمي</span><button id="chx">' + IC.close + '</button></div><div class="chm" id="chm"></div><div class="chc" id="chc"></div><div class="chin"><button id="chimg" class="chimgb" aria-label="صورة">📷</button><input id="chin" type="text" maxlength="300" placeholder="اسأل أي حاجة في المذاكرة…"><button class="btn sm" id="chsend">ابعت</button><input id="chfile" type="file" accept="image/*" hidden></div>';
    document.body.appendChild(d);
    $('#chx').onclick = chatToggle;
    $('#chimg').onclick = function () { var f = $('#chfile'); if (f) f.click(); };
    $('#chfile').onchange = function () { var f = this.files && this.files[0]; if (f) chatImage(f); this.value = ''; };
    $('#chsend').onclick = function () { chatSend(); };
    $('#chin').addEventListener('keydown', function (e) { if (e.key === 'Enter') chatSend(); });
  }
  function chatToggle() {
    chatPanel();
    CHAT.open = !CHAT.open;
    var p = chatEl(); p.hidden = !CHAT.open;
    if (CHAT.open && !CHAT.msgs.length) {
      CHAT.msgs.push({ role: 'assistant', content: 'أنا زيكا، مساعدك في ذاكر. اسألني عن السؤال اللي قدامك، أو قول لي تعملي خطة الليلة، أو خلّيني أمتحنك.' });
    }
    chatDraw();
    if (CHAT.open) { var i = $('#chin'); if (i) i.focus(); }
  }
  function chatDraw() {
    var m = $('#chm'); if (!m) return;
    m.innerHTML = CHAT.msgs.map(function (x) {
      if (x.role === 'map') return '<div class="chb a mmapwrap">' + mmapHTML(x.content) + '</div>';
      if (x.role === 'paper') return '<div class="chb a paperwrap">' + paperHTML(x.content) + '</div>';
      return '<div class="chb ' + (x.role === 'user' ? 'u' : 'a') + '">' + iso(esc(x.content)).replace(/\n/g, '<br>') + '</div>';
    }).join('') + (CHAT.busy ? '<div class="chb a"><i>بيفكر…</i></div>' : '');
    var c = $('#chc');
    if (c) {
      var chips = ['اشرح السؤال ده', 'ليه إجابتي غلط؟', 'امتحني', 'خطة الليلة', 'خريطة ذهنية', 'ملخص بالرصاص'];
      c.innerHTML = chips.map(function (t) { return '<button class="chip">' + t + '</button>'; }).join('');
      $$('#chc .chip').forEach(function (b2) { b2.onclick = function () { var tx = b2.textContent; if (tx === 'خريطة ذهنية') chatSend('خريطة ذهنية للدرس أو السؤال اللي قدامي', 'mindmap'); else if (tx === 'ملخص بالرصاص') chatSend('ملخص بالرصاص للدرس أو السؤال اللي قدامي', 'summary'); else chatSend(tx); }; });
    }
    m.scrollTop = m.scrollHeight;
  }
  function mmapHTML(mp) {
    if (!mp || !mp.title) return '<div class="chb a">مش قادر أعمل الخريطة دلوقتي، جرّب تاني.</div>';
    var br = (mp.branches || []).map(function (b, i) {
      return '<div class="mmb" style="--i:' + i + '"><b>' + esc(b.t) + '</b><ul>' + (b.subs || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    }).join('');
    return '<div class="mmap"><div class="mmt">' + esc(mp.title) + '</div><div class="mms">' + br + '</div><div class="mml">خريطة من المساعد · ذكاء اصطناعي</div></div>';
  }
  function paperHTML(pp) {
    if (!pp || !(pp.points || []).length) return '<div class="chb a">مش قادر أكتب الملخص دلوقتي، جرّب تاني.</div>';
    var li = (pp.points || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    return '<div class="nbpad"><div class="nbt2">' + esc(pp.title || 'ملخص') + '</div><ul class="nbpts">' + li + '</ul><div class="nbl">ملخص من المساعد · ذكاء اصطناعي</div></div>';
  }
  function chatImage(file) {
    if (CHAT.busy) return;
    var rd = new FileReader();
    rd.onload = function () {
      var img = new Image();
      img.onload = function () {
        var w = Math.min(900, img.width), h = Math.round(img.height * w / img.width);
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        var data = cv.toDataURL('image/jpeg', 0.72);
        var txt = ($('#chin') && $('#chin').value || '').trim() || 'اشرح الصورة دي';
        CHAT.msgs.push({ role: 'user', content: '📷 ' + txt });
        CHAT.busy = 1; chatDraw();
        post('/api/chat', { qid: chatCtxUid(), mode: 'chat', image: data, msgs: [{ role: 'user', content: txt }] }).then(function (d) {
          CHAT.busy = 0;
          if (d && d.reply) CHAT.msgs.push({ role: 'assistant', content: String(d.reply) });
          else CHAT.msgs.push({ role: 'assistant', content: 'مش قادر أشوف الصورة دلوقتي، جرّب تاني.' });
          chatDraw();
        }).catch(function () { CHAT.busy = 0; CHAT.msgs.push({ role: 'assistant', content: 'النت قطع، جرّب تاني.' }); chatDraw(); });
        var i2 = $('#chin'); if (i2) i2.value = '';
      };
      img.src = rd.result;
    };
    rd.readAsDataURL(file);
  }
  function chatSend(preset, mode) {
    var i = $('#chin');
    var t = (preset || (i ? i.value : '') || '').trim();
    if (!t || CHAT.busy) return;
    if (i && !preset) i.value = '';
    CHAT.msgs.push({ role: 'user', content: t });
    CHAT.busy = 1; chatDraw();
    post('/api/chat', { qid: chatCtxUid(), mode: mode || 'chat', msgs: CHAT.msgs.filter(function (x) { return x.role === 'user' || x.role === 'assistant'; }).slice(-6) }).then(function (d) {
      CHAT.busy = 0;
      if (mode === 'mindmap' && d && d.map) CHAT.msgs.push({ role: 'map', content: d.map });
      else if (mode === 'summary' && d && d.points) CHAT.msgs.push({ role: 'paper', content: d.points });
      else if (d && d.reply) CHAT.msgs.push({ role: 'assistant', content: String(d.reply) });
      else if (d && d.error === 'limited') CHAT.msgs.push({ role: 'assistant', content: 'خلصت رسايلك معايا النهاردة. كمّل أسئلة ونكمل بكرة.' });
      else CHAT.msgs.push({ role: 'assistant', content: 'مش قادر أرد دلوقتي، جرّب تاني بعد شوية.' });
      chatDraw();
    }).catch(function () { CHAT.busy = 0; CHAT.msgs.push({ role: 'assistant', content: 'النت قطع، جرّب تاني.' }); chatDraw(); });
  }

  /* ---------- practice: one question at a time ---------- */
  var TRK = 'zk.train.v1';
  var TRN = null;
  function trAll() { try { return JSON.parse(localStorage.getItem(TRK) || '{}'); } catch (e) { return {}; } }
  function trRead(k) { var s = trAll()[k] || {}; return { pos: s.pos || 0, ok: s.ok || 0, done: s.done || 0, wrong: s.wrong || [] }; }
  function trWrite(k, s) { var a = trAll(); a[k] = s; try { localStorage.setItem(TRK, JSON.stringify(a)); } catch (e) {} }
  function trLbl(i) { return ['أ', 'ب', 'ج', 'د', 'هـ'][i] || String(i + 1); }
  function trStrip(s) { return String(s == null ? '' : s).replace(/^\s*[أ-يa-d1-4]\s*[-–.)ـ]\s*/i, '').trim(); }
  function trAnsIdx(it) {
    var raw = (it.ans == null || it.ans === '') ? it.ai_answer : it.ans;
    if (raw == null || raw === '') return -1;
    var v = String(raw).trim().toLowerCase(), m = { a: 0, b: 1, c: 2, d: 3, 'أ': 0, 'ب': 1, 'ج': 2, 'جـ': 2, 'د': 3, '1': 0, '2': 1, '3': 2, '4': 3, '1': 0, '2': 1, '3': 2, '4': 3 };
    return m[v] === undefined ? -1 : m[v];
  }
  function trBadges(it) {
    var b = '';
    if (it.year) b += '<span class="bb">' + esc(String(it.year)) + '</span>';
    (it.streams || []).forEach(function (s) { b += '<span class="bb bbs">' + esc(s === 'أزهر' ? 'أزهر' : 'عام') + '</span>'; });
    if (it.vis) b += '<span class="bb vis">فيه شكل ناقص</span>';
    return b;
  }
  function vTrain(kind, sn) {
    if (kind !== 'exam' && kind !== 'book' && kind !== 'essay') kind = 'exam';
    TRN = { kind: kind, sn: sn, key: kind + '|' + sn, st: trRead(kind + '|' + sn), items: [], i: 0, off: 0, more: true, busy: 0, err: 0, mode: 'run', rev: 0, pick: -1, self: 0 };
    TRN.off = TRN.st.pos;
    render(head(sn, '#/bank/' + kind + '/' + enc(sn)) + '<div class="trnote">' + (kind === 'book' ? 'مسودة من كتاب الوزارة. الإجابات ذكاء اصطناعي، غير رسمية.' : kind === 'essay' ? 'أسئلة مقالية من امتحانات حقيقية. اكتب إجابتك، والتصحيح تقريبي بالذكاء الاصطناعي، مش درجة رسمية.' : 'أسئلة امتحانات حقيقية. الإجابة مرجعية، مش رسمية.') + '</div><div class="trtop"><span id="trn"></span><span id="trk"></span></div><div id="trbox"><div class="sk" style="height:140px"></div></div>', { tab: 'tools' });
    bindHead(app);
    chatFab();
    trLoad();
  }
  function trTop() {
    var e = $('#trn'), k = $('#trk');
    if (e) e.textContent = TRN.st.done ? 'جاوبت ' + ar(TRN.st.done) + ' · صح ' + ar(TRN.st.ok) : 'لسه ما بدأتش';
    if (k) k.textContent = TRN.mode === 'review' ? 'مراجعة الغلط' : '';
  }
  function trLoad() {
    if (TRN.busy) return;
    TRN.busy = 1; TRN.err = 0;
    var q = TRN.mode === 'review'
      ? '/api/train?ids=' + enc(TRN.st.wrong.slice(0, 40).join(','))
      : '/api/train?kind=' + TRN.kind + '&subject=' + enc(TRN.sn) + '&offset=' + TRN.off + '&limit=20';
    jgetR(q).then(function (d) {
      TRN.busy = 0;
      var items = (d && d.items) || [];
      TRN.items = items; TRN.i = 0; TRN.off += items.length; TRN.more = !!(d && d.more);
      TRN.rev = 0; TRN.pick = -1; TRN.self = 0;
      trDraw();
    }).catch(function () { TRN.busy = 0; TRN.err = 1; trDraw(); });
  }
  function trRecord(ok) {
    var st = TRN.st, it = TRN.items[TRN.i]; if (!it) return;
    if (TRN.mode === 'review') {
      if (ok) { var j = st.wrong.indexOf(it.uid); if (j >= 0) st.wrong.splice(j, 1); }
    } else {
      st.done++; if (ok) st.ok++; else st.wrong.push(it.uid);
      st.pos = TRN.off - (TRN.items.length - TRN.i - 1);
    }
    trWrite(TRN.key, st); trTop();
  }
  function trNeedsAi(it, ai) {
    return it && it.pool === 'e' && ai < 0 && !it.ai_answer_text && !it.book_answer && !it._aiFail;
  }
  function trFetchAi(it) {
    if (it._aiBusy) return;
    it._aiBusy = 1;
    jget('/api/answer?id=' + enc(it.uid.slice(2))).then(function (d) {
      it._aiBusy = 0;
      if (d && !d.error && (d.ai_answer || d.ai_answer_text)) {
        if (d.ai_answer) it.ai_answer = d.ai_answer;
        it.ai_answer_text = d.ai_answer_text || null;
        it.ai_explanation = d.ai_explanation || null;
        it.ai_confidence = d.ai_confidence || null;
        it.akind = 'ai';
      } else it._aiFail = 1;
      var box = $('#trbox'); if (box) trDraw();
    }).catch(function () { it._aiBusy = 0; it._aiFail = 1; var box = $('#trbox'); if (box) trDraw(); });
  }
  function trReveal(it, ai) {
    var h = '', body = '';
    if (it.akind === 'key' && ai >= 0) body += '<div class="bqa">الإجابة: ' + trLbl(ai) + (it.choices && it.choices[ai] ? ': ' + iso(esc(trStrip(it.choices[ai]))) : '') + '</div>';
    else if (it.book_answer) body += '<div class="bqa bqbk">إجابة الكتاب: ' + iso2(it.book_answer) + '</div>';
    else if (ai >= 0) body += '<div class="bqa">الإجابة: ' + trLbl(ai) + (it.choices && it.choices[ai] ? ': ' + iso(esc(trStrip(it.choices[ai]))) : '') + '</div>';
    else if (it.ai_answer_text) body += '<div class="bqais">' + iso2(it.ai_answer_text) + '</div>';
    else if (it._aiFail) body += '<div class="bqm">مفيش إجابة.</div>';
    else body += '<div class="bqm">بنجهّز إجابة…</div>';
    if (it.expl) body += '<div class="trx">' + (it.pool === 'q' ? iso(it.expl) : iso2(it.expl)) + '</div>';
    if (it.akind === 'ai') h += '<div class="bqai"><div class="bqaih"><span>إجابة ذكاء اصطناعي، غير رسمية</span></div>' + body + '</div>';
    else h += '<div class="trrv">' + body + '</div>';
    h += '<div class="trfoot">';
    if (ai < 0) h += '<div class="trself"><span>جبتها؟</span><button class="btn sm" data-self="1">جبتها</button><button class="btn ghost sm" data-self="0">مش جبتها</button></div>';
    h += '<button class="btn block" id="trnext">السؤال اللي بعده</button></div>';
    return h;
  }
  function trDraw() {
    var box = $('#trbox'); if (!box) return;
    trTop();
    if (TRN.err) {
      box.innerHTML = '<div class="bq"><div class="bqt">النت واقف شوية. سؤالك مكانه.</div><button class="btn block" id="trrt">جرّب تاني</button></div>';
      $('#trrt').onclick = function () { trLoad(); };
      return;
    }
    var it = TRN.items[TRN.i];
    if (!it) { trEnd(box); return; }
    if (it.akind === 'essay') {
      var eh = '<div class="bq trq"><div class="bqh">' + trBadges(it) + '</div>';
      if (it.figs) eh += figBlock({ figs: it.figs, body: it.body });
      var ebt = qBody(it);
      if (ebt) eh += '<div class="bqt">' + iso(ebt) + '</div>';
      eh += '<div class="eznote" style="margin:12px 0 6px;padding:10px 12px;border:1px solid #e7dcc6;border-radius:14px;background:#fdfaf2;font-size:13px;line-height:1.8;color:#6b5546">إجابتك المقالية بتتبعت لمزوّدي ذكاء اصطناعي برّه الموقع عشان تتصحح. مش بيتبعت معاها اسمك ولا حسابك ولا أي بيانات عنك. متكتبش بيانات شخصية في الإجابة.</div>';
      eh += '<div style="margin:14px 0"><textarea id="ezans" rows="6" placeholder="اكتب إجابتك هنا…" style="width:100%;box-sizing:border-box;border:1px solid #d8d8e0;border-radius:14px;padding:12px;font:inherit;font-size:16px;line-height:1.7;background:#fff;resize:vertical"></textarea></div>';
      eh += '<button class="btn block" id="ezgo">صحّح إجابتي</button><div id="ezres" style="margin-top:12px"></div>';
      eh += '<div class="trfoot"><button class="btn ghost block" id="trnext">السؤال اللي بعده</button></div></div>';
      box.innerHTML = eh; typeset(box);
      var nx0 = $('#trnext'); if (nx0) nx0.onclick = function () { trRecord(1); trNext(); };
      var gob = $('#ezgo');
      if (gob) gob.onclick = function () {
        var ta = $('#ezans'), v = ta ? String(ta.value || '').trim() : '';
        if (v.length < 3) { toast('اكتب إجابتك الأول'); return; }
        gob.disabled = true; gob.textContent = 'بصحّح…';
        post('/api/grade', { id: it.uid.slice(2), answer: v }).then(function (d) {
          gob.disabled = false; gob.textContent = 'صحّح تاني';
          var r = $('#ezres'); if (!r) return;
          if (d && !d.error && typeof d.score === 'number') {
            r.innerHTML = '<div class="trrv"><div class="bqa">تقديرك: ' + ar(d.score) + ' من 10</div>' +
              (d.feedback ? '<div class="trx">' + iso(d.feedback) + '</div>' : '') +
              (d.model ? '<div class="bqbk" style="margin-top:8px">الإجابة النموذجية: ' + iso(d.model) + '</div>' : '') +
              '<div class="bqm">تصحيح تقريبي بالذكاء الاصطناعي، مش درجة رسمية</div></div>';
          } else {
            r.innerHTML = '<div class="trrv"><div class="bqm">' + iso((d && d.message) || 'التصحيح مش متاح دلوقتي، جرّب تاني.') + '</div></div>';
          }
        }).catch(function () { gob.disabled = false; gob.textContent = 'صحّح إجابتي'; toast('النت واقف، جرّب تاني'); });
      };
      return;
    }
    var ch = it.choices || [], ai = trAnsIdx(it);
    var h = '<div class="bq trq"><div class="bqh">' + trBadges(it) + '</div>';
    if (it.image) h += '<img class="bqi" loading="lazy" src="' + esc(absFig(it.image)) + '" alt="سؤال">';
    else if (it.figs) h += figBlock({ figs: it.figs, body: it.body });
    var qbt = qBody(it);
    if (qbt) h += '<div class="bqt">' + (it.pool === 'q' ? iso(qbt) : iso2(qbt)) + '</div>';
    if (ch.length) {
      h += '<div class="trch">' + ch.map(function (c, i) {
        var cls = 'trc';
        if (TRN.rev && ai >= 0) { if (i === ai) cls += ' right'; else if (i === TRN.pick) cls += ' wrong'; }
        return '<button class="' + cls + '" data-i="' + i + '"><b>' + trLbl(i) + '</b><span>' + iso(esc(trStrip(c))) + '</span></button>';
      }).join('') + '</div>';
    }
    if (TRN.rev) h += trReveal(it, ai);
    else h += '<div class="trfoot">' + (ch.length ? '<button class="btn ghost block" id="trrev">شوف الإجابة من غير ما أجاوب</button>' : '<button class="btn block" id="trrev">جاوبت في دماغي · شوف الإجابة</button>') + '</div>';
    h += '</div>';
    box.innerHTML = h;
    typeset(box);
    $$('.trc').forEach(function (b) { b.onclick = function () { if (TRN.rev) return; var i = +b.dataset.i; TRN.pick = i; TRN.rev = 1; if (ai >= 0) trRecord(ai === i); else if (trNeedsAi(it, trAnsIdx(it))) trFetchAi(it); trDraw(); }; });
    var rv = $('#trrev'); if (rv) rv.onclick = function () { TRN.rev = 1; TRN.pick = -1; if (trNeedsAi(it, trAnsIdx(it))) trFetchAi(it); trDraw(); };
    $$('[data-self]').forEach(function (b) { b.onclick = function () { if (TRN.self) return; TRN.self = 1; trRecord(b.dataset.self === '1'); trDraw(); }; });
    var nx = $('#trnext'); if (nx) nx.onclick = trNext;
  }
  function trNext() {
    if (TRN.mode === 'review') {
      if (TRN.i + 1 < TRN.items.length) { TRN.i++; TRN.rev = 0; TRN.pick = -1; TRN.self = 0; trDraw(); return; }
      TRN.mode = 'run'; TRN.items = []; TRN.i = 0; TRN.off = TRN.st.pos; trLoad(); return;
    }
    if (TRN.i + 1 < TRN.items.length) { TRN.i++; TRN.rev = 0; TRN.pick = -1; TRN.self = 0; trDraw(); return; }
    if (TRN.more) { trLoad(); return; }
    TRN.i++; trDraw();
  }
  function trEnd(box) {
    var st = TRN.st;
    var h = '<div class="bq"><div class="bqh"><span class="bb bbs">' + (TRN.mode === 'review' ? 'خلصت المراجعة' : 'خلاص') + '</span></div><div class="bqt">' + (st.done ? 'جاوبت ' + ar(st.done) + ' سؤال · صح ' + ar(st.ok) + ' · غلط ' + ar(st.done - st.ok) : 'لسه مفيش أسئلة في المادة دي.') + '</div>';
    if (st.wrong.length) h += '<button class="btn block" id="trwrong">راجع اللي غلطت فيه (' + ar(st.wrong.length) + ')</button>';
    h += '<button class="btn ghost block" id="trreset">ابدأ من الأول</button></div>';
    box.innerHTML = h;
    var w = $('#trwrong'); if (w) w.onclick = function () { TRN.mode = 'review'; trLoad(); };
    var r = $('#trreset'); if (r) r.onclick = function () { TRN.st = { pos: 0, ok: 0, done: 0, wrong: [] }; trWrite(TRN.key, TRN.st); TRN.mode = 'run'; TRN.items = []; TRN.i = 0; TRN.off = 0; trLoad(); };
  }

  /* ---------- امتحان الجمعة ---------- */
  var FRI = { data: null };
  function fridayWho() { var k = 'zk.fri.who'; var v = ''; try { v = localStorage.getItem(k) || ''; } catch (e) {} if (!v) { v = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36); try { localStorage.setItem(k, v); } catch (e) {} } return v; }
  function vFriday() {
    FRI.data = null;
    var h = head('امتحان الجمعة', '#/tools') + '<div class="lead">كل جمعة ٨ بالليل، نفس الامتحان لكل الطلاب في المادة. ٢٥ سؤال، نص ساعة، وتسليم واحد. بعد ما يقفل تشوف ترتيبك بين اللي امتحنوا، وأصعب ٣ أسئلة.</div>' +
      '<div class="sec"><h3>اختار مادتك</h3></div><div class="chips">' + SUBJECTS.map(function (s) { return '<button class="mchip" data-sn="' + esc(s.n) + '">' + esc(s.n) + '</button>'; }).join('') + '</div>' +
      '<div class="note" style="margin:14px 18px 0">الترتيب في أول أسبوع مش دقيق لو العدد صغير. كل ما ناس أكتر تمتحن، الترتيب يبقى أصدق.</div>';
    render(h, { tab: 'tools' }); bindHead(app);
    $$('.mchip').forEach(function (b) { b.onclick = function () { loadFriday(b.dataset.sn); }; });
  }
  function loadFriday(sn) {
    render(head('امتحان الجمعة · ' + sn, '#/friday') + '<div class="sk" style="height:90px"></div><div class="sk"></div>', { tab: 'tools' }); bindHead(app);
    var demo = location.hash.indexOf('demo') >= 0 ? '&demo=1' : '';
    jget('/api/friday?subject=' + enc(sn) + demo).then(function (d) {
      FRI.data = d;
      if (d.state === 'soon') {
        var dt = new Date(d.exam.opens_at * 1000);
        render(head('امتحان الجمعة · ' + sn, '#/friday') + '<div class="lead">الامتحان الجاي يوم الجمعة ' + ar(dt.getDate()) + '/' + ar(dt.getMonth() + 1) + ' الساعة ٨ بالليل، ولمدة نص ساعة.</div><div class="rules"><div><b>1</b><span>٢٥ سؤال من أسئلة امتحانات حقيقية في ' + esc(sn) + '.</span></div><div><b>2</b><span>نفس الأسئلة لكل اللي بيمتحنوا.</span></div><div><b>3</b><span>تسليم واحد، وبعدها ترتيبك وأصعب الأسئلة.</span></div></div><button class="btn ghost block" id="frdemo" style="width:calc(100% - 36px);margin:14px 18px 0">جرّب نسخة تجريبية دلوقتي</button>', { tab: 'tools' });
        bindHead(app);
        $('#frdemo').onclick = function () { location.hash = '#/friday/demo/' + enc(sn); };
        return;
      }
      if (d.state === 'closed') { render(head('امتحان الجمعة · ' + sn, '#/friday') + '<div class="empty">امتحان الجمعة ده قفل. اللي جاي يوم الجمعة الجاية ٨ بالليل.</div>', { tab: 'tools' }); bindHead(app); return; }
      if (d.me) { render(head('امتحان الجمعة · ' + sn, '#/friday') + '<div class="lead">إنت سلّمت امتحان ' + esc(sn) + ' ده: ' + ar(d.me.score) + ' من ' + ar(d.me.total) + '.</div><div class="note" style="margin:0 18px">الترتيب النهائي بيظهر بعد ما الامتحان يقفل.</div>', { tab: 'tools' }); bindHead(app); return; }
      examIntro({ sn: sn, title: 'امتحان الجمعة · ' + sn, qs: d.questions, secs: d.exam.seconds, back: '#/friday', color: '#c8962a', mode: 'friday', note: 'ده امتحان متزامن: نفس الأسئلة لكل الطلاب، وتسليم واحد. مفيش شرح لحد ما تسلّم.' });
    }).catch(function () { render(head('امتحان الجمعة', '#/friday') + '<div class="empty">النت واقف، جرّب تاني.</div>', { tab: 'tools' }); bindHead(app); });
  }

  /* ---------- استعادة الباسورد وتأكيد الإيميل ---------- */
  function vForgot() {
    render(head('نسيت الباسورد', '#/me') + '<div class="lead">اكتب الإيميل اللي سجلت بيه، وهنبعتلك لينك تختار منه باسورد جديد. اللينك صالح نص ساعة.</div>' +
      '<div class="pad"><div class="fld"><input id="fe" type="email" inputmode="email" dir="ltr" placeholder="الإيميل" autocapitalize="none" spellcheck="false"></div>' +
      '<button class="btn gold block" id="fs">ابعت اللينك</button><div id="fm" class="amsg" role="alert"></div>' +
      '<div class="note" style="margin:14px 0 0">لو الإيميل مش مسجل، مش هنقول. جرّب تسجّل حساب جديد لو مش فاكر.</div></div>', { tab: 'me' });
    bindHead(app);
    var send = function () {
      var v = ($('#fe').value || '').trim(); if (!v) { $('#fm').textContent = 'اكتب الإيميل الأول'; return; }
      $('#fs').disabled = true; $('#fm').textContent = 'بنبعت…';
      post('/api/auth/forgot', { email: v }).then(function (d) {
        if (d && d.error) { $('#fm').textContent = d.message || 'مش عارفين نبعت دلوقتي، جرّب تاني بعد شوية.'; $('#fs').disabled = false; return; }
        $('#fm').textContent = 'لو الإيميل ده مسجل عندنا، الرسالة في السكة. شوف بريدك (وكمان مجلد السبام).';
        $('#fs').disabled = false;
      }).catch(function () { $('#fm').textContent = 'النت واقف، جرّب تاني.'; $('#fs').disabled = false; });
    };
    $('#fs').onclick = send;
    $('#fe').onkeydown = function (e) { if (e.key === 'Enter') send(); };
  }
  function vReset(tk) {
    if (!tk) { go('#/forgot'); return; }
    render(head('باسورد جديد', '#/me') + '<div class="lead">اختار باسورد جديد لحسابك. ٨ حروف على الأقل.</div>' +
      '<div class="pad"><div class="fld pw"><input id="p1" type="password" dir="ltr" placeholder="الباسورد الجديد" autocomplete="new-password"></div>' +
      '<div class="fld pw"><input id="p2" type="password" dir="ltr" placeholder="تاني مرة" autocomplete="new-password"></div>' +
      '<button class="btn gold block" id="ps">احفظ الباسورد</button><div id="pm" class="amsg" role="alert"></div></div>', { tab: 'me' });
    bindHead(app);
    $('#ps').onclick = function () {
      var a = $('#p1').value || '', b = $('#p2').value || '';
      if (a.length < 8) { $('#pm').textContent = 'الباسورد لازم ٨ حروف على الأقل'; return; }
      if (a !== b) { $('#pm').textContent = 'الباسوردين مش زي بعض'; return; }
      $('#ps').disabled = true; $('#pm').textContent = 'بنحفظ…';
      post('/api/auth/reset', { token: tk, password: a }).then(function (d) {
        if (d && d.error) { $('#pm').textContent = d.message || 'اللينك مش صالح، اطلب واحد جديد.'; $('#ps').disabled = false; return; }
        $('#pm').textContent = 'تم. ادخل بالباسورد الجديد.';
        setTimeout(function () { go('#/me'); }, 900);
      }).catch(function () { $('#pm').textContent = 'النت واقف، جرّب تاني.'; $('#ps').disabled = false; });
    };
  }
  function vConfirm(tk) {
    render(head('تأكيد الإيميل', '#/') + '<div class="lead" id="cm">بنتأكد من اللينك…</div>', { tab: 'me' });
    bindHead(app);
    if (!tk) { $('#cm').textContent = 'اللينك ناقص.'; return; }
    post('/api/auth/confirm', { token: tk }).then(function (d) {
      $('#cm').textContent = d && d.error ? (d.message || 'اللينك مش صالح.') : 'إيميلك اتأكد. شكرًا.';
    }).catch(function () { $('#cm').textContent = 'النت واقف، جرّب تاني.'; });
  }

  /* ---------- router ---------- */


  /* ---------- اختبار سريع (١٠ × ٣٠ ثانية) + أضعف الفصول ---------- */
  function vQuickPick() {
    var h = head('اختبار سريع', '#/tools') + '<div class="lead">١٠ أسئلة في ٥ دقايق، ٣٠ ثانية للسؤال. الأسئلة بتتجمّع من أضعف دروسك. اختار المادة.</div>';
    SUBJECTS.forEach(function (s) {
      h += '<button class="hcard" data-sn="' + esc(s.n) + '"><span class="hi" style="background:' + s.c + '">' + gl(s.g).replace('<svg', '<svg width="22" height="22"') + '</span><span class="hx"><b>' + esc(s.n) + '</b><small>١٠ أسئلة · ٥ دقايق</small></span><span class="hg">' + IC.back + '</span></button>';
    });
    render(h, { tab: 'tools' }); bindHead(app);
    $$('.hcard').forEach(function (b) { b.onclick = function () { buildQuick(b.dataset.sn); }; });
  }
  function buildQuick(sn) {
    render(head('اختبار سريع · ' + sn, '#/quick') + '<div class="sk" style="height:80px"></div><div class="sk" style="height:80px"></div>', { tab: 'tools' }); bindHead(app);
    loadSubject(sn).then(function (A) {
      var Q = A.filter(function (q) { return q.src !== 'ai' && q.answer && q[q.answer]; });
      if (!Q.length) { render(head('اختبار سريع · ' + sn, '#/quick') + '<div class="empty">لسه مفيش أسئلة بتتصحح في ' + esc(sn) + '.</div>', { tab: 'tools' }); bindHead(app); return; }
      var by = {}; Q.forEach(function (q) { var k = keyOf(sn, q); (by[k] = by[k] || []).push(q); });
      var keys = Object.keys(by).sort(function (a, b) { var x = keyAcc(sn, a).acc, y = keyAcc(sn, b).acc; return (x == null ? -1 : x) - (y == null ? -1 : y); });
      var set = [];
      keys.forEach(function (k) { if (set.length < 10) pickN(by[k], 2).forEach(function (q) { set.push(q); }); });
      set = shuffle(set).slice(0, 10);
      var nk = set.filter(function (q) { return !q.answer || !q[q.answer]; }).length;
      examIntro({ sn: sn, title: 'اختبار سريع · ' + sn, qs: set, secs: set.length * 30, back: '#/quick', color: '#c8962a', nk: nk, note: '٣٠ ثانية للسؤال. لو الوقت خلص، الورقة بتتسلّم لوحدها وبتشوف درجتك وغلطاتك.' });
    }).catch(function () { toast('النت واقف، جرّب تاني'); go('#/quick'); });
  }
  /* ---------- الخطط: مجاني وPlus (14 ديسمبر 2026) ----------
     الصفحة بتشرح الخطتين، والدفع يدوي: تحويل على إنستاباي أو فودافون كاش،
     والطالب بيبعت رقم العملية، والأدمن بيفعّل الحساب من لوحة الإدارة.
     المجاني كامل ومفتوح، وPlus بيضيف المساعد والتحليل. */
  var PL = { d: null, term: 'm', rail: 'instapay', open: 0, busy: 0, err: '' };
  /* بيانات التحويل: دي أمثلة واضحة لحد ما تتحط بيانات الحساب الحقيقية.
     السطر ده هو المكان الوحيد اللي بيتغير فيه العنوان والرقم. */
  var PL_PAY = { instapay: 'example@instapay', vodafone: '01000000000', holder: 'يحيى رضا', demo: 1 };
  /* PLAN_LOCK: مقفولة دلوقتي. لو اتفتحت، أدوات Plus بتتقفل على حساب المجاني
     من أي مكان بيستخدم plusOk(). مفيش أي حاجة متقفولة في النسخة دي. */
  var PLAN_LOCK = 0;
  function plusOk() { return !PLAN_LOCK || S.plan === 'plus'; }
  var PL_FREE = [
    'بنك أسئلة الامتحانات كامل من 2014 لـ 2026',
    'كل المواد وكل الدروس',
    'سنة كل سؤال ومصدره',
    'حل درس درس أو سنة سنة',
    'امتحانات كاملة بوقت',
    'تصحيح فوري ودرجة',
    'أضعف الدروس عندك',
    'تقدير درجتك المتوقعة',
    'سجل نتايج بسيط',
    'نسخة الثانوية الأزهرية'
  ];
  var PL_PLUS = [
    'مساعد مذاكرة بالذكاء الاصطناعي',
    'خطة مذاكرة على مستواك',
    'تحليل لكل مادة وكل درس',
    'مقارنة تقدمك مع الوقت',
    'أسئلة متعلّمة للمراجعة',
    'امتحانات مخصصة من نقاط ضعفك',
    'توقعات أدق لدرجتك',
    'تقارير PDF',
    'تقدّمك متزامن على كل الأجهزة',
    'من غير إعلانات',
    'تنبيهات مذاكرة ذكية',
    'لوحة أداء كاملة'
  ];
  var PL_MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function plDay(ts) { var d = new Date(ts * 1000); return d.getDate() + ' ' + PL_MON[d.getMonth()] + ' ' + d.getFullYear(); }
  function plTick() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>'; }
  function plMoney() { return PL.term === 'q' ? 129 : 49; }
  function plList(arr) { return '<ul class="pl-list">' + arr.map(function (t) { return '<li>' + plTick() + '<span>' + esc(t) + '</span></li>'; }).join('') + '</ul>'; }
  function plCardFree() {
    var me = PL.d && PL.d.signed && PL.d.plan === 'free';
    return '<div class="pl-card"><div class="pl-top"><span class="pl-lab">المجاني</span>' + (me ? '<span class="pl-tag on">خطتك دلوقتي</span>' : '') + '</div>' +
      '<div class="pl-amt"><b>0</b><span>جنيه</span></div><div class="pl-hint">مجاني للأبد، من غير كارت ومن غير حد أقصى للأسئلة.</div>' +
      '<p class="pl-sub">كل الأسئلة والدروس مفتوحة. مفيش سؤال بيتقفل على حد.</p>' +
      plList(PL_FREE) + '</div>';
  }
  function plCardPlus(cta) {
    var me = PL.d && PL.d.plan === 'plus';
    var q = PL.term === 'q';
    return '<div class="pl-card plus"><div class="pl-top"><span class="pl-lab">Plus</span>' +
      (me ? '<span class="pl-tag on">خطتك دلوقتي</span>' : '<span class="pl-pick">الأكثر اختيارًا</span>') + '</div>' +
      '<div class="pl-amt"><b>' + (q ? 129 : 49) + '</b><span>' + (q ? 'جنيه لـ 3 شهور' : 'جنيه في الشهر') + '</span></div>' +
      '<div class="pl-hint">' + (q ? 'يعني 43 جنيه في الشهر، توفير 18 جنيه.' : 'أو 129 جنيه لـ 3 شهور، توفير 18 جنيه.') + '</div>' +
      '<p class="pl-sub">كل اللي في المجاني، وكمان:</p>' +
      plList(PL_PLUS) + (cta || '') + '</div>';
  }
  function plStateBox() {
    var d = PL.d || {}, r = d.req, h = '';
    if (d.plan === 'plus' && d.until) {
      h += '<div class="pl-state ok"><b>خطتك Plus</b><p>مفعّلة لحد ' + plDay(d.until) + '. كل حاجة في الصفحة دي مفتوحة لك.</p>' +
        (r && r.state === 'pending' ? '' : '<button class="pl-b" id="plmore" type="button">مدّد الاشتراك</button>') + '</div>';
    }
    if (r && r.state === 'pending') {
      h += '<div class="pl-state wait"><b>طلبك وصل</b><p>سجّلنا تحويل ' + r.amount + ' جنيه على ' + (r.method === 'instapay' ? 'إنستاباي' : 'فودافون كاش') + ' برقم ' + esc(r.ref) + '. بنتأكد منه وبنفعّل حسابك، عادة في نفس اليوم.</p>' +
        '<p class="pl-mini">لو استنيت أكتر من يوم، ابعتلنا في الشات.</p></div>';
    } else if (r && r.state === 'rejected') {
      h += '<div class="pl-state no"><b>الطلب اللي فات اترفض</b><p>' + esc(r.reason || 'مش قادرين نتأكد من التحويل.') + '</p><p class="pl-mini">تقدر تبعت رقم عملية تاني من تحت.</p></div>';
    }
    return h;
  }
  function plRailBox() {
    var insta = PL.rail === 'instapay';
    var addr = insta ? PL_PAY.instapay : PL_PAY.vodafone;
    var h = '<div class="pl-railbox">' +
      '<p class="pl-rl">' + (insta ? 'حوّل على عنوان إنستاباي' : 'حوّل على رقم فودافون كاش') + '</p>';
    if (addr) {
      h += '<div class="pl-addr"><b dir="ltr">' + esc(addr) + '</b>' + (PL_PAY.demo ? '<span class="pl-demo">مثال</span>' : '') +
        '<button class="pl-copy" type="button" data-copy="' + esc(addr) + '">انسخ</button></div>' +
        '<p class="pl-mini">باسم ' + esc(PL_PAY.holder) + '. اتأكد إن الاسم اللي بيظهر لك هو ده قبل ما تأكد التحويل.</p>' +
        (PL_PAY.demo ? '<p class="pl-demo-note">العنوان والرقم اللي فوق أمثلة للتجربة، مش بيانات حساب حقيقي. متحوّلش عليها.</p>' : '');
    } else {
      h += '<div class="pl-addr empty"><b>بيانات التحويل لسه مش متسجلة</b></div>' +
        '<p class="pl-mini">هنتأكد من البيانات ونكتبها هنا. متحوّلش لحد غير لما تظهر.</p>';
    }
    h += '<p class="pl-mini">بعد التحويل اكتب رقم العملية تحت، وهو اللي بنعرف بيه إنك دفعت.</p></div>';
    return h;
  }
  function plForm() {
    var err = PL.err ? '<div class="pl-err" role="alert">' + esc(PL.err) + '</div>' : '';
    return '<div class="pl-form"><h3>بيانات التحويل</h3>' +
      '<label for="plref">رقم العملية أو المرجع</label><input id="plref" dir="ltr" autocomplete="off" placeholder="مثال: 66321849" maxlength="60">' +
      '<label for="plsender">الرقم اللي حوّلت منه (اختياري)</label><input id="plsender" dir="ltr" autocomplete="off" inputmode="tel" maxlength="20">' +
      '<label for="plnote">ملاحظة (اختياري)</label><input id="plnote" maxlength="200" placeholder="اسم تاني حوّلت بيه، أو وقت التحويل">' +
      err +
      '<button class="pl-go" id="plgo" type="button">' + (PL.busy ? 'بنبعت…' : 'أنا دفعت') + '</button>' +
      '<p class="pl-mini">الطلب بيتراجع باليد، عادة في نفس اليوم. مش بنخصم منك حاجة تلقائي، ولو التحويل مش واضح بنرد عليك.</p></div>';
  }
  function plPaint() {
    var box = document.getElementById('pl');
    if (!box) return;
    var d = PL.d;
    if (!d) { box.innerHTML = '<div class="sk" style="height:120px"></div><div class="sk" style="height:120px;margin-top:12px"></div>'; return; }
    var h = '';
    if (!d.signed) {
      h += '<div class="pl-note"><b>سجّل حسابك الأول</b><p>التفعيل بيتربط بحسابك عشان تلاقي Plus على أي جهاز. الحساب مجاني.</p><button class="pl-b" id="placc" type="button">افتح حسابك</button></div>';
    }
    h += '<div class="pl-term" role="group" aria-label="مدة الاشتراك">' +
      '<button type="button" data-term="m" class="' + (PL.term === 'm' ? 'on' : '') + '" aria-pressed="' + (PL.term === 'm') + '">شهري</button>' +
      '<button type="button" data-term="q" class="' + (PL.term === 'q' ? 'on' : '') + '" aria-pressed="' + (PL.term === 'q') + '">3 شهور · توفير 18 جنيه</button></div>';
    h += plCardFree();
    var cta = '';
    if (!d.signed) cta = '<button class="pl-cta" id="placc2" type="button">افتح حسابك وابدأ Plus</button>';
    else if (d.plan === 'free' && !(d.req && d.req.state === 'pending') && !(PL.open || (d.req && d.req.state === 'rejected'))) {
      cta = '<button class="pl-cta" id="plopen" type="button">فعّل Plus بـ ' + plMoney() + ' جنيه</button>';
    }
    h += plCardPlus(cta);
    h += plStateBox();
    if (d.signed && !(d.req && d.req.state === 'pending') && (PL.open || (d.req && d.req.state === 'rejected'))) {
      h += '<div class="pl-pay"><h3>الدفع</h3><p class="pl-sub">الدفع بإنستاباي أو فودافون كاش، وبعد ما نتأكد من التحويل بنفعّل حسابك.</p>' +
        '<div class="pl-rails" role="group" aria-label="طريقة الدفع">' +
        '<button type="button" data-rail="instapay" class="' + (PL.rail === 'instapay' ? 'on' : '') + '" aria-pressed="' + (PL.rail === 'instapay') + '">إنستاباي</button>' +
        '<button type="button" data-rail="vodafone" class="' + (PL.rail === 'vodafone' ? 'on' : '') + '">فودافون كاش</button></div>' +
        plRailBox() + plForm() + '</div>';
    }
    box.innerHTML = h;
    var acc = document.getElementById('placc'), acc2 = document.getElementById('placc2');
    if (acc) acc.onclick = function () { go('#/account'); };
    if (acc2) acc2.onclick = function () { go('#/account'); };
    $$('[data-term]').forEach(function (b) {
      b.onclick = function () { PL.term = b.dataset.term; plPaint(); };
    });
    $$('[data-rail]').forEach(function (b) {
      b.onclick = function () { PL.rail = b.dataset.rail; PL.err = ''; plPaint(); };
    });
    var op = document.getElementById('plopen'), mo = document.getElementById('plmore');
    function openPay() { PL.open = 1; plPaint(); var f = document.getElementById('plref'); if (f) { try { f.focus(); } catch (e) {} } var py = document.querySelector('.pl-pay'); if (py && py.scrollIntoView) py.scrollIntoView({ block: 'center' }); }
    if (op) op.onclick = openPay;
    if (mo) mo.onclick = openPay;
    $$('[data-copy]').forEach(function (b) {
      b.onclick = function () {
        var v = b.getAttribute('data-copy');
        try {
          navigator.clipboard.writeText(v).then(function () { toast('اتنسخ'); }, function () { toast(v); });
        } catch (e) { toast(v); }
      };
    });
    var gob = document.getElementById('plgo');
    if (gob) gob.onclick = function () {
      if (PL.busy) return;
      var ref = ((document.getElementById('plref') || {}).value || '').trim();
      var sender = ((document.getElementById('plsender') || {}).value || '').trim();
      var note = ((document.getElementById('plnote') || {}).value || '').trim();
      if (ref.length < 4) { PL.err = 'اكتب رقم العملية أو المرجع (4 حروف على الأقل).'; plPaint(); return; }
      PL.busy = 1; PL.err = '';
      plPaint();
      post('/api/plan', { plan: PL.term, method: PL.rail, ref: ref, sender: sender, note: note }).then(function (r) {
        PL.busy = 0;
        if (r && r.ok) {
          PL.d = PL.d || {};
          PL.d.req = { id: 0, plan: r.plan, months: r.months, amount: r.amount, method: PL.rail, ref: ref, state: 'pending', created_at: r.at || 0 };
          PL.open = 0;
          toast('وصلنا طلبك');
          plPaint();
        } else {
          PL.err = (r && r.message) || 'مش قادرين نبعت الطلب دلوقتي.';
          plPaint();
        }
      }).catch(function () { PL.busy = 0; PL.err = 'النت قطع، جرّب تاني.'; plPaint(); });
    };
  }
  function loadPlan() {
    jget('/api/plan').then(function (d) { PL.d = d || { plan: 'free', signed: false }; S.plan = PL.d.plan || 'free'; plPaint(); })
      .catch(function () { PL.d = { plan: 'free', signed: false, req: null, price: { m: 49, q: 129 } }; PL.err = ''; plPaint(); });
  }
  function vPlans() {
    var h = head('خطط ذاكر', '#/');
    h += '<div class="lead">ذاكر مجاني بالكامل. Plus اختياري، للطالب اللي عايز مساعد شخصي وتحليل أعمق لنتايجه.</div><div class="pl" id="pl"></div>';
    render(h, { tab: 'plans' }); bindHead(app);
    loadPlan();
  }
  /* بطاقة الخطة في صفحة الحساب */
  function plAccountPaint() {
    var box = document.getElementById('pln');
    if (!box) return;
    var d = PL.d;
    if (!d) { box.innerHTML = '<div class="acc-wait"><span class="sp"></span>بنجيب خطتك…</div>'; return; }
    if (d.plan === 'plus' && d.until) {
      box.innerHTML = '<div class="acc-plan"><div class="acc-plan-h"><b>Plus</b><span>لحد ' + plDay(d.until) + '</span></div>' +
        '<p>مساعد المذاكرة، الخطة الشخصية، التحليل والتقارير مفتوحة على حسابك.</p>' +
        '<button class="acc-plan-b" id="plmng" type="button">إدارة الاشتراك</button></div>';
    } else {
      box.innerHTML = '<div class="acc-plan"><div class="acc-plan-h"><b>المجاني</b><span>كل الأسئلة والدروس مفتوحة</span></div>' +
        '<p>Plus بيضيف مساعد مذاكرة، خطة على مستواك، وتحليل أعمق لنتايجك.</p>' +
        '<button class="acc-plan-b" id="plmng" type="button">شوف Plus</button></div>';
    }
    var b = document.getElementById('plmng');
    if (b) b.onclick = function () { go('#/plans'); };
  }
  function initPlan() {
    if (!document.getElementById('pln')) return;
    plAccountPaint();
    jget('/api/plan').then(function (d) { PL.d = d || { plan: 'free', signed: false }; S.plan = PL.d.plan || 'free'; plAccountPaint(); })
      .catch(function () { PL.d = { plan: 'free', signed: false }; plAccountPaint(); });
  }

  function vWeak() {
    var agg = {};
    for (var id in S.q) { var r = S.q[id]; if (r && r.s && r.k) { var k = r.s + '|' + r.k; var a = agg[k] || (agg[k] = { sn: r.s, k: r.k, n: 0, ok: 0 }); a.n++; if (r.ok) a.ok++; } }
    var list = Object.keys(agg).map(function (k) { return agg[k]; }).filter(function (a) { return a.n >= 2; });
    list.sort(function (a, b) { return (a.ok / a.n) - (b.ok / b.n); });
    var h = head('أضعف الفصول', '#/tools') + '<div class="lead">الدروس اللي نسبة صحّك فيها أقل، من اللي انت حلّيته. اضغط الدرس وذاكره على طول.</div>';
    if (!list.length) h += '<div class="empty">لسه محلتش سؤالين في أي درس. ابدأ بـ«اختبار سريع» أو من بنك الأسئلة، وهنا هتلاقي أضعف الدروس.</div>';
    else list.slice(0, 15).forEach(function (a) {
      var pct = Math.round(100 * a.ok / a.n);
      h += '<button class="hcard" data-sn="' + esc(a.sn) + '" data-k="' + esc(a.k) + '"><span class="hi" style="background:' + sub(a.sn).c + '">' + ar(pct) + '٪</span><span class="hx"><b>' + esc(titleOf(a.sn, a.k)) + '</b><small>' + esc(a.sn) + ' · ' + ar(a.ok) + ' صح من ' + ar(a.n) + '</small></span><span class="hg">' + IC.back + '</span></button>';
    });
    render(h, { tab: 'tools' }); bindHead(app);
    $$('.hcard').forEach(function (b) { b.onclick = function () { go('#/train/' + encodeURIComponent(b.dataset.sn) + '/' + encodeURIComponent(b.dataset.k)); }; });
  }
  function route() {
    closeSheet(); viewEpoch++; clearInterval(fcT); clearInterval(chT); clearInterval(exT);
    var cf = $('#chatfab'); if (cf) cf.remove();
    var cp = $('#chatp'); if (cp) cp.remove();
    if (typeof CHAT !== 'undefined') { CHAT.open = 0; CHAT.busy = 0; }
    var h = decodeURIComponent((location.hash || '#/').replace(/^#/, '')), p = h.split('/').filter(Boolean);
    if (!p.length) return vHome();
    var a = p[0];
    if (a === 'bank') return p[1] ? vBankList(p[1], p[2]) : vBank();
    if (a === 'train') return vTrain(p[1], p[2]);
    if (a === 'subjects') return vSubjects();
    if (a === 's') return vSubject(p[1]);
    if (a === 'play') return vPlay();
    if (a === 'me') return vAccount();
    if (a === 'tools') return vTools();
    if (a === 'notebook') return vNotebook();
    if (a === 'night') return vNight();
    if (a === 'exam') return p[1] ? buildExam(p[1]) : vExamPick();
    if (a === 'quick') return p[1] ? buildQuick(p[1]) : vQuickPick();
    if (a === 'forgot') return vForgot();
    if (a === 'reset') return vReset(p[1] || '');
    if (a === 'confirm') return vConfirm(p[1] || '');
    if (a === 'friday') { if (p[1] === 'demo' && p[2]) { location.hash = '#/friday/demo/' + p[2]; } return p[2] ? loadFriday(decodeURIComponent(p[2])) : vFriday(); }
    if (a === 'plans') return vPlans();
    if (a === 'weak') return vWeak();
    if (a === 'mixed') return vMixed();
    if (a === 'past') return vPast();
    if (a === 'news') return vNews();
    if (a === 'year') return buildYear(p[1], +p[2]);
    if (a === 'map') return vMap(p[1]);
    if (a === 'chal') return vChal();
    if (a === 'focus') return vFocus();
    if (a === 'start') return vStart();
    if (a === 'remind') return vRemind();
    if (a === 'coach') return vCoach();
    if (a === 'plan') { if (p[1] === 'subs') return vPlanSubs(); if (p[1] === 'units') return vPlanUnits(+p[2] || 0); if (p[1] === 'date') return vPlanDate(); return vPlan(); }
    if (a === 'auto') return vAuto();
    if (a === 'voice') return vVoice();
    if (a === 'growth') return vGrowth();
    if (a === 'account') return vAccount();
    if (a === 'about') return vAbout();
    if (a === 'sharh') return vSharh(p[1] == null ? null : +p[1], p[2]);
    vHome();
  }
  window.addEventListener('hashchange', route);
  (function () { var h = location.hash || ''; var m = h.match(/^#\/q\b/); if (m && /[#&?]id=/.test(h)) { location.replace('/old' + h); return; } })();
  function railHTML(p) {
    p = p || '';
    return '<p class="nb"><span>ذاكر</span><button class="nvtg" id="' + p + 'tg" aria-label="اطوِ القائمة" aria-expanded="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 6.5L15 12l-5.5 5.5"></path></svg></button></p><div class="nv"><p class="nvg">المذاكرة</p><a href="#/" data-t="home"><span class="nic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7.5L21 11"></path><path d="M5.5 9.5V20h13V9.5"></path><path d="M10 20v-5.5h4V20"></path></svg></span><span class="nvl">الرئيسية</span></a><a href="#/subjects" data-t="subjects"><span class="nic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="5" height="16" rx="1"></rect><rect x="10" y="4" width="5" height="16" rx="1"></rect><path d="M16.5 6.5l4 1-3.4 12.6-4-1"></path></svg></span><span class="nvl">المواد</span></a><a href="#/sharh" data-t="sharh"><span class="nic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3.5"></rect><path d="M10 9.5v5l4.5-2.5z" fill="currentColor"></path></svg></span><span class="nvl">شرح</span></a><a href="#/chat" data-t="chat"><span class="nic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12.5c0 3.6-3.6 6.5-8 6.5a9.6 9.6 0 0 1-2.6-.35L5 20.5l1-3.1A6.6 6.6 0 0 1 4 12.5C4 8.9 7.6 6 12 6s8 2.9 8 6.5z"></path></svg></span><span class="nvl">الشات</span></a><a href="#/tools" data-t="tools"><span class="nic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6"></rect><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"></rect><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"></rect><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"></rect></svg></span><span class="nvl">أدوات</span></a><div class="nvg-goal" id="' + p + 'goal"><span class="nvg-t">هدف اليوم</span><b class="num" id="' + p + 'gn">·</b><span class="nvg-b"><i id="' + p + 'gp" style="width:0%"></i></span><span class="nvg-n" id="' + p + 'gnx"></span></div><a class="nvme" id="' + p + 'me" href="#/me" data-t="me"><span class="nva-wrap"><span class="nva" id="' + p + 'va"></span><svg class="nvr" viewBox="0 0 36 36" aria-hidden="true"><circle class="nvr-t" cx="18" cy="18" r="15.5"></circle><circle class="nvr-p" id="' + p + 'vrp" cx="18" cy="18" r="15.5"></circle></svg></span><span class="nvt"><b id="' + p + 'vn">حسابك</b><small id="' + p + 'vu" dir="ltr"></small></span></a></div>';
  }
  navEl.innerHTML = railHTML('');
  /* the same rail, as a drawer, for a phone */
  try {
  var navd = document.createElement('div');
  navd.className = 'nvd';
  navd.id = 'navd';
  navd.innerHTML = '<div class="nvd-s" id="nvds"></div><aside class="nvd-p" id="navdp" role="dialog" aria-label="القائمة">' + railHTML('d') + '</aside>';
  document.body.appendChild(navd);

  function drawerSet(v) {
    if (v) document.documentElement.setAttribute('data-drawer', '1'); else document.documentElement.removeAttribute('data-drawer');
    var mb = document.getElementById('mnb');
    if (mb) mb.setAttribute('aria-expanded', v ? 'true' : 'false');
  }
  function navcApply(v) {
    if (v) document.documentElement.setAttribute('data-navc', '1'); else document.documentElement.removeAttribute('data-navc');
    var tg = document.getElementById('tg'), dtg = document.getElementById('dtg');
    if (tg) tg.setAttribute('aria-expanded', v ? 'false' : 'true');
    if (dtg) dtg.setAttribute('aria-expanded', v ? 'false' : 'true');
  }
  navcApply(navcGet());
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#mnb')) { drawerSet(true); return; }
    if (t.closest('#tg')) { var v = !navcGet(); navcSet(v); navcApply(v); return; }
    if (t.closest('#dtg') || t.closest('#nvds')) { drawerSet(false); return; }
    if (t.closest('#navdp a')) { drawerSet(false); return; }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') drawerSet(false); });
  addEventListener('resize', function () { if (innerWidth >= 1024) drawerSet(false); });
  } catch (e) {}

  try { themeApply(); } catch (e) {}
  window.__zk = { S: S, go: go };
  boot();


  /* ---------- توثيق الحساب (14 ديسمبر 2026) ----------
     الطالب أو المدرس أو المؤسسة يبعتوا طلب من حسابهم، والأدمن يقرر في
     /admin. مفيش صور هوية ولا مستندات. الشارة بتتخزن في مكان واحد
     (adm_users.badges) وبتقرا من /api/badges، فالموقع والشات بيشوفوا نفس الحاجة. */
  var VKIND = { student: 'طالب', teacher: 'مدرس', institution: 'مؤسسة تعليمية' };
  function vfyStyles() {
    if (document.getElementById('vfysty')) return;
    var s = document.createElement('style');
    s.id = 'vfysty';
    s.textContent = '.vfy{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px;margin:0 0 4px}' +
      '.vfy p{margin:0 0 12px;color:var(--soft);font-size:14px;line-height:1.8}' +
      '.vfy label{display:block;font-size:12.5px;color:var(--soft);margin:10px 0 5px}' +
      '.vfy select,.vfy textarea{width:100%;border:1px solid var(--line);background:var(--paper);border-radius:10px;padding:10px 12px;font:inherit;font-size:14px;color:var(--ink);outline:0}' +
      '.vfy textarea{min-height:74px;resize:vertical}' +
      '.vfy select:focus,.vfy textarea:focus{border-color:var(--nile)}' +
      '.vfy button{margin-top:12px;width:100%;min-height:44px;border-radius:12px;background:var(--nile);color:#fff;font-weight:600;font-size:14.5px}' +
      '.vfy button[disabled]{opacity:.5}' +
      '.vfy .st{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600}' +
      '.vfy .st .dot{width:8px;height:8px;border-radius:50%;display:inline-block}' +
      '.vfy .st.w .dot{background:var(--gold)}.vfy .st.ok .dot{background:var(--ok)}.vfy .st.no .dot{background:var(--pen)}' +
      '.vfy .why{margin:8px 0 0;font-size:13px;color:var(--pen)}' +
      '.vfy .er{margin:8px 0 0;font-size:13px;color:var(--pen)}' +
      '.vfy .bdg{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;padding:3px 9px;border-radius:999px;' +
      'border:1px solid color-mix(in srgb,var(--nile) 40%,transparent);color:var(--nile);background:color-mix(in srgb,var(--nile) 10%,transparent)}' +
      '.acc-id b{display:inline-block}.acc-id .vfy-name{display:inline-flex;margin-inline-start:7px;vertical-align:middle}';
    document.head.appendChild(s);
  }
  function vfyBadge(t) {
    return '<span class="bdg">✓ ' + (t || 'موثّق') + '</span>';
  }
  function vfyPaint() {
    var box = document.getElementById('vfy');
    if (!box) return;
    vfyStyles();
    var d = S.vfy || { state: 'loading' };
    if (d.state === 'loading') { box.innerHTML = '<div class="vfy"><p>بنجيب حالة التوثيق…</p></div>'; return; }
    var nm = document.querySelector('.acc-id b');
    if (nm) {
      var old = document.querySelector('.acc-id .vfy-name');
      if (old) old.remove();
      if (d.state === 'approved') {
        var sp = document.createElement('span');
        sp.className = 'vfy-name';
        sp.innerHTML = vfyBadge(VKIND[d.kind] ? 'موثّق · ' + VKIND[d.kind] : 'موثّق');
        nm.parentNode.insertBefore(sp, nm.nextSibling);
      }
    }
    if (d.state === 'approved') {
      box.innerHTML = '<div class="vfy"><div class="st ok"><span class="dot"></span>حسابك متوثّق</div>' +
        '<p style="margin:8px 0 0">' + (VKIND[d.kind] ? 'مسجّل عندنا كـ' + VKIND[d.kind] : '') + (d.decided_at ? ' · اتوافق ' + agoText(d.decided_at) : '') + '</p></div>';
      return;
    }
    if (d.state === 'pending') {
      box.innerHTML = '<div class="vfy"><div class="st w"><span class="dot"></span>طلبك تحت المراجعة</div>' +
        '<p style="margin:8px 0 0">طلبت ' + (VKIND[d.kind] || 'توثيق') + (d.at ? ' · ' + agoText(d.at) : '') + '. بنراجعه وبنرد هنا.</p></div>';
      return;
    }
    var rejected = d.state === 'rejected';
    box.innerHTML = '<div class="vfy">' +
      (rejected ? '<div class="st no"><span class="dot"></span>طلبك اترفض</div>' + (d.reason ? '<p class="why">السبب: ' + esc(d.reason) + '</p>' : '') +
        '<p style="margin:10px 0 0">تقدر تبعت طلب تاني بعد ساعة.</p>' : '<p>لو انت مدرس أو مؤسسة تعليمية، ابعت طلب توثيق وهنراجعه. مش محتاجين أي صور أو مستندات.</p>') +
      '<label for="vfk">انت إيه؟</label><select id="vfk">' +
      '<option value="student"' + (d.kind === 'student' ? ' selected' : '') + '>طالب</option>' +
      '<option value="teacher"' + (d.kind === 'teacher' ? ' selected' : '') + '>مدرس</option>' +
      '<option value="institution"' + (d.kind === 'institution' ? ' selected' : '') + '>مؤسسة تعليمية</option></select>' +
      '<label for="vfn">سطر عنك</label><textarea id="vfn" maxlength="300" placeholder="مثال: مدرس فيزياء للثانوية العامة، بشرح على يوتيوب من 2019.">' + esc(d.note || '') + '</textarea>' +
      '<button id="vfs" type="button">ابعت الطلب</button><div class="er" id="vfe" hidden></div></div>';
    var btn = document.getElementById('vfs');
    if (btn) btn.onclick = function () {
      var kind = (document.getElementById('vfk') || {}).value || 'student';
      var note = ((document.getElementById('vfn') || {}).value || '').trim();
      var er = document.getElementById('vfe');
      function bad(m) { if (er) { er.textContent = m; er.hidden = false; } }
      if (note.length < 3) return bad('اكتب سطر عنك (٣ حروف على الأقل).');
      btn.disabled = true;
      fetch('/api/verify', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: kind, note: note }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (!res.ok || res.j.error) { btn.disabled = false; return bad(res.j.message || 'مش عارفين نبعت الطلب دلوقتي.'); }
          S.vfy = { state: 'pending', kind: res.j.kind, note: res.j.note, at: res.j.at, reason: '' };
          vfyPaint();
          try { toast('وصلنا طلبك، بنراجعه.'); } catch (e) {}
        })
        .catch(function () { btn.disabled = false; bad('مش عارفين نبعت الطلب دلوقتي.'); });
    };
  }
  function agoText(ts) {
    var s = Math.floor(Date.now() / 1000 - ts);
    if (s < 60) return 'دلوقتي';
    if (s < 3600) return 'من ' + Math.floor(s / 60) + ' دقيقة';
    if (s < 86400) return 'من ' + Math.floor(s / 3600) + ' ساعة';
    return 'من ' + Math.floor(s / 86400) + ' يوم';
  }
  function initVerify() {
    if (!document.getElementById('vfy')) return;
    S.vfy = { state: 'loading' };
    vfyPaint();
    fetch('/api/verify', { credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        S.vfy = { state: d.state || 'none', kind: d.kind || '', note: d.note || '', reason: d.reason || '', at: d.at || 0, decided_at: d.decided_at || 0 };
        vfyPaint();
      })
      .catch(function () { S.vfy = { state: 'none' }; vfyPaint(); });
  }

})();
