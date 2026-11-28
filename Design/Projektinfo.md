# minga. – Projektinfo

HackaTUM 2026 · Challenge der Landeshauptstadt München „Happy vibes Munich“
Stand: 28.11.2026

- Live-Design (klickbar): https://claude.ai/artifact/Dni8Vg1VEgWAspX1PoiMzj
- Konzept-Doc: https://claude.ai/artifact/EnKuRZxNwrCVziTDpgbD4h

---

## 1. Die Challenge

**Aufgabe:** City Hero sein und Münchnern ein Lächeln ins Gesicht zaubern. Fokus auf das Positive, den Alltag romantisieren, Geschichten erzählen, die sonst niemand headlinet („Good News Detectives“).

**Bewertung der Stadt:**
- smart, neu, innovativ, attraktiv, nützlich – bringt alle zum Lächeln
- klarer Bezug zu München und den Bürgern
- darf noch nicht existieren (gegen https://stadt.muenchen.de/rathaus.html prüfen)
- responsives, funktionierendes MVP
- finaler Pitch bei der Abschlusszeremonie

**Jury-Kriterien:** Innovation/Ambition · UI/UX · Gesamtqualität (läuft von Anfang bis Ende, keine Bugs, gut gescoped) · Präsentation

**Daten der Stadt:** opendata.muenchen.de · Starter-Code: it-at-m.github.io/startercode-opendata-munich · opensource.muenchen.de

---

## 2. Die Idee

**minga. zeigt dir München von seiner schönsten Seite – kurz, lokal, positiv.**

Nachrichten sind meistens negativ, Social Media hält uns mit endlosen Feeds fest. minga. dreht das um:

- **Endlich statt endlos:** wenige, gute Inhalte pro Tag – dann „Bis morgen!“
- **Lokal statt global:** alles aus München, bevorzugt aus deinem Viertel
- **Kuratiert statt laut:** eine KI wählt nur Positives aus und fasst es kurz zusammen
- **Mitmachen statt nur lesen:** eigene Momente teilen, an der Tageschallenge teilnehmen
- **Belegbar statt erfunden:** jede Nachricht verlinkt die Quelle, jedes Stadtwunder nennt Open Data

**Warum minga. statt TikTok, Insta oder Nachrichten-Apps?** Lokale gute Nachrichten, Inspiration für neue Orte und Aktivitäten, die Lebensqualität in München sichtbar machen.

---

## 3. Die App – 4 Bereiche

### Start (Dashboard)
- „Servus!“ mit Datum und Wetter-Chip
- **Moment des Tages** als großes Bild mit Herz-Zähler
- **Tageschallenge** (z. B. „Sag einem Busfahrer ‚Servus‘“) mit Haken-Button, Teilnehmerzahl und **Viertel-Ranking**
- **Heute in München:** Bildkarten zum Seitwärts-Scrollen, öffnen direkt den Artikel
- Kacheln **Sonnenuntergang** (Sonnenbogen) und **Radverkehr** (Mini-Balken)
- **Lächel-Index** des Viertels (Ring)
- **In deinem Viertel:** Termine mit Datums-Kachel

### Neues (gute Nachrichten)
- Oben ein **mittiges Karussell zum Wischen**, Nachbarkarten schauen am Rand raus, Punkte darunter
- **Neueste Nachrichten:** Titel, Zeit, Kategorie, Bild rechts
- Antippen öffnet den **Artikel im Vollbild**: großes Bild, Kategorie-Pill, Titel, Quelle, „Original“-Button
- Im Artikel **links/rechts wischen** = vorherige/nächste Nachricht
- Kategorien: Wissenschaft, Politik, Kultur, Sport
- Quelle u. a. Rathaus Umschau, von der KI ausgewählt und in zwei Sätzen zusammengefasst

### Stadtwunder (Open Data)
- **Fakten & Tipps aus München:** mehrere quellenverlinkte Einträge mit passenden, lizenzierten München-Fotos und Bildnachweis; täglich wechselnde Auswahl aus Traditionen, lokalen Tipps und Zahlen, ergänzt um Radverkehr, Isar, Spielplätze, Freizeitbesuche und aktuelle Münchner Vornamen
- Nicht live angebundene Werte sind in den Fakten ausdrücklich als **Demo-Wert** gekennzeichnet.

### Moment des Tages
- Eigenen Moment schreiben, mit **Bild & Text**, anonym oder mit Namen
- **KI prüft** jeden Beitrag – Negatives wird freundlich abgelehnt
- Freigegebene Momente bekommen ein **„KI-geprüft“**-Badge

---

## 4. Designentscheidungen

- **Bottom-Navigation mit 4 Tabs** (Daumenzone), aktiver Tab in Münchner Gelb
- **Eine Farbe pro Bereich:** Violett (Challenge), Grün (Neues), Blau (Stadtwunder), Rosa (Moment)
- **Markenfarbe Münchner Gelb** `#FFC81E`, Text `#15161A`, Hintergrund `#F3F5F8`
- **Schrift:** Bricolage Grotesque (Überschriften), Inter (Text)
- **Große Karten mit runden Ecken**, Bilder vorn, Titel auf dunklem Verlauf
- **Wenig Text, viel Grafik** auf der Startseite
- **Neues angelehnt an News-Apps** (Karussell + Liste + Vollbild-Artikel mit Wischen)
- **KI sichtbar machen** (Hinweis im Formular, Badge am Beitrag) für Vertrauen
- Touch-Ziele ≥ 44 px, Kontraste nach WCAG

---

## 5. Datenquellen (Stadtwunder)

Stadt-Daten über die CKAN-API: `opendata.muenchen.de/api/3/action/datastore_search?resource_id=…`

| Karte | Quelle | Endpunkt / ID | Aktualität |
|---|---|---|---|
| Startseite: Sonnenuntergang | Open-Meteo | `api.open-meteo.com/v1/forecast?latitude=48.137&longitude=11.575&daily=sunrise,sunset,daylight_duration,sunshine_duration&timezone=Europe/Berlin` | live, kein Key |
| Radverkehr | Raddauerzählstellen – Tageswerte & Wetter | `1c67f607-b14d-4f1d-a0d0-003dcb60f7a1` | monatlich, **nicht live** |
| Vornamen | Vornamen von Nulljährigen München | [opendata.muenchen.de](https://opendata.muenchen.de/dataset/vornamen-von-neugeborenen) | jährlich; jeweils neuester Jahrgang |
| Isar | Gewässerkundlicher Dienst Bayern, Messstelle 16005701 | gkd.bayern.de (keine JSON-API) | alle 15 Min. |
| Spielplätze | Öffentliche Spielplätze München | `845ce3bd-ea80-4623-b51d-a30680175c22` | statisch |
| Freizeit | Monatszahlen Freizeit | `a5e6f0f9-8428-44a2-8f03-57d88c9ce6bc` | halbjährlich |

- Lizenz Stadt-Daten: Datenlizenz Deutschland – Namensnennung 2.0 → Quelle in der App nennen
- Endpunkte stammen von den Datensatz-Seiten, live getestet wurden sie noch nicht
- Raddaten: „letzte veröffentlichte Woche“ zeigen, nicht „gestern“
- Alle Zahlen im Design sind **Demo-Werte**

---

## 6. MVP vs. Ausblick

| Im MVP (bis zum Pitch) | Ausblick (letzte Folie) |
|---|---|
| Responsive Web-App mit den 4 Bereichen | Punkte gegen Rabatte/Gutscheine bei Münchner Läden |
| Onboarding: Viertel auswählen | Kontakte: sehen, wer wo unterwegs ist |
| Moment einreichen mit KI-Prüfung | Große Event-Karte pro Viertel |
| Neues mit Karussell, Liste, Wisch-Artikel | Likes und Kommentare |
| Tageschallenge mit Zähler und Viertel-Ranking | Push am Morgen |
| Stadtwunder mit Open Data | Lächel-Index als Dashboard für die Stadt |

---

## 7. Pitch (3 Minuten)

1. **Hook (20 s):** eine echte kleine Geschichte aus der U2, die sonst niemand erzählt hätte
2. **Problem (20 s):** Nachrichten negativ, Feeds endlos, das Schöne geht unter
3. **Demo (90 s):** durch die vier Bereiche tippen; Publikum reicht per QR-Code live einen Moment ein
4. **Warum anders (30 s):** endlich, lokal, kuratiert, echte Daten der Stadt
5. **Ausblick (20 s):** Lächel-Index für die Stadt, Push am Morgen, Rabatte

**Schlusssatz:** „minga. – weil München jeden Tag ein bisschen schöner ist, als man denkt.“

---

## 8. Risiken

| Risiko | Lösung |
|---|---|
| Rathaus Umschau gibt es schon | Mehrwert = Kuratieren + Momente + Daten + Challenge, im Pitch klar sagen |
| Keine echten Momente in der Demo | Publikum per QR-Code live einreichen lassen |
| Zu viele Features | strikt beim MVP bleiben |
| Bugs im Pitch | Demo mehrmals proben, Backup-Video + Screenshots |
| Daten nicht live (Rad, Freizeit) | Zeitraum ehrlich anzeigen |

---

## 9. Dateien in diesem Ordner

- `Main.dc.html` – komplette App (alle Tabs, Logik, Demo-Daten)
- `Screen-*.dc.html` – Einzel-Screens
- `Designentscheidungen.dc.html`, `Datenquellen.dc.html` – Boards
- `canvas.json` – Anordnung auf dem Canvas
- `.dc.html` läuft im Claude-Design-Editor, nicht direkt im Browser → zum Ansehen den Live-Link nutzen
