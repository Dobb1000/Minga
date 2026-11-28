-- Demo-Daten (lokal: läuft bei `supabase db reset`;
-- remote: `npx supabase db push --include-seed` oder im SQL-Editor ausführen)
-- ⚠️ Fakten/Events sind PLATZHALTER – durch echte Daten von opendata.muenchen.de ersetzen!

insert into public.facts (district_id, text, source) values
  (null, 'Platzhalter: Hier steht ein echter Fakt aus dem Open-Data-Portal, z. B. zu Radzählstellen.', 'opendata.muenchen.de'),
  (3,    'Platzhalter: Fakt zur Maxvorstadt aus den Stadtbezirks-Daten.', 'opendata.muenchen.de'),
  (5,    'Platzhalter: Fakt zu Au-Haidhausen, z. B. Anzahl Spielplätze.', 'opendata.muenchen.de');

insert into public.events (district_id, title, description, location, starts_at, url) values
  (3, 'Demo: Kunstspaziergang', 'Platzhalter-Event für „Im Viertel“.', 'Kunstareal', now() + interval '1 day', null),
  (5, 'Demo: Nachbarschaftsflohmarkt', 'Platzhalter-Event für „Im Viertel“.', 'Weißenburger Platz', now() + interval '3 days', null),
  (null, 'Demo: Stadtweites Event', 'Wird in allen Vierteln angezeigt.', 'München', now() + interval '2 days', null);

insert into public.rewards (title, partner, description, cost_points) values
  ('Gratis Breze', 'Bäckerei ums Eck (Demo)', 'Eine frische Breze zum Frühstück.', 50),
  ('10 % auf Kaffee', 'Café im Viertel (Demo)', 'Einmalig 10 % auf ein Heißgetränk.', 80),
  ('Freier Eintritt Freibad', 'Stadtwerke (Demo)', 'Platzhalter-Reward.', 200);
