# Fixum einrichten

1. **Ins Internet stellen:** github.com/Marv1n120/Fixum › Settings › Pages. Bei Source "Deploy from a branch", bei Branch "main" und "/ (root)" wählen, dann Save. Nach ein bis zwei Minuten läuft Fixum unter https://marv1n120.github.io/Fixum/
2. **Datenbank:** supabase.com/dashboard › Projekt armoire › SQL Editor › New query. Den Inhalt von `supabase/setup.sql` einfügen und auf Run tippen. Es erscheint "Success".
3. **Adresse freigeben:** im selben Projekt Authentication › URL Configuration › Redirect URLs › Add URL: `https://marv1n120.github.io/Fixum/`. Die Site URL nicht ändern.
4. **Auf den Startbildschirm:** die Adresse in Safari öffnen, Teilen › Zum Home-Bildschirm. Danach mit dem Konto aus armoire oder Lumi anmelden.

Bankdateien (CSV) nie in dieses Projekt hochladen, es ist öffentlich.
