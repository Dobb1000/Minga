-- Demo-Daten (lokal: `supabase db reset`; remote: im SQL-Editor ausführen)
-- ⚠️ Alles Beispielinhalte – vor dem Pitch durch echte Meldungen ersetzen.

insert into public.news (category, title, summary, body, source, source_url, published_at) values
  ('Wissenschaft', 'Münchner Forschende entwickeln eine Idee, die vielen hilft',
   'Zwei Sätze, von der KI zusammengefasst: was passiert ist und warum es gut ist.',
   'Ein Team aus München hat etwas geschafft, das im Alltag spürbar wird. Die KI erzählt es kurz und verständlich.',
   'TU München', 'https://www.tum.de', now() - interval '4 minutes'),
  ('Politik', 'Stadtrat beschließt neue Bäume für dein Viertel',
   'Kurz und positiv erzählt, mit Link zur Meldung aus der Rathaus Umschau.',
   'Welche Straßen grüner werden, wann gepflanzt wird und was das für dein Viertel bedeutet.',
   'Rathaus Umschau', 'https://stadt.muenchen.de/rathaus/rathaus-umschau.html', now() - interval '29 minutes'),
  ('Kultur', 'Kostenloses Konzert am Wochenende im Park',
   'Wo, wann und warum es sich lohnt – in zwei Sätzen.',
   'Programm, Uhrzeit und der beste Platz zum Zuhören. Eintritt frei, einfach vorbeikommen.',
   'Kulturreferat', null, now() - interval '1 hour'),
  ('Sport', 'Jugendteam aus Giesing gewinnt das Turnier',
   'Eine Geschichte, die sonst niemand erzählt.',
   'Wie das Team zusammengewachsen ist und warum das halbe Viertel am Spielfeldrand stand.',
   'Sportamt', null, now() - interval '2 hours'),
  ('Politik', 'Neuer Spielplatz in Schwabing-West eröffnet',
   'Mit Kletterturm, Wasserspiel und Bänken für die Großen.',
   'Wo er liegt, was es dort gibt und ab wann er offen ist.',
   'Rathaus Umschau', null, now() - interval '3 hours');

insert into public.challenges (day, text) values
  (public.today_munich() - 1, 'Bedank dich bei jemandem, der für die Stadt arbeitet.'),
  (public.today_munich(),     'Sag einem Busfahrer „Servus“.'),
  (public.today_munich() + 1, 'Setz dich 5 Minuten auf eine Parkbank und schau einfach.'),
  (public.today_munich() + 2, 'Kauf deine Breze heute beim Bäcker ums Eck.');

insert into public.events (district_id, title, location, starts_at) values
  (4, 'Adventsmarkt im Viertel',        'Elisabethplatz',   date_trunc('day', now()) + interval '15 hours'),
  (4, 'Lauftreff im Luitpoldpark',      'für alle',         date_trunc('day', now()) + interval '1 day 10 hours'),
  (4, 'Lesung in der Stadtbibliothek',  'Eintritt frei',    date_trunc('day', now()) + interval '2 days 19 hours'),
  (null, 'Christkindlmarkt am Marienplatz', 'Altstadt',     date_trunc('day', now()) + interval '1 day 11 hours');

-- Ein paar Momente, damit die Demo nicht leer ist
insert into public.moments (district_id, text, author_name) values
  (17, 'Kartentricks in der U2 – der ganze Waggon hat gelacht.', null),
  (1,  'Der Hofgarten war heute Morgen voller Nebel, und ein Saxofonist hat unter den Arkaden gespielt.', null),
  (4,  'Meine Nachbarin hat für das ganze Haus Plätzchen vor die Türen gestellt.', 'Lena');
update public.moments set hearts = 248 where text like 'Kartentricks%';
update public.moments set hearts = 57  where text like 'Der Hofgarten%';
update public.moments set hearts = 31  where text like 'Meine Nachbarin%';
