# Livre einrichten

0. **Projekt:** github.com/livre-app/livre-app.github.io (Organisation `livre-app`, öffentlich). Der Projektname muss genau so lauten, damit die Adresse nur https://livre-app.github.io/ heißt.
1. **Ins Internet stellen:** im Projekt Settings › Pages. Bei Source "Deploy from a branch", bei Branch "main" und "/ (root)" wählen, dann Save. Nach ein bis zwei Minuten läuft Livre unter https://livre-app.github.io/
2. **Datenbank:** supabase.com/dashboard › Projekt armoire › SQL Editor › New query. Den Inhalt von `supabase/setup.sql` einfügen und auf Run tippen. Es erscheint "Success".
3. **Adresse freigeben:** im selben Projekt Authentication › URL Configuration › Redirect URLs › Add URL: `https://livre-app.github.io/`. Die Site URL nicht ändern.
4. **Auf den Startbildschirm:** die Adresse in Safari öffnen, Teilen › Zum Home-Bildschirm. Danach mit dem Konto aus armoire oder Lumi anmelden.
   Weitere Personen machen nur diesen Schritt, mit ihrem eigenen Konto. Jede Person sieht nur ihre eigenen Finanzen.
5. **Preise aus Shop-Links laden** (nur, wenn der Link-Import in armoire noch nicht eingerichtet ist): supabase.com/dashboard › Projekt armoire › Edge Functions › neue Funktion im Editor anlegen, Name genau `import`. Den Beispieltext löschen, den Inhalt von github.com/Marv1n120/Armoire/blob/main/supabase/functions/import/index.ts einfügen, Deploy tippen. "Verify JWT" bleibt an.

Bankdateien (CSV) nie in dieses Projekt hochladen, es ist öffentlich.
