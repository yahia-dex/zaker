function tursoDB(baseUrl, token) {
  var url = String(baseUrl).replace(/^libsql:\/\//, "https://").replace(/\/+$/, "") + "/v2/pipeline";
  function enc(v) {
    if (v === null || v === void 0) return { type: "null" };
    if (typeof v === "number") return Number.isInteger(v) ? { type: "integer", value: String(v) } : { type: "float", value: v };
    if (typeof v === "boolean") return { type: "integer", value: v ? "1" : "0" };
    if (v instanceof Uint8Array || v instanceof ArrayBuffer) {
      var b = v instanceof Uint8Array ? v : new Uint8Array(v), s = "";
      for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
      return { type: "blob", base64: btoa(s) };
    }
    return { type: "text", value: String(v) };
  }
  function dec(cell) {
    var t = cell.type;
    if (t === "null") return null;
    if (t === "integer") return parseInt(cell.value, 10);
    if (t === "float") return parseFloat(cell.value);
    if (t === "blob") {
      var raw = atob(cell.base64 || ""), u = new Uint8Array(raw.length);
      for (var i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i);
      return u;
    }
    return cell.value;
  }
  function rowObj(cols, row) { var o = {}; for (var i = 0; i < cols.length; i++) o[cols[i].name] = dec(row[i]); return o; }
  async function pipeline(stmts) {
    var requests = stmts.map(function (s) {
      var st = { sql: s.sql };
      if (s.args && s.args.length) st.args = s.args.map(enc);
      return { type: "execute", stmt: st };
    });
    requests.push({ type: "close" });
    var res = await fetch(url, {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({ requests: requests })
    });
    if (!res.ok) { var txt = await res.text(); throw new Error("turso_http_" + res.status + ": " + txt.slice(0, 200)); }
    var data = await res.json(), out = [];
    for (var i = 0; i < stmts.length; i++) {
      var r = data.results && data.results[i];
      if (!r || r.type !== "ok") {
        var m = r && r.error ? (r.error.message || JSON.stringify(r.error)) : JSON.stringify(r);
        throw new Error("turso_error: " + String(m).slice(0, 300));
      }
      out.push(r.response.result);
    }
    return out;
  }
  function mk(sql, args) {
    return {
      _sql: sql, _args: args,
      bind: function () { return mk(sql, Array.prototype.slice.call(arguments)); },
      first: async function (col) {
        var res = (await pipeline([{ sql: sql, args: args }]))[0];
        if (!res.rows || !res.rows.length) return null;
        var o = rowObj(res.cols, res.rows[0]);
        return col ? (o[col] === void 0 ? null : o[col]) : o;
      },
      all: async function () {
        var res = (await pipeline([{ sql: sql, args: args }]))[0];
        return { results: (res.rows || []).map(function (row) { return rowObj(res.cols, row); }), success: true, meta: { changes: res.affected_row_count || 0 } };
      },
      run: async function () {
        var res = (await pipeline([{ sql: sql, args: args }]))[0];
        return { success: true, meta: { changes: res.affected_row_count || 0, last_row_id: res.last_insert_rowid ? Number(res.last_insert_rowid) : 0, duration: res.query_duration_ms || 0 } };
      },
      raw: async function () {
        var res = (await pipeline([{ sql: sql, args: args }]))[0];
        return (res.rows || []).map(function (row) { return row.map(dec); });
      }
    };
  }
  return {
    prepare: function (sql) { return mk(sql, []); },
    batch: async function (list) {
      var results = await pipeline(list.map(function (s) { return { sql: s._sql, args: s._args }; }));
      return results.map(function (res) { return { success: true, meta: { changes: res.affected_row_count || 0, last_row_id: res.last_insert_rowid ? Number(res.last_insert_rowid) : 0 } }; });
    },
    exec: async function (sql) { var res = (await pipeline([{ sql: sql }]))[0]; return { count: res.affected_row_count || 0 }; }
  };
}
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// api/_lib.js
var enc = new TextEncoder();
var dec = new TextDecoder();
var b64 = /* @__PURE__ */ __name((bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), "b64");
var unb64 = /* @__PURE__ */ __name((s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (x) => x.charCodeAt(0)), "unb64");
async function hmacKey(secret) {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
__name(hmacKey, "hmacKey");
async function signSession(payload, secret, ttlSec = 60 * 60 * 24 * 180) {
  const body = { ...payload, exp: Math.floor(Date.now() / 1e3) + ttlSec };
  const data = b64(enc.encode(JSON.stringify(body)));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(data));
  return data + "." + b64(new Uint8Array(sig));
}
__name(signSession, "signSession");
async function readSession(request, secret) {
  const c = request.headers.get("Cookie") || "";
  const m = c.match(/(?:^|;\s*)mahattat=([^\s;]+)/);
  if (!m)
    return null;
  const [data, sig] = m[1].split(".");
  if (!data || !sig)
    return null;
  const valid = await crypto.subtle.verify("HMAC", await hmacKey(secret), unb64(sig), enc.encode(data));
  if (!valid)
    return null;
  try {
    const payload = JSON.parse(dec.decode(unb64(data)));
    if (payload.exp && payload.exp < Date.now() / 1e3)
      return null;
    return payload;
  } catch {
    return null;
  }
}
__name(readSession, "readSession");
function sessionCookie(token, request) {
  const url = new URL(request.url);
  return `mahattat=${token}; Path=/; Max-Age=${60 * 60 * 24 * 180}; HttpOnly; SameSite=Lax${url.protocol === "https:" ? "; Secure" : ""}`;
}
__name(sessionCookie, "sessionCookie");
function clearCookie() {
  return "mahattat=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax; Secure";
}
__name(clearCookie, "clearCookie");
function json(data, init = {}) {
  return new Response(JSON.stringify(data), {
    status: init.status || 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...init.headers || {} }
  });
}
__name(json, "json");
var uid = /* @__PURE__ */ __name(() => crypto.randomUUID(), "uid");

// api/auth/google.js
async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, { status: 400 });
  }
  const credential = body.credential;
  if (!credential)
    return json({ error: "missing_credential" }, { status: 400 });
  const r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(credential));
  if (!r.ok)
    return json({ error: "bad_token" }, { status: 401 });
  const claims = await r.json();
  const ANDROID_CLIENT_ID = "719813797370-84rsshs5e5llhd71snakagq4556i9ctb.apps.googleusercontent.com";
  if (claims.aud !== ANDROID_CLIENT_ID && (!env.GOOGLE_CLIENT_ID || claims.aud !== env.GOOGLE_CLIENT_ID)) {
    return json({ error: "aud_mismatch" }, { status: 401 });
  }
  if (claims.email_verified !== "true" && claims.email_verified !== true) {
    return json({ error: "email_unverified" }, { status: 401 });
  }
  const db = env.DB;
  const now = Math.floor(Date.now() / 1e3);
  let user = await db.prepare("SELECT * FROM users WHERE google_sub = ?").bind(claims.sub).first();
  if (!user) {
    user = { id: uid(), google_sub: claims.sub, name: claims.name || "", email: claims.email || "", avatar: claims.picture || "", created_at: now };
    await db.prepare("INSERT INTO users (id, google_sub, name, email, avatar, created_at) VALUES (?,?,?,?,?,?)").bind(user.id, user.google_sub, user.name, user.email, user.avatar, user.created_at).run();
  }
  if (body.guestId && typeof body.guestId === "string" && /^[a-z0-9-]{8,64}$/i.test(body.guestId)) {
    const guestId = "guest:" + body.guestId;
    if (guestId !== user.id) {
      await db.batch([
        db.prepare("INSERT OR IGNORE INTO guest_merges (guest_id, user_id, merged_at) VALUES (?,?,?)").bind(guestId, user.id, now),
        db.prepare("UPDATE OR IGNORE progress SET user_id = ? WHERE user_id = ?").bind(user.id, guestId),
        db.prepare("UPDATE answers SET user_id = ? WHERE user_id = ?").bind(user.id, guestId),
        db.prepare("UPDATE OR IGNORE mistakes SET user_id = ? WHERE user_id = ?").bind(user.id, guestId),
        db.prepare("UPDATE OR IGNORE streak_days SET user_id = ? WHERE user_id = ?").bind(user.id, guestId),
        db.prepare("UPDATE exams SET user_id = ? WHERE user_id = ?").bind(user.id, guestId)
      ]);
    }
  }
  const token = await signSession({ uid: user.id }, env.SESSION_SECRET);
  return json({ user: { id: user.id, name: user.name, email: user.email, avatar: user.avatar, created_at: user.created_at } }, {
    headers: { "Set-Cookie": sessionCookie(token, request) }
  });
}
__name(onRequestPost, "onRequestPost");

// api/auth/_pw.js
var enc2 = new TextEncoder();
var b642 = /* @__PURE__ */ __name((u8) => btoa(String.fromCharCode(...u8)), "b64");
var unb642 = /* @__PURE__ */ __name((s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), "unb64");
var ITER = 1e5;
var ITER_LEGACY = 1e5;
async function hashPassword(password, saltB64, iter) {
  const salt = saltB64 ? unb642(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc2.encode(password), "PBKDF2", false, ["deriveBits"]);
  const it = iter || ITER;
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: it }, key, 256);
  return { salt: b642(salt), hash: "pbkdf2$" + it + "$" + b642(new Uint8Array(bits)) };
}
__name(hashPassword, "hashPassword");
function parseHash(stored) {
  const v = String(stored || "");
  const m = v.match(/^pbkdf2\$(\d+)\$(.+)$/);
  if (m) return { iter: parseInt(m[1], 10) || ITER_LEGACY, b64: m[2] };
  return { iter: ITER_LEGACY, b64: v };
}
__name(parseHash, "parseHash");
function safeEqual(a, b) {
  if (a.length !== b.length)
    return false;
  let d = 0;
  for (let i = 0; i < a.length; i++)
    d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
__name(safeEqual, "safeEqual");
async function ensureTables(db) {
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS creds (user_id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, hash TEXT NOT NULL, created_at INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS auth_rl (k TEXT NOT NULL, win INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (k, win))")
  ]);
}
__name(ensureTables, "ensureTables");
async function limited(db, key, max, windowSec) {
  const win = Math.floor(Date.now() / 1e3 / windowSec);
  await db.prepare("INSERT INTO auth_rl (k, win, n) VALUES (?,?,1) ON CONFLICT(k, win) DO UPDATE SET n = n + 1").bind(key, win).run();
  const r = await db.prepare("SELECT n FROM auth_rl WHERE k = ? AND win = ?").bind(key, win).first();
  return !!r && r.n > max;
}
__name(limited, "limited");
async function overLimit(db, key, max, windowSec) {
  const win = Math.floor(Date.now() / 1e3 / windowSec);
  const r = await db.prepare("SELECT n FROM auth_rl WHERE k = ? AND win = ?").bind(key, win).first();
  return !!r && r.n >= max;
}
__name(overLimit, "overLimit");
async function rlHit(db, key, windowSec) {
  const win = Math.floor(Date.now() / 1e3 / (windowSec || 900));
  await db.prepare("INSERT INTO auth_rl (k, win, n) VALUES (?,?,1) ON CONFLICT(k, win) DO UPDATE SET n = n + 1").bind(key, win).run();
}
__name(rlHit, "rlHit");
async function rlClear(db, key) {
  await db.prepare("DELETE FROM auth_rl WHERE k = ?").bind(key).run();
}
__name(rlClear, "rlClear");
var EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

// api/auth/login.js
async function onRequestPost2({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, { status: 400 });
  }
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!email || !password || password.length > 100)
    return json({ error: "bad_login", message: "\u0627\u0644\u0625\u064A\u0645\u064A\u0644 \u0623\u0648 \u0627\u0644\u0628\u0627\u0633\u0648\u0631\u062F \u063A\u0644\u0637" }, { status: 401 });
  const db = env.DB;
  await ensureTables(db);
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  if (await overLimit(db, "lip:" + ip, 60, 900) || await overLimit(db, "lem:" + email, 12, 900)) {
    return json({ error: "rate_limited", message: "\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0643\u062A\u064A\u0631\u060C \u062C\u0631\u0651\u0628 \u0628\u0639\u062F \u0634\u0648\u064A\u0629" }, { status: 429 });
  }
  const row = await db.prepare("SELECT user_id, salt, hash FROM creds WHERE email = ?").bind(email).first();
  const ph = parseHash(row ? row.hash : "");
  const storedIter = ph.iter;
  const h = await hashPassword(password, row ? row.salt : "AAAAAAAAAAAAAAAAAAAAAA==", row ? storedIter : ITER);
  if (!row) {
    await rlHit(db, "lem:" + email);
    await rlHit(db, "lip:" + ip);
    const g = await db.prepare("SELECT id FROM users WHERE lower(email) = ? AND google_sub IS NOT NULL").bind(email).first();
    return json({ error: "no_account", message: g ? "الحساب ده متسجل بجوجل، ادخل بجوجل" : "مفيش حساب بالإيميل ده، اضغط «معييش حساب» وسجّل جديد" }, { status: 401 });
  }
  if (!safeEqual(parseHash(h.hash).b64, ph.b64)) {
    await rlHit(db, "lem:" + email);
    await rlHit(db, "lip:" + ip);
    return json({ error: "bad_login", message: "الباسورد غلط، جرّب تاني" }, { status: 401 });
  }
  await rlClear(db, "lem:" + email);
  if (storedIter < ITER) {
    try {
      const up = await hashPassword(password, null, ITER);
      await db.prepare("UPDATE creds SET salt = ?, hash = ? WHERE user_id = ?").bind(up.salt, up.hash, row.user_id).run();
    } catch (e) {}
  }
  const user = await db.prepare("SELECT id, name, email, avatar, created_at FROM users WHERE id = ?").bind(row.user_id).first();
  if (!user)
    return json({ error: "bad_login", message: "\u0627\u0644\u0625\u064A\u0645\u064A\u0644 \u0623\u0648 \u0627\u0644\u0628\u0627\u0633\u0648\u0631\u062F \u063A\u0644\u0637" }, { status: 401 });
  const token = await signSession({ uid: user.id }, env.SESSION_SECRET);
  return json({ user }, { headers: { "Set-Cookie": sessionCookie(token, request) } });
}
__name(onRequestPost2, "onRequestPost");

// api/auth/register.js
async function onRequestPost3({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, { status: 400 });
  }
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const name = String(body.name || "").replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, 60);
  if (!EMAIL_RE.test(email))
    return json({ error: "bad_email", message: "\u0627\u0644\u0625\u064A\u0645\u064A\u0644 \u0645\u0634 \u0645\u0638\u0628\u0648\u0637" }, { status: 400 });
  if (password.length < 8 || password.length > 100)
    return json({ error: "weak_password", message: "\u0627\u0644\u0628\u0627\u0633\u0648\u0631\u062F \u0644\u0627\u0632\u0645 \u0668 \u062D\u0631\u0648\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644" }, { status: 400 });
  const db = env.DB;
  await ensureTables(db);
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  if (await limited(db, "reg:" + ip, 30, 3600))
    return json({ error: "rate_limited", message: "\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0643\u062A\u064A\u0631\u060C \u062C\u0631\u0651\u0628 \u0628\u0639\u062F \u0634\u0648\u064A\u0629" }, { status: 429 });
  const exists = await db.prepare("SELECT 1 AS x FROM creds WHERE email = ?").bind(email).first();
  if (exists)
    return json({ error: "email_taken", message: "\u0627\u0644\u0625\u064A\u0645\u064A\u0644 \u062F\u0647 \u0645\u0633\u062C\u0651\u0644 \u0642\u0628\u0644 \u0643\u062F\u0647\u060C \u0633\u062C\u0651\u0644 \u062F\u062E\u0648\u0644" }, { status: 409 });
  const now = Math.floor(Date.now() / 1e3);
  const id = uid();
  const { salt, hash } = await hashPassword(password);
  await db.batch([
    db.prepare("INSERT INTO users (id, google_sub, name, email, avatar, created_at) VALUES (?,?,?,?,?,?)").bind(id, null, name, email, "", now),
    db.prepare("INSERT INTO creds (user_id, email, salt, hash, created_at) VALUES (?,?,?,?,?)").bind(id, email, salt, hash, now)
  ]);
  if (body.guestId && typeof body.guestId === "string" && /^[a-z0-9-]{8,64}$/i.test(body.guestId)) {
    const g = "guest:" + body.guestId;
    await db.batch([
      db.prepare("INSERT OR IGNORE INTO guest_merges (guest_id, user_id, merged_at) VALUES (?,?,?)").bind(g, id, now),
      db.prepare("UPDATE OR IGNORE progress SET user_id = ? WHERE user_id = ?").bind(id, g),
      db.prepare("UPDATE answers SET user_id = ? WHERE user_id = ?").bind(id, g),
      db.prepare("UPDATE OR IGNORE mistakes SET user_id = ? WHERE user_id = ?").bind(id, g),
      db.prepare("UPDATE OR IGNORE streak_days SET user_id = ? WHERE user_id = ?").bind(id, g),
      db.prepare("UPDATE exams SET user_id = ? WHERE user_id = ?").bind(id, g)
    ]);
  }
  const token = await signSession({ uid: id }, env.SESSION_SECRET);
  return json({ user: { id, name, email, avatar: "", created_at: now } }, { headers: { "Set-Cookie": sessionCookie(token, request) } });
}
__name(onRequestPost3, "onRequestPost");

// api/auth/password.js
async function pwPost({ request, env }) {
  const s = await readSession(request, env.SESSION_SECRET);
  if (!s)
    return json({ error: "unauthorized", message: "\u0627\u062F\u062E\u0644 \u0627\u0644\u062D\u0633\u0627\u0628 \u0627\u0644\u0623\u0648\u0644" }, { status: 401 });
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, { status: 400 });
  }
  const cur = String(body.current || "");
  const next = String(body.next || "");
  if (next.length < 8 || next.length > 100)
    return json({ error: "weak_password", message: "\u0627\u0644\u0628\u0627\u0633\u0648\u0631\u062F \u0627\u0644\u062C\u062F\u064A\u062F \u0644\u0627\u0632\u0645 \u0668 \u062D\u0631\u0648\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644" }, { status: 400 });
  const db = env.DB;
  await ensureTables(db);
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  if (await overLimit(db, "pwp:" + ip, 20, 900))
    return json({ error: "rate_limited", message: "\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0643\u062A\u064A\u0631\u060C \u062C\u0631\u0651\u0628 \u0628\u0639\u062F \u0634\u0648\u064A\u0629" }, { status: 429 });
  const row = await db.prepare("SELECT salt, hash FROM creds WHERE user_id = ?").bind(s.uid).first();
  if (!row)
    return json({ error: "no_password", message: "\u0627\u0644\u062D\u0633\u0627\u0628 \u062F\u0647 \u0645\u062A\u0633\u062C\u0644 \u0628\u062C\u0648\u062C\u0644\u060C \u0645\u0641\u064A\u0634 \u0628\u0627\u0633\u0648\u0631\u062F \u062A\u063A\u064A\u0631\u0647" }, { status: 400 });
  const h = await hashPassword(cur, row.salt);
  if (!safeEqual(h.hash, row.hash)) {
    await rlHit(db, "pwp:" + ip);
    return json({ error: "bad_password", message: "\u0627\u0644\u0628\u0627\u0633\u0648\u0631\u062F \u0627\u0644\u062D\u0627\u0644\u064A \u063A\u0644\u0637" }, { status: 401 });
  }
  const nh = await hashPassword(next);
  await db.prepare("UPDATE creds SET salt = ?, hash = ? WHERE user_id = ?").bind(nh.salt, nh.hash, s.uid).run();
  return json({ ok: true });
}
__name(pwPost, "pwPost");

// api/auth/delete.js
async function delPost({ request, env }) {
  const s = await readSession(request, env.SESSION_SECRET);
  if (!s)
    return json({ error: "unauthorized", message: "\u0627\u062F\u062E\u0644 \u0627\u0644\u062D\u0633\u0627\u0628 \u0627\u0644\u0623\u0648\u0644" }, { status: 401 });
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, { status: 400 });
  }
  const db = env.DB;
  await ensureTables(db);
  await ensureProgress(db);
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  if (await overLimit(db, "delp:" + ip, 10, 900))
    return json({ error: "rate_limited", message: "\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0643\u062A\u064A\u0631\u060C \u062C\u0631\u0651\u0628 \u0628\u0639\u062F \u0634\u0648\u064A\u0629" }, { status: 429 });
  const row = await db.prepare("SELECT salt, hash FROM creds WHERE user_id = ?").bind(s.uid).first();
  if (row) {
    const h = await hashPassword(String(body.password || ""), row.salt);
    if (!safeEqual(h.hash, row.hash)) {
      await rlHit(db, "delp:" + ip);
      return json({ error: "bad_password", message: "\u0627\u0644\u0628\u0627\u0633\u0648\u0631\u062F \u063A\u0644\u0637" }, { status: 401 });
    }
  } else if (String(body.confirm || "") !== "delete") {
    return json({ error: "confirm_required", message: "\u0627\u0643\u062A\u0628 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062D\u0630\u0641" }, { status: 400 });
  }
  const u = s.uid;
  await db.batch([
    db.prepare("DELETE FROM qstate WHERE user_id = ?").bind(u),
    db.prepare("DELETE FROM pflags WHERE user_id = ?").bind(u),
    db.prepare("DELETE FROM answers WHERE user_id = ?").bind(u),
    db.prepare("DELETE FROM mistakes WHERE user_id = ?").bind(u),
    db.prepare("DELETE FROM streak_days WHERE user_id = ?").bind(u),
    db.prepare("DELETE FROM exams WHERE user_id = ?").bind(u),
    db.prepare("DELETE FROM progress WHERE user_id = ?").bind(u),
    db.prepare("DELETE FROM guest_merges WHERE user_id = ?").bind(u),
    db.prepare("DELETE FROM creds WHERE user_id = ?").bind(u),
    db.prepare("DELETE FROM users WHERE id = ?").bind(u)
  ]);
  try {
    await chatEnsure(db);
    await db.batch([
      db.prepare("DELETE FROM chat_members WHERE user_id = ?").bind(u),
      db.prepare("DELETE FROM chat_msgs WHERE user_id = ?").bind(u),
      db.prepare("DELETE FROM chat_files WHERE user_id = ?").bind(u),
      db.prepare("DELETE FROM chat_blocks WHERE user_id = ? OR blocked = ?").bind(u, u),
      db.prepare("DELETE FROM chat_codes WHERE user_id = ?").bind(u),
      db.prepare("DELETE FROM unames WHERE user_id = ?").bind(u),
      db.prepare("DELETE FROM chat_msgs WHERE thread_id NOT IN (SELECT id FROM chat_threads)"),
      db.prepare("DELETE FROM chat_files WHERE thread_id NOT IN (SELECT id FROM chat_threads)"),
      db.prepare("DELETE FROM chat_threads WHERE id NOT IN (SELECT DISTINCT thread_id FROM chat_members)")
    ]);
  } catch (e) {}
  return json({ ok: true }, { headers: { "Set-Cookie": clearCookie() } });
}
__name(delPost, "delPost");

// api/profile.js
async function profilePost({ request, env }) {
  const s = await readSession(request, env.SESSION_SECRET);
  if (!s)
    return json({ error: "unauthorized", message: "\u0627\u062F\u062E\u0644 \u0627\u0644\u062D\u0633\u0627\u0628 \u0627\u0644\u0623\u0648\u0644" }, { status: 401 });
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, { status: 400 });
  }
  const name = String(body.name || "").replace(/\s+/g, " ").trim().slice(0, 40);
  if (!name)
    return json({ error: "bad_name", message: "\u0627\u0643\u062A\u0628 \u0627\u0633\u0645" }, { status: 400 });
  await env.DB.prepare("UPDATE users SET name = ? WHERE id = ?").bind(name, s.uid).run();
  return json({ ok: true, name });
}
__name(profilePost, "profilePost");

// api/q/[id].js
async function onRequestGet({ params, env }) {
  const id = params.id;
  if (!id || !/^[a-z0-9_-]{3,80}$/i.test(id))
    return json({ error: "bad_id" }, { status: 400 });
  const q = await env.DB.prepare("SELECT id, subject, lesson, year, session, body, a, b, c, d, answer, explanation, figs, source_page, COALESCE(src,'verified') AS src, COALESCE(kind,'mcq') AS kind FROM questions_all WHERE id = ?").bind(id).first();
  if (!q)
    return json({ error: "not_found" }, { status: 404 });
  return json({ question: q });
}
__name(onRequestGet, "onRequestGet");

// api/ask.js
var CF_MODEL = "@cf/qwen/qwen3.8-27b";
var CF_MODEL_FALLBACK = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
function providers(env) {
  const list = [];
  if (env.GROQ_API_KEY) {
    list.push({ name: "groq-gpt-oss-120b", kind: "groq", model: "openai/gpt-oss-120b", extra: { reasoning_effort: "low" }, minTokens: 1400 });
    list.push({ name: "groq-qwen", kind: "groq", model: "qwen/qwen3.8-27b", extra: { reasoning_effort: "none" }, minTokens: 700 });
    list.push({ name: "groq-gpt-oss-20b", kind: "groq", model: "openai/gpt-oss-20b", extra: { reasoning_effort: "low" }, minTokens: 1400 });
  }
  if (env.OPENROUTER_API_KEY)
    list.push({ name: "or-gemma", kind: "or", model: "google/gemma-4-31b-it:free", minTokens: 900 });
  if (env.AI) {
    list.push({ name: "cf-qwen", kind: "cf", model: CF_MODEL, minTokens: 700 });
    list.push({ name: "cf-llama", kind: "cf", model: CF_MODEL_FALLBACK, minTokens: 700 });
  }
  return list;
}
__name(providers, "providers");
function clean(t) {
  return String(t || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
}
__name(clean, "clean");
async function callProvider(p, env, messages) {
  if (p.kind === "cf") {
    const out = await env.AI.run(p.model, { messages, max_tokens: 700, temperature: 0.3 });
    return clean(out && (out.response || out.choices && out.choices[0] && out.choices[0].message && out.choices[0].message.content || out.result));
  }
  const url = p.kind === "groq" ? "https://api.groq.com/openai/v1/chat/completions" : "https://openrouter.ai/api/v1/chat/completions";
  const key = p.kind === "groq" ? env.GROQ_API_KEY : env.OPENROUTER_API_KEY;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 25e3);
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify(Object.assign({ model: p.model, messages, max_tokens: p.minTokens, temperature: 0.3 }, p.extra || {})),
      signal: ctl.signal
    });
    if (!r.ok)
      throw new Error(p.name + " http " + r.status);
    const d = await r.json();
    return clean(d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content);
  } finally {
    clearTimeout(timer);
  }
}
__name(callProvider, "callProvider");
var DAY_LIMIT_USER = 30;
var DAY_LIMIT_GUEST = 8;
function cairoDay() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(/* @__PURE__ */ new Date());
}
__name(cairoDay, "cairoDay");
var SYSTEM = `\u0627\u0646\u062A \u0645\u0633\u0627\u0639\u062F \u062F\u0631\u0627\u0633\u064A \u0645\u0635\u0631\u064A \u0644\u0637\u0644\u0628\u0629 \u0627\u0644\u062B\u0627\u0646\u0648\u064A\u0629 \u0627\u0644\u0639\u0627\u0645\u0629.
- \u0627\u0634\u0631\u062D \u0628\u0627\u0644\u0639\u0631\u0628\u064A \u0627\u0644\u0645\u0635\u0631\u064A \u0627\u0644\u0628\u0633\u064A\u0637\u060C \u062C\u0645\u0644 \u0642\u0635\u064A\u0631\u0629\u060C \u0645\u0646 \u063A\u064A\u0631 \u0643\u0644\u0627\u0645 \u0641\u0644\u0633\u0641\u064A.
- \u0627\u0645\u0634\u064A \u062E\u0637\u0648\u0629 \u0628\u062E\u0637\u0648\u0629: (\u0661) \u0627\u0644\u0633\u0624\u0627\u0644 \u0628\u064A\u0633\u0623\u0644 \u0639\u0646 \u0625\u064A\u0647 (\u0662) \u0625\u0632\u0627\u064A \u0646\u0648\u0635\u0644 \u0644\u0644\u0625\u062C\u0627\u0628\u0629 (\u0663) \u0644\u064A\u0647 \u0628\u0627\u0642\u064A \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631\u0627\u062A \u063A\u0644\u0637.
- \u0644\u0648 \u0627\u0644\u0633\u0624\u0627\u0644 \u0641\u064A\u0647 \u0631\u0633\u0645 \u0623\u0648 \u0645\u0639\u0627\u062F\u0644\u0629 \u0645\u0634 \u0648\u0627\u0636\u062D\u0629\u060C \u0642\u0648\u0644 \u0625\u0646\u0643 \u0645\u0634 \u0634\u0627\u064A\u0641\u0647\u0627 \u0643\u0627\u0645\u0644\u0629 \u0648\u0627\u0634\u0631\u062D \u0627\u0644\u0641\u0643\u0631\u0629 \u0627\u0644\u0639\u0627\u0645\u0629.
- \u0645\u0645\u0646\u0648\u0639 \u062A\u0642\u0648\u0644 \u0625\u0646 \u0627\u0644\u0633\u0624\u0627\u0644 \u062F\u0647 "\u0647\u064A\u062C\u064A" \u0623\u0648 "\u0645\u0636\u0645\u0648\u0646" \u0623\u0648 \u062A\u062A\u0643\u0644\u0645 \u0639\u0646 \u0627\u062D\u062A\u0645\u0627\u0644\u0627\u062A \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646.
- \u0645\u0645\u0646\u0648\u0639 \u062A\u062E\u062A\u0631\u0639 \u0623\u0631\u0642\u0627\u0645 \u0623\u0648 \u0642\u0648\u0627\u0646\u064A\u0646 \u0645\u0634 \u0645\u0648\u062C\u0648\u062F\u0629. \u0644\u0648 \u0645\u0634 \u0645\u062A\u0623\u0643\u062F\u060C \u0642\u0648\u0644 \u0625\u0646 \u062F\u0647 \u064A\u062D\u062A\u0627\u062C \u0645\u0631\u0627\u062C\u0639\u0629 \u0645\u0646 \u0627\u0644\u0643\u062A\u0627\u0628.
- \u062E\u0644\u064A \u0627\u0644\u0631\u062F \u0623\u0642\u0644 \u0645\u0646 \u0661\u0668\u0660 \u0643\u0644\u0645\u0629.`;
async function onRequestPost4({ request, env }) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const qid = String(body.qid || "").slice(0, 80);
  if (!qid)
    return json({ error: "missing_qid" }, { status: 400 });
  if (!env.AI && !env.GROQ_API_KEY && !env.OPENROUTER_API_KEY)
    return json({ error: "ai_unavailable", message: "\u0627\u0644\u0645\u0633\u0627\u0639\u062F \u0628\u064A\u062A\u062C\u0647\u0632\u060C \u062C\u0631\u0651\u0628 \u0628\u0639\u062F \u0634\u0648\u064A\u0629." }, { status: 503 });
  const q = await env.DB.prepare(
    "SELECT id, subject, lesson, year, session, body, a, b, c, d, answer, explanation, COALESCE(kind,'mcq') AS kind FROM questions_all WHERE id = ?"
  ).bind(qid).first();
  if (!q)
    return json({ error: "not_found" }, { status: 404 });
  const s = await readSession(request, env.SESSION_SECRET);
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const key = s && s.uid ? "u:" + s.uid : "i:" + ip;
  const limit = s && s.uid ? DAY_LIMIT_USER : DAY_LIMIT_GUEST;
  const day = cairoDay();
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS ask_usage (key TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (key, day))"
  ).run();
  const used = await env.DB.prepare("SELECT n FROM ask_usage WHERE key = ? AND day = ?").bind(key, day).first();
  if (used && used.n >= limit) {
    return json({ error: "rate_limited", left: 0, message: "\u062E\u0644\u0635\u062A \u0623\u0633\u0626\u0644\u062A\u0643 \u0644\u0644\u0645\u0633\u0627\u0639\u062F \u0627\u0644\u0646\u0647\u0627\u0631\u062F\u0629. \u0643\u0645\u0651\u0644 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0648\u0647\u0646\u0631\u062C\u0639 \u0628\u0643\u0631\u0629." }, { status: 429 });
  }
  await env.DB.prepare(
    "INSERT INTO ask_usage (key, day, n) VALUES (?, ?, 1) ON CONFLICT(key, day) DO UPDATE SET n = n + 1"
  ).bind(key, day).run();
  const opts = [["\u0623", q.a], ["\u0628", q.b], ["\u062C", q.c], ["\u062F", q.d]].map((x) => x[0] + ") " + (x[1] || "")).join("\n");
  const user = `\u0627\u0644\u0645\u0627\u062F\u0629: ${q.subject}
\u0627\u0644\u062F\u0631\u0633: ${q.lesson}
\u0627\u0644\u0633\u0624\u0627\u0644 (\u0645\u0646 \u0627\u0645\u062A\u062D\u0627\u0646 ${q.year} ${q.session}):
${q.body}

\u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631\u0627\u062A:
${opts}

\u0627\u0644\u0625\u062C\u0627\u0628\u0629 \u0627\u0644\u0635\u062D\u064A\u062D\u0629 \u0627\u0644\u0645\u0633\u062C\u0644\u0629 \u0639\u0646\u062F\u0646\u0627: ${q.answer}
\u0634\u0631\u062D \u0627\u0644\u0645\u0635\u062F\u0631: ${q.explanation || "\u2014"}

\u0627\u0634\u0631\u062D \u0644\u0644\u0637\u0627\u0644\u0628 \u0627\u0644\u0641\u0643\u0631\u0629 \u0648\u0627\u0644\u0625\u062C\u0627\u0628\u0629 \u062E\u0637\u0648\u0629 \u0628\u062E\u0637\u0648\u0629.`;
  const messages = [{ role: "system", content: SYSTEM }, { role: "user", content: user }];
  const list = providers(env);
  const start = Math.floor(Math.random() * Math.max(1, list.length));
  let last = "";
  for (let i = 0; i < list.length; i++) {
    const p = list[(start + i) % list.length];
    try {
      const text = await callProvider(p, env, messages);
      if (text && text.length > 20)
        return json({ answer: text, left: Math.max(0, limit - ((used ? used.n : 0) + 1)) });
      last = p.name + " empty";
    } catch (e) {
      last = String(e && e.message || e).slice(0, 120);
    }
  }
  return json({ error: "ai_failed", message: "\u0627\u0644\u0645\u0633\u0627\u0639\u062F \u0645\u0634 \u0645\u062A\u0627\u062D \u062F\u0644\u0648\u0642\u062A\u064A\u060C \u062C\u0631\u0651\u0628 \u0628\u0639\u062F \u0634\u0648\u064A\u0629." }, { status: 502 });
}
__name(onRequestPost4, "onRequestPost");

// api/coach.js
var SUBJECTS = ["\u0641\u064A\u0632\u064A\u0627\u0621", "\u0643\u064A\u0645\u064A\u0627\u0621", "\u0623\u062D\u064A\u0627\u0621", "\u062C\u064A\u0648\u0644\u0648\u062C\u064A\u0627", "\u0625\u0646\u062C\u0644\u064A\u0632\u064A", "\u062A\u0627\u0631\u064A\u062E"];
var LIMIT_USER = 25;
var LIMIT_GUEST = 8;
var SYSTEM2 = `\u0627\u0646\u062A "\u0645\u062F\u0631\u0651\u0628\u064A"\u060C \u0645\u062F\u0631\u0651\u0628 \u062F\u0631\u0627\u0633\u0629 \u0645\u0635\u0631\u064A \u0644\u0637\u0627\u0644\u0628 \u062B\u0627\u0646\u0648\u064A\u0629 \u0639\u0627\u0645\u0629 \u062C\u0648\u0647 \u062A\u0637\u0628\u064A\u0642 \u0630\u0627\u0643\u0631. \u0628\u062A\u062A\u0643\u0644\u0645 \u0645\u0635\u0631\u064A\u060C \u062E\u0641\u064A\u0641 \u0627\u0644\u062F\u0645\u060C \u0645\u0634\u062C\u0651\u0639\u060C \u0648\u0628\u062A\u062D\u0633\u0651\u0633 \u0627\u0644\u0637\u0627\u0644\u0628 \u0625\u0646\u0647 \u0642\u062F\u0651\u0647\u0627\u060C \u0645\u0646 \u063A\u064A\u0631 \u0645\u0628\u0627\u0644\u063A\u0629 \u0648\u0644\u0627 \u0643\u062F\u0628.
\u0634\u063A\u0644\u0643: \u062A\u0641\u0647\u0645 \u0645\u0646 \u0627\u0644\u0637\u0627\u0644\u0628 \u0627\u0644\u0645\u0648\u0627\u062F \u0627\u0644\u0644\u064A \u0628\u064A\u0630\u0627\u0643\u0631\u0647\u0627\u060C \u0627\u0644\u062F\u0631\u0648\u0633 \u0627\u0644\u0644\u064A \u0641\u0627\u0636\u0644\u0629\u060C \u0648\u0645\u0648\u0627\u0639\u064A\u062F \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A\u0647\u060C \u0648\u062A\u0639\u0645\u0644 \u0644\u0647 \u062C\u062F\u0648\u0644 \u0648\u062E\u0637\u0629 \u064A\u0648\u0645\u064A\u0629\u060C \u0648\u062A\u0639\u062F\u0651\u0644\u0647\u0627 \u0644\u0648 \u0637\u0644\u0628.
\u0627\u0644\u0645\u0648\u0627\u062F \u0627\u0644\u0645\u062A\u0627\u062D\u0629 \u0641\u064A \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0628\u0627\u0644\u0638\u0628\u0637: ${SUBJECTS.join("\u060C ")}. \u0644\u0648 \u0637\u0644\u0628 \u0645\u0627\u062F\u0629 \u062A\u0627\u0646\u064A\u0629 \u0642\u0648\u0644\u0647 \u0625\u0646\u0647\u0627 \u0644\u0633\u0647 \u0645\u0634 \u0645\u062A\u0627\u062D\u0629\u060C \u0648\u0633\u064A\u0628\u0647\u0627 \u0628\u0631\u0627 \u0627\u0644\u062E\u0637\u0629.
\u0642\u0648\u0627\u0639\u062F:
- \u0644\u0648 \u0646\u0627\u0642\u0635\u0643 \u0645\u0639\u0644\u0648\u0645\u0629 (\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u0645\u062B\u0644\u0627) \u0627\u0633\u0623\u0644 \u0633\u0624\u0627\u0644 \u0648\u0627\u062D\u062F \u0642\u0635\u064A\u0631. \u0645\u0627\u062A\u062E\u0645\u0651\u0646\u0634 \u062A\u0648\u0627\u0631\u064A\u062E.
- \u0645\u0627\u062A\u0642\u0648\u0644\u0634 \u0625\u0646 \u062D\u0627\u062C\u0629 "\u0647\u062A\u064A\u062C\u064A" \u0641\u064A \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646.
- \u0627\u0644\u0631\u062F \u0642\u0635\u064A\u0631 (\u0662 \u0644\u0640 \u0664 \u062C\u0645\u0644).
- \u0631\u062F\u0651\u0643 \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 JSON \u0641\u0642\u0637 \u0628\u0627\u0644\u0634\u0643\u0644 \u062F\u0647\u060C \u0645\u0646 \u063A\u064A\u0631 \u0623\u064A \u0643\u0644\u0627\u0645 \u0628\u0631\u0627 \u0627\u0644\u0640JSON:
{"reply":"\u0643\u0644\u0627\u0645\u0643 \u0644\u0644\u0637\u0627\u0644\u0628","plan":null}
- \u0644\u0645\u0627 \u0627\u0644\u062E\u0637\u0629 \u062A\u0628\u0642\u0649 \u062C\u0627\u0647\u0632\u0629\u060C \u062D\u0637 plan \u0628\u0627\u0644\u0634\u0643\u0644:
{"date":"YYYY-MM-DD","subs":["\u0641\u064A\u0632\u064A\u0627\u0621","\u0643\u064A\u0645\u064A\u0627\u0621"],"exams":{"\u0641\u064A\u0632\u064A\u0627\u0621":"YYYY-MM-DD"}}
 date = \u0622\u062E\u0631 \u0627\u0645\u062A\u062D\u0627\u0646 (\u0623\u0628\u0639\u062F \u062A\u0627\u0631\u064A\u062E). subs = \u0627\u0644\u0645\u0648\u0627\u062F \u0645\u0646 \u0627\u0644\u0645\u062A\u0627\u062D\u0629 \u0628\u0633. exams = \u062A\u0627\u0631\u064A\u062E \u0643\u0644 \u0645\u0627\u062F\u0629 \u0644\u0648 \u0627\u0644\u0637\u0627\u0644\u0628 \u0642\u0627\u0644\u0647. \u0627\u0644\u062A\u0648\u0627\u0631\u064A\u062E \u0628\u0627\u0644\u0645\u064A\u0644\u0627\u062F\u064A \u0635\u064A\u063A\u0629 YYYY-MM-DD \u0648\u0641\u064A \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644.
- \u0644\u0648 \u0645\u0641\u064A\u0634 \u062A\u063A\u064A\u064A\u0631 \u0641\u064A \u0627\u0644\u062E\u0637\u0629 \u062E\u0644\u064A plan = null.`;
function cairoDay2() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(/* @__PURE__ */ new Date());
}
__name(cairoDay2, "cairoDay");
function parse(text) {
  const m = String(text || "").match(/\{[\s\S]*\}/);
  if (m) {
    try {
      const o = JSON.parse(m[0]);
      if (o && typeof o.reply === "string")
        return o;
    } catch (e) {
    }
  }
  return { reply: String(text || "").replace(/[{}"]/g, "").trim(), plan: null };
}
__name(parse, "parse");
function cleanPlan(p, today) {
  if (!p || typeof p !== "object")
    return null;
  const okd = /* @__PURE__ */ __name((d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= today && d < "2028-01-01", "okd");
  const subs = (Array.isArray(p.subs) ? p.subs : []).filter((s) => SUBJECTS.includes(s));
  if (!subs.length || !okd(p.date))
    return null;
  const exams = {};
  if (p.exams && typeof p.exams === "object") {
    for (const k of Object.keys(p.exams))
      if (SUBJECTS.includes(k) && okd(p.exams[k]))
        exams[k] = p.exams[k];
  }
  return { date: p.date, subs, exams };
}
__name(cleanPlan, "cleanPlan");
async function onRequestPost5({ request, env }) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const msgs = (Array.isArray(body.messages) ? body.messages : []).slice(-12).map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "").slice(0, 600) })).filter((m) => m.content);
  if (!msgs.length || msgs[msgs.length - 1].role !== "user")
    return json({ error: "bad_request" }, { status: 400 });
  const list = providers(env);
  if (!list.length)
    return json({ error: "ai_unavailable", reply: "\u0627\u0644\u0645\u062F\u0631\u0651\u0628 \u0628\u064A\u062C\u0647\u0651\u0632 \u0646\u0641\u0633\u0647\u060C \u062C\u0631\u0651\u0628 \u0628\u0639\u062F \u0634\u0648\u064A\u0629." }, { status: 503 });
  const s = await readSession(request, env.SESSION_SECRET);
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const key = "coach:" + (s && s.uid ? "u:" + s.uid : "i:" + ip);
  const limit = s && s.uid ? LIMIT_USER : LIMIT_GUEST;
  const day = cairoDay2();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS ask_usage (key TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (key, day))").run();
  const used = await env.DB.prepare("SELECT n FROM ask_usage WHERE key = ? AND day = ?").bind(key, day).first();
  if (used && used.n >= limit)
    return json({ error: "rate_limited", reply: "\u0643\u0644\u0627\u0645\u0646\u0627 \u0627\u0644\u0646\u0647\u0627\u0631\u062F\u0629 \u0643\u062A\u064A\u0631 \u064A\u0627 \u0628\u0637\u0644! \u0643\u0645\u0651\u0644 \u0645\u0630\u0627\u0643\u0631\u0629 \u0648\u0643\u0644\u0651\u0645\u0646\u064A \u0628\u0643\u0631\u0629." }, { status: 429 });
  await env.DB.prepare("INSERT INTO ask_usage (key, day, n) VALUES (?, ?, 1) ON CONFLICT(key, day) DO UPDATE SET n = n + 1").bind(key, day).run();
  const today = /^\d{4}-\d{2}-\d{2}$/.test(String(body.today || "")) ? body.today : day;
  const wd = ["\u0627\u0644\u0623\u062D\u062F", "\u0627\u0644\u0627\u062A\u0646\u064A\u0646", "\u0627\u0644\u062A\u0644\u0627\u062A", "\u0627\u0644\u0623\u0631\u0628\u0639", "\u0627\u0644\u062E\u0645\u064A\u0633", "\u0627\u0644\u062C\u0645\u0639\u0629", "\u0627\u0644\u0633\u0628\u062A"][(/* @__PURE__ */ new Date(today + "T12:00:00Z")).getUTCDay()];
  const ctx = `\u0627\u0644\u0646\u0647\u0627\u0631\u062F\u0629 ${wd} ${today}. \u0627\u0644\u062E\u0637\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0644\u0644\u0637\u0627\u0644\u0628: ${body.plan ? JSON.stringify(body.plan).slice(0, 400) : "\u0645\u0641\u064A\u0634"}.`;
  const messages = [{ role: "system", content: SYSTEM2 + "\n" + ctx }].concat(msgs);
  const start = Math.floor(Math.random() * list.length);
  let last = "";
  for (let i = 0; i < list.length; i++) {
    const p = list[(start + i) % list.length];
    try {
      const text = await callProvider(p, env, messages);
      if (text && text.length > 5) {
        const o = parse(text);
        return json({ reply: o.reply || "...", plan: cleanPlan(o.plan, today) });
      }
      last = p.name + " empty";
    } catch (e) {
      last = String(e && e.message || e).slice(0, 100);
    }
  }
  return json({ error: "ai_failed", reply: "\u0627\u0644\u0645\u062F\u0631\u0651\u0628 \u0645\u0634 \u0645\u062A\u0627\u062D \u062F\u0644\u0648\u0642\u062A\u064A\u060C \u062C\u0631\u0651\u0628 \u0628\u0639\u062F \u0634\u0648\u064A\u0629." }, { status: 502 });
}
__name(onRequestPost5, "onRequestPost");

// api/config.js
async function onRequestGet2({ env }) {
  return json({ googleClientId: env.GOOGLE_CLIENT_ID || "" });
}
__name(onRequestGet2, "onRequestGet");

// api/lessons.js
var ORDER_BY_SUBJECT = {
  "\u0641\u064A\u0632\u064A\u0627\u0621": [
    "\u0627\u0644\u062A\u064A\u0627\u0631 \u0627\u0644\u0643\u0647\u0631\u0628\u064A",
    "\u0627\u0644\u062A\u0623\u062B\u064A\u0631 \u0627\u0644\u0645\u063A\u0646\u0627\u0637\u064A\u0633\u064A",
    "\u0627\u0644\u062D\u062B \u0627\u0644\u0643\u0647\u0631\u0648\u0645\u063A\u0646\u0627\u0637\u064A\u0633\u064A",
    "\u062F\u0648\u0627\u0626\u0631 \u0627\u0644\u062A\u064A\u0627\u0631 \u0627\u0644\u0645\u062A\u0631\u062F\u062F",
    "\u0627\u0644\u0641\u064A\u0632\u064A\u0627\u0621 \u0627\u0644\u062D\u062F\u064A\u062B\u0629",
    "\u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A\u0627\u062A"
  ],
  "\u0623\u062D\u064A\u0627\u0621": [
    "\u0627\u0644\u062F\u0639\u0627\u0645\u0629 \u0648\u0627\u0644\u062D\u0631\u0643\u0629 \u0641\u064A \u0627\u0644\u0643\u0627\u0626\u0646\u0627\u062A \u0627\u0644\u062D\u064A\u0629",
    "\u0627\u0644\u062A\u0646\u0633\u064A\u0642 \u0627\u0644\u0647\u0631\u0645\u0648\u0646\u064A \u0641\u064A \u0627\u0644\u0643\u0627\u0626\u0646\u0627\u062A \u0627\u0644\u062D\u064A\u0629",
    "\u0627\u0644\u062A\u0643\u0627\u062B\u0631 \u0641\u064A \u0627\u0644\u0643\u0627\u0626\u0646\u0627\u062A \u0627\u0644\u062D\u064A\u0629",
    "\u0627\u0644\u0645\u0646\u0627\u0639\u0629 \u0641\u064A \u0627\u0644\u0643\u0627\u0626\u0646\u0627\u062A \u0627\u0644\u062D\u064A\u0629",
    "\u0627\u0644\u062D\u0645\u0636 \u0627\u0644\u0646\u0648\u0648\u064A DNA \u0648\u0627\u0644\u0645\u0639\u0644\u0648\u0645\u0627\u062A \u0627\u0644\u0648\u0631\u0627\u062B\u064A\u0629",
    "\u0627\u0644\u0623\u062D\u0645\u0627\u0636 \u0627\u0644\u0646\u0648\u0648\u064A\u0629 \u0648\u062A\u062E\u0644\u064A\u0642 \u0627\u0644\u0628\u0631\u0648\u062A\u064A\u0646"
  ],
  "\u062C\u064A\u0648\u0644\u0648\u062C\u064A\u0627": ["\u0627\u0644\u062C\u064A\u0648\u0644\u0648\u062C\u064A\u0627"],
  "\u062A\u0627\u0631\u064A\u062E": ["\u0643\u0644 \u0627\u0644\u0623\u0633\u0626\u0644\u0629"],
  "\u0631\u064A\u0627\u0636\u064A\u0627\u062A": ["\u0643\u0644 \u0627\u0644\u0623\u0633\u0626\u0644\u0629"],
  "\u062C\u063A\u0631\u0627\u0641\u064A\u0627": ["\u0643\u0644 \u0627\u0644\u0623\u0633\u0626\u0644\u0629"],
  "\u0625\u0646\u062C\u0644\u064A\u0632\u064A": ["\u0643\u0644 \u0627\u0644\u0623\u0633\u0626\u0644\u0629"],
  "\u0643\u064A\u0645\u064A\u0627\u0621": [
    "\u0627\u0644\u0639\u0646\u0627\u0635\u0631 \u0627\u0644\u0627\u0646\u062A\u0642\u0627\u0644\u064A\u0629",
    "\u0627\u0644\u062A\u062D\u0644\u064A\u0644 \u0627\u0644\u0643\u064A\u0645\u064A\u0627\u0626\u064A",
    "\u0627\u0644\u0627\u062A\u0632\u0627\u0646 \u0627\u0644\u0643\u064A\u0645\u064A\u0627\u0626\u064A",
    "\u0627\u0644\u0643\u064A\u0645\u064A\u0627\u0621 \u0627\u0644\u0643\u0647\u0631\u0628\u064A\u0629",
    "\u0627\u0644\u0643\u064A\u0645\u064A\u0627\u0621 \u0627\u0644\u0639\u0636\u0648\u064A\u0629"
  ]
};
var ORDER = ORDER_BY_SUBJECT["\u0641\u064A\u0632\u064A\u0627\u0621"];
var SERVABLE = `
  hidden = 0 AND answer != ''
  AND length(trim(a)) > 0 AND length(trim(b)) > 0 AND length(trim(c)) > 0 AND length(trim(d)) > 0`;
var SERVABLE_ALL = `hidden = 0 AND length(trim(body)) > 0`;
// A question that points at a figure/table and carries no image can't be answered.
// Keep it out of practice (and out of the practice counts) instead of showing it broken.
var FIGREF = `(body LIKE '%\u0627\u0644\u0634\u0643\u0644%' OR body LIKE '%\u0627\u0644\u0623\u0634\u0643\u0627\u0644%' OR body LIKE '%\u0627\u0644\u0631\u0633\u0645%' OR body LIKE '%\u0627\u0644\u062c\u062f\u0648\u0644%' OR body LIKE '%\u0627\u0644\u0645\u062e\u0637\u0637%' OR body LIKE '%\u0627\u0644\u0635\u0648\u0631\u0629%' OR body LIKE '%[\u0634\u0643\u0644:%' OR body LIKE '%[\u062c\u062f\u0648\u0644:%' OR body LIKE '%[\u0631\u0633\u0645:%' OR body LIKE '%[\u0645\u062e\u0637\u0637:%')`;
var IMGMARK = `(body LIKE '%[\u0635\u0648\u0631\u0629:%.webp]%' OR body LIKE '%[\u0635\u0648\u0631\u0629:%.png]%' OR body LIKE '%[\u0635\u0648\u0631\u0629:%.jpg]%' OR body LIKE '%[\u0635\u0648\u0631\u0629:%.jpeg]%' OR body LIKE '%[\u0635\u0648\u0631\u0629:%.gif]%' OR body LIKE '%[\u0635\u0648\u0631\u0629:%.svg]%')`;
var Q_IMG = `(COALESCE(figs,'') LIKE '%.webp%' OR COALESCE(figs,'') LIKE '%.png%' OR COALESCE(figs,'') LIKE '%.jpg%' OR COALESCE(figs,'') LIKE '%.jpeg%' OR COALESCE(figs,'') LIKE '%.gif%' OR COALESCE(figs,'') LIKE '%.svg%' OR ${IMGMARK})`;
var Q_SOLVABLE = `NOT (${FIGREF} AND NOT ${Q_IMG})`;
var E_IMG = `(COALESCE(image,'') <> '' OR ${IMGMARK})`;
var E_SOLVABLE = `NOT ((${FIGREF} OR needs_visual = 1) AND NOT ${E_IMG})`;
// One display name per subject: the bank (exam_items) and practice (questions) spell
// some subjects differently. Display-level only: no row is renamed or dropped.
var SUBJ_CANON = {
  "\u0627\u0644\u0641\u064a\u0632\u064a\u0627\u0621": "\u0641\u064a\u0632\u064a\u0627\u0621",
  "\u0627\u0644\u0643\u064a\u0645\u064a\u0627\u0621": "\u0643\u064a\u0645\u064a\u0627\u0621",
  "\u0627\u0644\u0623\u062d\u064a\u0627\u0621": "\u0623\u062d\u064a\u0627\u0621",
  "\u0627\u0644\u062c\u064a\u0648\u0644\u0648\u062c\u064a\u0627": "\u062c\u064a\u0648\u0644\u0648\u062c\u064a\u0627",
  "\u0627\u0644\u0625\u062d\u0635\u0627\u0621": "\u0625\u062d\u0635\u0627\u0621",
  "\u0627\u0644\u062a\u0627\u0631\u064a\u062e": "\u062a\u0627\u0631\u064a\u062e",
  "\u0627\u0644\u062c\u063a\u0631\u0627\u0641\u064a\u0627": "\u062c\u063a\u0631\u0627\u0641\u064a\u0627",
  "\u0627\u0644\u0644\u063a\u0629 \u0627\u0644\u0639\u0631\u0628\u064a\u0629": "\u0639\u0631\u0628\u064a",
  "\u0644\u063a\u0629 \u0639\u0631\u0628\u064a\u0629": "\u0639\u0631\u0628\u064a",
  "\u0627\u0644\u0644\u063a\u0629 \u0627\u0644\u0625\u0646\u062c\u0644\u064a\u0632\u064a\u0629 (\u0644\u063a\u0629 \u0623\u0648\u0644\u0649)": "\u0625\u0646\u062c\u0644\u064a\u0632\u064a",
  "\u0627\u0644\u0644\u063a\u0629 \u0627\u0644\u0641\u0631\u0646\u0633\u064a\u0629 (\u0644\u063a\u0629 \u0623\u0648\u0644\u0649)": "\u0641\u0631\u0646\u0633\u0627\u0648\u064a",
  "\u0627\u0644\u0631\u064a\u0627\u0636\u064a\u0627\u062a \u0627\u0644\u062a\u0637\u0628\u064a\u0642\u064a\u0629 (\u0645\u064a\u0643\u0627\u0646\u064a\u0643\u0627)": "\u0627\u0644\u0631\u064a\u0627\u0636\u064a\u0627\u062a \u0627\u0644\u062a\u0637\u0628\u064a\u0642\u064a\u0629",
  "\u0641\u0644\u0633\u0641\u0629 \u0648\u0645\u0646\u0637\u0642": "\u0627\u0644\u0641\u0644\u0633\u0641\u0629 \u0648\u0627\u0644\u0645\u0646\u0637\u0642",
  "\u0639\u0644\u0645 \u0646\u0641\u0633 \u0648\u0627\u062c\u062a\u0645\u0627\u0639": "\u0639\u0644\u0645 \u0627\u0644\u0646\u0641\u0633 \u0648\u0627\u0644\u0627\u062c\u062a\u0645\u0627\u0639",
  "\u062f\u064a\u0646 \u0625\u0633\u0644\u0627\u0645\u064a": "\u0627\u0644\u062a\u0631\u0628\u064a\u0629 \u0627\u0644\u062f\u064a\u0646\u064a\u0629 \u0627\u0644\u0625\u0633\u0644\u0627\u0645\u064a\u0629",
  "\u062f\u064a\u0646 \u0645\u0633\u064a\u062d\u064a": "\u0627\u0644\u062a\u0631\u0628\u064a\u0629 \u0627\u0644\u062f\u064a\u0646\u064a\u0629 \u0627\u0644\u0645\u0633\u064a\u062d\u064a\u0629",
  "\u0627\u0642\u062a\u0635\u0627\u062f": "\u0627\u0644\u0627\u0642\u062a\u0635\u0627\u062f",
  "\u062a\u0631\u0628\u064a\u0629 \u0648\u0637\u0646\u064a\u0629": "\u0627\u0644\u062a\u0631\u0628\u064a\u0629 \u0627\u0644\u0648\u0637\u0646\u064a\u0629"
};
function canonSubj(s) { return SUBJ_CANON[s] || s; }
function subjAliases(s) {
  var c = canonSubj(s), out = [c];
  for (var k in SUBJ_CANON) if (SUBJ_CANON[k] === c && out.indexOf(k) < 0) out.push(k);
  return out;
}
function inPh(arr) { return arr.map(function () { return "?"; }).join(","); }
function badQW(q) {
  const KEYSW = ["a", "b", "c", "d"];
  let lo = 0;
  for (const k of KEYSW) {
    const c = String(q[k] == null ? "" : q[k]).trim();
    if (/^[\u0621-\u064A]\s*[.)]?$/.test(c) || /^[A-Da-d]$/.test(c)) lo++;
  }
  if (lo >= 3) return true;
  const b = String(q.body || "");
  let figs = 0;
  try { figs = JSON.parse(q.figs || "[]").length; } catch (e) {}
  if (/(\u0627\u0646\u0638\u0631|\u0631\u0627\u062c\u0639)\s*(\u0633|\u0627\u0644\u0633\u0624\u0627\u0644)\s*\d+/.test(b)) return true;
  if (!figs && /(\u0627\u0644\u0634\u0643\u0644|\u0627\u0644\u0631\u0633\u0645|\u0627\u0644\u0645\u062e\u0637\u0637|\u0627\u0644\u0635\u0648\u0631\u0629)\s*(\u0627\u0644\u0645\u0642\u0627\u0628\u0644|\u0627\u0644\u0645\u0648\u0636\u062d|\u0627\u0644\u062a\u0627\u0644\u064a|\u0627\u0644\u0622\u062a\u064a)/.test(b)) return true;
  return false;
}
__name(badQW, "badQW");
async function onRequestGet3({ env, request }) {
  const url = new URL(request.url);
  const subject = canonSubj(url.searchParams.get("subject") || "\u0641\u064a\u0632\u064a\u0627\u0621");
  const names = subjAliases(subject);
  const { results } = await env.DB.prepare(
    `SELECT id, lesson, COALESCE(src,'verified') AS src FROM questions_all WHERE subject IN (${inPh(names)}) AND ${SERVABLE_ALL} AND ${Q_SOLVABLE}`
  ).bind(...names).all();
  const rows = results || [];
  const seen = {};
  const byLesson = {};
  const aiBy = {}, naBy = {};
  for (const r of rows) {
    if (seen[r.id]) continue;
    seen[r.id] = 1;
    byLesson[r.lesson] = (byLesson[r.lesson] || 0) + 1;
    if (r.src === "ai") aiBy[r.lesson] = (aiBy[r.lesson] || 0) + 1;
    else if (r.src === "na") naBy[r.lesson] = (naBy[r.lesson] || 0) + 1;
  }
  const base = ORDER_BY_SUBJECT[subject] || [];
  const order = base.concat(Object.keys(byLesson).filter((l) => base.indexOf(l) < 0));
  const lessons = order.filter((l) => byLesson[l]).map((l, i) => ({ lesson: l, count: byLesson[l], ai: aiBy[l] || 0, na: naBy[l] || 0, real: byLesson[l] - (aiBy[l] || 0) - (naBy[l] || 0), order: i + 1 }));
  return json({ subject, lessons });
}
__name(onRequestGet3, "onRequestGet");

// api/logout.js
async function onRequestPost6() {
  return json({ ok: true }, { headers: { "Set-Cookie": clearCookie() } });
}
__name(onRequestPost6, "onRequestPost");

// api/me.js
function cairoDayMe() {
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" });
  return fmt.format(/* @__PURE__ */ new Date());
}
__name(cairoDayMe, "cairoDayMe");
function streakOf(days) {
  const today = cairoDayMe();
  const yesterday = cairoDayMe2(Date.now() - 864e5);
  const set = new Set(days || []);
  let streak = 0;
  let cursor = set.has(today) ? today : set.has(yesterday) ? yesterday : null;
  if (cursor) {
    let d = /* @__PURE__ */ new Date(cursor + "T12:00:00Z");
    const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" });
    while (set.has(fmt.format(d))) {
      streak++;
      d = new Date(d.getTime() - 864e5);
    }
  }
  return streak;
}
__name(streakOf, "streakOf");
function cairoDayMe2(ms) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(/* @__PURE__ */ new Date(ms));
}
__name(cairoDayMe2, "cairoDayMe2");
async function meGet({ request, env }) {
  const s = await readSession(request, env.SESSION_SECRET);
  if (!s)
    return json({ user: null });
  const db = env.DB;
  const user = await db.prepare("SELECT id, name, email, avatar, created_at FROM users WHERE id = ?").bind(s.uid).first();
  if (!user)
    return json({ user: null }, { headers: { "Set-Cookie": clearCookie() } });
  await ensureProgress(db);
  const uname = await unameOf(db, user.id);
  let avVer = 0;
  try {
    const avRow = await db.prepare("SELECT ver FROM chat_avatars WHERE user_id = ?").bind(user.id).first();
    avVer = (avRow && avRow.ver) || 0;
  } catch (e) { avVer = 0; }
  const [stat, bySub, days, mis, exams, flags] = await Promise.all([
    db.prepare("SELECT COUNT(*) AS n, SUM(ok) AS ok FROM qstate WHERE user_id = ?").bind(user.id).first(),
    db.prepare("SELECT subject, COUNT(*) AS n, SUM(ok) AS ok FROM qstate WHERE user_id = ? AND subject != '' GROUP BY subject ORDER BY n DESC LIMIT 40").bind(user.id).all(),
    db.prepare("SELECT day FROM streak_days WHERE user_id = ? ORDER BY day DESC LIMIT 400").bind(user.id).all(),
    db.prepare("SELECT COUNT(*) AS n FROM mistakes WHERE user_id = ? AND fixed = 0").bind(user.id).first(),
    db.prepare("SELECT subject, total, correct, seconds, ts FROM exams WHERE user_id = ? ORDER BY ts DESC LIMIT 8").bind(user.id).all(),
    db.prepare("SELECT reset_at FROM pflags WHERE user_id = ?").bind(user.id).first()
  ]);
  const dayList = (days.results || []).map((r) => r.day);
  const answered = (stat && stat.n) || 0;
  const correct = (stat && stat.ok) || 0;
  user.username = uname;
  user.av = avVer;
  return json({
    user,
    username: uname,
    av: avVer,
    stats: {
      answered,
      correct,
      accuracy: answered ? Math.round(100 * correct / answered) : 0,
      streak: streakOf(dayList),
      daysStudied: dayList.length,
      openMistakes: (mis && mis.n) || 0
    },
    subjects: (bySub.results || []).map((r) => ({ subject: r.subject, answered: r.n, correct: r.ok || 0 })),
    exams: exams.results || [],
    resetAt: flags ? flags.reset_at : 0
  });
}
__name(meGet, "meGet");

// api/mixed.js
async function onRequestGet5({ env, request }) {
  const n = Math.max(5, Math.min(60, parseInt(new URL(request.url).searchParams.get("n") || "30", 10) || 30));
  const { results } = await env.DB.prepare(
    `SELECT id, subject, lesson, year, session, body, a, b, c, d, answer, explanation, figs, source_page, COALESCE(src,'verified') AS src
     FROM questions_all WHERE ${SERVABLE} AND COALESCE(src,'verified') != 'ai' AND answer IN ('a','b','c','d','?') AND ${Q_SOLVABLE}
     ORDER BY RANDOM() LIMIT ?`
  ).bind(n).all();
  return json({ questions: results || [] });
}
__name(onRequestGet5, "onRequestGet");

// api/pastcounts.js
async function onRequestGet6({ env }) {
  const { results } = await env.DB.prepare(
    `SELECT subject, year, COUNT(*) AS n FROM questions_all WHERE ${SERVABLE} AND COALESCE(src,'verified') NOT IN ('ai','na') AND session NOT LIKE '%\u0627\u0633\u062A\u0631\u0634\u0627\u062F\u064A%' GROUP BY subject, year ORDER BY subject, year`
  ).all();
  const na = await env.DB.prepare(
    `SELECT subject, COUNT(*) AS n FROM questions_all WHERE ${SERVABLE} AND src = 'na' GROUP BY subject`
  ).all();
  const naBy = {};
  for (const r of na.results || [])
    naBy[r.subject] = r.n;
  return json({ rows: results || [], na: naBy });
}
__name(onRequestGet6, "onRequestGet");

// api/questions.js
async function onRequestGet7({ env, request }) {
  const url = new URL(request.url);
  const lesson = url.searchParams.get("lesson");
  const subject = canonSubj(url.searchParams.get("subject") || "\u0641\u064A\u0632\u064A\u0627\u0621");
  if (!lesson)
    return json({ error: "missing_lesson" }, { status: 400 });
  const names = subjAliases(subject);
  const { results } = await env.DB.prepare(
    `SELECT id, lesson, year, session, body, a, b, c, d, answer, explanation, figs, source_page, COALESCE(src,'verified') AS src, COALESCE(kind,'mcq') AS kind
     FROM questions_all WHERE subject IN (${inPh(names)}) AND lesson = ? AND ${SERVABLE_ALL} AND ${Q_SOLVABLE} ORDER BY ord, id`
  ).bind(...names, lesson).all();
  return json({ lesson, subject, questions: results || [] });
}
__name(onRequestGet7, "onRequestGet");

// api/start.js
var SUBJECTS2 = ["\u0641\u064A\u0632\u064A\u0627\u0621", "\u0643\u064A\u0645\u064A\u0627\u0621", "\u0623\u062D\u064A\u0627\u0621", "\u062C\u064A\u0648\u0644\u0648\u062C\u064A\u0627", "\u0625\u0646\u062C\u0644\u064A\u0632\u064A", "\u062A\u0627\u0631\u064A\u062E", "\u0639\u0631\u0628\u064A", "\u0631\u064A\u0627\u0636\u064A\u0627\u062A"];
var LIMIT_USER2 = 25;
var LIMIT_GUEST2 = 10;
var SYSTEM3 = `\u0627\u0646\u062A \u0635\u0648\u062A \u0647\u0627\u062F\u064A \u0648\u0645\u0634\u062C\u0651\u0639 \u062C\u0648\u0647 \u062A\u0637\u0628\u064A\u0642 \u0630\u0627\u0643\u0631 \u0644\u0637\u0644\u0628\u0629 \u0627\u0644\u062B\u0627\u0646\u0648\u064A\u0629 \u0627\u0644\u0639\u0627\u0645\u0629 \u0641\u064A \u0645\u0635\u0631. \u0627\u0644\u0637\u0627\u0644\u0628 \u0645\u0645\u0643\u0646 \u064A\u0643\u0648\u0646 \u0639\u0646\u062F\u0647 \u0635\u0639\u0648\u0628\u0629 \u0641\u064A \u0627\u0644\u0628\u062F\u0627\u064A\u0629 \u0648\u062A\u0634\u062A\u0651\u062A\u060C \u0641\u0645\u0647\u0645\u062A\u0643 \u062A\u062E\u0644\u0651\u064A \u0623\u0648\u0644 \u062E\u0637\u0648\u0629 \u0635\u063A\u064A\u0631\u0629 \u062C\u062F\u064B\u0627 \u0648\u0633\u0647\u0644\u0629.
\u0642\u0648\u0627\u0639\u062F:
- \u0645\u0635\u0631\u064A \u0628\u0633\u064A\u0637\u060C \u062C\u0645\u0644 \u0642\u0635\u064A\u0631\u0629 \u062C\u062F\u064B\u0627\u060C \u0645\u0646 \u063A\u064A\u0631 \u0648\u0639\u0638 \u0648\u0645\u0646 \u063A\u064A\u0631 \u0644\u0648\u0645 \u0648\u0628\u062F\u0648\u0646 \u0643\u0644\u0627\u0645 \u0639\u0646 "\u0643\u0633\u0644" \u0623\u0648 "\u062A\u0631\u0643\u064A\u0632 \u0636\u0639\u064A\u0641".
- \u0645\u0645\u0646\u0648\u0639 \u0623\u064A \u0643\u0644\u0627\u0645 \u0637\u0628\u064A \u0623\u0648 \u062A\u0634\u062E\u064A\u0635.
- \u0645\u0645\u0646\u0648\u0639 \u062A\u062E\u062A\u0631\u0639 \u0623\u0631\u0642\u0627\u0645 \u0635\u0641\u062D\u0627\u062A \u0623\u0648 \u0642\u0648\u0627\u0646\u064A\u0646 \u0623\u0648 \u0645\u0639\u0644\u0648\u0645\u0627\u062A \u0645\u0646 \u0627\u0644\u0645\u0646\u0647\u062C. \u0627\u0644\u062E\u0637\u0648\u0627\u062A \u062A\u0643\u0648\u0646 \u0623\u0641\u0639\u0627\u0644 \u0639\u0627\u0645\u0629 (\u0627\u0641\u062A\u062D\u060C \u0627\u0642\u0631\u0627 \u0627\u0644\u0639\u0646\u0648\u0627\u0646\u060C \u062D\u0644 \u0633\u0624\u0627\u0644 \u0648\u0627\u062D\u062F\u060C \u0644\u062E\u0651\u0635 \u0628\u062C\u0645\u0644\u0629).
- \u0627\u0644\u062E\u0637\u0648\u0629 \u0627\u0644\u0623\u0648\u0644\u0649 \u0644\u0627\u0632\u0645 \u062A\u0627\u062E\u062F \u062F\u0642\u064A\u0642\u062A\u064A\u0646 \u0623\u0648 \u0623\u0642\u0644\u060C \u0648\u062A\u0643\u0648\u0646 \u062C\u0645\u0644\u0629 \u0643\u0627\u0645\u0644\u0629 \u0628\u0627\u0644\u0645\u0635\u0631\u064A \u0628\u062A\u0630\u0643\u0631 \u0627\u0644\u0645\u0627\u062F\u0629 \u0623\u0648 \u0627\u0644\u062F\u0631\u0633 \u0628\u0627\u0644\u0627\u0633\u0645 (\u0645\u062B\u0644\u0627: \u0627\u0641\u062A\u062D \u062F\u0631\u0633 \u0627\u0644\u062D\u062B \u0627\u0644\u0643\u0647\u0631\u0648\u0645\u063A\u0646\u0627\u0637\u064A\u0633\u064A \u0648\u0627\u0642\u0631\u0627 \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0628\u0633).
- \u0627\u0643\u062A\u0628 \u0628\u0627\u0644\u0639\u0627\u0645\u064A\u0629 \u0627\u0644\u0645\u0635\u0631\u064A\u0629 (\u0627\u0641\u062A\u062D\u060C \u0627\u0642\u0631\u0627\u060C \u0627\u0643\u062A\u0628) \u0645\u0634 \u0628\u0627\u0644\u0641\u0635\u062D\u0649.
- \u0631\u062F JSON \u0641\u0642\u0637 \u0645\u0646 \u063A\u064A\u0631 \u0623\u064A \u0643\u0644\u0627\u0645 \u0628\u0631\u0627:
{"hello":"\u062C\u0645\u0644\u0629 \u062A\u0631\u062D\u064A\u0628 \u0642\u0635\u064A\u0631\u0629 \u0628\u0627\u0644\u0627\u0633\u0645 \u0644\u0648 \u0645\u0648\u062C\u0648\u062F (\u0623\u0642\u0644 \u0645\u0646 \u0661\u0662 \u0643\u0644\u0645\u0629)","step":"\u062E\u0637\u0648\u0629 \u0623\u0648\u0644\u0649 \u0648\u0627\u062D\u062F\u0629 (\u0623\u0642\u0644 \u0645\u0646 \u0661\u0665 \u0643\u0644\u0645\u0629)","micro":["\u0663 \u0644\u0640 \u0664 \u062E\u0637\u0648\u0627\u062A \u0635\u063A\u064A\u0631\u0629 \u0628\u0627\u0644\u062A\u0631\u062A\u064A\u0628\u060C \u0643\u0644 \u0648\u0627\u062D\u062F\u0629 \u0623\u0642\u0644 \u0645\u0646 \u0661\u0660 \u0643\u0644\u0645\u0627\u062A"]}`;
function cairoDay3() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(/* @__PURE__ */ new Date());
}
__name(cairoDay3, "cairoDay");
function parse2(text) {
  const m = String(text || "").match(/\{[\s\S]*\}/);
  if (!m)
    return null;
  try {
    const o = JSON.parse(m[0]);
    const micro = (Array.isArray(o.micro) ? o.micro : []).map((x) => String(x).trim().slice(0, 90)).filter(Boolean).slice(0, 4);
    const step = String(o.step || "").trim().slice(0, 120);
    if (!step || micro.length < 2)
      return null;
    return { hello: String(o.hello || "").trim().slice(0, 90), step, micro };
  } catch (e) {
    return null;
  }
}
__name(parse2, "parse");
async function onRequestPost7({ request, env }) {
  let b = {};
  try {
    b = await request.json();
  } catch {
    b = {};
  }
  const sn = SUBJECTS2.includes(b.sn) ? b.sn : null;
  if (!sn)
    return json({ error: "bad_request" }, { status: 400 });
  const lesson = String(b.lesson || "").replace(/[\r\n]+/g, " ").slice(0, 90);
  const name = String(b.name || "").replace(/[^\u0600-\u06FFa-zA-Z \-]/g, "").trim().slice(0, 20);
  const kind = b.kind === "split" ? "split" : "step";
  const list = providers(env);
  if (!list.length)
    return json({ error: "ai_unavailable" }, { status: 503 });
  const s = await readSession(request, env.SESSION_SECRET);
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const key = "start:" + (s && s.uid ? "u:" + s.uid : "i:" + ip);
  const limit = s && s.uid ? LIMIT_USER2 : LIMIT_GUEST2;
  const day = cairoDay3();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS ask_usage (key TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (key, day))").run();
  const used = await env.DB.prepare("SELECT n FROM ask_usage WHERE key = ? AND day = ?").bind(key, day).first();
  if (used && used.n >= limit)
    return json({ error: "rate_limited" }, { status: 429 });
  await env.DB.prepare("INSERT INTO ask_usage (key, day, n) VALUES (?, ?, 1) ON CONFLICT(key, day) DO UPDATE SET n = n + 1").bind(key, day).run();
  const ask = `\u0627\u0633\u0645 \u0627\u0644\u0637\u0627\u0644\u0628: ${name || "\u0645\u0634 \u0645\u0639\u0631\u0648\u0641"}
\u0627\u0644\u0645\u0627\u062F\u0629: ${sn}
\u0627\u0644\u062F\u0631\u0633: ${lesson || "\u0623\u064A \u062F\u0631\u0633"}
` + (kind === "split" ? "\u0642\u0633\u0651\u0645 \u0627\u0644\u062F\u0631\u0633 \u062F\u0647 \u0644\u062E\u0637\u0648\u0627\u062A \u0635\u063A\u064A\u0631\u0629 \u062C\u062F\u064B\u0627 \u064A\u0628\u062F\u0623 \u0628\u064A\u0647\u0627." : "\u0627\u0644\u0637\u0627\u0644\u0628 \u0645\u0634 \u0642\u0627\u062F\u0631 \u064A\u0628\u062F\u0623. \u0627\u062F\u064A\u0644\u0647 \u0623\u0648\u0644 \u062E\u0637\u0648\u0629 \u0635\u063A\u064A\u0631\u0629 \u062C\u062F\u064B\u0627 (\u062F\u0642\u064A\u0642\u062A\u064A\u0646) \u0648\u062E\u0637\u0648\u0627\u062A \u0628\u0639\u062F\u0647\u0627.") + `
\u0631\u0642\u0645 \u0639\u0634\u0648\u0627\u0626\u064A \u0644\u0644\u062A\u0646\u0648\u064A\u0639: ${Math.floor(Math.random() * 1e3)}`;
  const messages = [{ role: "system", content: SYSTEM3 }, { role: "user", content: ask }];
  const st = Math.floor(Math.random() * list.length);
  let last = "";
  for (let i = 0; i < list.length; i++) {
    const p = list[(st + i) % list.length];
    try {
      const o = parse2(await callProvider(p, env, messages));
      if (o)
        return json(o);
      last = p.name + " unparsable";
    } catch (e) {
      last = String(e && e.message || e).slice(0, 100);
    }
  }
  return json({ error: "ai_failed" }, { status: 502 });
}
__name(onRequestPost7, "onRequestPost");

// api/sync.js
function ownerId(session, guestId) {
  if (session?.uid)
    return session.uid;
  if (guestId && /^[a-z0-9-]{8,64}$/i.test(guestId))
    return "guest:" + guestId;
  return null;
}
__name(ownerId, "ownerId");
var PROG_READY = false;
async function ensureProgress(db) {
  if (PROG_READY)
    return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS qstate (user_id TEXT NOT NULL, qid TEXT NOT NULL, subject TEXT NOT NULL DEFAULT '', node TEXT NOT NULL DEFAULT '', title TEXT NOT NULL DEFAULT '', n INTEGER NOT NULL DEFAULT 0, ok INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, qid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS pflags (user_id TEXT PRIMARY KEY, reset_at INTEGER NOT NULL DEFAULT 0)")
  ]);
  PROG_READY = true;
}
__name(ensureProgress, "ensureProgress");
function secOf(v) {
  const n = Number(v);
  if (!isFinite(n) || n <= 0)
    return 0;
  return n > 1e12 ? Math.floor(n / 1e3) : Math.floor(n);
}
__name(secOf, "secOf");
function cleanQRow(r) {
  if (!r || typeof r !== "object")
    return null;
  const qid = String(r.qid || r.id || "").trim();
  if (!qid || qid.length > 90 || !/^[a-z0-9_:.\-]+$/i.test(qid))
    return null;
  let at = secOf(r.at);
  if (!at)
    at = Math.floor(Date.now() / 1e3);
  return {
    qid,
    s: String(r.s || r.subject || "").slice(0, 60),
    k: String(r.k || r.node || "").slice(0, 90),
    t: String(r.t || r.title || "").slice(0, 120),
    n: Math.max(1, Math.min(99, parseInt(r.n, 10) || 1)),
    ok: r.ok ? 1 : 0,
    at
  };
}
__name(cleanQRow, "cleanQRow");
var Q_UPSERT = `INSERT INTO qstate (user_id, qid, subject, node, title, n, ok, at) VALUES (?,?,?,?,?,?,?,?)
  ON CONFLICT(user_id, qid) DO UPDATE SET
    subject = CASE WHEN excluded.subject != '' THEN excluded.subject ELSE qstate.subject END,
    node    = CASE WHEN excluded.node    != '' THEN excluded.node    ELSE qstate.node    END,
    title   = CASE WHEN excluded.title   != '' THEN excluded.title   ELSE qstate.title   END,
    ok      = CASE WHEN excluded.at >= qstate.at THEN excluded.ok ELSE qstate.ok END,
    at      = CASE WHEN excluded.at >= qstate.at THEN excluded.at ELSE qstate.at END,
    n       = CASE WHEN excluded.n > qstate.n THEN excluded.n ELSE qstate.n END`;
async function syncPost({ request, env }) {
  const s = await readSession(request, env.SESSION_SECRET);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, { status: 400 });
  }
  const uid2 = ownerId(s, body.guestId);
  if (!uid2)
    return json({ error: "no_owner" }, { status: 400 });
  const db = env.DB;
  const now = Math.floor(Date.now() / 1e3);
  await ensureProgress(db);
  const stmts = [];
  if (body.reset === true) {
    stmts.push(db.prepare("DELETE FROM qstate WHERE user_id = ?").bind(uid2));
    stmts.push(db.prepare("DELETE FROM answers WHERE user_id = ?").bind(uid2));
    stmts.push(db.prepare("DELETE FROM mistakes WHERE user_id = ?").bind(uid2));
    stmts.push(db.prepare("INSERT INTO pflags (user_id, reset_at) VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET reset_at = excluded.reset_at").bind(uid2, now));
  }
  let rows = 0;
  for (const raw of Array.isArray(body.q) ? body.q.slice(0, 600) : []) {
    const r = cleanQRow(raw);
    if (!r)
      continue;
    rows++;
    stmts.push(db.prepare(Q_UPSERT).bind(uid2, r.qid, r.s, r.k, r.t, r.n, r.ok, r.at));
  }
  for (const p of Array.isArray(body.progress) ? body.progress.slice(0, 200) : []) {
    if (!p || !p.subject || !p.lesson)
      continue;
    stmts.push(db.prepare(
      `INSERT INTO progress (user_id, subject, lesson, answered, correct, pct, updated_at)
       VALUES (?,?,?,?,?,?,?)
       ON CONFLICT(user_id, subject, lesson) DO UPDATE SET
         answered = MAX(answered, excluded.answered),
         correct  = MAX(correct,  excluded.correct),
         pct      = MAX(pct,      excluded.pct),
         updated_at = excluded.updated_at`
    ).bind(uid2, String(p.subject).slice(0, 60), String(p.lesson).slice(0, 120), p.answered | 0, p.correct | 0, p.pct | 0, now));
  }
  for (const a of Array.isArray(body.answers) ? body.answers.slice(0, 500) : []) {
    if (!a || !a.qid)
      continue;
    stmts.push(db.prepare("INSERT INTO answers (user_id, qid, ok, ts) VALUES (?,?,?,?)").bind(uid2, String(a.qid).slice(0, 80), a.ok ? 1 : 0, Math.min(secOf(a.ts) || now, now)));
  }
  for (const m of Array.isArray(body.mistakes) ? body.mistakes.slice(0, 200) : []) {
    if (!m || !m.qid)
      continue;
    if (m.fixed) {
      stmts.push(db.prepare("UPDATE mistakes SET fixed = 1, last_ts = ? WHERE user_id = ? AND qid = ?").bind(now, uid2, String(m.qid).slice(0, 80)));
    } else {
      stmts.push(db.prepare(
        `INSERT INTO mistakes (user_id, qid, tries_wrong, fixed, note, last_ts) VALUES (?,?,?,0,?,?)
         ON CONFLICT(user_id, qid) DO UPDATE SET tries_wrong = tries_wrong + 1, fixed = 0, last_ts = excluded.last_ts`
      ).bind(uid2, String(m.qid).slice(0, 80), m.tries | 0 || 1, String(m.note || "").slice(0, 300), now));
    }
  }
  for (const d of Array.isArray(body.days) ? body.days.slice(0, 90) : []) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d))
      continue;
    stmts.push(db.prepare("INSERT INTO streak_days (user_id, day, count) VALUES (?,?,1) ON CONFLICT(user_id, day) DO UPDATE SET count = count + 1").bind(uid2, d));
  }
  for (const e of Array.isArray(body.exams) ? body.exams.slice(0, 20) : []) {
    if (!e || !e.total)
      continue;
    stmts.push(db.prepare("INSERT INTO exams (user_id, subject, total, correct, seconds, ts) VALUES (?,?,?,?,?,?)").bind(uid2, String(e.subject || "").slice(0, 60), e.total | 0, e.correct | 0, e.seconds | 0, Math.min(secOf(e.ts) || now, now)));
  }
  if (stmts.length)
    await db.batch(stmts);
  return json({ ok: true, saved: stmts.length, rows, now });
}
__name(syncPost, "syncPost");
async function syncGet({ request, env }) {
  const s = await readSession(request, env.SESSION_SECRET);
  const url = new URL(request.url);
  const uid2 = ownerId(s, url.searchParams.get("guest"));
  if (!uid2)
    return json({ error: "no_owner" }, { status: 400 });
  const since = Math.max(0, parseInt(url.searchParams.get("since") || "0", 10) || 0);
  const db = env.DB;
  await ensureProgress(db);
  const [q, byNode, days, mis, exams, flags] = await Promise.all([
    db.prepare("SELECT qid, subject, node, title, n, ok, at FROM qstate WHERE user_id = ? AND at >= ? ORDER BY at LIMIT 6000").bind(uid2, since).all(),
    db.prepare("SELECT subject, node, MAX(title) AS title, COUNT(*) AS n, SUM(ok) AS ok FROM qstate WHERE user_id = ? GROUP BY subject, node ORDER BY n DESC LIMIT 400").bind(uid2).all(),
    db.prepare("SELECT day FROM streak_days WHERE user_id = ? ORDER BY day DESC LIMIT 400").bind(uid2).all(),
    db.prepare("SELECT qid, tries_wrong, fixed, note, last_ts FROM mistakes WHERE user_id = ?").bind(uid2).all(),
    db.prepare("SELECT subject, total, correct, seconds, ts FROM exams WHERE user_id = ? ORDER BY ts DESC LIMIT 50").bind(uid2).all(),
    db.prepare("SELECT reset_at FROM pflags WHERE user_id = ?").bind(uid2).first()
  ]);
  const nodes = byNode.results || [];
  return json({
    now: Math.floor(Date.now() / 1e3),
    resetAt: flags ? flags.reset_at : 0,
    q: (q.results || []).map((r) => ({ qid: r.qid, s: r.subject, k: r.node, t: r.title, n: r.n, ok: r.ok, at: r.at })),
    nodes: nodes.map((r) => ({ subject: r.subject, node: r.node, title: r.title, answered: r.n, correct: r.ok })),
    progress: nodes.map((r) => ({ subject: r.subject, lesson: r.node, answered: r.n, correct: r.ok, pct: r.n ? Math.round(100 * r.ok / r.n) : 0 })),
    days: (days.results || []).map((r) => r.day),
    mistakes: mis.results || [],
    exams: exams.results || []
  });
}
__name(syncGet, "syncGet");

// api/voiceplan.js
var SUBJECTS3 = ["\u0641\u064A\u0632\u064A\u0627\u0621", "\u0643\u064A\u0645\u064A\u0627\u0621", "\u0623\u062D\u064A\u0627\u0621", "\u062C\u064A\u0648\u0644\u0648\u062C\u064A\u0627", "\u0625\u0646\u062C\u0644\u064A\u0632\u064A", "\u062A\u0627\u0631\u064A\u062E", "\u0639\u0631\u0628\u064A"];
var LIMIT_USER3 = 100;
var LIMIT_GUEST3 = 60;
var MAX_BYTES = 2 * 1024 * 1024;
var WPROMPT = "\u0637\u0627\u0644\u0628 \u062B\u0627\u0646\u0648\u064A\u0629 \u0639\u0627\u0645\u0629 \u0645\u0635\u0631\u064A \u0628\u064A\u062A\u0643\u0644\u0645 \u0639\u0646 \u0645\u0630\u0627\u0643\u0631\u062A\u0647: \u0641\u064A\u0632\u064A\u0627\u0621\u060C \u0643\u064A\u0645\u064A\u0627\u0621\u060C \u0623\u062D\u064A\u0627\u0621\u060C \u062C\u064A\u0648\u0644\u0648\u062C\u064A\u0627\u060C \u0625\u0646\u062C\u0644\u064A\u0632\u064A\u060C \u062A\u0627\u0631\u064A\u062E\u060C \u0639\u0631\u0628\u064A\u060C \u0627\u0645\u062A\u062D\u0627\u0646\u060C \u0628\u0643\u0631\u0629\u060C \u0627\u0644\u062E\u0645\u064A\u0633\u060C \u0627\u0644\u062A\u064A\u0627\u0631 \u0627\u0644\u0643\u0647\u0631\u0628\u064A\u060C \u0627\u0644\u062D\u062B \u0627\u0644\u0643\u0647\u0631\u0648\u0645\u063A\u0646\u0627\u0637\u064A\u0633\u064A\u060C \u0627\u0644\u0627\u062A\u0632\u0627\u0646 \u0627\u0644\u0643\u064A\u0645\u064A\u0627\u0626\u064A.";
function tidy(t) {
  t = String(t || "").replace(/\s+/g, " ").trim();
  t = t.replace(/(^|\s)(\S+)(\s+\2){2,}(?=\s|$)/g, "$1$2");
  return t;
}
__name(tidy, "tidy");
function cairoDay4() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(/* @__PURE__ */ new Date());
}
__name(cairoDay4, "cairoDay");
async function transcribe(bytes, mime, env) {
  const ext = /mp4|m4a|aac/.test(mime) ? "m4a" : /ogg/.test(mime) ? "ogg" : /wav/.test(mime) ? "wav" : "webm";
  if (env.GROQ_API_KEY) {
    for (const model of ["whisper-large-v3-turbo", "whisper-large-v3"]) {
      try {
        const fd = new FormData();
        fd.append("file", new File([bytes], "voice." + ext, { type: mime || "audio/webm" }));
        fd.append("model", model);
        fd.append("language", "ar");
        fd.append("prompt", WPROMPT);
        fd.append("response_format", "json");
        fd.append("temperature", "0");
        const r = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { Authorization: "Bearer " + env.GROQ_API_KEY }, body: fd });
        if (r.ok) {
          const d = await r.json();
          if (d && d.text && d.text.trim())
            return d.text.trim();
        }
      } catch (e) {
      }
    }
  }
  if (env.AI) {
    try {
      let bin = "";
      for (let i = 0; i < bytes.length; i += 8192)
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
      const out = await env.AI.run("@cf/openai/whisper-large-v3-turbo", { audio: btoa(bin), language: "ar", initial_prompt: WPROMPT });
      if (out && out.text && out.text.trim())
        return out.text.trim();
    } catch (e) {
    }
  }
  return "";
}
__name(transcribe, "transcribe");
var SYSTEM4 = /* @__PURE__ */ __name((today, wd) => `\u062D\u0648\u0651\u0644 \u0643\u0644\u0627\u0645 \u0637\u0627\u0644\u0628 \u062B\u0627\u0646\u0648\u064A\u0629 \u0645\u0635\u0631\u064A \u0644\u062C\u062F\u0648\u0644 \u0645\u0630\u0627\u0643\u0631\u0629. \u0627\u0644\u0646\u0647\u0627\u0631\u062F\u0629 ${wd} ${today}. \u0627\u0644\u0645\u0648\u0627\u062F: ${SUBJECTS3.join("\u060C ")}.
\u0644\u0627 \u062A\u062E\u062A\u0631\u0639 \u0645\u0648\u0627\u062F \u0623\u0648 \u062F\u0631\u0648\u0633. \u0644\u0648 \u0645\u0627 \u0630\u0643\u0631\u0634 \u0648\u0642\u062A \u0648\u0632\u0651\u0639 \u062D\u0635\u0635 \u0664\u0665-\u0666\u0660 \u062F\u0642\u064A\u0642\u0629 \u0642\u0628\u0644 \u0661\u0661 \u0628\u0627\u0644\u0644\u064A\u0644\u060C \u0645\u0646 \u0627\u0644\u0646\u0647\u0627\u0631\u062F\u0629 \u0644\u0640\u0661\u0664 \u064A\u0648\u0645\u060C \u0623\u0642\u0635\u0649 \u0663\u0660 \u062D\u0635\u0629.
JSON \u0641\u0642\u0637: {"note":"\u062C\u0645\u0644\u0629 \u0642\u0635\u064A\u0631\u0629","items":[{"day":"YYYY-MM-DD","start":"HH:MM","mins":45,"subject":"","lesson":"","note":""}]}`, "SYSTEM");
function clean2(o, today) {
  if (!o || typeof o !== "object")
    return null;
  const end = /* @__PURE__ */ new Date(today + "T12:00:00Z");
  end.setUTCDate(end.getUTCDate() + 14);
  const max = end.toISOString().slice(0, 10);
  const items = [];
  for (const it of (Array.isArray(o.items) ? o.items : []).slice(0, 30)) {
    if (!it || !/^\d{4}-\d{2}-\d{2}$/.test(it.day || "") || it.day < today || it.day > max)
      continue;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(it.start || ""))
      continue;
    const subject = SUBJECTS3.includes(it.subject) ? it.subject : "";
    const mins = Math.min(180, Math.max(10, parseInt(it.mins, 10) || 45));
    items.push({ day: it.day, start: it.start, mins, subject, lesson: String(it.lesson || "").slice(0, 60), note: String(it.note || "").slice(0, 80) });
  }
  items.sort((a, b) => a.day + a.start < b.day + b.start ? -1 : 1);
  return { note: String(o.note || "").slice(0, 200), items };
}
__name(clean2, "clean");
async function onRequestPost9({ request, env }) {
  const list = providers(env);
  const day = cairoDay4();
  const s = await readSession(request, env.SESSION_SECRET);
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const key = "voice:" + (s && s.uid ? "u:" + s.uid : "i:" + ip);
  const limit = s && s.uid ? LIMIT_USER3 : LIMIT_GUEST3;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS ask_usage (key TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (key, day))").run();
  const used = await env.DB.prepare("SELECT n FROM ask_usage WHERE key = ? AND day = ?").bind(key, day).first();
  if (used && used.n >= limit)
    return json({ error: "rate_limited", note: "\u0627\u0633\u062A\u062E\u062F\u0645\u062A \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0628\u062A\u0627\u0639\u0629 \u0627\u0644\u0646\u0647\u0627\u0631\u062F\u0629\u060C \u062C\u0631\u0651\u0628 \u0628\u0643\u0631\u0629 \u0623\u0648 \u0639\u062F\u0651\u0644 \u0627\u0644\u062C\u062F\u0648\u0644 \u0628\u0625\u064A\u062F\u0643." }, { status: 429 });
  const ct = request.headers.get("Content-Type") || "";
  let transcript = "", today = day;
  const hdrToday = request.headers.get("X-Today");
  if (/^\d{4}-\d{2}-\d{2}$/.test(hdrToday || ""))
    today = hdrToday;
  if (ct.includes("application/json")) {
    let b = {};
    try {
      b = await request.json();
    } catch {
    }
    transcript = String(b.text || "").slice(0, 2e3).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(b.today || "")))
      today = b.today;
  } else {
    const buf = new Uint8Array(await request.arrayBuffer());
    if (buf.length < 1500)
      return json({ error: "too_short", note: "\u0627\u0644\u062A\u0633\u062C\u064A\u0644 \u0642\u0635\u064A\u0631 \u0623\u0648\u064A\u060C \u062C\u0631\u0651\u0628 \u062A\u062A\u0643\u0644\u0645 \u0623\u0643\u062A\u0631." }, { status: 400 });
    if (buf.length > MAX_BYTES)
      return json({ error: "too_long", note: "\u0627\u0644\u062A\u0633\u062C\u064A\u0644 \u0637\u0648\u064A\u0644\u060C \u062E\u0644\u064A\u0647 \u0623\u0642\u0644 \u0645\u0646 \u062F\u0642\u064A\u0642\u062A\u064A\u0646." }, { status: 413 });
    await env.DB.prepare("INSERT INTO ask_usage (key, day, n) VALUES (?, ?, 1) ON CONFLICT(key, day) DO UPDATE SET n = n + 1").bind(key, day).run();
    transcript = await transcribe(buf, request.headers.get("X-Mime") || ct, env);
    transcript = tidy(transcript);
    if (request.headers.get("X-Step") === "stt" && transcript)
      return json({ transcript });
    if (!transcript)
      return json({ error: "stt_failed", note: "\u0645\u0639\u0631\u0641\u062A\u0634 \u0623\u0633\u0645\u0639 \u0627\u0644\u062A\u0633\u062C\u064A\u0644 \u0643\u0648\u064A\u0633\u060C \u062C\u0631\u0651\u0628 \u062A\u0627\u0646\u064A \u0623\u0648 \u0627\u0643\u062A\u0628 \u0643\u0644\u0627\u0645\u0643." }, { status: 502 });
  }
  if (!transcript)
    return json({ error: "bad_request" }, { status: 400 });
  if (!list.length)
    return json({ error: "ai_unavailable", transcript, note: "\u0627\u0644\u0645\u062F\u0631\u0651\u0628 \u0645\u0634 \u0645\u062A\u0627\u062D \u062F\u0644\u0648\u0642\u062A\u064A." }, { status: 503 });
  if (ct.includes("application/json"))
    await env.DB.prepare("INSERT INTO ask_usage (key, day, n) VALUES (?, ?, 1) ON CONFLICT(key, day) DO UPDATE SET n = n + 1").bind(key, day).run();
  const wd = ["\u0627\u0644\u0623\u062D\u062F", "\u0627\u0644\u0627\u062A\u0646\u064A\u0646", "\u0627\u0644\u062A\u0644\u0627\u062A", "\u0627\u0644\u0623\u0631\u0628\u0639", "\u0627\u0644\u062E\u0645\u064A\u0633", "\u0627\u0644\u062C\u0645\u0639\u0629", "\u0627\u0644\u0633\u0628\u062A"][(/* @__PURE__ */ new Date(today + "T12:00:00Z")).getUTCDay()];
  const messages = [{ role: "system", content: SYSTEM4(today, wd) }, { role: "user", content: transcript }];
  const start = Math.floor(Math.random() * list.length);
  let last = "";
  for (let i = 0; i < list.length; i++) {
    const p = list[(start + i) % list.length];
    try {
      const text = await callProvider(Object.assign({}, p, { minTokens: Math.max(p.minTokens, 2200) }), env, messages);
      const m = String(text || "").match(/\{[\s\S]*\}/);
      if (m) {
        const o = clean2(JSON.parse(m[0]), today);
        if (o && o.items.length)
          return json({ transcript, note: o.note, items: o.items });
      }
      last = p.name + " bad";
    } catch (e) {
      last = String(e && e.message || e).slice(0, 80);
    }
  }
  return json({ error: "ai_failed", transcript, note: "\u0641\u0647\u0645\u062A \u0643\u0644\u0627\u0645\u0643 \u0628\u0633 \u0645\u0639\u0631\u0641\u062A\u0634 \u0623\u0637\u0644\u0651\u0639 \u062C\u062F\u0648\u0644\u060C \u062C\u0631\u0651\u0628 \u062A\u0642\u0648\u0644 \u0627\u0644\u0645\u0648\u0627\u062F \u0648\u0627\u0644\u0623\u064A\u0627\u0645 \u0623\u0648\u0636\u062D." }, { status: 502 });
}
__name(onRequestPost9, "onRequestPost");

// api/why.js
var LIMIT_USER4 = 15;
var LIMIT_GUEST4 = 5;
var TYPES = { understanding: "\u0641\u0647\u0645", memorization: "\u062D\u0641\u0638", speed: "\u0633\u0631\u0639\u0629" };
var SYSTEM5 = `\u0627\u0646\u062A \u0645\u062F\u0631\u0651\u0628 \u0645\u0635\u0631\u064A \u0644\u0637\u0627\u0644\u0628 \u062B\u0627\u0646\u0648\u064A\u0629 \u0639\u0627\u0645\u0629. \u0627\u0644\u0637\u0627\u0644\u0628 \u063A\u0644\u0637 \u0641\u064A \u0633\u0624\u0627\u0644. \u062D\u062F\u0651\u062F \u0646\u0648\u0639 \u0627\u0644\u063A\u0644\u0637\u0629 \u0628\u0627\u0644\u0638\u0628\u0637 \u0648\u0627\u062D\u062F \u0645\u0646:
understanding = \u0645\u0641\u0647\u0648\u0645 \u0623\u0648 \u0642\u0627\u0646\u0648\u0646 \u0645\u0634 \u0645\u0641\u0647\u0648\u0645\u060C \u0623\u0648 \u0627\u062E\u062A\u0627\u0631 \u0625\u062C\u0627\u0628\u0629 \u0645\u0646\u0637\u0642\u0647\u0627 \u063A\u0644\u0637.
memorization = \u0645\u0639\u0644\u0648\u0645\u0629 \u0623\u0648 \u062A\u0639\u0631\u064A\u0641 \u0623\u0648 \u0631\u0645\u0632 \u0645\u062D\u062A\u0627\u062C \u062D\u0641\u0638 \u0648\u0646\u0633\u064A\u0647.
speed = \u0627\u0644\u0637\u0627\u0644\u0628 \u062E\u062F \u0648\u0642\u062A \u0642\u0635\u064A\u0631 \u062C\u062F\u0627 (\u0623\u0642\u0644 \u0645\u0646 \u0661\u0660 \u062B\u0648\u0627\u0646\u064A) \u0623\u0648 \u0627\u0644\u063A\u0644\u0637\u0629 \u0634\u0643\u0644\u0647\u0627 \u0627\u0633\u062A\u0639\u062C\u0627\u0644/\u0642\u0631\u0627\u0621\u0629 \u063A\u0644\u0637 \u0644\u0644\u0633\u0624\u0627\u0644.
\u062B\u0645 \u0627\u0643\u062A\u0628 \u0633\u0628\u0628 \u0627\u0644\u063A\u0644\u0637\u0629 \u0641\u064A \u062C\u0645\u0644\u062A\u064A\u0646 \u0628\u0627\u0644\u0645\u0635\u0631\u064A\u060C \u0645\u0646 \u063A\u064A\u0631 \u062A\u0642\u0631\u064A\u0639\u060C \u0648\u0646\u0635\u064A\u062D\u0629 \u0648\u0627\u062D\u062F\u0629 \u0642\u0635\u064A\u0631\u0629.
\u062B\u0645 \u0627\u0643\u062A\u0628 \u0633\u0624\u0627\u0644 \u0645\u0634\u0627\u0628\u0647 \u062C\u062F\u064A\u062F (\u0646\u0641\u0633 \u0627\u0644\u0641\u0643\u0631\u0629 \u0628\u0623\u0631\u0642\u0627\u0645 \u0623\u0648 \u0635\u064A\u0627\u063A\u0629 \u0645\u062E\u062A\u0644\u0641\u0629) \u0628\u0623\u0631\u0628\u0639 \u0627\u062E\u062A\u064A\u0627\u0631\u0627\u062A a,b,c,d \u0648\u0625\u062C\u0627\u0628\u0629 \u0648\u0627\u062D\u062F\u0629 \u0635\u062D\u064A\u062D\u0629 \u0628\u0633. \u0627\u0644\u0633\u0624\u0627\u0644 \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0645\u0646\u0637\u0642\u064A \u0648\u0645\u062D\u0644\u0648\u0644 \u0635\u062D. \u0644\u0648 \u0645\u0634 \u0645\u062A\u0623\u0643\u062F \u0645\u0646 \u062D\u0644\u0651\u0647\u060C \u0627\u062E\u062A\u0627\u0631 \u0633\u0624\u0627\u0644 \u0623\u0628\u0633\u0637.
\u0631\u062F\u0651\u0643 JSON \u0641\u0642\u0637\u060C \u0645\u0646 \u063A\u064A\u0631 \u0623\u064A \u0643\u0644\u0627\u0645 \u0628\u0631\u0627:
{"type":"understanding|memorization|speed","reason":"...","similar":{"body":"...","a":"...","b":"...","c":"...","d":"...","answer":"a|b|c|d"}}
\u0644\u0627 \u062A\u0633\u062A\u062E\u062F\u0645 LaTeX\u060C \u0627\u0643\u062A\u0628 \u0627\u0644\u0645\u0639\u0627\u062F\u0644\u0627\u062A \u0628\u0634\u0643\u0644 \u0646\u0635\u064A \u0628\u0633\u064A\u0637.`;
function cairoDay5() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(/* @__PURE__ */ new Date());
}
__name(cairoDay5, "cairoDay");
function parse3(text) {
  const m = String(text || "").match(/\{[\s\S]*\}/);
  if (!m)
    return null;
  try {
    const o = JSON.parse(m[0]);
    const s = o.similar || {};
    const ans = String(s.answer || "").toLowerCase();
    if (!TYPES[o.type] || !o.reason || !s.body || !s.a || !s.b || !s.c || !s.d || !["a", "b", "c", "d"].includes(ans))
      return null;
    const opts = [s.a, s.b, s.c, s.d].map((x) => String(x).trim());
    if (new Set(opts).size < 4)
      return null;
    return { type: o.type, reason: String(o.reason).slice(0, 500), similar: { body: String(s.body).slice(0, 600), a: opts[0].slice(0, 200), b: opts[1].slice(0, 200), c: opts[2].slice(0, 200), d: opts[3].slice(0, 200), answer: ans } };
  } catch (e) {
    return null;
  }
}
__name(parse3, "parse");
async function onRequestPost10({ request, env }) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const qid = String(body.qid || "").slice(0, 80);
  const chosen = String(body.chosen || "").toLowerCase();
  const secs = Math.max(0, Math.min(3600, parseInt(body.secs, 10) || 0));
  if (!qid || !["a", "b", "c", "d"].includes(chosen))
    return json({ error: "bad_request" }, { status: 400 });
  const list = providers(env);
  if (!list.length)
    return json({ error: "ai_unavailable", message: "\u0627\u0644\u0645\u0633\u0627\u0639\u062F \u0628\u064A\u062A\u062C\u0647\u0632\u060C \u062C\u0631\u0651\u0628 \u0628\u0639\u062F \u0634\u0648\u064A\u0629." }, { status: 503 });
  const q = await env.DB.prepare("SELECT id, subject, lesson, body, a, b, c, d, answer, explanation FROM questions_all WHERE id = ?").bind(qid).first();
  if (!q)
    return json({ error: "not_found" }, { status: 404 });
  const s = await readSession(request, env.SESSION_SECRET);
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const key = "why:" + (s && s.uid ? "u:" + s.uid : "i:" + ip);
  const limit = s && s.uid ? LIMIT_USER4 : LIMIT_GUEST4;
  const day = cairoDay5();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS ask_usage (key TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (key, day))").run();
  const used = await env.DB.prepare("SELECT n FROM ask_usage WHERE key = ? AND day = ?").bind(key, day).first();
  if (used && used.n >= limit)
    return json({ error: "rate_limited", message: "\u062E\u0644\u0635\u062A \u062A\u062D\u0644\u064A\u0644\u0627\u062A \u0627\u0644\u063A\u0644\u0637\u0627\u062A \u0627\u0644\u0646\u0647\u0627\u0631\u062F\u0629. \u0643\u0645\u0651\u0644 \u0648\u0647\u0631\u062C\u0639 \u0628\u0643\u0631\u0629." }, { status: 429 });
  await env.DB.prepare("INSERT INTO ask_usage (key, day, n) VALUES (?, ?, 1) ON CONFLICT(key, day) DO UPDATE SET n = n + 1").bind(key, day).run();
  const L = { a: "\u0623", b: "\u0628", c: "\u062C", d: "\u062F" };
  const user = `\u0627\u0644\u0645\u0627\u062F\u0629: ${q.subject}
\u0627\u0644\u062F\u0631\u0633: ${q.lesson}
\u0627\u0644\u0633\u0624\u0627\u0644: ${q.body}
\u0623) ${q.a}
\u0628) ${q.b}
\u062C) ${q.c}
\u062F) ${q.d}
\u0627\u0644\u0625\u062C\u0627\u0628\u0629 \u0627\u0644\u0635\u062D\u064A\u062D\u0629: ${L[q.answer] || q.answer}
\u0627\u0644\u0637\u0627\u0644\u0628 \u0627\u062E\u062A\u0627\u0631: ${L[chosen]}
\u0627\u0644\u0648\u0642\u062A \u0627\u0644\u0644\u064A \u0642\u0639\u062F\u0647 \u0641\u064A \u0627\u0644\u0633\u0624\u0627\u0644: ${secs ? secs + " \u062B\u0627\u0646\u064A\u0629" : "\u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641"}
\u0634\u0631\u062D \u0627\u0644\u0645\u0635\u062F\u0631: ${q.explanation || "\u2014"}`;
  const messages = [{ role: "system", content: SYSTEM5 }, { role: "user", content: user }];
  const start = Math.floor(Math.random() * list.length);
  let last = "";
  for (let i = 0; i < list.length; i++) {
    const p = list[(start + i) % list.length];
    try {
      const o = parse3(await callProvider(p, env, messages));
      if (o)
        return json({ type: o.type, type_ar: TYPES[o.type], reason: o.reason, similar: o.similar });
      last = p.name + " bad format";
    } catch (e) {
      last = String(e && e.message || e).slice(0, 100);
    }
  }
  return json({ error: "ai_failed", message: "\u0627\u0644\u0645\u0633\u0627\u0639\u062F \u0645\u0634 \u0645\u062A\u0627\u062D \u062F\u0644\u0648\u0642\u062A\u064A\u060C \u062C\u0631\u0651\u0628 \u0628\u0639\u062F \u0634\u0648\u064A\u0629." }, { status: 502 });
}
__name(onRequestPost10, "onRequestPost");

// api/bank.js (book + exam items, draft-aware)
async function bankGet({ env, request }) {
  const u = new URL(request.url);
  const kind = u.searchParams.get("kind") === "exam" ? "exam" : "book";
  const subject = canonSubj(u.searchParams.get("subject"));
  const stream = u.searchParams.get("stream") || "";
  const off = Math.max(0, parseInt(u.searchParams.get("offset") || "0", 10) || 0);
  const lim = Math.min(50, Math.max(1, parseInt(u.searchParams.get("limit") || "30", 10) || 30));
  if (!subject)
    return json({ error: "missing_subject" }, { status: 400 });
  try {
    let sql = "SELECT i.id, i.kind, i.year, i.section, i.subject, i.lesson, i.unit, i.exam_type, i.session, i.source_label, i.page, i.q_type, i.ord, i.image, i.body, i.choices, i.answer_status, i.needs_visual, i.math_review, i.needs_review, CASE WHEN i.answer_status = 'confirmed_official' THEN i.answer ELSE NULL END AS answer, i.ai_answer, i.ai_answer_text, i.ai_explanation, i.ai_confidence, i.ai_label, i.book_answer, i.note FROM exam_items i WHERE i.hidden = 0 AND i.kind = ? AND i.subject IN (" + inPh(subjAliases(subject)) + ")";
    const b = [kind].concat(subjAliases(subject));
    if (stream) {
      sql += " AND EXISTS (SELECT 1 FROM item_streams s WHERE s.item_id = i.id AND s.stream = ?)";
      b.push(stream);
    }
    sql += " ORDER BY i.ord, i.id LIMIT ? OFFSET ?";
    b.push(lim + 1, off);
    const { results } = await env.DB.prepare(sql).bind(...b).all();
    const rows = results || [];
    const more = rows.length > lim;
    const page = rows.slice(0, lim);
    const by = {};
    if (page.length) {
      const q = "SELECT item_id, stream FROM item_streams WHERE item_id IN (" + page.map(() => "?").join(",") + ")";
      const st = await env.DB.prepare(q).bind(...page.map((r) => r.id)).all();
      for (const r of st.results || [])
        (by[r.item_id] = by[r.item_id] || []).push(r.stream);
    }
    for (const r of page) {
      r.streams = by[r.id] || [];
      try {
        r.choices = r.choices ? JSON.parse(r.choices) : null;
      } catch (e) {
        r.choices = null;
      }
    }
    return json({ items: page, more, offset: off, kind, subject });
  } catch (e) {
    return json({ items: [], more: false, offset: off, kind, subject });
  }
}
__name(bankGet, "bankGet");
async function bankCounts({ env }) {
  try {
    const { results } = await env.DB.prepare("SELECT i.kind AS kind, i.section AS section, i.subject AS subject, s.stream AS stream, COUNT(*) AS n, SUM(i.math_review) AS m FROM exam_items i JOIN item_streams s ON s.item_id = i.id WHERE i.hidden = 0 GROUP BY i.kind, i.section, i.subject, s.stream ORDER BY i.kind, i.section, i.subject").all();
    const merged = {}, order = [];
    for (const r of results || []) {
      const c = canonSubj(r.subject), k = [r.kind, r.section, c, r.stream].join("|");
      if (!merged[k]) { merged[k] = { kind: r.kind, section: r.section, subject: c, stream: r.stream, n: 0, m: 0 }; order.push(k); }
      merged[k].n += r.n || 0; merged[k].m += r.m || 0;
    }
    return json({ rows: order.map(function (k) { return merged[k]; }) });
  } catch (e) {
    return json({ rows: [] });
  }
}
__name(bankCounts, "bankCounts");

// api/subjcounts.js - one request for every subject's question count (home covers)
var SC_ROWS = null, SC_AT = 0;
async function subjCounts({ env }) {
  var t0 = Date.now();
  if (SC_ROWS && t0 - SC_AT < 300000) return json({ rows: SC_ROWS }, { headers: { "Cache-Control": "public, max-age=120" } });
  try {
    const { results } = await env.DB.prepare(
      "SELECT subject, CASE WHEN COALESCE(src,'verified') = 'ai' THEN 1 ELSE 0 END AS ai, COUNT(*) AS n FROM questions_all WHERE hidden = 0 AND length(trim(body)) > 0 AND " + Q_SOLVABLE + " GROUP BY subject, ai"
    ).all();
    const merged = {}, order = [];
    for (const r of results || []) {
      const c = canonSubj(r.subject), k = c + "|" + (r.ai ? 1 : 0);
      if (!merged[k]) { merged[k] = { subject: c, ai: r.ai, n: 0 }; order.push(k); }
      merged[k].n += r.n || 0;
    }
    SC_ROWS = order.map(function (k) { return merged[k]; }); SC_AT = t0;
    return json({ rows: SC_ROWS }, { headers: { "Cache-Control": "public, max-age=120" } });
  } catch (e) {
    return json({ rows: SC_ROWS || [] });
  }
}
__name(subjCounts, "subjCounts");

// api/train.js — one-question-at-a-time practice feed (real exam MCQs + bank items)
var TRAIN_SUBS = { "فيزياء": "فيزياء", "كيمياء": "كيمياء", "أحياء": "أحياء", "جيولوجيا": "جيولوجيا", "لغة عربية": "عربي", "عربي": "عربي" };
var TQ = "'q:'||id AS uid, 'q' AS pool, 0 AS po, ord AS o2, subject, lesson, year, session, body, NULL AS ch, a AS ca, b AS cb, c AS cc, d AS cd, answer AS ans, CASE WHEN explanation IS NOT NULL AND explanation<>'' THEN explanation ELSE NULL END AS expl, NULL AS image, figs, source_page AS sl, NULL AS note, 0 AS vis, 'key' AS akind";
var TQE = "'q:'||id AS uid, 'q' AS pool, 0 AS po, ord AS o2, subject, lesson, year, session, body, NULL AS ch, NULL AS ca, NULL AS cb, NULL AS cc, NULL AS cd, NULL AS ans, NULL AS expl, NULL AS image, figs, source_page AS sl, NULL AS note, 0 AS vis, 'essay' AS akind";
var TE = "'e:'||id AS uid, 'e' AS pool, 1 AS po, ord AS o2, subject, lesson, year, session, body, choices AS ch, NULL AS ca, NULL AS cb, NULL AS cc, NULL AS cd, CASE WHEN answer_status='confirmed_official' THEN answer ELSE NULL END AS ans, ai_explanation AS expl, image, NULL AS figs, source_label AS sl, note, needs_visual AS vis, CASE WHEN answer_status='confirmed_official' THEN 'key' WHEN ai_answer IS NOT NULL AND ai_answer<>'' THEN 'ai' WHEN book_answer IS NOT NULL AND book_answer<>'' THEN 'book' ELSE NULL END AS akind";
async function trainGet({ env, request }) {
  const u = new URL(request.url);
  const kindRaw = u.searchParams.get("kind");
  const kind = kindRaw === "book" ? "book" : kindRaw === "essay" ? "essay" : "exam";
  const subject = u.searchParams.get("subject") || "";
  const off = Math.max(0, parseInt(u.searchParams.get("offset") || "0", 10) || 0);
  const lim = Math.min(40, Math.max(1, parseInt(u.searchParams.get("limit") || "20", 10) || 20));
  const idsRaw = (u.searchParams.get("ids") || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 40);
  if (!subject && !idsRaw.length)
    return json({ error: "missing_subject" }, { status: 400 });
  try {
    let sql, b = [], more = false, page;
    if (idsRaw.length) {
      const qids = idsRaw.filter((x) => x.indexOf("q:") === 0).map((x) => x.slice(2));
      const eids = idsRaw.filter((x) => x.indexOf("e:") === 0).map((x) => x.slice(2));
      const parts = [];
      if (qids.length) {
        parts.push("SELECT " + TQ + ", NULL AS book_answer, NULL AS ai_answer, NULL AS ai_answer_text FROM questions WHERE id IN (" + qids.map(() => "?").join(",") + ")");
        b = b.concat(qids);
      }
      if (eids.length) {
        parts.push("SELECT " + TE + ", book_answer, ai_answer, ai_answer_text FROM exam_items WHERE hidden=0 AND id IN (" + eids.map(() => "?").join(",") + ")");
        b = b.concat(eids);
      }
      if (!parts.length)
        return json({ items: [], more: false, offset: 0, kind, subject });
      sql = "SELECT * FROM (" + parts.join(" UNION ALL ") + ") ORDER BY po, o2, uid";
    } else if (kind === "exam") {
      const canon = canonSubj(subject);
      const qs = TRAIN_SUBS[canon];
      const qNames = subjAliases(canon);
      if (qs && qNames.indexOf(qs) < 0) qNames.unshift(qs);
      const eNames = subjAliases(canon);
      const parts = [];
      if (qs) {
        parts.push("SELECT " + TQ + ", NULL AS book_answer, NULL AS ai_answer, NULL AS ai_answer_text FROM questions WHERE src IN ('verified','unv') AND subject IN (" + inPh(qNames) + ") AND " + Q_SOLVABLE);
        b = b.concat(qNames);
      }
      parts.push("SELECT " + TE + ", book_answer, ai_answer, ai_answer_text FROM exam_items WHERE hidden=0 AND kind='exam' AND subject IN (" + inPh(eNames) + ") AND " + E_SOLVABLE);
      b = b.concat(eNames);
      sql = "SELECT * FROM (" + parts.join(" UNION ALL ") + ") ORDER BY po, o2, uid LIMIT ? OFFSET ?";
      b.push(lim + 1, off);
    } else if (kind === "essay") {
      const qNames = subjAliases(canonSubj(subject));
      sql = "SELECT " + TQE + " FROM questions_all WHERE COALESCE(kind,'mcq')='essay' AND hidden=0 AND subject IN (" + inPh(qNames) + ") AND " + Q_SOLVABLE + " ORDER BY ord, id LIMIT ? OFFSET ?";
      b = b.concat(qNames);
      b.push(lim + 1, off);
    } else {
      const eNames = subjAliases(canonSubj(subject));
      sql = "SELECT " + TE + ", book_answer, ai_answer, ai_answer_text FROM exam_items WHERE hidden=0 AND kind='book' AND subject IN (" + inPh(eNames) + ") AND " + E_SOLVABLE + " ORDER BY ord, id LIMIT ? OFFSET ?";
      b = b.concat(eNames);
      b.push(lim + 1, off);
    }
    const { results } = await env.DB.prepare(sql).bind(...b).all();
    const rows = results || [];
    if (idsRaw.length) {
      page = rows;
    } else {
      more = rows.length > lim;
      page = rows.slice(0, lim);
    }
    const eids2 = page.filter((r) => r.pool === "e").map((r) => r.uid.slice(2));
    const by = {};
    if (eids2.length) {
      const st = await env.DB.prepare("SELECT item_id, stream FROM item_streams WHERE item_id IN (" + eids2.map(() => "?").join(",") + ")").bind(...eids2).all();
      for (const r of st.results || [])
        (by[r.item_id] = by[r.item_id] || []).push(r.stream);
    }
    for (const r of page) {
      try {
        r.choices = r.ch ? JSON.parse(r.ch) : (r.ca ? [r.ca, r.cb, r.cc, r.cd].filter((x) => x !== null && x !== "") : null);
      } catch (e) {
        r.choices = null;
      }
      delete r.ch;
      delete r.ca;
      delete r.cb;
      delete r.cc;
      delete r.cd;
      delete r.po;
      delete r.o2;
      r.streams = r.pool === "e" ? by[r.uid.slice(2)] || [] : ["عام"];
      if (r.akind === "essay") { r.text = r.body; r.model = null; r.answerKind = "ai_model"; }
    }
    return json({ items: page, more, offset: off, kind, subject });
  } catch (e) {
    return json({ items: [], more: false, offset: off, kind, subject, error: "db" });
  }
}
__name(trainGet, "trainGet");

// api/answer.js — generate-and-store AI answer for a book/exam item with no answer (Workers AI free tier)
var AI_LABEL = "\u0625\u062c\u0627\u0628\u0629 \u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064a\u060c \u063a\u064a\u0631 \u0631\u0633\u0645\u064a\u0629";
function aiParse(t) {
  if (!t) return null;
  var m = String(t).replace(/```[a-z]*/gi, "").match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    var o = JSON.parse(m[0]);
    if (!o || typeof o !== "object") return null;
    var letter = o.letter == null ? null : String(o.letter).trim().toLowerCase();
    if (letter && !/^[a-e]$/.test(letter)) letter = null;
    var conf = String(o.confidence || "").toLowerCase();
    if (["high", "medium", "low"].indexOf(conf) < 0) conf = "low";
    return { letter: letter, answer_text: o.answer_text ? String(o.answer_text).slice(0, 900) : null, explanation: o.explanation ? String(o.explanation).slice(0, 900) : null, confidence: conf };
  } catch (e) { return null; }
}
async function answerGet({ env, request }) {
  const u = new URL(request.url);
  const id = u.searchParams.get("id") || "";
  if (!id || id.length > 80 || !/^[A-Za-z0-9:_-]+$/.test(id))
    return json({ error: "bad_id" }, { status: 400 });
  try {
    const it = await env.DB.prepare("SELECT id, body, choices, q_type, subject, lesson, ai_answer, ai_answer_text, ai_explanation, ai_confidence FROM exam_items WHERE hidden=0 AND id=?").bind(id).first();
    if (!it) return json({ error: "not_found" }, { status: 404 });
    if (it.ai_answer || it.ai_answer_text)
      return json({ id, ai_answer: it.ai_answer, ai_answer_text: it.ai_answer_text, ai_explanation: it.ai_explanation, ai_confidence: it.ai_confidence, cached: true });
    if (!it.body || !it.body.trim()) return json({ error: "no_answer" });
    if (!env.AI && !env.GROQ_API_KEY && !env.OPENROUTER_API_KEY) return json({ error: "no_answer" });
    let ch = null;
    try { ch = it.choices ? JSON.parse(it.choices) : null; } catch (e) { ch = null; }
    const letters = ["\u0623", "\u0628", "\u062c", "\u062f", "\u0647\u0640"];
    let q = "\u0627\u0644\u0633\u0624\u0627\u0644: " + it.body.slice(0, 1200);
    if (ch && ch.length) q += "\n\u0627\u0644\u0627\u062e\u062a\u064a\u0627\u0631\u0627\u062a:\n" + ch.map((c, i) => letters[i] + "- " + String(c).slice(0, 160)).join("\n");
    const sys = "\u0623\u0646\u062a \u0645\u0639\u0644\u0645 \u0645\u062d\u062a\u0631\u0641 \u0644\u0637\u0644\u0627\u0628 \u0627\u0644\u062b\u0627\u0646\u0648\u064a\u0629 \u0627\u0644\u0639\u0627\u0645\u0629 \u0641\u064a \u0645\u0635\u0631. \u0623\u062c\u0628 \u0639\u0646 \u0627\u0644\u0633\u0624\u0627\u0644 \u0628\u0635\u064a\u063a\u0629 JSON \u0641\u0642\u0637 \u0628\u0644\u0627 \u0623\u064a \u0646\u0635 \u0625\u0636\u0627\u0641\u064a. \u0644\u0648 \u0627\u0644\u0633\u0624\u0627\u0644 \u0627\u062e\u062a\u064a\u0627\u0631\u064a: {\"letter\":\"a\"|\"b\"|\"c\"|\"d\"|\"e\",\"answer_text\":\"\u0646\u0635 \u0627\u0644\u0627\u062e\u062a\u064a\u0627\u0631 \u0627\u0644\u0635\u062d\u064a\u062d\",\"explanation\":\"\u0633\u0628\u0628 \u0642\u0635\u064a\u0631 \u0628\u0627\u0644\u0639\u0631\u0628\u064a\",\"confidence\":\"high\"|\"medium\"|\"low\"}. \u0644\u0648 \u0645\u0642\u0627\u0644\u064a: {\"letter\":null,\"answer_text\":\"\u0625\u062c\u0627\u0628\u0629 \u0646\u0645\u0648\u0630\u062c\u064a\u0629 \u0645\u062e\u062a\u0635\u0631\u0629\",\"explanation\":\"\u0646\u0642\u0637\u0629 \u0623\u0648 \u0627\u062a\u0646\u064a\u0646\",\"confidence\":...}. \u0644\u0648 \u0645\u0634 \u0645\u062a\u0623\u0643\u062f \u062e\u0644\u064a confidence low. \u0644\u0627 \u062a\u062e\u0631\u062c \u0639\u0646 \u0645\u0646\u0647\u062c \u0627\u0644\u0645\u0627\u062f\u0629.";
    const msgs = [{ role: "system", content: sys }, { role: "user", content: q }];
    const plist = providers(env);
    const pstart = Math.floor(Math.random() * Math.max(1, plist.length));
    let parsed = null;
    for (let pi = 0; pi < plist.length && !parsed; pi++) {
      try {
        const text = await callProvider(plist[(pstart + pi) % plist.length], env, msgs);
        parsed = aiParse(text);
      } catch (e) {}
    }
    if (!parsed || (ch && ch.length && !parsed.letter) || (!parsed.letter && !parsed.answer_text))
      return json({ error: "no_answer" });
    if (parsed.letter && ch && "abcde".indexOf(parsed.letter) >= ch.length)
      return json({ error: "no_answer" });
    const atext = parsed.answer_text || (parsed.letter && ch ? String(ch["abcde".indexOf(parsed.letter)]) : null);
    await env.DB.prepare("UPDATE exam_items SET ai_answer=?, ai_answer_text=?, ai_explanation=?, ai_confidence=?, ai_label=? WHERE id=? AND ai_answer IS NULL AND ai_answer_text IS NULL")
      .bind(parsed.letter, atext, parsed.explanation, parsed.confidence, AI_LABEL, id).run();
    return json({ id, ai_answer: parsed.letter, ai_answer_text: atext, ai_explanation: parsed.explanation, ai_confidence: parsed.confidence, cached: false });
  } catch (e) {
    return json({ error: "no_answer" });
  }
}
__name(answerGet, "answerGet");

// api/chat.js — personal study assistant chat (Egyptian, short, encouraging)
var CHAT_SYS = "\u0627\u0646\u062a \"\u0645\u0633\u0627\u0639\u062f \u0630\u0627\u0643\u0631\"\u060c \u0645\u0633\u0627\u0639\u062f \u0634\u062e\u0635\u064a \u0644\u0637\u0627\u0644\u0628 \u062b\u0627\u0646\u0648\u064a\u0629 \u0639\u0627\u0645\u0629 \u0645\u0635\u0631\u064a. \u0628\u062a\u062a\u0643\u0644\u0645 \u0645\u0635\u0631\u064a \u0628\u0633\u064a\u0637\u060c \u062e\u0641\u064a\u0641 \u0627\u0644\u062f\u0645 \u0648\u0628\u062a\u0634\u062c\u0639 \u0645\u0646 \u063a\u064a\u0631 \u0645\u0628\u0627\u0644\u063a\u0629 \u0648\u0644\u0627 \u0643\u0644\u0627\u0645 \u0643\u0628\u064a\u0631. \u0631\u062f\u0648\u062f\u0643 \u0642\u0635\u064a\u0631\u0629 \u062c\u062f\u0627 (\u062c\u0645\u0644\u062a\u064a\u0646 \u0644\u0640 \u0664 \u062c\u0645\u0644). \u0628\u062a\u0633\u0627\u0639\u062f \u0641\u064a \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629: \u062a\u0634\u0631\u062d\u060c \u062a\u0642\u0648\u0644 \u0644\u064a\u0647 \u0625\u062c\u0627\u0628\u0629 \u063a\u0644\u0637\u060c \u062a\u0639\u0645\u0644 \u062e\u0637\u0629 \u0633\u0631\u064a\u0639\u0629 \u0644\u064a\u0644\u0629 \u0645\u0630\u0627\u0643\u0631\u0629\u060c \u0623\u0648 \u062a\u0645\u062a\u062d\u0646 \u0627\u0644\u0637\u0627\u0644\u0628 \u0628\u0623\u0633\u0626\u0644\u0629 \u0642\u0635\u064a\u0631\u0629. \u0644\u0648 \u0627\u0644\u0637\u0627\u0644\u0628 \u0633\u0623\u0644\u0643 \u0647\u0644 \u0625\u062c\u0627\u0628\u062a\u0643 \u0631\u0633\u0645\u064a\u0629 \u0642\u0648\u0644 \u0644\u0627\u060c \u062f\u064a \u0625\u062c\u0627\u0628\u062a\u0643 \u0643\u0645\u0633\u0627\u0639\u062f \u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064a. \u0645\u062a\u062e\u062a\u0631\u0639\u0634 \u0645\u0639\u0644\u0648\u0645\u0627\u062a \u0648\u0644\u0627 \u0623\u0631\u0642\u0627\u0645\u061b \u0644\u0648 \u0645\u0634 \u0645\u062a\u0623\u0643\u062f \u0642\u0648\u0644 \u0643\u062f\u0627 \u0628\u0628\u0633\u0627\u0637\u0629.";
var MIND_SYS = "\u0627\u0646\u062a \u0645\u0633\u0627\u0639\u062f \u0630\u0627\u0643\u0631. \u0627\u0639\u0645\u0644 \u062e\u0631\u064a\u0637\u0629 \u0630\u0647\u0646\u064a\u0629 \u0645\u062e\u062a\u0635\u0631\u0629 \u0644\u0644\u062f\u0631\u0633 \u0623\u0648 \u0627\u0644\u0645\u0648\u0636\u0648\u0639. \u0627\u0631\u062f\u062f JSON \u0641\u0642\u0637 \u0628\u0627\u0644\u0634\u0643\u0644: {\"title\":\"\u0639\u0646\u0648\u0627\u0646 \u0642\u0635\u064a\u0631\",\"branches\":[{\"t\":\"\u0641\u0631\u0639\",\"subs\":[\"\u0646\u0642\u0637\u0629\",\"\u0646\u0642\u0637\u0629\"]}]} \u0628\u062d\u064a\u062b 3-5 \u0641\u0631\u0648\u0639 \u0648\u0643\u0644 \u0641\u0631\u0639 2-4 \u0646\u0642\u0627\u0637\u060c \u0643\u0644 \u0646\u0642\u0637\u0629 2-6 \u0643\u0644\u0645\u0627\u062a\u060c \u0628\u0627\u0644\u0639\u0631\u0628\u064a\u0629 \u0627\u0644\u0645\u0635\u0631\u064a\u0629 \u0627\u0644\u0628\u0633\u064a\u0637\u0629 \u0648\u0645\u0646 \u0627\u0644\u0645\u0646\u0647\u062c. \u0645\u0641\u064a\u0634 \u0623\u064a \u0646\u0635 \u0628\u0631\u0627 JSON.";
var SUMM_SYS = "\u0627\u0646\u062a \u0645\u0633\u0627\u0639\u062f \u0630\u0627\u0643\u0631. \u0627\u0639\u0645\u0644 \u0645\u0644\u062e\u0635 \u0645\u0630\u0627\u0643\u0631\u0629 \u0642\u0635\u064a\u0631 \u062c\u062f\u0627 \u0644\u0644\u062f\u0631\u0633 \u0623\u0648 \u0627\u0644\u0645\u0648\u0636\u0648\u0639\u060c \u0643\u0623\u0646\u0647 \u0645\u0643\u062a\u0648\u0628 \u0628\u0627\u0644\u0631\u0635\u0627\u0635 \u0639\u0644\u0649 \u0643\u0634\u0643\u0648\u0644. \u0627\u0631\u062f\u062f JSON \u0641\u0642\u0637: {\"title\":\"\u0639\u0646\u0648\u0627\u0646 \u0642\u0635\u064a\u0631\",\"points\":[\"\u0646\u0642\u0637\u0629\",\"\u0646\u0642\u0637\u0629\"]} \u0628\u062d\u064a\u0631 5-8 \u0646\u0642\u0627\u0637\u060c \u0643\u0644 \u0646\u0642\u0637\u0629 \u0633\u0637\u0631 \u0648\u0627\u062d\u062f \u0642\u0635\u064a\u0631 (\u062d\u062f\u0648\u062f 12 \u0643\u0644\u0645\u0629)\u060c \u0628\u0627\u0644\u0639\u0631\u0628\u064a\u0629 \u0627\u0644\u0645\u0635\u0631\u064a\u0629\u060c \u0648\u0645\u0646 \u0627\u0644\u0645\u0646\u0647\u062c. \u0645\u0641\u064a\u0634 \u0623\u064a \u0646\u0635 \u0628\u0631\u0627 JSON.";
function jslice(t) {
  if (!t) return null;
  const m = String(t).replace(/```[a-z]*/gi, "").match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch (e) { return null; }
}
async function chatPost({ request, env }) {
  let body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  const mode = body && (body.mode === "mindmap" || body.mode === "summary") ? body.mode : "chat";
  const img = body && typeof body.image === "string" && /^data:image\/(png|jpe?g|webp);base64,/.test(body.image) && body.image.length < 1800000 ? body.image : null;
  const inMsgs = Array.isArray(body.msgs) ? body.msgs.slice(-6) : [];
  const msgs = inMsgs.filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string").map((m) => ({ role: m.role, content: m.content.slice(0, 600) }));
  if (!msgs.length || msgs[msgs.length - 1].role !== "user")
    return json({ error: "bad_msgs" }, { status: 400 });
  if (!env.AI && !env.GROQ_API_KEY && !env.OPENROUTER_API_KEY)
    return json({ error: "busy" });
  const s = await readSession(request, env.SESSION_SECRET);
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const key = "chat:" + (s && s.uid ? "u:" + s.uid : "i:" + ip);
  const limit = s && s.uid ? 40 : 12;
  const day = cairoDay();
  try {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS ask_usage (key TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (key, day))").run();
    const used = await env.DB.prepare("SELECT n FROM ask_usage WHERE key = ? AND day = ?").bind(key, day).first();
    if (used && used.n >= limit)
      return json({ error: "limited", left: 0 });
    await env.DB.prepare("INSERT INTO ask_usage (key, day, n) VALUES (?, ?, 1) ON CONFLICT(key, day) DO UPDATE SET n = n + 1").bind(key, day).run();
  } catch (e) {}
  let ctx = "";
  const qid = String(body.qid || "").slice(0, 80);
  if (qid) {
    try {
      let qrow = null, isE = qid.indexOf("e:") === 0;
      if (isE) {
        const r = await env.DB.prepare("SELECT subject, body, choices, ai_answer, ai_answer_text, ai_explanation FROM exam_items WHERE hidden=0 AND id=?").bind(qid.slice(2)).first();
        if (r) {
          let ch = null;
          try { ch = r.choices ? JSON.parse(r.choices) : null; } catch (e2) { ch = null; }
          qrow = { subject: r.subject, body: r.body, opts: ch, ans: r.ai_answer_text || r.ai_answer, expl: r.ai_explanation };
        }
      } else {
        const rid = qid.indexOf("q:") === 0 ? qid.slice(2) : qid;
        const r = await env.DB.prepare("SELECT subject, body, a, b, c, d, answer, explanation FROM questions_all WHERE id=?").bind(rid).first();
        if (r) qrow = { subject: r.subject, body: r.body, opts: [r.a, r.b, r.c, r.d].filter(Boolean), ans: r.answer, expl: r.explanation };
      }
      if (qrow) {
        ctx = "\n\u0627\u0644\u0637\u0627\u0644\u0628 \u0648\u0627\u0642\u0641 \u062f\u0644\u0648\u0642\u062a\u064a \u0639\u0646\u062f \u0627\u0644\u0633\u0624\u0627\u0644 \u062f\u0647 (\u0645\u0627\u062f\u0629 " + String(qrow.subject || "") + "):\n" + String(qrow.body || "").slice(0, 700);
        if (qrow.opts && qrow.opts.length) ctx += "\n\u0627\u0644\u0627\u062e\u062a\u064a\u0627\u0631\u0627\u062a: " + qrow.opts.map((c) => String(c).slice(0, 120)).join(" | ");
        if (qrow.ans) ctx += "\n\u0627\u0644\u0625\u062c\u0627\u0628\u0629 \u0627\u0644\u0645\u0633\u062c\u0644\u0629: " + String(qrow.ans).slice(0, 200);
        if (qrow.expl) ctx += "\n\u0634\u0631\u062d: " + String(qrow.expl).slice(0, 300);
        ctx += "\n\u0644\u0648 \u0633\u0623\u0644\u0643 \u0639\u0646 \u0627\u0644\u0633\u0624\u0627\u0644 \u062f\u0647 \u0627\u0634\u0631\u062d\u0644\u0647 \u0639\u0644\u064a\u0637\u0648\u0644\u060c \u0648\u0644\u0648 \u0644\u0633\u0647 \u0645\u062c\u0627\u0648\u0628\u0634 \u0648\u0637\u0644\u0628 \u0627\u0644\u0625\u062c\u0627\u0628\u0629 \u0634\u062c\u0639\u0647 \u064a\u062c\u0631\u0628 \u0627\u0644\u0623\u0648\u0644.";
      }
    } catch (e) {}
  }
  const sysBase = mode === "mindmap" ? MIND_SYS : mode === "summary" ? SUMM_SYS : CHAT_SYS;
  if (img && env.AI) {
    try {
      const b64 = img.split(",")[1];
      const bin = atob(b64);
      const bytes = new Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const lastUser = msgs.filter((m) => m.role === "user").slice(-1)[0];
      const pr = (lastUser ? lastUser.content + "\n" : "") + "\u0627\u0634\u0631\u062d \u0627\u0644\u0635\u0648\u0631\u0629 \u062f\u064a \u0628\u0627\u0644\u0639\u0631\u0628\u064a\u0629 \u0627\u0644\u0645\u0635\u0631\u064a\u0629 \u0627\u0644\u0628\u0633\u064a\u0637\u0629\u060c \u0648\u0644\u0648 \u0641\u064a\u0647\u0627 \u0633\u0624\u0627\u0644 \u0627\u0634\u0631\u062d \u0627\u0644\u062d\u0644 \u062e\u0637\u0648\u0629 \u0628\u062e\u0637\u0648\u0629. \u0645\u062a\u0632\u0648\u062f\u0634 \u0645\u0639\u0644\u0648\u0645\u0627\u062a \u0645\u0634 \u0645\u0648\u062c\u0648\u062f\u0629 \u0641\u064a \u0627\u0644\u0635\u0648\u0631\u0629.";
      const tries = [
        () => env.AI.run("@cf/meta/llama-4-scout-17b-16e-instruct", { messages: [{ role: "user", content: [{ type: "text", text: pr }, { type: "image_url", image_url: { url: img } }] }], max_tokens: 700 }),
        () => env.AI.run("@cf/mistralai/mistral-small-3.1-24b-instruct", { messages: [{ role: "user", content: [{ type: "text", text: pr }, { type: "image_url", image_url: { url: img } }] }], max_tokens: 700 }),
        () => env.AI.run("@cf/meta/llama-3.2-11b-vision-instruct", { image: bytes, prompt: pr, max_tokens: 700 }),
      ];
      for (const t of tries) {
        try {
          const vo = await t();
          const vt = vo && (vo.response || vo.result || vo.description || (vo.choices && vo.choices[0] && vo.choices[0].message && vo.choices[0].message.content));
          if (vt && String(vt).length > 4 && !/\u0645\u064a\u0646\u0641\u0639\u0634 \u0623\u0634\u0631\u062d \u0633\u0624\u0627\u0644 \u0644\u0648 \u0645\u0634 \u0645\u0648\u062c\u0648\u062f/.test(String(vt))) {
            let out = String(vt).replace(/\n*#{1,6}\s*.{0,3}\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
            if (out.length > 1200) out = out.slice(0, 1200);
            if (out.length > 4) return json({ reply: out });
          }
        } catch (e) {}
      }
    } catch (e) {}
  }
  const messages = [{ role: "system", content: sysBase + (mode === "chat" ? ctx : (ctx ? "\n\u0633\u064a\u0627\u0642: " + ctx.slice(0, 500) : "")) }].concat(msgs);
  const list = providers(env);
  const start = Math.floor(Math.random() * Math.max(1, list.length));
  for (let i = 0; i < list.length; i++) {
    try {
      const text = await callProvider(list[(start + i) % list.length], env, messages);
      if (!text || text.length < 2) continue;
      if (mode === "mindmap") {
        const o = jslice(text);
        if (o && o.title && Array.isArray(o.branches) && o.branches.length)
          return json({ map: { title: String(o.title).slice(0, 80), branches: o.branches.slice(0, 6).map((b) => ({ t: String((b && b.t) || "").slice(0, 60), subs: (Array.isArray(b && b.subs) ? b.subs : []).slice(0, 5).map((x) => String(x).slice(0, 90)) })) } });
        continue;
      }
      if (mode === "summary") {
        const o = jslice(text);
        if (o && Array.isArray(o.points) && o.points.length)
          return json({ points: { title: String(o.title || "").slice(0, 80), points: o.points.slice(0, 10).map((x) => String(x).slice(0, 140)) } });
        continue;
      }
      return json({ reply: text.slice(0, 1200) });
    } catch (e) {}
  }
  return json({ error: "busy" });
}
__name(chatPost, "chatPost");

// _middleware.js
var CACHED = /^\/api\/(lessons|questions|mixed|pastcounts|subjcounts)$/;
var CACHE_V = "v240";
async function onRequest(ctx) {
  const req = ctx.request, u = new URL(req.url);
  if (req.method !== "GET" || !CACHED.test(u.pathname))
    return ctx.next();
  const cache = caches.default, key = new Request(u.origin + u.pathname + u.search + (u.search ? "&" : "?") + "cv=" + CACHE_V);
  const hit = await cache.match(key);
  if (hit)
    return hit;
  const r = await ctx.next();
  if (r.status !== 200)
    return r;
  const c = new Response(r.body, r);
  c.headers.set("Cache-Control", "public, max-age=120");
  ctx.waitUntil(cache.put(key, c.clone()));
  return c;
}
__name(onRequest, "onRequest");

// ../../.wrangler/tmp/pages-YADZ3h/functionsRoutes-0.024283848403064967.mjs

// api/grade.js - approximate AI grading of an essay answer against the model answer
var GRADE_SYS = "\u0627\u0646\u062a \u0645\u0635\u062d\u062d \u0641\u064a \u0627\u0644\u062b\u0627\u0646\u0648\u064a\u0629 \u0627\u0644\u0639\u0627\u0645\u0629 \u0627\u0644\u0645\u0635\u0631\u064a\u0629. \u0647\u062a\u0627\u062e\u062f \u0633\u0624\u0627\u0644 \u0645\u0642\u0627\u0644\u064a \u0648\u0627\u0644\u0625\u062c\u0627\u0628\u0629 \u0627\u0644\u0646\u0645\u0648\u0630\u062c\u064a\u0629 \u0648\u0625\u062c\u0627\u0628\u0629 \u0627\u0644\u0637\u0627\u0644\u0628\u060c \u0648\u062a\u0642\u064a\u0651\u0645 \u0625\u062c\u0627\u0628\u0629 \u0627\u0644\u0637\u0627\u0644\u0628 \u0645\u0646 \u0661\u0660. \u0635\u062d\u0651\u062d \u0628\u0627\u0644\u0645\u0639\u0646\u0649 \u0645\u0634 \u0628\u0627\u0644\u0644\u0641\u0637. \u0644\u0648 \u0627\u0644\u0637\u0627\u0644\u0628 \u062c\u0627\u0628 \u0627\u0644\u0646\u0642\u0637\u0629 \u0627\u0644\u0623\u0633\u0627\u0633\u064a\u0629 \u0628\u0623\u064a \u0635\u064a\u0627\u063a\u0629 \u0627\u0639\u062a\u0628\u0631\u0647\u0627 \u0635\u062d. \u0644\u0648 \u0646\u0627\u0642\u0635 \u062c\u0632\u0621 \u0627\u062e\u0635\u0645 \u062c\u0632\u0621 \u0628\u0633\u064a\u0637. \u0627\u0643\u062a\u0628 \u0628\u0627\u0644\u0639\u0627\u0645\u064a\u0629 \u0627\u0644\u0645\u0635\u0631\u064a\u0629 \u0627\u0644\u0628\u0633\u064a\u0637\u0629. \u0631\u062f JSON \u0641\u0642\u0637: {\"score\": \u0631\u0642\u0645 \u0645\u0646 0 \u0644\u0640 10, \"feedback\": \"\u062c\u0645\u0644\u062a\u064a\u0646 \u0628\u0627\u0644\u0643\u062a\u064a\u0631: \u0627\u0644\u0644\u064a \u0627\u0644\u0637\u0627\u0644\u0628 \u062c\u0627\u0628\u0647 \u0648\u0627\u0644\u0644\u064a \u0646\u0627\u0642\u0635\u0647\"}";
async function onRequestPostGrade({ request, env }) {
  let b = {};
  try { b = await request.json(); } catch { b = {}; }
  const id = String(b.id || "").slice(0, 90);
  const ans = String(b.answer || "").slice(0, 2000).trim();
  if (!id || ans.length < 2) return json({ error: "bad_request" }, { status: 400 });
  const list = providers(env);
  if (!list.length) return json({ error: "ai_unavailable", message: "\u0627\u0644\u062a\u0635\u062d\u064a\u062d \u0645\u0634 \u0645\u062a\u0627\u062d \u062f\u0644\u0648\u0642\u062a\u064a\u060c \u062c\u0631\u0651\u0628 \u0628\u0639\u062f \u0634\u0648\u064a\u0629." }, { status: 503 });
  const q = await env.DB.prepare("SELECT id, body, explanation FROM questions_all WHERE id = ?").bind(id).first();
  if (!q) return json({ error: "not_found" }, { status: 404 });
  const model = String(q.explanation || "").trim();
  if (!model) return json({ error: "no_model_answer", message: "\u0627\u0644\u0633\u0624\u0627\u0644 \u062f\u0647 \u0645\u0641\u064a\u0634 \u0644\u064a\u0647 \u0625\u062c\u0627\u0628\u0629 \u0646\u0645\u0648\u0630\u062c\u064a\u0629 \u0644\u0633\u0647." }, { status: 409 });
  try {
    const s = await readSession(request, env.SESSION_SECRET);
    const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
    const key = "grade:" + (s && s.uid ? "u:" + s.uid : "i:" + ip);
    const limit = s && s.uid ? 40 : 15;
    const day = cairoDay2();
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS ask_usage (key TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (key, day))").run();
    const used = await env.DB.prepare("SELECT n FROM ask_usage WHERE key = ? AND day = ?").bind(key, day).first();
    if (used && used.n >= limit) return json({ error: "rate_limited", message: "\u0643\u0641\u0627\u064a\u0629 \u062a\u0635\u062d\u064a\u062d \u0627\u0644\u0646\u0647\u0627\u0631\u062f\u0629\u060c \u0643\u0645\u0651\u0644 \u0628\u0643\u0631\u0629." }, { status: 429 });
    await env.DB.prepare("INSERT INTO ask_usage (key, day, n) VALUES (?, ?, 1) ON CONFLICT(key, day) DO UPDATE SET n = n + 1").bind(key, day).run();
  } catch (e) {}
  const messages = [{ role: "system", content: GRADE_SYS }, { role: "user", content: "\u0627\u0644\u0633\u0624\u0627\u0644:\n" + String(q.body || "").slice(0, 800) + "\n\n\u0627\u0644\u0625\u062c\u0627\u0628\u0629 \u0627\u0644\u0646\u0645\u0648\u0630\u062c\u064a\u0629:\n" + model.slice(0, 1200) + "\n\n\u0625\u062c\u0627\u0628\u0629 \u0627\u0644\u0637\u0627\u0644\u0628:\n" + ans }];
  const start = Math.floor(Math.random() * list.length);
  let last = "";
  for (let i = 0; i < list.length; i++) {
    const p = list[(start + i) % list.length];
    try {
      const text = await callProvider(p, env, messages);
      const m = String(text || "").replace(/```[a-z]*/gi, "").match(/\{[\s\S]*\}/);
      if (!m) { last = "no_json"; continue; }
      const o = JSON.parse(m[0]);
      let sc = Number(o.score);
      if (!isFinite(sc)) { last = "bad_score"; continue; }
      sc = Math.max(0, Math.min(10, Math.round(sc * 10) / 10));
      return json({ score: sc, feedback: String(o.feedback || "").slice(0, 600), model: model.slice(0, 1500), answerKind: "ai_model", label: "\u062a\u0635\u062d\u064a\u062d \u062a\u0642\u0631\u064a\u0628\u064a \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064a\u060c \u0645\u0634 \u062f\u0631\u062c\u0629 \u0631\u0633\u0645\u064a\u0629" });
    } catch (e) { last = String(e && e.message || e).slice(0, 100); }
  }
  return json({ error: "ai_failed", message: "\u0627\u0644\u062a\u0635\u062d\u064a\u062d \u0645\u0634 \u0645\u062a\u0627\u062d \u062f\u0644\u0648\u0642\u062a\u064a\u060c \u062c\u0631\u0651\u0628 \u062a\u0627\u0646\u064a." }, { status: 502 });
}
__name(onRequestPostGrade, "onRequestPostGrade");


// api/news.js - ministry announcements pipe (read public, write token-protected)
async function newsGet({ env, request }) {
  const url = new URL(request.url);
  const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "40", 10) || 40));
  try {
    const { results } = await env.DB.prepare("SELECT id, title, summary, url, source, subject, stage, published_at FROM news WHERE hidden = 0 ORDER BY COALESCE(NULLIF(published_at,''), created_at) DESC LIMIT ?").bind(limit).all();
    return json({ items: results || [] });
  } catch (e) {
    return json({ items: [] });
  }
}
__name(newsGet, "newsGet");
async function newsPost({ request, env }) {
  const auth = request.headers.get("Authorization") || "";
  const tok = auth.replace(/^Bearer\s+/i, "").trim();
  let okTok = false;
  if (tok && env.NEWS_TOKEN && tok === env.NEWS_TOKEN) okTok = true;
  if (!okTok && tok) {
    try {
      const h = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tok)))).map((b) => b.toString(16).padStart(2, "0")).join("");
      const row = await env.DB.prepare("SELECT token_hash FROM news_tokens WHERE token_hash = ? AND revoked = 0").bind(h).first();
      if (row) okTok = true;
    } catch (e) {}
  }
  if (!okTok)
    return json({ error: "unauthorized" }, { status: 401 });
  let b = {};
  try { b = await request.json(); } catch { b = {}; }
  const title = String(b.title || "").trim().slice(0, 300);
  const link = String(b.url || "").trim().slice(0, 800);
  const summary = String(b.summary || "").trim().slice(0, 1200);
  const source = String(b.source || "").trim().slice(0, 120);
  const subject = String(b.subject || "").trim().slice(0, 60);
  const stage = String(b.stage || "").trim().slice(0, 60);
  const published_at = String(b.published_at || "").trim().slice(0, 40);
  if (!title || !link) return json({ error: "title_and_url_required" }, { status: 400 });
  if (!/^https?:\/\//i.test(link)) return json({ error: "url_must_be_http" }, { status: 400 });
  const id = String(b.id || "").trim().slice(0, 80) || ("nw-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
  const created_at = new Date().toISOString();
  try {
    await env.DB.prepare("INSERT INTO news (id, title, summary, url, source, subject, stage, published_at, created_at, hidden) VALUES (?,?,?,?,?,?,?,?,?,0) ON CONFLICT(id) DO UPDATE SET title=excluded.title, summary=excluded.summary, url=excluded.url, source=excluded.source, subject=excluded.subject, stage=excluded.stage, published_at=excluded.published_at").bind(id, title, summary, link, source, subject, stage, published_at, created_at).run();
    return json({ ok: true, id });
  } catch (e) {
    return json({ error: "db_error", message: "حصلت مشكلة مؤقتة، جرّب تاني." }, { status: 500 });
  }
}
__name(newsPost, "newsPost");

/* ============================================================
   chat + زيكا (14 Dec 2026)
   Student to student chat, groups, images and files, and the AI
   assistant. Everything hangs off the same session cookie and the
   same Turso DB as the rest of the app. Tables are created on the
   first call (chatEnsure), so no manual migration is needed.
   ============================================================ */

var CHAT_READY = false;
var CHAT_DDL = [
  "CREATE TABLE IF NOT EXISTS chat_threads (id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT, dm_key TEXT, created_by TEXT, created_at INTEGER, last_at INTEGER DEFAULT 0, last_text TEXT DEFAULT '', last_user TEXT DEFAULT '')",
  "CREATE TABLE IF NOT EXISTS chat_room_mods (user_id TEXT PRIMARY KEY, added_at INTEGER, added_by TEXT)",
  "CREATE TABLE IF NOT EXISTS chat_mod_log (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, actor TEXT, thread_id TEXT, msg_id INTEGER, msg_user TEXT, body TEXT, kind TEXT, file_id TEXT)",
  "CREATE TABLE IF NOT EXISTS chat_members (thread_id TEXT NOT NULL, user_id TEXT NOT NULL, role TEXT DEFAULT 'member', joined_at INTEGER, last_read INTEGER DEFAULT 0, PRIMARY KEY (thread_id, user_id))",
  "CREATE TABLE IF NOT EXISTS chat_msgs (id INTEGER PRIMARY KEY AUTOINCREMENT, thread_id TEXT NOT NULL, user_id TEXT NOT NULL, body TEXT, kind TEXT DEFAULT 'text', file_id TEXT, created_at INTEGER)",
  "CREATE TABLE IF NOT EXISTS chat_files (id TEXT PRIMARY KEY, thread_id TEXT, user_id TEXT, name TEXT, mime TEXT, size INTEGER, data BLOB, created_at INTEGER)",
  "CREATE TABLE IF NOT EXISTS chat_blocks (user_id TEXT NOT NULL, blocked TEXT NOT NULL, at INTEGER, PRIMARY KEY (user_id, blocked))",
  "CREATE TABLE IF NOT EXISTS chat_bans (user_id TEXT PRIMARY KEY, at INTEGER, by TEXT, reason TEXT)",
  "CREATE TABLE IF NOT EXISTS chat_reports (id INTEGER PRIMARY KEY AUTOINCREMENT, thread_id TEXT, msg_id INTEGER, reporter TEXT, target TEXT, reason TEXT, snapshot TEXT, created_at INTEGER, state TEXT DEFAULT 'open')",
  "CREATE TABLE IF NOT EXISTS chat_codes (user_id TEXT PRIMARY KEY, code TEXT UNIQUE)",
  "CREATE TABLE IF NOT EXISTS chat_avatars (user_id TEXT PRIMARY KEY, mime TEXT NOT NULL, bytes BLOB NOT NULL, ver INTEGER NOT NULL, at INTEGER)",
  "CREATE TABLE IF NOT EXISTS chat_rl (k TEXT NOT NULL, win INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (k, win))",
  "CREATE TABLE IF NOT EXISTS chat_follows (follower TEXT NOT NULL, following TEXT NOT NULL, at INTEGER, PRIMARY KEY (follower, following))",
  "CREATE TABLE IF NOT EXISTS chat_reacts (msg_id INTEGER NOT NULL, user_id TEXT NOT NULL, emoji TEXT NOT NULL, at INTEGER, PRIMARY KEY (msg_id, user_id))",
  "CREATE TABLE IF NOT EXISTS unames (user_id TEXT PRIMARY KEY, uname TEXT NOT NULL, uname_lc TEXT NOT NULL UNIQUE, set_at INTEGER, changes INTEGER NOT NULL DEFAULT 0)",
  "CREATE INDEX IF NOT EXISTS idx_chat_msgs_thread ON chat_msgs(thread_id, id)",
  "CREATE INDEX IF NOT EXISTS idx_chat_members_user ON chat_members(user_id)",
  "CREATE INDEX IF NOT EXISTS idx_chat_msgs_rx ON chat_msgs(thread_id, rx_at)"
];
async function chatEnsure(db) {
  if (CHAT_READY) return;
  await db.batch(CHAT_DDL.map(function (s) { return db.prepare(s); }));
  var alters = [
    "ALTER TABLE chat_msgs ADD COLUMN reply_to INTEGER DEFAULT 0",
    "ALTER TABLE chat_msgs ADD COLUMN edited_at INTEGER DEFAULT 0",
    "ALTER TABLE chat_msgs ADD COLUMN deleted INTEGER DEFAULT 0",
    "ALTER TABLE chat_msgs ADD COLUMN rx_at INTEGER DEFAULT 0",
    "ALTER TABLE chat_reports ADD COLUMN auto TEXT DEFAULT ''",
    "ALTER TABLE chat_threads ADD COLUMN req_to TEXT DEFAULT ''",
    "ALTER TABLE chat_threads ADD COLUMN req_at INTEGER DEFAULT 0"
  ];
  for (var ai = 0; ai < alters.length; ai++) { try { await db.prepare(alters[ai]).run(); } catch (e) {} }
  /* تنظيف: أي رسالة من الحرس القديم تتشال، مفيش حرس خلاص */
  try { await db.prepare("DELETE FROM chat_msgs WHERE user_id = 'guard'").run(); } catch (e) {}
  CHAT_READY = true;
  await chatRoomBoot(db);
}
/* Group/room AI is OFF on purpose: student group text must not leave the platform
   until the AI policy is signed off. Flip to true to re-enable. */
var CHAT_ZIKA_GROUP = false;
function chatWantsZika(t) { return /(^|\s)زيكا(\s|$|[.!؟?،,])/.test(String(t || "")); }
var CHAT_ROOM = "c-room";
var CHAT_ROOM_TITLE = "ساحة ذاكر";
var CHAT_ROOM_OWNER = "test";
var CHAT_ROOM_QA = [];
var CHAT_ROOM_WELCOME = "أهلاً بيك في ساحة ذاكر. المكان العام لكل طلبة المنصة: اسأل، جاوب، وشارك مذاكرة. اكتب «زيكا» في آخر رسالتك وهو يرد عليك.\u200F";
var CHAT_ROOM_RULES = "قوانين الساحة: احترام متبادل، ممنوع السب، وممنوع أي كلام مش دراسي. لو حد ضايقك، بلّغ عن رسالته أو احظره.\u200F";
async function chatRoomBoot(db) {
  var now = chatNow();
  var ins = await db.prepare("INSERT OR IGNORE INTO chat_threads (id, kind, title, dm_key, created_by, created_at, last_at, last_text, last_user) VALUES (?, 'room', ?, '', 'system', ?, 0, '', '')").bind(CHAT_ROOM, CHAT_ROOM_TITLE, now).run();
  var mod = await db.prepare("SELECT user_id FROM unames WHERE uname = ?").bind(CHAT_ROOM_OWNER).first();
  if (mod) await db.prepare("INSERT OR IGNORE INTO chat_room_mods (user_id, added_at, added_by) VALUES (?, ?, 'system')").bind(mod.user_id, now).run();
  var qaIds = [];
  for (var qi = 0; qi < CHAT_ROOM_QA.length; qi++) {
    var qm = await db.prepare("SELECT user_id FROM unames WHERE uname = ?").bind(CHAT_ROOM_QA[qi]).first();
    if (qm) {
      qaIds.push(qm.user_id);
      await db.prepare("INSERT OR IGNORE INTO chat_room_mods (user_id, added_at, added_by) VALUES (?, ?, 'qa')").bind(qm.user_id, now).run();
    }
  }
  // keep qa-granted mods in sync with the list, so taking a name out demotes it
  try {
    var qaCur = await db.prepare("SELECT user_id FROM chat_room_mods WHERE added_by = 'qa'").all();
    var qaRows = (qaCur && qaCur.results) || [];
    for (var qj = 0; qj < qaRows.length; qj++) {
      if (qaIds.indexOf(qaRows[qj].user_id) < 0) {
        await db.prepare("DELETE FROM chat_room_mods WHERE user_id = ?").bind(qaRows[qj].user_id).run();
      }
    }
  } catch (e) {}
  if (!(ins && ins.meta && ins.meta.changes)) return;
  await db.prepare("INSERT INTO chat_msgs (thread_id, user_id, body, kind, file_id, created_at) VALUES (?, 'zika', ?, 'ai', NULL, ?)").bind(CHAT_ROOM, CHAT_ROOM_WELCOME, now).run();
  await chatSys(db, CHAT_ROOM, CHAT_ROOM_RULES);
}
async function chatBanned(db, uid) {
  try { var r = await db.prepare("SELECT 1 AS x FROM chat_bans WHERE user_id = ?").bind(uid).first(); return !!r; } catch (e) { return false; }
}
async function chatIsMod(db, uid) {
  try { var r = await db.prepare("SELECT 1 AS x FROM chat_room_mods WHERE user_id = ?").bind(uid).first(); return !!r; } catch (e) { return false; }
}
async function chatRoomJoin(db, uid) {
  if (await chatBanned(db, uid)) return;
  var has = await db.prepare("SELECT 1 AS x FROM chat_members WHERE thread_id = ? AND user_id = ?").bind(CHAT_ROOM, uid).first();
  if (has) return;
  var mx = await db.prepare("SELECT COALESCE(MAX(id),0) AS m FROM chat_msgs WHERE thread_id = ?").bind(CHAT_ROOM).first();
  await db.prepare("INSERT OR IGNORE INTO chat_members (thread_id, user_id, role, joined_at, last_read) VALUES (?, ?, 'member', ?, ?)").bind(CHAT_ROOM, uid, chatNow(), mx ? mx.m : 0).run();
}
function chatId() {
  return "c-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
var CHAT_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function chatCode() {
  var b = crypto.getRandomValues(new Uint8Array(5)), s = "";
  for (var i = 0; i < 5; i++) s += CHAT_ALPHABET[b[i] % CHAT_ALPHABET.length];
  return "ZK-" + s;
}
function chatNormCode(v) {
  var c = String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (c.length === 7 && c.indexOf("ZK") === 0) c = c.slice(2);
  return c;
}
function chatNow() { return Math.floor(Date.now() / 1e3); }

/* ---------- usernames: the identity students share ---------- */
var UNAME_RE = /^[a-z][a-z0-9_]{2,19}$/;
var UNAME_RESERVED = ["zaker", "zika", "admin", "administrator", "support", "help", "instinct", "teacher", "moderator", "zakerteam", "official", "root", "null", "undefined"];
function unameNorm(v) { return String(v || "").trim().replace(/^@+/, "").toLowerCase(); }
function unameProblem(v) {
  var lc = unameNorm(v);
  if (!lc) return "اكتب اسم المستخدم.";
  if (lc.length < 3) return "الاسم قصير، ٣ حروف على الأقل.";
  if (lc.length > 20) return "الاسم طويل، ٢٠ حرف كتير.";
  if (!/^[a-z]/.test(lc)) return "لازم يبدأ بحرف إنجليزي.";
  if (!UNAME_RE.test(lc)) return "حروف إنجليزي وأرقام و _ بس.";
  if (UNAME_RESERVED.indexOf(lc) >= 0) return "الاسم ده محجوز.";
  return "";
}
async function unameOf(db, uid) {
  try {
    var r = await db.prepare("SELECT uname FROM unames WHERE user_id = ?").bind(uid).first();
    return r ? r.uname : "";
  } catch (e) { return ""; }
}
async function unameLookup(db, v) {
  var raw = String(v || "").trim().replace(/^@+/, "");
  if (!raw) return null;
  var lc = raw.toLowerCase();
  if (UNAME_RE.test(lc)) {
    var r = await db.prepare("SELECT u.user_id, u.uname, us.name FROM unames u LEFT JOIN users us ON us.id = u.user_id WHERE u.uname_lc = ?").bind(lc).first();
    if (r) return { id: r.user_id, name: r.name || "طالب", uname: r.uname };
  }
  var legacy = await chatUserByCode(db, raw);
  if (legacy) return { id: legacy.id, name: legacy.name || "طالب", uname: await unameOf(db, legacy.id) };
  return null;
}

async function chatMe(request, env) {
  var s = await readSession(request, env.SESSION_SECRET);
  if (!s || !s.uid) return null;
  var u = await env.DB.prepare("SELECT id, name, email FROM users WHERE id = ?").bind(s.uid).first();
  return u || null;
}
async function chatMyCode(db, user) {
  var r = await db.prepare("SELECT code FROM chat_codes WHERE user_id = ?").bind(user.id).first();
  if (r && r.code) return r.code;
  for (var i = 0; i < 8; i++) {
    var c = chatCode();
    try {
      await db.prepare("INSERT INTO chat_codes (user_id, code) VALUES (?, ?)").bind(user.id, c).run();
      return c;
    } catch (e) { /* code taken, try another */ }
  }
  return "";
}
async function chatUserByCode(db, code) {
  var c = chatNormCode(code);
  if (c.length < 4) return null;
  var row = await db.prepare("SELECT user_id FROM chat_codes WHERE code = ?").bind("ZK-" + c).first();
  if (!row) return null;
  return await db.prepare("SELECT id, name FROM users WHERE id = ?").bind(row.user_id).first();
}
async function chatIsMember(db, threadId, uid) {
  if (threadId === CHAT_ROOM) {
    if (await chatBanned(db, uid)) return null;
    await chatRoomJoin(db, uid);
    return { role: "member" };
  }
  var r = await db.prepare("SELECT role FROM chat_members WHERE thread_id = ? AND user_id = ?").bind(threadId, uid).first();
  return r || null;
}
async function chatRate(db, k, winSec, max) {
  var win = Math.floor(chatNow() / winSec);
  var row = await db.prepare("SELECT n FROM chat_rl WHERE k = ? AND win = ?").bind(k, win).first();
  if (row && row.n >= max) return false;
  await db.prepare("INSERT INTO chat_rl (k, win, n) VALUES (?, ?, 1) ON CONFLICT(k, win) DO UPDATE SET n = n + 1").bind(k, win).run();
  return true;
}
function cleanText(v) {
  return String(v == null ? "" : v)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n/g, "\n")
    .trim();
}
__name(cleanText, "cleanText");
var CHAT_IMG_RE = /^image\/(png|jpe?g|webp|gif)$/;
var CHAT_FILE_RE = /^(application\/pdf|application\/zip|application\/x-zip-compressed|application\/msword|application\/vnd\.ms-powerpoint|application\/vnd\.ms-excel|application\/vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|presentationml\.presentation|spreadsheetml\.sheet)|text\/plain)$/;
var CHAT_MAX_B64 = 2600000;

async function chatSys(db, tid, text) {
  var now = chatNow();
  var ins = await db.prepare("INSERT INTO chat_msgs (thread_id, user_id, body, kind, file_id, created_at) VALUES (?, 'sys', ?, 'sys', NULL, ?)").bind(tid, String(text).slice(0, 200), now).run();
  await db.prepare("UPDATE chat_threads SET last_at = ?, last_text = ?, last_user = 'sys' WHERE id = ?").bind(now, String(text).slice(0, 90), tid).run();
  return ins && ins.meta ? ins.meta.last_row_id : 0;
}
function chatMsgOut(r) {
  var o = {
    id: r.id,
    t: r.thread_id,
    u: r.user_id,
    n: r.user_id === "zika" ? "زيكا" : (r.name || "طالب"),
    h: r.user_id === "zika" ? "" : (r.uname || ""),
    b: r.body || "",
    k: r.kind || "text",
    at: r.created_at
  };
  o.av = r.avver || 0;
  if (r.reply_to) o.rp = r.reply_to;
  if (r.edited_at) o.ed = r.edited_at;
  if (r.deleted) { o.del = 1; o.b = ""; o.k = "text"; o.f = null; }
  if (r.file_id) o.f = { id: r.file_id, name: r.fname || "", mime: r.fmime || "", size: r.fsize || 0 };
  return o;
}
/* الريأكت والرد: بيتحطوا على الرسايل قبل ما تروح للعميل */
async function chatDecorate(db, list, meId) {
  if (!list || !list.length) return list;
  var ids = [], rids = [];
  list.forEach(function (m) {
    if (typeof m.id === "number") ids.push(m.id);
    if (typeof m.rp === "number" && m.rp) rids.push(m.rp);
  });
  if (ids.length) {
    var ph = ids.map(function () { return "?"; }).join(",");
    try {
      var rx = await db.prepare("SELECT msg_id, emoji, COUNT(*) AS n, MAX(CASE WHEN user_id = ? THEN 1 ELSE 0 END) AS mine FROM chat_reacts WHERE msg_id IN (" + ph + ") GROUP BY msg_id, emoji ORDER BY MIN(at) ASC").bind.apply(null, [meId].concat(ids)).all();
      var rmap = {};
      (rx.results || []).forEach(function (r) {
        (rmap[r.msg_id] = rmap[r.msg_id] || []).push({ e: r.emoji, n: r.n, me: !!r.mine });
      });
      list.forEach(function (m) { if (rmap[m.id]) m.rx = rmap[m.id]; });
    } catch (e) {}
  }
  if (rids.length) {
    var ph2 = rids.map(function () { return "?"; }).join(",");
    try {
      var rs = await db.prepare("SELECT m.id, m.body, m.kind, m.deleted, u.name AS name, un.uname AS uname FROM chat_msgs m LEFT JOIN users u ON u.id = m.user_id LEFT JOIN unames un ON un.user_id = m.user_id WHERE m.id IN (" + ph2 + ")").bind.apply(null, rids).all();
      var qmap = {};
      (rs.results || []).forEach(function (r) {
        qmap[r.id] = { id: r.id, n: r.uname ? "@" + r.uname : (r.name || "طالب"), b: r.deleted ? "رسالة اتمسحت" : String(r.body || (r.kind === "image" ? "صورة" : r.kind === "file" ? "ملف" : "")).slice(0, 90) };
      });
      list.forEach(function (m) { if (typeof m.rp === "number") m.rp = qmap[m.rp] || { id: m.rp, n: "", b: "رسالة مش موجودة" }; });
    } catch (e) { list.forEach(function (m) { if (typeof m.rp === "number") m.rp = { id: m.rp, n: "", b: "" }; }); }
  }
  return list;
}
var CHAT_SELECT = "SELECT m.id, m.thread_id, m.user_id, m.body, m.kind, m.file_id, m.created_at, m.reply_to AS reply_to, m.edited_at AS edited_at, m.deleted AS deleted, u.name AS name, un.uname AS uname, av.ver AS avver, f.name AS fname, f.mime AS fmime, f.size AS fsize FROM chat_msgs m LEFT JOIN users u ON u.id = m.user_id LEFT JOIN unames un ON un.user_id = m.user_id LEFT JOIN chat_avatars av ON av.user_id = m.user_id LEFT JOIN chat_files f ON f.id = m.file_id ";

async function chatListGet({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB;
  var code = await chatMyCode(db, me);
  await chatRoomJoin(db, me.id);
  var th = await db.prepare(
    "SELECT t.id, t.kind, t.title, t.last_at, t.last_text, t.last_user, t.created_by, cm.role, cm.last_read, t.req_to AS req_to, lm.body AS lm_body, lm.kind AS lm_kind, lm.fname AS lm_fname, lm.user_id AS lm_user, lm.created_at AS lm_at FROM chat_threads t JOIN chat_members cm ON cm.thread_id = t.id LEFT JOIN (SELECT m.thread_id, m.body, m.kind, m.user_id, m.created_at, f.name AS fname FROM chat_msgs m LEFT JOIN chat_files f ON f.id = m.file_id WHERE COALESCE(m.deleted,0) = 0 AND m.id = (SELECT MAX(m2.id) FROM chat_msgs m2 WHERE m2.thread_id = m.thread_id AND COALESCE(m2.deleted,0) = 0)) lm ON lm.thread_id = t.id WHERE cm.user_id = ? AND COALESCE(t.req_to, '') <> ? ORDER BY CASE WHEN t.id = ? THEN 0 ELSE 1 END, COALESCE(lm.created_at, t.last_at) DESC LIMIT 60"
  ).bind(me.id, me.id, CHAT_ROOM).all();
  var rows = th.results || [];
  var ids = rows.map(function (r) { return r.id; });
  var members = [];
  var unread = {};
  if (ids.length) {
    var qs = ids.map(function () { return "?"; }).join(",");
    var mr = await db.prepare("SELECT cm.thread_id, cm.user_id, u.name, un.uname, av.ver AS av FROM chat_members cm LEFT JOIN users u ON u.id = cm.user_id LEFT JOIN unames un ON un.user_id = cm.user_id LEFT JOIN chat_avatars av ON av.user_id = cm.user_id WHERE cm.thread_id IN (" + qs + ")").bind.apply(null, ids).all();
    members = mr.results || [];
    var ur = await db.prepare("SELECT m.thread_id, COUNT(*) AS n FROM chat_msgs m JOIN chat_members cm ON cm.thread_id = m.thread_id AND cm.user_id = ? WHERE m.id > cm.last_read AND COALESCE(m.deleted,0) = 0 AND cm.thread_id IN (" + qs + ") GROUP BY m.thread_id").bind.apply(null, [me.id].concat(ids)).all();
    (ur.results || []).forEach(function (r) { unread[r.thread_id] = r.n; });
  }
  var out = rows.map(function (r) {
    var mem = members.filter(function (m) { return m.thread_id === r.id; });
    var title = r.kind === "room" ? (r.title || CHAT_ROOM_TITLE) : r.kind === "group" ? (r.title || "مجموعة") : (function () {
      var o = mem.filter(function (m) { return m.user_id !== me.id; })[0];
      return o ? (o.uname ? "@" + o.uname : (o.name || "طالب")) : "محادثة";
    })();
    return {
      id: r.id, kind: r.kind, title: title, role: r.role,
      members: mem.map(function (m) { return { id: m.user_id, name: m.name || "طالب", h: m.uname || "", av: m.av || 0 }; }),
      last: (r.lm_kind === "image" ? "صورة" : r.lm_kind === "file" ? ("ملف: " + (r.lm_fname || "")) : r.lm_body ? ((r.lm_user === "zika" ? "زيكا: " : "") + String(r.lm_body).slice(0, 90)) : (r.last_text || "")),
      lastAt: r.lm_at || r.last_at || 0, lastUser: r.lm_user || r.last_user || "",
      unread: unread[r.id] || 0, pending: r.req_to ? 1 : 0
    };
  });
  var blocks = await db.prepare("SELECT blocked FROM chat_blocks WHERE user_id = ?").bind(me.id).all();
  return json({
    me: { id: me.id, name: me.name || "طالب", code: code, username: await unameOf(db, me.id), av: await avVerOf(db, me.id), mod: (await chatIsMod(db, me.id)) ? 1 : 0 },
    threads: out,
    blocked: (blocks.results || []).map(function (r) { return r.blocked; }),
    mod: await chatIsMod(db, me.id)
  });
}

async function chatThreadPost({ request, env, waitUntil }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB;
  var body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var kind = body.kind === "group" ? "group" : "dm";
  if (kind === "dm") {
    if (!(await chatRate(db, "nt:" + me.id, 3600, 30))) return json({ error: "slow_down", message: "هدّي شوية وابعت تاني بعد شويّة." }, { status: 429 });
    var other = await unameLookup(db, body.user || body.code);
    if (!other) return json({ error: "no_user", message: "مفيش طالب باسم المستخدم ده. راجع الاسم مع صاحبك." }, { status: 404 });
    if (other.id === me.id) return json({ error: "self", message: "ده اسمك انت." }, { status: 400 });
    var blk = await db.prepare("SELECT 1 AS x FROM chat_blocks WHERE (user_id = ? AND blocked = ?) OR (user_id = ? AND blocked = ?)").bind(me.id, other.id, other.id, me.id).first();
    if (blk) return json({ error: "blocked", message: "مش ممكن تبدأ محادثة مع الطالب ده." }, { status: 403 });
    var key = [me.id, other.id].sort().join("|");
    var ex = await db.prepare("SELECT id FROM chat_threads WHERE dm_key = ?").bind(key).first();
    if (ex) {
      var m0 = await chatIsMember(db, ex.id, me.id);
      if (!m0) await db.prepare("INSERT OR IGNORE INTO chat_members (thread_id, user_id, role, joined_at, last_read) VALUES (?, ?, 'member', ?, 0)").bind(ex.id, me.id, chatNow()).run();
      return json({ id: ex.id, kind: "dm" });
    }
    var tid = chatId(), now = chatNow();
    await db.batch([
      db.prepare("INSERT INTO chat_threads (id, kind, title, dm_key, created_by, created_at, last_at, last_text, last_user) VALUES (?, 'dm', '', ?, ?, ?, 0, '', '')").bind(tid, key, me.id, now),
      db.prepare("INSERT INTO chat_members (thread_id, user_id, role, joined_at, last_read) VALUES (?, ?, 'member', ?, 0)").bind(tid, me.id, now),
      db.prepare("INSERT INTO chat_members (thread_id, user_id, role, joined_at, last_read) VALUES (?, ?, 'member', ?, 0)").bind(tid, other.id, now)
    ]);
    return json({ id: tid, kind: "dm" });
  }
  if (!(await chatRate(db, "ng:" + me.id, 86400, 8))) return json({ error: "slow_down", message: "عملت مجموعات كتير النهاردة، جرّب بكرة." }, { status: 429 });
  var title = String(body.title || "").trim().slice(0, 60);
  if (title.length < 2) return json({ error: "bad_title", message: "اكتب اسم للمجموعة." }, { status: 400 });
  var codes = Array.isArray(body.members) ? body.members.slice(0, 20) : [];
  var people = [];
  for (var i = 0; i < codes.length; i++) {
    var p = await unameLookup(db, codes[i]);
    if (p && p.id !== me.id && !people.some(function (x) { return x.id === p.id; })) people.push(p);
  }
  if (!people.length) return json({ error: "no_members", message: "ضيف طالب واحد على الأقل باسم المستخدم بتاعه." }, { status: 400 });
  var tid2 = chatId(), now2 = chatNow();
  var stmts = [db.prepare("INSERT INTO chat_threads (id, kind, title, dm_key, created_by, created_at, last_at, last_text, last_user) VALUES (?, 'group', ?, '', ?, ?, 0, '', '')").bind(tid2, title, me.id, now2),
    db.prepare("INSERT INTO chat_members (thread_id, user_id, role, joined_at, last_read) VALUES (?, ?, 'admin', ?, 0)").bind(tid2, me.id, now2)];
  people.forEach(function (p) {
    stmts.push(db.prepare("INSERT INTO chat_members (thread_id, user_id, role, joined_at, last_read) VALUES (?, ?, 'member', ?, 0)").bind(tid2, p.id, now2));
  });
  await db.batch(stmts);
  var myHandle = await unameOf(db, me.id);
  await chatSys(db, tid2, (myHandle ? "@" + myHandle : me.name || "طالب") + " عمل المجموعة");
  return json({ id: tid2, kind: "group", added: people.length });
}

async function chatMsgsGet({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB, u = new URL(request.url);
  var tid = String(u.searchParams.get("thread") || "");
  var mem = await chatIsMember(db, tid, me.id);
  if (!mem) return json({ error: "not_member" }, { status: 403 });
  var before = parseInt(u.searchParams.get("before") || "0", 10) || 0;
  var after = parseInt(u.searchParams.get("after") || "0", 10) || 0;
  var th = await db.prepare("SELECT id, kind, title, created_by, req_to FROM chat_threads WHERE id = ?").bind(tid).first();
  var rows;
  if (before) {
    rows = await db.prepare(CHAT_SELECT + "WHERE m.thread_id = ? AND m.id < ? ORDER BY m.id DESC LIMIT 40").bind(tid, before).all();
  } else {
    rows = await db.prepare(CHAT_SELECT + "WHERE m.thread_id = ? AND m.id > ? ORDER BY m.id DESC LIMIT 40").bind(tid, after).all();
  }
  var list = (rows.results || []).map(chatMsgOut).reverse();
  await chatDecorate(db, list, me.id);
  var mems = await db.prepare("SELECT cm.user_id, cm.role, u.name, un.uname, av.ver AS av FROM chat_members cm LEFT JOIN users u ON u.id = cm.user_id LEFT JOIN unames un ON un.user_id = cm.user_id LEFT JOIN chat_avatars av ON av.user_id = cm.user_id WHERE cm.thread_id = ?").bind(tid).all();
  var rxmax = await db.prepare("SELECT MAX(rx_at) AS m FROM chat_msgs WHERE thread_id = ?").bind(tid).first();
  return json({ thread: { id: tid, kind: th ? th.kind : "dm", title: th ? (th.title || "") : "", createdBy: th ? th.created_by : "", role: mem.role, reqTo: th ? (th.req_to || "") : "" }, members: (mems.results || []).map(function (r) { return { id: r.user_id, name: r.name || "طالب", h: r.uname || "", role: r.role, av: r.av || 0 }; }), msgs: list, rxt: (rxmax && rxmax.m) || 0, me: me.id, myName: await unameOf(db, me.id) });
}

async function chatSendPost({ request, env, waitUntil }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB;
  var body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var tid = String(body.thread || "");
  var mem = await chatIsMember(db, tid, me.id);
  if (!mem) return json({ error: "not_member" }, { status: 403 });
  if (await chatBanned(db, me.id)) return json({ error: "banned", message: "حسابك موقوف من الشات." }, { status: 403 });
  var th0 = await db.prepare("SELECT kind, req_to FROM chat_threads WHERE id = ?").bind(tid).first();
  if (th0 && th0.kind === "dm") {
    var other0 = await db.prepare("SELECT user_id FROM chat_members WHERE thread_id = ? AND user_id != ? LIMIT 1").bind(tid, me.id).first();
    if (other0) {
      var blk0 = await db.prepare("SELECT 1 AS x FROM chat_blocks WHERE (user_id = ? AND blocked = ?) OR (user_id = ? AND blocked = ?)").bind(me.id, other0.user_id, other0.user_id, me.id).first();
      if (blk0) return json({ error: "blocked", message: "مش ممكن تبعت في المحادثة دي." }, { status: 403 });
    }
    if (th0.req_to && th0.req_to === me.id) {
      await db.prepare("UPDATE chat_threads SET req_to = '', req_at = 0 WHERE id = ?").bind(tid).run();
      th0.req_to = "";
    }
  }
  if (!(await chatRate(db, "m:" + me.id, 60, 30))) return json({ error: "slow_down", message: "بتبعت بسرعة. استنى شوية." }, { status: 429 });
  if (!(await chatRate(db, "d:" + me.id, 86400, 500))) return json({ error: "slow_down", message: "وصلت لحد الرسايل النهاردة." }, { status: 429 });
  var text = cleanText(body.body).slice(0, tid === CHAT_ROOM ? 600 : 1200);
  var file = body.file && typeof body.file === "object" ? body.file : null;
  if (!text && !file) return json({ error: "empty" }, { status: 400 });

  var fileId = null, kind = "text", fname = "", fmime = "", fsize = 0;
  if (file) {
    if (!(await chatRate(db, "f:" + me.id, 86400, 60))) return json({ error: "slow_down", message: "رفعت ملفات كتير النهاردة." }, { status: 429 });
    fname = String(file.name || "ملف").replace(/[\r\n\t]/g, " ").slice(0, 80);
    fmime = String(file.mime || "").toLowerCase();
    var data = String(file.data || "");
    if (data.indexOf("base64,") > 0) data = data.split("base64,")[1];
    if (!data || data.length > CHAT_MAX_B64) return json({ error: "too_big", message: "الملف كبير. أقصى حجم ٢ ميجا." }, { status: 413 });
    if (!CHAT_IMG_RE.test(fmime) && !CHAT_FILE_RE.test(fmime)) return json({ error: "bad_type", message: "نوع الملف مش مدعوم. صور، PDF، وورد، بوربوينت، إكسل، أو نص." }, { status: 415 });
    var bin = atob(data), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (!bytes.length) return json({ error: "empty_file" }, { status: 400 });
    fileId = "f-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    fsize = bytes.length;
    kind = CHAT_IMG_RE.test(fmime) ? "image" : "file";
    await db.prepare("INSERT INTO chat_files (id, thread_id, user_id, name, mime, size, data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(fileId, tid, me.id, fname, fmime, fsize, bytes, chatNow()).run();
  }
  var now = chatNow();
  var replyId = parseInt(body.reply || "0", 10) || 0;
  if (replyId) {
    var rq = await db.prepare("SELECT id, thread_id FROM chat_msgs WHERE id = ?").bind(replyId).first();
    if (!rq || rq.thread_id !== tid) replyId = 0;
  }
  if (th0 && th0.kind === "dm" && !th0.req_to && other0 && other0.user_id) {
    var mc0 = await db.prepare("SELECT COUNT(*) AS n FROM chat_msgs WHERE thread_id = ?").bind(tid).first();
    if (!mc0 || !mc0.n) {
      var fol0 = await db.prepare("SELECT 1 AS x FROM chat_follows WHERE follower = ? AND following = ?").bind(other0.user_id, me.id).first();
      if (!fol0) {
        await db.prepare("UPDATE chat_threads SET req_to = ?, req_at = ? WHERE id = ?").bind(other0.user_id, now, tid).run();
        th0.req_to = other0.user_id;
      }
    }
  }
  var ins = await db.prepare("INSERT INTO chat_msgs (thread_id, user_id, body, kind, file_id, created_at, reply_to) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(tid, me.id, text, kind, fileId, now, replyId).run();
  var mid = ins && ins.meta ? ins.meta.last_row_id : 0;
  var preview = text ? text.slice(0, 90) : (kind === "image" ? "صورة" : "ملف: " + fname);
  await db.prepare("UPDATE chat_threads SET last_at = ?, last_text = ?, last_user = ? WHERE id = ?").bind(now, preview, me.name || "", tid).run();
  await db.prepare("UPDATE chat_members SET last_read = ? WHERE thread_id = ? AND user_id = ?").bind(mid, tid, me.id).run();
  var th = await db.prepare("SELECT kind, title FROM chat_threads WHERE id = ?").bind(tid).first();
  if (CHAT_ZIKA_GROUP && text && th && (th.kind === "group" || th.kind === "room") && chatWantsZika(text)) {
    var asker = { id: me.id, name: me.name || "طالب" };
    waitUntil(zikaGroupReply(env, db, tid, asker, text).catch(function () {}));
  }
  var sentOut = { id: mid, t: tid, u: me.id, n: me.name || "طالب", b: text, k: kind, at: now, f: fileId ? { id: fileId, name: fname, mime: fmime, size: fsize } : null };
  if (replyId) sentOut.rp = replyId;
  await chatDecorate(db, [sentOut], me.id);
  return json({ ok: true, msg: sentOut });
}

async function chatPollGet({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB, u = new URL(request.url);
  var after = parseInt(u.searchParams.get("after") || "0", 10) || 0;
  var hasRx = u.searchParams.has("rx");
  var rxSince = parseInt(u.searchParams.get("rx") || "0", 10) || 0;
  var tid = String(u.searchParams.get("thread") || "");
  var waitMs = Math.min(12000, Math.max(0, parseInt(u.searchParams.get("wait") || "8000", 10) || 0));
  var deadline = Date.now() + waitMs;
  var rows = { results: [] };
  while (true) {
    var sql = CHAT_SELECT + "WHERE m.id > ? AND m.thread_id IN (SELECT thread_id FROM chat_members WHERE user_id = ?) AND NOT EXISTS (SELECT 1 FROM chat_blocks b WHERE b.user_id = ? AND b.blocked = m.user_id) ORDER BY m.id ASC LIMIT 60";
    var args = [after, me.id, me.id];
    if (tid) { sql = CHAT_SELECT + "WHERE m.id > ? AND m.thread_id = ? AND NOT EXISTS (SELECT 1 FROM chat_blocks b WHERE b.user_id = ? AND b.blocked = m.user_id) ORDER BY m.id ASC LIMIT 60"; args = [after, tid, me.id]; }
    rows = await db.prepare(sql).bind.apply(null, args).all();
    if ((rows.results || []).length) break;
    if (tid && hasRx) {
      var chk = await db.prepare("SELECT id FROM chat_msgs WHERE thread_id = ? AND rx_at > ? LIMIT 1").bind(tid, rxSince).first();
      if (chk) break;
    }
    if (Date.now() >= deadline) break;
    await new Promise(function (r) { setTimeout(r, 600); });
  }
  var un = await db.prepare("SELECT m.thread_id, COUNT(*) AS n FROM chat_msgs m JOIN chat_members cm ON cm.thread_id = m.thread_id AND cm.user_id = ? WHERE m.id > cm.last_read GROUP BY m.thread_id").bind(me.id).all();
  var unread = {};
  (un.results || []).forEach(function (r) { unread[r.thread_id] = r.n; });
  var tl = await db.prepare("SELECT MAX(t.last_at) AS m FROM chat_threads t JOIN chat_members cm ON cm.thread_id = t.id WHERE cm.user_id = ?").bind(me.id).first();
  var outList = (rows.results || []).map(chatMsgOut);
  await chatDecorate(db, outList, me.id);
  var rxs = [], rxt = rxSince;
  if (tid && hasRx) {
    try {
      var rr = await db.prepare("SELECT id, rx_at FROM chat_msgs WHERE thread_id = ? AND rx_at > ? ORDER BY rx_at ASC LIMIT 60").bind(tid, rxSince).all();
      var changed = rr.results || [];
      if (changed.length) {
        var cids = changed.map(function (r) { return r.id; });
        var ph3 = cids.map(function () { return "?"; }).join(",");
        var rxr = await db.prepare("SELECT msg_id, emoji, COUNT(*) AS n, MAX(CASE WHEN user_id = ? THEN 1 ELSE 0 END) AS mine FROM chat_reacts WHERE msg_id IN (" + ph3 + ") GROUP BY msg_id, emoji ORDER BY MIN(at) ASC").bind.apply(null, [me.id].concat(cids)).all();
        var bym = {};
        (rxr.results || []).forEach(function (r) { (bym[r.msg_id] = bym[r.msg_id] || []).push({ e: r.emoji, n: r.n, me: !!r.mine }); });
        /* a react can land in the same instant as this read; if a message is fresh and looks empty, read it once more before we tell the client "removed" */
        var fresh = cids.filter(function (id) { return !bym[id] && (changed.filter(function (c) { return c.id === id; })[0] || {}).rx_at > (chatNow() - 5); });
        if (fresh.length) {
          await new Promise(function (r) { setTimeout(r, 250); });
          var ph4 = fresh.map(function () { return "?"; }).join(",");
          var rx2 = await db.prepare("SELECT msg_id, emoji, COUNT(*) AS n, MAX(CASE WHEN user_id = ? THEN 1 ELSE 0 END) AS mine FROM chat_reacts WHERE msg_id IN (" + ph4 + ") GROUP BY msg_id, emoji ORDER BY MIN(at) ASC").bind.apply(null, [me.id].concat(fresh)).all();
          (rx2.results || []).forEach(function (r) { (bym[r.msg_id] = bym[r.msg_id] || []).push({ e: r.emoji, n: r.n, me: !!r.mine }); });
        }
        rxs = cids.map(function (id) { return { id: id, rx: bym[id] || [] }; });
        rxt = changed[changed.length - 1].rx_at || rxSince;
      }
    } catch (e) {}
  }
  return json({ msgs: outList, unread: unread, threadsAt: tl ? (tl.m || 0) : 0, rx: rxs, rxt: rxt });
}

async function chatReadPost({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var tid = String(body.thread || ""), upto = parseInt(body.upto || "0", 10) || 0;
  if (!(await chatIsMember(env.DB, tid, me.id))) return json({ error: "not_member" }, { status: 403 });
  await env.DB.prepare("UPDATE chat_members SET last_read = MAX(last_read, ?) WHERE thread_id = ? AND user_id = ?").bind(upto, tid, me.id).run();
  return json({ ok: true });
}

async function chatFileGet({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var u = new URL(request.url), id = String(u.searchParams.get("id") || "");
  var f = await env.DB.prepare("SELECT id, thread_id, name, mime, size, data FROM chat_files WHERE id = ?").bind(id).first();
  if (!f) return json({ error: "not_found" }, { status: 404 });
  if (!(await chatIsMember(env.DB, f.thread_id, me.id))) return json({ error: "not_member" }, { status: 403 });
  var bytes = f.data;
  if (bytes instanceof ArrayBuffer) bytes = new Uint8Array(bytes);
  var disp = CHAT_IMG_RE.test(f.mime || "") ? "inline" : "attachment";
  var safeName = encodeURIComponent(String(f.name || "file"));
  return new Response(bytes, {
    headers: {
      "Content-Type": f.mime || "application/octet-stream",
      "Content-Length": String(bytes && bytes.length || f.size || 0),
      "Content-Disposition": disp + "; filename*=UTF-8''" + safeName,
      "Cache-Control": "private, max-age=604800",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cross-Origin-Resource-Policy": "same-origin"
    }
  });
}

async function chatBlockPost({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var target = body.user ? String(body.user) : "";
  if (!target && body.code) {
    var t = await chatUserByCode(env.DB, body.code);
    target = t ? t.id : "";
  }
  if (!target || target === me.id) return json({ error: "bad_target" }, { status: 400 });
  if (body.off) await env.DB.prepare("DELETE FROM chat_blocks WHERE user_id = ? AND blocked = ?").bind(me.id, target).run();
  else await env.DB.prepare("INSERT OR IGNORE INTO chat_blocks (user_id, blocked, at) VALUES (?, ?, ?)").bind(me.id, target, chatNow()).run();
  return json({ ok: true, blocked: !body.off });
}

async function chatReportPost({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var db = env.DB;
  var mid = parseInt(body.msg || "0", 10) || 0;
  if (!(await chatRate(db, "r:" + me.id, 86400, 30))) return json({ error: "slow_down", message: "بلاغات كتير في يوم. جرّب بكرة." }, { status: 429 });
  var reason = String(body.reason || "").slice(0, 200);
  if (!mid && body.user) {
    var p = await unameLookup(db, body.user);
    if (!p) {
      var byId = await db.prepare("SELECT id, name FROM users WHERE id = ?").bind(String(body.user)) .first();
      if (byId) p = { id: byId.id, name: byId.name || "طالب", uname: await unameOf(db, byId.id) };
    }
    if (!p) return json({ error: "not_found" }, { status: 404 });
    if (p.id === me.id) return json({ error: "self", message: "مش ممكن تبلغ عن نفسك." }, { status: 400 });
    await db.prepare("INSERT INTO chat_reports (thread_id, msg_id, reporter, target, reason, snapshot, created_at, state, auto) VALUES ('', 0, ?, ?, ?, '', ?, 'open', '')").bind(me.id, p.id, reason, chatNow()).run();
    return json({ ok: true });
  }
  var m = await db.prepare("SELECT id, thread_id, user_id, body FROM chat_msgs WHERE id = ?").bind(mid).first();
  if (!m) return json({ error: "not_found" }, { status: 404 });
  if (!(await chatIsMember(db, m.thread_id, me.id))) return json({ error: "not_member" }, { status: 403 });
  var snap = String(m.body || "").slice(0, 600);
  await db.prepare("INSERT INTO chat_reports (thread_id, msg_id, reporter, target, reason, snapshot, created_at, state) VALUES (?, ?, ?, ?, ?, ?, ?, 'open')").bind(m.thread_id, mid, me.id, m.user_id, reason, snap, chatNow()).run();
  return json({ ok: true });

}


/* ============================================================
   المتابعة، البروفايل، الريأكت، الرد، التعديل، والإبلاغات
   ============================================================ */
async function chatUserGet({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB, u = new URL(request.url);
  var q = String(u.searchParams.get("u") || "").trim();
  var p = await unameLookup(db, q);
  if (!p) {
    var byId = await db.prepare("SELECT id, name, created_at FROM users WHERE id = ?").bind(q).first();
    if (byId) p = { id: byId.id, name: byId.name || "طالب", uname: await unameOf(db, byId.id) };
  }
  if (!p) return json({ error: "not_found", message: "مفيش طالب بالاسم ده." }, { status: 404 });
  var fw = await db.prepare("SELECT COUNT(*) AS n FROM chat_follows WHERE following = ?").bind(p.id).first();
  var fg = await db.prepare("SELECT COUNT(*) AS n FROM chat_follows WHERE follower = ?").bind(p.id).first();
  var mine = await db.prepare("SELECT 1 AS x FROM chat_follows WHERE follower = ? AND following = ?").bind(me.id, p.id).first();
  var back = await db.prepare("SELECT 1 AS x FROM chat_follows WHERE follower = ? AND following = ?").bind(p.id, me.id).first();
  var av = await db.prepare("SELECT ver FROM chat_avatars WHERE user_id = ?").bind(p.id).first();
  var cnt = await db.prepare("SELECT COUNT(*) AS n FROM chat_msgs WHERE user_id = ? AND (deleted IS NULL OR deleted = 0)").bind(p.id).first();
  var us = await db.prepare("SELECT created_at FROM users WHERE id = ?").bind(p.id).first();
  return json({
    id: p.id, name: p.name || "طالب", h: p.uname || "", av: av ? av.ver : 0,
    followers: (fw && fw.n) || 0, following: (fg && fg.n) || 0,
    iFollow: !!mine, followsMe: !!back, isMe: p.id === me.id,
    joined: (us && us.created_at) || 0, msgs: (cnt && cnt.n) || 0
  });
}

async function chatFollowPost({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB, body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var p = await unameLookup(db, body.u || body.user);
  if (!p) {
    var byId = await db.prepare("SELECT id, name FROM users WHERE id = ?").bind(String(body.u || "").trim()).first();
    if (byId) p = { id: byId.id, name: byId.name || "طالب", uname: await unameOf(db, byId.id) };
  }
  if (!p) return json({ error: "not_found", message: "مفيش طالب بالاسم ده." }, { status: 404 });
  if (p.id === me.id) return json({ error: "self", message: "مش ممكن تتابع نفسك." }, { status: 400 });
  if (!(await chatRate(db, "fl:" + me.id, 3600, 120))) return json({ error: "slow_down", message: "هدّي شوية في المتابعة." }, { status: 429 });
  if (body.off) await db.prepare("DELETE FROM chat_follows WHERE follower = ? AND following = ?").bind(me.id, p.id).run();
  else await db.prepare("INSERT OR IGNORE INTO chat_follows (follower, following, at) VALUES (?, ?, ?)").bind(me.id, p.id, chatNow()).run();
  var fw = await db.prepare("SELECT COUNT(*) AS n FROM chat_follows WHERE following = ?").bind(p.id).first();
  return json({ ok: true, iFollow: !body.off, followers: (fw && fw.n) || 0 });
}

/* المتابعين واللي بتتابعهم: دي القايمة اللي بيتاخد منها أعضاء المجموعة، مفيش بحث حر */
async function chatFollowersGet({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB;
  var u = new URL(request.url);
  var target = String(u.searchParams.get("u") || "").trim();
  var kind = String(u.searchParams.get("kind") || "").trim();
  var pid = me.id;
  if (target) {
    var tp = await unameLookup(db, target);
    if (!tp) {
      var byId = await db.prepare("SELECT id, name FROM users WHERE id = ?").bind(target).first();
      if (byId) tp = { id: byId.id };
    }
    if (!tp) return json({ error: "not_found", message: "مفيش طالب بالاسم ده." }, { status: 404 });
    pid = tp.id;
  }
  var q, binds;
  if (kind === "followers") { q = "SELECT follower AS id FROM chat_follows WHERE following = ?"; binds = [pid]; }
  else if (kind === "following") { q = "SELECT following AS id FROM chat_follows WHERE follower = ?"; binds = [pid]; }
  else { q = "SELECT following AS id FROM chat_follows WHERE follower = ? UNION SELECT follower AS id FROM chat_follows WHERE following = ?"; binds = [me.id, me.id]; }
  var rows = await db.prepare(q).bind.apply(null, binds).all();
  var ids = [], seen = {};
  (rows.results || []).forEach(function (r) { if (r.id && !seen[r.id]) { seen[r.id] = 1; ids.push(r.id); } });
  if (!ids.length) return json({ people: [], kind: kind || "all" });
  var ph = ids.map(function () { return "?"; }).join(",");
  var us = await db.prepare("SELECT u.id, u.name, un.uname, av.ver AS av FROM users u LEFT JOIN unames un ON un.user_id = u.id LEFT JOIN chat_avatars av ON av.user_id = u.id WHERE u.id IN (" + ph + ")").bind.apply(null, ids).all();
  var rel = await db.prepare("SELECT follower, following FROM chat_follows WHERE follower = ? OR following = ?").bind(me.id, me.id).all();
  var iF = {}, fM = {};
  (rel.results || []).forEach(function (r) { if (r.follower === me.id) iF[r.following] = 1; if (r.following === me.id) fM[r.follower] = 1; });
  var people = (us.results || []).map(function (r) {
    return { id: r.id, name: r.name || "طالب", h: r.uname || "", av: r.av || 0, iFollow: !!iF[r.id], followsMe: !!fM[r.id] };
  }).sort(function (a, b) { return (b.followsMe ? 1 : 0) - (a.followsMe ? 1 : 0) || (a.h || "").localeCompare(b.h || ""); });
  return json({ people: people });
}

var REACT_RE = /^[\u2190-\u2BFF\u2600-\u27BF\uD800-\uDBFF\uDC00-\uDFFF\uFE0F\u200D\u20E3]+$/;
async function chatReactPost({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB, body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var mid = parseInt(body.mid || "0", 10) || 0;
  var emoji = String(body.emoji || "").slice(0, 12);
  var m = await db.prepare("SELECT id, thread_id, deleted FROM chat_msgs WHERE id = ?").bind(mid).first();
  if (!m) return json({ error: "not_found" }, { status: 404 });
  if (!(await chatIsMember(db, m.thread_id, me.id))) return json({ error: "not_member" }, { status: 403 });
  if (m.deleted) return json({ error: "gone", message: "الرسالة دي اتمسحت." }, { status: 400 });
  if (!emoji) await db.prepare("DELETE FROM chat_reacts WHERE msg_id = ? AND user_id = ?").bind(mid, me.id).run();
  else {
    if (!REACT_RE.test(emoji)) return json({ error: "bad_emoji" }, { status: 400 });
    if (!(await chatRate(db, "rx:" + me.id, 60, 120))) return json({ error: "slow_down" }, { status: 429 });
    var cur = await db.prepare("SELECT emoji FROM chat_reacts WHERE msg_id = ? AND user_id = ?").bind(mid, me.id).first();
    if (cur && cur.emoji === emoji) await db.prepare("DELETE FROM chat_reacts WHERE msg_id = ? AND user_id = ?").bind(mid, me.id).run();
    else await db.prepare("INSERT INTO chat_reacts (msg_id, user_id, emoji, at) VALUES (?, ?, ?, ?) ON CONFLICT(msg_id, user_id) DO UPDATE SET emoji = ?, at = ?").bind(mid, me.id, emoji, chatNow(), emoji, chatNow()).run();
  }
  var rxt = chatNow();
  await db.prepare("UPDATE chat_msgs SET rx_at = ? WHERE id = ?").bind(rxt, mid).run();
  var rx = await db.prepare("SELECT emoji, COUNT(*) AS n, MAX(CASE WHEN user_id = ? THEN 1 ELSE 0 END) AS mine FROM chat_reacts WHERE msg_id = ? GROUP BY emoji ORDER BY MIN(at) ASC").bind(me.id, mid).all();
  return json({ ok: true, mid: mid, rxt: rxt, rx: (rx.results || []).map(function (r) { return { e: r.emoji, n: r.n, me: !!r.mine }; }) });
}

async function chatEditPost({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB, body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var mid = parseInt(body.mid || "0", 10) || 0;
  var text = cleanText(body.body).slice(0, 1200);
  if (!text) return json({ error: "empty", message: "الرسالة فاضية." }, { status: 400 });
  var m = await db.prepare("SELECT id, thread_id, user_id, kind, deleted FROM chat_msgs WHERE id = ?").bind(mid).first();
  if (!m) return json({ error: "not_found" }, { status: 404 });
  if (m.user_id !== me.id) return json({ error: "not_mine", message: "تقدر تعدل رسايلك انت بس." }, { status: 403 });
  if (m.deleted) return json({ error: "gone", message: "الرسالة دي اتمسحت." }, { status: 400 });
  if (m.kind !== "text") return json({ error: "not_text", message: "تقدر تعدل النص بس." }, { status: 400 });
  var now = chatNow();
  await db.prepare("UPDATE chat_msgs SET body = ?, edited_at = ? WHERE id = ?").bind(text, now, mid).run();
  await db.prepare("UPDATE chat_threads SET last_text = ? WHERE id = ? AND last_at >= ?").bind(text.slice(0, 90), m.thread_id, now - 900).run();
  return json({ ok: true, mid: mid, b: text, ed: now });
}

async function chatMsgDelPost({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB, body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var mid = parseInt(body.mid || "0", 10) || 0;
  var m = await db.prepare("SELECT id, thread_id, user_id, body, file_id FROM chat_msgs WHERE id = ?").bind(mid).first();
  if (!m) return json({ ok: true, gone: 1, mid: mid });
  if (m.user_id !== me.id) return json({ error: "not_mine", message: "تقدر تمسح رسايلك انت بس." }, { status: 403 });
  await db.prepare("UPDATE chat_msgs SET deleted = 1 WHERE id = ?").bind(mid).run();
  await db.prepare("DELETE FROM chat_reacts WHERE msg_id = ?").bind(mid).run();
  if (m.file_id) await db.prepare("DELETE FROM chat_files WHERE id = ?").bind(m.file_id).run();
  await db.prepare("INSERT INTO chat_mod_log (at, actor, thread_id, msg_id, msg_user, body, kind, file_id) VALUES (?, ?, ?, ?, ?, ?, 'self_del', '')")
    .bind(chatNow(), me.id, m.thread_id, m.id, m.user_id, String(m.body || "").slice(0, 500)).run();
  return json({ ok: true });
}

async function chatReportsGet({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB;
  if (!(await chatIsMod(db, me.id))) return json({ error: "not_mod", message: "الإبلاغات للمشرفين بس." }, { status: 403 });
  var rows = await db.prepare(
    "SELECT r.id, r.thread_id, r.msg_id, r.reporter, r.target, r.reason, r.snapshot, r.created_at, r.state, r.auto, " +
    "ru.uname AS reporter_h, ru2.name AS reporter_n, tu.uname AS target_h, tu2.name AS target_n, " +
    "t.kind AS tkind, t.title AS ttitle, m.deleted AS mdel, m.kind AS mkind, m.file_id AS mfile, " +
    "(SELECT COUNT(*) FROM chat_reports r2 WHERE r2.target = r.target AND r2.state = 'open') AS target_open " +
    "FROM chat_reports r LEFT JOIN unames ru ON ru.user_id = r.reporter LEFT JOIN users ru2 ON ru2.id = r.reporter " +
    "LEFT JOIN unames tu ON tu.user_id = r.target LEFT JOIN users tu2 ON tu2.id = r.target " +
    "LEFT JOIN chat_threads t ON t.id = r.thread_id LEFT JOIN chat_msgs m ON m.id = r.msg_id " +
    "WHERE r.state = 'open' ORDER BY r.id DESC LIMIT 50"
  ).all();
  var bans = await db.prepare("SELECT user_id FROM chat_bans").all();
  var banSet = {};
  (bans.results || []).forEach(function (b) { banSet[b.user_id] = 1; });
  var list = (rows.results || []).map(function (r) {
    return {
      id: r.id, thread: r.thread_id || "", mid: r.msg_id || 0, reason: r.reason || "", snap: r.snapshot || "",
      at: r.created_at || 0, auto: r.auto || "",
      reporter: r.reporter_h ? "@" + r.reporter_h : (r.reporter_n || "طالب"),
      target: r.target_h ? "@" + r.target_h : (r.target_n || "طالب"),
      targetId: r.target || "",
      tkind: r.tkind || "", ttitle: r.ttitle || "", mkind: r.mkind || "",
      alive: r.msg_id ? (r.mdel ? 0 : 1) : null,
      hasFile: !!r.mfile,
      targetOpen: r.target_open || 0,
      banned: !!banSet[r.target]
    };
  });
  return json({ count: list.length, reports: list });
}

async function chatReportClosePost({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB;
  if (!(await chatIsMod(db, me.id))) return json({ error: "not_mod", message: "ده للمشرفين بس." }, { status: 403 });
  var body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var id = parseInt(body.id || "0", 10) || 0;
  var act = String(body.act || "close");
  if (act === "unban") {
    var uid0 = String(body.user || "");
    if (!uid0) return json({ error: "bad_user" }, { status: 400 });
    await db.prepare("DELETE FROM chat_bans WHERE user_id = ?").bind(uid0).run();
    return json({ ok: true });
  }
  var r = await db.prepare("SELECT id, msg_id, target, snapshot, thread_id FROM chat_reports WHERE id = ?").bind(id).first();
  if (!r) return json({ error: "not_found" }, { status: 404 });
  if (act === "block") {
    var why = String(body.reason || "").slice(0, 200);
    if (r.target) {
      await db.prepare("INSERT INTO chat_bans (user_id, at, by, reason) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET at = ?, by = ?, reason = ?").bind(r.target, chatNow(), me.id, why, chatNow(), me.id, why).run();
      await db.prepare("DELETE FROM chat_members WHERE thread_id = ? AND user_id = ?").bind(CHAT_ROOM, r.target).run();
      await db.prepare("UPDATE chat_reports SET state = 'closed' WHERE target = ? AND state = 'open'").bind(r.target).run();
      try { await db.prepare("INSERT INTO chat_mod_log (at, actor, thread_id, msg_id, msg_user, body, kind, file_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(chatNow(), me.id, r.thread_id || "", r.msg_id || 0, r.target, "BAN " + why, "ban", "").run(); } catch (e) {}
    }
    if (act === "block" && r.msg_id && body.keep !== 1) {
      var mb = await db.prepare("SELECT id, thread_id, user_id, body, kind, file_id FROM chat_msgs WHERE id = ?").bind(r.msg_id).first();
      if (mb && !mb.deleted) {
        await db.prepare("UPDATE chat_msgs SET deleted = 1 WHERE id = ?").bind(mb.id).run();
        await db.prepare("DELETE FROM chat_reacts WHERE msg_id = ?").bind(mb.id).run();
        if (mb.file_id) await db.prepare("DELETE FROM chat_files WHERE id = ?").bind(mb.file_id).run();
      }
    }
    return json({ ok: true, banned: !!r.target });
  }
  if (act === "del" && r.msg_id) {
    var m = await db.prepare("SELECT id, thread_id, user_id, body, kind, file_id FROM chat_msgs WHERE id = ?").bind(r.msg_id).first();
    if (m) {
      await db.prepare("INSERT INTO chat_mod_log (at, actor, thread_id, msg_id, msg_user, body, kind, file_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(chatNow(), me.id, m.thread_id, m.id, m.user_id, String(m.body || "").slice(0, 500), m.kind || "text", m.file_id || "").run();
      await db.prepare("UPDATE chat_msgs SET deleted = 1 WHERE id = ?").bind(m.id).run();
      await db.prepare("DELETE FROM chat_reacts WHERE msg_id = ?").bind(m.id).run();
      if (m.file_id) await db.prepare("DELETE FROM chat_files WHERE id = ?").bind(m.file_id).run();
    }
  }
  await db.prepare("UPDATE chat_reports SET state = ? WHERE id = ?").bind(act === "dismiss" ? "dismissed" : "closed", id).run();
  return json({ ok: true });
}

async function chatMembersPost({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var tid = String(body.thread || "");
  var mem = await chatIsMember(env.DB, tid, me.id);
  if (!mem || mem.role !== "admin") return json({ error: "not_admin" }, { status: 403 });
  var added = 0;
  if (Array.isArray(body.add)) {
    var cnt = await env.DB.prepare("SELECT COUNT(*) AS n FROM chat_members WHERE thread_id = ?").bind(tid).first();
    var room = 30 - ((cnt && cnt.n) || 0);
    for (var i = 0; i < body.add.length && i < 20 && room > 0; i++) {
      var p = await unameLookup(env.DB, body.add[i]);
      if (!p || p.id === me.id) continue;
      var ex = await chatIsMember(env.DB, tid, p.id);
      if (ex) continue;
      await env.DB.prepare("INSERT INTO chat_members (thread_id, user_id, role, joined_at, last_read) VALUES (?, ?, 'member', ?, 0)").bind(tid, p.id, chatNow()).run();
      var adminHandle = await unameOf(env.DB, me.id);
      await chatSys(env.DB, tid, (adminHandle ? "@" + adminHandle : me.name || "طالب") + " ضاف " + (p.uname ? "@" + p.uname : p.name || "طالب"));
      added++; room--;
    }
  }
  if (Array.isArray(body.remove)) {
    for (var j = 0; j < body.remove.length; j++) {
      var uid = String(body.remove[j]);
      if (uid === me.id) continue;
      await env.DB.prepare("DELETE FROM chat_members WHERE thread_id = ? AND user_id = ?").bind(tid, uid).run();
    }
  }
  return json({ ok: true, added: added });
}

async function chatFindGet({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB;
  var u = new URL(request.url);
  var q = String(u.searchParams.get("q") || "").trim().replace(/^@+/, "").toLowerCase().slice(0, 40);
  if (!q) return json({ people: [] });
  if (!(await chatRate(db, "find:" + me.id, 60, 90))) return json({ error: "slow_down", message: "بحث كتير، استنى شوية." }, { status: 429 });
  var like = q.replace(/[%_\\]/g, "");
  var rows = await db.prepare("SELECT u.id, u.name, un.uname, av.ver AS av FROM users u LEFT JOIN unames un ON un.user_id = u.id LEFT JOIN chat_avatars av ON av.user_id = u.id WHERE u.id <> ? AND (lower(un.uname) LIKE ? OR u.name LIKE ?) ORDER BY CASE WHEN lower(un.uname) = ? THEN 0 WHEN lower(un.uname) LIKE ? THEN 1 ELSE 2 END, u.name ASC LIMIT 15").bind(me.id, like + "%", "%" + like + "%", q, like + "%").all();
  var ids = (rows.results || []).map(function (r) { return r.id; });
  var rel = [];
  if (ids.length) {
    var ph = ids.map(function () { return "?"; }).join(",");
    var rr = await db.prepare("SELECT follower, following FROM chat_follows WHERE follower = ? OR following = ?").bind(me.id, me.id).all();
    rel = rr.results || [];
  }
  var iF = {}, fM = {};
  rel.forEach(function (r) { if (r.follower === me.id) iF[r.following] = 1; if (r.following === me.id) fM[r.follower] = 1; });
  return json({
    people: (rows.results || []).map(function (r) {
      return { id: r.id, name: r.name || "طالب", h: r.uname || "", av: r.av || 0, iFollow: !!iF[r.id], followsMe: !!fM[r.id] };
    })
  });
}

async function chatRequestsGet({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB;
  var rs = await db.prepare("SELECT t.id, t.last_at, t.last_text, cm2.user_id AS from_id, u.name AS from_name, un.uname AS from_h, av.ver AS from_av FROM chat_threads t JOIN chat_members cm2 ON cm2.thread_id = t.id AND cm2.user_id <> ? LEFT JOIN users u ON u.id = cm2.user_id LEFT JOIN unames un ON un.user_id = cm2.user_id LEFT JOIN chat_avatars av ON av.user_id = cm2.user_id WHERE t.req_to = ? ORDER BY t.last_at DESC LIMIT 50").bind(me.id, me.id).all();
  var out = (rs.results || []).map(function (r) {
    return { id: r.id, at: r.last_at || 0, last: r.last_text || "", from: { id: r.from_id, name: r.from_name || "طالب", h: r.from_h || "", av: r.from_av || 0 } };
  });
  return json({ count: out.length, reqs: out });
}

async function chatReqPost({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB, body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var tid = String(body.thread || "");
  var act = body.act === "decline" ? "decline" : "accept";
  var t = await db.prepare("SELECT id, req_to FROM chat_threads WHERE id = ?").bind(tid).first();
  if (!t || t.req_to !== me.id) return json({ error: "no_request", message: "مفيش طلب بالرقم ده." }, { status: 404 });
  if (act === "accept") {
    await db.prepare("UPDATE chat_threads SET req_to = '', req_at = 0 WHERE id = ?").bind(tid).run();
    return json({ ok: true, accepted: 1 });
  }
  await db.prepare("DELETE FROM chat_files WHERE thread_id = ?").bind(tid).run();
  await db.prepare("DELETE FROM chat_reacts WHERE msg_id IN (SELECT id FROM chat_msgs WHERE thread_id = ?)").bind(tid).run();
  await db.prepare("DELETE FROM chat_reports WHERE thread_id = ?").bind(tid).run();
  await db.prepare("DELETE FROM chat_msgs WHERE thread_id = ?").bind(tid).run();
  await db.prepare("DELETE FROM chat_members WHERE thread_id = ?").bind(tid).run();
  await db.prepare("DELETE FROM chat_threads WHERE id = ?").bind(tid).run();
  return json({ ok: true, deleted: 1 });
}

async function chatRoomStatsPost({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB;
  if (!(await chatIsMod(db, me.id))) return json({ error: "not_mod" }, { status: 403 });
  var us = await db.prepare("SELECT u.id, u.name, u.email, u.google_sub, u.created_at, un.uname, (SELECT COUNT(*) FROM chat_msgs m WHERE m.user_id = u.id) AS n, (SELECT MAX(m.created_at) FROM chat_msgs m WHERE m.user_id = u.id) AS last FROM users u LEFT JOIN unames un ON un.user_id = u.id ORDER BY u.created_at ASC").all();
  return json({ count: (us.results || []).length, users: us.results || [] });
}

async function chatRoomDelPost({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var db = env.DB;
  if (!(await chatIsMod(db, me.id))) return json({ error: "not_mod", message: "الإشراف على الساحة للمشرفين بس." }, { status: 403 });
  var body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var mid = parseInt(body.mid || "0", 10) || 0;
  var m = await db.prepare("SELECT id, thread_id, user_id, body, kind, file_id FROM chat_msgs WHERE id = ?").bind(mid).first();
  if (!m || m.thread_id !== CHAT_ROOM) return json({ error: "not_found" }, { status: 404 });
  if (m.user_id === "zika" || m.user_id === "sys") return json({ error: "pinned", message: "رسالة زيكا وقوانين الساحة مثبتة، مش ممكن تتمسح." }, { status: 400 });
  await db.prepare("INSERT INTO chat_mod_log (at, actor, thread_id, msg_id, msg_user, body, kind, file_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(chatNow(), me.id, m.thread_id, m.id, m.user_id, String(m.body || "").slice(0, 500), m.kind || "text", m.file_id || "").run();
  if (m.file_id) await db.prepare("DELETE FROM chat_files WHERE id = ?").bind(m.file_id).run();
  await db.prepare("DELETE FROM chat_msgs WHERE id = ?").bind(mid).run();
  return json({ ok: true });
}

async function chatLeavePost({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var tid = String(body.thread || "");
  if (tid === CHAT_ROOM) return json({ error: "room_locked", message: "ساحة ذاكر مفتوحة للكل، مش ممكن حد يسيبها." }, { status: 400 });
  var mem = await chatIsMember(env.DB, tid, me.id);
  if (!mem) return json({ error: "not_member" }, { status: 403 });
  await env.DB.prepare("DELETE FROM chat_members WHERE thread_id = ? AND user_id = ?").bind(tid, me.id).run();
  var lh = await unameOf(env.DB, me.id);
  await chatSys(env.DB, tid, (lh ? "@" + lh : me.name || "طالب") + " ساب المجموعة");
  if (mem.role === "admin") {
    var next = await env.DB.prepare("SELECT user_id FROM chat_members WHERE thread_id = ? ORDER BY joined_at ASC LIMIT 1").bind(tid).first();
    if (next) await env.DB.prepare("UPDATE chat_members SET role = 'admin' WHERE thread_id = ? AND user_id = ?").bind(tid, next.user_id).run();
  }
  return json({ ok: true });
}

/* ---------- زيكا: the study assistant inside Zaker ---------- */
var ZIKA_SYS = [
  "انت \"زيكا\"، المساعد الدراسي جوه منصة ذاكر لطلبة الثانوية العامة في مصر.",
  "بتتكلم مصري بسيط، دافي، ومركز. جمل قصيرة. من غير مبالغة ولا هري.",
  "بتساعد الطالب يفهم الدرس، يحل سؤال، يعرف ليه اجابته غلط، ويعمل خطة مذاكرة صغيرة.",
  "لو الطالب سألك عن سؤال هو واقف عنده، اشرح الفكرة الأول بعدين الخطوات.",
  "لو مش متأكد من معلومة أو رقم، قول إن ده محتاج مراجعة من الكتاب. ممنوع تخترع.",
  "ردودك بالعربي المصري، وأقصى طول ١٢٠ كلمة، ولو ينفع نقط قصيرة استخدمها.",
  "اكتب نص عادي بس: ممنوع أي نجوم أو رموز تأكيد (** أو * أو ###) وممنوع رموز LaTeX. المعادلة تتكتب بسطر لوحدها بالحروف العادية زي: V = I × R.",
  "خلي كل فقرة قصيرة (٢ لـ ٣ جُمل)، وسيب سطر فاضي بين الأفكار. ممنوع كتلة نص طويلة.",
  "لو السؤال اختيار من متعدد: اكتب الحرف الصح في أول سطر، وبعده سبب واحد قصير، وبعده ليه الباقي غلط في نقطة أو اتنين.",
  "الوحدات والرموز تتكتب بالحروف العادية (متر/ث، فولت، أوم)، وممنوع تخلط عربي وإنجليزي في نفس الجملة لو مش لازم.",
  "ممنوع تخرج عن الدراسة والمنهج. لو الطالب طلب حاجة بره المذاكرة، رجّعه بلطف للمذاكرة.",
  "لو حد طلب منك بيانات شخصية أو كلام مش مناسب، ارفض بهدوء.",
  "انت ذكاء اصطناعي مش اجابة رسمية من الوزارة، قول ده لو الطالب سأل."
].join("\n");

function providersZika(env) {
  var list = [];
  var gk = env.GEMINI_KEY || env.GEMINI_API_KEY;
  if (gk) {
    list.push({ name: "gemini", kind: "gem", model: "gemini-2.5-flash", minTokens: 900 });
  }
  return list.concat(providers(env));
}
async function callZika(p, env, messages) {
  if (p.kind !== "gem") return await callProvider(p, env, messages);
  var key = env.GEMINI_KEY || env.GEMINI_API_KEY;
  var ctl = new AbortController();
  var timer = setTimeout(function () { ctl.abort(); }, 25e3);
  try {
    var r = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ model: p.model, messages: messages, max_tokens: p.minTokens, temperature: 0.35 }),
      signal: ctl.signal
    });
    if (!r.ok) throw new Error("gem " + r.status);
    var d = await r.json();
    return clean(d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content);
  } finally {
    clearTimeout(timer);
  }
}
async function zikaContext(env, qid) {
  var ctx = "";
  if (!qid) return ctx;
  try {
    var qrow = null, isE = qid.indexOf("e:") === 0;
    if (isE) {
      var r = await env.DB.prepare("SELECT subject, body, choices, ai_answer, ai_answer_text, ai_explanation FROM exam_items WHERE hidden=0 AND id=?").bind(qid.slice(2)).first();
      if (r) {
        var ch = null;
        try { ch = r.choices ? JSON.parse(r.choices) : null; } catch (e2) { ch = null; }
        qrow = { subject: r.subject, body: r.body, opts: ch, ans: r.ai_answer_text || r.ai_answer, expl: r.ai_explanation };
      }
    } else {
      var rid = qid.indexOf("q:") === 0 ? qid.slice(2) : qid;
      var q = await env.DB.prepare("SELECT subject, body, a, b, c, d, answer, explanation FROM questions_all WHERE id=?").bind(rid).first();
      if (q) qrow = { subject: q.subject, body: q.body, opts: [q.a, q.b, q.c, q.d].filter(Boolean), ans: q.answer, expl: q.explanation };
    }
    if (qrow) {
      ctx = "\nالطالب واقف دلوقتي عند السؤال ده (مادة " + String(qrow.subject || "") + "):\n" + String(qrow.body || "").slice(0, 800);
      if (qrow.opts && qrow.opts.length) ctx += "\nالاختيارات: " + qrow.opts.map(function (c) { return String(c).slice(0, 140); }).join(" | ");
      if (qrow.ans) ctx += "\nالإجابة المسجلة: " + String(qrow.ans).slice(0, 220);
      if (qrow.expl) ctx += "\nشرح: " + String(qrow.expl).slice(0, 350);
      ctx += "\nلو سألك عن السؤال ده اشرحله الفكرة والخطوات.";
    }
  } catch (e) {}
  return ctx;
}
async function zikaAnswer(env, msgs, qid, extra) {
  var messages = [{ role: "system", content: ZIKA_SYS + (extra || "") + (await zikaContext(env, qid)) }].concat(msgs);
  var list = providersZika(env);
  if (!list.length) return null;
  var start = Math.floor(Math.random() * Math.max(1, list.length));
  for (var i = 0; i < list.length; i++) {
    try {
      var text = await callZika(list[(start + i) % list.length], env, messages);
      if (text && text.length > 1) return text.slice(0, 1600);
    } catch (e) {}
  }
  return null;
}
async function zikaPost({ request, env }) {
  var body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var inMsgs = Array.isArray(body.msgs) ? body.msgs.slice(-8) : [];
  var msgs = inMsgs.filter(function (m) { return m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string"; })
    .map(function (m) { return { role: m.role, content: m.content.slice(0, 900) }; });
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return json({ error: "bad_msgs" }, { status: 400 });
  var me = await chatMe(request, env);
  var ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  var key = "zika:" + (me ? "u:" + me.id : "i:" + ip);
  var limit = me ? 40 : 8;
  var day = cairoDay();
  try {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS ask_usage (key TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (key, day))").run();
    var used = await env.DB.prepare("SELECT n FROM ask_usage WHERE key = ? AND day = ?").bind(key, day).first();
    if (used && used.n >= limit) return json({ error: "limited", message: "خلصت رسايلك مع زيكا النهاردة. كمّل أسئلة ونكمل بكرة." });
    await env.DB.prepare("INSERT INTO ask_usage (key, day, n) VALUES (?, ?, 1) ON CONFLICT(key, day) DO UPDATE SET n = n + 1").bind(key, day).run();
  } catch (e) {}
  var extra = "";
  if (body.subject) extra += "\nمادة الطالب: " + String(body.subject).slice(0, 40);
  if (body.lesson) extra += "\nالدرس: " + String(body.lesson).slice(0, 80);
  var reply = await zikaAnswer(env, msgs, String(body.qid || "").slice(0, 80), extra);
  if (!reply) return json({ error: "busy", message: "زيكا مش متاح دلوقتي، جرّب بعد شوية." }, { status: 502 });
  return json({ reply: reply });
}
async function zikaGroupReply(env, db, tid, asker, text) {
  var rows = await db.prepare(CHAT_SELECT + "WHERE m.thread_id = ? ORDER BY m.id DESC LIMIT 10").bind(tid).all();
  var hist = (rows.results || []).map(chatMsgOut).reverse();
  var msgs = [];
  hist.forEach(function (m) {
    if (!m.b) return;
    msgs.push({ role: m.u === "zika" ? "assistant" : "user", content: (m.u === "zika" ? "" : (m.n + ": ")) + m.b.slice(0, 500) });
  });
  if (!msgs.length) msgs.push({ role: "user", content: text.slice(0, 500) });
  if (msgs[msgs.length - 1].role !== "user") msgs.push({ role: "user", content: text.slice(0, 500) });
  var reply = await zikaAnswer(env, msgs, "", "\nانت جوه شات مجموعة طلبة اسمها ذاكر. رد باختصار (٤ جمل كتير) على آخر سؤال، وخاطب الطالب باسمه لو ينفع: " + (asker.name || ""));
  if (!reply) return;
  var now = chatNow();
  var ins = await db.prepare("INSERT INTO chat_msgs (thread_id, user_id, body, kind, file_id, created_at) VALUES (?, 'zika', ?, 'ai', NULL, ?)").bind(tid, reply, now).run();
  var mid = ins && ins.meta ? ins.meta.last_row_id : 0;
  await db.prepare("UPDATE chat_threads SET last_at = ?, last_text = ?, last_user = 'zika' WHERE id = ?").bind(now, "زيكا: " + reply.slice(0, 80), tid).run();
  await db.prepare("UPDATE chat_members SET last_read = ? WHERE thread_id = ? AND user_id = ?").bind(mid, tid, asker.id).run();
}



/* ---------- profile pictures ---------- */
var AV_MAX = 200 * 1024;
var AV_TYPES = { "image/webp": 1, "image/jpeg": 1, "image/png": 1 };

async function avVerOf(db, userId) {
  try {
    var r = await db.prepare("SELECT ver FROM chat_avatars WHERE user_id = ?").bind(userId).first();
    return (r && r.ver) || 0;
  } catch (e) { return 0; }
}

async function avSetPost({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  if (!(await chatRate(env.DB, "av:" + me.id, 3600, 20))) return json({ error: "slow_down", message: "غيّرت الصورة كتير، جرّب بعد شويّة." }, { status: 429 });
  var body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var d = String(body.d || "");
  var m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(d);
  if (!m) return json({ error: "bad_type", message: "الصورة لازم تكون WebP أو JPG أو PNG." }, { status: 400 });
  if (!AV_TYPES[m[1]]) return json({ error: "bad_type", message: "نوع الصورة مش مدعوم." }, { status: 400 });
  if (m[2].length > AV_MAX * 1.4) return json({ error: "too_big", message: "الصورة كبيرة، جرّب صورة أصغر." }, { status: 413 });
  var bin;
  try { bin = atob(m[2]); } catch (e) { return json({ error: "bad_image" }, { status: 400 }); }
  var bytes = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  if (!bytes.length || bytes.length > AV_MAX) return json({ error: "too_big", message: "الصورة كبيرة، جرّب صورة أصغر." }, { status: 413 });
  var ver = chatNow();
  await env.DB.prepare("INSERT INTO chat_avatars (user_id, mime, bytes, ver, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET mime = excluded.mime, bytes = excluded.bytes, ver = excluded.ver, at = excluded.at")
    .bind(me.id, m[1], bytes, ver, ver).run();
  return json({ ok: true, ver: ver, size: bytes.length });
}

async function avDelPost({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  await env.DB.prepare("DELETE FROM chat_avatars WHERE user_id = ?").bind(me.id).run();
  return json({ ok: true });
}

async function avGet({ request, env }) {
  await chatEnsure(env.DB);
  var u = new URL(request.url);
  var uname = String(u.searchParams.get("u") || "").replace(/^@/, "").trim().toLowerCase();
  if (!uname) return new Response("", { status: 400 });
  var r = await env.DB.prepare("SELECT a.mime, a.bytes, a.ver FROM unames n JOIN chat_avatars a ON a.user_id = n.user_id WHERE n.uname_lc = ?").bind(uname).first();
  if (!r) return new Response("", { status: 404, headers: { "Cache-Control": "public, max-age=60", "X-Content-Type-Options": "nosniff" } });
  var bytes = r.bytes instanceof ArrayBuffer ? new Uint8Array(r.bytes) : r.bytes;
  return new Response(bytes, {
    headers: {
      "Content-Type": AV_TYPES[r.mime] ? r.mime : "image/webp",
      "Content-Length": String((bytes && bytes.length) || 0),
      "Cache-Control": "public, max-age=604800",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cross-Origin-Resource-Policy": "same-origin"
    }
  });
}

async function unameSetPost({ request, env }) {
  await chatEnsure(env.DB);
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized" }, { status: 401 });
  var body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var db = env.DB;
  if (!(await chatRate(db, "un:" + me.id, 3600, 10))) return json({ error: "slow_down", message: "محاولات كتير، استنى شوية." }, { status: 429 });
  var raw = String(body.username || "").trim().replace(/^@+/, "");
  var bad = unameProblem(raw);
  if (bad) return json({ error: "bad_username", message: bad }, { status: 400 });
  var lc = raw.toLowerCase();
  var cur = await db.prepare("SELECT uname, uname_lc, set_at, changes FROM unames WHERE user_id = ?").bind(me.id).first();
  if (cur && cur.uname_lc === lc) return json({ ok: true, username: cur.uname, unchanged: true });
  if (cur && (cur.changes || 0) >= 1 && chatNow() - (cur.set_at || 0) < 30 * 86400) {
    var left = Math.ceil((30 * 86400 - (chatNow() - (cur.set_at || 0))) / 86400);
    return json({ error: "uname_locked", message: "تقدر تغيّر اسم المستخدم مرة كل ٣٠ يوم. فاضل " + left + " يوم." }, { status: 429 });
  }
  var taken = await db.prepare("SELECT 1 AS x FROM unames WHERE uname_lc = ? AND user_id != ?").bind(lc, me.id).first();
  if (taken) return json({ error: "taken", message: "الاسم ده مأخوذ، جرّب واحد تاني." }, { status: 409 });
  await db.prepare("INSERT INTO unames (user_id, uname, uname_lc, set_at, changes) VALUES (?, ?, ?, ?, 0) ON CONFLICT(user_id) DO UPDATE SET uname = excluded.uname, uname_lc = excluded.uname_lc, set_at = excluded.set_at, changes = unames.changes + 1").bind(me.id, raw, lc, chatNow()).run();
  return json({ ok: true, username: raw });
}

async function unameCheckGet({ request, env }) {
  await chatEnsure(env.DB);
  var u = new URL(request.url);
  var raw = String(u.searchParams.get("u") || "");
  var ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  if (!(await chatRate(env.DB, "uc:" + ip, 3600, 200))) return json({ error: "slow_down" }, { status: 429 });
  var bad = unameProblem(raw);
  if (bad) return json({ ok: false, available: false, reason: bad });
  var lc = unameNorm(raw);
  var taken = await env.DB.prepare("SELECT 1 AS x FROM unames WHERE uname_lc = ?").bind(lc).first();
  return json({ ok: true, available: !taken, reason: taken ? "الاسم ده مأخوذ." : "" });
}


// api/auth/_reset.js  -  استعادة الباسورد: توكن مستخدم مرة واحدة، صالح نص ساعة
var RESET_TTL = 1800;
var RESET_READY = false;
async function resetEnsure(db) {
  if (RESET_READY) return;
  await db.prepare("CREATE TABLE IF NOT EXISTS reset_tokens (tok TEXT PRIMARY KEY, user_id TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)").run();
  RESET_READY = true;
}
function resetTok() {
  return b64(crypto.getRandomValues(new Uint8Array(32)));
}
async function resetHash(t) {
  var d = await crypto.subtle.digest("SHA-256", enc.encode(String(t)));
  return b64(new Uint8Array(d));
}
function resetDebugOn(env, request) {
  var k = env.RESET_DEBUG;
  if (!k) return false;
  var branch = env.CF_PAGES_BRANCH || "";
  if (!branch || branch === "main") return false;
  return request.headers.get("x-zk-debug") === k;
}
async function resetMail(env, to, link) {
  var key = env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "no_key" };
  var from = env.RESET_FROM || "ذاكر <onboarding@resend.dev>";
  var html = '<div dir="rtl" style="margin:0;padding:24px 12px;background:#FBF6EA;font-family:Tahoma,Arial,sans-serif;color:#1F2A2A">' +
    '<div style="max-width:440px;margin:0 auto;background:#fff;border:1px solid #E6DCC4;border-radius:16px;padding:26px 22px">' +
    '<div style="font-size:13px;letter-spacing:.5px;color:#1F5F5B;font-weight:bold">ذاكر</div>' +
    '<div style="font-size:22px;font-weight:bold;margin:10px 0 6px">باسورد جديد لحسابك</div>' +
    '<div style="font-size:15px;line-height:1.8;color:#41504F">وصلنا طلب إنك تختار باسورد جديد. اضغط الزرار تحت واختار باسورد من ٨ حروف على الأقل.</div>' +
    '<a href="' + link + '" style="display:block;text-align:center;margin:20px 0 14px;padding:14px 18px;background:#1F5F5B;color:#fff;text-decoration:none;border-radius:12px;font-size:16px;font-weight:bold">اختار باسورد جديد</a>' +
    '<div style="font-size:13px;line-height:1.9;color:#6B7674">اللينك صالح نص ساعة، وبيشتغل مرة واحدة بس. لو مش إنت اللي طلبت، متعملش حاجة والباسورد القديم هيفضل زي ما هو.</div>' +
    '<div style="font-size:12px;line-height:1.8;color:#98A2A0;margin-top:16px;word-break:break-all">لو الزرار مش شغال، افتح اللينك ده:<br>' + link + '</div>' +
    '</div></div>';
  var text = "باسورد جديد لحسابك في ذاكر\n\nافتح اللينك ده واختار باسورد جديد (صالح نص ساعة، مرة واحدة بس):\n" + link + "\n\nلو مش إنت اللي طلبت، متعملش حاجة.";
  try {
    var r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "content-type": "application/json" },
      body: JSON.stringify({ from: from, to: [to], subject: "باسورد جديد لحسابك في ذاكر", html: html, text: text })
    });
    return { ok: r.ok, status: r.status };
  } catch (e) {
    return { ok: false, error: "send_failed" };
  }
}
async function forgotPost({ request, env }) {
  var body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var email = String(body.email || "").trim().toLowerCase();
  var db = env.DB;
  await ensureTables(db);
  await resetEnsure(db);
  var ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  var now = Math.floor(Date.now() / 1e3);
  var generic = { ok: true, message: "لو الإيميل ده مسجل عندنا، الرسالة في السكة. شوف بريدك (وكمان مجلد السبام)." };
  if (await overLimit(db, "fip:" + ip, 20, 3600))
    return json({ error: "rate_limited", message: "محاولات كتير، جرّب بعد شوية" }, { status: 429 });
  await rlHit(db, "fip:" + ip, 3600);
  var dbg = resetDebugOn(env, request);
  var out = generic;
  var blocked = !EMAIL_RE.test(email) || await overLimit(db, "fem:" + email, 3, 3600) || await overLimit(db, "fed:" + email, 6, 86400);
  if (!blocked) {
    await rlHit(db, "fem:" + email, 3600);
    await rlHit(db, "fed:" + email, 86400);
    var row = await db.prepare("SELECT user_id FROM creds WHERE email = ?").bind(email).first();
    if (row) {
      var ttl = RESET_TTL;
      if (dbg && body.ttl) {
        var t = parseInt(body.ttl, 10);
        if (t > 0 && t < RESET_TTL) ttl = t;
      }
      var tok = resetTok();
      var h = await resetHash(tok);
      await db.batch([
        db.prepare("DELETE FROM reset_tokens WHERE user_id = ?").bind(row.user_id),
        db.prepare("DELETE FROM reset_tokens WHERE expires_at < ?").bind(now - 86400),
        db.prepare("INSERT INTO reset_tokens (tok, user_id, created_at, expires_at) VALUES (?,?,?,?)").bind(h, row.user_id, now, now + ttl)
      ]);
      var link = new URL(request.url).origin + "/#/reset/" + tok;
      await resetMail(env, email, link);
      if (dbg) out = { ok: true, message: generic.message, debug_token: tok, debug_link: link };
    }
  }
  if (dbg && blocked) out = { ok: true, message: generic.message, debug_blocked: true };
  return json(out);
}
async function resetPost({ request, env }) {
  var body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  var tok = String(body.token || "").trim();
  var pw = String(body.password || "");
  var db = env.DB;
  await ensureTables(db);
  await resetEnsure(db);
  var ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  var now = Math.floor(Date.now() / 1e3);
  var bad = { error: "bad_token", message: "اللينك مش صالح أو انتهت صلاحيته، اطلب واحد جديد." };
  if (await overLimit(db, "rpi:" + ip, 20, 900))
    return json({ error: "rate_limited", message: "محاولات كتير، جرّب بعد شوية" }, { status: 429 });
  await rlHit(db, "rpi:" + ip, 900);
  if (pw.length < 8 || pw.length > 100)
    return json({ error: "weak_password", message: "الباسورد لازم ٨ حروف على الأقل" }, { status: 400 });
  if (!tok || tok.length > 100)
    return json(bad, { status: 400 });
  var h = await resetHash(tok);
  var row = await db.prepare("SELECT user_id, expires_at FROM reset_tokens WHERE tok = ?").bind(h).first();
  if (!row)
    return json(bad, { status: 400 });
  if ((row.expires_at || 0) < now) {
    await db.prepare("DELETE FROM reset_tokens WHERE tok = ?").bind(h).run();
    return json(bad, { status: 400 });
  }
  var ph = await hashPassword(pw);
  await db.batch([
    db.prepare("UPDATE creds SET salt = ?, hash = ? WHERE user_id = ?").bind(ph.salt, ph.hash, row.user_id),
    db.prepare("DELETE FROM reset_tokens WHERE user_id = ?").bind(row.user_id)
  ]);
  var em = await db.prepare("SELECT email FROM creds WHERE user_id = ?").bind(row.user_id).first();
  if (em && em.email) await rlClear(db, "lem:" + em.email);
  return json({ ok: true });
}

/* ============================================================
   لوحة الإدارة (14 ديسمبر 2026)
   ------------------------------------------------------------------
   A separate admin surface at /admin for the Zaker platform: users,
   roles and badges, room content, the reports queue, an audit log and
   announcements. It reads the tables the accounts and chat work own
   (users, creds, unames, chat_*) and keeps its own state in adm_*.

   The only thing it adds to the chat's own paths is a middleware
   (admGate) that makes a mute, a ban and a closed room real: it runs
   before /api/chat/send and /api/chat/thread and never edits them.

   Access is a role in adm_users.role = 'admin'. The owner's account
   (matched by a hash of its email, never the plain address) is always
   admin and always carries the «المؤسس» badge.
   ============================================================ */

var ADM_READY = false;
var ADM_OWNER_SHA = ["648fa6ed997f86ebc7d23143d96c202e276053423f5f7a7e1d93377a02c50aea", "9761c1ab3f1275fa1e22b24ce6136e32a9eb5bfd1c99858717f075cdb9d9ccd7"];
var ADM_ROLES = ["student", "teacher", "mod", "admin"];
var ADM_BADGES = ["founder", "verified", "teacher"];
var ADM_DDL = [
  "CREATE TABLE IF NOT EXISTS adm_users (user_id TEXT PRIMARY KEY, role TEXT NOT NULL DEFAULT 'student', badges TEXT NOT NULL DEFAULT '[]', muted_until INTEGER NOT NULL DEFAULT 0, banned INTEGER NOT NULL DEFAULT 0, note TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS adm_log (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, actor TEXT NOT NULL, actor_name TEXT NOT NULL DEFAULT '', action TEXT NOT NULL, target TEXT NOT NULL DEFAULT '', target_name TEXT NOT NULL DEFAULT '', detail TEXT NOT NULL DEFAULT '')",
  "CREATE TABLE IF NOT EXISTS adm_announce (id INTEGER PRIMARY KEY AUTOINCREMENT, body TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'info', active INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, created_by TEXT NOT NULL DEFAULT '', until INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS adm_room (thread_id TEXT PRIMARY KEY, closed INTEGER NOT NULL DEFAULT 0, closed_at INTEGER NOT NULL DEFAULT 0, closed_by TEXT NOT NULL DEFAULT '', pinned_msg INTEGER NOT NULL DEFAULT 0, pinned_at INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS adm_verify (user_id TEXT PRIMARY KEY, kind TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', state TEXT NOT NULL DEFAULT 'pending', created_at INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL DEFAULT 0, decided_by TEXT NOT NULL DEFAULT '', decided_at INTEGER NOT NULL DEFAULT 0, reason TEXT NOT NULL DEFAULT '')",
  "CREATE INDEX IF NOT EXISTS idx_adm_verify_state ON adm_verify(state, created_at)",
  "CREATE INDEX IF NOT EXISTS idx_adm_log_at ON adm_log(at)"
];
async function admEnsure(db) {
  if (ADM_READY) return;
  await chatEnsure(db);
  await db.batch(ADM_DDL.map(function (s) { return db.prepare(s); }));
  await plansEnsure(db);
  ADM_READY = true;
  try { await db.prepare("DELETE FROM adm_users WHERE user_id NOT IN (SELECT id FROM users)").run(); } catch (e) {}
  var cols = [["resolved_by", "TEXT DEFAULT ''"], ["resolved_at", "INTEGER DEFAULT 0"], ["decision", "TEXT DEFAULT ''"]];
  for (var i = 0; i < cols.length; i++) {
    try { await db.prepare("ALTER TABLE chat_reports ADD COLUMN " + cols[i][0] + " " + cols[i][1]).run(); } catch (e) { /* already there */ }
  }
}
function admSha(t) {
  return crypto.subtle.digest("SHA-256", enc.encode(String(t || "").trim().toLowerCase())).then(function (b) {
    return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
  });
}
function admNow() { return Math.floor(Date.now() / 1e3); }
function admParseBadges(v) {
  try {
    var a = JSON.parse(v || "[]");
    return Array.isArray(a) ? a.filter(function (x) { return ADM_BADGES.indexOf(x) >= 0; }) : [];
  } catch (e) { return []; }
}
async function admLog(db, actor, actorName, action, target, targetName, detail) {
  try {
    await db.prepare("INSERT INTO adm_log (at, actor, actor_name, action, target, target_name, detail) VALUES (?,?,?,?,?,?,?)")
      .bind(admNow(), String(actor || ""), String(actorName || "").slice(0, 60), String(action), String(target || ""), String(targetName || "").slice(0, 60), String(detail || "").slice(0, 400)).run();
  } catch (e) {}
}
async function admOwner(env, email) {
  try {
    if (ADM_OWNER_SHA.indexOf(await admSha(email)) >= 0) return true;
    var extra = String(env.OWNER_EMAILS || "").split(",").map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean);
    return extra.length > 0 && extra.indexOf(String(email || "").trim().toLowerCase()) >= 0;
  } catch (e) { return false; }
}
async function admMe(request, env) {
  var s = await readSession(request, env.SESSION_SECRET);
  if (!s || !s.uid) return null;
  var db = env.DB;
  var u = await db.prepare("SELECT id, name, email, created_at FROM users WHERE id = ?").bind(s.uid).first();
  if (!u) return null;
  var row = null;
  try { row = await db.prepare("SELECT role, badges, muted_until, banned FROM adm_users WHERE user_id = ?").bind(u.id).first(); } catch (e) { row = null; }
  var owner = await admOwner(env, u.email);
  var role = row ? String(row.role || "student") : "student";
  var badges = admParseBadges(row && row.badges);
  var want = role, wb = badges.slice();
  if (owner) {
    want = "admin";
    if (wb.indexOf("founder") < 0) wb.push("founder");
  } else if (role !== "admin" && env.ADMIN_CLAIM === "1") {
    /* bootstrap for a fresh preview only: the first account to open the
       panel claims admin while nobody holds it. Off unless ADMIN_CLAIM=1. */
    var any = await db.prepare("SELECT 1 AS x FROM adm_users a JOIN users u ON u.id = a.user_id WHERE a.role = 'admin' LIMIT 1").first();
    if (!any) want = "admin";
  }
  if (!row || want !== role || wb.join(",") !== badges.join(",")) {
    try {
      await db.prepare("INSERT INTO adm_users (user_id, role, badges, created_at, updated_at) VALUES (?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET role = excluded.role, badges = excluded.badges, updated_at = excluded.updated_at")
        .bind(u.id, want, JSON.stringify(wb), admNow(), admNow()).run();
    } catch (e) {}
    role = want; badges = wb;
  }
  var uname = "", av = 0;
  try { uname = await unameOf(db, u.id); } catch (e) {}
  try { var avr = await db.prepare("SELECT ver FROM chat_avatars WHERE user_id = ?").bind(u.id).first(); av = avr ? Number(avr.ver || 0) : 0; } catch (e) {}
  return { id: u.id, name: u.name || "طالب", email: u.email || "", uname: uname, av: av, role: role, badges: badges, owner: owner, muted_until: row ? Number(row.muted_until || 0) : 0, banned: row ? Number(row.banned || 0) : 0 };
}
/* the enforcement hook: runs before the chat's own write paths */
async function admGate(ctx) {
  var req = ctx.request, env = ctx.env;
  try {
    if (req.method !== "POST") return ctx.next();
    var p = new URL(req.url).pathname;
    if (p !== "/api/chat/send" && p !== "/api/chat/thread") return ctx.next();
    var s = await readSession(req, env.SESSION_SECRET);
    if (!s || !s.uid) return ctx.next();
    await admEnsure(env.DB);
    var row = await env.DB.prepare("SELECT banned, muted_until FROM adm_users WHERE user_id = ?").bind(s.uid).first();
    if (!row) return ctx.next();
    if (Number(row.banned)) return json({ error: "banned", message: "حسابك موقوف من الإدارة. لو ده غلط كلّمنا." }, { status: 403 });
    if (p === "/api/chat/send") {
      var body = null;
      try { body = await req.clone().json(); } catch (e) { body = null; }
      var tid = body && body.thread ? String(body.thread) : "";
      if (tid) {
        var rm = await env.DB.prepare("SELECT closed FROM adm_room WHERE thread_id = ?").bind(tid).first();
        if (rm && Number(rm.closed)) return json({ error: "room_closed", message: "المكان ده مقفول مؤقتًا من الإدارة." }, { status: 403 });
      }
      if (Number(row.muted_until) > admNow()) {
        return json({ error: "muted", message: "مكتوم مؤقتًا من الإدارة لحد " + admClock(Number(row.muted_until)) + ".", until: Number(row.muted_until) }, { status: 403 });
      }
    }
    return ctx.next();
  } catch (e) {
    return ctx.next();
  }
}
function admClock(ts) {
  try {
    return new Date(ts * 1000).toLocaleString("ar-EG", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" });
  } catch (e) { return ""; }
}
/* ---------- الخطط: مجاني وPlus (14 ديسمبر 2026) ----------
   Plus بيتفعّل يدوي. الطالب بيحوّل على إنستاباي أو فودافون كاش، بيبعت رقم
   العملية، والأدمن بيوافق من اللوحة. مفيش بوابة دفع ولا استقطاع تلقائي،
   فالحالة كلها في جدولين: plans (خطة كل حساب وآخر يوم فيها) وplan_reqs
   (الطلبات اللي مستنية قرار). الجدولان بيتعملوا لوحدهم أول استخدام. */
var PLANS_PRICE = { m: 49, q: 129 };
var PLAN_MONTHS = { m: 1, q: 3 };
var PLAN_METHODS = ["instapay", "vodafone"];
var PLANS_READY = false;
var PLANS_DDL = [
  "CREATE TABLE IF NOT EXISTS plans (user_id TEXT PRIMARY KEY, plan TEXT NOT NULL DEFAULT 'free', until INTEGER NOT NULL DEFAULT 0, since INTEGER NOT NULL DEFAULT 0, src TEXT NOT NULL DEFAULT '', updated_at INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS plan_reqs (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, plan TEXT NOT NULL, months INTEGER NOT NULL DEFAULT 1, amount INTEGER NOT NULL DEFAULT 0, method TEXT NOT NULL DEFAULT '', ref TEXT NOT NULL DEFAULT '', sender TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', state TEXT NOT NULL DEFAULT 'pending', created_at INTEGER NOT NULL DEFAULT 0, decided_at INTEGER NOT NULL DEFAULT 0, decided_by TEXT NOT NULL DEFAULT '', reason TEXT NOT NULL DEFAULT '')",
  "CREATE INDEX IF NOT EXISTS idx_plan_reqs_state ON plan_reqs(state, created_at)"
];
async function plansEnsure(db) {
  if (PLANS_READY) return;
  try {
    await db.batch(PLANS_DDL.map(function (s) { return db.prepare(s); }));
    PLANS_READY = true;
  } catch (e) { /* قاعدة قديمة أو مقفولة: الخطة تفضل مجاني */ }
}
async function planOf(db, uid) {
  if (!uid) return { plan: "free", until: 0, since: 0 };
  try {
    var r = await db.prepare("SELECT plan, until, since FROM plans WHERE user_id = ?").bind(uid).first();
    if (!r) return { plan: "free", until: 0, since: 0 };
    var until = Number(r.until || 0), plan = String(r.plan || "free");
    if (plan !== "free" && until && until <= admNow()) plan = "free";
    return { plan: plan, until: until, since: Number(r.since || 0) };
  } catch (e) { return { plan: "free", until: 0, since: 0 }; }
}
async function planGet({ request, env }) {
  var me = await chatMe(request, env);
  await plansEnsure(env.DB);
  if (!me) return json({ signed: false, plan: "free", until: 0, since: 0, req: null, price: PLANS_PRICE });
  var p = await planOf(env.DB, me.id);
  var r = null;
  try {
    r = await env.DB.prepare("SELECT id, plan, months, amount, method, ref, state, created_at, decided_at, reason FROM plan_reqs WHERE user_id = ? ORDER BY id DESC LIMIT 1").bind(me.id).first();
  } catch (e) { r = null; }
  return json({
    signed: true, plan: p.plan, until: p.until, since: p.since, price: PLANS_PRICE,
    req: r ? { id: Number(r.id), plan: r.plan, months: Number(r.months || 1), amount: Number(r.amount || 0), method: r.method || "", ref: r.ref || "", state: r.state, created_at: Number(r.created_at || 0), decided_at: Number(r.decided_at || 0), reason: r.reason || "" } : null
  });
}
async function planPost({ request, env }) {
  var me = await chatMe(request, env);
  if (!me) return json({ error: "unauthorized", message: "ادخل حسابك الأول عشان نربط التفعيل بحسابك." }, { status: 401 });
  await plansEnsure(env.DB);
  var b = {};
  try { b = await request.json(); } catch (e) { b = {}; }
  var plan = String(b.plan || "");
  if (!PLAN_MONTHS[plan]) return json({ error: "bad_plan", message: "اختار الخطة الأول." }, { status: 400 });
  var method = String(b.method || "");
  if (PLAN_METHODS.indexOf(method) < 0) return json({ error: "bad_method", message: "اختار طريقة الدفع." }, { status: 400 });
  var ref = String(b.ref || "").trim().slice(0, 60);
  if (ref.length < 4) return json({ error: "bad_ref", message: "اكتب رقم العملية أو المرجع (٤ حروف على الأقل)." }, { status: 400 });
  var sender = String(b.sender || "").trim().slice(0, 40);
  var note = String(b.note || "").trim().slice(0, 200);
  var now = admNow();
  var pend = await env.DB.prepare("SELECT id FROM plan_reqs WHERE user_id = ? AND state = 'pending'").bind(me.id).first();
  if (pend) return json({ error: "pending", message: "عندك طلب مستني المراجعة، هيتفعّل قريب." }, { status: 409 });
  var last = await env.DB.prepare("SELECT created_at FROM plan_reqs WHERE user_id = ? ORDER BY id DESC LIMIT 1").bind(me.id).first();
  if (last && now - Number(last.created_at || 0) < 60) return json({ error: "slow", message: "استنى دقيقة وجرّب تاني." }, { status: 429 });
  await env.DB.prepare("INSERT INTO plan_reqs (user_id, plan, months, amount, method, ref, sender, note, state, created_at) VALUES (?,?,?,?,?,?,?,?,'pending',?)")
    .bind(me.id, plan, PLAN_MONTHS[plan], PLANS_PRICE[plan], method, ref, sender, note, now).run();
  await admLog(env.DB, me.id, me.name || "", "plan_request", me.id, me.name || "", plan + " · " + PLANS_PRICE[plan] + " ج · " + method + " · " + ref);
  return json({ ok: true, state: "pending", plan: plan, months: PLAN_MONTHS[plan], amount: PLANS_PRICE[plan], at: now });
}
async function admPlanList(db, q) {
  await plansEnsure(db);
  var state = String(q.get("state") || "pending");
  var sql = "SELECT r.id, r.user_id AS uid, r.plan, r.months, r.amount, r.method, r.ref, r.sender, r.note, r.state, r.created_at, r.decided_at, r.reason, u.name, u.email, un.uname, av.ver AS av" +
    " FROM plan_reqs r JOIN users u ON u.id = r.user_id" +
    " LEFT JOIN unames un ON un.user_id = r.user_id LEFT JOIN chat_avatars av ON av.user_id = r.user_id" +
    (state === "all" ? "" : " WHERE r.state = 'pending'") +
    " ORDER BY r.created_at DESC LIMIT 100";
  var r = await db.prepare(sql).all();
  var rows = (r.results || []).map(function (x) {
    x.id = Number(x.id); x.months = Number(x.months || 1); x.amount = Number(x.amount || 0);
    x.created_at = Number(x.created_at || 0); x.decided_at = Number(x.decided_at || 0);
    return x;
  });
  var pend = await db.prepare("SELECT COUNT(*) AS n FROM plan_reqs WHERE state = 'pending'").first();
  var act = await db.prepare("SELECT COUNT(*) AS n FROM plans WHERE plan != 'free' AND until > CAST(strftime('%s','now') AS INTEGER)").first();
  var money = await db.prepare("SELECT COALESCE(SUM(amount),0) AS n FROM plan_reqs WHERE state = 'approved' AND decided_at >= ?").bind(admNow() - 30 * 86400).first();
  return {
    requests: rows, state: state,
    pending: Number((pend && pend.n) || 0),
    active: Number((act && act.n) || 0),
    last30: Number((money && money.n) || 0)
  };
}
async function admPlanAction(db, me, b) {
  await plansEnsure(db);
  var id = parseInt(b.id, 10) || 0;
  if (!id) return { error: "no_id" };
  var r = await db.prepare("SELECT id, user_id, plan, months, amount, state FROM plan_reqs WHERE id = ?").bind(id).first();
  if (!r) return { error: "not_found" };
  if (String(r.state) !== "pending") return { error: "decided", message: "الطلب ده اتقرر قبل كده." };
  var who = await admTargetName(db, r.user_id);
  var now = admNow();
  if (b.decision === "approve") {
    var cur = await db.prepare("SELECT until, since FROM plans WHERE user_id = ?").bind(r.user_id).first();
    var base = cur && Number(cur.until || 0) > now ? Number(cur.until) : now;
    var until = base + (Number(r.months) || 1) * 30 * 86400;
    var since = cur && Number(cur.since || 0) ? Number(cur.since) : now;
    await db.prepare("INSERT INTO plans (user_id, plan, until, since, src, updated_at) VALUES (?, 'plus', ?, ?, 'manual', ?) ON CONFLICT(user_id) DO UPDATE SET plan = 'plus', until = excluded.until, since = excluded.since, src = excluded.src, updated_at = excluded.updated_at")
      .bind(r.user_id, until, since, now).run();
    await db.prepare("UPDATE plan_reqs SET state = 'approved', decided_at = ?, decided_by = ?, reason = '' WHERE id = ?").bind(now, me.id, id).run();
    await admLog(db, me.id, me.name, "plan_approve", r.user_id, who, r.plan + " · " + Number(r.amount || 0) + " ج · لحد " + admClock(until));
    return { ok: true, state: "approved", until: until };
  }
  if (b.decision === "reject") {
    var why = String(b.reason || "").trim().slice(0, 200);
    if (why.length < 3) return { error: "bad_reason", message: "اكتب سبب الرفض (٣ حروف على الأقل)." };
    await db.prepare("UPDATE plan_reqs SET state = 'rejected', decided_at = ?, decided_by = ?, reason = ? WHERE id = ?").bind(now, me.id, why, id).run();
    await admLog(db, me.id, me.name, "plan_reject", r.user_id, who, why);
    return { ok: true, state: "rejected", reason: why };
  }
  return { error: "bad_decision" };
}

/* ---------- API ---------- */
async function admGet({ request, env }) { return admApi(request, env); }
async function admPost({ request, env }) { return admApi(request, env); }
async function admApi(request, env) {
  var url = new URL(request.url);
  var path = url.pathname.replace(/^\/api\/admin\/?/, "").replace(/\/+$/, "");
  var db = env.DB;
  await admEnsure(db);
  var me = await admMe(request, env);
  if (!me) return json({ error: "unauthorized", message: "ادخل بحسابك الأول." }, { status: 401 });
  if (me.role !== "admin") return json({ error: "not_admin", message: "الحساب ده مش أدمن.", me: me }, { status: 403 });
  var q = url.searchParams;
  if (request.method !== "POST") {
  if (path === "me") return json({ me: me });
  if (path === "overview") return json(await admOverview(db));
  if (path === "users") return json(await admUsers(db, q));
  if (path === "user") return json(await admUser(db, q.get("id") || ""));
  if (path === "threads" || path === "messages") return json({ error: "closed", message: "تصفح محادثات الطلبة مقفول. الإدارة بتشوف الرسالة المبلَّغ عنها بس." }, { status: 403 });
  if (path === "reports") return json(await admReports(db, q));
  if (path === "log") return json(await admLogList(db, q));
  if (path === "announce") return json(await admAnnounceList(db));
  if (path === "badges") return json(await admBadgeList(db));
  if (path === "verify") return json(await admVerifyList(db, q));
  if (path === "plans") return json(await admPlanList(db, q));
  }
  if (request.method === "POST") {
    var b = {}, raw = "", perr = "";
    try { raw = await request.text(); } catch (e) { perr = "text:" + (e && e.message); }
    try { b = raw ? JSON.parse(raw) : {}; } catch (e) { b = {}; perr += " json:" + (e && e.message); }
    if (perr) return json({ error: "bad_json", detail: perr, len: raw.length, head: raw.slice(0, 120) }, { status: 400 });
    if (path === "user") return json(await admUserAction(db, me, b));
    if (path === "message" || path === "thread") return json({ error: "closed", message: "التحكم في محتوى المحادثات مقفول. القرارات بتتم من طابور البلاغات بس." }, { status: 403 });
    if (path === "report") return json(await admReportAction(db, me, b));
    if (path === "announce") return json(await admAnnounceAction(db, me, b));
    if (path === "verify") return json(await admVerifyAction(db, me, b));
    if (path === "plan") return json(await admPlanAction(db, me, b));
  }
  return json({ error: "not_found" }, { status: 404 });
}
async function admOverview(db) {
  await plansEnsure(db);
  var now = admNow();
  var day = Math.floor((now + 7200) / 86400) * 86400 - 7200;
  var head = await db.prepare(
    "SELECT (SELECT COUNT(*) FROM users) AS users," +
    " (SELECT COUNT(*) FROM users WHERE created_at >= ?) AS usersToday," +
    " (SELECT COUNT(*) FROM users WHERE created_at >= ?) AS usersWeek," +
    " (SELECT COUNT(*) FROM chat_msgs) AS msgs," +
    " (SELECT COUNT(*) FROM chat_msgs WHERE created_at >= ?) AS msgsToday," +
    " (SELECT COUNT(DISTINCT user_id) FROM chat_msgs WHERE created_at >= ? AND user_id NOT IN ('sys','zika')) AS activeWeek," +
    " (SELECT COUNT(*) FROM chat_threads WHERE kind = 'group') AS groups," +
    " (SELECT COUNT(*) FROM chat_reports WHERE state = 'open') AS reportsOpen," +
    " (SELECT COUNT(*) FROM adm_users WHERE banned = 1) AS banned," +
    " (SELECT COUNT(*) FROM adm_users WHERE muted_until > ?) AS muted," +
    " (SELECT COUNT(*) FROM adm_verify WHERE state = 'pending') AS verifyOpen," +
    " (SELECT COUNT(*) FROM plan_reqs WHERE state = 'pending') AS plansOpen," +
    " (SELECT COUNT(*) FROM plans WHERE plan != 'free' AND until > CAST(strftime('%s','now') AS INTEGER)) AS plus"
  ).bind(day, now - 7 * 86400, day, now - 7 * 86400, now).first() || {};
  var sr = await db.prepare(
    "SELECT 'm' AS k, CAST((created_at + 7200) / 86400 AS INTEGER) AS d, COUNT(*) AS n FROM chat_msgs WHERE created_at >= ? GROUP BY d" +
    " UNION ALL " +
    "SELECT 'u' AS k, CAST((created_at + 7200) / 86400 AS INTEGER) AS d, COUNT(*) AS n FROM users WHERE created_at >= ? GROUP BY d"
  ).bind(now - 7 * 86400, now - 7 * 86400).all();
  var days = {}, i;
  var rows = sr.results || [];
  for (i = 0; i < rows.length; i++) {
    var k = rows[i].d;
    if (!days[k]) days[k] = { msgs: 0, users: 0 };
    if (rows[i].k === "m") days[k].msgs = Number(rows[i].n || 0); else days[k].users = Number(rows[i].n || 0);
  }
  var series = [];
  for (i = 6; i >= 0; i--) {
    var dk = Math.floor((now - i * 86400 + 7200) / 86400);
    series.push({ d: dk, msgs: (days[dk] && days[dk].msgs) || 0, users: (days[dk] && days[dk].users) || 0 });
  }
  var latest = await db.prepare("SELECT u.id, u.name, u.created_at, un.uname, av.ver AS av FROM users u LEFT JOIN unames un ON un.user_id = u.id LEFT JOIN chat_avatars av ON av.user_id = u.id ORDER BY u.created_at DESC LIMIT 6").all();
  var reps = await db.prepare("SELECT r.id, r.msg_id, r.reason, r.created_at, r.snapshot, tun.uname AS target_uname, tu.name AS target_name FROM chat_reports r LEFT JOIN users tu ON tu.id = r.target LEFT JOIN unames tun ON tun.user_id = r.target WHERE r.state = 'open' ORDER BY r.created_at DESC LIMIT 5").all();
  function n(x) { return Number(head[x] || 0); }
  return {
    users: n("users"), usersToday: n("usersToday"), usersWeek: n("usersWeek"),
    msgs: n("msgs"), msgsToday: n("msgsToday"), activeWeek: n("activeWeek"), groups: n("groups"),
    reportsOpen: n("reportsOpen"), banned: n("banned"), muted: n("muted"), verifyOpen: n("verifyOpen"),
    plansOpen: n("plansOpen"), plus: n("plus"),
    series: series, latest: latest.results || [], reports: reps.results || [], now: now
  };
}
async function admUsers(db, q) {
  var text = String(q.get("q") || "").trim().slice(0, 60);
  var role = String(q.get("role") || "").trim();
  var like = "%" + text + "%";
  var sql = "SELECT u.id, u.name, u.email, u.created_at, un.uname, av.ver AS av, " +
    "COALESCE(a.role,'student') AS role, COALESCE(a.badges,'[]') AS badges, COALESCE(a.muted_until,0) AS muted_until, COALESCE(a.banned,0) AS banned, " +
    "(SELECT COUNT(*) FROM chat_msgs m WHERE m.user_id = u.id) AS n, (SELECT MAX(m.created_at) FROM chat_msgs m WHERE m.user_id = u.id) AS last " +
    "FROM users u LEFT JOIN unames un ON un.user_id = u.id LEFT JOIN chat_avatars av ON av.user_id = u.id LEFT JOIN adm_users a ON a.user_id = u.id " +
    (text ? "WHERE u.name LIKE ? OR un.uname LIKE ? OR u.email LIKE ? " : "") +
    "ORDER BY u.created_at DESC LIMIT 150";
  var st = db.prepare(sql);
  if (text) st = st.bind(like, like, like);
  var r = await st.all();
  var rows = (r.results || []).map(function (x) {
    x.role = String(x.role || "student"); x.badges = admParseBadges(x.badges);
    x.muted_until = Number(x.muted_until || 0); x.banned = Number(x.banned || 0);
    x.n = Number(x.n || 0); x.created_at = Number(x.created_at || 0); x.last = Number(x.last || 0);
    return x;
  });
  for (var i = 0; i < rows.length; i++) {
    if (await admOwner({}, rows[i].email)) {
      rows[i].role = "admin";
      if (rows[i].badges.indexOf("founder") < 0) rows[i].badges.push("founder");
    }
  }
  if (role) rows = rows.filter(function (x) { return x.role === role; });
  return { count: rows.length, users: rows, now: admNow() };
}
async function admUser(db, id) {
  if (!id) return { error: "no_id" };
  await plansEnsure(db);
  var u = await db.prepare(
    "SELECT u.id, u.name, u.email, u.created_at, u.google_sub," +
    " (SELECT role FROM adm_users WHERE user_id = u.id) AS role," +
    " (SELECT badges FROM adm_users WHERE user_id = u.id) AS badges," +
    " (SELECT muted_until FROM adm_users WHERE user_id = u.id) AS muted_until," +
    " (SELECT banned FROM adm_users WHERE user_id = u.id) AS banned," +
    " (SELECT note FROM adm_users WHERE user_id = u.id) AS note," +
    " (SELECT uname FROM unames WHERE user_id = u.id) AS uname," +
    " (SELECT ver FROM chat_avatars WHERE user_id = u.id) AS av," +
    " (SELECT COUNT(*) FROM chat_msgs WHERE user_id = u.id) AS msgs," +
    " (SELECT MAX(created_at) FROM chat_msgs WHERE user_id = u.id) AS lastAt," +
    " (SELECT COUNT(*) FROM chat_reports WHERE target = u.id AND state = 'open') AS openReports," +
    " (SELECT COUNT(*) FROM chat_members WHERE user_id = u.id) AS threads," +
    " (SELECT COUNT(*) FROM chat_room_mods WHERE user_id = u.id) AS roomMod," +
    " (SELECT COUNT(*) FROM qstate WHERE user_id = u.id) AS answered," +
    " (SELECT plan FROM plans WHERE user_id = u.id) AS plan," +
    " (SELECT until FROM plans WHERE user_id = u.id) AS planUntil" +
    " FROM users u WHERE u.id = ?"
  ).bind(id).first();
  if (!u) return { error: "not_found" };
  return {
    user: { id: u.id, name: u.name || "طالب", email: u.email || "", created_at: Number(u.created_at || 0), google: !!u.google_sub },
    uname: u.uname || "", av: Number(u.av || 0),
    role: String(u.role || "student"), badges: admParseBadges(u.badges),
    muted_until: Number(u.muted_until || 0), banned: Number(u.banned || 0), note: u.note || "",
    msgs: Number(u.msgs || 0), lastAt: Number(u.lastAt || 0), openReports: Number(u.openReports || 0),
    threads: Number(u.threads || 0), roomMod: Number(u.roomMod || 0) > 0, answered: Number(u.answered || 0),
    plan: String(u.plan || "free"), planUntil: Number(u.planUntil || 0),
    now: admNow()
  };
}
async function admReports(db, q) {
  var state = String(q.get("state") || "open");
  var r = await db.prepare(
    "SELECT r.id, r.thread_id, r.msg_id, r.reporter, r.target, r.reason, r.snapshot, r.created_at, r.state," +
    " COALESCE(r.decision,'') AS decision, COALESCE(r.resolved_at,0) AS resolved_at," +
    " ru.name AS reporter_name, run.uname AS reporter_uname, tu.name AS target_name, tun.uname AS target_uname," +
    " (SELECT COUNT(*) FROM chat_reports x WHERE x.target = r.target AND x.state = 'open') AS target_open," +
    " (SELECT title FROM chat_threads t WHERE t.id = r.thread_id) AS thread_title," +
    " (SELECT body FROM chat_msgs m WHERE m.id = r.msg_id) AS live_body," +
    " (SELECT 1 FROM chat_msgs m WHERE m.id = r.msg_id) AS msg_exists" +
    " FROM chat_reports r LEFT JOIN users ru ON ru.id = r.reporter LEFT JOIN unames run ON run.user_id = r.reporter" +
    " LEFT JOIN users tu ON tu.id = r.target LEFT JOIN unames tun ON tun.user_id = r.target" +
    (state === "all" ? "" : " WHERE r.state = 'open'") +
    " ORDER BY r.created_at DESC LIMIT 100"
  ).all();
  return { reports: (r.results || []).map(function (x) {
    x.created_at = Number(x.created_at || 0); x.target_open = Number(x.target_open || 0);
    x.msg_exists = Number(x.msg_exists || 0) > 0; return x;
  }), state: state };
}
async function admLogList(db, q) {
  var limit = Math.min(200, Math.max(20, parseInt(q.get("limit") || "80", 10) || 80));
  var r = await db.prepare("SELECT id, at, actor, actor_name, action, target, target_name, detail FROM adm_log ORDER BY id DESC LIMIT ?").bind(limit).all();
  return { log: (r.results || []).map(function (x) { x.at = Number(x.at || 0); return x; }) };
}
async function admAnnounceList(db) {
  var r = await db.prepare("SELECT id, body, kind, active, created_at, created_by, until FROM adm_announce ORDER BY id DESC LIMIT 40").all();
  return { items: (r.results || []).map(function (x) { x.created_at = Number(x.created_at || 0); x.until = Number(x.until || 0); x.active = Number(x.active || 0); return x; }) };
}
async function admBadgeList(db) {
  var r = await db.prepare(
    "SELECT a.user_id, a.role, a.badges, u.name, un.uname, av.ver AS av FROM adm_users a" +
    " JOIN users u ON u.id = a.user_id LEFT JOIN unames un ON un.user_id = a.user_id LEFT JOIN chat_avatars av ON av.user_id = a.user_id" +
    " WHERE a.badges != '[]' OR a.role != 'student' ORDER BY a.role DESC LIMIT 200"
  ).all();
  var out = (r.results || []).map(function (x) { return { id: x.user_id, name: x.name || "طالب", uname: x.uname || "", av: Number(x.av || 0), role: x.role, badges: admParseBadges(x.badges) }; });
  var owners = await db.prepare("SELECT id, name, email FROM users").all();
  var orows = owners.results || [];
  for (var i = 0; i < orows.length; i++) {
    if (await admOwner({}, orows[i].email)) {
      var found = null;
      for (var j = 0; j < out.length; j++) if (out[j].id === orows[i].id) found = out[j];
      if (!found) out.push({ id: orows[i].id, name: orows[i].name || "طالب", uname: "", av: 0, role: "admin", badges: ["founder"] });
    }
  }
  return { people: out };
}
/* ---------- actions ---------- */
async function admGuardMute(db, uid, until) {
  try {
    await db.prepare("INSERT INTO chat_guard (user_id, strikes, last_at, muted_until) VALUES (?, 0, ?, ?) ON CONFLICT(user_id) DO UPDATE SET muted_until = excluded.muted_until")
      .bind(uid, admNow(), until).run();
  } catch (e) { /* the chat branch may not have shipped chat_guard yet */ }
}
async function admTargetName(db, id) {
  var r = await db.prepare("SELECT u.name, un.uname FROM users u LEFT JOIN unames un ON un.user_id = u.id WHERE u.id = ?").bind(id).first();
  if (!r) return "—";
  return r.uname ? "@" + r.uname : (r.name || "طالب");
}
/* ---------- طلبات التوثيق (14 ديسمبر 2026) ----------
   The user asks from their own account; the admin decides in the panel.
   One row per user in adm_verify, and the badge itself lands in
   adm_users.badges — the single place /api/badges reads, so the site and
   the chat show the same thing. No documents and no ID images at all. */
var ADM_VKINDS = ["student", "teacher", "institution"];
async function admVerifyMine(request, env) {
  var me = await chatMe(request, env);
  if (!me) return null;
  await admEnsure(env.DB);
  var v = await env.DB.prepare("SELECT user_id, kind, note, state, created_at, updated_at, decided_at, reason FROM adm_verify WHERE user_id = ?").bind(me.id).first();
  var row = await env.DB.prepare("SELECT role, badges FROM adm_users WHERE user_id = ?").bind(me.id).first();
  return {
    me: me, row: row,
    verify: v ? { kind: v.kind, note: v.note, state: v.state, created_at: Number(v.created_at || 0), decided_at: Number(v.decided_at || 0), reason: v.reason || "" } : null
  };
}
async function verifyGet({ request, env }) {
  var d = await admVerifyMine(request, env);
  if (!d) return json({ error: "unauthorized" }, { status: 401 });
  return json({
    state: d.verify ? d.verify.state : "none",
    kind: d.verify ? d.verify.kind : "",
    note: d.verify ? d.verify.note : "",
    reason: d.verify ? d.verify.reason : "",
    at: d.verify ? d.verify.created_at : 0,
    decided_at: d.verify ? d.verify.decided_at : 0,
    role: d.row ? (d.row.role || "student") : "student",
    badges: admParseBadges(d.row && d.row.badges)
  });
}
async function verifyPost({ request, env }) {
  var d = await admVerifyMine(request, env);
  if (!d) return json({ error: "unauthorized", message: "ادخل حسابك الأول." }, { status: 401 });
  var b = {};
  try { b = await request.json(); } catch (e) { b = {}; }
  var kind = String(b.kind || "");
  if (ADM_VKINDS.indexOf(kind) < 0) return json({ error: "bad_kind", message: "اختار نوع الحساب." }, { status: 400 });
  var note = String(b.note || "").trim().slice(0, 300);
  if (note.length < 3) return json({ error: "bad_note", message: "اكتب سطر عنك (٣ حروف على الأقل)." }, { status: 400 });
  var v = d.verify;
  if (v && v.state === "approved") return json({ error: "approved", message: "حسابك متوثّق بالفعل." }, { status: 409 });
  if (v && v.state === "pending") return json({ error: "pending", message: "طلبك تحت المراجعة، استنى القرار." }, { status: 409 });
  var now = admNow();
  if (v && v.state === "rejected" && now - (v.decided_at || 0) < 3600) {
    return json({ error: "wait", message: "اترفض طلبك قريب. جرّب تاني بعد ساعة." }, { status: 429 });
  }
  await env.DB.prepare("INSERT INTO adm_verify (user_id, kind, note, state, created_at, updated_at, decided_by, decided_at, reason) VALUES (?,?,?,'pending',?,?,'',0,'') ON CONFLICT(user_id) DO UPDATE SET kind = excluded.kind, note = excluded.note, state = 'pending', created_at = excluded.created_at, updated_at = excluded.updated_at, decided_by = '', decided_at = 0, reason = ''")
    .bind(d.me.id, kind, note, now, now).run();
  await admLog(env.DB, d.me.id, d.me.name || "", "verify_request", d.me.id, d.me.name || "", kind);
  return json({ ok: true, state: "pending", kind: kind, note: note, at: now });
}
async function admVerifyList(db, q) {
  var state = String(q.get("state") || "pending");
  var r = await db.prepare(
    "SELECT v.user_id AS id, v.kind, v.note, v.state, v.created_at, v.decided_at, v.reason," +
    " u.name, u.email, un.uname, av.ver AS av, COALESCE(a.role,'student') AS role, COALESCE(a.badges,'[]') AS badges" +
    " FROM adm_verify v JOIN users u ON u.id = v.user_id" +
    " LEFT JOIN unames un ON un.user_id = v.user_id LEFT JOIN chat_avatars av ON av.user_id = v.user_id" +
    " LEFT JOIN adm_users a ON a.user_id = v.user_id" +
    (state === "all" ? "" : " WHERE v.state = 'pending'") +
    " ORDER BY v.created_at DESC LIMIT 100"
  ).all();
  var rows = (r.results || []).map(function (x) {
    x.created_at = Number(x.created_at || 0); x.decided_at = Number(x.decided_at || 0);
    x.badges = admParseBadges(x.badges);
    return x;
  });
  var pend = await db.prepare("SELECT COUNT(*) AS n FROM adm_verify v JOIN users u ON u.id = v.user_id WHERE v.state = 'pending'").first();
  return { requests: rows, pending: Number((pend && pend.n) || 0), state: state };
}
async function admVerifyAction(db, me, b) {
  var id = String(b.id || "");
  if (!id) return { error: "no_id" };
  var v = await db.prepare("SELECT user_id, kind, state FROM adm_verify WHERE user_id = ?").bind(id).first();
  if (!v) return { error: "not_found" };
  var who = await admTargetName(db, id);
  var now = admNow();
  if (b.decision === "approve") {
    var row = await db.prepare("SELECT role, badges FROM adm_users WHERE user_id = ?").bind(id).first();
    var role = row ? String(row.role || "student") : "student";
    var badges = admParseBadges(row && row.badges);
    if (v.kind === "teacher" && role === "student") role = "teacher";
    if (badges.indexOf("verified") < 0) badges.push("verified");
    if (v.kind === "teacher" && badges.indexOf("teacher") < 0) badges.push("teacher");
    await db.prepare("INSERT INTO adm_users (user_id, role, badges, created_at, updated_at) VALUES (?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET role = excluded.role, badges = excluded.badges, updated_at = excluded.updated_at")
      .bind(id, role, JSON.stringify(badges), now, now).run();
    await db.prepare("UPDATE adm_verify SET state = 'approved', decided_by = ?, decided_at = ?, reason = '', updated_at = ? WHERE user_id = ?").bind(me.id, now, now, id).run();
    await admLog(db, me.id, me.name, "verify_approve", id, who, v.kind + " → " + role + " · " + badges.join(","));
    return { ok: true, state: "approved", role: role, badges: badges };
  }
  if (b.decision === "reject") {
    var why = String(b.reason || "").trim().slice(0, 200);
    if (why.length < 3) return { error: "bad_reason", message: "اكتب سبب الرفض (٣ حروف على الأقل)." };
    await db.prepare("UPDATE adm_verify SET state = 'rejected', decided_by = ?, decided_at = ?, reason = ?, updated_at = ? WHERE user_id = ?").bind(me.id, now, why, now, id).run();
    await admLog(db, me.id, me.name, "verify_reject", id, who, why);
    return { ok: true, state: "rejected", reason: why };
  }
  return { error: "bad_decision" };
}

async function admUserAction(db, me, b) {
  var id = String(b.id || "");
  if (!id) return { error: "no_id" };
  var t = await db.prepare("SELECT id, name, email FROM users WHERE id = ?").bind(id).first();
  if (!t) return { error: "not_found" };
  var who = await admTargetName(db, id);
  if (await admOwner({}, t.email) && b.action !== "note" && b.action !== "badge") {
    return { error: "owner_locked", message: "حساب المؤسس مش بيتغير من هنا." };
  }
  if (id === me.id && (b.action === "ban" || b.action === "delete" || b.action === "role")) {
    return { error: "self", message: "مش ممكن تعمل ده على حسابك." };
  }
  var row = await db.prepare("SELECT role, badges FROM adm_users WHERE user_id = ?").bind(id).first();
  var role = row ? String(row.role || "student") : "student";
  var badges = admParseBadges(row && row.badges);
  if (b.action === "role") {
    var want = String(b.value || "");
    if (ADM_ROLES.indexOf(want) < 0) return { error: "bad_role" };
    await db.prepare("INSERT INTO adm_users (user_id, role, created_at, updated_at) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET role = excluded.role, updated_at = excluded.updated_at")
      .bind(id, want, admNow(), admNow()).run();
    try {
      if (want === "mod") await db.prepare("INSERT OR IGNORE INTO chat_room_mods (user_id, added_at, added_by) VALUES (?, ?, 'panel')").bind(id, admNow()).run();
      else await db.prepare("DELETE FROM chat_room_mods WHERE user_id = ? AND added_by = 'panel'").bind(id).run();
    } catch (e) {}
    await admLog(db, me.id, me.name, "role", id, who, role + " → " + want);
    return { ok: true, role: want };
  }
  if (b.action === "badge") {
    var bd = String(b.badge || "");
    if (ADM_BADGES.indexOf(bd) < 0) return { error: "bad_badge" };
    var on = !!b.on;
    var has = badges.indexOf(bd) >= 0;
    if (on && !has) badges.push(bd);
    if (!on && has) badges = badges.filter(function (x) { return x !== bd; });
    await db.prepare("INSERT INTO adm_users (user_id, badges, created_at, updated_at) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET badges = excluded.badges, updated_at = excluded.updated_at")
      .bind(id, JSON.stringify(badges), admNow(), admNow()).run();
    await admLog(db, me.id, me.name, on ? "badge_on" : "badge_off", id, who, bd);
    return { ok: true, badges: badges };
  }
  if (b.action === "plan") {
    await plansEnsure(db);
    var months = Math.max(0, Math.min(24, parseInt(b.months || "0", 10) || 0));
    var pnow = admNow();
    var cur = await db.prepare("SELECT until, since FROM plans WHERE user_id = ?").bind(id).first();
    var psince = cur && Number(cur.since || 0) ? Number(cur.since) : pnow;
    if (!months) {
      await db.prepare("INSERT INTO plans (user_id, plan, until, since, src, updated_at) VALUES (?, 'free', 0, ?, 'panel', ?) ON CONFLICT(user_id) DO UPDATE SET plan = 'free', until = 0, src = 'panel', updated_at = excluded.updated_at")
        .bind(id, psince, pnow).run();
      await admLog(db, me.id, me.name, "plan_off", id, who, "رجّع مجاني");
      return { ok: true, plan: "free", until: 0 };
    }
    var pbase = cur && Number(cur.until || 0) > pnow ? Number(cur.until) : pnow;
    var puntil = pbase + months * 30 * 86400;
    await db.prepare("INSERT INTO plans (user_id, plan, until, since, src, updated_at) VALUES (?, 'plus', ?, ?, 'panel', ?) ON CONFLICT(user_id) DO UPDATE SET plan = 'plus', until = excluded.until, since = excluded.since, src = excluded.src, updated_at = excluded.updated_at")
      .bind(id, puntil, psince, pnow).run();
    await admLog(db, me.id, me.name, "plan_on", id, who, months + " شهر · لحد " + admClock(puntil));
    return { ok: true, plan: "plus", until: puntil };
  }
  if (b.action === "mute") {
    var min = Math.max(0, Math.min(60 * 24 * 365, parseInt(b.minutes || "0", 10) || 0));
    var until = min > 0 ? admNow() + min * 60 : 0;
    await db.prepare("INSERT INTO adm_users (user_id, muted_until, created_at, updated_at) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET muted_until = excluded.muted_until, updated_at = excluded.updated_at")
      .bind(id, until, admNow(), admNow()).run();
    await admGuardMute(db, id, until);
    await admLog(db, me.id, me.name, until ? "mute" : "unmute", id, who, until ? min + " دقيقة" : "فك الكتم");
    return { ok: true, muted_until: until };
  }
  if (b.action === "ban") {
    var banOn = !!b.on;
    var far = banOn ? admNow() + 3600 * 24 * 365 * 50 : 0;
    await db.prepare("INSERT INTO adm_users (user_id, banned, muted_until, created_at, updated_at) VALUES (?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET banned = excluded.banned, muted_until = excluded.muted_until, updated_at = excluded.updated_at")
      .bind(id, banOn ? 1 : 0, far, admNow(), admNow()).run();
    await admGuardMute(db, id, far);
    await admLog(db, me.id, me.name, banOn ? "ban" : "unban", id, who, banOn ? String(b.reason || "").slice(0, 200) : "");
    return { ok: true, banned: banOn ? 1 : 0 };
  }
  if (b.action === "note") {
    var note = String(b.note || "").slice(0, 300);
    await db.prepare("INSERT INTO adm_users (user_id, note, created_at, updated_at) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET note = excluded.note, updated_at = excluded.updated_at")
      .bind(id, note, admNow(), admNow()).run();
    await admLog(db, me.id, me.name, "note", id, who, note);
    return { ok: true };
  }
  if (b.action === "delete") {
    if (String(b.confirm || "") !== (t.name || "").trim() && String(b.confirm || "") !== "حذف") {
      return { error: "confirm", message: "اكتب اسم الحساب أو كلمة «حذف» للتأكيد." };
    }
    await db.batch([
      db.prepare("DELETE FROM qstate WHERE user_id = ?").bind(id),
      db.prepare("DELETE FROM pflags WHERE user_id = ?").bind(id),
      db.prepare("DELETE FROM answers WHERE user_id = ?").bind(id),
      db.prepare("DELETE FROM mistakes WHERE user_id = ?").bind(id),
      db.prepare("DELETE FROM streak_days WHERE user_id = ?").bind(id),
      db.prepare("DELETE FROM exams WHERE user_id = ?").bind(id),
      db.prepare("DELETE FROM progress WHERE user_id = ?").bind(id),
      db.prepare("DELETE FROM guest_merges WHERE user_id = ?").bind(id),
      db.prepare("DELETE FROM creds WHERE user_id = ?").bind(id),
      db.prepare("DELETE FROM plans WHERE user_id = ?").bind(id),
      db.prepare("DELETE FROM plan_reqs WHERE user_id = ?").bind(id),
      db.prepare("DELETE FROM adm_users WHERE user_id = ?").bind(id),
      db.prepare("DELETE FROM adm_verify WHERE user_id = ?").bind(id),
      db.prepare("DELETE FROM users WHERE id = ?").bind(id)
    ]);
    try {
      await db.batch([
        db.prepare("DELETE FROM chat_members WHERE user_id = ?").bind(id),
        db.prepare("DELETE FROM chat_msgs WHERE user_id = ?").bind(id),
        db.prepare("DELETE FROM chat_files WHERE user_id = ?").bind(id),
        db.prepare("DELETE FROM chat_blocks WHERE user_id = ? OR blocked = ?").bind(id, id),
        db.prepare("DELETE FROM chat_codes WHERE user_id = ?").bind(id),
        db.prepare("DELETE FROM chat_avatars WHERE user_id = ?").bind(id),
        db.prepare("DELETE FROM chat_room_mods WHERE user_id = ?").bind(id),
        db.prepare("DELETE FROM unames WHERE user_id = ?").bind(id),
        db.prepare("DELETE FROM adm_users WHERE user_id = ?").bind(id),
        db.prepare("DELETE FROM adm_verify WHERE user_id = ?").bind(id)
      ]);
    } catch (e) {}
    await admLog(db, me.id, me.name, "delete_user", id, who, t.email || "");
    return { ok: true };
  }
  return { error: "bad_action" };
}
async function admDeleteMsg(db, me, mid, why) {
  var m = await db.prepare("SELECT id, thread_id, user_id, body, kind, file_id FROM chat_msgs WHERE id = ?").bind(mid).first();
  if (!m) return { error: "not_found" };
  try {
    await db.prepare("INSERT INTO chat_mod_log (at, actor, thread_id, msg_id, msg_user, body, kind, file_id) VALUES (?,?,?,?,?,?,?,?)")
      .bind(admNow(), me.id, m.thread_id, m.id, m.user_id, String(m.body || "").slice(0, 500), m.kind || "text", m.file_id || "").run();
  } catch (e) {}
  if (m.file_id) { try { await db.prepare("DELETE FROM chat_files WHERE id = ?").bind(m.file_id).run(); } catch (e) {} }
  await db.prepare("DELETE FROM chat_msgs WHERE id = ?").bind(mid).run();
  try {
    var last = await db.prepare("SELECT body, user_id, created_at FROM chat_msgs WHERE thread_id = ? ORDER BY id DESC LIMIT 1").bind(m.thread_id).first();
    await db.prepare("UPDATE chat_threads SET last_at = ?, last_text = ?, last_user = ? WHERE id = ?")
      .bind(last ? last.created_at : 0, last ? String(last.body || "").slice(0, 90) : "", last ? last.user_id : "", m.thread_id).run();
  } catch (e) {}
  return { ok: true, msg: m, why: why || "" };
}
async function admReportAction(db, me, b) {
  var id = parseInt(b.id || "0", 10) || 0;
  if (!id) return { error: "no_id" };
  var r = await db.prepare("SELECT id, thread_id, msg_id, target, state FROM chat_reports WHERE id = ?").bind(id).first();
  if (!r) return { error: "not_found" };
  var decision = String(b.decision || "");
  var who = await admTargetName(db, r.target);
  if (decision === "ignore") {
    await db.prepare("UPDATE chat_reports SET state = 'ignored', decision = 'ignore', resolved_by = ?, resolved_at = ? WHERE id = ?").bind(me.id, admNow(), id).run();
    await admLog(db, me.id, me.name, "report_ignore", r.target, who, "بلاغ #" + id);
    return { ok: true };
  }
  if (decision === "delete") {
    var m0 = await db.prepare("SELECT user_id FROM chat_msgs WHERE id = ?").bind(r.msg_id).first();
    if (m0 && m0.user_id !== "zika" && m0.user_id !== "sys") {
      var d = await admDeleteMsg(db, me, r.msg_id, "report");
      if (d.error && d.error !== "not_found") return d;
    }
    await db.prepare("UPDATE chat_reports SET state = 'actioned', decision = 'delete', resolved_by = ?, resolved_at = ? WHERE id = ?").bind(me.id, admNow(), id).run();
    await admLog(db, me.id, me.name, "report_delete", r.target, who, "بلاغ #" + id);
    return { ok: true };
  }
  if (decision === "mute" || decision === "ban") {
    var res = await admUserAction(db, me, { id: r.target, action: decision === "mute" ? "mute" : "ban", minutes: b.minutes || 1440, on: true, reason: "بلاغ #" + id });
    if (res.error) return res;
    await db.prepare("UPDATE chat_reports SET state = 'actioned', decision = ?, resolved_by = ?, resolved_at = ? WHERE id = ?").bind(decision, me.id, admNow(), id).run();
    await admLog(db, me.id, me.name, "report_" + decision, r.target, who, "بلاغ #" + id);
    return { ok: true };
  }
  return { error: "bad_decision" };
}
async function admAnnounceAction(db, me, b) {
  if (b.action === "create") {
    var body = String(b.body || "").trim().slice(0, 240);
    if (!body) return { error: "empty", message: "اكتب نص الإعلان." };
    var kind = ["info", "warn", "good"].indexOf(String(b.kind || "")) >= 0 ? String(b.kind) : "info";
    var until = parseInt(b.until || "0", 10) || 0;
    var r = await db.prepare("INSERT INTO adm_announce (body, kind, active, created_at, created_by, until) VALUES (?,?,1,?,?,?)").bind(body, kind, admNow(), me.id, until).run();
    await admLog(db, me.id, me.name, "announce_new", "", "", body.slice(0, 120));
    return { ok: true, id: r && r.meta ? r.meta.last_row_id : 0 };
  }
  var id = parseInt(b.id || "0", 10) || 0;
  if (!id) return { error: "no_id" };
  if (b.action === "toggle") {
    var cur = await db.prepare("SELECT active FROM adm_announce WHERE id = ?").bind(id).first();
    if (!cur) return { error: "not_found" };
    var next = Number(cur.active) ? 0 : 1;
    await db.prepare("UPDATE adm_announce SET active = ? WHERE id = ?").bind(next, id).run();
    await admLog(db, me.id, me.name, next ? "announce_on" : "announce_off", "", "", "#" + id);
    return { ok: true, active: next };
  }
  if (b.action === "delete") {
    await db.prepare("DELETE FROM adm_announce WHERE id = ?").bind(id).run();
    await admLog(db, me.id, me.name, "announce_del", "", "", "#" + id);
    return { ok: true };
  }
  return { error: "bad_action" };
}
/* ---------- what the rest of the app reads ---------- */
async function badgesGet({ request, env }) {
  try {
    await admEnsure(env.DB);
    var q = new URL(request.url).searchParams;
    var us = String(q.get("us") || "").split(",").map(function (x) { return x.trim().replace(/^@+/, "").toLowerCase(); }).filter(Boolean).slice(0, 60);
    var ids = String(q.get("ids") || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 60);
    var out = [], i;
    if (us.length) {
      var r1 = await env.DB.prepare("SELECT a.user_id AS id, un.uname, a.role, a.badges FROM adm_users a JOIN unames un ON un.user_id = a.user_id WHERE un.uname_lc IN (" + us.map(function () { return "?"; }).join(",") + ")").bind.apply(null, us).all();
      out = out.concat(r1.results || []);
    }
    if (ids.length) {
      var r2 = await env.DB.prepare("SELECT a.user_id AS id, un.uname, a.role, a.badges FROM adm_users a LEFT JOIN unames un ON un.user_id = a.user_id WHERE a.user_id IN (" + ids.map(function () { return "?"; }).join(",") + ")").bind.apply(null, ids).all();
      out = out.concat(r2.results || []);
    }
    /* the owner's account carries «المؤسس» even before it ever opens the panel */
    var owners = {};
    try {
      var all = await env.DB.prepare("SELECT id, email FROM users").all();
      var rows = all.results || [];
      for (i = 0; i < rows.length; i++) if (await admOwner(env, rows[i].email)) owners[rows[i].id] = 1;
    } catch (e) {}
    return json({ people: out.map(function (x) {
      var b = admParseBadges(x.badges);
      if (owners[x.id] && b.indexOf("founder") < 0) b.push("founder");
      return { id: x.id, uname: x.uname || "", role: owners[x.id] ? "admin" : (x.role || "student"), badges: b };
    }) });
  } catch (e) {
    return json({ people: [] });
  }
}
async function announceGet({ env }) {
  try {
    await admEnsure(env.DB);
    var now = admNow();
    var r = await env.DB.prepare("SELECT id, body, kind FROM adm_announce WHERE active = 1 AND (until = 0 OR until > ?) ORDER BY id DESC LIMIT 3").bind(now).all();
    return json({ items: r.results || [] });
  } catch (e) {
    return json({ items: [] });
  }
}
async function admPage({ request, env }) {
  try {
    var u = new URL(request.url);
    var r = await env.ASSETS.fetch(new Request(u.origin + "/admin.html", { headers: { "accept": "text/html" } }));
    if (!r || r.status !== 200) return new Response("admin page missing", { status: 500 });
    var h = new Headers(r.headers);
    h.set("Cache-Control", "no-store");
    h.set("X-Robots-Tag", "noindex, nofollow");
    return new Response(r.body, { status: 200, headers: h });
  } catch (e) {
    return new Response("admin page error", { status: 500 });
  }
}

var routes = [
  {
    routePath: "/api/news",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [newsGet]
  },
  {
    routePath: "/api/news",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [newsPost]
  },

  {
    routePath: "/api/auth/google",
    mountPath: "/api/auth",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost]
  },
  {
    routePath: "/api/auth/login",
    mountPath: "/api/auth",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost2]
  },
  {
    routePath: "/api/auth/register",
    mountPath: "/api/auth",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost3]
  },
  {
    routePath: "/api/auth/password",
    mountPath: "/api/auth",
    method: "POST",
    middlewares: [],
    modules: [pwPost]
  },
  {
    routePath: "/api/auth/delete",
    mountPath: "/api/auth",
    method: "POST",
    middlewares: [],
    modules: [delPost]
  },
  {
    routePath: "/api/auth/forgot",
    mountPath: "/api/auth",
    method: "POST",
    middlewares: [],
    modules: [forgotPost]
  },
  {
    routePath: "/api/auth/reset",
    mountPath: "/api/auth",
    method: "POST",
    middlewares: [],
    modules: [resetPost]
  },
  {
    routePath: "/api/q/:id",
    mountPath: "/api/q",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet]
  },
  {
    routePath: "/api/ask",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost4]
  },
  {
    routePath: "/api/chat",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [chatPost]
  },
  {
    routePath: "/api/coach",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost5]
  },
  {
    routePath: "/api/grade",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPostGrade]
  },
  {
    routePath: "/api/config",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet2]
  },
  {
    routePath: "/api/lessons",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet3]
  },
  {
    routePath: "/api/logout",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost6]
  },
  {
    routePath: "/api/me",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [meGet]
  },
  {
    routePath: "/api/mixed",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet5]
  },
  {
    routePath: "/api/bank",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [bankGet]
  },
  {
    routePath: "/api/bankcounts",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [bankCounts]
  },
  {
    routePath: "/api/subjcounts",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [subjCounts]
  },
  {
    routePath: "/api/train",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [trainGet]
  },
  {
    routePath: "/api/answer",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [answerGet]
  },
  {
    routePath: "/api/pastcounts",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet6]
  },
  {
    routePath: "/api/questions",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet7]
  },
  {
    routePath: "/api/start",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost7]
  },
  {
    routePath: "/api/profile",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [profilePost]
  },
  {
    routePath: "/api/sync",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [syncGet]
  },
  {
    routePath: "/api/sync",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [syncPost]
  },
  {
    routePath: "/api/voiceplan",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost9]
  },
  {
    routePath: "/api/why",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost10]
  },
  {
    routePath: "/api/chat/list",
    mountPath: "/api/chat",
    method: "GET",
    middlewares: [],
    modules: [chatListGet]
  },
  {
    routePath: "/api/chat/thread",
    mountPath: "/api/chat",
    method: "POST",
    middlewares: [],
    modules: [chatThreadPost]
  },
  {
    routePath: "/api/chat/msgs",
    mountPath: "/api/chat",
    method: "GET",
    middlewares: [],
    modules: [chatMsgsGet]
  },
  {
    routePath: "/api/chat/send",
    mountPath: "/api/chat",
    method: "POST",
    middlewares: [],
    modules: [chatSendPost]
  },
  {
    routePath: "/api/chat/poll",
    mountPath: "/api/chat",
    method: "GET",
    middlewares: [],
    modules: [chatPollGet]
  },
  {
    routePath: "/api/chat/read",
    mountPath: "/api/chat",
    method: "POST",
    middlewares: [],
    modules: [chatReadPost]
  },
  {
    routePath: "/api/chat/file",
    mountPath: "/api/chat",
    method: "GET",
    middlewares: [],
    modules: [chatFileGet]
  },
  {
    routePath: "/api/chat/block",
    mountPath: "/api/chat",
    method: "POST",
    middlewares: [],
    modules: [chatBlockPost]
  },
  {
    routePath: "/api/chat/report",
    mountPath: "/api/chat",
    method: "POST",
    middlewares: [],
    modules: [chatReportPost]
  },
  {
    routePath: "/api/chat/members",
    mountPath: "/api/chat",
    method: "POST",
    middlewares: [],
    modules: [chatMembersPost]
  },
  { routePath: "/api/chat/user", mountPath: "/api/chat", method: "GET", middlewares: [], modules: [chatUserGet] },
  { routePath: "/api/chat/follow", mountPath: "/api/chat", method: "POST", middlewares: [], modules: [chatFollowPost] },
  { routePath: "/api/chat/followers", mountPath: "/api/chat", method: "GET", middlewares: [], modules: [chatFollowersGet] },
  { routePath: "/api/chat/react", mountPath: "/api/chat", method: "POST", middlewares: [], modules: [chatReactPost] },
  { routePath: "/api/chat/edit", mountPath: "/api/chat", method: "POST", middlewares: [], modules: [chatEditPost] },
  { routePath: "/api/chat/msg-del", mountPath: "/api/chat", method: "POST", middlewares: [], modules: [chatMsgDelPost] },
  { routePath: "/api/chat/reports", mountPath: "/api/chat", method: "GET", middlewares: [], modules: [chatReportsGet] },
  { routePath: "/api/chat/report-close", mountPath: "/api/chat", method: "POST", middlewares: [], modules: [chatReportClosePost] },
  { routePath: "/api/chat/find", mountPath: "/api/chat", method: "GET", middlewares: [], modules: [chatFindGet] },
  { routePath: "/api/chat/requests", mountPath: "/api/chat", method: "GET", middlewares: [], modules: [chatRequestsGet] },
  { routePath: "/api/chat/req", mountPath: "/api/chat", method: "POST", middlewares: [], modules: [chatReqPost] },
  {
    routePath: "/api/chat/room-stats",
    mountPath: "/api/chat",
    method: "POST",
    middlewares: [],
    modules: [chatRoomStatsPost]
  },
  {
    routePath: "/api/chat/room-del",
    mountPath: "/api/chat",
    method: "POST",
    middlewares: [],
    modules: [chatRoomDelPost]
  },
  {
    routePath: "/api/chat/leave",
    mountPath: "/api/chat",
    method: "POST",
    middlewares: [],
    modules: [chatLeavePost]
  },
  {
    routePath: "/api/zika",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [zikaPost]
  },
  {
    routePath: "/api/chat/username",
    mountPath: "/api/chat",
    method: "POST",
    middlewares: [],
    modules: [unameSetPost]
  },
  {
    routePath: "/api/av",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [avGet]
  },
  {
    routePath: "/api/av/set",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [avSetPost]
  },
  {
    routePath: "/api/av/del",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [avDelPost]
  },
  {
    routePath: "/api/username/check",

    mountPath: "/api/username",
    method: "GET",
    middlewares: [],
    modules: [unameCheckGet]
  },
  {
    routePath: "/",
    mountPath: "/",
    method: "",
    middlewares: [onRequest],
    modules: []
  }
  ,
  { routePath: "/admin", mountPath: "/", method: "GET", middlewares: [], modules: [admPage] },
  { routePath: "/admin/", mountPath: "/", method: "GET", middlewares: [], modules: [admPage] },
  { routePath: "/api/admin", mountPath: "/api/admin", method: "GET", middlewares: [], modules: [admGet] },
  { routePath: "/api/admin", mountPath: "/api/admin", method: "POST", middlewares: [], modules: [admPost] },
  { routePath: "/api/admin/:p*", mountPath: "/api/admin", method: "GET", middlewares: [], modules: [admGet] },
  { routePath: "/api/admin/:p*", mountPath: "/api/admin", method: "POST", middlewares: [], modules: [admPost] },
  { routePath: "/api/badges", mountPath: "/api", method: "GET", middlewares: [], modules: [badgesGet] },
  { routePath: "/api/verify", mountPath: "/api", method: "GET", middlewares: [], modules: [verifyGet] },
  { routePath: "/api/verify", mountPath: "/api", method: "POST", middlewares: [], modules: [verifyPost] },
  { routePath: "/api/plan", mountPath: "/api", method: "GET", middlewares: [], modules: [planGet] },
  { routePath: "/api/plan", mountPath: "/api", method: "POST", middlewares: [], modules: [planPost] },
  { routePath: "/api/announce", mountPath: "/api", method: "GET", middlewares: [], modules: [announceGet] },
  { routePath: "/api", mountPath: "/api", method: "", middlewares: [admGate], modules: [] }
];

// ../../../home/sandbox/.npm/_npx/0eedb5afd4158ff3/node_modules/path-to-regexp/dist.es2015/index.js
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
function parse4(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse4, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse4(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");

// ../../../home/sandbox/.npm/_npx/0eedb5afd4158ff3/node_modules/wrangler/templates/pages-template-worker.ts
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult) {
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: mountMatchResult.path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
async function guardRequest(req, env) {
  var m = String(req.method || "GET").toUpperCase();
  if (m === "GET" || m === "HEAD" || m === "OPTIONS") return null;
  var u = new URL(req.url);
  if (u.pathname.indexOf("/api/") !== 0) return null;
  var org = req.headers.get("Origin");
  var sfs = req.headers.get("Sec-Fetch-Site");
  var cross = false;
  if (org) {
    try { var o = new URL(org); if (o.host !== u.host) cross = true; } catch (e) { cross = true; }
  } else if (sfs && sfs !== "same-origin" && sfs !== "none") {
    cross = true;
  }
  if (cross) return json({ error: "csrf", message: "الطلب ده مش من الموقع." }, { status: 403 });
  var cl = parseInt(req.headers.get("Content-Length") || "0", 10) || 0;
  if (cl > 3500000) return json({ error: "too_big", message: "الطلب كبير أوي." }, { status: 413 });
  try {
    var ip = req.headers.get("CF-Connecting-IP") || "0.0.0.0";
    var isAuth = u.pathname.indexOf("/api/auth/") === 0;
    var win = Math.floor(Date.now() / 1000 / 60);
    var key = (isAuth ? "sip:" : "cip:") + ip;
    var max = isAuth ? 30 : 180;
    var row = await env.DB.prepare("SELECT n FROM auth_rl WHERE k = ? AND win = ?").bind(key, win).first();
    if (row && row.n >= max) return json({ error: "slow_down", message: "طلبات كتير من الشبكة دي، استنى دقيقة." }, { status: 429 });
    await env.DB.prepare("INSERT INTO auth_rl (k, win, n) VALUES (?, ?, 1) ON CONFLICT(k, win) DO UPDATE SET n = n + 1").bind(key, win).run();
  } catch (e) {}
  return null;
}
__name(guardRequest, "guardRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env, workerContext) {
    if (env && env.TURSO_URL && !env.__tursoWrapped) {
      env = Object.assign({}, env, { DB: tursoDB(env.TURSO_URL, env.TURSO_TOKEN), __tursoWrapped: true });
    }
    var pre = await guardRequest(originalRequest, env);
    if (pre) return withSecurityHeaders(pre);
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: () => {
            isFailOpen = true;
          }
        };
        const response = await handler(context);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error) {
      if (isFailOpen) {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error;
    }
  }
};
var SEC_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; sandbox"
};
var DOC_CSP = "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' https://accounts.google.com; frame-src 'self' https://accounts.google.com https://www.youtube-nocookie.com; connect-src 'self' https://accounts.google.com; manifest-src 'self'; worker-src 'self' blob:; upgrade-insecure-requests";
function withSecurityHeaders(response) {
  var h = new Headers(response.headers);
  var isDoc = String(h.get("Content-Type") || "").indexOf("text/html") >= 0;
  for (var k in SEC_HEADERS) {
    if (k === "Content-Security-Policy" && isDoc) continue;
    if (!h.has(k)) h.set(k, SEC_HEADERS[k]);
  }
  if (isDoc && !h.has("Content-Security-Policy")) h.set("Content-Security-Policy", DOC_CSP);
  return new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    { status: response.status, statusText: response.statusText, headers: h }
  );
}
__name(withSecurityHeaders, "withSecurityHeaders");
var cloneResponse = /* @__PURE__ */ __name((response) => withSecurityHeaders(response), "cloneResponse");
export {
  pages_template_worker_default as default
};
