// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocsExtendedContent } from './types';

export const docsExtendedDe: DocsExtendedContent = {
  nav: [
    {
      title: 'Einstieg',
      items: [
        { path: '/docs', label: 'Übersicht' },
        { path: '/docs/motivation', label: 'Motivation' },
        { path: '/docs/architektur', label: 'Architektur' },
      ],
    },
    {
      title: 'Betrieb',
      items: [
        { path: '/docs#self-hosting', label: 'Self-Hosting-Konfiguration' },
        { path: '/docs/backup-und-upgrade', label: 'Backup und Upgrade' },
        { path: '/docs/modelle', label: 'Modelle (KI)' },
        { path: '/docs/kubernetes', label: 'Kubernetes' },
      ],
    },
    {
      title: 'Entwickler',
      items: [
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
          '**Belege statt Behauptungen:** Jeder Wert zeigt auf seine Stelle im Original.',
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
          'Der Maßstab ist nicht die Erkennungsrate allein, sondern wie viele Dokumente pro Minute menschlicher Arbeit zu verlässlichen Daten werden. Auf diesen geprüften Daten entstehen Anwendungen: eine Liquiditätsvorschau aus Rechnungen und Verträgen, ein Fristenkalender, eine Nebenkostenprüfung.',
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
          '**Felder:** Vorschläge nach dem Schema des Dokuments, jeweils mit Region im Original als Beleg.',
        ],
      },
      {
        id: 'schichten',
        heading: 'Daten in Schichten',
        paragraphs: [
          'Docuvate trennt, was erkannt wurde, von dem, was ein Mensch festgelegt hat. Darum kann die Erkennung jederzeit neu laufen, ohne Korrekturen zu verlieren.',
        ],
        figure: {
          kind: 'layers',
          caption:
            'Von links nach rechts steigt die Verbindlichkeit. Korrekturen überschreiben Beobachtungen, nie umgekehrt.',
        },
        bullets: [
          '**Original:** die Datei, wie sie ankam.',
          '**Beobachtungen:** automatische Vorschläge mit Sicherheit und Beleg.',
          '**Korrekturen:** Änderungen von Menschen. Auch absichtlich leere Werte bleiben erhalten.',
          '**Bestätigte Werte und Revisionen:** veröffentlichte Revisionen sind unveränderlich und versioniert. Exporte, API und künftige Anwendungen lesen nur diese.',
        ],
      },
      {
        id: 'betrieb',
        heading: 'Betrieb',
        paragraphs: [
          'Für den Start reicht Docker Compose auf einem Server mit 2 bis 4 Kernen und 4 bis 8 GB Arbeitsspeicher; für Kubernetes gibt es eine eigene Anleitung. OpenTelemetry ist vorbereitet und standardmäßig aus.',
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
          'Bestätigungen über MCP zählen wie Korrekturen in der App und werden bei erneuter Erkennung nicht überschrieben.',
        ],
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
    lead: 'Docuvate speichert Metadaten in PostgreSQL und Dateien in MinIO. Planen Sie Backups beider Ebenen und führen Sie Schema-Änderungen über TypeORM-Migrationen aus.',
    sections: [
      {
        id: 'volumes',
        heading: 'Was sichern?',
        bullets: [
          'PostgreSQL-Volume (`pgdata`): Benutzer, Labels, Dokumentmetadaten, Embeddings.',
          'MinIO-Volume (`miniodata`): Dokument-Blobs.',
          'Optional Worker-ML-Cache (`workermlcache`): beschleunigt Rebuilds, nicht zwingend für Datenwiederherstellung.',
        ],
        paragraphs: [],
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
        bullets: [
          'Backup von Postgres und MinIO erstellen.',
          'Neues Image bauen oder pullen, `docker compose up --build` (Migrate-Job muss erfolgreich sein).',
          'Release Notes und OpenAPI auf Breaking Changes prüfen; SDK bei Bedarf neu generieren.',
        ],
        paragraphs: [
          'Der `db-storage-guard` stoppt den Start, wenn Postgres leer ist, aber der MinIO-Bucket noch Dateien enthält (häufig nach Projekt-Umbenennung). Nur mit `DOCUVATE_FRESH_STACK=1` bewusst überschreiben.',
        ],
      },
    ],
  },
  models: {
    meta: {
      title: 'Modelle (KI) | Docuvate Dokumentation',
      description: 'OCR und Embeddings: CPU-first, optional GPU.',
    },
    title: 'Modelle und Hardware',
    lead: 'Docuvate ist CPU-first: OCR und Embeddings laufen ohne GPU. Schwere Modelle sind optional und in den Einstellungen dokumentiert.',
    sections: [
      {
        id: 'ocr',
        heading: 'OCR und Extraktion',
        bullets: [
          'Standard: PaddleOCR PP-OCRv4 (lateinische Schrift, Deutsch inklusive) im Worker.',
          'PDFs mit Textlayer werden ohne OCR gelesen; optional Tesseract oder Docling.',
          'Heuristische Felder (Betrag, Datum, Absender) aus dem erkannten Text.',
        ],
        paragraphs: [],
      },
      {
        id: 'embeddings',
        heading: 'Embeddings und Suche',
        paragraphs: [
          'Dokument-Embeddings über den Worker (`paraphrase-multilingual-MiniLM-L12-v2`). Label-Vorschläge nutzen Cosinus-Ähnlichkeit, kein LLM.',
          'Volltextsuche mit optionaler Tippfehler-Toleranz (`pg_trgm`) und Feldfiltern; semantische Komponenten laut Repository-Konfiguration.',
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
