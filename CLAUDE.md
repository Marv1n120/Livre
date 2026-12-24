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

## Offen
Automatische Verbindung zur Emsländischen Volksbank über Enable Banking (nur lesen; privater Schlüssel nur als Secret in einer Supabase Edge Function). Noch zu prüfen, ob die Bank dort auswählbar ist. Import nur mit nachgebauter Volksbank-CSV getestet.

## Test
`node e2e/konto.js` (Playwright, Supabase-Attrappe). `setup.sql` gegen Postgres 16 geprüft.
