# Livre einrichten

0. **Projekt:** github.com/livre-app/livre-app.github.io (Organisation `livre-app`, öffentlich). Der Projektname muss genau so lauten, damit die Adresse nur https://livre-app.github.io/ heißt.
1. **Ins Internet stellen:** im Projekt Settings › Pages. Bei Source "Deploy from a branch", bei Branch "main" und "/ (root)" wählen, dann Save. Nach ein bis zwei Minuten läuft Livre unter https://livre-app.github.io/
2. **Datenbank:** supabase.com/dashboard › Projekt armoire › SQL Editor › New query. Den Inhalt von `supabase/setup.sql` einfügen und auf Run tippen. Es erscheint "Success".
3. **Adresse freigeben:** im selben Projekt Authentication › URL Configuration › Redirect URLs › Add URL: `https://livre-app.github.io/`. Die Site URL nicht ändern.
4. **Auf den Startbildschirm:** die Adresse in Safari öffnen, Teilen › Zum Home-Bildschirm. Danach mit dem Konto aus armoire oder Lumi anmelden.
   Weitere Personen machen nur diesen Schritt, mit ihrem eigenen Konto. Jede Person sieht nur ihre eigenen Finanzen.
5. **Preise aus Shop-Links laden** (nur, wenn der Link-Import in armoire noch nicht eingerichtet ist): supabase.com/dashboard › Projekt armoire › Edge Functions › neue Funktion im Editor anlegen, Name genau `import`. Den Beispieltext löschen, den Inhalt von github.com/Marv1n120/Armoire/blob/main/supabase/functions/import/index.ts einfügen, Deploy tippen. "Verify JWT" bleibt an.

6. **Bank automatisch verbinden** (einmal für alle, danach Schritt 7 je Person):
   a. supabase.com/dashboard › Projekt armoire › SQL Editor › New query. Den Inhalt von `supabase/bank.sql` einfügen, Run. Es erscheint "Success".
   b. Edge Functions › Deploy a new function › Via Editor. Name genau `bank`. Den Beispieltext löschen, den Inhalt von `supabase/functions/bank/index.ts` einfügen, Deploy.
   c. In der Funktion Details öffnen und "Verify JWT" ausschalten, speichern. Die Funktion prüft die Anmeldung selbst.
7. **Bank verbinden, jede Person mit ihrem eigenen Zugang:**
   a. enablebanking.com/sign-in › E-Mail eintragen, Link in der Mail öffnen.
   b. API applications › neue Anwendung: Production, Name Livre, Redirect URL `https://livre-app.github.io/`, Datenschutz- und Nutzungsadresse `https://livre-app.github.io/`. Den Schlüssel im Browser erzeugen lassen, die Datei mit der Endung .pem landet in den Downloads. Diese Datei nie verschicken oder hochladen, außer in Livre.
   c. Bei der Anwendung "Activate by linking accounts" und das eigene Bankkonto verknüpfen.
   d. In Livre: Konto › Einrichten › Schlüsseldatei wählen, dann die Bank auswählen und bestätigen.

Bankdateien (CSV, PDF) nie in dieses Projekt hochladen, es ist öffentlich.

## Widgets für den Home-Bildschirm (Scriptable)

Livre selbst kann als Web-App kein Widget anlegen. Die kostenlose App Scriptable kann es. Die Zahlen rechnet Livre: Nach jedem Abgleich legt die App eine kurze Zusammenfassung in deinem Konto ab (Ausgaben dieses Monats, was bis zum Gehalt frei ist, die nächsten Fixkosten, die letzten Ausgaben). Öffne Livre also ab und zu, dann bleibt das Widget aktuell.

1. Lade im App Store die kostenlose App **Scriptable** (von Simon Støvring).
2. Öffne in Safari diese Adresse und warte, bis der Text erscheint:
   https://raw.githubusercontent.com/livre-app/livre-app.github.io/main/widgets/livre-widget.js
3. Tippe lange in den Text, dann auf **Alles auswählen** und auf **Kopieren**.
4. Öffne **Scriptable**. Tippe oben rechts auf **+**.
5. Tippe in das leere Feld und dann auf **Einsetzen**.
6. Tippe oben auf den Namen „Untitled Script" und nenne das Skript **Livre**. Tippe auf **Fertig**.
7. Tippe in der Liste auf **Livre**. Es fragt nach E-Mail und Passwort: dasselbe Konto wie in armoire, Lumi, Lune und Livre. Das Passwort wird nicht gespeichert, nur ein Anmelde-Schlüssel im Schlüsselbund. Hast du schon das andere Widget angemeldet, entfällt dieser Schritt.
8. Danach kannst du eine Vorschau ansehen. Tippe auf **Fertig**.
9. Geh auf den Home-Bildschirm. Tippe lange auf eine freie Stelle, dann oben links auf **+** (bzw. **Bearbeiten › Widget hinzufügen**).
10. Suche **Scriptable**, wähle eine Größe (klein, mittel, groß) und tippe auf **Widget hinzufügen**.
11. Tippe auf das neue Widget (noch im Bearbeiten-Modus). Bei **Script** wählst du **Livre**.
12. Bei **Parameter** schreibst du, was es zeigen soll: **ausgaben** (Ausgaben diesen Monat ohne Fixkosten, Vergleich mit dem Vormonat, wofür), **frei** (was bis zum Gehalt noch frei ist und was als Nächstes abgebucht wird), **buchungen** (die letzten Ausgaben). Leer lassen ist auch okay (dann zeigt es „ausgaben“).
13. Tippe daneben. Fertig. Mehrere Widgets mit verschiedenen Parametern gehen auch.

Für den Sperrbildschirm: Sperrbildschirm lange drücken › **Anpassen** › **Sperrbildschirm** › Feld unter der Uhr antippen › **Scriptable** › Widget wählen, dann antippen und wie oben **Livre** wählen.

Abmelden: In Scriptable auf **Livre** tippen › **Abmelden**.

Tippen auf das Widget öffnet Livre.
