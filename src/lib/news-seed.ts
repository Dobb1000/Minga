// Standard-Nachrichten für „Alle löschen & neu laden“ im Admin.
// Erzeugt aus supabase/news_muenchen.sql – dort pflegen und neu erzeugen.
import type { Category } from "./types";

export type NewsSeed = {
  category: Category;
  title: string;
  summary: string;
  body: string;
  source: string;
  source_url: string | null;
  district_id: number | null;
  published_at: string;
};

export const NEWS_SEED: NewsSeed[] = [
  {
    "category": "Kultur",
    "title": "Der Christkindlmarkt hat schon geöffnet",
    "summary": "Am Marienplatz duftet es schon seit dem 20. November nach Glühwein und gebrannten Mandeln. Bis Heiligabend kannst du über 130 Standl entdecken.",
    "body": "Dieses Jahr ging es früher los als sonst: Der Christkindlmarkt rund um den Marienplatz läuft vom 20. November bis zum 24. Dezember. Rund 137 Standl verkaufen Krippenfiguren, Christbaumschmuck, Handwerk und Leckereien. Seit 1972 steht der Markt am Marienplatz und gehört für viele Münchnerinnen und Münchner einfach zum Advent dazu.",
    "source": "muenchen.de",
    "source_url": "https://www.muenchen.de/christkindlmarkt",
    "district_id": 1,
    "published_at": "2026-11-28 08:00+01"
  },
  {
    "category": "Kultur",
    "title": "Tollwood: Winterfestival mit freiem Eintritt",
    "summary": "Auf der Theresienwiese läuft wieder das Tollwood-Winterfestival. Der Eintritt ist frei, und auch die meisten Kulturveranstaltungen kosten nichts.",
    "body": "Vom 24. November bis 23. Dezember verwandelt sich die Theresienwiese in ein Winterdorf mit Markt der Ideen, Musik, Theater und Essensständen. Der Eintritt aufs Gelände ist frei, und über 90 Prozent der Kulturprogramme kannst du ohne Ticket besuchen. Ein schöner Ort, um mit Freundinnen und Freunden in den Advent zu starten.",
    "source": "muenchen.de",
    "source_url": "https://www.muenchen.de/veranstaltungen/tollwood-winterfestival-2026",
    "district_id": 2,
    "published_at": "2026-11-27 18:00+01"
  },
  {
    "category": "Politik",
    "title": "150 neue Bäume für die Altstadt",
    "summary": "Die Stadt hat 150 neue Standorte für Bäume in der Altstadt gefunden. Die ersten werden in der Sendlinger Straße gepflanzt.",
    "body": "Mehr Schatten, bessere Luft und schönere Plätze: In der Altstadt sollen an 150 neuen Stellen Bäume wachsen. Den Anfang macht die Sendlinger Straße, wo ab Herbst 2026 gepflanzt wird. Die neuen Bäume helfen, die Innenstadt an heißen Sommertagen kühler zu halten.",
    "source": "Landeshauptstadt München",
    "source_url": "https://stadt.muenchen.de/news/150-neue-baumstandorte-in-der-altstadt.html",
    "district_id": 1,
    "published_at": "2026-11-26 10:00+01"
  },
  {
    "category": "Politik",
    "title": "München ist Deutschlands lebenswerteste Stadt",
    "summary": "Im Quality-of-Life-Ranking des Magazins Monocle landet München weltweit auf Platz 9. Damit ist es die beste deutsche Stadt in der Liste.",
    "body": "Das Magazin Monocle vergleicht jedes Jahr, wie gut es sich in Städten auf der ganzen Welt leben lässt, etwa bei Nahverkehr, Grünflächen, Kultur und Sicherheit. 2026 kam München auf Platz 9 und hat damit alle anderen deutschen Städte hinter sich gelassen.",
    "source": "Landeshauptstadt München, Wirtschaftsförderung",
    "source_url": "https://stadt.muenchen.de/lhm-ms-wirtschaftsfoerderung/aktuelles/meldungen.html",
    "district_id": null,
    "published_at": "2026-11-25 09:00+01"
  },
  {
    "category": "Wissenschaft",
    "title": "Rekord: 20 Spitzenforschende an der LMU",
    "summary": "So viele LMU-Forschende wie noch nie stehen auf der Liste der „Highly Cited Researchers“. Ihre Arbeiten werden weltweit besonders oft zitiert.",
    "body": "Die Liste zeigt jedes Jahr, wessen Studien andere Forschende auf der Welt am häufigsten aufgreifen. 2026 sind 20 Wissenschaftlerinnen und Wissenschaftler der LMU dabei, so viele wie nie zuvor. Für München als Forschungsstadt ist das ein starkes Zeichen.",
    "source": "LMU München",
    "source_url": "https://www.lmu.de/de/newsroom/newsuebersicht/news/20-highly-cited-researchers-rekord-fuer-die-lmu-e9bc270a.html",
    "district_id": 3,
    "published_at": "2026-11-18 11:00+01"
  },
  {
    "category": "Sport",
    "title": "Bayern-Amateure gewinnen das Derby",
    "summary": "Die zweite Mannschaft des FC Bayern hat das Derby gegen 1860 mit 4:2 gewonnen. Seit neun Spielen ist das Team jetzt ungeschlagen.",
    "body": "Die Hinrunde der FC Bayern Amateure kann sich sehen lassen: Neun Spiele in Folge ohne Niederlage, dazu ein 4:2 im Stadtderby gegen den TSV 1860. Die jungen Spieler zeigen, wie viel Talent in München nachwächst.",
    "source": "FC Bayern München",
    "source_url": "https://fcbayern.com/de/news/2026/11/amateure-hinrunde-im-rueckblick",
    "district_id": null,
    "published_at": "2026-11-24 20:00+01"
  },
  {
    "category": "Wissenschaft",
    "title": "Preis für einen Pionier der MRT",
    "summary": "TUM-Professor Axel Haase bekommt den Otto-Stern-Preis. Ohne seine Forschung wären schnelle MRT-Aufnahmen, wie wir sie heute kennen, kaum möglich.",
    "body": "Axel Haase hat ein Verfahren mitentwickelt, das Bilder aus dem Magnetresonanztomografen viel schneller macht. Davon profitieren jeden Tag Patientinnen und Patienten in Kliniken auf der ganzen Welt. Jetzt wurde er dafür mit dem Otto-Stern-Preis ausgezeichnet.",
    "source": "Technische Universität München",
    "source_url": "https://www.bioengineering.tum.de/en/news",
    "district_id": null,
    "published_at": "2026-11-09 12:00+01"
  },
  {
    "category": "Wissenschaft",
    "title": "Neues Zentrum für Mini-Organe in Garching",
    "summary": "Die TUM hat in Garching ein Zentrum für Organoid-Forschung eröffnet. Dort wachsen winzige Organmodelle, die Medizin und Medikamententests verbessern sollen.",
    "body": "Organoide sind kleine, im Labor gezüchtete Modelle echter Organe. Mit ihnen lassen sich Krankheiten besser verstehen und neue Medikamente testen. Im neuen TUM Center for Organoid Systems arbeiten dafür Forschende aus vielen Fächern zusammen.",
    "source": "Technische Universität München",
    "source_url": "https://www.bioengineering.tum.de/en/news",
    "district_id": null,
    "published_at": "2026-10-05 10:00+02"
  },
  {
    "category": "Wissenschaft",
    "title": "Superkleber aus Mistelbeeren",
    "summary": "Forschende der TUM haben einen natürlichen Klebstoff aus Mistelbeeren untersucht. Er ist erstaunlich stark und könnte einmal Kunststoffkleber ersetzen.",
    "body": "Mistelbeeren enthalten eine klebrige Masse, mit der die Pflanze ihre Samen an Bäumen festhält. Ein Team der TUM hat herausgefunden, wie leistungsfähig dieser Naturkleber ist. Vielleicht wird daraus eines Tages ein umweltfreundlicher Kleber.",
    "source": "Technische Universität München",
    "source_url": "https://www.bioengineering.tum.de/en/news",
    "district_id": null,
    "published_at": "2026-09-24 10:00+02"
  },
  {
    "category": "Politik",
    "title": "Tram 25 fährt wieder ganz normal",
    "summary": "Fast drei Monate lang gab es Ersatzbusse, jetzt rollt die Tram 25 wieder zwischen Silberhornstraße und Max-Weber-Platz. Die Bauarbeiten wurden pünktlich fertig.",
    "body": "Seit August wurden zwischen Rosenheimer Platz und Carl-Amery-Platz auf rund 900 Metern neue Gleise verlegt, die alten waren etwa 30 Jahre alt. Am Carl-Amery-Platz gibt es außerdem vier neue Wartehäuschen. Seit dem 23. November fährt die Linie wieder regulär, gut für alle in Haidhausen und Giesing.",
    "source": "Abendzeitung München",
    "source_url": "https://www.abendzeitung-muenchen.de/muenchen/das-ist-gut/bauarbeiten-beendet-tram-25-faehrt-wieder-regulaer-art-1174698",
    "district_id": 5,
    "published_at": "2026-11-20 14:00+01"
  },
  {
    "category": "Kultur",
    "title": "Lesen statt Löschen: Feuerwehr liest Kindern vor",
    "summary": "Zum bundesweiten Vorlesetag haben Münchner Feuerwehrleute in der Stadtbibliothek rund 80 Kindern vorgelesen. Danach durften die Kinder ins Feuerwehrauto klettern.",
    "body": "Berufs- und Freiwillige Feuerwehr haben zusammen mit den Lesefüchsen und der Münchner Stadtbibliothek aus „Die Tierfeuerwehr“ vorgelesen. Die Kinder konnten alles fragen, was sie über die Arbeit bei der Feuerwehr wissen wollten. Zum Schluss ging es raus zum Löschfahrzeug, wo sie im Führerhaus sitzen und die Ausrüstung anschauen durften.",
    "source": "Abendzeitung München",
    "source_url": "https://www.abendzeitung-muenchen.de/muenchen/das-ist-gut/lesen-statt-loeschen-muenchner-feuerwehr-begeistert-kinder-beim-vorlesetag-art-1175147",
    "district_id": null,
    "published_at": "2026-11-23 12:30+01"
  },
  {
    "category": "Kultur",
    "title": "Plätzchen backen für Menschen ohne Zuhause",
    "summary": "Die Obdachlosenhilfe Aktion Brücke sucht Menschen, die Weihnachtsplätzchen backen. Verteilt werden sie an jedem Adventssonntag an fünf Stellen in München.",
    "body": "Wer mitmachen will, backt zu Hause und schickt die Plätzchen an Aktion Brücke in Germering oder bringt sie dienstags und samstags vorbei. Ganze Nüsse und Alkohol im Teig sollen weggelassen werden. Auch Geldspenden helfen: Geplant sind rund 2.000 Weihnachtsgeschenke und eine Feier für 500 Gäste.",
    "source": "Abendzeitung München",
    "source_url": "https://www.abendzeitung-muenchen.de/muenchen/das-ist-gut/fuer-den-guten-zweck-fleissige-weihnachtsbaeckerinnen-und-weihnachtsbaecker-gesucht-art-1171108",
    "district_id": null,
    "published_at": "2026-11-15 19:45+01"
  },
  {
    "category": "Kultur",
    "title": "Neues Zuhause für die letzten Wildpferde",
    "summary": "Der Tierpark Hellabrunn bekommt 100.000 Euro für ein neues Gehege der Przewalski-Pferde. Im Juni kam dort das erste Fohlen seit zehn Jahren zur Welt.",
    "body": "Przewalski-Pferde gelten als die letzten echten Wildpferde und sind stark bedroht. Bisher teilten sie sich ihr Gehege mit Trampeltieren, deshalb konnte keine der beiden Arten Nachwuchs bekommen. Mit der Spende der Stadtsparkasse wird die Anlage jetzt umgebaut, eine neue Zuchtgruppe gibt es schon.",
    "source": "Abendzeitung München",
    "source_url": "https://www.abendzeitung-muenchen.de/muenchen/das-ist-gut/wilde-hoffnung-von-muenchens-tierpark-hellabrunn-ueppiger-scheck-rettet-die-letzten-wildpferde-der-welt-art-1164526",
    "district_id": 19,
    "published_at": "2026-10-10 14:00+02"
  },
  {
    "category": "Sport",
    "title": "Hunde im Freibad: 900 Fellnasen, 4.500 Euro für den Tierschutz",
    "summary": "Zum Saisonende durften Hunde im Dante- und im Ungererbad schwimmen, rund 900 waren dabei. Die Stadtwerke spenden die gesamten Einnahmen an den Tierschutzverein.",
    "body": "Die Hundebadetage gab es 2026 schon zum neunten Mal. An fünf Tagen im September konnten Hunde und ihre Menschen in ausgewählten Becken planschen. Die kompletten 4.500 Euro Eintritt gehen an den Tierschutzverein München.",
    "source": "Abendzeitung München",
    "source_url": "https://www.abendzeitung-muenchen.de/muenchen/das-ist-gut/swm-spenden-hundebadetage-einnahmen-an-tierschutzverein-art-1169045",
    "district_id": null,
    "published_at": "2026-10-28 14:00+01"
  },
  {
    "category": "Wissenschaft",
    "title": "Mensa und Bibliothek für den Raumfahrt-Campus",
    "summary": "Der Luft- und Raumfahrtcampus der TUM in Ottobrunn-Taufkirchen hat jetzt eine Mensa, eine Bibliothek und neue Lernräume. So wird aus dem Standort ein richtiger Campus.",
    "body": "Erst vor rund einem Jahr wurden dort die Lehrgebäude mit elf Hörsälen für etwa 2.500 Studierende eröffnet. Jetzt kommen Orte dazu, an denen man zusammen lernt, isst und sich trifft. Der Campus soll zum größten Luft- und Raumfahrtcampus Europas werden.",
    "source": "Technische Universität München",
    "source_url": "https://idw-online.de/de/news880854",
    "district_id": null,
    "published_at": "2026-11-13 13:00+01"
  },
  {
    "category": "Wissenschaft",
    "title": "TUM gehört zu den nachhaltigsten Unis der Welt",
    "summary": "Im QS-Nachhaltigkeitsranking ist die TUM von Platz 125 auf Platz 34 geklettert. In Deutschland ist sie damit auf Platz 2.",
    "body": "Das Ranking bewertet, wie Universitäten mit Umwelt und Gesellschaft umgehen und wie verantwortungsvoll sie geführt werden. Die TUM gehört jetzt zu den Top 10 in der EU. Bis 2030 will sie Nachhaltigkeit fest in der ganzen Uni verankern und klimaneutral werden.",
    "source": "Technische Universität München",
    "source_url": "https://idw-online.de/de/news881038",
    "district_id": null,
    "published_at": "2026-11-17 13:20+01"
  },
  {
    "category": "Wissenschaft",
    "title": "Autonome Busse sollen in den Alltag kommen",
    "summary": "In München hat ein neuer Standort des Deutschen Zentrums Mobilität der Zukunft eröffnet. Unter Leitung der TUM wird erforscht, wie selbstfahrende Busse ganz normal im Nahverkehr fahren können.",
    "body": "Im Projekt RISE geht es um alles, was dafür nötig ist: Technik, Organisation und Regeln. Gefördert wird es von Oktober 2026 bis September 2029. Ziel ist, dass autonome Busse nicht nur getestet werden, sondern regulär Fahrgäste mitnehmen.",
    "source": "Technische Universität München",
    "source_url": "https://idw-online.de/de/news880583",
    "district_id": null,
    "published_at": "2026-11-10 13:30+01"
  },
  {
    "category": "Politik",
    "title": "Hep Monatzeder ist jetzt Ehrenbürger",
    "summary": "Der frühere Bürgermeister Hep Monatzeder hat die höchste Auszeichnung der Stadt bekommen. Er hat sich lange fürs Radfahren und für Münchens Partnerstadt Harare eingesetzt.",
    "body": "Oberbürgermeister Dominik Krause hat Monatzeder im Rathaus das Ehrenbürgerrecht überreicht. In seiner Amtszeit stieg der Anteil des Radverkehrs in München deutlich, heute liegt er bei über 20 Prozent. Die Städtepartnerschaft mit Harare feiert 2026 ihr 30-jähriges Bestehen.",
    "source": "Landeshauptstadt München",
    "source_url": "https://stadt.muenchen.de/news/hep-monatzeder-wird-muenchner-ehrenbuerger.html",
    "district_id": null,
    "published_at": "2026-11-19 10:00+01"
  },
  {
    "category": "Wissenschaft",
    "title": "LMU startet neuen Forschungsverbund fürs Herz",
    "summary": "Die Deutsche Forschungsgemeinschaft fördert an der LMU einen neuen Sonderforschungsbereich. Er untersucht, wie Entzündungen rund um Blutgefäße Herz-Kreislauf-Erkrankungen beeinflussen.",
    "body": "Herz-Kreislauf-Erkrankungen gehören zu den häufigsten Krankheiten überhaupt. Das neue Team unter Leitung der LMU schaut sich einen Bereich an, der bisher kaum erforscht ist: das Zusammenspiel von Gefäßen und Immunsystem. Die Erkenntnisse könnten helfen, solche Krankheiten künftig besser zu verstehen und zu behandeln.",
    "source": "LMU München",
    "source_url": "https://www.lmu.de/de/newsroom/newsuebersicht/news/erfolg-fuer-die-lmu-neuer-sonderforschungsbereich-bewilligt-d02920dc.html",
    "district_id": null,
    "published_at": "2026-11-26 10:00+01"
  },
  {
    "category": "Kultur",
    "title": "Terra X mit Münchner Handschrift",
    "summary": "Die neue Terra-X-Staffel „Die Geschichte der Deutschen“ kommt beim Publikum super an. Die ersten Folgen wurden von Forschenden der LMU fachlich beraten.",
    "body": "Die Reise beginnt vor rund 40.000 Jahren: Archäologie und Genforschung zeigen, wie Menschen nach der Eiszeit das heutige Deutschland besiedelt haben. Beraten hat unter anderem LMU-Archäologe Prof. Philipp Stockhammer. So landet Münchner Forschung direkt im Wohnzimmer.",
    "source": "LMU München",
    "source_url": "https://www.kw.lmu.de/de/aktuelles/newsuebersicht/news/geschichte-zum-einschalten-lmu-forschung-bei-terra-x-91fb3d3d.html",
    "district_id": null,
    "published_at": "2026-11-11 10:00+01"
  },
  {
    "category": "Wissenschaft",
    "title": "Ein Baustein für vernetzte Quantencomputer",
    "summary": "Forschende der LMU und des Max-Planck-Instituts für Quantenoptik haben eine neue Plattform für Quantennetzwerke gebaut. Sie vereint Funktionen, die bisher nur getrennt möglich waren.",
    "body": "Quantencomputer sollen eines Tages Probleme lösen, an denen heutige Rechner scheitern. Damit mehrere von ihnen zusammenarbeiten können, müssen sie über Licht miteinander verbunden werden. Das Münchner Team ist diesem Ziel jetzt einen Schritt näher gekommen.",
    "source": "LMU München, Fakultät für Physik",
    "source_url": "https://www.physik.lmu.de/de/",
    "district_id": null,
    "published_at": "2026-11-13 10:00+01"
  },
  {
    "category": "Kultur",
    "title": "Gerhard Polt fragt: Was ist Humor?",
    "summary": "Der Kabarettist Gerhard Polt war Gast der President's Lecture an der LMU. Sein Thema: „Humor ist …?“",
    "body": "In der Vortragsreihe des LMU-Präsidenten sprechen bekannte Persönlichkeiten über das, was sie bewegt. Diesmal war Gerhard Polt eingeladen, einer der bekanntesten bayerischen Kabarettisten. Eine schöne Gelegenheit, Uni und Stadt zusammenzubringen.",
    "source": "LMU München",
    "source_url": "https://www.lmu.de/de/newsroom/veranstaltungskalender/",
    "district_id": null,
    "published_at": "2026-11-26 19:00+01"
  },
  {
    "category": "Kultur",
    "title": "Der Christbaum am Marienplatz ist da",
    "summary": "Eine rund 22 Meter hohe Weißtanne steht dieses Jahr am Marienplatz. Sie kommt aus dem Landkreis München und ist das Wahrzeichen des Christkindlmarkts.",
    "body": "Jedes Jahr wird für den Marienplatz ein besonders schöner Baum ausgesucht. 2026 ist es eine Weißtanne aus der Region, die mit ihren rund 22 Metern über dem Christkindlmarkt leuchtet. Ein guter Treffpunkt für einen Glühwein mit Freundinnen und Freunden.",
    "source": "Landeshauptstadt München",
    "source_url": "https://stadt.muenchen.de/rathaus.html",
    "district_id": 1,
    "published_at": "2026-11-03 10:00+01"
  },
  {
    "category": "Politik",
    "title": "380 leere Wohnungen sind wieder bewohnt",
    "summary": "Die Stadt hat dieses Jahr schon 380 Wohnungen aus illegalem Leerstand geholt, 150 mehr als im ganzen letzten Jahr. Oft reicht schon ein Schreiben vom Amt.",
    "body": "In München ist Wohnraum knapp, deshalb darf er nicht ohne Grund leer stehen. Das Sozialreferat geht solchen Fällen nach, und meist werden die Wohnungen nach einem Hinweis wieder vermietet. Wo Eigentümer nicht reagieren, setzt die Stadt auch Zwangsgelder ein.",
    "source": "Landeshauptstadt München, Rathaus Umschau",
    "source_url": "https://ru.muenchen.de/pdf/2026/ru-2026-11-06.pdf",
    "district_id": null,
    "published_at": "2026-11-06 10:00+01"
  },
  {
    "category": "Politik",
    "title": "Neuer Park für Neufreimann",
    "summary": "Am Helene-Wessel-Bogen ist die erste große Grünanlage im neuen Stadtteil Neufreimann eröffnet. Auf rund 34.000 Quadratmetern gibt es Spielplätze, Sportflächen und 245 neue Bäume.",
    "body": "Auf dem früheren Gelände der Bayernkaserne gibt es jetzt Klettertürme, Rutschen, Hängematten und einen inklusiven Wasserspielplatz. Dazu kommen ein Fußballfeld, Streetball, Tischtennis und viel Wiese zum Liegen. Die Bäume spenden mit den Jahren immer mehr Schatten.",
    "source": "Landeshauptstadt München",
    "source_url": "https://stadt.muenchen.de/news/erste-gruenanlage-fuer-neufreimann.html",
    "district_id": 12,
    "published_at": "2026-08-11 10:00+02"
  }
];
