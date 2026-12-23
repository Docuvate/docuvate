// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { SDK_FLUTTER_PUBSPEC, SDK_NODE_INSTALL_PNPM } from '../lib/sdkInstallSnippets.ts';
import type { SiteContent } from './types';

export const deContent: SiteContent = {
  nav: {
    docs: 'Dokumentation',
    api: 'API',
    sdks: 'SDKs',
    technical: 'Entwickler',
    github: 'GitHub',
    comparisons: 'Vergleiche',
    marketplace: 'Marktplatz',
    editions: 'Editionen',
  },
  footer: {
    tagline: 'Verträge, Rechnungen und Fristen im Blick. Aus Deutschland.',
    product: 'Produkt',
    developers: 'Entwickler',
    comparisons: 'Vergleiche',
    project: 'Projekt',
    legal: 'Rechtliches',
    privacy: 'Datenschutz',
    imprint: 'Impressum',
    license: 'Lizenz',
    github: 'GitHub',
    contactEmail: 'hello@docuvate.de',
    copyrightLine: '© 2026 Docuvate',
    openApiJson: 'OpenAPI als JSON',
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
        'Warteliste: Wenn Sie sich auf docuvate.de in die Warteliste eintragen, verarbeiten wir Ihre E-Mail-Adresse und Ihre freiwilligen Angaben (Name, Unternehmen, privat oder geschäftlich, ungefähre Dokumentmenge, Freitext zu Ihren Dokumenten), die Sprache, die verweisende Website sowie die Zeitpunkte Ihrer Einwilligung und Bestätigung. Zweck ist, Sie zur Closed Beta einzuladen und den Bedarf einzuschätzen. Rechtsgrundlage ist Ihre Einwilligung (Art. 6 Abs. 1 lit. a DSGVO), die Sie per Bestätigungslink erteilen (Double-Opt-in) und jederzeit über den Link in der Mail oder per Mail an uns widerrufen können. Unbestätigte Anmeldungen löschen wir nach 30 Tagen, bestätigte, sobald Sie sich austragen, spätestens 12 Monate nach Ende der Closed Beta. Die Daten werden auf den Servern von Docuvate Cloud gespeichert (siehe unten); wir geben sie nicht an Dritte weiter und schicken Ihnen keine Werbung.',
        'Docuvate Cloud (app.docuvate.de): Für die Nutzung verarbeiten wir Ihre Kontodaten (Name, E-Mail-Adresse, Passwort als Hash, Anmeldesitzungen, Rolle im Arbeitsbereich), die von Ihnen hochgeladenen oder importierten Dokumente samt der daraus erkannten Inhalte und Ihrer Korrekturen sowie die Zugangsdaten verbundener Dienste, die verschlüsselt gespeichert werden. Rechtsgrundlage ist die Vertragserfüllung (Art. 6 Abs. 1 lit. b DSGVO). Verarbeiten Sie in Docuvate personenbezogene Daten Dritter für Ihr Unternehmen, schließen wir auf Anfrage einen Vertrag zur Auftragsverarbeitung (Art. 28 DSGVO).',
        'Hosting: Docuvate Cloud wird in Rechenzentren in Deutschland bei der Hetzner Online GmbH, Industriestr. 25, 91710 Gunzenhausen, betrieben. Die Dokumentenerkennung läuft vollständig auf diesen Servern; Dokumente werden nicht an externe KI-Dienste übermittelt. Sicherungen der Datenbank bewahren wir 14 Tage auf.',
        'E-Mails: Einladungen, Bestätigungen und Mails zum Zurücksetzen des Passworts versenden wir über den Mailserver unseres E-Mail-Dienstleisters.',
        'Verbundene Dienste: Verbinden Sie ein Postfach (Gmail, Microsoft Outlook, IMAP) oder einen Speicher, ruft Docuvate in Ihrem Auftrag nur Anhänge und Dateien ab und verändert dort nichts. Für die Anmeldung bei Google oder Microsoft gelten zusätzlich deren Datenschutzbestimmungen. Sie können eine Verbindung jederzeit trennen.',
        'Cookies in der App: app.docuvate.de setzt nur ein technisch notwendiges Sitzungscookie für die Anmeldung (§ 25 Abs. 2 TDDDG); es gibt kein Tracking.',
        'Sie haben Rechte nach Art. 15 bis 21 DSGVO (Auskunft, Berichtigung, Löschung, Einschränkung, Widerspruch, Datenübertragbarkeit) sowie das Recht, sich bei einer Aufsichtsbehörde zu beschweren.',
        'Lokale Speicherung: Im Browser speichern wir nur Ihre Wahl für Sprache (`docuvate-site-locale`) und Farbschema (`docuvate-site-theme`) in localStorage, damit Einstellungen beim nächsten Besuch erhalten bleiben.',
        'Wir setzen keine eigenen Cookies ein und nutzen kein Tracking oder Analytics durch Docuvate.',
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
      title: 'Docuvate: Nie wieder eine Kündigungsfrist suchen',
      description:
        'Docuvate liest Verträge und Rechnungen, fragt bei Unsicherem nach und zeigt Fristen im Kalender. Server in Deutschland, jetzt in der Closed Beta.',
    },
    hero: {
      badge: 'Closed Beta · Plätze begrenzt',
      titleLine1: 'Nie wieder eine',
      titleAccent: 'Kündigungsfrist suchen.',
      lead: 'Docuvate liest Ihre Verträge und Rechnungen, fragt nach, wenn etwas unsicher ist, und zeigt Ihnen, was wann ansteht.',
      primaryCta: 'Auf die Warteliste',
      secondaryCta: 'So funktioniert es',
      signIn: 'Bereits eingeladen? Anmelden',
      facts: ['Server in Deutschland', 'Keine fremden KI-Dienste', 'Sie behalten das letzte Wort'],
    },
    demo: {
      label: 'Beispiel zum Ausprobieren',
      field: 'Kündbar bis',
      question: 'Stimmt „Kündbar bis“?',
      reason: 'Docuvate hat die Stelle im Vertrag markiert und ist sich nicht sicher.',
      yes: 'Ja, stimmt',
      change: 'Ändern',
      save: 'Speichern',
      doneTitle: 'Steht im Kalender',
      remind: 'Auf Wunsch kommt am {date} eine E-Mail.',
      corrected: 'Ihre Korrektur gilt. Docuvate überschreibt sie nicht.',
      cta: 'Mit eigenen Verträgen testen',
      again: 'Noch einmal',
      paper: {
        from: 'Stadtwerke Musterstadt GmbH',
        address: 'Am Wasserturm 4, 12345 Musterstadt',
        title: 'Stromvertrag',
        rows: [
          ['Vertragsnummer', 'SV-20418'],
          ['Vertragsende', '30.06.2027'],
          ['Monatlicher Preis', '58,40 EUR'],
        ],
        clauseTitle: 'Laufzeit und Kündigung',
        before: 'Der Vertrag verlängert sich, wenn er nicht rechtzeitig gekündigt wird.',
        clause: 'Kündigung möglich bis 31.03.2027.',
        after: 'Die Kündigung braucht nur eine kurze Nachricht in Textform.',
      },
    },
    timeline: {
      heading: 'Was läuft, was endet, was fällig ist',
      lead: 'Verträge als Balken, Zahlungen als Punkte, der letzte Kündigungstag als Raute. Alles aus Ihren eigenen Dokumenten.',
      caption: 'Die neue Oberfläche der App mit Beispieldaten',
      alt: 'Übersicht in Docuvate: ein Zeitstrahl mit Rechnungen, zwei Verträgen und dem letzten Kündigungstag, darunter die nächsten Termine.',
    },
    flow: {
      kicker: 'So funktioniert es',
      heading: 'Drei Schritte, dann kümmert sich Docuvate',
      lead: 'Sie brauchen nur einen Browser und Ihre Dokumente.',
      steps: [
        {
          icon: 'inbox',
          title: 'Hineingeben',
          body: 'Dateien hochladen oder das E-Mail-Postfach verbinden. Neue Rechnungen und Verträge kommen dann von selbst.',
        },
        {
          icon: 'scan',
          title: 'Fragen beantworten',
          body: 'Docuvate liest die Angaben heraus. Was es nicht sicher weiß, fragt es nach. Mit jeder Antwort lernt es dazu.',
        },
        {
          icon: 'check',
          title: 'Überblick behalten',
          body: 'Fristen stehen im Kalender, Werte in einer Tabelle. Beides lässt sich exportieren oder abonnieren.',
        },
      ],
    },
    principles: {
      kicker: 'Warum Docuvate',
      heading: 'Sie sehen, woher jede Zahl kommt',
      lead: 'Keine Erkennung liegt immer richtig. Deshalb zeigt Docuvate die Stelle im Original und lässt Sie entscheiden.',
      caption: 'Ein Beispielvertrag, gelesen nach einem bestätigten Vertrag als Vorbild',
      alt: 'Docuvate zeigt einen Stromvertrag. Vertragspartner, Nummer, Laufzeitende, Kündigungstag und Preis sind im Original umrandet und stehen rechts als Werte.',
      cards: [
        {
          icon: 'evidence',
          title: 'Markiert im Original',
          body: 'Gelesene Werte sind im Dokument umrandet. Ein Blick genügt zum Prüfen.',
        },
        {
          icon: 'shield',
          title: 'Ihre Korrektur gilt',
          body: 'Was Sie bestätigen oder ändern, bleibt, auch wenn Docuvate das Dokument neu liest.',
        },
        {
          icon: 'schema',
          title: 'Sie bestimmen, was zählt',
          body: 'Fertige Vorlagen für Rechnungen und Verträge, anpassbar an Ihre eigenen Unterlagen.',
        },
      ],
    },
    integrations: {
      kicker: 'Eingänge und Ausgänge',
      heading: 'Dokumente kommen von dort, wo sie schon sind',
      lead: 'Verbindungen richten Sie in der App ein, ohne Konfigurationsdateien.',
      items: [
        { id: 'gmail', name: 'Gmail', description: 'Anhänge aus einem oder mehreren Konten' },
        {
          id: 'outlook',
          name: 'Microsoft Outlook',
          description: 'Anhänge aus Microsoft-365-Postfächern',
        },
        {
          id: 'imap',
          name: 'E-Mail (IMAP)',
          description: 'Jedes Postfach, vom Provider bis zum eigenen Server',
        },
        { id: 'sftp', name: 'Scanner (SFTP)', description: 'Netzwerkscanner legen direkt ab' },
        {
          id: 'amazon_s3',
          name: 'Amazon S3',
          description: 'Import aus Buckets, auch S3-kompatibel',
        },
        {
          id: 'paperless',
          name: 'Paperless-ngx',
          description: 'Bestehende Ablage samt Metadaten übernehmen',
        },
        {
          id: 'home_assistant',
          name: 'Home Assistant',
          description: 'Automationen bei neuen Dokumenten',
        },
      ],
    },
    vision: {
      kicker: 'Wohin es geht',
      heading: 'Erst geprüfte Daten. Dann weniger Arbeit.',
      lead: 'Sauber gelesene Dokumente sind der Anfang. Darauf bauen wir auf, und die Entscheidung bleibt bei Ihnen.',
      cards: [
        {
          icon: 'schema',
          tag: 'Im nächsten Update',
          title: 'Automationen',
          body: 'Wenn eine Rechnung fällig wird, dann erinnern. Wenn ein Betrag zu hoch ist, dann nachfragen. Fertig zum Übernehmen oder selbst gebaut.',
        },
        {
          icon: 'users',
          tag: 'Im nächsten Update',
          title: 'Eigene Assistenten',
          body: 'Verbinden Sie einen KI-Assistenten mit genau den Ordnern, die er sehen darf. Seine Ergebnisse warten auf Ihre Freigabe.',
        },
        {
          icon: 'check',
          tag: 'Geplant',
          title: 'Kündigung vorbereiten',
          body: 'Ein Agent schreibt den Entwurf, Sie lesen ihn. Verschickt wird erst, wenn Sie zustimmen.',
        },
      ],
      cta: 'Stand und Ausblick lesen',
    },
    editions: {
      kicker: 'Zwei Wege',
      heading: 'Gehostet testen oder selbst betreiben',
      lead: 'Dieselbe Software. Sie entscheiden, wo sie läuft.',
      beta: {
        title: 'Docuvate Cloud',
        tag: 'Closed Beta',
        points: [
          'Betrieb, Updates und Backups durch uns',
          'Eigener Arbeitsbereich, getrennt von allen anderen',
          'Während der Beta kostenlos, Einladung über die Warteliste',
        ],
        cta: 'Auf die Warteliste',
      },
      community: {
        title: 'Community Edition',
        tag: 'Selbst hosten',
        points: [
          'Voller Funktionskern auf Ihrer Hardware',
          'Docker Compose oder Kubernetes',
          'Sustainable Use License 1.0, kostenlos für privat und intern',
        ],
        cta: 'Installationsanleitung',
        secondary: 'Quellcode auf GitHub',
      },
    },
    faq: {
      heading: 'Häufige Fragen',
      items: [
        {
          question: 'Was bedeutet Closed Beta?',
          answer:
            'Wir laden Nutzerinnen und Nutzer schrittweise ein, damit wir jedem Feedback nachgehen können. Tragen Sie sich in die Warteliste ein; sobald ein Platz frei ist, erhalten Sie eine Einladung per E-Mail.',
        },
        {
          question: 'Wo liegen meine Dokumente?',
          answer:
            'Auf einem Server in Deutschland, der sie auch liest. Docuvate schickt keine Dokumente an externe KI-Dienste.',
        },
        {
          question: 'Was passiert, wenn die Erkennung falsch liegt?',
          answer:
            'Unsichere Werte markiert Docuvate zur Prüfung. Sie korrigieren direkt im Dokument, und Ihre Korrektur bleibt auch bei erneuter Erkennung erhalten.',
        },
        {
          question: 'Kann ich meine Daten wieder mitnehmen?',
          answer:
            'Ja. Ihre Werte laden Sie als Tabelle (CSV) herunter, die Originale gibt es über die API. Mit der Community Edition können Sie jederzeit auf eigene Hardware wechseln.',
        },
        {
          question: 'Welche Dokumente funktionieren?',
          answer:
            'PDFs mit Text und gescannte Dokumente, zum Beispiel Rechnungen, Verträge, Kontoauszüge und Abrechnungen. Felder legen Sie über Schemas selbst fest.',
        },
      ],
    },
    beta: {
      heading: 'Auf die Warteliste',
      body: 'Wir laden schrittweise ein. Sagen Sie uns kurz, welche Dokumente Sie strukturieren möchten; wenn ein Platz frei ist, erhalten Sie eine Einladung für app.docuvate.de.',
      signInPrompt: 'Schon eingeladen?',
      signIn: 'Bei app.docuvate.de anmelden',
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
          'Ich möchte auf die Warteliste und eine Einladung per E-Mail erhalten. Hinweise in der ',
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
          'Danke, Ihre Anmeldung ist bestätigt. Wir melden uns, sobald ein Platz frei ist.',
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
        title: 'Schon eingeladen?',
        body: 'Konto einrichten, ein Schema übernehmen und die ersten Dokumente prüfen.',
        cta: 'Erste Schritte',
        href: '/docs/erste-schritte',
      },
      {
        kind: 'waitlist',
        title: 'Noch kein Zugang?',
        body: 'Docuvate Cloud ist in der Closed Beta. Neue Plätze vergeben wir über die Warteliste.',
        cta: 'Auf die Warteliste',
        href: '/#beta',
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
          title: 'Offene Werte klären',
          body: 'Docuvate sucht die Angaben, die Sie brauchen, und fragt nach, wenn es unsicher ist. [Prüfen](/docs/pruefen)',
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
    lead: 'HTTP-Schnittstelle für Dokumente, Labels und Ordner. Vertrag: `GET /v1/openapi.json` auf Ihrer Instanz, dieselbe Beschreibung wie in der [interaktiven API-Referenz](/docs/api).',
  },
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
      'Ihre Instanz liefert die OpenAPI-Beschreibung unter `GET /v1/openapi.json`, identisch mit der [interaktiven API-Referenz](/docs/api).',
    introCodegenNote:
      'Nach API-Änderungen im Selbst-Hosting-Setup: OpenAPI exportieren und SDK-Code neu erzeugen (`pnpm openapi:export`, `pnpm sdk:codegen`).',
    copyCode: 'Kopieren',
    copiedCode: 'Kopiert',
    serviceCredentials: {
      heading: 'Service-Zugang einrichten',
      body: 'Für Skripte und Integrationen legen Sie einen Service-API-Schlüssel an. Der Schlüssel ist an einen Benutzer gebunden und kann Berechtigungen für Dokumente tragen.',
      steps: [
        'In `.env` die Variable `DOCUVATE_SERVICE_API_KEYS` als JSON-Array setzen (keyId, secret, tenantUserId, claims).',
        'API unter `https://ihr-host/v1` ansprechen.',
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
      installSnippetLanguage: 'typescript',
      auth: '`DocuvateClient` mit `baseUrl` und `apiKey` (Service-API-Schlüssel). Service-Schlüssel richten Sie im Abschnitt [Service-Zugang einrichten](#service-credentials) ein.',
      examples: [
        {
          title: 'Dokumente suchen',
          language: 'typescript',
          code: [
            "import { DocuvateClient } from '@docuvate/sdk';",
            '',
            'const client = new DocuvateClient({',
            "  baseUrl: 'https://ihr-host/v1',",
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
            "    baseUrl: 'https://ihr-host/v1',",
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
