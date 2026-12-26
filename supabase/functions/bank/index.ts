// @ts-nocheck
// Livre: Bankverbindung über Enable Banking (nur lesen). Supabase Edge Function "bank".
// "Verify JWT" ausschalten: Die Funktion prüft die Anmeldung selbst. Nur die Rückkehr von der Bank
// (go: "cb") geht ohne Anmeldung, dort zählt der einmalige, zufällige Wert "state" (1 Stunde gültig).
// Jede Person hinterlegt ihren eigenen Enable-Banking-Schlüssel. Er liegt verschlüsselt in fixum_bank
// und wird nie zurückgegeben. Umsätze werden nur durchgereicht, hier nicht gespeichert.
const env = (k) => Deno.env.get(k) || "";
const EB = env("LIVRE_EB_URL") || "https://api.enablebanking.com";
const BACK = env("LIVRE_BACK") || "https://livre-app.github.io/";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const te = new TextEncoder(), DAY = 864e5;
const b64 = (u) => { let s = ""; for (const c of new Uint8Array(u)) s += String.fromCharCode(c); return btoa(s); };
const b64u = (u) => b64(u).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const day = (t) => new Date(t).toISOString().slice(0, 10);
class Err extends Error { constructor(code) { super(code); this.code = code; } }

function svc() {
  const k = env("SUPABASE_SERVICE_ROLE_KEY"); if (k) return k;
  try { const o = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}"); return o.default || Object.values(o)[0] || ""; } catch { return ""; }
}
async function db(method, query, body, prefer = "return=representation") {
  const k = svc(), h = { apikey: k, "Content-Type": "application/json", Prefer: prefer };
  if (k.startsWith("eyJ")) h.Authorization = "Bearer " + k;
  const r = await fetch(env("SUPABASE_URL") + "/rest/v1/fixum_bank" + query, { method, headers: h, body: body && JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) { console.error("db", r.status, t.slice(0, 200)); throw new Err(/PGRST205|42P01|fixum_bank/.test(t) ? "nosql" : "server"); }
  return t ? JSON.parse(t) : [];
}
const row = async (uid) => (await db("GET", "?select=*&user_id=eq." + uid))[0];
const put = (uid, v) => db("POST", "?on_conflict=user_id", { user_id: uid, ...v, updated_at: new Date().toISOString() }, "resolution=merge-duplicates,return=minimal");

async function user(req) {
  const a = req.headers.get("authorization") || "";
  if (!/^Bearer .+/.test(a)) return null;
  const r = await fetch(env("SUPABASE_URL") + "/auth/v1/user", { headers: { Authorization: a, apikey: req.headers.get("apikey") || env("SUPABASE_ANON_KEY") } });
  if (!r.ok) { await r.body?.cancel(); return null; }
  const id = (await r.json()).id;
  return /^[0-9a-f-]{36}$/i.test(id || "") ? id : null;
}

/* Schlüssel verschlüsselt ablegen (AES-GCM, abgeleitet aus dem geheimen Server-Schlüssel, je Person anders) */
async function aes(uid) {
  const k = await crypto.subtle.importKey("raw", te.encode(svc()), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: te.encode(uid), info: te.encode("livre-bank-1") }, k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function enc(uid, s) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return b64(iv) + "." + b64(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aes(uid), te.encode(s)));
}
async function dec(uid, s) {
  try { const [i, c] = s.split("."); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb(i) }, await aes(uid), unb(c))); }
  catch { throw new Err("badkey"); }
}
/* PEM lesen; das ältere Format "RSA PRIVATE KEY" wird in PKCS#8 eingepackt */
function der(pem) {
  const m = /-----BEGIN (RSA )?PRIVATE KEY-----([A-Za-z0-9+/=\s]+)-----END (?:RSA )?PRIVATE KEY-----/.exec(pem);
  if (!m) throw new Err("badkey");
  let d; try { d = unb(m[2].replace(/\s/g, "")); } catch { throw new Err("badkey"); }
  if (!m[1]) return d;
  const len = (n) => n < 128 ? [n] : n < 256 ? [129, n] : [130, n >> 8, n & 255];
  const tlv = (t, b) => [t, ...len(b.length), ...b];
  return new Uint8Array(tlv(48, [2, 1, 0, 48, 13, 6, 9, 42, 134, 72, 134, 247, 13, 1, 1, 1, 5, 0, ...tlv(4, [...d])]));
}
async function jwt(app, pem) {
  let k; try { k = await crypto.subtle.importKey("pkcs8", der(pem), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]); } catch { throw new Err("badkey"); }
  const now = Math.floor(Date.now() / 1000), p = (o) => b64u(te.encode(JSON.stringify(o)));
  const s = p({ typ: "JWT", alg: "RS256", kid: app }) + "." + p({ iss: "enablebanking.com", aud: "api.enablebanking.com", iat: now, exp: now + 900 });
  return s + "." + b64u(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", k, te.encode(s)));
}
async function eb(tok, method, path, body, psu = {}) {
  let r;
  try { r = await fetch(EB + path, { method, headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json", Accept: "application/json", ...psu }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(45000) }); }
  catch { throw new Err("unreachable"); }
  const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch { /* leer */ }
  if (r.ok) return j;
  const c = String(j.error || j.code || "");
  console.error("eb", method, path.split("/")[1], r.status, c); // nie Inhalte oder Schlüssel protokollieren
  if (c === "PSU_HEADER_NOT_PROVIDED" && Object.keys(psu).length) return eb(tok, method, path, body);
  if (r.status === 429) throw new Err("limit");
  if (/EXPIRED_SESSION|CLOSED_SESSION|REVOKED_SESSION|SESSION_DOES_NOT_EXIST|ASPSP_PSU_ACTION_REQUIRED/.test(c)) throw new Err("expired");
  if (c === "NO_ACCOUNTS_ADDED") throw new Err("nolink");
  if (c === "REDIRECT_URI_NOT_ALLOWED") throw new Err("redirect");
  if (path === "/application" && (r.status === 401 || r.status === 403 || r.status === 404)) throw new Err("badkey");
  if (/^ASPSP_/.test(c)) throw new Err("bank");
  const e = new Err("api"); e.status = r.status; throw e;
}
/* Diese Angaben sagen der Bank, dass du gerade selbst in der App bist */
function psuOf(req) {
  const h = (k) => req.headers.get(k), o = {}, ip = (h("x-forwarded-for") || "").split(",")[0].trim();
  if (!ip) return o;
  o["Psu-Ip-Address"] = ip; o["Psu-User-Agent"] = h("user-agent") || "Mozilla/5.0"; o["Psu-Referer"] = BACK;
  o["Psu-Accept"] = "application/json"; o["Psu-Accept-Charset"] = "utf-8"; o["Psu-Accept-Encoding"] = "gzip"; o["Psu-Accept-Language"] = h("accept-language") || "de-DE";
  return o;
}
const clean = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
function norm(x) {
  if (x.status && x.status !== "BOOK") return null;
  const cur = x.transaction_amount?.currency, v = Math.abs(parseFloat(x.transaction_amount?.amount)), d = x.booking_date || x.value_date || x.transaction_date;
  if (!v || cur && cur !== "EUR" || !/^\d{4}-\d\d-\d\d/.test(d || "")) return null;
  const minus = x.credit_debit_indicator === "DBIT", p = clean((x.remittance_information || []).join(" "), 400);
  const n = clean((minus ? x.creditor : x.debtor)?.name, 100) || clean(x.bank_transaction_code?.description, 60) || p.slice(0, 40) || "Ohne Namen";
  return { d: d.slice(0, 10), n, a: Math.round((minus ? -v : v) * 100) / 100, ...(p ? { p } : {}) };
}
async function all(tok, uid, q, psu) {
  const out = []; let c = "";
  for (let i = 0; i < 60; i++) {
    const r = await eb(tok, "GET", `/accounts/${uid}/transactions?${new URLSearchParams({ ...q, transaction_status: "BOOK", ...(c ? { continuation_key: c } : {}) })}`, null, psu);
    out.push(...(r.transactions || [])); c = r.continuation_key; if (!c) return out;
  }
  throw new Err("bank"); // nie eine halbe Liste liefern
}
const BT = ["CLBD", "ITBD", "PRCD", "XPCD", "CLAV", "ITAV"];
async function balance(tok, uid, psu) {
  const l = ((await eb(tok, "GET", `/accounts/${uid}/balances`, null, psu)).balances || []).filter((b) => b.balance_amount?.currency === "EUR");
  const b = BT.map((t) => l.find((x) => x.balance_type === t)).find(Boolean) || l[0], v = parseFloat(b?.balance_amount?.amount);
  return isNaN(v) ? null : { b: Math.round(v * 100) / 100, d: (b.reference_date || day(Date.now())).slice(0, 10) };
}
const info = (r) => ({ key: !!r?.key_enc, bank: r?.sess ? r.bank : "", sid: r?.sess ? r.sid : "", until: r?.sess ? r.valid_until : null, accounts: r?.sess ? (r.accounts || []).map((a) => a.k.slice(1)) : [] });

async function handle(req) {
  const q = await req.json().catch(() => ({})), go = q.go;
  if (go === "cb") {
    if (!/^[\w-]{30,80}$/.test(q.state || "") || !q.code) throw new Err("state");
    const r = (await db("GET", "?select=*&state=eq." + q.state))[0];
    if (!r || Date.now() - Date.parse(r.state_at) > 36e5) throw new Err("state");
    const me = await user(req); if (me && me !== r.user_id) throw new Err("other");
    // state sofort verbrauchen, damit er nur einmal gilt
    if (!(await db("PATCH", `?user_id=eq.${r.user_id}&state=eq.${q.state}`, { state: null })).length) throw new Err("state");
    const tok = await jwt(r.app, await dec(r.user_id, r.key_enc)), s = await eb(tok, "POST", "/sessions", { code: String(q.code).slice(0, 2000) });
    const acc = (s.accounts || []).filter((a) => a.uid && (!a.currency || a.currency === "EUR" || a.currency === "XXX")).map((a) => {
      const no = String(a.account_id?.iban || a.account_id?.other?.identification || "").replace(/\s/g, "");
      return { uid: a.uid, k: "k" + (no.slice(-4) || a.uid.slice(0, 4)) };
    });
    if (!acc.length) { await eb(tok, "DELETE", "/sessions/" + s.session_id).catch(() => {}); throw new Err("nolink"); }
    if (r.sess) await eb(tok, "DELETE", "/sessions/" + r.sess).catch(() => {});
    await put(r.user_id, { sess: s.session_id, sid: crypto.randomUUID().slice(0, 8), accounts: acc, valid_until: s.access?.valid_until || null, bank: clean(s.aspsp?.name, 100) || r.bank });
    return { ok: 1, n: acc.length };
  }
  const uid = await user(req); if (!uid) return json({ error: "login" }, 401);
  const r = await row(uid);
  if (go === "status") return info(r);
  if (go === "key") {
    const app = String(q.app || "").toLowerCase(), pem = String(q.pem || "").slice(0, 20000);
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(app)) throw new Err("badapp");
    const a = await eb(await jwt(app, pem), "GET", "/application");
    if (a.environment && !/^prod/i.test(a.environment)) throw new Err("sandbox");
    if (a.redirect_urls && !a.redirect_urls.includes(BACK)) throw new Err("redirect");
    if (a.active === false) throw new Err("inactive");
    await put(uid, { app, key_enc: await enc(uid, pem), state: null, sess: null, sid: null, accounts: [], valid_until: null });
    return info({ key_enc: 1 });
  }
  if (go === "off") {
    if (r?.sess && r.key_enc) await jwt(r.app, await dec(uid, r.key_enc)).then((t) => eb(t, "DELETE", "/sessions/" + r.sess)).catch(() => {});
    if (q.all) await db("DELETE", "?user_id=eq." + uid, null, "return=minimal");
    else if (r) await put(uid, { sess: null, sid: null, state: null, accounts: [], valid_until: null });
    return { ok: 1, key: !q.all && !!r?.key_enc };
  }
  if (!r?.key_enc) throw new Err("nokey");
  const tok = await jwt(r.app, await dec(uid, r.key_enc)), psu = psuOf(req);
  const banks = async () => (await eb(tok, "GET", "/aspsps?country=DE&psu_type=personal")).aspsps || [];
  if (go === "banks") return { banks: [...new Set((await banks()).map((b) => b.name))].sort((a, b) => a.localeCompare(b, "de")) };
  if (go === "start") {
    const b = (await banks()).find((x) => x.name === q.bank); if (!b) throw new Err("nobank");
    const state = crypto.randomUUID() + crypto.randomUUID().slice(0, 8), sec = Math.min(b.maximum_consent_validity || 90 * 86400, 180 * 86400) - 300;
    await put(uid, { state, state_at: new Date().toISOString(), ...(r.sess ? {} : { bank: b.name }) });
    const s = await eb(tok, "POST", "/auth", { access: { valid_until: new Date(Date.now() + sec * 1000).toISOString() }, aspsp: { name: b.name, country: "DE" }, state, redirect_url: BACK, psu_type: "personal", language: "de" }, psu);
    if (!/^https:\/\//.test(s.url || "")) throw new Err("api");
    return { url: s.url };
  }
  if (go === "fetch") {
    if (!r.sess) throw new Err("nosess");
    if (r.valid_until && Date.parse(r.valid_until) < Date.now()) throw new Err("expired");
    const t = [], bals = {}; let miss = 0, last;
    for (const a of r.accounts) {
      try {
        let l; const since = /^\d{4}-\d\d-\d\d$/.test(q.from || "") ? q.from : "", min = day(Date.now() - 89 * DAY);
        if (since) l = await all(tok, a.uid, { date_from: since < min ? min : since }, psu);
        else {
          // Kurz nach der Freigabe geben viele Banken mehr als 90 Tage heraus
          try { l = await all(tok, a.uid, { date_from: day(Date.now() - 730 * DAY), strategy: "longest" }, psu); }
          catch (e) { if (["limit", "expired"].includes(e.code)) throw e; l = await all(tok, a.uid, { date_from: min }, psu); }
        }
        const b = await balance(tok, a.uid, psu);
        t.push(...l.map(norm).filter(Boolean)); if (b) bals[a.k] = b;
      } catch (e) { if (e.code === "expired") throw e; miss++; last = e; }
    }
    if (miss && miss === r.accounts.length) throw last;
    return { t, bals, miss, ...info(r) };
  }
  throw new Err("server");
}
export async function main(req) {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "server" }, 405);
  try { const x = await handle(req); return x instanceof Response ? x : json(x); }
  catch (e) { if (!(e instanceof Err)) console.error(e?.message); return json({ error: e.code && e instanceof Err ? e.code : "server" }); }
}
if (!env("LIVRE_TEST")) Deno.serve(main);
