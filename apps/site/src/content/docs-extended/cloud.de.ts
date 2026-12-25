// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { CloudGuides } from './types';

/** Docs for people who use Docuvate Cloud. Nothing about servers, models or code belongs here. */
export const cloudGuidesDe: CloudGuides = {
  gettingStarted: {
    meta: {
      title: 'Erste Schritte | Docuvate Dokumentation',
      description: 'Von der Einladung bis zu den ersten geprüften Werten in Docuvate Cloud.',
    },
    title: 'Erste Schritte',
    lead: 'Von der Einladung bis zu den ersten geprüften Werten. Sie brauchen nur einen Browser und ein paar Dokumente.',
    sections: [
      {
        id: 'zugang',
        heading: 'Zugang erhalten',
        paragraphs: [
          'Docuvate Cloud ist in der Closed Beta. Tragen Sie sich in die [Warteliste](/#beta) ein. Wenn ein Platz frei ist, bekommen Sie eine Einladung per E-Mail.',
          'Der Link in der Einladung führt zur Kontoeinrichtung. Legen Sie ein Passwort fest und melden Sie sich unter app.docuvate.de an.',
        ],
      },
      {
        id: 'loslegen',
        heading: 'In vier Schritten starten',
        paragraphs: [],
        steps: [
          {
            title: 'Bestand einrichten',
            body: 'Beim ersten Start fragt Docuvate: „Wessen Dokumente sind das?“ Wählen Sie, was passt. Docuvate legt dann Schemas, Ordner und Labels für Sie an. Lieber selbst aussuchen? Dafür gibt es den [Marktplatz](/marktplatz).',
          },
          {
            title: 'Dokumente importieren',
            body: 'Klicken Sie auf **Importieren** und ziehen Sie Dateien hinein. Fünf bis zehn typische Dokumente reichen für den Anfang.',
          },
          {
            title: 'Aufgaben erledigen',
            body: 'Was Docuvate nicht sicher weiß, steht unter **Aufgaben**. Am Anfang sind das mehr Fragen. Mit jeder Antwort kennt Docuvate ein Beispiel mehr.',
          },
          {
            title: 'Überblick ansehen',
            body: 'Die **Übersicht** zeigt danach Zahlungen und Vertragslaufzeiten auf einem Zeitstrahl.',
          },
        ],
      },
      {
        id: 'menue',
        heading: 'Wo Sie was finden',
        paragraphs: [
          'Links steht das Menü. Oben ist, was Sie täglich brauchen. Darunter richten Sie ein, was von selbst laufen soll.',
        ],
        bullets: [
          '**Übersicht:** [Zeitverlauf](/docs/vorgaenge), offene Aufgaben und die nächsten Termine.',
          '**Dokumente:** Ihre [Ablage](/docs/ordnen) als Liste, Ordner, [Daten](/docs/daten) oder [Kalender](/docs/fristen).',
          '**Aufgaben:** alles, was Sie [entscheiden müssen](/docs/aufgaben).',
          '**Automationen und Agenten:** [Abläufe, die Docuvate für Sie erledigt](/docs/automationen).',
          '**Struktur:** Schemas, Labels, Konnektoren und der Marktplatz.',
        ],
        callout: {
          variant: 'info',
          text: 'Das Maskottchen unten rechts erklärt jede Seite und startet eine Tour. Mit `Strg K` suchen Sie von überall, auf dem Mac mit `Cmd K`.',
        },
      },
    ],
  },
  concepts: {
    meta: {
      title: 'Grundbegriffe | Docuvate Dokumentation',
      description: 'Dokumente, Schemas, Labels, Aufgaben und Fassungen einfach erklärt.',
    },
    title: 'Grundbegriffe',
    lead: 'Docuvate macht aus Dokumenten geprüfte Daten. Diese Begriffe begegnen Ihnen dabei.',
    sections: [
      {
        id: 'dokument',
        heading: 'Dokument',
        paragraphs: [
          'Eine Datei, die Sie importieren: PDF, Foto, Scan, Office-Datei oder E-Mail. Docuvate liest ihren Text, damit Sie danach suchen können. Das Original bleibt unverändert.',
        ],
      },
      {
        id: 'schema',
        heading: 'Schema und Felder',
        paragraphs: [
          'Ein Schema beschreibt, welche Angaben eine Dokumentart enthält. Das Schema für Rechnungen hat zum Beispiel die Felder Rechnungsnummer, Betrag und Fälligkeit. Docuvate sucht im Dokument nach genau diesen Angaben.',
          'Fertige Schemas gibt es im [Marktplatz](/marktplatz). Eigene legen Sie leer an oder lassen Felder aus Beispieldokumenten vorschlagen.',
        ],
      },
      {
        id: 'label',
        heading: 'Label',
        paragraphs: [
          'Ein Label ist ein Schlagwort wie „Rechnung“ oder „Versicherung“. Ein Dokument kann mehrere haben. Labels können auch bestimmen, welches Schema gilt: Alles mit „Rechnung“ wird dann als Rechnung gelesen.',
          'Beschreiben Sie bei einem Label kurz, wofür es steht. Das hilft Docuvate, es passend vorzuschlagen.',
        ],
      },
      {
        id: 'ordner',
        heading: 'Ordner',
        paragraphs: [
          'Ordner sind Ihre Ablage, wie auf dem Computer. Für das Lesen der Werte spielen sie keine Rolle.',
        ],
      },
      {
        id: 'status',
        heading: 'Vorgeschlagen, bestätigt, veröffentlicht',
        paragraphs: ['Jeder Wert hat einen Stand. So sehen Sie, worauf Sie sich verlassen können.'],
        bullets: [
          '**Vorgeschlagen:** Docuvate hat den Wert gelesen. Unsichere Vorschläge werden zu Aufgaben.',
          '**Bestätigt:** Sie haben den Wert geprüft oder korrigiert. Liest Docuvate das Dokument erneut, bleibt Ihr Wert stehen.',
          '**Veröffentlicht:** Sie haben den Stand eines Dokuments festgeschrieben. Diese Fassung ändert sich nicht mehr. Spätere Änderungen ergeben eine neue.',
        ],
      },
      {
        id: 'sicherheit',
        heading: 'Sicher oder unsicher',
        paragraphs: [
          'Docuvate schätzt bei jedem Wert, wie sicher es ist. Reicht das nicht, wird eine Aufgabe daraus. Fehlt eine Pflichtangabe, fragt Docuvate ebenfalls. Es rät nicht einfach.',
        ],
      },
      {
        id: 'konnektor',
        heading: 'Konnektor',
        paragraphs: [
          'Eine Verbindung zu einem Postfach, Speicher oder Scanner, aus dem neue Dokumente von selbst kommen. Mehr unter [Dokumente importieren](/docs/importieren#verbinden).',
        ],
      },
    ],
  },
  motivation: {
    meta: {
      title: 'Warum Docuvate | Docuvate Dokumentation',
      description:
        'Warum es Docuvate gibt: Dokumente sollen verlässliche Daten liefern, und der Mensch behält das letzte Wort.',
    },
    title: 'Warum Docuvate',
    lead: 'Fast jede Entscheidung in einem kleinen Unternehmen oder Haushalt hängt an Dokumenten. Docuvate macht daraus Daten, die Sie prüfen und nutzen können.',
    sections: [
      {
        id: 'problem',
        heading: 'Das Problem',
        paragraphs: [
          'Rechnungen, Verträge, Abrechnungen und Bescheide kommen als PDF, Scan oder Mailanhang. Die Information ist da, aber nicht nutzbar: Wer wissen will, welche Verträge sich nächsten Monat verlängern oder was im Quartal abfließt, tippt ab oder sucht.',
          'Eine Ablage hilft beim Wiederfinden. Welcher Betrag wann fällig ist, beantwortet sie nicht.',
        ],
      },
      {
        id: 'prinzipien',
        heading: 'Unsere Prinzipien',
        paragraphs: [],
        bullets: [
          '**Belege statt Behauptungen:** Jeder Wert soll auf seine Stelle im Original zeigen. Wie weit wir damit sind, steht unter [Stand und Ausblick](/docs/ausblick#grenzen).',
          '**Sie haben das letzte Wort:** Was Sie korrigieren, geht vor. Unsichere Werte legt Docuvate Ihnen vor, statt sie einfach zu übernehmen.',
          '**Ehrliche Unsicherheit:** Lieber eine Lücke melden als falsch raten.',
          '**Ihre Dokumente bleiben hier:** Docuvate Cloud liest sie auf Servern in Deutschland. Inhalte gehen nicht an externe KI-Dienste.',
          '**Kein Einschließen:** Ihre Daten laden Sie als CSV herunter. Docuvate gibt es außerdem zum [Selbstbetrieb](/docs/self-hosting).',
        ],
      },
      {
        id: 'ziel',
        heading: 'Wohin es geht',
        paragraphs: [
          'Wir messen uns daran, wie viele Dokumente pro Minute Ihrer Zeit zu verlässlichen Daten werden. Den Fristenkalender gibt es schon. Weitere Anwendungen sollen folgen, etwa eine Liquiditätsvorschau oder eine Nebenkostenprüfung.',
        ],
      },
    ],
  },
  importing: {
    meta: {
      title: 'Dokumente importieren | Docuvate Dokumentation',
      description:
        'Dateien hochladen und Postfächer, Speicher oder Scanner mit Docuvate verbinden.',
    },
    title: 'Dokumente importieren',
    lead: 'Laden Sie Dateien selbst hoch oder verbinden Sie Quellen, aus denen neue Dokumente von allein kommen.',
    sections: [
      {
        id: 'hochladen',
        heading: 'Dateien hochladen',
        paragraphs: [
          'Klicken Sie auf **Importieren**, ziehen Sie Ihre Dateien hinein und wählen Sie auf Wunsch einen Ordner. Docuvate liest im Hintergrund, Sie können weiterarbeiten.',
          'Es geht auch ohne Umweg: Ziehen Sie Dateien an eine beliebige Stelle im Fenster. Ist gerade ein Ordner geöffnet, landen sie darin.',
        ],
        bullets: [
          '**PDF und Bilder:** PDF, JPEG, PNG, TIFF, WebP, GIF',
          '**Office:** Word, Excel, PowerPoint und OpenDocument',
          '**Text und E-Mail:** TXT, Markdown, CSV, RTF, HTML, EML und MSG',
          'Eine Datei darf höchstens 25 MB groß sein.',
        ],
        callout: {
          variant: 'info',
          text: 'Passwortgeschützte PDFs kann Docuvate nicht lesen. Speichern Sie sie vorher ohne Schutz.',
        },
      },
      {
        id: 'verbinden',
        heading: 'Quellen verbinden',
        paragraphs: ['Verbindungen legen Sie unter **Struktur → Konnektoren** an.'],
        bullets: [
          '**Gmail:** mit Ihrer Gmail-Adresse und einem App-Passwort. Das erstellen Sie in Ihrem Google-Konto.',
          '**Andere Postfächer:** über IMAP, zum Beispiel bei GMX, iCloud oder Ihrem Anbieter. Mit Zwei-Faktor-Anmeldung brauchen Sie meist ein App-Passwort.',
          '**Microsoft Outlook:** durch Anmeldung bei Microsoft.',
          '**Scanner und Speicher:** über SFTP oder S3-kompatiblen Speicher. Die Zugangsdaten hat, wer Ihr Netzwerk betreut.',
          '**Paperless-ngx:** übernimmt ein bestehendes Archiv. Lesen Sie vorher die [Anleitung zum Umstieg](/docs/umstieg-von-paperless), sie ist etwas technischer.',
        ],
        callout: {
          variant: 'info',
          text: 'Aus Postfächern holt Docuvate nur Anhänge neuer Mails ab dem Tag der Verbindung. An Ihren Mails ändert es nichts. Steht bei einer Quelle „Noch nicht eingerichtet“, schreiben Sie an hello@docuvate.de.',
        },
      },
      {
        id: 'probleme',
        heading: 'Wenn ein Dokument fehlschlägt',
        paragraphs: [
          'Dateien, die sich nicht lesen lassen, stehen unter **Aufgaben**. Wählen Sie **Noch einmal versuchen**. Klappt es wieder nicht, prüfen Sie, ob die Datei geschützt oder beschädigt ist.',
        ],
      },
    ],
  },
  organizing: {
    meta: {
      title: 'Ordnen und finden | Docuvate Dokumentation',
      description: 'Ordner, Labels, Suche, Duplikate und Löschen in Docuvate.',
    },
    title: 'Ordnen und finden',
    lead: 'Unter „Dokumente“ liegt Ihre Ablage. Ordnen Sie so viel oder so wenig, wie Sie möchten: Die Suche findet Dokumente auch ohne Ordner.',
    sections: [
      {
        id: 'suchen',
        heading: 'Suchen',
        paragraphs: [
          'Mit `Strg K` durchsuchen Sie Texte, gelesene Werte und Labels. Docuvate findet auch Dokumente, die dem Sinn nach passen.',
        ],
      },
      {
        id: 'ordner',
        heading: 'Ordner und Labels',
        paragraphs: [
          'Kreuzen Sie in der Liste Dokumente an, um sie gemeinsam zu verschieben oder zu labeln. In der Ordneransicht ziehen Sie Dokumente einfach in einen Ordner. Fertige Label-Sets finden Sie im [Marktplatz](/marktplatz/labels).',
          'Weiß Docuvate nicht, was für ein Dokument es vor sich hat, fragt es unter **Aufgaben** nach. Aus Ihren Antworten lernt es.',
        ],
      },
      {
        id: 'duplikate',
        heading: 'Duplikate',
        paragraphs: [
          'Findet Docuvate gleiche oder fast gleiche Dokumente, fragt es unter **Aufgaben**: „Ist das dasselbe Dokument?“ Behalten Sie nur das neueste, werden ältere Exemplare archiviert. Gelöscht wird dabei nichts.',
        ],
      },
      {
        id: 'loeschen',
        heading: 'Löschen',
        paragraphs: [],
        callout: {
          variant: 'warning',
          text: 'Docuvate fragt vor jedem Löschen nach. Einen Papierkorb gibt es nicht. Nach dem Löschen haben Sie nur wenige Sekunden für **Rückgängig**, danach ist das Dokument endgültig weg.',
        },
      },
    ],
  },
  reviewing: {
    meta: {
      title: 'Aufgaben erledigen | Docuvate Dokumentation',
      description: 'Fragen von Docuvate beantworten: Werte bestätigen, ändern und veröffentlichen.',
    },
    title: 'Aufgaben erledigen',
    lead: 'Was Docuvate sicher liest, müssen Sie nicht ansehen. Alles andere wird eine Aufgabe, die Sie mit einem Klick beantworten.',
    sections: [
      {
        id: 'fragen',
        heading: 'Was Docuvate fragt',
        paragraphs: [],
        bullets: [
          '**Stimmt dieser Wert?** Docuvate hat etwas gefunden, ist sich aber nicht sicher.',
          '**Wo steht diese Angabe?** Das Schema verlangt sie, Docuvate hat sie nicht gefunden.',
          '**Welche Dokumentart ist das?** Docuvate hat kein passendes Schema erkannt.',
          '**Ist das dasselbe Dokument?** Der Inhalt gleicht einem vorhandenen.',
          'Dazu kommen Fragen Ihrer [Automationen](/docs/automationen) und Ergebnisse von Agenten.',
        ],
      },
      {
        id: 'entscheiden',
        heading: 'Antworten',
        paragraphs: [
          'Das Dokument steht direkt neben der Frage. Mit der Tastatur geht es am schnellsten:',
        ],
        bullets: [
          '`Enter`: Ja, stimmt',
          '`E`: ändern',
          '`N`: steht nicht drin',
          '`S`: überspringen',
          'Pfeiltasten: vorige oder nächste Aufgabe',
        ],
        callout: {
          variant: 'warning',
          text: 'Vergleichen Sie Beträge und Fristen mit dem Original, auch wenn Docuvate sicher ist. Welche Fehler wir kennen, steht unter [Stand und Ausblick](/docs/ausblick#grenzen).',
        },
      },
      {
        id: 'behalten',
        heading: 'Was mit Ihren Korrekturen passiert',
        paragraphs: [
          'Bestätigte und korrigierte Werte bleiben, auch wenn Docuvate ein Dokument neu liest. Docuvate nutzt sie als Beispiele für ähnliche Dokumente in Ihrem Arbeitsbereich.',
          'Einzige Ausnahme ist ein wiederholter [Abgleich mit Paperless-ngx](/docs/umstieg-von-paperless#abgleich).',
        ],
      },
      {
        id: 'veroeffentlichen',
        heading: 'Veröffentlichen',
        paragraphs: [
          'Mit **Veröffentlichen** halten Sie eine Fassung eines Dokuments fest, zum Beispiel für die Steuer. Spätere Korrekturen ändern sie nicht. „Veröffentlicht“ heißt nicht öffentlich: Die Daten bleiben in Ihrem Arbeitsbereich.',
        ],
      },
    ],
  },
  deadlines: {
    meta: {
      title: 'Fristen und Erinnerungen | Docuvate Dokumentation',
      description: 'Fristenkalender, Erinnerungen per E-Mail und Abo im eigenen Kalender.',
    },
    title: 'Fristen und Erinnerungen',
    lead: 'Docuvate sammelt Fälligkeiten, Kündigungstermine und andere Daten aus Ihren Dokumenten in einem Kalender.',
    sections: [
      {
        id: 'kalender',
        heading: 'Welche Termine erscheinen',
        paragraphs: [
          'Der Kalender ist eine Ansicht unter **Dokumente**. Er zeigt Datumsfelder, die im Schema eine Rolle haben, zum Beispiel „Fälligkeit“ oder „Kündbar bis“. Fertige Schemas aus dem Marktplatz bringen die Rollen mit.',
          'Unbestätigte Termine erscheinen auch, mit dem Hinweis „unsicher“.',
        ],
        callout: {
          variant: 'warning',
          text: 'Verlassen Sie sich bei wichtigen Fristen nicht allein auf Docuvate. Prüfen Sie das Datum im Original und bestätigen Sie es.',
        },
      },
      {
        id: 'erinnern',
        heading: 'Per E-Mail erinnern lassen',
        paragraphs: [
          'Schalten Sie im Kalender **Per E-Mail erinnern** ein. Wie früh sie kommt, hängt von der Rolle ab:',
        ],
        bullets: [
          'Termin: 1 Tag vorher',
          'Fälligkeit und Frist: 3 Tage vorher',
          'Kündbar bis und Gültig bis: 14 Tage vorher',
          'Laufzeitende: 30 Tage vorher',
        ],
      },
      {
        id: 'abonnieren',
        heading: 'Im eigenen Kalender sehen',
        paragraphs: [
          'Öffnen Sie im Kalender **Weitere Aktionen → Im eigenen Kalender abonnieren**. Das erzeugt einen privaten Link für Google Kalender, Outlook oder Apple Kalender. Er wird nur einmal angezeigt.',
        ],
        callout: {
          variant: 'info',
          text: 'Wer den Link hat, sieht Titel, Daten und Beträge, aber keine Dateien. Sie können ihn jederzeit widerrufen.',
        },
      },
    ],
  },
  cases: {
    meta: {
      title: 'Vorgänge und Zeitverlauf | Docuvate Dokumentation',
      description:
        'Angebot, Aufmaß, Abnahme und Rechnungen eines Auftrags in einer Zeile sehen, mit nächster Frist und Rechnungssumme.',
    },
    title: 'Vorgänge und Zeitverlauf',
    lead: 'Was zusammengehört, steht zusammen: Docuvate verbindet Dokumente mit derselben Auftrags- oder Vertragsnummer und zeigt sie auf der Übersicht im Zeitverlauf.',
    sections: [
      {
        id: 'auftrag',
        heading: 'Einen ganzen Auftrag verfolgen',
        paragraphs: [
          'Bei einem Bauvorhaben kommen Angebot, Aufmaß, Abnahmeprotokoll, Mängelanzeige und mehrere Rechnungen zusammen. Tragen sie dieselbe Auftragsnummer, macht Docuvate daraus einen **Vorgang**: einen Balken vom ersten Dokument bis zum letzten Termin.',
          'Klicken Sie auf den Balken, um alle Dokumente der Reihe nach zu sehen.',
        ],
        shot: {
          name: 'cases',
          height: 503,
          phoneHeight: 815,
          caption:
            'Vier Bauvorhaben eines erfundenen Betriebs. Geöffnet ist das Dach im Lindenweg: Die Rechnungen liegen 1.250 € über dem Angebot, und bis 15. Januar sind noch Mängel zu beseitigen.',
          alt: 'Zeitverlauf in Docuvate mit vier Aufträgen als Balken. Unter dem Auftrag AU-2026-118 stehen Angebot, Aufmaß, zwei Abschläge, Abnahme und Schlussrechnung mit Datum und Betrag.',
        },
        bullets: [
          '**Nächste Frist:** steht direkt am Balken, zum Beispiel „Mängel beseitigen bis 15.01.“, egal aus welchem Dokument sie kommt.',
          '**Rechnungssumme:** Abschlags- und Schlussrechnungen werden zusammengezählt. Das Angebot steht mit seinem Betrag daneben und zählt nicht mit. So sehen Sie, ob ein Auftrag teurer wird als angeboten.',
          '**Viele Aufträge:** Oben stehen die vier mit den nächsten Fristen. Die übrigen Fristen sind je Monat gezählt.',
        ],
      },
      {
        id: 'vertraege',
        heading: 'Verträge mit Nachträgen',
        paragraphs: [
          'Vertrag, Nachträge und Schreiben mit derselben Vertragsnummer sind ein einziger Balken. Nennt ein neuerer Nachtrag ein anderes Laufzeitende oder eine andere Kündigungsfrist, gilt das neuere Datum.',
        ],
      },
      {
        id: 'einrichten',
        heading: 'So richten Sie es ein',
        paragraphs: [],
        steps: [
          {
            title: 'Vorlagen übernehmen',
            body: 'Im [Marktplatz](/marktplatz) gibt es unter **Handwerk und Bau** Schemas für Angebot, Aufmaß, Abnahmeprotokoll und Mängelanzeige. Die Schemas für Eingangs-, Ausgangs- und Handwerkerrechnungen passen dazu.',
          },
          {
            title: 'Schemas zuordnen',
            body: 'Legen Sie nach dem Übernehmen fest, für welche Labels ein Schema gilt, zum Beispiel „Abnahme“ für das Abnahmeprotokoll.',
          },
          {
            title: 'Dokumente importieren',
            body: 'Docuvate sucht in jedem Dokument nach der Nummer. Findet es keine, tragen Sie sie im Feld **Auftrag oder Projekt** selbst ein.',
          },
        ],
        callout: {
          variant: 'info',
          text: 'Nutzen Sie ein Schema schon länger? Dann bietet Docuvate dort die neue Fassung aus dem Marktplatz an. Bereits gelesene Dokumente analysieren Sie danach neu oder ergänzen die Nummer von Hand.',
        },
      },
      {
        id: 'eigene',
        heading: 'Eigene Schemas verbinden',
        paragraphs: [
          'Geben Sie im Schema dem Textfeld mit der Nummer die Rolle **Vorgang**. Dokumente verschiedener Schemas finden zusammen, wenn die Nummer überall im selben Feld steht. Leerzeichen und Groß- oder Kleinschreibung sind egal.',
          'Das geht nicht nur auf dem Bau: Förderbescheide lassen sich über das Aktenzeichen verbinden, Bewerbungen über die Kennziffer der Stelle.',
        ],
      },
    ],
  },
  data: {
    meta: {
      title: 'Daten nutzen | Docuvate Dokumentation',
      description: 'Gelesene Werte als Tabelle ansehen und als CSV herunterladen.',
    },
    title: 'Daten nutzen',
    lead: 'Jedes Schema ist zugleich eine Tabelle: eine Zeile je Dokument, eine Spalte je Feld.',
    sections: [
      {
        id: 'ansichten',
        heading: 'Werte als Tabelle',
        paragraphs: [
          'Die Tabelle ist eine Ansicht unter **Dokumente → Daten**. Wählen Sie ein Schema und dann den Stand:',
        ],
        bullets: [
          '**Aktuell:** alles, was jetzt da ist, auch unbestätigte Werte. **Nur bestätigte** blendet sie aus.',
          '**Veröffentlicht:** festgeschriebene Stände, die sich nicht mehr ändern. Nehmen Sie diese für Auswertungen und Weitergabe.',
          'Summen bildet Docuvate nur innerhalb einer Währung.',
        ],
      },
      {
        id: 'csv',
        heading: 'Als CSV herunterladen',
        paragraphs: [
          '**Export** lädt die Tabelle als CSV herunter, zum Beispiel für Excel oder Ihre Steuerberatung.',
        ],
      },
      {
        id: 'assistenten',
        heading: 'KI-Assistenten und eigene Programme',
        paragraphs: [
          'KI-Assistenten verbinden Sie als [Agenten](/docs/automationen#agenten). Für eigene Programme gibt es Zugriffsschlüssel unter **Einstellungen → API und KI-Assistenten**. Das ist technischer und steht unter [Zugriffsschlüssel und MCP](/docs/service-schluessel).',
        ],
        callout: {
          variant: 'warning',
          text: 'Was ein Assistent liest, verarbeitet auch dessen Anbieter. Geben Sie jedem nur die Rechte, die er braucht, und entfernen Sie, was Sie nicht mehr nutzen.',
        },
      },
    ],
  },
  automations: {
    meta: {
      title: 'Automationen und Agenten | Docuvate Dokumentation',
      description:
        'Wiederkehrende Arbeit abgeben: fertige Automationen, eigene Abläufe und KI-Assistenten.',
    },
    title: 'Automationen und Agenten',
    lead: 'Eine Automation wartet auf ein Ereignis, erledigt etwas und fragt Sie, wenn sie eine Entscheidung braucht.',
    sections: [
      {
        id: 'uebernehmen',
        heading: 'Fertige Automation übernehmen',
        paragraphs: [
          'Im [Marktplatz](/marktplatz/automationen) gibt es fertige Automationen, zum Beispiel für Kündigungsfristen oder hohe Beträge.',
        ],
        steps: [
          {
            title: 'Aussuchen',
            body: 'Öffnen Sie **Struktur → Marktplatz → Automationen** und wählen Sie **Übernehmen**.',
          },
          {
            title: 'Einstellen',
            body: 'Legen Sie die Werte fest, etwa ab welchem Betrag Docuvate nachfragen soll.',
          },
          {
            title: 'Einschalten',
            body: 'Sie gilt ab dann für neue Dokumente. Ältere holen Sie mit **Auf vorhandene Dokumente anwenden** nach.',
          },
        ],
      },
      {
        id: 'bauen',
        heading: 'Eigene Automation bauen',
        paragraphs: [
          'Unter **Automationen → Neue Automation** legen Sie fest, wann sie startet und was dann passiert. Eine Änderung am Ablauf ist zuerst ein Entwurf und gilt erst, wenn Sie sie übernehmen.',
        ],
        bullets: [
          '**Wenn:** Ein Dokument ist gelesen, alle Angaben sind geklärt oder ein Datum rückt näher.',
          '**Dann:** ablegen, Label vergeben, E-Mail schicken, an einen Konnektor übergeben oder einen Agenten beauftragen.',
          '**Frage:** Docuvate legt Ihnen eine Aufgabe mit Ihren eigenen Antworten hin.',
        ],
      },
      {
        id: 'agenten',
        heading: 'Agenten verbinden',
        paragraphs: [
          'Ein Agent ist ein eigenes Programm, zum Beispiel ein KI-Assistent auf Ihrem Rechner. Er holt sich Aufträge bei Docuvate ab. Unter **Agenten → Agent verbinden** bestimmen Sie, was er sehen und tun darf:',
        ],
        bullets: [
          '**Nur lesen:** sucht und beantwortet Fragen.',
          '**Vorschlagen:** Ergebnisse warten unter „Aufgaben“, bis Sie sie übernehmen.',
          '**Selbst ablegen:** darf zusätzlich Dokumente verschieben und Labels vergeben.',
          'Den Zugriff können Sie auf einen Ordner oder ein Label begrenzen.',
        ],
        callout: {
          variant: 'info',
          text: 'Werte bestätigen, Löschen und Veröffentlichen bleibt bei Ihnen. Die Einrichtung braucht etwas Technikwissen und steht unter [Zugriffsschlüssel und MCP](/docs/service-schluessel#agenten).',
        },
      },
    ],
  },
  account: {
    meta: {
      title: 'Konto und Datenschutz | Docuvate Dokumentation',
      description: 'Anmeldung absichern, und wo Ihre Dokumente in Docuvate Cloud liegen.',
    },
    title: 'Konto und Datenschutz',
    lead: 'So sichern Sie Ihre Anmeldung, und das passiert mit Ihren Dokumenten.',
    sections: [
      {
        id: 'anmeldung',
        heading: 'Anmeldung absichern',
        paragraphs: ['Alles dazu steht unter **Einstellungen → Konto und Sicherheit**.'],
        bullets: [
          '**Zwei-Faktor-Anmeldung:** Docuvate fragt zusätzlich nach einem Code aus Ihrer Authenticator-App. Bewahren Sie die Wiederherstellungscodes sicher auf, die Sie beim Einrichten sehen.',
          '**Passkey:** Anmelden ohne Passwort, etwa mit Fingerabdruck.',
          '**Passwort vergessen:** Über die Anmeldeseite erhalten Sie einen Link per E-Mail. Er gilt eine Stunde.',
        ],
      },
      {
        id: 'speicherort',
        heading: 'Wo Ihre Dokumente liegen',
        paragraphs: [],
        bullets: [
          'Auf Servern in Deutschland. Dort liest Docuvate sie auch.',
          'Inhalte gehen nicht an externe KI-Dienste, außer Sie verbinden selbst einen Assistenten.',
          'Ihr Arbeitsbereich ist von allen anderen getrennt.',
          'Datenbank und Dateien werden jede Nacht gesichert, die Sicherungen 14 Tage aufbewahrt.',
        ],
        callout: {
          variant: 'info',
          text: 'Mehr dazu, auch was noch fehlt, steht unter [Vertrauen](/vertrauen) und in der [Datenschutzerklärung](/datenschutz).',
        },
      },
      {
        id: 'beenden',
        heading: 'Hilfe, Vertrag und Kündigung',
        paragraphs: [
          'Schreiben Sie an hello@docuvate.de, wenn Sie Hilfe brauchen, einen Vertrag zur Auftragsverarbeitung benötigen oder Ihr Konto löschen lassen möchten. In der App selbst lässt sich ein Konto noch nicht löschen.',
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
          'Angaben nach eigenem Schema lesen und unklare als Aufgabe erhalten',
          'Fristen als Kalender, mit Erinnerung per E-Mail',
          'Zusammengehörige Dokumente [als Vorgang verfolgen](/docs/vorgaenge), etwa einen ganzen Bauauftrag',
          'Daten als Tabelle und CSV',
          'Automationen aus dem Marktplatz oder selbst gebaut',
          'Eigene KI-Assistenten als Agenten, mit Freigabe durch Sie',
        ],
      },
      {
        id: 'grenzen',
        heading: 'Bekannte Grenzen',
        paragraphs: ['Stand: 22. Dezember 2026.'],
        bullets: [
          '**Beträge:** Ohne Tausenderpunkt kann die erste Ziffer fehlen, etwa 644,76 statt 1644,76. Prüfen Sie Beträge vor dem Bestätigen.',
          '**Fundstelle:** Docuvate markiert einen gelesenen Wert im Dokument. Kommt derselbe Wert mehrmals vor, kann die Markierung an der falschen Stelle sitzen.',
          '**E-Rechnungen:** Docuvate liest ZUGFeRD ab Version 2, Factur-X und XRechnung. Bei ZUGFeRD 1.0 zählt nur die sichtbare Seite. Früher hochgeladene Rechnungen brauchen eine neue Analyse. E-Rechnungen ausstellen kann Docuvate nicht.',
          '**Am Anfang mehr Fragen:** Docuvate braucht einige bestätigte Beispiele, bevor es Labels vorschlägt und Werte sicher liest.',
          '**Originale herunterladen:** Das geht im geöffneten Dokument, immer eine Datei auf einmal. Ihre Daten bekommen Sie als CSV. Brauchen Sie alle Dateien, schreiben Sie uns.',
        ],
      },
      {
        id: 'arbeit',
        heading: 'Woran wir arbeiten',
        paragraphs: ['Ohne Termine, denn die Reihenfolge kann sich ändern.'],
        bullets: [
          '**Agenten von Docuvate:** Heute verbinden Sie eigene. Künftig soll Docuvate selbst Aufgaben vorbereiten, zum Beispiel eine Kündigung. Was nach außen geht, geben immer Sie frei.',
          '**Fundstelle an jedem Wert:** Seite und Position werden mitgespeichert, damit die Markierung immer stimmt.',
        ],
        callout: {
          variant: 'info',
          text: 'Fehlt Ihnen etwas oder stimmt hier etwas nicht? Schreiben Sie an hello@docuvate.de.',
        },
      },
    ],
  },
};
