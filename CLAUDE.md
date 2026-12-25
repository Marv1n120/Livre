# Fixum – Finanzübersicht (Projektkontext für Claude Code)

Besitzer: Marvin. Sprache der App und aller Antworten: Deutsch, keine Emojis. Mobile-first PWA. Marvin arbeitet am iPad: Schritte, die er selbst machen muss, einzeln und einfach erklären. Keine laufenden Kosten.

## Technik
- `index.html` (HTML, CSS, Vanilla JS, kein Build), `config.js`, `sw.js` (bei jeder Veröffentlichung `VERSION` hochzählen), `vendor/supabase.js`, `fonts/`, `supabase/setup.sql`.
- Design: klein, ruhig, übersichtlich, weiß/hellgrau mit einem Grünton (`--em`). Ausdrücklicher Wunsch: nichts Großes, nichts Buntes.
- `D` = gespeicherter Stand (IndexedDB "fixum"): `m` (Umsätze je Monat "JJJJ-MM"), `set` (cat, hide, own, bals). `P` zeigt auf `D.set` oder die Beispieldaten (`DEMO`, nie gespeichert).
- `detect` erkennt regelmäßige Zahlungen über Abstände und Beträge, `CAT` ordnet Kategorien zu (erste passende Regel gewinnt; kurze Namen mit `\b` absichern, "ewe" steckt in "REWE").
- CSV-Import `csv`/`read`, `merge` verhindert doppelte Buchungen.

## Konto
Ein Konto für armoire, Lumi und Fixum: gleiches Supabase-Projekt, eigene Tabelle `fixum_records` (RLS). Abgleich `cSync`: Monate werden bei gleichzeitiger Änderung zusammengeführt, sonst gewinnt die spätere Änderung. Abmelden immer mit `scope:'local'`, sonst werden auch die anderen Apps abgemeldet. Konto löschen geht in armoire und löscht über `on delete cascade` auch Fixum.

## Wünsche und Preissuche (25.12.2026)
- Tab "Wünsche" (`V.wish`): Name, "Name 15 €" oder Shop-Link eintragen (`addW`). Gespeichert in `D.w[id]` {n, p, s Shop, u Link, img, pr 1 brauche ich / 0 kann warten, at, o Angebote, tip, chk Preisdatum, done}, ein Sync-Schlüssel je Wunsch (`w/<id>`). `W` zeigt auf `D.w` oder die Beispiele.
- Kaufempfehlung `plan()` rechnet auf dem Gerät, bewusst ohne KI (genau, Finanzdaten verlassen die App nicht): Kontostand minus Fixkosten, Alltag (`daily()`: Median der letzten 6 vollen Monate ohne Fixkosten) und Puffer (`set.res`, Standard 100) über 13 Zeiträume von Gehalt zu Gehalt. Wichtiges zuerst; ein Kauf geht nur, wenn auch alle späteren Zeiträume reichen. Gekauftes nach dem letzten Umsatz wird abgezogen.
- Link: Server-Funktion `import` von armoire (gleiches Supabase-Projekt, Quelle Armoire/supabase/functions/import), liest Name, Preis, Bild (`laden`). Fehlt sie (404): Hinweis.
- Preissuche ohne laufende Kosten: Artifact "Fixum Preissuche" (`SUCHE`, slug d1bc6f51-0541-4a71-9357-b24453d2fe1b, Fähigkeit `sample` mit `webSearch`, läuft über das eigene Claude-Konto). Hin: Produktliste in der Adresse (`#s-<hex>`) und als Rückfall `FIXUM-S1.<base64url>` in der Zwischenablage, nur Namen. Zurück: `FIXUM-P1.<base64url>` per "Ergebnis einfügen" (`takeP`). Links, die nicht in den Suchquellen stehen, werden verworfen.
- Tab "Ausgaben" (vorher Umsätze): 12 Monate als Säulen, Eingenommen/Übrig, alle Kategorien mit Anteil, Kategorie antippen = wo bezahlt und jede Buchung.

## Offen
Automatische Verbindung zur Emsländischen Volksbank über Enable Banking (nur lesen; privater Schlüssel nur als Secret in einer Supabase Edge Function). Noch zu prüfen, ob die Bank dort auswählbar ist. Import nur mit nachgebauter Volksbank-CSV getestet.

## Test
`node e2e/konto.js` und `node e2e/wuensche.js` (Playwright, Supabase-Attrappe, gemeinsame Umgebung `e2e/lib.js`; mit `SUCHE=<pfad>` wird auch die Claude-Seite geprüft). Echte Internetsuche und echte Shops sind nicht getestet. `setup.sql` gegen Postgres 16 geprüft.
