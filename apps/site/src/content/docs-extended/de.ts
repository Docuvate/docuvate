// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocsExtendedContent } from './types';

export const docsExtendedDe: DocsExtendedContent = {
  nav: [
    {
      title: 'Einstieg',
      items: [
        { path: '/docs', label: 'Übersicht' },
        { path: '/docs/benutzen', label: 'Mit Docuvate arbeiten' },
        { path: '/docs/umstieg-von-paperless', label: 'Umstieg von Paperless-ngx' },
        { path: '/docs/ausblick', label: 'Stand und Ausblick' },
        { path: '/docs/motivation', label: 'Motivation' },
      ],
    },
    {
      title: 'Betrieb',
      items: [
        { path: '/docs#self-hosting', label: 'Self-Hosting-Konfiguration' },
        { path: '/docs/backup-und-upgrade', label: 'Backup und Upgrade' },
        { path: '/docs/modelle', label: 'Modelle und Hardware' },
        { path: '/docs/kubernetes', label: 'Kubernetes' },
      ],
    },
    {
      title: 'Entwickler',
      items: [
        { path: '/docs/architektur', label: 'Architektur' },
        { path: '/docs/api', label: 'API-Referenz' },
        { path: '/docs/sdks', label: 'SDKs' },
        { path: '/docs/service-schluessel', label: 'Zugriffsschlüssel und MCP' },
      ],
    },
    {
      title: 'Vergleiche',
      items: [
        { path: '/docs/vergleiche/methodik', label: 'Methodik' },
        { path: '/docs/vergleiche/paperless-ngx', label: 'vs Paperless-ngx' },
        { path: '/docs/vergleiche/papra', label: 'vs Papra' },
        { path: '/docs/vergleiche/docspell', label: 'vs Docspell' },
        { path: '/docs/vergleiche/mayan-edms', label: 'vs Mayan EDMS' },
        { path: '/docs/vergleiche/docuware', label: 'vs DocuWare' },
      ],
    },
  ],
  usingDocuvate: {
    meta: {
      title: 'Mit Docuvate arbeiten | Docuvate Dokumentation',
      description:
        'Der tägliche Ablauf in der App: importieren, offene Punkte klären, Fristen im Blick behalten und Daten nutzen.',
    },
    title: 'Mit Docuvate arbeiten',
    lead: 'Dokumente hineingeben, offene Punkte klären, Fristen sehen, Daten nutzen: So läuft der Alltag in der App.',
    sections: [
      {
        id: 'menue',
        heading: 'Wo Sie was finden',
        paragraphs: [
          'Links steht das Menü. Oben die tägliche Arbeit, darunter alles, was Sie einmal einrichten.',
        ],
        bullets: [
          '**Übersicht:** was als Nächstes ansteht.',
          '**Eingang:** alles, was Sie entscheiden müssen, zum Beispiel unsichere Werte oder fehlende Pflichtangaben.',
          '**Dokumente:** Ihre Ablage mit Ordnern, Labels und Suche.',
          '**Fristen:** Fälligkeiten und Kündigungstermine als Kalender und Liste.',
          '**Datenansichten:** die gelesenen Werte als Tabelle, je Schema.',
          '**Duplikate:** erscheint nur, wenn es welche gibt.',
          '**Einrichten:** Schemas, Labels, Marktplatz und Konnektoren.',
        ],
        callout: {
          variant: 'info',
          text: 'Mit `Strg K` suchen Sie von überall. `I` öffnet den Import.',
        },
      },
      {
        id: 'einrichten',
        heading: 'Einmal einrichten',
        paragraphs: [],
        steps: [
          {
            title: 'Schema übernehmen',
            body: 'Ein Schema sagt Docuvate, welche Werte es lesen soll. Im [Marktplatz](/marktplatz) gibt es fertige für Rechnungen, Verträge und mehr. Sie erhalten eine eigene Kopie, die Sie anpassen können.',
          },
          {
            title: 'Erste Dokumente labeln',
            body: 'Ist ein Schema an ein Label gebunden, etwa „Rechnung“, werden seine Felder nur in Dokumenten mit diesem Label gelesen. Vergeben Sie es bei den ersten Dokumenten selbst. Nach einigen Beispielen schlägt Docuvate Labels vor.',
          },
          {
            title: 'Eingänge verbinden',
            body: 'Unter **Einrichten → Konnektoren** verbinden Sie Postfächer, Scanner, S3 oder Paperless-ngx. Neue Dokumente kommen dann von selbst.',
          },
        ],
      },
      {
        id: 'importieren',
        heading: 'Dokumente importieren',
        paragraphs: [
          'Klicken Sie auf **Importieren** und wählen Sie Ihre Dateien. Docuvate liest sie im Hintergrund, Sie können weiterarbeiten.',
        ],
        bullets: [
          '**PDF und Bilder:** PDF, JPEG, PNG, TIFF, WebP, GIF.',
          '**Office:** Word, Excel, PowerPoint und OpenDocument.',
          '**Text und E-Mail:** TXT, Markdown, CSV, RTF, HTML, EML und MSG.',
        ],
        callout: {
          variant: 'info',
          text: 'Passwortgeschützte PDFs kann Docuvate nicht lesen. Entfernen Sie vorher den Schutz.',
        },
      },
      {
        id: 'pruefen',
        heading: 'Werte prüfen',
        paragraphs: [
          '**Werte prüfen** im Eingang zeigt offene Werte nacheinander neben dem Dokument. Bestätigte und korrigierte Werte ersetzt eine erneute Erkennung nicht. Eine Ausnahme gilt beim [Abgleich mit Paperless-ngx](/docs/umstieg-von-paperless#abgleich).',
          'Mit der Tastatur geht es am schnellsten:',
        ],
        bullets: [
          '`Enter` oder `A`: Wert bestätigen',
          '`E`: Wert korrigieren',
          '`X`: Vorschlag verwerfen',
          '`N`: Angabe steht nicht im Dokument',
          '`J` und `K`: vor und zurück',
          '`S`: überspringen',
        ],
      },
      {
        id: 'fristen',
        heading: 'Fristen im Blick',
        paragraphs: [
          'Docuvate sammelt Datumswerte aus Ihren Schemas unter **Fristen**. Dafür braucht das Datumsfeld im Schema eine Rolle, zum Beispiel „Fälligkeit“ oder „Kündbar bis“. Unbestätigte Termine erscheinen auch, mit dem Hinweis „unsicher“.',
          'Auf Wunsch erinnert Docuvate per E-Mail. Den Vorlauf bestimmt die Rolle:',
        ],
        bullets: [
          'Termin: 1 Tag vorher',
          'Fälligkeit und Frist: 3 Tage vorher',
          'Kündbar bis und Gültig bis: 14 Tage vorher',
          'Laufzeitende: 30 Tage vorher',
          'Über einen privaten Link erscheinen die Fristen auch in Google Kalender, Outlook oder Apple Kalender. Wer den Link hat, sieht Titel, Daten und Beträge, aber keine Dateien.',
        ],
        callout: {
          variant: 'warning',
          text: 'Verlassen Sie sich bei wichtigen Fristen nicht allein auf die Erkennung. Prüfen Sie das Datum im Original und bestätigen Sie es.',
        },
      },
      {
        id: 'daten',
        heading: 'Daten nutzen',
        paragraphs: [
          'Unter **Datenansichten** steht jedes Schema als Tabelle, die Sie als CSV herunterladen können.',
        ],
        bullets: [
          '**Aktuell:** der jetzige Stand, auch mit unbestätigten Werten.',
          '**Veröffentlicht:** ein festgeschriebener Stand, der sich nicht mehr ändert. Neue Werte ergeben eine neue Revision.',
          'Summen bildet Docuvate nur innerhalb einer Währung.',
        ],
      },
    ],
  },
  paperlessSwitch: {
    meta: {
      title: 'Umstieg von Paperless-ngx | Docuvate Dokumentation',
      description:
        'Paperless-ngx mit Docuvate verbinden: was übernommen wird, was fehlt und was beim erneuten Abgleich passiert.',
    },
    title: 'Umstieg von Paperless-ngx',
    lead: 'Docuvate übernimmt Ihr Archiv aus Paperless-ngx (2.x und 3.x) und ändert dort nichts. Sie können beide Systeme nebeneinander testen.',
    sections: [
      {
        id: 'ablauf',
        heading: 'So gehen Sie vor',
        paragraphs: [],
        steps: [
          {
            title: 'Verbinden',
            body: 'Unter **Einrichten → Konnektoren** Paperless-ngx wählen, Adresse und API-Token eintragen. Benutzername und Passwort gehen auch.',
          },
          {
            title: 'Vorschau ansehen',
            body: '**Import-Vorschau** zählt, was übernommen würde, und speichert noch nichts.',
          },
          {
            title: 'Texterkennung wählen',
            body: 'Standard ist der Text aus Paperless-ngx. Das ist schneller, liefert aber keine Positionen auf der Seite. Wenn Sie Felder nach Schema lesen wollen, wählen Sie die erneute Erkennung durch Docuvate.',
          },
          {
            title: 'Import starten',
            body: 'Fehlgeschlagene Dokumente stehen danach in einer Liste und lassen sich erneut importieren.',
          },
        ],
      },
      {
        id: 'zuordnung',
        heading: 'Was übernommen wird',
        paragraphs: [],
        bullets: [
          '**Originaldatei**, auf Wunsch auch die archivierte PDF.',
          '**Tags und Dokumenttypen** werden Labels. Farben von Tags bleiben erhalten.',
          '**Korrespondenten** werden Absender.',
          '**Speicherpfade** werden Ordner.',
          '**Benutzerdefinierte Felder, Archivnummer (ASN), Notizen und Datum** bleiben erhalten.',
        ],
      },
      {
        id: 'grenzen',
        heading: 'Was noch fehlt',
        paragraphs: [],
        bullets: [
          'Verschachtelte Tags kommen ohne ihre Hierarchie an.',
          'Benutzerdefinierte Felder vom Typ „Langtext“ werden ohne Meldung ausgelassen.',
          'Verknüpfungen zwischen Dokumenten bleiben nur als Text erhalten.',
          'Benutzer, Rechte und Workflows werden nicht übernommen.',
        ],
      },
      {
        id: 'abgleich',
        heading: 'Erneuter Abgleich',
        paragraphs: ['Spätere Läufe holen nur, was sich in Paperless-ngx geändert hat.'],
        callout: {
          variant: 'warning',
          text: 'Ändert sich ein Dokument in Paperless-ngx, überschreibt der nächste Lauf Titel, Labels, Ordner, Notizen und Feldwerte in Docuvate, **auch bestätigte**. Importieren Sie nach dem Umstieg nicht erneut, wenn Sie in Docuvate weiterarbeiten.',
        },
      },
      {
        id: 'pruefen',
        heading: 'Vor dem Abschalten',
        paragraphs: [],
        bullets: [
          'Vergleichen Sie die Zahl der Dokumente in beiden Systemen und öffnen Sie Stichproben.',
          'Richten Sie ein [Backup](/docs/backup-und-upgrade) für Docuvate ein.',
          'Behalten Sie Paperless-ngx und seine Sicherung, bis Sie sicher sind.',
          'Die Unterschiede beider Programme stehen im [Vergleich](/docs/vergleiche/paperless-ngx).',
        ],
      },
    ],
  },
  outlook: {
    meta: {
      title: 'Stand und Ausblick | Docuvate Dokumentation',
      description: 'Was Docuvate heute kann, welche Grenzen bekannt sind und woran wir arbeiten.',
    },
    title: 'Stand und Ausblick',
    lead: 'Docuvate ist in der Beta. Hier steht, was Sie heute erwarten können, was noch nicht stimmt und woran wir arbeiten.',
    sections: [
      {
        id: 'heute',
        heading: 'Was heute geht',
        paragraphs: [],
        bullets: [
          'Dokumente importieren, durchsuchen, in Ordner legen und labeln',
          'Felder nach eigenem Schema lesen, prüfen und veröffentlichen',
          'Fristen als Kalender, mit Erinnerung per E-Mail',
          'Daten als Tabelle, CSV, über REST-API und [MCP](/docs/service-schluessel)',
          'Import aus [Paperless-ngx](/docs/umstieg-von-paperless)',
        ],
      },
      {
        id: 'grenzen',
        heading: 'Bekannte Grenzen',
        paragraphs: ['Stand: 22. Dezember 2026.'],
        bullets: [
          '**Große Archive:** Die Web-App lädt die 200 neuesten Dokumente und den genauen Prüfstatus der ersten 60. Ältere Dokumente sind gespeichert und über API und Suche erreichbar, fehlen aber in Listen und Zählern.',
          '**Fundstelle:** Zu automatisch gelesenen Werten wird die Stelle im Original noch nicht dauerhaft gespeichert. Über die API und MCP fehlt sie.',
          '**Beträge:** Ohne Tausenderpunkt kann die erste Ziffer fehlen, etwa 644,76 statt 1644,76. Prüfen Sie Beträge vor dem Bestätigen.',
          '**E-Rechnungen:** Die eingebetteten Daten von ZUGFeRD und Factur-X werden noch nicht ausgelesen, nur die sichtbare Seite.',
          '**Labels:** Docuvate braucht einige Beispiele, bevor es Labels vorschlägt.',
        ],
      },
      {
        id: 'arbeit',
        heading: 'Woran wir arbeiten',
        paragraphs: ['Ohne Termine, denn die Reihenfolge kann sich ändern.'],
        bullets: [
          '**Fundstelle an jedem Wert:** Seite und Position werden mitgespeichert und auch über API und MCP ausgegeben.',
          '**Assistenten schlagen nur vor:** Mit einem Zugriffsschlüssel lassen sich Werte dann nicht mehr bestätigen. Das entscheidet immer ein Mensch in der App.',
          '**Einfacheres Menü:** Aus „Eingang“ wird „Offene Fragen“. Kalender und Datenansichten ziehen zu „Dokumente“, Schemas, Labels und Konnektoren unter „Struktur“.',
          '**Automationen:** Einordnen, Lücken schließen und Duplikate erkennen als Abläufe, die Sie einsehen und anpassen können.',
          '**Prism:** ein neues Modell zum Lesen von Feldern, noch im Versuch. Mehr unter [Modelle](/docs/modelle#prism).',
        ],
      },
      {
        id: 'bleibt',
        heading: 'Was so bleibt',
        paragraphs: [],
        bullets: [
          'Die Community Edition läuft ohne GPU und ohne externen KI-Dienst.',
          'Ihre Originale bleiben unverändert.',
          'Was Sie bestätigen, ersetzt keine erneute Erkennung.',
        ],
        callout: {
          variant: 'info',
          text: 'Fehlt Ihnen etwas oder stimmt hier etwas nicht? Schreiben Sie an hello@docuvate.de.',
        },
      },
    ],
  },
  motivation: {
    meta: {
      title: 'Motivation | Docuvate Dokumentation',
      description:
        'Warum es Docuvate gibt: Dokumente sollen verlässliche Daten liefern, auf eigener Hardware und unter menschlicher Kontrolle.',
    },
    title: 'Motivation',
    lead: 'Fast jede Entscheidung in einem kleinen Unternehmen oder Haushalt hängt an Dokumenten. Docuvate soll aus ihnen Daten machen, denen man trauen kann, ohne sie an fremde KI-Dienste zu geben.',
    sections: [
      {
        id: 'problem',
        heading: 'Das Problem',
        paragraphs: [
          'Rechnungen, Verträge, Abrechnungen und Bescheide kommen als PDF, Scan oder Mailanhang. Die Information darin ist da, aber nicht nutzbar: Wer wissen will, welche Verträge sich nächsten Monat verlängern oder was im Quartal abfließt, tippt ab oder sucht.',
          'Ablagesysteme lösen das Wiederfinden, nicht das Verstehen. Volltextsuche findet ein Dokument, beantwortet aber nicht, welcher Betrag wann fällig ist.',
        ],
      },
      {
        id: 'luecke',
        heading: 'Warum bestehende Lösungen nicht reichen',
        bullets: [
          '**Ablage ohne Struktur:** Selbst gehostete Archive wie Paperless-ngx sind stark beim Ablegen und Taggen, liefern aber keine geprüften Felder nach eigenem Schema.',
          '**Extraktion in der Cloud:** Spezialisierte Dienste rechnen pro Seite ab, schicken Dokumente an externe Server und richten sich mit ihren Preisen an große Finanzabteilungen.',
          '**Sprachmodelle ohne Beleg:** Allgemeine KI-Assistenten antworten flüssig, aber nicht nachprüfbar. Für Beträge und Fristen ist „klingt plausibel“ zu wenig.',
        ],
        paragraphs: [],
      },
      {
        id: 'prinzipien',
        heading: 'Unsere Prinzipien',
        bullets: [
          '**Belege statt Behauptungen:** Jeder Wert soll auf seine Stelle im Original zeigen. Wie weit wir damit sind, steht unter [Stand und Ausblick](/docs/ausblick#grenzen).',
          '**Der Mensch hat das letzte Wort:** Korrekturen gehen vor und überleben jede erneute Erkennung. Unsichere Werte gehen in die Prüfung statt in die Daten.',
          '**Ehrliche Unsicherheit:** Die Erkennung ist kalibriert. Lieber eine Lücke melden als falsch raten.',
          '**CPU statt Rechenzentrum:** Docuvate läuft auf einem normalen Server mit 2 bis 4 Kernen, ohne GPU und ohne externe KI-Dienste.',
          '**Daten bleiben beim Eigentümer:** selbst hostbar, mit offener API und vollständigem Export.',
        ],
        paragraphs: [],
      },
      {
        id: 'ziel',
        heading: 'Wohin es geht',
        paragraphs: [
          'Der Maßstab ist nicht die Erkennungsrate allein, sondern wie viele Dokumente pro Minute menschlicher Arbeit zu verlässlichen Daten werden. Den Fristenkalender gibt es schon. Weitere Anwendungen auf den geprüften Daten sollen folgen, etwa eine Liquiditätsvorschau oder eine Nebenkostenprüfung.',
          'Mehr zum Aufbau steht in der [Architektur](/docs/architektur), die Abgrenzung zu anderen Werkzeugen in den [Vergleichen](/docs/vergleiche/methodik).',
        ],
      },
    ],
  },
  architecture: {
    meta: {
      title: 'Architektur | Docuvate Dokumentation',
      description:
        'Wie Docuvate aufgebaut ist: Dienste, Dokumenten-Pipeline auf der CPU und die Schichten von Original bis veröffentlichter Revision.',
    },
    title: 'Architektur',
    lead: 'Docuvate besteht aus wenigen, klar getrennten Diensten. Die Erkennung läuft vollständig auf der CPU, und jede Schicht der Daten bleibt nachvollziehbar.',
    sections: [
      {
        id: 'dienste',
        heading: 'Dienste im Überblick',
        paragraphs: [
          'Alle Wege in das System führen über die API. Sie prüft Anmeldung und Berechtigungen, trennt Mandanten und plant die Analyse. Die Erkennung selbst übernimmt der Worker; die API ruft ihn über HTTP auf.',
        ],
        figure: {
          kind: 'system',
          caption:
            'Eingänge oben, API in der Mitte, Speicher und Worker unten. Konnektoren ruft die API selbst ab; Scanner liefern über das SFTP-Gateway.',
        },
        bullets: [
          '**API (NestJS):** REST-Schnittstelle, MCP-Server für KI-Assistenten, Anmeldung über Better Auth, Konnektoren und Zeitpläne.',
          '**Worker (Python, FastAPI):** OCR, Layout, Tabellen, Einbettungen und Feldvorschläge, nur auf der CPU.',
          '**PostgreSQL:** Dokumente, Felder, Revisionen und Vektoren. Row Level Security trennt die Arbeitsbereiche auch in der Datenbank.',
          '**S3-kompatibler Speicher:** die Originaldateien, unverändert.',
          '**Valkey:** Warteschlange für Analyseaufträge. Aufträge stehen zuerst in einer Outbox-Tabelle in PostgreSQL, damit keiner verloren geht, wenn Valkey oder der Worker neu starten.',
          '**SFTP-Gateway (Go):** nimmt Dateien von Netzwerkscannern an und holt Dateien von externen SFTP-Servern ab.',
        ],
      },
      {
        id: 'pipeline',
        heading: 'Vom Dokument zu Feldern',
        paragraphs: [
          'Jedes Dokument läuft einmal durch eine feste Kette. Der Text wird nur einmal eingebettet; Labels, Duplikate und Suche lesen danach die gespeicherten Vektoren.',
        ],
        figure: {
          kind: 'pipeline',
          caption:
            'Die Analyse-Kette im Worker. Was unter der kalibrierten Sicherheitsschwelle liegt, geht in die Prüfung statt direkt in die Daten.',
        },
        bullets: [
          '**OCR und Drehung:** Wörter mit Position, gedrehte Seiten werden erkannt. Bei PDFs mit Text wird der eingebettete Text genutzt.',
          '**Abschnitte und Tabellen:** LUNA gliedert den Text, TACO erkennt Tabellen mit Zeilen und Zellen, auch ohne Linien.',
          '**Einbettung:** multilingual-e5-small als int8-Modell in ONNX Runtime, etwa 118 MB, ohne GPU.',
          '**Labels:** wenige Beispiele genügen; die Wahrscheinlichkeiten sind kalibriert, damit „sicher“ auch sicher bedeutet.',
          '**Felder:** Vorschläge nach dem Schema des Dokuments. Der Worker bestimmt dazu die Stelle im Original; dauerhaft gespeichert wird sie [noch nicht](/docs/ausblick#grenzen).',
        ],
      },
      {
        id: 'schichten',
        heading: 'Daten in Schichten',
        paragraphs: [
          'Docuvate trennt, was erkannt wurde, von dem, was ein Mensch festgelegt hat. Darum kann die Erkennung jederzeit neu laufen, ohne Korrekturen zu verlieren. Der Abgleich mit [Paperless-ngx](/docs/umstieg-von-paperless#abgleich) ist davon ausgenommen.',
        ],
        figure: {
          kind: 'layers',
          caption:
            'Von links nach rechts steigt die Verbindlichkeit. Korrekturen überschreiben Beobachtungen, nie umgekehrt.',
        },
        bullets: [
          '**Original:** die Datei, wie sie ankam.',
          '**Beobachtungen:** automatische Vorschläge mit Sicherheit.',
          '**Korrekturen:** Änderungen von Menschen. Auch absichtlich leere Werte bleiben erhalten.',
          '**Bestätigte Werte und Revisionen:** veröffentlichte Revisionen sind unveränderlich und versioniert. Datenansichten, API und MCP liefern wahlweise den aktuellen oder den veröffentlichten Stand. Für Auswertungen und Schnittstellen empfehlen wir den veröffentlichten.',
        ],
      },
      {
        id: 'betrieb',
        heading: 'Betrieb',
        paragraphs: [
          'Für den Start reicht Docker Compose auf einem Server mit 2 bis 4 Kernen und mindestens 6 GB Arbeitsspeicher; für Kubernetes gibt es eine eigene Anleitung. OpenTelemetry ist vorbereitet und standardmäßig aus.',
        ],
      },
    ],
  },
  serviceApiKeys: {
    meta: {
      title: 'Zugriffsschlüssel, API und MCP | Docuvate Dokumentation',
      description:
        'Zugriffsschlüssel anlegen, KI-Assistenten per MCP verbinden und die REST-API aus eigenen Programmen nutzen.',
    },
    title: 'Zugriffsschlüssel, API und MCP',
    lead: 'Mit einem persönlichen Zugriffsschlüssel greifen KI-Assistenten über MCP und eigene Programme über die REST-API auf Ihre Dokumente zu, mit Ihren Rechten und nur in Ihrem Arbeitsbereich.',
    sections: [
      {
        id: 'anlegen',
        heading: 'Schlüssel anlegen',
        paragraphs: [
          'Schlüssel legen Sie selbst in der App an, unter **Einstellungen → API und KI-Assistenten**. Der Schlüssel beginnt mit `dvt_` und wird nur einmal angezeigt.',
        ],
        bullets: [
          '**Nur lesen:** suchen, Dokumente und Daten abrufen. Kann nichts verändern.',
          '**Lesen und ändern:** zusätzlich hochladen, Labels vergeben und Feldwerte bestätigen oder korrigieren. Löschen ist nicht möglich.',
          '**Gültigkeit:** 30 Tage, 90 Tage, ein Jahr oder unbegrenzt. Widerrufen geht jederzeit an derselben Stelle.',
        ],
      },
      {
        id: 'mcp',
        heading: 'KI-Assistenten über MCP',
        paragraphs: [
          'Die MCP-Adresse ist `https://<ihr-host>/api/v1/mcp`, in der Cloud `https://app.docuvate.de/api/v1/mcp`. Den Schlüssel senden Sie als `Authorization: Bearer dvt_…`. Die App zeigt nach dem Anlegen fertige Befehle für Claude Code und eine JSON-Konfiguration für andere MCP-Clients.',
        ],
        bullets: [
          'Lesen: `search_documents`, `list_documents`, `get_document`, `list_labels`, `list_schemas`, `get_schema_data`.',
          'Ändern (nur mit Schreibrecht): `add_label`, `remove_label`, `confirm_field`, `upload_document`.',
          'Der veröffentlichte Stand kommt aus `get_schema_data` mit `published`. `current` enthält auch unbestätigte Werte.',
        ],
        callout: {
          variant: 'warning',
          text: '`confirm_field` speichert einen Wert derzeit so, als hätte ihn ein Mensch bestätigt. Geben Sie Assistenten deshalb nur Leserechte. Künftig können Schlüssel Werte nur noch vorschlagen; Skripte mit `confirm_field` müssen dann angepasst werden.',
        },
      },
      {
        id: 'rest',
        heading: 'REST-API und SDKs',
        paragraphs: [
          'Derselbe Schlüssel funktioniert für die REST-API unter `/api/v1`. Alle Endpunkte stehen in der [API-Referenz](/docs/api); für TypeScript und Dart gibt es [SDKs](/docs/sdks).',
          'Für Dienste ohne Benutzerkonto, etwa einen eigenen Import-Server, kann der Betreiber zusätzlich Service-Schlüssel über `DOCUVATE_SERVICE_API_KEYS` hinterlegen. Für alles andere sind persönliche Schlüssel der einfachere Weg.',
        ],
      },
      {
        id: 'sicherheit',
        heading: 'Sicherheit',
        bullets: [
          'Behandeln Sie Schlüssel wie Passwörter und legen Sie pro Werkzeug einen eigenen an.',
          'Geben Sie Assistenten nur Leserechte, solange sie nichts ändern müssen.',
          'Die App zeigt, wann ein Schlüssel zuletzt benutzt wurde. Unbekannte Nutzung: sofort widerrufen.',
        ],
        paragraphs: [],
      },
    ],
  },
  backupUpgrade: {
    meta: {
      title: 'Backup und Upgrade | Docuvate Dokumentation',
      description: 'Daten sichern, Migrationen und kontrollierte Upgrades bei Self-Hosting.',
    },
    title: 'Backup und Upgrade',
    lead: 'Docuvate speichert Daten in PostgreSQL und Dateien in MinIO. Sichern Sie immer beides zusammen, vor jedem Upgrade und regelmäßig.',
    sections: [
      {
        id: 'volumes',
        heading: 'Was sichern?',
        bullets: [
          'PostgreSQL-Volume (`pgdata`): Benutzer, Labels, Felder, Korrekturen und Revisionen.',
          'MinIO-Volume (`miniodata`): die Originaldateien.',
          'Die Datei `.env`: Ohne `DOCUVATE_CONNECTOR_SECRETS_KEY` lassen sich gespeicherte Zugangsdaten nicht mehr entschlüsseln. Bewahren Sie sie getrennt und geschützt auf.',
          'Optional Worker-ML-Cache (`workermlcache`): enthält nur geladene Modelle und muss nicht gesichert werden.',
        ],
        paragraphs: [],
      },
      {
        id: 'sichern',
        heading: 'Sicherung mit Docker Compose',
        paragraphs: [
          'Führen Sie die Befehle im Ordner von Docuvate aus. Die App ist währenddessen nicht erreichbar.',
        ],
        code: 'docker compose stop api worker web sftp-ingest\ndocker compose exec -T postgres pg_dump -Fc -U docuvate docuvate > docuvate.dump\ndocker compose stop minio\ndocker run --rm -v docuvate_miniodata:/data:ro -v "$PWD":/backup alpine tar czf /backup/documents.tgz -C /data .\ndocker compose up -d',
        callout: {
          variant: 'warning',
          text: 'Führen Sie nie `docker compose down -v` aus: Das löscht alle Dokumente und die Datenbank. Testen Sie die Wiederherstellung, bevor Sie sich auf eine Sicherung verlassen.',
        },
      },
      {
        id: 'migrationen',
        heading: 'Migrationen',
        paragraphs: [
          'Schema-Änderungen sind TypeORM-Migrationen mit `up` und `down` in `apps/api`. Die API startet keine Migrationen automatisch (`migrationsRun: false`).',
          'In Docker Compose übernimmt der einmalige `migrate`-Service das Upgrade vor API und Worker. Lokal: `pnpm db:migrate` mit gesetzter `DATABASE_URL`.',
        ],
      },
      {
        id: 'upgrade',
        heading: 'Upgrade-Ablauf',
        code: 'docker compose pull api web worker migrate\ndocker compose up -d\nbash scripts/doctor.sh',
        paragraphs: [
          'Lesen Sie zuerst die Versionshinweise und erstellen Sie eine Sicherung. Danach laden Sie die neuen Images und starten neu. `doctor.sh` prüft anschließend, ob alles läuft.',
          'Der `db-storage-guard` stoppt den Start, wenn Postgres leer ist, aber der MinIO-Bucket noch Dateien enthält (häufig nach Projekt-Umbenennung). Nur mit `DOCUVATE_FRESH_STACK=1` bewusst überschreiben.',
        ],
      },
    ],
  },
  models: {
    meta: {
      title: 'Modelle und Hardware | Docuvate Dokumentation',
      description:
        'Welche Modelle Docuvate nutzt, was sie auf der CPU brauchen und wie weit das neue Feldmodell Prism ist.',
    },
    title: 'Modelle und Hardware',
    lead: 'Docuvate setzt mehrere kleine Modelle ein, jedes für eine Aufgabe. Alle laufen auf der CPU, keines davon ist ein großes Sprachmodell.',
    sections: [
      {
        id: 'ueberblick',
        heading: 'Welche Modelle laufen',
        paragraphs: [],
        bullets: [
          '**Text aus PDFs:** wird direkt gelesen, ohne Modell.',
          '**Scans und Fotos:** PP-OCRv5 mobile für lateinische Schrift, etwa 8 MB, Apache-2.0.',
          '**Suche, Labels und Duplikate:** `multilingual-e5-small` als int8-Modell in ONNX Runtime, etwa 118 MB, MIT.',
          '**Felder nach Schema:** ein eigenes kleines Modell, das mögliche Werte im Dokument vergleicht und den passenden auswählt.',
        ],
      },
      {
        id: 'felder',
        heading: 'Wie Felder gelesen werden',
        paragraphs: [
          'Docuvate sucht zuerst alle Stellen, die der Form nach passen, etwa jedes Datum. Das Modell vergleicht sie mit Name, Bedeutung und Beispielen Ihres Feldes und mit Werten, die Sie schon bestätigt haben. Ist keine Stelle sicher genug, übernimmt es keinen Wert. Dann bleibt nur eine einfache Suche nach der Feldbezeichnung, deren Treffer Sie prüfen.',
          'Bestätigte Beispiele helfen deutlich: Im internen Test mit 120 künstlich erzeugten Rechnungen und 7 Feldern waren ohne Beispiele 44 % der Werte richtig, mit drei bestätigten Dokumenten je Layout 90 %. Mit echten Dokumenten kann das Ergebnis abweichen.',
        ],
      },
      {
        id: 'prism',
        heading: 'Prism (Versuch)',
        paragraphs: [
          'Prism ist ein möglicher Nachfolger für das Lesen von Feldern. Auch Prism erfindet keinen Text: Es wählt nur Stellen aus, die im Dokument stehen, jeweils mit Seite und Position, und kann ein Feld offen lassen.',
        ],
        bullets: [
          '**Noch nicht freigegeben:** Das mitgelieferte Modell `prism-synthetic-1` wurde nur mit künstlich erzeugten Seiten trainiert. Ob es bei echten Dokumenten besser ist, wissen wir noch nicht.',
          '**Kein stiller Wechsel:** Docuvate lässt sich nicht auf ein Modell ohne Freigabe umstellen.',
          '**Ausprobieren:** Administratoren finden Prism unter **Administration → ML-Pipeline**. Das bisherige Modell arbeitet weiter, Prism ergänzt bei neuen Dokumenten Vorschläge. Gespeichert wird nur, was ein Mensch annimmt.',
        ],
      },
      {
        id: 'hardware',
        heading: 'Welche Hardware reicht',
        paragraphs: [
          'Für die Community Edition mit Docker Compose empfehlen wir 2 bis 4 Kerne und mindestens 6 GB Arbeitsspeicher. Eine GPU ist nicht nötig.',
        ],
        bullets: [
          'Die Erkennung braucht im Betrieb etwa 0,9 bis 1,2 GB, der Rest der Dienste 1,5 bis 2,5 GB.',
          'Nach einem Wechsel des Suchmodells werden vorhandene Dokumente im Hintergrund neu eingelesen. Bei großen Archiven kann das Stunden dauern.',
        ],
      },
      {
        id: 'optional',
        heading: 'Andere Texterkennung',
        paragraphs: [
          'Selbst-Hoster können statt des Standards PaddleOCR (PP-OCRv4), Tesseract oder Docling einsetzen. Tesseract und Docling müssen eigens installiert werden. Alle Modelle mit Version und Lizenz stehen in [THIRD_PARTY_MODELS.md](https://github.com/Docuvate/docuvate/blob/main/THIRD_PARTY_MODELS.md).',
        ],
      },
    ],
  },
  kubernetes: {
    meta: {
      title: 'Kubernetes | Docuvate Dokumentation',
      description: 'Kustomize- und Helm-Manifeste für Docuvate auf Kubernetes.',
    },
    title: 'Kubernetes',
    lead: 'Für Produktion stellt das Repository Kustomize-Basen und Helm-Charts bereit. Der Ablauf entspricht Compose: Migration-Job, dann API und Worker.',
    sections: [
      {
        id: 'manifeste',
        heading: 'Manifeste',
        bullets: [
          'Kustomize unter `deploy/kustomize/` (dev/prod-Overlays).',
          'Helm-Chart unter `deploy/helm/docuvate/`.',
          'Validierung: `tools/k8s-manifest-validate.sh` (lokal und in CI).',
        ],
        paragraphs: [],
      },
      {
        id: 'migrate',
        heading: 'Migrationen im Cluster',
        paragraphs: [
          'Helm nutzt einen `post-install,pre-upgrade` Migrate-Job; Kustomize enthält `deploy/kustomize/base/jobs/db-migrate.yaml`.',
          'Gleicher Befehl wie in Compose: `node dist/shared/infrastructure/database/run-migrate.js`.',
        ],
      },
      {
        id: 'gitops',
        heading: 'GitOps und Beispiele',
        paragraphs: [
          'Beispiele und Hinweise zu Secrets, Ingress und Storage-Klassen: `deploy/gitops/examples/` und `docs/deploy/kubernetes.md`.',
        ],
      },
    ],
  },
  comparisons: {
    meta: {
      title: 'Vergleiche | Docuvate Dokumentation',
      description:
        'Ehrliche Gegenüberstellung mit Paperless-ngx, Papra, Docspell, Mayan EDMS und DocuWare.',
    },
    overviewTitle: 'Vergleiche',
    overviewLead:
      'Gleiche Kriterien, gleiche Reihenfolge. Unbekanntes ist als „nicht verifiziert“ markiert, nicht weggelassen.',
    methodologyTitle: 'Rubrik und Methodik',
    allLink: 'Rubrik und Methodik',
    selfHostCta: 'Selbst hosten',
    testCtaHeading: 'Docuvate in 10 Minuten testen',
    testCtaBody: 'Starten Sie den Stack mit Docker Compose auf Ihrer Maschine.',
    correctionNote:
      'Stimmt etwas nicht mehr? Schreiben Sie an hello@docuvate.de; wir korrigieren die Tabellen.',
    competitorStrengthsTitle: (name) => `Wo ${name} stärker ist`,
    docuvateStrengthsTitle: 'Wo Docuvate stärker ist',
    whenToChooseTitle: 'Wann Sie was wählen sollten',
    migrationTitle: 'Wechsel und Parallelbetrieb',
    chooseThemLabel: (name) => `${name} wählen, wenn`,
    chooseUsLabel: 'Docuvate wählen, wenn',
    standLabel: 'Stand',
  },
};
