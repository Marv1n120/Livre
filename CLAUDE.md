# Livre – Finanzübersicht (Projektkontext für Claude Code)

Besitzer: Marvin. Sprache der App und aller Antworten: Deutsch, keine Emojis. Mobile-first PWA. Marvin arbeitet am iPad: Schritte, die er selbst machen muss, einzeln und einfach erklären. Keine laufenden Kosten.

## Technik
- `index.html` (HTML, CSS, Vanilla JS, kein Build), `config.js`, `sw.js` (bei jeder Veröffentlichung `VERSION` hochzählen), `vendor/supabase.js`, `fonts/`, `supabase/setup.sql`.
- Design (25.12.2026, Marvin wählte "Mischung aus 2 (Flächen) und 4 (In Sätzen)" vom Board Artifact PnfDL7BZEfFzwax3v3JDx8): Figtree, ein Blau in Abstufungen, Abschnitte über die volle Breite abwechselnd weiß und `--soft` (`section.t`), jeder beginnt mit einem Satz (`.say`, Zahl hervorgehoben `.x`/`.num`), Kopf `.hero` dunkelblau. Flächen `tiles()` (Größe = Betrag, unter 5 % in "Weitere"), Verlauf gegen Vormonat `verlauf()`. Termine in der Leiste apricot, sonst keine zweite Farbe. Weiter gilt: nichts Riesiges, nichts Buntes.
- `D` = gespeicherter Stand (IndexedDB "fixum"): `m` (Umsätze je Monat "JJJJ-MM"), `set` (cat, hide, own, bals). `P` zeigt auf `D.set` oder die Beispieldaten (`DEMO`, nie gespeichert).
- `detect` erkennt regelmäßige Zahlungen über Abstände und Beträge, `CAT` ordnet Kategorien zu (erste passende Regel gewinnt; kurze Namen mit `\b` absichern, "ewe" steckt in "REWE").
- CSV-Import `csv`/`read`, `merge` verhindert doppelte Buchungen.

## Name
Seit 25.12.2026 heißt die App Livre (vorher Fixum, Marvins Wahl). Intern bleibt `fixum` (Tabelle `fixum_records`, IndexedDB, storageKey `fixum-auth`, Codes `FIXUM-S1`/`FIXUM-P1`), nicht umbenennen: sonst gehen Daten und Anmeldung verloren. 
App-Icon (26.12.2026, Marvins Wahl): geschwungenes L als Band, vorne weiß, hinten hellblau #8e9ff0 mit Schatten an der Kreuzung, auf #14289a. Adresse: https://livre-app.github.io/ (GitHub-Organisation livre-app).

## Mehrere Personen und Banken (25.12.2026)
Marvins Freundin nutzt die App mit ihrem eigenen Konto: keine Texte nur für Marvin oder seine Bank. Abgemeldet zeigt jede leere Ansicht Anmelden / Neues Konto (`acc`). `csv` kennt Volksbank, Sparkasse, DKB, ING, comdirect, Postbank, N26, Revolut (Formate nachgebaut, nicht mit echten Dateien geprüft: `node e2e/banken.js`). Ohne Saldo in der Datei: "Kontostand eintragen" (`set.man` {b,d}, spätere Buchungen werden dazugerechnet; Salden aus der Datei gehen vor). Vorgemerkte Umsätze werden übersprungen. Die Preissuche-Seite ist privat, bis Marvin sie selbst teilt.

## Konto
Ein Konto für armoire, Lumi, Lune (Kalender) und Livre: gleiches Supabase-Projekt, eigene Tabelle `fixum_records` (RLS). Abgleich `cSync`: Monate werden bei gleichzeitiger Änderung zusammengeführt, sonst gewinnt die spätere Änderung. Abmelden immer mit `scope:'local'`, sonst werden auch die anderen Apps abgemeldet. Konto löschen geht in armoire und löscht über `on delete cascade` auch Livre.

## Wünsche und Preissuche (25.12.2026)
- Tab "Wünsche" (`V.wish`): Name, "Name 15 €" oder Shop-Link eintragen (`addW`). Gespeichert in `D.w[id]` {n, p, s Shop, u Link, img, pr 1 brauche ich / 0 kann warten, at, o Angebote, tip, chk Preisdatum, done}, ein Sync-Schlüssel je Wunsch (`w/<id>`). `W` zeigt auf `D.w` oder die Beispiele.
- Kaufempfehlung `plan()` rechnet auf dem Gerät, bewusst ohne KI (genau, Finanzdaten verlassen die App nicht): Kontostand minus Fixkosten, Alltag (`daily()`: Median der letzten 6 vollen Monate ohne Fixkosten) und Puffer (`set.res`, Standard 100) über 13 Zeiträume von Gehalt zu Gehalt. Wichtiges zuerst; ein Kauf geht nur, wenn auch alle späteren Zeiträume reichen. Gekauftes nach dem letzten Umsatz wird abgezogen.
- Link: Server-Funktion `import` von armoire (gleiches Supabase-Projekt, Quelle Armoire/supabase/functions/import), liest Name, Preis, Bild (`laden`). Fehlt sie (404): Hinweis.
- Preissuche ohne laufende Kosten: Artifact "Livre Preissuche" (`SUCHE`, slug d1bc6f51-0541-4a71-9357-b24453d2fe1b, Fähigkeit `sample` mit `webSearch`, läuft über das eigene Claude-Konto). Hin: Produktliste in der Adresse (`#s-<hex>`) und als Rückfall `FIXUM-S1.<base64url>` in der Zwischenablage, nur Namen. Zurück: `FIXUM-P1.<base64url>` per "Ergebnis einfügen" (`takeP`). Links, die nicht in den Suchquellen stehen, werden verworfen.
- Angebote: `autoP()` liest nach dem Abgleich höchstens einmal am Tag (`ac`, synchron) die Shop-Links offener Wünsche neu, nicht bei selbst eingetragenem Preis (`mp`); Fehler `ae`, Sprünge über Faktor 5 werden verworfen. Preisverlauf `h`, neuer Shop oder Link beginnt von vorn. `deal(w)`: mind. 5 % unter dem Höchstpreis der letzten 30 Tage oder mind. 10 % unter dem üblichen Preis `up` aus der Claude-Suche. Anzeige auf der Übersicht (`dealC`), in der Liste und im Wunsch. Preise älter als 7 Tage werden zum erneuten Suchen vorgeschlagen (`toAsk`).
- idealo hat keine frei nutzbare Schnittstelle und sperrt Abrufe: darum nur Link "Bei idealo vergleichen" und die Claude-Suche, nicht auslesen. Im Hintergrund (App zu) wird nichts geprüft, keine Mitteilungen.
- Tab "Ausgaben" (vorher Umsätze): 12 Monate als Säulen, Eingenommen/Übrig, alle Kategorien mit Anteil, Kategorie antippen = wo bezahlt und jede Buchung.

## Kalender (25.12.2026)
Marvins Kalender-App (Lune, Repo Marv1n120/Notify) nutzt dasselbe Konto. Livre liest nur: `kalPull` nach dem Abgleich (höchstens jede Minute) aus `kal_cals` und `kal_events` (RLS: nur Kalender, in denen man Mitglied ist), gekürzt in IndexedDB-Key `kal` (`KAL`, `K` zeigt auf KAL oder Beispiel). An Lune wurde nichts geändert; Datenform dort: `data = {t, ad, s, e, rr {f,i,wd,u}, ex, loc}`, `occ` hier muss zu `occOf` dort passen.
- `evs(von, bis)` liefert Termine mit Kosten. Reihenfolge: eigener Betrag für den Termin (`D.e['<id>@<Tag>']`), Betrag im Titel ("Kino 25 €"), abgesagt = 0, üblicher Betrag (`D.e[<Regel>|'t:<titel>']`), Regel `ER` (Kino, Café, Essen gehen …: Median eigener Buchungen ab 2, sonst Schätzung). Shopping, Reise, Konzert, Geburtstag fragen erst nach einem Budget (Vorschlag, nicht eingerechnet). Beträge synchron als `e/<key>` in `fixum_records`, nie in Lune (gemeinsame Kalender).
- Übersicht: frei = Kontostand − Fixkosten − Termine bis zum Gehalt. `plan()` zieht Termine nur ab, soweit sie den üblichen Alltag der Kategorie übersteigen (`catDay`), sonst doppelt. Passende Buchung am Tag der letzten Buchung = schon bezahlt.
- Ansicht `V.kal`: alle Termine 60 Tage, Kalender einzeln abwählen (`set.kx`), ganz aus (`set.koff`). Test `node e2e/kalender.js`.

## Offen
Automatische Verbindung zur Bank über Enable Banking (nur lesen; privater Schlüssel nur als Secret in einer Supabase Edge Function). Noch zu prüfen, ob die Bank dort auswählbar ist. Import nur mit nachgebauter Volksbank-CSV getestet.

## Test
`node e2e/konto.js`, `node e2e/kalender.js`, `node e2e/banken.js` und `node e2e/wuensche.js` (Playwright, Supabase-Attrappe, gemeinsame Umgebung `e2e/lib.js`; mit `SUCHE=<pfad>` wird auch die Claude-Seite geprüft). Echte Internetsuche und echte Shops sind nicht getestet. `setup.sql` gegen Postgres 16 geprüft.
