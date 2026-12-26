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
