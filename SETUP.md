# Livre einrichten

0. **Umbenennen:** github.com/Marv1n120/Fixum › Settings › General. Bei "Repository name" `Livre` eintragen und Rename tippen. Ganz unten auf derselben Seite unter "Danger Zone" bei "Change repository visibility" auf Public stellen (kostenloses GitHub zeigt nur öffentliche Projekte im Internet; im Projekt liegen keine Finanzdaten).
1. **Ins Internet stellen:** github.com/Marv1n120/Livre › Settings › Pages. Bei Source "Deploy from a branch", bei Branch "main" und "/ (root)" wählen, dann Save. Nach ein bis zwei Minuten läuft Livre unter https://marv1n120.github.io/Livre/
2. **Datenbank:** supabase.com/dashboard › Projekt armoire › SQL Editor › New query. Den Inhalt von `supabase/setup.sql` einfügen und auf Run tippen. Es erscheint "Success".
3. **Adresse freigeben:** im selben Projekt Authentication › URL Configuration › Redirect URLs › Add URL: `https://marv1n120.github.io/Livre/`. Die Site URL nicht ändern.
4. **Auf den Startbildschirm:** die Adresse in Safari öffnen, Teilen › Zum Home-Bildschirm. Danach mit dem Konto aus armoire oder Lumi anmelden.
   Weitere Personen machen nur diesen Schritt, mit ihrem eigenen Konto. Jede Person sieht nur ihre eigenen Finanzen.
5. **Preise aus Shop-Links laden** (nur, wenn der Link-Import in armoire noch nicht eingerichtet ist): supabase.com/dashboard › Projekt armoire › Edge Functions › neue Funktion im Editor anlegen, Name genau `import`. Den Beispieltext löschen, den Inhalt von github.com/Marv1n120/Armoire/blob/main/supabase/functions/import/index.ts einfügen, Deploy tippen. "Verify JWT" bleibt an.

Bankdateien (CSV) nie in dieses Projekt hochladen, es ist öffentlich.
