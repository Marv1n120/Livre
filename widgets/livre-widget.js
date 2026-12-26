// Livre – Widget für die App Scriptable (iPhone, iPad)
// Anleitung: SETUP.md, Abschnitt "Widgets". Parameter im Widget: ausgaben, frei, buchungen (leer = ausgaben).
// Die Zahlen rechnet die Livre-App selbst und legt nach jedem Abgleich eine kurze Zusammenfassung ab (Eintrag "wid").
// Anmeldung: einmal in Scriptable auf dieses Skript tippen. Gespeichert wird nur der Anmelde-Schlüssel
// im Schlüsselbund des Geräts, nie das Passwort. Dasselbe Konto wie in armoire, Lumi, Lune und Livre.

const SB = 'https://oguqbnggfoddmdeeyiym.supabase.co';
const KEY = 'sb_publishable_xGv7DkVj8iMQCAKCqBOlTQ_C_7VxcWp'; // öffentlicher Schlüssel, wie in config.js
const APP = 'https://livre-app.github.io/';
const KC = 'armoire-konto'; // gemeinsam mit dem Lune-Widget: einmal anmelden reicht

// ---------- Konto ----------
function kcGet(k) { return Keychain.contains(KC + '.' + k) ? Keychain.get(KC + '.' + k) : ''; }
function kcSet(k, v) { if (v) Keychain.set(KC + '.' + k, String(v)); else if (Keychain.contains(KC + '.' + k)) Keychain.remove(KC + '.' + k); }
async function authCall(grant, body) {
  const r = new Request(SB + '/auth/v1/token?grant_type=' + grant);
  r.method = 'POST'; r.headers = { apikey: KEY, 'Content-Type': 'application/json' }; r.body = JSON.stringify(body);
  const j = await r.loadJSON();
  if (!j || !j.access_token) { const m = (j && (j.error_description || j.msg || j.error)) || 'Anmeldung fehlgeschlagen'; throw new Error(m); }
  kcSet('rt', j.refresh_token); kcSet('at', j.access_token); kcSet('exp', Date.now() + (j.expires_in || 3600) * 1000);
  return j.access_token;
}
async function token() {
  if (kcGet('at') && +kcGet('exp') - 60000 > Date.now()) return kcGet('at');
  const rt = kcGet('rt'); if (!rt) return '';
  try { return await authCall('refresh_token', { refresh_token: rt }); }
  catch (e) { if (/invalid|not found|revoked|expired/i.test(e.message)) { kcSet('rt', ''); kcSet('at', ''); return ''; } throw e; }
}
async function login() {
  const a = new Alert(); a.title = 'Anmelden'; a.message = 'Mit deinem Konto aus armoire, Lumi, Lune und Livre. Das Passwort wird nicht gespeichert.';
  a.addTextField('E-Mail'); a.addSecureTextField('Passwort'); a.addAction('Anmelden'); a.addCancelAction('Abbrechen');
  if (await a.presentAlert() !== 0) return false;
  try { await authCall('password', { email: a.textFieldValue(0).trim(), password: a.textFieldValue(1) }); return true; }
  catch (e) { const b = new Alert(); b.title = 'Das hat nicht geklappt'; b.message = /invalid/i.test(e.message) ? 'E-Mail oder Passwort stimmt nicht.' : e.message; b.addAction('OK'); await b.presentAlert(); return false; }
}

// ---------- Daten ----------
const fm = FileManager.local(), CACHE = fm.joinPath(fm.documentsDirectory(), 'livre-widget.json');
async function data() {
  const tk = await token(); if (!tk) return { login: 1 };
  try {
    const r = new Request(SB + '/rest/v1/fixum_records?select=data,updated_at&k=eq.wid&deleted=eq.false'); r.headers = { apikey: KEY, Authorization: 'Bearer ' + tk };
    const j = await r.loadJSON(); if (!Array.isArray(j)) throw new Error((j && j.message) || 'Abruf fehlgeschlagen');
    const d = j[0] ? j[0].data : { none: 1 }; fm.writeString(CACHE, JSON.stringify(d)); return d;
  } catch (e) { if (fm.fileExists(CACHE)) return Object.assign(JSON.parse(fm.readString(CACHE)), { old: 1 }); throw e; }
}

// ---------- Aussehen (Blau wie in Livre) ----------
const C = {
  bg: Color.dynamic(new Color('#FFFFFF'), new Color('#10152C')), deep: Color.dynamic(new Color('#14289A'), new Color('#1A2B8F')),
  ink: Color.dynamic(new Color('#0D1648'), new Color('#EEF1FF')), mut: Color.dynamic(new Color('#4A5379'), new Color('#ADB6DC')),
  em: Color.dynamic(new Color('#2F49D1'), new Color('#A3B3FF')), soft: Color.dynamic(new Color('#E9EDFD'), new Color('#1B2245')),
  white: new Color('#FFFFFF'), wmut: new Color('#D3DBFF'), apri: Color.dynamic(new Color('#B4541E'), new Color('#F2B48A')),
};
const F = (s, w) => w === 'b' ? Font.boldSystemFont(s) : w === 's' ? Font.semiboldSystemFont(s) : w === 'm' ? Font.mediumSystemFont(s) : Font.systemFont(s);
const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const eur = (n, d = 0) => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }) + '\u00a0€';
const pd = k => { const [y, m, d] = String(k).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const dt = k => { const d = pd(k); return d.getDate() + '. ' + MON[d.getMonth()].slice(0, 3) + '.'; };
const dayDiff = (a, b) => Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
function txt(st, s, size, w, color, lines) { const t = st.addText(String(s)); t.font = F(size, w); t.textColor = color || C.ink; if (lines) t.lineLimit = lines; return t; }
// Balken als Bild: Anteil a von 1, optional Markierung m (Vormonat bis heute)
function barImg(w, h, a, m, fg, bg) {
  const c = new DrawContext(); c.size = new Size(w, h); c.opaque = false; c.respectScreenScale = true;
  const p = new Path(); p.addRoundedRect(new Rect(0, 0, w, h), h / 2, h / 2); c.addPath(p); c.setFillColor(bg); c.fillPath();
  const x = Math.max(0, Math.min(1, a)) * w; if (x > 0) { const q = new Path(); q.addRoundedRect(new Rect(0, 0, Math.max(h, x), h), h / 2, h / 2); c.addPath(q); c.setFillColor(fg); c.fillPath(); }
  if (m != null && m > 0 && m < 1) { c.setFillColor(fg); c.fillRect(new Rect(m * w - 1, -2, 2, h + 4)); }
  return c.getImage();
}
function monName(D) { return MON[+String(D.mon || '').slice(5, 7) - 1] || ''; }
function prevName(D) { const m = +String(D.mon || '').slice(5, 7) - 1; return MON[(m + 11) % 12] || 'Vormonat'; }
function cmp(D) { const df = D.out - D.vor; return Math.abs(df) < 1 ? 'so viel wie im ' + prevName(D) : eur(Math.abs(df)) + (df > 0 ? ' mehr' : ' weniger') + ' als im ' + prevName(D); }
function stale(w, D, color) { const n = D.upto ? dayDiff(pd(D.upto), new Date()) : 0; if (D.old || n > 5) { w.addSpacer(4); txt(w, D.old ? 'Offline' : 'Umsätze bis ' + dt(D.upto), 9, 'r', color || C.mut, 1); } }

// ---------- Ansichten ----------
function vAusgaben(w, D, fam) {
  if (fam === 'small') {
    w.backgroundColor = C.deep;
    txt(w, monName(D).toUpperCase(), 11, 's', C.wmut); w.addSpacer(2);
    const n = txt(w, eur(D.out), 30, 'b', C.white, 1); n.minimumScaleFactor = 0.6;
    txt(w, 'ausgegeben ohne Fixkosten', 11, 'r', C.wmut, 2); w.addSpacer();
    w.addImage(barImg(130, 6, D.vorAll ? D.out / D.vorAll : 0, null, C.white, new Color('#FFFFFF', 0.25))).imageSize = new Size(130, 6);
    w.addSpacer(4); txt(w, cmp(D), 10, 'm', C.white, 2); stale(w, D, C.wmut); return;
  }
  const big = fam === 'large', top = w.addStack(); top.layoutHorizontally(); top.spacing = 14;
  const l = top.addStack(); l.layoutVertically(); l.size = new Size(140, 0);
  txt(l, 'AUSGEGEBEN IM ' + monName(D).toUpperCase(), 10, 's', C.em, 1); l.addSpacer(2);
  const n = txt(l, eur(D.out), 30, 'b', C.ink, 1); n.minimumScaleFactor = 0.6;
  txt(l, 'ohne Fixkosten', 11, 'r', C.mut); l.addSpacer(6);
  const img = l.addImage(barImg(130, 6, D.vorAll ? D.out / D.vorAll : 0, null, C.em, C.soft)); img.imageSize = new Size(130, 6);
  l.addSpacer(4); txt(l, cmp(D), 10, 'r', C.mut, 2); l.addSpacer();
  const r = top.addStack(); r.layoutVertically();
  const tops = (D.top || []).slice(0, 4), mx = Math.max(1, ...tops.map(t => t.v));
  if (!tops.length) txt(r, 'Noch keine Ausgaben diesen Monat', 12, 'r', C.mut, 2);
  for (const t of tops) {
    const row = r.addStack(); row.layoutHorizontally(); row.centerAlignContent();
    txt(row, t.n, 11, 'm', C.ink, 1); row.addSpacer(6); txt(row, eur(t.v), 11, 's', C.ink);
    r.addSpacer(2); const bi = r.addImage(barImg(140, 4, t.v / mx, null, C.em, C.soft)); bi.imageSize = new Size(140, 4); r.addSpacer(5);
  }
  r.addSpacer();
  if (big) { w.addSpacer(12); vFreiLine(w, D); w.addSpacer(12); txt(w, 'ZULETZT', 10, 's', C.em); w.addSpacer(6); lastRows(w, D, 3, 13); }
  w.addSpacer(); stale(w, D);
}
function vFreiLine(w, D) {
  if (D.free == null) return;
  const s = w.addStack(); s.size = new Size(0, 0); s.backgroundColor = C.soft; s.cornerRadius = 10; s.setPadding(8, 10, 8, 10); s.layoutHorizontally(); s.centerAlignContent();
  txt(s, (D.pay ? 'Bis zum Gehalt am ' : 'Bis zum ') + dt(D.until) + (D.free < 0 ? ' fehlen' : ' frei'), 12, 'm', C.ink, 1); s.addSpacer(); txt(s, eur(Math.abs(D.free)), 14, 'b', D.free < 0 ? C.apri : C.em);
}
function lastRows(w, D, n, size) {
  const l = (D.last || []).slice(0, n); if (!l.length) txt(w, 'Keine Buchungen', size - 1, 'r', C.mut);
  for (const t of l) { const r = w.addStack(); r.layoutHorizontally(); r.centerAlignContent(); const a = r.addStack(); a.layoutVertically(); txt(a, t.n, size, 'm', C.ink, 1); txt(a, dt(t.d) + (t.c ? ' · ' + t.c : ''), size - 3, 'r', C.mut, 1); r.addSpacer(8); txt(r, eur(t.a, 2), size, 's', C.ink); w.addSpacer(5); }
}
function vFrei(w, D, fam) {
  if (D.free == null) { txt(w, 'FREI', 11, 's', C.em); w.addSpacer(4); txt(w, 'Trag in Livre deinen Kontostand ein, dann steht hier, wie viel frei ist.', 12, 'r', C.mut, 4); return; }
  const neg = D.free < 0, box = fam === 'small' ? w : w.addStack();
  if (fam === 'small') w.backgroundColor = C.deep; else { box.layoutVertically(); }
  const ink = fam === 'small' ? C.white : C.ink, mut = fam === 'small' ? C.wmut : C.mut;
  txt(box, (D.pay ? 'BIS ZUM GEHALT · ' : 'BIS ZUM ') + dt(D.until).toUpperCase(), 10, 's', fam === 'small' ? C.wmut : C.em, 1); box.addSpacer(2);
  const n = txt(box, eur(Math.abs(D.free)), fam === 'small' ? 30 : 34, 'b', neg && fam !== 'small' ? C.apri : ink, 1); n.minimumScaleFactor = 0.6;
  txt(box, neg ? 'fehlen dir etwa' : 'kannst du noch ausgeben', 11, 'r', mut, 2);
  const days = Math.max(1, dayDiff(new Date(), pd(D.until)));
  if (!neg) { box.addSpacer(4); txt(box, 'etwa ' + eur(D.free / days) + ' pro Tag', 11, 'm', ink, 1); }
  if (fam === 'small') { w.addSpacer(); txt(w, 'Fixkosten und Termine abgezogen', 9, 'r', C.wmut, 2); stale(w, D, C.wmut); return; }
  w.addSpacer(10); txt(w, 'ALS NÄCHSTES FÄLLIG', 10, 's', C.em); w.addSpacer(6);
  const fx = (D.fix || []).slice(0, fam === 'medium' ? 2 : 5); if (!fx.length) txt(w, 'Keine Fixkosten erkannt', 12, 'r', C.mut);
  for (const f of fx) { const r = w.addStack(); r.centerAlignContent(); txt(r, f.n, 12, 'm', C.ink, 1); r.addSpacer(8); txt(r, dt(f.d), 11, 'r', C.mut); r.addSpacer(8); txt(r, eur(f.a, 2), 12, 's', C.ink); w.addSpacer(4); }
  if (fam === 'large') { if (D.bal != null) { w.addSpacer(6); const s = w.addStack(); txt(s, 'Kontostand', 12, 'r', C.mut); s.addSpacer(); txt(s, eur(D.bal, 2), 12, 's', C.ink); } w.addSpacer(12); txt(w, 'ZULETZT', 10, 's', C.em); w.addSpacer(6); lastRows(w, D, 2, 13); }
  w.addSpacer(); stale(w, D);
}
function vBuch(w, D, fam) {
  const h = w.addStack(); txt(h, 'LETZTE AUSGABEN', 10, 's', C.em); h.addSpacer(); if (fam !== 'small') txt(h, monName(D) + ': ' + eur(D.all), 10, 's', C.mut);
  w.addSpacer(6); lastRows(w, D, fam === 'small' ? 2 : fam === 'medium' ? 3 : 8, fam === 'small' ? 12 : 13); w.addSpacer(); stale(w, D);
}
function vLock(w, D, fam) {
  if (fam === 'accessoryInline') { txt(w, monName(D) + ': ' + eur(D.out) + ' ausgegeben'); return; }
  if (fam === 'accessoryCircular') { const s = w.addStack(); s.layoutVertically(); s.centerAlignContent(); txt(s, monName(D).slice(0, 3), 10, 's'); const t = txt(s, Math.round(D.out) >= 1000 ? (D.out / 1000).toFixed(1).replace('.', ',') + 'k' : String(Math.round(D.out)), 16, 'b'); t.minimumScaleFactor = 0.6; txt(s, '€', 9, 'r'); return; }
  txt(w, 'Ausgegeben im ' + monName(D), 11, 's'); txt(w, eur(D.out), 20, 'b'); txt(w, cmp(D), 10, 'r', null, 1);
}

// ---------- Start ----------
async function build(fam, mode) {
  const w = new ListWidget(), lock = /^accessory/.test(fam);
  if (!lock) { w.backgroundColor = C.bg; w.setPadding(14, 14, 12, 14); }
  w.url = APP; w.refreshAfterDate = new Date(Date.now() + 30 * 6e4);
  let D;
  try { D = await data(); } catch (e) { txt(w, 'Livre', 13, 's', C.em); txt(w, 'Gerade nicht erreichbar.', 12, 'r', C.mut, 3); return w; }
  if (D.login) { txt(w, 'Livre', 13, 's', lock ? null : C.em); txt(w, 'Bitte in Scriptable einmal auf „Livre“ tippen und anmelden.', lock ? 11 : 12, 'r', lock ? null : C.mut, 4); return w; }
  if (D.none) { txt(w, 'Livre', 13, 's', lock ? null : C.em); txt(w, 'Öffne Livre einmal, angemeldet und mit deinen Umsätzen. Danach erscheinen hier die Zahlen.', lock ? 11 : 12, 'r', lock ? null : C.mut, 5); return w; }
  if (lock) vLock(w, D, fam);
  else if (mode === 'frei') vFrei(w, D, fam);
  else if (mode === 'buchungen') vBuch(w, D, fam);
  else vAusgaben(w, D, fam);
  return w;
}
const MODE = String(args.widgetParameter || '').toLowerCase().trim();
if (config.runsInWidget) { Script.setWidget(await build(config.widgetFamily, MODE)); }
else {
  if (!kcGet('rt')) { await login(); }
  const a = new Alert(); a.title = 'Livre-Widget'; a.message = kcGet('rt') ? 'Angemeldet. Vorschau ansehen:' : 'Nicht angemeldet.';
  const opts = kcGet('rt') ? [['Ausgaben', 'ausgaben'], ['Frei bis zum Gehalt', 'frei'], ['Letzte Ausgaben', 'buchungen']] : [];
  for (const [n] of opts) a.addAction(n);
  a.addAction(kcGet('rt') ? 'Abmelden' : 'Anmelden'); a.addCancelAction('Fertig');
  const i = await a.presentAlert();
  if (i >= 0 && i < opts.length) { const s = new Alert(); s.title = 'Größe'; ['Klein', 'Mittel', 'Groß'].forEach(x => s.addAction(x)); const k = await s.presentAlert(); const fam = ['small', 'medium', 'large'][k] || 'medium'; const w = await build(fam, opts[i][1]); await (fam === 'small' ? w.presentSmall() : fam === 'large' ? w.presentLarge() : w.presentMedium()); }
  else if (i === opts.length) { if (kcGet('rt')) { kcSet('rt', ''); kcSet('at', ''); kcSet('exp', ''); } else await login(); }
}
Script.complete();
