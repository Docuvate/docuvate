// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { SDK_FLUTTER_PUBSPEC, SDK_NODE_INSTALL_PNPM } from '../lib/sdkInstallSnippets.ts';
import type { SiteContent } from './types';

export const deContent: SiteContent = {
  nav: {
    docs: 'Dokumentation',
    api: 'API',
    sdks: 'SDKs',
    github: 'GitHub',
    comparisons: 'Vergleiche',
    marketplace: 'Marktplatz',
    editions: 'Editionen',
  },
  footer: {
    tagline: 'Aus Dokumenten werden verlässliche Daten. CPU-nativ und selbst hostbar.',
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
      title: 'Docuvate: Aus Dokumenten werden verlässliche Daten',
      description:
        'Docuvate liest Rechnungen, Verträge und Belege, schlägt strukturierte Felder mit Beleg im Original vor und lässt Sie mit einem Klick bestätigen. CPU-nativ, selbst hostbar, jetzt in der Closed Beta.',
    },
    hero: {
      badge: 'Closed Beta · Plätze begrenzt',
      titleLine1: 'Aus Papier werden',
      titleAccent: 'verlässliche Daten.',
      lead: 'Docuvate liest Rechnungen, Verträge und Belege, schlägt Betrag, Datum und Absender vor und markiert die Fundstelle im Original. Sie bestätigen, Docuvate merkt sich das.',
      primaryCta: 'Auf die Warteliste',
      secondaryCta: 'So funktioniert es',
      signIn: 'Bereits eingeladen? Anmelden',
      facts: ['Läuft auf CPU, ohne GPU', 'Keine Cloud-KI nötig', 'Selbst hostbar'],
    },
    screenshot: {
      caption:
        'Echte Ansicht der App: eine Beispielrechnung, gelesen nach zwei bestätigten Rechnungen desselben Absenders',
      alt: 'Docuvate zeigt eine Rechnung. Rechnungsnummer, Absender, Datum, Fälligkeit und Betrag sind im Original umrandet und stehen rechts als Werte.',
    },
    flow: {
      kicker: 'So funktioniert es',
      heading: 'Vom Posteingang zur geprüften Tabelle',
      lead: 'Drei Schritte, und an jedem behalten Sie die Kontrolle.',
      steps: [
        {
          icon: 'inbox',
          title: 'Sammeln',
          body: 'Hochladen, per Mail-Postfach, Scanner über SFTP oder aus S3 und Paperless-ngx. Mehrere Postfächer pro Arbeitsbereich.',
        },
        {
          icon: 'scan',
          title: 'Erkennen',
          body: 'Text, Layout, Tabellen und Felder werden auf der CPU erkannt. Sicherheit wird ehrlich angezeigt; Unsicheres landet in der Prüfung statt in Ihren Daten.',
        },
        {
          icon: 'check',
          title: 'Bestätigen und nutzen',
          body: 'Ein Klick bestätigt, eine Korrektur überschreibt. Die geprüften Werte stehen als Tabelle, Export und API bereit.',
        },
      ],
    },
    principles: {
      kicker: 'Warum Docuvate',
      heading: 'Gebaut für Daten, denen man trauen kann',
      lead: 'Nicht jede Erkennung ist richtig. Docuvate zeigt deshalb, wie sicher ein Wert ist und woher er kommt.',
      cards: [
        {
          icon: 'evidence',
          title: 'Werte mit Beleg',
          body: 'Docuvate umrandet gelesene Werte direkt im Original. Sie sehen auf einen Blick, woher eine Zahl kommt.',
        },
        {
          icon: 'shield',
          title: 'Ihre Korrektur gilt',
          body: 'Was Sie bestätigen oder ändern, bleibt bei erneuter Erkennung erhalten. Und Docuvate lernt daraus für das nächste Dokument.',
        },
        {
          icon: 'schema',
          title: 'Eigene Schemas',
          body: 'Legen Sie fest, welche Felder ein Dokumenttyp hat: Rechnung, Vertrag, Zählerstand oder Ihr eigener.',
        },
        {
          icon: 'table',
          title: 'Tabellen und Positionen',
          body: 'Auch Tabellen ohne Linien werden erkannt und lassen sich im Editor direkt nachziehen.',
        },
        {
          icon: 'cpu',
          title: 'CPU-nativ',
          body: 'Kompakte Modelle statt großer Sprachmodelle. Läuft auf 2 bis 4 Kernen, ohne GPU und ohne externe KI-Dienste.',
        },
        {
          icon: 'api',
          title: 'API und MCP',
          body: 'OpenAPI-Vertrag, Service-Schlüssel und ein MCP-Server, damit Ihre Werkzeuge und Assistenten dieselben Daten nutzen.',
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
      lead: 'Sauber gelesene Dokumente sind der Anfang. Darauf bauen wir auf, Schritt für Schritt und ohne Ihnen Entscheidungen abzunehmen.',
      tag: 'Geplant',
      cards: [
        {
          icon: 'check',
          title: 'Ein vollständiger Bestand',
          body: 'Alle Dokumente eines Haushalts oder Unternehmens an einem Ort, mit Fristen, Beträgen und Laufzeiten auf einem Zeitstrahl.',
        },
        {
          icon: 'schema',
          title: 'Automationen',
          body: 'Einordnen, Lücken schließen und Duplikate finden laufen von selbst. Eigene Abläufe legen Sie später selbst an.',
        },
        {
          icon: 'users',
          title: 'Agenten mit Aufsicht',
          body: 'Ein Agent bereitet die Kündigung vor oder prüft die Rechnung gegen den Vertrag. Abgeschickt wird erst, wenn Sie zustimmen.',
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
          'Arbeitsbereiche mit Team und Rollen',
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
          question: 'Brauche ich eine GPU oder ein KI-Abo?',
          answer:
            'Nein. Die Erkennung läuft auf normalen CPU-Servern mit kompakten Modellen. Es werden keine Dokumente an externe KI-Dienste geschickt.',
        },
        {
          question: 'Was passiert, wenn die Erkennung falsch liegt?',
          answer:
            'Unsichere Werte markiert Docuvate zur Prüfung. Sie korrigieren direkt im Dokument, und Ihre Korrektur bleibt auch bei erneuter Erkennung erhalten.',
        },
        {
          question: 'Kann ich meine Daten wieder mitnehmen?',
          answer:
            'Ja. Originale, Felder und Tabellen lassen sich exportieren und über die API abrufen. Mit der Community Edition können Sie jederzeit auf eigene Hardware wechseln.',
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
      description: 'Schnellstart, Konzepte und Self-Hosting-Konfiguration für Docuvate.',
    },
    intro: {
      heading: 'Dokumentation',
      lead: 'Alles, um Docuvate zu nutzen, selbst zu betreiben und anzubinden. Starten Sie in der Cloud oder auf Ihrem eigenen Server.',
    },
    paths: [
      {
        kind: 'cloud',
        title: 'Docuvate Cloud',
        body: 'Gehostet in Deutschland, ohne Installation. Während der Closed Beta auf Einladung.',
        cta: 'Auf die Warteliste',
        href: '/#beta',
      },
      {
        kind: 'self',
        title: 'Selbst hosten',
        body: 'Community Edition mit Docker Compose auf einem Server mit 2 bis 4 Kernen.',
        cta: 'Zum Schnellstart',
        href: '/docs#quickstart',
      },
    ],
    quickstart: {
      heading: 'Schnellstart mit Docker Compose',
      lead: 'Sie brauchen Docker mit Compose und einen Rechner mit mindestens 6 GB Arbeitsspeicher.',
      steps: [
        {
          title: 'Repository holen',
          body: 'Klonen Sie das Repository.',
          code: 'git clone https://github.com/Docuvate/docuvate.git\ncd docuvate',
        },
        {
          title: 'Starten',
          body: 'Das Skript prüft Docker und Arbeitsspeicher, legt `.env` mit zufälligen Geheimnissen an, lädt die Images und wartet, bis alles läuft. Das dauert beim ersten Mal einige Minuten.',
          code: 'bash scripts/quickstart.sh',
        },
        {
          title: 'Anmelden',
          body: 'Öffnen Sie `http://localhost:5173` und registrieren Sie sich. Das erste Konto können Sie selbst anlegen, alle weiteren nur per Einladung. Klemmt etwas, hilft die Diagnose:',
          code: 'bash scripts/doctor.sh',
        },
        {
          title: 'Erstes Dokument',
          body: 'Übernehmen Sie ein Schema aus dem Marktplatz und laden Sie ein Dokument hoch. Wie es weitergeht, steht unter [Mit Docuvate arbeiten](/docs/benutzen).',
        },
      ],
    },
    concepts: {
      heading: 'Konzepte',
      lead: 'Sechs Begriffe, mit denen Sie Docuvate verstehen.',
      items: [
        {
          icon: 'file',
          title: 'Dokumente',
          body: 'Original, Vorschau, erkannter Text und Struktur. Das Original bleibt unverändert im S3-kompatiblen Speicher.',
        },
        {
          icon: 'schema',
          title: 'Schemas und Felder',
          body: 'Ein Schema legt fest, welche Werte aus einer Dokumentart gelesen werden. Fertige Schemas gibt es im [Marktplatz](/marktplatz).',
        },
        {
          icon: 'review',
          title: 'Prüfen',
          body: 'Unsichere Werte landen im Eingang. Bestätigen und Korrigieren geht direkt im Dokument; Korrekturen haben Vorrang.',
        },
        {
          icon: 'tag',
          title: 'Labels',
          body: 'Schlagworte mit Farben. Docuvate schlägt Labels vor, sobald es ein paar Beispiele kennt.',
        },
        {
          icon: 'folder',
          title: 'Ordner',
          body: 'Ablage wie im Dateisystem. Ein Dokument kann in mehreren Ordnern liegen.',
        },
        {
          icon: 'plug',
          title: 'Konnektoren',
          body: 'Postfächer, Scanner, S3 und Paperless-ngx liefern Dokumente automatisch. Zugangsdaten werden verschlüsselt gespeichert.',
        },
      ],
    },
    topicsHeading: 'Themen',
    selfHosting: {
      heading: 'Self-Hosting-Konfiguration',
      intro:
        'Die wichtigsten Variablen aus `.env.example`. `scripts/quickstart.sh` erzeugt die drei Geheimnisse `BETTER_AUTH_SECRET`, `DOCUVATE_CONNECTOR_SECRETS_KEY` und `WORKER_SECRET`. Setzen Sie sie von Hand, brauchen sie mindestens 32 zufällige Zeichen; mit den Beispielwerten startet die API nicht.',
      envGroups: [
        {
          title: 'Datenbank und Cache',
          vars: [
            { name: 'DATABASE_URL', description: 'PostgreSQL-Verbindung für API und Migrationen.' },
            { name: 'VALKEY_URL', description: 'Valkey (Redis-kompatibel) für Queues und Cache.' },
          ],
        },
        {
          title: 'Objektspeicher (S3)',
          vars: [
            { name: 'MINIO_ENDPOINT', description: 'Hostname des S3-kompatiblen Endpunkts.' },
            { name: 'MINIO_PORT', description: 'Port des Storage-Dienstes.' },
            { name: 'MINIO_ACCESS_KEY', description: 'Zugangsschlüssel für Buckets.' },
            { name: 'MINIO_SECRET_KEY', description: 'Geheimer Schlüssel für Buckets.' },
            {
              name: 'MINIO_BUCKET',
              description: 'Bucket-Name für Dokumentdateien (z. B. documents).',
            },
          ],
        },
        {
          title: 'Auth und Web',
          vars: [
            {
              name: 'BETTER_AUTH_SECRET',
              description: 'Geheimnis für Anmeldesitzungen (Pflicht).',
            },
            { name: 'BETTER_AUTH_URL', description: 'Öffentliche API-URL für Auth-Callbacks.' },
            { name: 'WEB_ORIGIN', description: 'Erlaubter Browser-Origin für CORS und Cookies.' },
            { name: 'VITE_API_URL', description: 'API-Basis für die Web-App im Dev-Build.' },
          ],
        },
        {
          title: 'Erkennung',
          vars: [
            { name: 'WORKER_URL', description: 'Interne URL des Erkennungsdienstes.' },
            {
              name: 'WORKER_SECRET',
              description: 'Gemeinsames Geheimnis zwischen API und Erkennung (Pflicht).',
            },
          ],
        },
        {
          title: 'Service-API und Verbindungen',
          vars: [
            {
              name: 'DOCUVATE_SERVICE_API_KEYS',
              description: 'JSON-Array mit keyId, secret, tenantUserId, claims.',
            },
            {
              name: 'DOCUVATE_CONNECTOR_SECRETS_KEY',
              description: 'Schlüssel für gespeicherte Zugangsdaten (Pflicht). Gut aufbewahren.',
            },
            {
              name: 'DOCUVATE_GMAIL_OAUTH_CLIENT_ID',
              description: 'Optional für die Gmail-Verbindung.',
            },
            {
              name: 'DOCUVATE_OUTLOOK_OAUTH_CLIENT_ID',
              description: 'Optional für die Outlook-Verbindung.',
            },
          ],
        },
      ],
    },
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
