// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

/** Status of one cell: y yes, p partly, n no, u not verified by the vendor's own sources. */
export type HubStatus = 'y' | 'p' | 'n' | 'u';

export type HubCell = { s?: HubStatus; de: string; en: string; src: number[] };
export type HubRow = { topic: { de: string; en: string }; cells: HubCell[] };
export type HubTable = {
  id: string;
  title: { de: string; en: string };
  lead: { de: string; en: string };
  date: { de: string; en: string };
  columns: string[];
  rows: HubRow[];
  /** Links to the single-page comparisons of this table, if any exist. */
  pages: { label: string; href: string }[];
};

export type HubSource = { label: string; url: string };

/** Numbers in cells refer to these sources, in this order. */
export const HUB_SOURCES: HubSource[] = [
  { label: 'Docuvate: Startseite', url: 'https://docuvate.de/' },
  { label: 'Docuvate: Stand und Ausblick', url: 'https://docuvate.de/docs/ausblick' },
  { label: 'Docuvate: Automationen', url: 'https://docuvate.de/docs/automationen' },
  { label: 'Docuvate: Fristen', url: 'https://docuvate.de/docs/fristen' },
  { label: 'Docuvate: Quellcode und Lizenz', url: 'https://github.com/Docuvate/docuvate' },
  { label: 'DocuWare: Cloud', url: 'https://start.docuware.com/de/docuware-cloud' },
  { label: 'DocuWare: Preise', url: 'https://start.docuware.com/faq/docuware-pricing' },
  {
    label: 'DocuWare: Funktionen',
    url: 'https://start.docuware.com/en-gb/features-and-capabilities',
  },
  {
    label: 'DocuWare: E-Rechnungen',
    url: 'https://start.docuware.com/blog/product-news/receive-and-process-e-invoices',
  },
  {
    label: 'DocuWare: neue Oberfläche und App',
    url: 'https://start.docuware.com/de/blog/produkt/eine-neue-aera-im-dokumenten-management',
  },
  { label: 'fileee: Preise', url: 'https://en.fileee.com/business-pricing' },
  { label: 'fileee: Funktionen', url: 'https://en.fileee.com/features-business' },
  { label: 'fileee: E-Rechnung', url: 'https://en.fileee.com/digitalisierung/e-rechnung' },
  { label: 'ecoDMS: Archiv', url: 'https://www.ecodms.de/ecodms-archiv' },
  {
    label: 'ecoDMS: Preisliste',
    url: 'https://www.ecodms.de/en/ecodms-archive/licensing-model-ecodms/official-price-list-of-the-ecodms-license-fee',
  },
  {
    label: 'Paperless-ngx: Quellcode und Lizenz',
    url: 'https://github.com/paperless-ngx/paperless-ngx',
  },
  { label: 'Paperless-ngx: Dokumentation', url: 'https://docs.paperless-ngx.com/' },
  { label: 'Papra: Quellcode', url: 'https://github.com/papra-hq/papra' },
  { label: 'Papra: Preise', url: 'https://papra.app/pricing' },
  { label: 'Mayan EDMS: Website', url: 'https://www.mayan-edms.com/' },
  { label: 'Mayan EDMS: Funktionen', url: 'https://docs.mayan-edms.com/chapters/features.html' },
  { label: 'Papra: Auto-Tagging', url: 'https://docs.papra.app/guides/auto-tagging/' },
  { label: 'Mayan EDMS: Lizenz', url: 'https://docs.mayan-edms.com/parts/license.html' },
  {
    label: 'DocuWare: Intelligent Indexing',
    url: 'https://start.docuware.com/glossary/intelligent-indexing',
  },
];

const c = (s: HubStatus | undefined, de: string, en: string, ...src: number[]): HubCell => ({
  s,
  de,
  en,
  src,
});

export const HUB_COMMERCIAL: HubTable = {
  id: 'kommerziell',
  title: { de: 'Kommerzielle Programme', en: 'Commercial software' },
  lead: {
    de: 'Für Betriebe, die ein fertiges Produkt mit Anbieter suchen.',
    en: 'For firms that want a finished product from a vendor.',
  },
  date: {
    de: 'Daten abgerufen am 28. und 29.12.2026 (DocuWare Cloud: Stand 01.12.2026)',
    en: 'Data retrieved on 28 and 29 Dec 2026 (DocuWare Cloud: as of 1 Dec 2026)',
  },
  columns: ['Docuvate', 'DocuWare', 'fileee', 'ecoDMS'],
  pages: [{ label: 'Docuvate und DocuWare', href: 'docuware' }],
  rows: [
    {
      topic: { de: 'Passt zu', en: 'Suited for' },
      cells: [
        c(
          undefined,
          'Kleine Betriebe, die Belege und Verträge im Griff haben wollen',
          'Small firms that want to keep receipts and contracts under control',
          1
        ),
        c(
          undefined,
          'Vom kleinen Betrieb bis zum Konzern, mit festen Abläufen',
          'From small firms to large companies with fixed workflows',
          6
        ),
        c(undefined, 'Selbstständige und kleine Teams', 'Self-employed people and small teams', 11),
        c(undefined, 'Betriebe mit eigenem Server', 'Firms with their own server', 14),
      ],
    },
    {
      topic: { de: 'Preis', en: 'Price' },
      cells: [
        c(
          undefined,
          'Kostenlos mit 15 Dokumenten im Monat, geplant 19 € und 79 € im Monat',
          'Free with 15 documents a month, planned plans at €19 and €79 a month',
          1
        ),
        c(
          undefined,
          'Hersteller nennt typisch 30 bis über 125 US-$ je Nutzer und Monat, Add-ons extra',
          'The vendor lists typically 30 to over 125 USD per user and month, add-ons extra',
          7
        ),
        c(
          undefined,
          'Premium ab 9,99 € netto im Monat bei Jahreszahlung (14,99 € monatlich), weitere Mitglieder je 9,99 €',
          'Premium from 9.99 EUR net per month billed yearly (14.99 EUR monthly), additional members 9.99 EUR each',
          11
        ),
        c(
          undefined,
          '125 € netto einmalig je gleichzeitiger Verbindung',
          '125 EUR net one-time per concurrent connection',
          15
        ),
      ],
    },
    {
      topic: { de: 'Wo es läuft', en: 'Where it runs' },
      cells: [
        c(
          undefined,
          'Cloud in Deutschland oder eigener Server',
          'Cloud in Germany or own server',
          1
        ),
        c(undefined, 'Cloud oder eigener Server', 'Cloud or own server', 6),
        c(
          undefined,
          'Cloud, entwickelt und gehostet in Deutschland',
          'Cloud, developed and hosted in Germany',
          11
        ),
        c(
          undefined,
          'Eigener Server, Hosting über Partner',
          'Own server, hosting via partners',
          14
        ),
      ],
    },
    {
      topic: { de: 'Liest Betrag, Datum und Absender', en: 'Reads amount, date and sender' },
      cells: [
        c('y', 'Schlägt die Werte vor, Sie bestätigen', 'Suggests the values, you confirm them', 1),
        c(
          'y',
          'Lernt aus Ihren Zuordnungen, mehr über das IDP-Zusatzpaket',
          'Learns from what you assign, more via the IDP add-on',
          24,
          7
        ),
        c('y', 'Auch die IBAN', 'Also the IBAN', 12),
        c(
          'p',
          'Erkennt und ordnet zu, einzelne Werte nicht genannt',
          'Recognises and classifies, single values not named',
          14
        ),
      ],
    },
    {
      topic: { de: 'Liest E-Rechnungen', en: 'Reads e-invoices' },
      cells: [
        c(
          'y',
          'XRechnung, ZUGFeRD ab Version 2, Factur-X',
          'XRechnung, ZUGFeRD from version 2, Factur-X',
          2
        ),
        c('y', 'XRechnung, ZUGFeRD', 'XRechnung, ZUGFeRD', 9),
        c('u', 'Laut Website in Arbeit', 'Stated as in progress on the website', 13),
        c(
          'p',
          'Archiviert XRechnung und ZUGFeRD, Auslesen nicht belegt',
          'Archives XRechnung and ZUGFeRD, reading the data not verified',
          14
        ),
      ],
    },
    {
      topic: { de: 'Findet Fristen von selbst', en: 'Finds deadlines by itself' },
      cells: [
        c('y', 'Mit Kalender und Erinnerung', 'With calendar and reminder', 4),
        c('p', 'Fristen für Aufgaben in Abläufen', 'Deadlines for tasks in workflows', 8),
        c('y', 'Mit Aufgabe und Erinnerung', 'With task and reminder', 12),
        c('p', 'Wiedervorlage vorhanden', 'Follow-up reminders available', 14),
      ],
    },
    {
      topic: { de: 'Freigabe durch bestimmte Personen', en: 'Approval by named people' },
      cells: [
        c('n', 'Fragt nach, weist aber niemandem zu', 'Asks, but cannot assign anyone', 3),
        c('y', 'Mehrstufig, mit Vertretung', 'Multi-step, with deputies', 8),
        c('y', 'Als Aufgabe im Team', 'As a task in the team', 12),
        c('p', 'Mit einem Zusatzmodul', 'With an add-on module', 14),
      ],
    },
    {
      topic: { de: 'Rechte je Bereich', en: 'Rights per area' },
      cells: [
        c(
          'n',
          'Nur die Rollen Administrator und Mitglied, keine Rechte je Bereich',
          'Only the roles administrator and member, no rights per area',
          5
        ),
        c('y', 'Ja', 'Yes', 8),
        c('y', 'Je Space', 'Per space', 12),
        c('y', 'Zugriffsberechtigungen vergeben', 'Access rights can be assigned', 14),
      ],
    },
    {
      topic: { de: 'Zusage zur GoBD', en: 'GoBD statement' },
      cells: [
        c(
          'n',
          'Keine GoBD-Zusage. Das Original bleibt unverändert',
          'No GoBD statement. The original stays unchanged',
          2
        ),
        c('y', 'Laut Hersteller', 'According to the vendor', 8),
        c('y', 'Laut Hersteller', 'According to the vendor', 11),
        c(
          'y',
          'Technische Anforderungen erfüllt, laut Hersteller',
          'Technical requirements met, according to the vendor',
          14
        ),
      ],
    },
    {
      topic: { de: 'Übergabe ans Steuerbüro', en: 'Handover to the tax advisor' },
      cells: [
        c('p', 'Werte als CSV', 'Values as CSV', 2),
        c('y', 'DATEV', 'DATEV', 8),
        c('y', 'DATEV, Lexware, Agenda, sevDesk', 'DATEV, Lexware, Agenda, sevDesk', 11),
        c('u', 'Nicht belegt', 'Not verified', 14),
      ],
    },
    {
      topic: { de: 'App fürs Handy', en: 'Phone app' },
      cells: [
        c('n', 'Läuft im Browser', 'Runs in the browser', 1),
        c('y', 'Ja', 'Yes', 10),
        c('y', 'Ja', 'Yes', 12),
        c('p', 'Zugriff im Browser am Smartphone', 'Access in the browser on a smartphone', 14),
      ],
    },
  ],
};

export const HUB_OPEN_SOURCE: HubTable = {
  id: 'open-source',
  title: { de: 'Open-Source-Programme', en: 'Open-source software' },
  lead: {
    de: 'Für alle, die ihr Archiv auf einem eigenen Server betreiben wollen.',
    en: 'For anyone who wants to run the archive on their own server.',
  },
  date: {
    de: 'Daten abgerufen am 29.12.2026 (Lizenz von Paperless-ngx: Stand 05.11.2026, Quellcode von Papra: Stand 15.12.2026)',
    en: 'Data retrieved on 29 Dec 2026 (licence of Paperless-ngx: as of 5 Nov 2026, source code of Papra: as of 15 Dec 2026)',
  },
  columns: ['Docuvate', 'Paperless-ngx', 'Papra', 'Mayan EDMS'],
  pages: [{ label: 'Docuvate und Paperless-ngx', href: 'paperless-ngx' }],
  rows: [
    {
      topic: { de: 'Passt zu', en: 'Suited for' },
      cells: [
        c(
          undefined,
          'Kleine Betriebe, die Belege und Verträge im Griff haben wollen',
          'Small firms that want to keep receipts and contracts under control',
          1
        ),
        c(
          undefined,
          'Alle, die ihr Papier auf einem Server zu Hause archivieren',
          'Anyone archiving paper on a server at home',
          16
        ),
        c(
          undefined,
          'Familien, Freunde und Kollegen, die es einfach wollen',
          'Families, friends and colleagues who want it simple',
          18
        ),
        c(
          undefined,
          'Behörden, Firmen und Vereine mit festen Abläufen',
          'Authorities, companies and non-profits with fixed workflows',
          20,
          21
        ),
      ],
    },
    {
      topic: { de: 'Lizenz', en: 'Licence' },
      cells: [
        c(
          undefined,
          'Quellcode einsehbar, aber kein Open Source (Sustainable Use License)',
          'Source visible, but not open source (Sustainable Use License)',
          5
        ),
        c(undefined, 'Open Source, GPL-3.0', 'Open source, GPL-3.0', 16),
        c(undefined, 'Open Source, AGPL-3.0', 'Open source, AGPL-3.0', 18),
        c(undefined, 'Open Source, GPL-2.0', 'Open source, GPL-2.0', 23),
      ],
    },
    {
      topic: { de: 'Kosten auf eigenem Server', en: 'Cost on own server' },
      cells: [
        c(
          undefined,
          'Kostenlos, privat und im eigenen Betrieb',
          'Free, private and internal use',
          5
        ),
        c(undefined, 'Kostenlos', 'Free', 16),
        c(undefined, 'Kostenlos', 'Free', 18),
        c(
          undefined,
          'Software kostenlos, Support-Pakete kostenpflichtig',
          'Software free, support packages paid',
          20
        ),
      ],
    },
    {
      topic: { de: 'Cloud vom Hersteller', en: 'Vendor cloud' },
      cells: [
        c('p', 'Neu, zum Start kostenlos', 'New, free to start', 1),
        c('u', 'Nicht belegt', 'Not verified', 16),
        c(
          'y',
          'Kostenlos, Plus ab 7,50 $ im Monat bei Jahresabo',
          'Free, Plus from 7.50 USD per month on an annual plan',
          19
        ),
        c('u', 'Nicht belegt', 'Not verified', 20),
      ],
    },
    {
      topic: { de: 'Liest Betrag, Datum und Absender', en: 'Reads amount, date and sender' },
      cells: [
        c(
          'y',
          'Ohne Sprachmodell, Werte bestätigen Sie',
          'Without a language model, you confirm the values',
          1
        ),
        c(
          'p',
          'Lernt Absender, Beträge als eigenes Feld',
          'Learns senders, amounts as a custom field',
          17
        ),
        c(
          'p',
          'Eigene Felder, automatisches Auslesen nicht belegt',
          'Custom fields, automatic reading not verified',
          18
        ),
        c(
          'p',
          'Eigene Felder, Auslesen mit Sprachmodell',
          'Custom fields, reading with a language model',
          21
        ),
      ],
    },
    {
      topic: { de: 'Schlägt Labels vor', en: 'Suggests labels' },
      cells: [
        c('y', 'Ja, Vorschläge werden bestätigt', 'Yes, suggestions are confirmed by you', 1),
        c('y', 'Lernt aus dem Archiv', 'Learns from the archive', 17),
        c(
          'y',
          'Nach Regeln, optional mit Sprachmodell',
          'By rules, optionally with a language model',
          18,
          22
        ),
        c(
          'p',
          'Vergibt Tags automatisch, Vorschläge nicht belegt',
          'Assigns tags automatically, suggestions not verified',
          21
        ),
      ],
    },
    {
      topic: { de: 'Fragen an Dokumente stellen', en: 'Asking questions about documents' },
      cells: [
        c(
          'n',
          'Nein in der Community Edition, Chat gehört zur kommerziellen Edition',
          'No in the Community Edition, chat belongs to the commercial edition',
          5
        ),
        c('y', 'Optional, mit Sprachmodell', 'Optional, with a language model', 17),
        c('u', 'Nicht belegt', 'Not verified', 18),
        c('u', 'Nicht belegt', 'Not verified', 21),
      ],
    },
    {
      topic: { de: 'Eigene Abläufe', en: 'Custom workflows' },
      cells: [
        c(
          'p',
          'Automationen, noch ohne Freigabe durch Personen',
          'Automations, without approval by named people yet',
          3
        ),
        c('y', 'Auslöser und Aktionen', 'Triggers and actions', 17),
        c('p', 'Regeln für Tags', 'Rules for tags', 18),
        c('y', 'Eigene Abläufe, auch für Freigaben', 'Custom workflows, also for approvals', 21),
      ],
    },
    {
      topic: { de: 'Rechte je Dokument', en: 'Rights per document' },
      cells: [
        c(
          'n',
          'Keine Rechte je Dokument, nur Rollen Administrator und Mitglied',
          'No rights per document, only roles administrator and member',
          5
        ),
        c('y', 'Ja, je Objekt', 'Yes, per object', 17),
        c('u', 'Nicht belegt', 'Not verified', 18),
        c('y', 'Ja, je Version eines Dokuments', 'Yes, per version of a document', 20),
      ],
    },
    {
      topic: { de: 'App fürs Handy', en: 'Phone app' },
      cells: [
        c('n', 'Läuft im Browser', 'Runs in the browser', 5),
        c(
          'p',
          'Apps aus der Community, keine offizielle',
          'Apps from the community, no official one',
          17
        ),
        c(
          'u',
          'Läuft im Browser, eigene App nicht belegt',
          'Runs in the browser, own app not verified',
          18
        ),
        c('u', 'Nicht belegt', 'Not verified', 21),
      ],
    },
  ],
};
