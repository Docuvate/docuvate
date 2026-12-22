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
            title: 'Schema übernehmen',
            body: 'Ein Schema sagt Docuvate, welche Werte es lesen soll. Öffnen Sie **Einrichten → Marktplatz** und übernehmen Sie eines, zum Beispiel für Rechnungen. Sie erhalten eine eigene Kopie, die Sie anpassen können.',
          },
          {
            title: 'Dokumente importieren',
            body: 'Klicken Sie auf **Importieren** und ziehen Sie Dateien hinein. Fünf bis zehn typische Dokumente reichen für den Anfang.',
          },
          {
            title: 'Label vergeben',
            body: 'Gehört zum Schema ein Label, etwa „Rechnung“, geben Sie es den ersten Dokumenten selbst. Nach einigen Beispielen schlägt Docuvate Labels vor.',
          },
          {
            title: 'Werte prüfen',
            body: 'Im **Eingang** fragt Docuvate nach allem, was es nicht sicher weiß. Bestätigen oder korrigieren Sie die Werte. Je mehr Beispiele es kennt, desto weniger fragt es.',
          },
        ],
      },
      {
        id: 'menue',
        heading: 'Wo Sie was finden',
        paragraphs: ['Links steht das Menü: oben die tägliche Arbeit, darunter das Einrichten.'],
        bullets: [
          '**Übersicht:** was als Nächstes ansteht.',
          '**Eingang:** alles, was Sie [entscheiden müssen](/docs/pruefen).',
          '**Dokumente:** Ihre [Ablage](/docs/ordnen) mit Ordnern, Labels und Suche.',
          '**Fristen:** [Fälligkeiten und Kündigungstermine](/docs/fristen) als Kalender und Liste.',
          '**Datenansichten:** die gelesenen Werte [als Tabelle](/docs/daten).',
          '**Einrichten:** Schemas, Labels, Marktplatz und Konnektoren.',
        ],
        callout: {
          variant: 'info',
          text: 'Mit `Strg K` suchen Sie von überall, auf dem Mac mit `Cmd K`. `I` öffnet den Import.',
        },
      },
    ],
  },
  concepts: {
    meta: {
      title: 'Grundbegriffe | Docuvate Dokumentation',
      description: 'Dokumente, Schemas, Labels, Vorschläge und Revisionen einfach erklärt.',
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
          '**Vorgeschlagen:** Docuvate hat den Wert gelesen. Unsichere Vorschläge landen im Eingang.',
          '**Bestätigt:** Sie haben den Wert geprüft oder korrigiert. Liest Docuvate das Dokument erneut, bleibt Ihr Wert stehen.',
          '**Veröffentlicht:** Sie haben den Stand eines Dokuments festgeschrieben. Er ändert sich nicht mehr; spätere Änderungen ergeben eine neue Revision.',
        ],
      },
      {
        id: 'konfidenz',
        heading: 'Konfidenz',
        paragraphs: [
          'Die Prozentzahl neben einem Vorschlag zeigt, wie sicher sich Docuvate ist. Liegt sie unter der Schwelle, fragt Docuvate lieber nach. Findet es nichts Passendes, bleibt das Feld leer.',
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
        paragraphs: ['Verbindungen legen Sie unter **Einrichten → Konnektoren** an.'],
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
          'Unter **Dokumente** hilft der Filter **Fehlgeschlagen**. Kreuzen Sie das Dokument an und wählen Sie **Neu analysieren**. Klappt es wieder nicht, prüfen Sie, ob die Datei geschützt oder beschädigt ist.',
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
          'Kreuzen Sie Dokumente an, um sie gemeinsam zu verschieben oder zu labeln. Fertige Label-Sets finden Sie im [Marktplatz](/marktplatz/labels).',
          'Vorgeschlagene Labels bestätigen Sie im Eingang. Daraus lernt Docuvate, was zu Ihren Dokumenten passt.',
        ],
      },
      {
        id: 'duplikate',
        heading: 'Duplikate',
        paragraphs: [
          'Findet Docuvate gleiche oder fast gleiche Dokumente, erscheint **Duplikate** im Menü. Sie entscheiden: das neueste behalten und die anderen archivieren, oder „Kein Duplikat“. Gelöscht wird dabei nichts.',
        ],
      },
      {
        id: 'loeschen',
        heading: 'Löschen',
        paragraphs: [],
        callout: {
          variant: 'warning',
          text: 'Es gibt keinen Papierkorb. Nach dem Löschen haben Sie nur wenige Sekunden für **Rückgängig**, danach ist das Dokument endgültig weg.',
        },
      },
    ],
  },
  reviewing: {
    meta: {
      title: 'Werte prüfen | Docuvate Dokumentation',
      description: 'Offene Werte im Eingang bestätigen, korrigieren und veröffentlichen.',
    },
    title: 'Werte prüfen',
    lead: 'Was Docuvate sicher liest, müssen Sie nicht ansehen. Alles andere wartet im Eingang auf Ihre Entscheidung.',
    sections: [
      {
        id: 'eingang',
        heading: 'Was im Eingang liegt',
        paragraphs: [],
        bullets: [
          '**Unsichere Werte:** Docuvate hat etwas gefunden, ist sich aber nicht sicher.',
          '**Fehlende Pflichtangaben:** Das Schema verlangt eine Angabe, die Docuvate nicht gefunden hat.',
          '**Nicht klassifiziert:** Die Dokumentart ist noch offen.',
          '**Zur Veröffentlichung:** Alles ist geprüft, Sie können den Stand festschreiben.',
        ],
      },
      {
        id: 'entscheiden',
        heading: 'Entscheiden',
        paragraphs: [
          '**Werte prüfen** zeigt die offenen Werte nacheinander, direkt neben dem Dokument. Mit der Tastatur geht es am schnellsten:',
        ],
        bullets: [
          '`Enter` oder `A`: bestätigen',
          '`E`: korrigieren',
          '`X`: Vorschlag verwerfen',
          '`N`: Angabe steht nicht im Dokument',
          '`J` und `K`: vor und zurück',
          '`S`: überspringen',
        ],
        callout: {
          variant: 'warning',
          text: 'Vergleichen Sie Beträge und Fristen mit dem Original, auch bei hoher Konfidenz. Welche Fehler wir kennen, steht unter [Stand und Ausblick](/docs/ausblick#grenzen).',
        },
      },
      {
        id: 'behalten',
        heading: 'Was mit Ihren Korrekturen passiert',
        paragraphs: [
          'Bestätigte und korrigierte Werte bleiben, auch wenn Sie ein Dokument neu analysieren. Docuvate nutzt sie als Beispiele für ähnliche Dokumente in Ihrem Arbeitsbereich.',
          'Einzige Ausnahme ist ein wiederholter [Abgleich mit Paperless-ngx](/docs/umstieg-von-paperless#abgleich).',
        ],
      },
      {
        id: 'veroeffentlichen',
        heading: 'Veröffentlichen',
        paragraphs: [
          'Mit **Veröffentlichen** schreiben Sie den Stand eines Dokuments fest. „Veröffentlicht“ heißt nicht öffentlich: Die Daten bleiben in Ihrem Arbeitsbereich.',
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
          'Unter **Fristen** stehen Datumsfelder, die im Schema eine Rolle haben, zum Beispiel „Fälligkeit“ oder „Kündbar bis“. Fehlt die Rolle, weist die Seite darauf hin.',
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
          'Schalten Sie auf der Seite **Fristen** die Erinnerung per E-Mail ein. Wie früh sie kommt, hängt von der Rolle ab:',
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
          '**Im Kalender abonnieren** erzeugt einen privaten Link für Google Kalender, Outlook oder Apple Kalender. Er wird nur einmal angezeigt.',
        ],
        callout: {
          variant: 'info',
          text: 'Wer den Link hat, sieht Titel, Daten und Beträge, aber keine Dateien. Sie können ihn jederzeit widerrufen.',
        },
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
        heading: 'Datenansichten',
        paragraphs: ['Unter **Datenansichten** wählen Sie ein Schema und dann den Stand:'],
        bullets: [
          '**Aktuell:** alles, was jetzt da ist, auch unbestätigte Werte. **Nur bestätigt** blendet sie aus.',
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
          'Assistenten wie Claude können mit einem Zugriffsschlüssel in Ihren Dokumenten suchen. Der Schlüssel entsteht unter **Einstellungen → API und KI-Assistenten**. Die Einrichtung ist technischer und steht unter [Zugriffsschlüssel und MCP](/docs/service-schluessel).',
        ],
        callout: {
          variant: 'warning',
          text: 'Was ein Assistent liest, verarbeitet auch dessen Anbieter. Geben Sie nur Schlüssel mit „Nur lesen“ weiter und widerrufen Sie, was Sie nicht mehr brauchen.',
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
          'Felder nach eigenem Schema lesen, prüfen und veröffentlichen',
          'Fristen als Kalender, mit Erinnerung per E-Mail',
          'Daten als Tabelle und CSV',
        ],
      },
      {
        id: 'grenzen',
        heading: 'Bekannte Grenzen',
        paragraphs: ['Stand: 22. Dezember 2026.'],
        bullets: [
          '**Beträge:** Ohne Tausenderpunkt kann die erste Ziffer fehlen, etwa 644,76 statt 1644,76. Prüfen Sie Beträge vor dem Bestätigen.',
          '**Fundstelle:** Docuvate markiert einen gelesenen Wert im Dokument. Kommt derselbe Wert mehrmals vor, kann die Markierung an der falschen Stelle sitzen.',
          '**E-Rechnungen:** Die eingebetteten Daten von ZUGFeRD und Factur-X werden noch nicht ausgelesen, nur die sichtbare Seite.',
          '**Am Anfang mehr Fragen:** Docuvate braucht einige bestätigte Beispiele, bevor es Labels vorschlägt und Werte sicher liest.',
          '**Originale herunterladen:** In der App gibt es dafür noch keinen Knopf. Ihre Daten bekommen Sie als CSV. Brauchen Sie Ihre Dateien, schreiben Sie uns.',
        ],
      },
      {
        id: 'arbeit',
        heading: 'Woran wir arbeiten',
        paragraphs: ['Ohne Termine, denn die Reihenfolge kann sich ändern.'],
        bullets: [
          '**Einfacheres Menü:** Aus „Eingang“ wird „Aufgaben“. Kalender und Datenansichten ziehen zu „Dokumente“, Schemas, Labels und Konnektoren unter „Struktur“.',
          '**Automationen:** Einordnen, Lücken schließen und Duplikate erkennen als Abläufe, die Sie einsehen und anpassen können. Eigene Abläufe sollen folgen.',
          '**Agenten:** Ein Agent bereitet Aufgaben vor, zum Beispiel eine Kündigung. Löschen, Veröffentlichen und alles, was nach außen geht, bleibt bei Ihnen.',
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
