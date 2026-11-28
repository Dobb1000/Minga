# minga.

Die Social-App nur für München, in der es nur um gute Momente geht:
ein Foto am Tag, lokal pro Viertel, durch KI positiv gehalten und mit Open-Data-Fakten der Stadt ergänzt.

**Stack:** Next.js 16 (App Router, Tailwind 4) · Supabase (Auth, Postgres + RLS, Storage, Edge Functions) · Vercel

## Setup (einmalig)

```bash
npm install
cp .env.example .env.local        # URL + Publishable Key aus Supabase eintragen
```

### Supabase-Projekt

1. Projekt auf supabase.com anlegen.
2. **Auth → Providers → Email:** für den Hackathon *Confirm email* ausschalten.
3. CLI verbinden und Schema pushen:
   ```bash
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase db push --include-seed   # Schema + Demo-Daten
   ```
4. KI-Filter deployen:
   ```bash
   npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
   npx supabase functions deploy moderate-post
   ```
   Ohne API-Key werden Posts automatisch freigegeben (Dev-Modus).
5. Optional: Foto des Tages automatisch wählen: `pg_cron` aktivieren und `supabase/optional/cron.sql` im SQL-Editor ausführen.
   Manuell zum Testen: `select public.pick_photos_of_the_day(current_date);`

### Starten

```bash
npm run dev      # http://localhost:3000
```

Auf dem Handy testen: gleiche WLAN, `http://<laptop-ip>:3000` (Kamera-Upload geht auch über die Dateiauswahl).

### Deploy (Vercel)

Repo in Vercel importieren und die beiden `NEXT_PUBLIC_SUPABASE_*`-Variablen setzen. Fertig, jeder Push deployt.

## Struktur

```
src/app/
  page.tsx            Feed (eigener Moment vorne, Foto des Tages, Fakt, Viertel/München)
  post/               Moment posten → Upload → KI-Check
  viertel/            „Im Viertel“: Wochen-Highlights, Events, Fakten
  profil/             Streak, Punkte, Gutscheine einlösen, eigene Posts
  login/              Login / Registrierung (mit Viertel-Auswahl)
src/components/       AuthProvider, AppShell (Nav), PostCard, Comments, UI
src/lib/              Supabase-Client, Typen, Helfer (Bild-Kompression, Datum)
supabase/
  migrations/         Schema, RLS, Trigger (Streak/Punkte), Storage, RPCs
  functions/moderate-post/   KI-Filter (Claude Vision, JSON-Verdict)
  seed.sql            Demo-Daten (Platzhalter, durch Open Data ersetzen)
```

## Spielregeln (in der DB umgesetzt)

- **1 Post pro Tag** (Unique-Index; abgelehnte Posts zählen nicht)
- Posts sind erst nach KI-Freigabe für andere sichtbar (RLS)
- **Punkte:** +10 pro freigegebenem Moment, + Streak-Bonus (2 × Streak, max. +14), +1 pro erhaltenem Like
- Punkte/Status können vom Client nicht manipuliert werden (Spalten-Grants, Updates nur über Trigger/Edge Function)
- Gutscheine über `redeem_reward()` (prüft Punkte atomar, gibt Code zurück)

## TODO / Ideen

- [ ] Echte Open-Data-Fakten importieren (opendata.muenchen.de → `facts`)
- [ ] Echte Events für „Im Viertel“
- [ ] Kommentare ebenfalls moderieren
- [ ] Wochenzusammenfassung als eigene Ansicht / Push
- [ ] App-Icons für PWA (`public/`)
