// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { SDK_FLUTTER_PUBSPEC, SDK_NODE_INSTALL_PNPM } from '../lib/sdkInstallSnippets.ts';
import type { SiteContent } from './types';

export const deContent: SiteContent = {
  nav: {
    docs: 'Dokumentation',
    api: 'API',
    sdks: 'SDKs',
    comparisons: 'Vergleiche',
    marketplace: 'Marktplatz',
    features: 'Funktionen',
    compare: 'Vergleich',
    trust: 'Vertrauen',
  },
  footer: {
    tagline: 'Verträge, Rechnungen und Fristen im Blick.',
    product: 'Produkt',
    developers: 'Entwickler',
    assistants: 'Für KI',
    legal: 'Rechtliches',
    privacy: 'Datenschutz',
    imprint: 'Impressum',
    license: 'Lizenz',
    github: 'GitHub',
    contactEmail: 'hello@docuvate.de',
    copyrightLine: '© 2026 Docuvate',
  },
  legal: {
    emptyValue: 'Noch nicht hinterlegt',
    imprint: {
      title: 'Impressum',
      ddgFallback: 'Angaben gemäß § 5 DDG',
      emailLabel: 'E-Mail',
    },
    privacy: {
      title: 'Datenschutz',
      contactLabel: 'Kontakt',
      controllerLabel: 'Verantwortlicher',
      paragraphs: [
        'Diese Marketing-Website ist eine statische Seite, die über GitHub Pages (GitHub, Inc., USA) ausgeliefert wird. Beim Aufruf können technische Daten wie IP-Adressen in Server-Logfiles verarbeitet werden. Details: https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement',
        'Rechtsgrundlage für den Betrieb dieser Informationsseite ist Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einer erreichbaren Produkt- und Dokumentationspräsenz).',
        'Speicherdauer: Logdaten beim Hosting-Anbieter richten sich nach dessen Richtlinien; wir speichern auf dieser Site keine Besucherprofile.',
        'Warteliste: Wenn Sie sich auf docuvate.de in die Warteliste eintragen, verarbeiten wir Ihre E-Mail-Adresse und Ihre freiwilligen Angaben (Name, Unternehmen, privat oder geschäftlich, ungefähre Dokumentmenge, Freitext zu Ihren Dokumenten), die Sprache, die verweisende Website sowie die Zeitpunkte Ihrer Einwilligung und Bestätigung. Zweck ist, Sie zu benachrichtigen, sobald bezahlte Pläne buchbar sind, und den Bedarf einzuschätzen. Rechtsgrundlage ist Ihre Einwilligung (Art. 6 Abs. 1 lit. a DSGVO), die Sie per Bestätigungslink erteilen (Double-Opt-in) und jederzeit über den Link in der Mail oder per Mail an uns widerrufen können. Unbestätigte Anmeldungen löschen wir nach 30 Tagen, bestätigte, sobald Sie sich austragen, spätestens 12 Monate nach dem Start der bezahlten Pläne. Die Daten werden auf den Servern von Docuvate Cloud gespeichert (siehe unten). Name, E-Mail-Adresse, Unternehmen und die ungefähre Dokumentmenge bestätigter Einträge übernehmen wir in unsere Kundenverwaltung (Twenty), die wir selbst auf einem Server in Frankfurt am Main betreiben. Wir schicken Ihnen keine Werbung.',
        'Docuvate Cloud, Konto: Für Ihr Konto verarbeiten wir Name, E-Mail-Adresse, Passwort (nur als Hash), Passkeys oder den zweiten Faktor, Ihre Rolle im Arbeitsbereich und Ihre Anmeldesitzungen mit IP-Adresse und Browserkennung. Rechtsgrundlage ist der Vertrag mit Ihnen (Art. 6 Abs. 1 lit. b DSGVO). Wann Sie welchen Bedingungen zugestimmt haben, halten wir fest, um es nachweisen zu können (Art. 6 Abs. 1 lit. f DSGVO).',
        'Docuvate Cloud, Dokumente: Wir speichern Ihre Dokumente, die daraus gelesenen Texte und Werte, Ihre Korrekturen und die Zugangsdaten verbundener Dienste, letztere verschlüsselt. Die Erkennung läuft auf unseren Servern. Dokumente gehen nicht an externe KI-Dienste, es sei denn, Sie verbinden selbst einen KI-Assistenten mit Docuvate. Rechtsgrundlage ist der Vertrag. Verarbeiten Sie Daten anderer für Ihr Unternehmen, sind Sie verantwortlich und wir verarbeiten sie in Ihrem Auftrag (https://docuvate.de/auftragsverarbeitung).',
        'Hosting und E-Mail: Docuvate Cloud läuft in Rechenzentren in Deutschland bei der Hetzner Online GmbH, Industriestr. 25, 91710 Gunzenhausen. E-Mails wie Bestätigungen, Einladungen und Erinnerungen verschicken wir über einen Mailserver (mailcow), den wir selbst betreiben. Mit Hetzner besteht ein Vertrag zur Auftragsverarbeitung.',
        'Protokolle in der Cloud: Ein Protokoll sicherheitsrelevanter Vorgänge (wer, was, wann, IP-Adresse) bewahren wir 400 Tage auf, um Missbrauch zu erkennen und aufzuklären (Art. 6 Abs. 1 lit. f DSGVO). Technische Protokolle der Server werden laufend überschrieben.',
        'Speicherdauer in der Cloud: Ihre Daten bleiben gespeichert, bis Sie sie oder Ihr Konto löschen. Aus den verschlüsselten Sicherungen verschwinden sie spätestens nach 45 Tagen. Rechnungen bewahren wir so lange auf, wie das Steuerrecht es verlangt.',
        'Cookies in der App: app.docuvate.de setzt nur technisch notwendige Cookies für die Anmeldung (§ 25 Abs. 2 TDDDG). Wie oft welche Seiten der App geöffnet werden, zählen wir ohne Cookies, siehe „Statistik“.',
        'Sie können Auskunft, Berichtigung, Löschung, Einschränkung und Übertragung Ihrer Daten verlangen und der Verarbeitung aus berechtigtem Interesse widersprechen. Eine Kopie Ihrer Daten laden Sie in den Einstellungen selbst herunter, dort löschen Sie auch Ihr Konto. Außerdem können Sie sich bei einer Aufsichtsbehörde beschweren, zuständig für uns ist der Hessische Beauftragte für Datenschutz und Informationsfreiheit.',
        'Verbundene Dienste: Verbinden Sie ein Postfach (Gmail, Microsoft Outlook, IMAP) oder einen Speicher, ruft Docuvate in Ihrem Auftrag nur Anhänge und Dateien ab und verändert dort nichts. Für die Anmeldung bei Google oder Microsoft gelten zusätzlich deren Datenschutzbestimmungen. Sie können eine Verbindung jederzeit trennen.',
        'Marktplatz: Die Seiten des Marktplatzes laden die aktuellen Einträge von app.docuvate.de, unserem Server in Deutschland. Dabei wird technisch bedingt Ihre IP-Adresse übertragen, Cookies werden nicht gesetzt.',
        'Lokale Speicherung: Im Browser speichern wir nur Ihre Wahl für Sprache (`docuvate-site-locale`) und Farbschema (`docuvate-site-theme`) in localStorage, damit Einstellungen beim nächsten Besuch erhalten bleiben.',
        'Anfragen und Rückmeldungen: Schreiben Sie uns per E-Mail oder über „Hilfe & Feedback“ auf docuvate.de, verarbeiten wir Ihre Angaben, um zu antworten, in unserem Ticketsystem (Zammad), das wir selbst auf einem Server in Frankfurt am Main betreiben. Rechtsgrundlage ist der Vertrag mit Ihnen oder unser berechtigtes Interesse, Anfragen zu beantworten (Art. 6 Abs. 1 lit. b und f DSGVO). Wir löschen sie spätestens drei Jahre nach Ende des Jahres, in dem die Anfrage erledigt ist.',
        'Statistik: Auf docuvate.de und in Docuvate Cloud zählen wir Seitenaufrufe und einzelne Schritte, zum Beispiel ob jemand die Warteliste öffnet oder ein Konto anlegt, mit Swetrix, das wir selbst betreiben, ohne Cookies und ohne etwas in Ihrem Browser zu speichern. Erfasst werden die aufgerufene und die verweisende Seite, Kampagnenangaben in der Adresse, Browser, Betriebssystem, Geräteart, Sprache, ungefährer Ort (bis zur Stadt) und Ladezeiten. Aus der App erfassen wir nur, welche Art von Seite geöffnet wird, nie Namen, Kennungen oder Inhalte Ihrer Dokumente und nicht, welches Konto sie öffnet. Ihre IP-Adresse wird nur kurz verarbeitet, um Aufrufe zu einer Sitzung zusammenzufassen, und nicht gespeichert. Die Daten liegen auf unserem Server in Frankfurt am Main. Rechtsgrundlage ist unser berechtigtes Interesse, das Angebot zu verbessern (Art. 6 Abs. 1 lit. f DSGVO). Den Server in Frankfurt, auf dem Statistik, Ticketsystem und Kundenverwaltung laufen, stellt (Anbieter noch eintragen). Sendet Ihr Browser „Do Not Track“, wird nichts erfasst. Cookies setzen wir auf dieser Website nicht.',
      ],
    },
    license: {
      title: 'Lizenz (Community & Enterprise)',
      intro: [
        'Docuvate ist source-available (fair-code), nicht quelloffen im OSI-Sinne. Die Community Edition steht unter der Sustainable Use License 1.0 (SUL): kostenlos für privates und internes betriebliches Self-Hosting auf Infrastruktur, die Sie kontrollieren.',
        'Docuvate Enterprise und Docuvate Cloud sind separate kommerzielle Produkte (eigenes Repository), die auf dieser Community Edition aufbauen. Der Dokumenten-Chat gehört zu Enterprise und Cloud, die noch nicht allgemein verfügbar sind. Dieses Repository enthält den vollständigen CE-Kern für Selbst-Hoster.',
        'Die SDKs (@docuvate/sdk, Flutter-Paket docuvate) sind MIT-lizenziert.',
      ],
      faqHeading: 'Lizenz-FAQ',
      faq: [
        {
          question: 'Darf ich Docuvate in meiner Firma selbst hosten?',
          answer:
            'Ja, für interne betriebliche Nutzung auf Servern, die Ihrer Organisation gehören oder die Sie mieten und selbst verwalten. Das ist der Kern der Community Edition.',
        },
        {
          question: 'Darf ein IT-Dienstleister mir Docuvate einrichten?',
          answer:
            'Ja, wenn die Software auf Ihren Servern läuft und der Dienstleister Installation, Wartung oder Support gegen Entgelt erbringt, nicht Docuvate als SaaS für fremde Mandanten.',
        },
        {
          question: 'Was ist nicht erlaubt?',
          answer:
            'Docuvate als gehosteten oder verwalteten Dienst für andere anbieten, white-labeln, in ein verkauftes Produkt einbetten oder als unsichtbares Backend in fremden SaaS-Angeboten betreiben.',
        },
        {
          question: 'Was ist mit Forks und dem Namen Docuvate?',
          answer:
            'Forks und Weiterverbreitungen müssen einen eigenen Produktnamen und eigenes Branding nutzen und dürfen nicht so wirken, als wären sie das offizielle Projekt oder von uns empfohlen. Details: Name-und-Branding-Richtlinie im Repository (TRADEMARKS.md). Der Community-Quellcode darf für erlaubte Nutzung eingesehen und angepasst werden.',
        },
      ],
      repoLinkLabel: 'LICENSE (Community, SUL 1.0) im Repository',
      commercialLabel: 'Enterprise & Cloud (kommerziell)',
      commercialUrl: 'https://docuvate.de',
    },
  },
  landing: {
    meta: {
      title: 'Docuvate: Verträge, Rechnungen und Fristen im Blick',
      description:
        'Dokumentenverwaltung, die Verträge und Rechnungen liest, bei Unsicherheit nachfragt und zeigt, was wann fällig ist. Server in Deutschland, kostenlos starten.',
    },
    hero: {
      badge: 'Kostenlos starten',
      titleLine1: 'Kündigungsfrist?',
      titleAccent: 'Schon gefunden.',
      lead: 'Geben Sie Docuvate Ihre Verträge und Rechnungen. Es liest heraus, was wichtig ist, fragt bei Zweifeln nach und zeigt Ihnen, was wann ansteht.',
      primaryCta: 'Kostenlos starten',
      secondaryCta: 'So funktioniert es',
      signIn: 'Schon registriert? Anmelden',
      facts: ['Server in Deutschland', 'Von anderen Kunden getrennt', 'Sie haben das letzte Wort'],
    },
    demo: {
      label: 'Probieren Sie es aus',
      field: 'Kündbar bis',
      question: 'Stimmt „Kündbar bis“?',
      reason: 'Docuvate hat das Datum im Vertrag gefunden, möchte aber sichergehen.',
      yes: 'Ja, stimmt',
      change: 'Ändern',
      save: 'Speichern',
      doneTitle: 'Ist im Kalender',
      remind: 'Auf Wunsch erinnert Sie Docuvate am {date} per E-Mail.',
      corrected: 'Ihr Datum zählt. Docuvate ändert es nicht mehr.',
      cta: 'Mit eigenen Verträgen testen',
      again: 'Noch einmal',
      paper: {
        from: 'Stadtwerke Musterstadt GmbH',
        address: 'Am Wasserturm 4, 12345 Musterstadt',
        title: 'Stromvertrag',
        rows: [
          ['Vertrag Nr.', 'SV-20418', 'Vertragsnummer'],
          ['Vertragsende', '30.06.2027', 'Laufzeitende'],
          ['Monatlicher Preis', '58,40 EUR', 'Betrag'],
        ],
        clauseTitle: 'Laufzeit und Kündigung',
        before: 'Der Vertrag verlängert sich, wenn er nicht rechtzeitig gekündigt wird.',
        clause: 'Kündigung möglich bis 31.03.2027.',
      },
      found: {
        sender: 'Vertragspartner',
        schema: ['Schema', 'Vertrag'],
        tag: ['Label', 'Strom'],
      },
    },
    timeline: {
      heading: 'Was kommt als Nächstes auf Sie zu?',
      lead: 'Welcher Vertrag läuft noch? Welche Rechnung ist im Januar fällig? Wann ist der letzte Tag zum Kündigen? Ein Blick genügt.',
      caption: 'Die Übersicht in Docuvate, hier mit Beispieldaten',
      alt: 'Übersicht in Docuvate: ein Zeitstrahl mit Rechnungen, zwei Verträgen und dem letzten Kündigungstag, darunter die nächsten Termine.',
    },
    trades: {
      kicker: 'Für Handwerk und Bau',
      heading: 'Ein Auftrag. Eine Zeile.',
      lead: 'Angebot, Aufmaß, Abschläge, Abnahme, Schlussrechnung: Docuvate legt zusammen, was dieselbe Auftragsnummer trägt. Sie sehen die nächste Frist und ob die Rechnungen noch zum Angebot passen.',
      caption:
        'Vier Bauvorhaben eines erfundenen Betriebs. Geöffnet ist das Dach im Lindenweg: Die Rechnungen liegen 1.250\u00a0€ über dem Angebot, und bis 15. Januar sind noch Mängel zu beseitigen.',
      alt: 'Zeitverlauf in Docuvate mit vier Aufträgen als Balken. Unter dem Auftrag AU-2026-118 stehen Angebot, Aufmaß, zwei Abschläge, Abnahme und Schlussrechnung mit Datum und Betrag.',
      cta: 'So verfolgen Sie einen Auftrag',
    },
    flow: {
      kicker: 'So funktioniert es',
      heading: 'Rechnung rein, kurz bestätigen, Frist im Blick',
      lead: 'Am Beispiel einer Rechnung. Sie brauchen nur einen Browser, installieren müssen Sie nichts.',
      steps: [
        {
          title: 'Kommt von allein',
          body: 'Verbinden Sie Ihr Postfach oder Ihren Scanner, dann landen neue Rechnungen von selbst in Docuvate. Einzelne Dateien ziehen Sie ins Fenster.',
        },
        {
          title: 'Kurz bestätigen',
          body: 'Docuvate liest Absender, Betrag und Fristen heraus. Ist etwas unklar, fragt es Sie. Was Sie korrigieren, bleibt.',
        },
        {
          title: 'Frist im Blick',
          body: 'Fälligkeiten und Kündigungstage stehen im Kalender. Auf Wunsch bekommen Sie vorher eine E-Mail.',
        },
      ],
      example: {
        from: 'Elektro Beispiel GmbH',
        title: 'Rechnung 2026-0412',
        rows: [
          ['Leuchtmittel', '70,76 €'],
          ['19 % MwSt.', '13,44 €'],
        ],
        amount: ['Betrag', '84,20 €'],
        due: ['Fällig am', '08.01.2027'],
        source: 'Aus Ihrem Postfach',
        ask: 'Stimmt das?',
        confirmed: 'Bestätigt',
        month: 'Januar 2027',
        remind: 'Erinnerung per E-Mail',
      },
    },
    compare: {
      kicker: 'Für kleine Betriebe',
      heading: 'DocuWare ist Ihnen zu groß?',
      lead: 'Docuvate liest Rechnungen und Verträge und zeigt, was wann fällig ist. Mehrstufige Freigaben gibt es in Docuvate noch nicht, DATEV ist für Pro geplant. Der Vergleich zeigt beides.',
      cta: 'Zum Vergleich',
    },
    principles: {
      kicker: 'Warum Docuvate',
      heading: 'Lieber einmal nachfragen als falsch raten',
      lead: 'Jede Erkennung verliest sich mal. Docuvate sagt Ihnen, wenn es unsicher ist, und überlässt Ihnen die Entscheidung.',
      caption: 'Ein Beispielvertrag in der App. Ein ähnlicher Vertrag war vorher schon bestätigt.',
      alt: 'Docuvate zeigt einen Stromvertrag. Vertragspartner, Nummer, Laufzeitende, Kündigungstag und Preis sind im Original umrandet und stehen rechts als Werte.',
      cards: [
        {
          icon: 'shield',
          title: 'Was Sie bestätigen, bleibt',
          body: 'Geprüfte Werte stehen fest, auch wenn Docuvate das Dokument später noch einmal liest.',
        },
        {
          icon: 'evidence',
          title: 'Das Original liegt daneben',
          body: 'Gelesene Werte sind im Dokument umrandet. So prüfen Sie schnell, ohne lange zu blättern.',
        },
        {
          icon: 'schema',
          title: 'Passt zu Ihren Unterlagen',
          body: 'Vorlagen für Rechnungen und Verträge sind fertig. Was Sie sonst brauchen, ergänzen Sie selbst.',
        },
      ],
    },
    integrations: {
      kicker: 'Verbindungen',
      heading: 'Neue Rechnungen kommen von allein',
      lead: 'Verbinden Sie einmal Ihr Postfach oder Ihren Scanner. Danach holt Docuvate neue Dokumente selbst ab.',
      items: [
        {
          id: 'gmail',
          name: 'Gmail',
          description: 'Anhänge aus einem oder mehreren Konten',
        },
        {
          id: 'outlook',
          name: 'Microsoft Outlook',
          description: 'Anhänge aus Microsoft-365-Postfächern',
        },
        {
          id: 'imap',
          name: 'Andere Postfächer',
          description: 'Zum Beispiel GMX oder iCloud, über IMAP',
        },
        {
          id: 'sftp',
          name: 'Scanner',
          description: 'Netzwerkscanner mit SFTP',
        },
        {
          id: 'amazon_s3',
          name: 'Amazon S3',
          description: 'Auch andere S3-kompatible Speicher',
        },
        {
          id: 'paperless',
          name: 'Paperless-ngx',
          description: 'Ihr vorhandenes Archiv übernehmen',
        },
        {
          id: 'home_assistant',
          name: 'Home Assistant',
          description: 'Automationen bei neuen Dokumenten',
        },
      ],
    },
    vision: {
      kicker: 'Automationen und Assistenten',
      heading: 'Was sich wiederholt, erledigt Docuvate',
      lead: 'Sie legen einmal fest, was passieren soll. Wenn etwas zu entscheiden ist, fragt Docuvate Sie.',
      cards: [
        {
          icon: 'schema',
          tag: 'Neu',
          title: 'Regeln, die für Sie aufpassen',
          body: 'Docuvate fragt zum Beispiel nach, wenn eine Rechnung über 500 Euro liegt. Nehmen Sie fertige Regeln oder bauen Sie eigene.',
        },
        {
          icon: 'users',
          tag: 'Neu',
          title: 'Ihr KI-Assistent hilft mit',
          body: 'Sie bestimmen, welchen Ordner er sehen darf. Was er vorschlägt, gilt erst, wenn Sie zustimmen.',
        },
        {
          icon: 'check',
          tag: 'Geplant',
          title: 'Die Kündigung liegt schon bereit',
          body: 'Docuvate schreibt den Entwurf, Sie lesen ihn. Verschickt wird nur, was Sie freigeben.',
        },
      ],
      cta: 'Was heute schon geht und was noch nicht',
    },
    editions: {
      kicker: 'Cloud oder eigener Server',
      heading: 'Wir kümmern uns. Oder Sie machen es selbst.',
      lead: 'In der Cloud brauchen Sie nur einen Browser. Wer lieber alles selbst betreibt, nimmt die Community Edition.',
      trustCta: 'Wie wir Docuvate Cloud betreiben und absichern',
      beta: {
        title: 'Docuvate Cloud',
        tag: 'Kostenlos starten',
        points: [
          'Nichts zu installieren, nichts zu warten',
          'Updates und tägliche Sicherungen inklusive',
          'Ihre Dokumente sind von allen anderen getrennt',
        ],
        cta: 'Kostenlos starten',
        secondary: 'Warteliste für größere Pläne',
      },
      community: {
        title: 'Community Edition',
        tag: 'Für Technikbegeisterte',
        points: [
          'Läuft auf Ihrem eigenen Server, ohne Grafikkarte',
          'Mit Docker Compose oder Kubernetes',
          'Kostenlos für private und interne Nutzung (Sustainable Use License)',
        ],
        cta: 'Zur Installation',
        secondary: 'Quellcode auf GitHub',
      },
    },
    faq: {
      heading: 'Gut zu wissen',
      items: [
        {
          question: 'Was kostet Docuvate Cloud?',
          answer:
            'Der Start ist kostenlos und ohne Ablaufdatum: 15 neue Dokumente im Monat, Hochladen im Browser, ohne Konnektoren. Plus (200 Dokumente, 19 € im Monat) und Pro (1.000 Dokumente, 79 € im Monat) sind geplant. Auf die Warteliste dafür können Sie sich schon jetzt setzen.',
        },
        {
          question: 'Wo liegen meine Dokumente?',
          answer:
            'Auf einem Server in Deutschland. Ihr Arbeitsbereich ist von allen anderen getrennt.',
        },
        {
          question: 'Was passiert, wenn sich Docuvate irrt?',
          answer:
            'Wenn Docuvate unsicher ist, fragt es nach. Trotzdem kann ein Wert falsch sein. Einen falschen Wert ändern Sie direkt, und Ihre Korrektur bleibt. Wichtige Fristen sollten Sie deshalb immer im Original prüfen.',
        },
        {
          question: 'Welche Dokumente kann ich hochladen?',
          answer:
            'Alles, was Text enthält, vom Vertrag bis zum Kontoauszug. PDFs und Fotos gehen genauso wie Office-Dateien.',
        },
        {
          question: 'Komme ich wieder an meine Daten?',
          answer:
            'Ja. Ihre Werte laden Sie als Tabelle herunter (CSV). Die Originale gibt es über unsere Schnittstelle, oder Sie schreiben uns und wir helfen.',
        },
      ],
    },
    beta: {
      heading: 'Mehr als 15 Dokumente im Monat?',
      body: 'Größere Pläne mit Konnektoren sind noch nicht buchbar. Tragen Sie sich ein, dann schreiben wir Ihnen, sobald es so weit ist. Kostenlos starten können Sie sofort.',
      signInPrompt: 'Noch kein Konto?',
      signIn: 'Kostenlos starten',
      form: {
        email: 'E-Mail',
        name: 'Name (optional)',
        kindLegend: 'Für wen?',
        kindPrivate: 'Privat',
        kindCompany: 'Unternehmen',
        company: 'Unternehmen (optional)',
        volume: 'Dokumente pro Monat',
        volumeOptions: [
          { value: '', label: 'Keine Angabe' },
          { value: 'lt50', label: 'Weniger als 50' },
          { value: '50to500', label: '50 bis 500' },
          { value: '500to5000', label: '500 bis 5.000' },
          { value: 'gt5000', label: 'Mehr als 5.000' },
        ],
        useCase: 'Welche Dokumente? (optional)',
        useCasePlaceholder: 'Zum Beispiel Eingangsrechnungen, Nebenkostenabrechnungen, Verträge',
        consentBefore:
          'Ich möchte eine E-Mail, sobald größere Pläne buchbar sind. Hinweise in der ',
        consentLink: 'Datenschutzerklärung',
        consentAfter: '. Austragen geht jederzeit über den Link in der Mail.',
        submit: 'Auf die Warteliste',
        sending: 'Wird gesendet …',
        done: 'Fast geschafft: Wir haben Ihnen eine Mail geschickt. Bitte bestätigen Sie den Link darin.',
        error:
          'Das hat nicht geklappt. Bitte versuchen Sie es später noch einmal oder schreiben Sie an hello@docuvate.de.',
        tooMany:
          'Zu viele Anmeldungen von Ihrem Anschluss. Bitte versuchen Sie es später noch einmal.',
        confirmed:
          'Danke, Ihre Anmeldung ist bestätigt. Wir melden uns, sobald die Pläne buchbar sind.',
        removed: 'Ihre Angaben wurden gelöscht.',
        invalid: 'Dieser Link ist ungültig oder wurde schon verwendet.',
      },
    },
  },
  docs: {
    meta: {
      title: 'Docuvate Dokumentation',
      description:
        'Docuvate Cloud verstehen und nutzen: importieren, prüfen, Fristen sehen, Daten verwenden.',
    },
    intro: {
      heading: 'Dokumentation',
      lead: 'Hier lernen Sie, wie Sie mit Docuvate Cloud aus Dokumenten geprüfte Daten machen. Ohne Vorwissen und ohne Installation.',
    },
    paths: [
      {
        kind: 'start',
        title: 'Schon ein Konto?',
        body: 'Konto einrichten, ein Schema übernehmen und die ersten Dokumente prüfen.',
        cta: 'Erste Schritte',
        href: '/docs/erste-schritte',
      },
      {
        kind: 'waitlist',
        title: 'Noch kein Konto?',
        body: 'Docuvate Cloud können Sie kostenlos nutzen, mit 15 neuen Dokumenten im Monat.',
        cta: 'Kostenlos starten',
        href: 'https://app.docuvate.de/',
      },
    ],
    flow: {
      heading: 'So arbeitet Docuvate',
      steps: [
        {
          title: 'Dokumente hineingeben',
          body: 'Hochladen oder das Postfach verbinden. Docuvate liest den Text. [Importieren](/docs/importieren)',
        },
        {
          title: 'Fragen beantworten',
          body: 'Docuvate sucht die Angaben, die Sie brauchen, und fragt nach, wenn es unsicher ist. [Aufgaben](/docs/aufgaben)',
        },
        {
          title: 'Daten nutzen',
          body: 'Fristen stehen im Kalender, alle Werte in einer Tabelle. [Fristen](/docs/fristen) und [Daten](/docs/daten)',
        },
      ],
    },
    topicsHeading: 'Themen',
    technicalNote:
      'Sie möchten Docuvate selbst betreiben oder anbinden? Alles Technische steht getrennt unter [Self-Hosting & Entwickler](/docs/self-hosting).',
    pagesLabel: 'Seiten in diesem Bereich',
  },
  apiPage: {
    lead: 'HTTP-Schnittstelle für Dokumente, Labels und Ordner, für Automatisierung und eigene Programme. Version 1 ist stabil. Ihre Instanz liefert dieselbe Beschreibung unter `GET /api/v1/openapi.json`.',
    addressLabel: 'Adresse',
    addressNote: 'Mit der Domain Ihrer Instanz.',
    authLabel: 'Anmeldung',
    authNote: 'Mit einem [Zugriffsschlüssel](/docs/service-schluessel) aus den Einstellungen.',
    contractLabel: 'Beschreibung',
    contractDownload: 'OpenAPI-Dokument herunterladen',
    contractNote: 'OpenAPI 3.1 als JSON, auch für Codegeneratoren.',
  },
  designPage: { open: 'Im Storybook öffnen' },
  sdks: {
    meta: {
      title: 'Docuvate SDKs',
      description: 'Node- und Flutter-Clients für die Headless-API /v1.',
    },
    pageLead:
      'Offizielle Clients für Skripte und Integrationen. Vertrag und Codegenerierung folgen dem exportierten OpenAPI-Dokument Ihrer Instanz.',
    previewBadge: 'Preview',
    overviewTable: {
      headings: {
        sdk: 'SDK',
        package: 'Paket',
        status: 'Status',
        section: 'Abschnitt',
      },
      rows: [
        {
          sdk: 'Node.js und TypeScript',
          packageName: '@docuvate/sdk',
          sectionId: 'node-sdk',
          sectionLabel: 'Node.js und TypeScript',
          preview: true,
        },
        {
          sdk: 'Flutter',
          packageName: 'docuvate',
          sectionId: 'flutter-sdk',
          sectionLabel: 'Flutter',
          preview: true,
        },
      ],
    },
    introLead:
      'Offizielle Node- und Flutter-Clients für die Headless-API /v1. Vertrag und Codegenerierung folgen dem exportierten OpenAPI-Dokument.',
    introRuntimeSpec:
      'Ihre Instanz liefert die OpenAPI-Beschreibung unter `GET /api/v1/openapi.json`, identisch mit der [interaktiven API-Referenz](/docs/api).',
    introCodegenNote:
      'Nach API-Änderungen im Selbst-Hosting-Setup: OpenAPI exportieren und SDK-Code neu erzeugen (`pnpm openapi:export`, `pnpm sdk:codegen`).',
    serviceCredentials: {
      heading: 'Service-Zugang einrichten',
      body: 'Für Skripte und Integrationen legen Sie einen Service-API-Schlüssel an. Der Schlüssel ist an einen Benutzer gebunden und kann Berechtigungen für Dokumente tragen.',
      steps: [
        'In `.env` die Variable `DOCUVATE_SERVICE_API_KEYS` als JSON-Array setzen (keyId, secret, tenantUserId, claims).',
        'API unter `https://ihr-host/api/v1` ansprechen.',
        'Schlüssel im Header `Authorization: Bearer <secret>` oder `X-Docuvate-Api-Key` senden.',
      ],
    },
    node: {
      id: 'node-sdk',
      heading: 'Node.js und TypeScript',
      preview: true,
      previewNote: '',
      installHeading: 'Node.js installieren',
      installBody: 'Installieren Sie `@docuvate/sdk` direkt aus dem öffentlichen Git-Repository:',
      installSnippet: SDK_NODE_INSTALL_PNPM,
      installSnippetLanguage: 'shell',
      auth: '`DocuvateClient` mit `baseUrl` und `apiKey` (Service-API-Schlüssel). Service-Schlüssel richten Sie im Abschnitt [Service-Zugang einrichten](#service-credentials) ein.',
      examples: [
        {
          title: 'Dokumente suchen',
          language: 'typescript',
          code: [
            "import { DocuvateClient } from '@docuvate/sdk';",
            '',
            'const client = new DocuvateClient({',
            "  baseUrl: 'https://ihr-host/api/v1',",
            '  apiKey: process.env.DOCUVATE_API_KEY,',
            '});',
            '',
            'const { data, error } = await client.api.listDocuments({',
            "  query: { q: 'Mietvertrag', status: 'ready' },",
            '});',
            'if (error) throw error;',
            '',
            'for (const doc of data.items) {',
            '  console.log(doc.title, doc.documentDate);',
            '}',
          ].join('\n'),
        },
        {
          title: 'Label anlegen',
          language: 'typescript',
          code: "await client.api.createTag({ body: { name: 'Eingang' } });",
        },
      ],
    },
    flutter: {
      id: 'flutter-sdk',
      heading: 'Flutter',
      preview: true,
      previewNote: '',
      installHeading: 'Flutter installieren',
      installBody:
        'Tragen Sie die Git-Abhängigkeit in `pubspec.yaml` ein und führen Sie `flutter pub get` aus:',
      installSnippet: SDK_FLUTTER_PUBSPEC,
      installSnippetLanguage: 'yaml',
      auth: '`DocuvateClientConfig` mit `baseUrl` und `apiKey` für Headless-Zugriff.',
      examples: [
        {
          title: 'Dokument hochladen',
          language: 'dart',
          code: [
            'final client = DocuvateClient(',
            '  DocuvateClientConfig(',
            "    baseUrl: 'https://ihr-host/api/v1',",
            '    apiKey: apiKey,',
            '  ),',
            ');',
            'await client.documents.createDocument(/* MultipartFile */);',
          ].join('\n'),
        },
        {
          title: 'Labels lesen',
          language: 'dart',
          code: ['final tags = await client.taxonomy.listTags();', 'print(tags.data?.items);'].join(
            '\n'
          ),
        },
      ],
    },
  },
};
