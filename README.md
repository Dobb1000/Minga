# minga.

**minga. zeigt dir München von seiner schönsten Seite – kurz, lokal, positiv.**
HackaTUM 2026 · Challenge der Landeshauptstadt München „Happy vibes Munich“

Design & Konzept: [`Design/`](Design/) (Projektinfo, Designentscheidungen, klickbarer Mock)

## Die 4 Bereiche

| Tab | Inhalt |
|---|---|
| **Start** | Servus + Wetter, Moment des Tages (Herzen), Tageschallenge mit Viertel-Ranking, „Heute in München“, Sonnenuntergang & Radverkehr, Lächel-Index, Termine im Viertel, „Bis morgen!“ |
| **Neues** | Karussell zum Wischen, Neueste Nachrichten, Vollbild-Artikel (links/rechts wischen) |
| **Stadtwunder** | Sonnenbogen (live, Open-Meteo), Radverkehr (Open Data, Fallback Demo), Isar, Spielplätze, Freizeit |
| **Moment** | Eigenen Moment (Text + Foto, anonym oder mit Name) teilen, Pinnwand optional nach Viertel filtern, KI-Prüfung, „KI-geprüft“-Badge |

Login ist optional: Ohne Konto wählt man beim ersten Öffnen sein Viertel und kann alles nutzen (Momente: beliebig viele).
Mit Konto (Avatar oben rechts) gibt's Profil mit Statistik, Streak, Abzeichen, „Meine Momente“ und Einstellungen.

| Screen | Route |
|---|---|
| Login (E-Mail/Passwort, Google, Passwort vergessen) | `/login` |
| Registrieren (Profilbild, Viertel-Chips) | `/registrieren` |
| Profil | `/profil` |
| Einstellungen (gespeichert in `profiles`) | `/einstellungen` |

**Stack:** Next.js 16 · Tailwind 4 · Supabase (Postgres + RLS, Storage, Edge Function) · Vercel

## Setup

```bash
npm install
cp .env.example .env.local      # URL + Publishable Key eintragen
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push --remote --include-seed
npm run dev
```

## Auth einrichten (Supabase-Dashboard)

- **Authentication → Sign In / Providers → Email:** „Confirm email“ aus (fürs MVP)
- **Authentication → URL Configuration:** Site URL = Vercel-URL, Redirect URLs: `http://localhost:3000/**` und `https://<vercel-url>/**` (für „Passwort vergessen“ und Google/Apple)
- **Google:** unter Sign In / Providers aktivieren (Client-ID/Secret aus der Google Cloud Console, Redirect-URI `https://<project-ref>.supabase.co/auth/v1/callback`).

## Eigene Momente löschen

Damit eingeloggte Nutzer eigene Momente löschen können, muss die Edge Function bereitgestellt sein:

```bash
npx supabase functions deploy delete-moment
```

## KI-Filter (optional)

Standardmäßig **aus**: Momente werden sofort freigegeben. Anschalten:

```bash
npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
npx supabase functions deploy moderate-post
```
Beim nächsten KI-Aufruf werden auch bereits vorhandene Momente einmalig nach Schimpfwörtern durchsucht und Treffer samt Foto gelöscht.
Im SQL-Editor aktivieren: `update public.app_settings set moderation_enabled = true;`

### News-Prüfung (`moderate-news`)

Mit KI-Filter an erscheint eine Nachricht erst, wenn die KI sie freigegeben hat: positiver Grundton
(Score ≥ 6/10), seriös, München-Bezug, keine Werbung/Wahlkampf/Privatdaten, kein Prompt-Injection-Versuch.
Neue oder geänderte News stehen automatisch auf „wartet“.

```bash
npx supabase db push --remote                 # Spalten status/positivity/concerns + Trigger + RLS
npx supabase functions deploy moderate-news --no-verify-jwt
```
Dann **Admin → Inhalte → Nachrichten → „Alle News von der KI prüfen“** (auch nach `news_muenchen.sql`).
Einzelne News lassen sich dort neu prüfen, manuell freigeben oder sperren.

Injection-Schutz: Unicode-Normalisierung + Filter für versteckte Zeichen und bekannte Muster, Nachricht
JSON-kodiert in `<news_item>` (`<`/`>` kodiert), Structured Output, Canary-Prüfcode, Entscheidung im Code,
bei Fehlern nie automatisch freigeben. Testen: `node scripts/test-news-moderation.mjs` (nur Filter) bzw.
`ANTHROPIC_API_KEY=… node scripts/test-news-moderation.mjs` (mit KI).

### Schimpfwörter

Momente (und News) mit Schimpfwörtern werden immer abgelehnt – in jeder Sprache. Zwei Stufen:
`supabase/functions/_shared/profanity.mjs` (harte Liste, erkennt auch f*ck, f4ck, f u c k, kyrillische Doppelgänger,
fremde Schriften) und der Prompt (KI übersetzt jeden Text ins Deutsche und meldet `profanity`). Der Profilname wird mitgeprüft.

## Push-Benachrichtigungen

```bash
npx supabase db push --remote                              # Tabelle push_subscriptions + RPCs
npx supabase secrets set --env-file supabase/.env.push     # VAPID-Schlüssel (Datei ist gitignored)
npx supabase functions deploy send-push --no-verify-jwt
```
Nutzer:innen aktivieren Push unter **Profil → Einstellungen → Push-Benachrichtigungen** (iPhone: nur in der
installierten App, ab iOS 16.4). Senden/Testen: **Admin → Push** („Nur meine Geräte“ zum Testen, sonst alle oder
nach Einstellung Morgen-Push/Challenge/Momente).

## Termine von muenchen.de

`import-events` lädt die Listen Familie/Kinder, Feste, Freizeit und Ausstellungen von muenchen.de, die KI wählt die
schönsten der nächsten 14 Tage aus, bewertet sie (Score 1–10) und ordnet sie einem Stadtbezirk zu. Start zeigt pro
Viertel die 3 besten nächsten. Auslösen: **Admin → Inhalte → Termine → „Termine von muenchen.de holen“**.

```bash
npx supabase db push --remote
npx supabase functions deploy import-events --no-verify-jwt
```

## Inhalte pflegen

Im Supabase Table Editor:
- `news` – gute Nachrichten (Kategorie: Wissenschaft/Politik/Kultur/Sport, `summary` = 2 Sätze, `source_url` = Link „Original“)
- `challenges` – eine Challenge pro Tag (`day`, `text`)
- `events` – Termine pro Viertel (`district_id` leer = ganz München)

## Struktur

```
src/app/
  page.tsx           Start
  neues/             Neues (Karussell, Liste, Artikel)
  wunder/            Stadtwunder
  moment/            Moment des Tages
  api/wunder/        Open-Meteo + Raddaten (mit Demo-Fallback)
src/components/      Shell (Header/Nav), Viertel-Auswahl, Artikel-Viewer, Icons
src/lib/             Supabase-Client, Typen, Farben, Viertel
supabase/migrations  Schema, RLS, RPCs (Challenge, Lächel-Index, Herzen)
supabase/functions/  moderate-post (KI-Filter Momente), moderate-news (KI-Prüfung News), send-push, _shared/profanity
```

## Offen

- [ ] Echte Nachrichten (Rathaus Umschau → KI-Zusammenfassung) statt Beispielinhalte
- [ ] Isar-Temperatur, Spielplätze, Freizeit live anbinden (aktuell Demo, im UI markiert)
- [ ] Raddaten-Endpunkt live testen (Feldnamen im Route-Handler prüfen)
