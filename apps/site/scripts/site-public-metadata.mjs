import { sitePublicDePathSummaries } from './site-public-metadata-de-path-summaries.mjs';

/** Site-only OpenAPI display metadata (apps/site build; not the Nest export). */
export const sitePublicOpenApiMetadata = {
  exampleServerUrl: 'https://ihre-instanz.example/api/v1',
  serverDescription:
    'Beispiel-URL Ihrer selbst gehosteten API (in Docker Compose durch Ihre Domain ersetzen).',
  info: {
    title: 'Docuvate API',
    description:
      'Schnittstelle für Dokumente, Labels und Ordner. Für Automatisierung und Integrationen. Version 1 ist stabil versioniert.',
  },
  tagRenames: {
    Documents: 'Dokumente',
    search: 'Suche',
    Labels: 'Labels',
    Organizer: 'Ordner',
    workspace: 'Ansichten',
    'review-queue': 'Prüfung',
    duplicates: 'Duplikate',
    schemas: 'Fristen',
    automations: 'Automationen',
    agents: 'Agenten',
    mcp: 'MCP',
    Connectors: 'Verbindungen',
    'sftp-ingress': 'SFTP-Eingang',
    Settings: 'Einstellungen',
    'access-tokens': 'Zugriffsschlüssel',
    invitations: 'Einladungen',
    'remote-config': 'Funktionen',
    'API metadata': 'System',
  },
  // the order here is the order of the groups in the reference
  tagDescriptions: {
    Dokumente: 'Hochladen, Lesen und Suchen',
    Suche: 'Globale Suche (Volltext, Ähnlichkeit, semantisch)',
    Labels: 'Labels, Vorschläge, Muster und benutzerdefinierte Felder',
    Ordner: 'Ordner und Ablageorte',
    Ansichten: 'Übersicht und gespeicherte Ansichten',
    Prüfung: 'Offene Vorschläge prüfen und übernehmen',
    Duplikate: 'Mehrfach vorhandene Dokumente zusammenführen',
    Fristen: 'Fristen, Erinnerungen, Kalender-Link und Feldwerte',
    Automationen: 'Abläufe anlegen, ausführen und Rückfragen beantworten',
    Agenten: 'KI-Assistenten verbinden und beauftragen',
    MCP: 'Model Context Protocol für KI-Assistenten',
    Verbindungen: 'Anbindungen an externe Quellen',
    'SFTP-Eingang': 'Dokumente vom Scanner per SFTP annehmen',
    Einstellungen: 'Konto, Schemas, Marktplatz und Erkennung',
    Zugriffsschlüssel: 'Persönliche Schlüssel für API und MCP',
    Einladungen: 'Einladungen annehmen und Passwort setzen',
    Funktionen: 'Aktive Funktionen des Mandanten',
    System: 'API-Beschreibung und Metadaten',
  },
  pathSummaries: sitePublicDePathSummaries,
  pathDescriptions: {
    getOpenApiDocument: 'Maschinenlesbare Beschreibung dieser API im JSON-Format.',
    createAccessToken: 'Der Schlüssel wird einmal ausgegeben und nur als Hash gespeichert.',
    createAgent: 'Gibt den Schlüssel des Agenten einmal aus. Er gilt nur für den MCP-Endpunkt.',
    listDocumentPipelineModules:
      'Beschreibung der Schritte für und nach der Texterkennung, nur lesend.',
    mcp: 'Werkzeuge zum Suchen von Dokumenten und Lesen erkannter Daten, mit Schreibrecht auch zum Vergeben von Labels, Bestätigen von Werten und Hochladen. Anmeldung mit einem persönlichen Zugriffsschlüssel.',
    globalSearch:
      'Verbindet Volltextsuche, Ähnlichkeitssuche und optional semantische Suche. Gefunden werden nur eigene Daten.',
  },
  /** German text for parameter descriptions, by the English text of the export. */
  // English text from the API export -> German, for parameters, fields and sign-in
  descriptions: {
    'True for an e-invoice (fetch its data via GET /documents/:id/e-invoice).':
      'true bei einer E-Rechnung; ihre Daten liefert GET /documents/:id/e-invoice.',
    'Last day, counted from the invoice date.': 'Letzter Tag, gerechnet ab dem Rechnungsdatum.',
    'The quantity the unit price is for, when it is not one.':
      'Menge, für die der Einzelpreis gilt, wenn es nicht eine Einheit ist.',
    'Discounts (negative) and surcharges of the line, already part of the net amount.':
      'Rabatte (negativ) und Zuschläge der Position, im Nettobetrag schon enthalten.',
    'pdf: the XML is embedded in a PDF; xml: the file itself is the invoice.':
      'pdf: Die XML-Datei steckt in einer PDF-Datei. xml: Die Datei selbst ist die Rechnung.',
    'Names of files embedded in the XML.': 'Namen der Dateien, die in der XML-Datei stecken.',
    'structured: has the data of a full invoice; incomplete: MINIMUM and BASIC WL have no lines; outdated: ZUGFeRD 1.0. The latter two are no e-invoices under German VAT law.':
      'structured: Hat die Daten einer vollständigen Rechnung. incomplete: MINIMUM und BASIC WL haben keine Positionen. outdated: ZUGFeRD 1.0. Die beiden letzten gelten umsatzsteuerlich nicht als E-Rechnung.',
    'error: missing or contradictory; hint: worth a look, but it can be right.':
      'error: Fehlt oder widerspricht sich. hint: Sollte jemand ansehen, kann aber stimmen.',
    'Number of the line, or VAT rate, the finding is about.':
      'Nummer der Position oder Steuersatz, um den es geht.',
    'Amount the invoice states.': 'Betrag, der in der Rechnung steht.',
    'Amount the other amounts of the invoice add up to.':
      'Betrag, der sich aus den anderen Beträgen der Rechnung ergibt.',
    'VAT id of the representative of a foreign seller.':
      'USt-IdNr. des Fiskalvertreters eines ausländischen Rechnungsstellers.',
    'Required details, sums and IBAN, checked on read; in addition to the official rules.':
      'Pflichtangaben, Summen und IBAN, beim Abruf geprüft; zusätzlich zu den amtlichen Regeln.',
    'Official XML schema and Schematron rules, applied when the invoice was read.':
      'Amtliche XML-Schema- und Schematron-Regeln, beim Einlesen der Rechnung angewendet.',
    'Applied rule sets with their versions.': 'Angewendete Regelwerke mit ihrer Version.',
    'The first findings only; the counts are complete.':
      'Nur die ersten Funde; die Zahlen sind vollständig.',
    'Rule id, or XSD for the XML schema.': 'Kennung der Regel oder XSD für das XML-Schema.',
    'Wording of the publisher of the rule.': 'Wortlaut des Herausgebers der Regel.',
    'Opaque keyset cursor from a previous response': 'Cursor aus einer vorherigen Antwort',
    'JSON array of { fieldKey, valueText } recognized field filters (AND).':
      'JSON-Array aus { fieldKey, valueText }, alle Filter müssen zutreffen.',
    'When true, only documents without a non-inbox label are returned.':
      'Bei true nur Dokumente, die außer dem Eingang kein Label haben.',
    'When true, only documents without a folder assignment are returned.':
      'Bei true nur Dokumente ohne Ordner.',
    'When true, only documents in the inbox label are returned.':
      'Bei true nur Dokumente im Eingang.',
    'When true, include open tag suggestions on each document.':
      'Bei true enthält jedes Dokument seine offenen Label-Vorschläge.',
    'Maximum documents per page (default 50, max 200).':
      'Dokumente je Seite (Standard 50, höchstens 200).',
    'Opaque cursor from a previous response `nextCursor` for the next page.':
      'Wert aus `nextCursor` der vorherigen Antwort für die nächste Seite.',
    'Download format for field values.': 'Dateiformat für die Feldwerte.',
    'Optional comma-separated document UUIDs; when set, list filters are ignored.':
      'Dokument-IDs, durch Komma getrennt. Damit gelten die Listenfilter nicht.',
    'Service API key as Bearer token': 'Service-Schlüssel als Bearer-Token',
    'Service API key (alternative to Bearer)': 'Service-Schlüssel (statt Bearer-Token)',
    '0 activates the built-in Legacy preset':
      '0 aktiviert die mitgelieferte Voreinstellung „Legacy“.',
    'Section headings and subtotals; replaces all row roles on create and set_headers.':
      'Abschnittsüberschriften und Zwischensummen. Ersetzt bei create und set_headers alle Zeilenrollen.',
    'Line evidence for the listed grid rules; other rules keep theirs.':
      'Angabe, ob an den genannten Rasterlinien eine Linie sichtbar ist. Die übrigen bleiben unverändert.',
    'Merged cells; replaces all merges on create and set_headers.':
      'Verbundene Zellen. Ersetzt bei create und set_headers alle Verbindungen.',
    'Every row and column boundary (page-relative, outer edges included). Required for set_grid.':
      'Alle Zeilen- und Spaltengrenzen samt Außenkanten, relativ zur Seite. Pflicht bei set_grid.',
    'Storage key of the field as returned in `extraction.fields[].key`.':
      'Schlüssel des Feldes, wie in `extraction.fields[].key` ausgegeben.',
    'Value the person confirms. An empty string keeps the stored value.':
      'Bestätigter Wert. Ein leerer Text behält den gespeicherten Wert.',
    '`read`: GET routes and read-only MCP tools. `write`: may also change documents.':
      '`read`: GET-Aufrufe und lesende MCP-Werkzeuge. `write`: darf auch Dokumente ändern.',
    'Days until the token stops working; omit for no expiry.':
      'Gültigkeit in Tagen. Ohne Angabe läuft der Schlüssel nicht ab.',
    'Moment the token stops working, instead of `expiresInDays`.':
      'Zeitpunkt, ab dem der Schlüssel nicht mehr gilt, statt `expiresInDays`.',
    'True when persisted layout IR exists (fetch via GET /documents/:id/layout-ir).':
      'true, wenn Layoutdaten gespeichert sind (abrufbar über GET /documents/:id/layout-ir).',
    'Page dimensions from persisted layout IR (no block payload).':
      'Seitenmaße aus den gespeicherten Layoutdaten, ohne die Blöcke.',
    'When false, hide per-document owner lines in the library (single-user installs).':
      'Bei false zeigt die Ablage keine Besitzer an (Installationen mit nur einer Person).',
    'Total matching documents when `cursor` was omitted.':
      'Anzahl aller Treffer, nur bei Anfragen ohne `cursor`.',
    'Header rows; more than one is a nested header.':
      'Anzahl der Kopfzeilen. Mehr als eine ergibt einen verschachtelten Tabellenkopf.',
    'Trailing summary rows (results footer).': 'Anzahl der Ergebniszeilen am Ende.',
    'Leading index columns.': 'Anzahl der Kopfspalten links.',
    'Trailing index columns (right or, with headerCols, double index).':
      'Anzahl der Kopfspalten rechts, zusammen mit headerCols auf beiden Seiten.',
    'Alternating row tint (appearance only).': 'Zeilen abwechselnd eingefärbt (nur Darstellung).',
    'Line evidence; unknown until observed or set.':
      'Ob eine Linie sichtbar ist. Unbekannt, bis sie erkannt oder festgelegt wurde.',
    'Original upload size in bytes': 'Größe der hochgeladenen Datei in Byte',
    'True when persisted layout IR exists (list convenience).':
      'true, wenn Layoutdaten gespeichert sind.',
    'Documents already at the target encoder revision.':
      'Dokumente, die bereits mit der neuen Encoder-Version verarbeitet sind.',
    'Extracted ready documents in this tenant.': 'Fertig ausgelesene Dokumente dieses Mandanten.',
    'Documents still queued for background re-embedding.':
      'Dokumente, die noch auf die Neuberechnung im Hintergrund warten.',
    'Commit the image was built from; null for own builds.':
      'Commit, aus dem das Image gebaut wurde; null bei eigenen Builds.',
    'Label id for label-scoped custom fields (`label:{tagId}:{key}`).':
      'Label-ID bei eigenen Feldern eines Labels (`label:{tagId}:{key}`).',
    'True once a person confirmed or corrected the value.':
      'true, sobald eine Person den Wert bestätigt oder korrigiert hat.',
    'Request properties that failed validation, as dotted paths. Only set for VALIDATION_FAILED.':
      'Ungültige Angaben der Anfrage als Pfade mit Punkten. Nur bei VALIDATION_FAILED gesetzt.',
    'Sent by the catalog editor on every save; without it the whitelist rejects the whole request.':
      'Ob das Feld als Filter angeboten wird.',
    "Turn the research models on for the administrator's own workspace if needed":
      'Schaltet bei Bedarf die Forschungsmodelle im eigenen Arbeitsbereich der Administration ein.',
  },
};
