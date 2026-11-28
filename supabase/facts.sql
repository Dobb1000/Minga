-- Nur die Fakten-Tabelle (deine news/challenges sind schon da, die NICHT nochmal ausführen)
create table if not exists public.facts (
  id bigint generated always as identity primary key,
  text text not null,
  source text
);

alter table public.facts enable row level security;
drop policy if exists "facts lesbar" on public.facts;
create policy "facts lesbar" on public.facts for select using (true);

insert into public.facts (text, source) values
  ('Der Englische Garten ist mit rund 3,7 km² größer als der Central Park in New York.', 'Stadt München'),
  ('In der Eisbachwelle im Englischen Garten wird das ganze Jahr über gesurft, auch bei Schnee.', 'minga. Redaktion'),
  ('Das erste Oktoberfest fand 1810 zur Hochzeit von Kronprinz Ludwig und Therese statt.', 'Stadt München'),
  ('Das Glockenspiel am Rathaus besteht aus 43 Glocken und 32 lebensgroßen Figuren.', 'Stadt München'),
  ('Den Viktualienmarkt gibt es seit 1807. Damals zog er vom Marienplatz an seinen heutigen Standort.', 'Stadt München'),
  ('In der Frauenkirche zeigt der „Teufelstritt“ einen Fußabdruck, um den sich eine alte Legende rankt.', 'minga. Redaktion'),
  ('Die Isar wurde zwischen 2000 und 2011 auf mehreren Kilometern renaturiert.', 'Stadt München');