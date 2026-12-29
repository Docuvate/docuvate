// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { designNav } from '../../lib/designPages';
import { cloudGuidesDe } from './cloud.de';
import type { DocsExtendedContent } from './types';

export const docsExtendedDe: DocsExtendedContent = {
  ...cloudGuidesDe,
  areas: {
    cloud: {
      label: 'Docuvate nutzen',
      home: '/docs',
      groups: [
        {
          title: 'Einstieg',
          items: [
            { path: '/docs', label: 'Übersicht' },
            { path: '/docs/erste-schritte', label: 'Erste Schritte' },
            { path: '/docs/konzepte', label: 'Grundbegriffe' },
            { path: '/docs/motivation', label: 'Warum Docuvate' },
          ],
        },
        {
          title: 'Docuvate nutzen',
          items: [
            { path: '/docs/importieren', label: 'Dokumente importieren' },
            { path: '/docs/ordnen', label: 'Ordnen und finden' },
            { path: '/docs/aufgaben', label: 'Aufgaben erledigen' },
            { path: '/docs/fristen', label: 'Fristen und Erinnerungen' },
            { path: '/docs/vorgaenge', label: 'Vorgänge und Zeitverlauf' },
            { path: '/docs/daten', label: 'Daten nutzen' },
            { path: '/docs/automationen', label: 'Automationen und Agenten' },
          ],
        },
        {
          title: 'Docuvate Cloud',
          items: [
            { path: '/docs/konto', label: 'Konto und Datenschutz' },
            { path: '/docs/ausblick', label: 'Stand und Ausblick' },
          ],
        },
        {
          title: 'Vergleiche',
          items: [
            { path: '/docs/vergleiche', label: 'Alle im Überblick' },
            { path: '/docs/vergleiche/docuware', label: 'DocuWare' },
            { path: '/docs/vergleiche/paperless-ngx', label: 'Paperless-ngx' },
            { path: '/docs/vergleiche/papra', label: 'Papra' },
            { path: '/docs/vergleiche/docspell', label: 'Docspell' },
            { path: '/docs/vergleiche/mayan-edms', label: 'Mayan EDMS' },
            { path: '/docs/vergleiche/methodik', label: 'Kriterien und Methodik' },
          ],
        },
      ],
    },
    technical: {
      label: 'Self-Hosting & Entwickler',
      home: '/docs/self-hosting',
      groups: [
        {
          title: 'Self-Hosting',
          items: [
            { path: '/docs/self-hosting', label: 'Übersicht und Schnellstart' },
            { path: '/docs/konfiguration', label: 'Konfiguration' },
            { path: '/docs/umstieg-von-paperless', label: 'Umstieg von Paperless-ngx' },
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
      ],
    },
    design: {
      label: 'Design',
      home: '/docs/design',
      groups: designNav('de'),
    },
  },
  selfHosting: {
    meta: {
      title: 'Self-Hosting & Entwickler | Docuvate Dokumentation',
      description: 'Docuvate Community Edition selbst betreiben, anbinden und weiterentwickeln.',
    },
    title: 'Self-Hosting & Entwickler',
    lead: 'Die Community Edition auf dem eigenen Server betreiben, über API und MCP anbinden oder am Code mitarbeiten. Diese Seiten setzen technisches Wissen voraus.',
    sections: [
      {
        id: 'quickstart',
        heading: 'Schnellstart mit Docker Compose',
        paragraphs: [
          'Sie brauchen Docker mit Compose und einen Rechner mit mindestens 6 GB Arbeitsspeicher.',
        ],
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
            body: 'Übernehmen Sie ein Schema aus dem Marktplatz und laden Sie ein Dokument hoch. Wie es weitergeht, steht unter [Erste Schritte](/docs/erste-schritte#loslegen).',
          },
        ],
      },
      {
        id: 'topics',
        heading: 'Themen',
        paragraphs: [],
        cards: true,
      },
      {
        id: 'ce',
        heading: 'Was für die Community Edition gilt',
        paragraphs: [],
        bullets: [
          'Sie läuft ohne GPU und ohne externen KI-Dienst.',
          'Für Betrieb, Updates und Sicherungen sind Sie selbst verantwortlich.',
          'Die Bedienung der App ist unter [Docuvate nutzen](/docs) beschrieben. Angaben zu Hosting und Sicherung gelten dort nur für Docuvate Cloud.',
        ],
      },
    ],
  },
  configuration: {
    meta: {
      title: 'Self-Hosting-Konfiguration | Docuvate Dokumentation',
      description: 'Die wichtigsten Umgebungsvariablen für den eigenen Betrieb von Docuvate.',
    },
    title: 'Self-Hosting-Konfiguration',
    lead: 'Docuvate wird über Umgebungsvariablen in der Datei .env eingestellt.',
    sections: [
      {
        id: 'secrets',
        heading: 'Geheimnisse',
        paragraphs: [
          'Die wichtigsten Variablen aus `.env.example`. `scripts/quickstart.sh` erzeugt die drei Geheimnisse `BETTER_AUTH_SECRET`, `DOCUVATE_CONNECTOR_SECRETS_KEY` und `WORKER_SECRET`. Setzen Sie sie von Hand, brauchen sie mindestens 32 zufällige Zeichen; mit den Beispielwerten startet die API nicht.',
        ],
      },

      {
        id: 'env-1',
        paragraphs: [],
        heading: 'Datenbank und Cache',
        vars: [
          { name: 'DATABASE_URL', description: 'PostgreSQL-Verbindung für API und Migrationen.' },
          { name: 'VALKEY_URL', description: 'Valkey (Redis-kompatibel) für Queues und Cache.' },
        ],
      },
      {
        id: 'env-2',
        paragraphs: [],
        heading: 'Objektspeicher (S3)',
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
        id: 'env-3',
        paragraphs: [],
        heading: 'Auth und Web',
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
        id: 'env-4',
        paragraphs: [],
        heading: 'Erkennung',
        vars: [
          { name: 'WORKER_URL', description: 'Interne URL des Erkennungsdienstes.' },
          {
            name: 'WORKER_SECRET',
            description: 'Gemeinsames Geheimnis zwischen API und Erkennung (Pflicht).',
          },
        ],
      },
      {
        id: 'env-5',
        paragraphs: [],
        heading: 'Service-API und Verbindungen',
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
            body: 'Unter **Struktur → Konnektoren** Paperless-ngx wählen, Adresse und API-Token eintragen. Benutzername und Passwort gehen auch.',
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
        paragraphs: [
          'Spätere Läufe holen nur neue Dokumente. Was schon in Docuvate ist, bleibt, wie es ist: Datei, Titel, Labels, Ordner, Notizen und Feldwerte.',
          'Änderungen, die Sie danach in Paperless-ngx an einem übernommenen Dokument machen, kommen deshalb nicht in Docuvate an.',
        ],
      },
      {
        id: 'pruefen',
        heading: 'Vor dem Abschalten',
        paragraphs: [],
        bullets: [
          'Vergleichen Sie die Zahl der Dokumente in beiden Systemen und öffnen Sie Stichproben.',
          'Richten Sie ein [Backup](/docs/backup-und-upgrade) für Docuvate ein.',
          'Behalten Sie Paperless-ngx und seine Sicherung, bis Sie sicher sind.',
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
          'Alle Wege in das System führen über die API. Sie prüft Anmeldung und Berechtigungen, trennt Mandanten und plant die Analyse. Die Erkennung selbst übernimmt der Worker, den die API über HTTP aufruft.',
        ],
        figure: {
          kind: 'system',
          caption:
            'Eingänge oben, API in der Mitte, Speicher und Worker unten. Konnektoren ruft die API selbst ab, Scanner liefern über das SFTP-Gateway.',
        },
        bullets: [
          '**API (NestJS):** REST-Schnittstelle, MCP-Server für KI-Assistenten und Anmeldung über Better Auth. Sie startet auch Konnektoren nach Zeitplan.',
          '**Worker (Python, FastAPI):** die gesamte Erkennung von der OCR bis zu den Feldvorschlägen, nur auf der CPU.',
          '**PostgreSQL:** alle Daten außer den Originaldateien, auch die Vektoren für die Suche. Row Level Security trennt die Arbeitsbereiche auch in der Datenbank.',
          '**S3-kompatibler Speicher:** die Originaldateien, unverändert.',
          '**Valkey:** Warteschlange für Analyseaufträge. Aufträge stehen zuerst in einer Outbox-Tabelle in PostgreSQL, damit keiner verloren geht, wenn Valkey oder der Worker neu starten.',
          '**SFTP-Gateway (Go):** nimmt Dateien von Netzwerkscannern an und holt Dateien von externen SFTP-Servern ab.',
        ],
      },
      {
        id: 'pipeline',
        heading: 'Vom Dokument zu Feldern',
        paragraphs: [
          'Jedes Dokument läuft einmal durch eine feste Kette. Der Text wird nur einmal eingebettet. Alle weiteren Schritte lesen danach die gespeicherten Vektoren.',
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
          '**Labels:** wenige Beispiele genügen. Die Wahrscheinlichkeiten sind kalibriert, damit „sicher“ auch sicher bedeutet.',
          '**Felder:** Vorschläge nach dem Schema des Dokuments. Die App markiert die Fundstelle im Original, [mit Einschränkungen](/docs/ausblick#grenzen).',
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
          '**Beobachtungen:** automatische Vorschläge mit Sicherheit.',
          '**Korrekturen:** Änderungen von Menschen. Auch absichtlich leere Werte bleiben erhalten.',
          '**Bestätigte Werte und Revisionen:** veröffentlichte Revisionen sind unveränderlich und versioniert. Datentabelle, API und MCP liefern wahlweise den aktuellen oder den veröffentlichten Stand. Für Auswertungen und Schnittstellen empfehlen wir den veröffentlichten.',
        ],
      },
      {
        id: 'betrieb',
        heading: 'Betrieb',
        paragraphs: [
          'Für den Start reicht Docker Compose auf einem Server mit 2 bis 4 Kernen und mindestens 6 GB Arbeitsspeicher. Für Kubernetes gibt es eine eigene Anleitung. OpenTelemetry ist vorbereitet und standardmäßig aus.',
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
          'Ändern (nur mit Schreibrecht): `add_label`, `remove_label`, `confirm_field`, `upload_document`, `move_document`.',
          'Der veröffentlichte Stand kommt aus `get_schema_data` mit `published`. `current` enthält auch unbestätigte Werte.',
          'Die Fundstelle eines Werts (Seite und Position) geben API und MCP noch nicht aus.',
        ],
        callout: {
          variant: 'warning',
          text: '`confirm_field` speichert einen Wert derzeit so, als hätte ihn ein Mensch bestätigt. Geben Sie Assistenten deshalb nur Leserechte. Künftig können Schlüssel Werte nur noch vorschlagen. Skripte mit `confirm_field` müssen dann angepasst werden.',
        },
      },
      {
        id: 'agenten',
        heading: 'Agenten',
        paragraphs: [
          'Ein Agent bekommt unter **Agenten → Agent verbinden** einen eigenen Schlüssel, der nur für MCP gilt. Er fragt mit `list_orders` nach Aufträgen und liefert mit `submit_result`. Docuvate ruft den Agenten nie selbst auf.',
          'Rechte und Zugriff legen Sie je Agent fest, siehe [Automationen und Agenten](/docs/automationen#agenten). Werte bestätigen, veröffentlichen und löschen kann er nicht.',
        ],
      },
      {
        id: 'rest',
        heading: 'REST-API und SDKs',
        paragraphs: [
          'Derselbe Schlüssel funktioniert für die REST-API unter `/api/v1`. Alle Endpunkte stehen in der [API-Referenz](/docs/api). Für TypeScript und Dart gibt es [SDKs](/docs/sdks).',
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
        heading: 'Prism 6 (Versuch)',
        paragraphs: [
          'Prism ist ein möglicher Nachfolger für das Lesen von Feldern. Auch Prism erfindet keinen Text: Es wählt nur Stellen aus, die im Dokument stehen, jeweils mit Seite und Position, und kann ein Feld offen lassen. Prism 6 findet auch Werte über bis zu drei Zeilen, kommt mit wechselnden Tabellenlängen besser zurecht und achtet darauf, welche Beträge sich ergänzen. Eine kurze Erklärung und alle Einzelheiten stehen auf der Seite [Docuvate Prism](/prism).',
        ],
        bullets: [
          '**Noch nicht freigegeben:** In unseren Messungen mit Dokumenten aus 29 Quellen füllte Prism 6 nach drei bestätigten Beispielen mehr Werte richtig aus als das bisherige Modell und seltener falsche. Ein unabhängiger Test und echte deutsche Haushaltsdokumente fehlen noch, deshalb prüfen wir weiter.',
          '**Kein stiller Wechsel:** Docuvate lässt sich nicht auf ein Modell ohne Freigabe umstellen.',
          'Das bisherige Modell arbeitet weiter. Prism 6 macht nur Vorschläge, und gespeichert wird nur, was ein Mensch annimmt.',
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
    waitlistCta: 'Auf die Warteliste',
    waitlistHeading: 'Mit eigenen Rechnungen ausprobieren',
    waitlistBody:
      'Docuvate Cloud ist in der Closed Beta. Tragen Sie sich ein, wir laden nach und nach ein.',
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
