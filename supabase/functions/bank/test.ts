// @ts-nocheck
// Prüft die Server-Funktion gegen ein nachgebautes Enable Banking und eine nachgebaute Datenbank.
// Start im Projektordner: npx deno run -A supabase/functions/bank/test.ts
const U1 = "aaaaaaaa-0000-4000-8000-000000000001", U2 = "aaaaaaaa-0000-4000-8000-000000000002", APP = "11111111-2222-3333-4444-555555555555";
const rows = [], log = [], F = { app: { environment: "PRODUCTION", active: true, redirect_urls: ["https://livre-app.github.io/"] }, accounts: 1, tx429: 0, need: 0, longFail: 0, gone: 0 };
let bad = 0, pub; const ok = (n, x) => { if (!x) bad++; console.log(x ? "ok    " : "FEHLER", n); };
const J = (b, s = 200) => new Response(b === null ? null : JSON.stringify(b), { status: s });
const u8 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const srv = Deno.serve({ port: 0, onListen() {} }, async (r) => {
  const u = new URL(r.url), p = u.pathname, b = r.method === "GET" || r.method === "DELETE" ? null : await r.json();
  if (p === "/auth/v1/user") { const i = { "Bearer t1": U1, "Bearer t2": U2 }[r.headers.get("authorization")]; return i ? J({ id: i }) : J({}, 401); }
  if (p === "/rest/v1/fixum_bank") {
    if (r.headers.get("apikey") !== "geheim") return J({}, 401);
    const hit = rows.filter((x) => [...u.searchParams].every(([k, v]) => !v.startsWith("eq.") || String(x[k]) === v.slice(3)));
    if (r.method === "GET") return J(hit);
    if (r.method === "DELETE") { for (const x of hit) rows.splice(rows.indexOf(x), 1); return J(null, 204); }
    if (r.method === "PATCH") { const o = hit.map((x) => Object.assign(x, b)); return J(o); }
    const x = rows.find((y) => y.user_id === b.user_id); x ? Object.assign(x, b) : rows.push({ accounts: [], ...b }); return J(null, 201);
  }
  // Enable Banking: Unterschrift prüfen
  const [h, c, s] = (r.headers.get("authorization") || "").slice(7).split("."), hd = JSON.parse(atob(h)), bd = JSON.parse(atob(c));
  const good = hd.kid === APP && hd.alg === "RS256" && bd.iss === "enablebanking.com" && bd.aud === "api.enablebanking.com" && await crypto.subtle.verify("RSASSA-PKCS1-v1_5", pub, u8(s), new TextEncoder().encode(h + "." + c));
  if (!good) return J({ error: "UNAUTHORIZED_ACCESS" }, 401);
  log.push([r.method, p, Object.fromEntries(u.searchParams), b, r.headers.get("psu-ip-address")]);
  if (p === "/application") return J(F.app);
  if (p === "/aspsps") return J({ aspsps: [{ name: "Volksbank B", maximum_consent_validity: 7776000 }, { name: "Bank A", maximum_consent_validity: 1e9 }, { name: "Bank A" }] });
  if (p === "/auth") return J({ url: "https://tilisy.enablebanking.com/x" });
  if (p === "/sessions") return b.code === "gut" ? J({ session_id: "sess" + log.length, access: { valid_until: new Date(Date.now() + 9e9).toISOString() }, aspsp: { name: "Volksbank B" }, accounts: F.accounts ? [{ uid: "acc1", currency: "EUR", account_id: { iban: "DE00 0000 1234" } }, { uid: "acc2", currency: "EUR", account_id: { iban: "DE00 0000 9999" } }, { uid: "usd", currency: "USD", account_id: { iban: "X1" } }] : [] }) : J({ error: "WRONG_AUTHORIZATION_CODE" }, 422);
  if (r.method === "DELETE") return J({ message: "OK" });
  if (F.gone) return J({ error: "EXPIRED_SESSION" }, 401);
  if (F.need && r.headers.get("psu-ip-address")) return J({ error: "PSU_HEADER_NOT_PROVIDED" }, 422);
  if (p.endsWith("/balances")) return J({ balances: [{ balance_type: "CLAV", balance_amount: { currency: "EUR", amount: "1500.00" } }, { balance_type: "CLBD", balance_amount: { currency: "EUR", amount: "-12.34" }, reference_date: "2026-12-24" }] });
  if (F.tx429) return J({ error: "ASPSP_RATE_LIMIT_EXCEEDED" }, 429);
  if (F.longFail && u.searchParams.get("strategy")) return J({ error: "WRONG_TRANSACTIONS_PERIOD" }, 422);
  if (p.includes("acc2")) return J({ transactions: [] });
  if (!u.searchParams.get("continuation_key")) return J({ continuation_key: "seite2", transactions: [
    { status: "BOOK", credit_debit_indicator: "DBIT", transaction_amount: { currency: "EUR", amount: "20.10" }, creditor: { name: "REWE" }, booking_date: "2026-12-23", remittance_information: ["Zeile 1", "Zeile 2"] },
    { status: "PDNG", credit_debit_indicator: "DBIT", transaction_amount: { currency: "EUR", amount: "5" }, booking_date: "2026-12-24" }] });
  return J({ transactions: [{ credit_debit_indicator: "CRDT", transaction_amount: { currency: "EUR", amount: "2500.00" }, debtor: { name: "Firma" }, creditor: { name: "Ich" }, value_date: "2026-12-01" }, { credit_debit_indicator: "DBIT", transaction_amount: { currency: "EUR", amount: "1.00" }, bank_transaction_code: { description: "Entgelt" }, booking_date: "2026-12-02" }] });
});
const base = "http://localhost:" + srv.addr.port;
for (const [k, v] of Object.entries({ LIVRE_TEST: "1", LIVRE_EB_URL: base, SUPABASE_URL: base, SUPABASE_SERVICE_ROLE_KEY: "geheim" })) Deno.env.set(k, v);
const { main } = await import("./index.ts");
const go = async (q, t = "t1", ip = "1.2.3.4") => (await main(new Request("http://f/bank", { method: "POST", headers: { ...(t ? { authorization: "Bearer " + t } : {}), "x-forwarded-for": ip + ", 9.9.9.9", "user-agent": "Test" }, body: JSON.stringify(q) }))).json();
const kp = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]); pub = kp.publicKey;
const p8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", kp.privateKey)), b64 = (u) => btoa(String.fromCharCode(...u)).replace(/(.{64})/g, "$1\n");
const PEM = `-----BEGIN PRIVATE KEY-----\n${b64(p8)}\n-----END PRIVATE KEY-----\n`, PEM1 = `-----BEGIN RSA PRIVATE KEY-----\n${b64(p8.slice(26))}\n-----END RSA PRIVATE KEY-----\n`;

ok("ohne Anmeldung gesperrt", (await go({ go: "status" }, "")).error === "login" && (await go({ go: "fetch" }, "falsch")).error === "login");
ok("Status leer", (await go({ go: "status" })).key === false);
ok("ohne Schlüssel", (await go({ go: "banks" })).error === "nokey");
ok("kaputter Schlüssel", (await go({ go: "key", app: APP, pem: "x" })).error === "badkey" && (await go({ go: "key", app: "x", pem: PEM })).error === "badapp" && !rows.length);
ok("falsche Nummer zum Schlüssel", (await go({ go: "key", app: APP.replace("5555", "6666"), pem: PEM })).error === "badkey");
F.app.active = false; ok("nicht freigeschaltet", (await go({ go: "key", app: APP, pem: PEM })).error === "inactive"); F.app.active = true;
F.app.redirect_urls = ["https://x.de/"]; ok("Adresse fehlt", (await go({ go: "key", app: APP, pem: PEM })).error === "redirect"); F.app.redirect_urls = ["https://livre-app.github.io/"];
ok("altes Schlüsselformat", (await go({ go: "key", app: APP, pem: PEM1 })).key === true);
ok("neues Schlüsselformat", (await go({ go: "key", app: APP, pem: PEM })).key === true);
ok("Schlüssel verschlüsselt gespeichert", rows.length === 1 && !JSON.stringify(rows).includes("PRIVATE") && !rows[0].key_enc.includes(b64(p8).slice(0, 30)));
rows.push({ ...rows[0], user_id: U2 }); ok("Schlüssel einer anderen Person unlesbar", (await go({ go: "banks" }, "t2")).error === "badkey"); rows.pop();
ok("Bankliste sortiert ohne Doppelte", (await go({ go: "banks" })).banks.join() === "Bank A,Volksbank B");
ok("unbekannte Bank", (await go({ go: "start", bank: "Nix" })).error === "nobank");
await go({ go: "start", bank: "Bank A" }); const d1 = (Date.parse(log.at(-1)[3].access.valid_until) - Date.now()) / 864e5;
const st = await go({ go: "start", bank: "Volksbank B" }), au = log.at(-1)[3], d2 = (Date.parse(au.access.valid_until) - Date.now()) / 864e5;
ok("Freigabe starten", st.url.startsWith("https://") && au.redirect_url === "https://livre-app.github.io/" && au.psu_type === "personal" && au.state === rows[0].state && d1 < 180 && d1 > 179 && d2 < 90 && d2 > 89);
ok("Status verrät state und Schlüssel nicht", !/state|enc/.test(JSON.stringify(await go({ go: "status" }))));
ok("falscher state", (await go({ go: "cb", code: "gut", state: crypto.randomUUID() }, "")).error === "state" && (await go({ go: "cb", code: "gut", state: "x" }, "")).error === "state");
ok("andere Person abgelehnt", (await go({ go: "cb", code: "gut", state: au.state }, "t2")).error === "other");
rows[0].state_at = new Date(Date.now() - 4e6).toISOString(); ok("nach einer Stunde ungültig", (await go({ go: "cb", code: "gut", state: au.state }, "")).error === "state"); rows[0].state_at = new Date().toISOString();
ok("Abschluss ohne Anmeldung", (await go({ go: "cb", code: "gut", state: au.state }, "")).n === 2);
ok("state gilt nur einmal", (await go({ go: "cb", code: "gut", state: au.state }, "")).error === "state");
const s1 = await go({ go: "status" }); ok("Status verbunden, nur Endziffern", s1.accounts.join() === "1234,9999" && s1.sid && !JSON.stringify(s1).includes("sess"));
log.length = 0; const f = await go({ go: "fetch" });
ok("Umsätze aus beiden Seiten, ohne Vorgemerktes", JSON.stringify(f.t) === JSON.stringify([{ d: "2026-12-23", n: "REWE", a: -20.1, p: "Zeile 1 Zeile 2" }, { d: "2026-12-01", n: "Firma", a: 2500 }, { d: "2026-12-02", n: "Entgelt", a: -1 }]));
ok("gebuchter Kontostand", f.bals.k1234.b === -12.34 && f.bals.k1234.d === "2026-12-24" && f.miss === 0);
ok("erster Abruf möglichst lang, mit IP der Person", log[0][2].strategy === "longest" && log.every((l) => l[4] === "1.2.3.4"));
log.length = 0; await go({ go: "fetch", from: "2020-01-01" }); ok("später höchstens 90 Tage", !log[0][2].strategy && (Date.now() - Date.parse(log[0][2].date_from)) / 864e5 < 90);
F.longFail = 1; ok("Rückfall auf 90 Tage", (await go({ go: "fetch" })).t.length === 3); F.longFail = 0;
F.need = 1; ok("Rückfall ohne Angaben zur Person", (await go({ go: "fetch" })).t.length === 3); F.need = 0;
F.tx429 = 1; ok("Grenze der Bank", (await go({ go: "fetch" })).error === "limit"); F.tx429 = 0;
F.gone = 1; ok("Freigabe weg", (await go({ go: "fetch" })).error === "expired"); F.gone = 0;
ok("andere Person bekommt nichts", (await go({ go: "fetch" }, "t2")).error === "nokey");
F.accounts = 0; const old = rows[0].sess; await go({ go: "start", bank: "Volksbank B" }); ok("nicht verknüpftes Konto, alte Verbindung bleibt", (await go({ go: "cb", code: "gut", state: rows[0].state })).error === "nolink" && rows[0].sess === old); F.accounts = 1;
await go({ go: "start", bank: "Volksbank B" }); log.length = 0; await go({ go: "cb", code: "gut", state: rows[0].state }); ok("Erneuern beendet die alte Freigabe", rows[0].sess !== old && log.some((l) => l[0] === "DELETE" && l[1].endsWith(old)) && (await go({ go: "status" })).sid !== s1.sid);
rows[0].valid_until = new Date(Date.now() - 1000).toISOString(); ok("Frist abgelaufen", (await go({ go: "fetch" })).error === "expired");
log.length = 0; const o = await go({ go: "off" }); ok("trennen, Schlüssel bleibt", o.key === true && !rows[0].sess && log[0][0] === "DELETE");
await go({ go: "off", all: 1 }); ok("Schlüssel löschen", !rows.length);
console.log(bad ? bad + " Fehler" : "Alles in Ordnung"); Deno.exit(bad ? 1 : 0);
