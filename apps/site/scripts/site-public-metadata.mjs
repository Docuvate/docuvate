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
    'Documents': 'Dokumente',
    'search': 'Suche',
    'Labels': 'Labels',
    'Organizer': 'Ordner',
    'workspace': 'Ansichten',
    'review-queue': 'Prüfung',
    'duplicates': 'Duplikate',
    'schemas': 'Fristen',
    'automations': 'Automationen',
    'agents': 'Agenten',
    'mcp': 'MCP',
    'Connectors': 'Verbindungen',
    'sftp-ingress': 'SFTP-Eingang',
    'Settings': 'Einstellungen',
    'Models': 'Erweiterungen',
    'access-tokens': 'Zugriffsschlüssel',
    'admin': 'Benutzerverwaltung',
    'invitations': 'Einladungen',
    'remote-config': 'Funktionen',
    'API metadata': 'System',
  },
  // the order here is the order of the groups in the reference
  tagDescriptions: {
    'Dokumente': 'Hochladen, Lesen und Suchen',
    'Suche': 'Globale Suche (Volltext, Ähnlichkeit, semantisch)',
    'Labels': 'Labels, Vorschläge, Muster und benutzerdefinierte Felder',
    'Ordner': 'Ordner und Ablageorte',
    'Ansichten': 'Übersicht und gespeicherte Ansichten',
    'Prüfung': 'Offene Vorschläge prüfen und übernehmen',
    'Duplikate': 'Mehrfach vorhandene Dokumente zusammenführen',
    'Fristen': 'Fristen, Erinnerungen, Kalender-Link und Feldwerte',
    'Automationen': 'Abläufe anlegen, ausführen und Rückfragen beantworten',
    'Agenten': 'KI-Assistenten verbinden und beauftragen',
    'MCP': 'Model Context Protocol für KI-Assistenten',
    'Verbindungen': 'Anbindungen an externe Quellen',
    'SFTP-Eingang': 'Dokumente vom Scanner per SFTP annehmen',
    'Einstellungen': 'Konto, Schemas, Marktplatz und Erkennung',
    'Erweiterungen': 'Modellbetrieb (optional)',
    'Zugriffsschlüssel': 'Persönliche Schlüssel für API und MCP',
    'Benutzerverwaltung': 'Benutzer, Rollen, Einladungen und Sitzungen verwalten',
    'Einladungen': 'Einladungen annehmen und Passwort setzen',
    'Funktionen': 'Aktive Funktionen des Mandanten',
    'System': 'API-Beschreibung und Metadaten',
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
  parameterDescriptions: {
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
  },
};
