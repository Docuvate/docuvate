// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocsExtendedContent } from './types';

export const docsExtendedEn: DocsExtendedContent = {
  nav: [
    {
      title: 'Getting started',
      items: [
        { path: '/docs', label: 'Overview' },
        { path: '/docs/using-docuvate', label: 'Working with Docuvate' },
        { path: '/docs/moving-from-paperless', label: 'Moving from Paperless-ngx' },
        { path: '/docs/outlook', label: 'Status and outlook' },
        { path: '/docs/motivation', label: 'Motivation' },
      ],
    },
    {
      title: 'Operations',
      items: [
        { path: '/docs#self-hosting', label: 'Self-hosting configuration' },
        { path: '/docs/backup-and-upgrade', label: 'Backup and upgrade' },
        { path: '/docs/models', label: 'Models and hardware' },
        { path: '/docs/kubernetes', label: 'Kubernetes' },
      ],
    },
    {
      title: 'Developers',
      items: [
        { path: '/docs/architecture', label: 'Architecture' },
        { path: '/docs/api', label: 'API reference' },
        { path: '/docs/sdks', label: 'SDKs' },
        { path: '/docs/service-api-keys', label: 'Access tokens and MCP' },
      ],
    },
    {
      title: 'Comparisons',
      items: [
        { path: '/docs/comparisons/methodology', label: 'Methodology' },
        { path: '/docs/comparisons/paperless-ngx', label: 'vs Paperless-ngx' },
        { path: '/docs/comparisons/papra', label: 'vs Papra' },
        { path: '/docs/comparisons/docspell', label: 'vs Docspell' },
        { path: '/docs/comparisons/mayan-edms', label: 'vs Mayan EDMS' },
        { path: '/docs/comparisons/docuware', label: 'vs DocuWare' },
      ],
    },
  ],
  usingDocuvate: {
    meta: {
      title: 'Working with Docuvate | Docuvate documentation',
      description:
        'The daily routine in the app: import, settle open items, keep an eye on deadlines and use your data.',
    },
    title: 'Working with Docuvate',
    lead: 'Put documents in, settle what is open, see deadlines, use the data: this is the daily routine in the app.',
    sections: [
      {
        id: 'menu',
        heading: 'Where to find what',
        paragraphs: [
          'The menu is on the left: daily work on top, one-time setup below. The app is in German for now, so the German names are given in brackets.',
        ],
        bullets: [
          '**Overview (Übersicht):** what comes next.',
          '**Inbox (Eingang):** everything you need to decide, such as uncertain values or missing required ones.',
          '**Documents (Dokumente):** your archive with folders, labels and search.',
          '**Deadlines (Fristen):** due dates and notice periods as a calendar and a list.',
          '**Data views (Datenansichten):** the values read, as one table per schema.',
          '**Duplicates (Duplikate):** only shown when there are any.',
          '**Set up (Einrichten):** schemas, labels, marketplace and connectors.',
        ],
        callout: {
          variant: 'info',
          text: '`Ctrl K` searches from anywhere. `I` opens the import.',
        },
      },
      {
        id: 'setup',
        heading: 'Set up once',
        paragraphs: [],
        steps: [
          {
            title: 'Adopt a schema',
            body: 'A schema tells Docuvate which values to read. The [marketplace](/marktplatz) has ready-made ones for invoices, contracts and more. You get your own copy to adapt.',
          },
          {
            title: 'Label the first documents',
            body: 'If a schema is tied to a label such as “Rechnung” (invoice), its fields are only read from documents with that label. Assign it yourself for the first documents. After a few examples, Docuvate suggests labels.',
          },
          {
            title: 'Connect your sources',
            body: 'Under **Einrichten → Konnektoren**, connect mailboxes, scanners, S3 or Paperless-ngx. New documents then arrive on their own.',
          },
        ],
      },
      {
        id: 'import',
        heading: 'Import documents',
        paragraphs: [
          'Click **Importieren** and choose your files. Docuvate reads them in the background while you carry on.',
        ],
        bullets: [
          '**PDF and images:** PDF, JPEG, PNG, TIFF, WebP, GIF.',
          '**Office:** Word, Excel, PowerPoint and OpenDocument.',
          '**Text and email:** TXT, Markdown, CSV, RTF, HTML, EML and MSG.',
        ],
        callout: {
          variant: 'info',
          text: 'Docuvate cannot read password-protected PDFs. Remove the protection first.',
        },
      },
      {
        id: 'review',
        heading: 'Review values',
        paragraphs: [
          '**Werte prüfen** in the inbox shows open values one after another, next to the document. Recognizing a document again does not replace confirmed or corrected values. There is one exception, the [sync with Paperless-ngx](/docs/moving-from-paperless#sync).',
          'The keyboard is the fastest way:',
        ],
        bullets: [
          '`Enter` or `A`: confirm the value',
          '`E`: correct the value',
          '`X`: reject the suggestion',
          '`N`: the document does not contain it',
          '`J` and `K`: next and previous',
          '`S`: skip',
        ],
      },
      {
        id: 'deadlines',
        heading: 'Keep an eye on deadlines',
        paragraphs: [
          'Docuvate collects dates from your schemas under **Fristen**. The date field needs a role in the schema, such as “Fälligkeit” (due) or “Kündbar bis” (cancel by). Unconfirmed dates are shown too, marked “unsicher” (uncertain).',
          'Docuvate can remind you by email. The role decides how early:',
        ],
        bullets: [
          'Appointment: 1 day before',
          'Due date and deadline: 3 days before',
          'Cancel by and valid until: 14 days before',
          'End of term: 30 days before',
          'A private link also puts the deadlines into Google Calendar, Outlook or Apple Calendar. Anyone with the link sees titles, dates and amounts, but no files.',
        ],
        callout: {
          variant: 'warning',
          text: 'Do not rely on recognition alone for important deadlines. Check the date in the original and confirm it.',
        },
      },
      {
        id: 'data',
        heading: 'Use the data',
        paragraphs: ['Under **Datenansichten**, every schema is a table you can download as CSV.'],
        bullets: [
          '**Current (Aktuell):** the state right now, including unconfirmed values.',
          '**Published (Veröffentlicht):** a fixed state that no longer changes. New values make a new revision.',
          'Docuvate only adds up amounts within one currency.',
        ],
      },
    ],
  },
  paperlessSwitch: {
    meta: {
      title: 'Moving from Paperless-ngx | Docuvate documentation',
      description:
        'Connect Paperless-ngx to Docuvate: what is brought over, what is missing and what a repeated sync does.',
    },
    title: 'Moving from Paperless-ngx',
    lead: 'Docuvate brings over your archive from Paperless-ngx (2.x and 3.x) and changes nothing there. You can try both systems side by side.',
    sections: [
      {
        id: 'steps',
        heading: 'How to go about it',
        paragraphs: [],
        steps: [
          {
            title: 'Connect',
            body: 'Under **Einrichten → Konnektoren**, choose Paperless-ngx and enter the address and an API token. A user name and password work too.',
          },
          {
            title: 'Look at the preview',
            body: '**Import-Vorschau** counts what would be brought over and saves nothing yet.',
          },
          {
            title: 'Choose the text recognition',
            body: 'By default the text from Paperless-ngx is kept. That is faster but has no positions on the page. If you want to read fields with a schema, choose to run recognition again in Docuvate.',
          },
          {
            title: 'Start the import',
            body: 'Documents that failed are listed afterwards and can be imported again.',
          },
        ],
      },
      {
        id: 'mapping',
        heading: 'What is brought over',
        paragraphs: [],
        bullets: [
          '**The original file**, and the archived PDF if you want it.',
          '**Tags and document types** become labels. Tag colors are kept.',
          '**Correspondents** become senders.',
          '**Storage paths** become folders.',
          '**Custom fields, archive number (ASN), notes and date** are kept.',
        ],
      },
      {
        id: 'gaps',
        heading: 'What is still missing',
        paragraphs: [],
        bullets: [
          'Nested tags arrive without their hierarchy.',
          'Custom fields of type “long text” are left out without a message.',
          'Links between documents are kept as text only.',
          'Users, permissions and workflows are not brought over.',
        ],
      },
      {
        id: 'sync',
        heading: 'Syncing again',
        paragraphs: ['Later runs only fetch what has changed in Paperless-ngx.'],
        callout: {
          variant: 'warning',
          text: 'If a document changes in Paperless-ngx, the next run overwrites its title, labels, folder, notes and field values in Docuvate, **including confirmed ones**. Once you have moved and work in Docuvate, do not import again.',
        },
      },
      {
        id: 'before',
        heading: 'Before you switch off Paperless-ngx',
        paragraphs: [],
        bullets: [
          'Compare the number of documents in both systems and open a few samples.',
          'Set up a [backup](/docs/backup-and-upgrade) for Docuvate.',
          'Keep Paperless-ngx and its backup until you are sure.',
          'The [comparison](/docs/comparisons/paperless-ngx) lists the differences between the two.',
        ],
      },
    ],
  },
  outlook: {
    meta: {
      title: 'Status and outlook | Docuvate documentation',
      description: 'What Docuvate does today, which limits are known and what we are working on.',
    },
    title: 'Status and outlook',
    lead: 'Docuvate is in beta. This page says what you can expect today, what is not right yet and what we are working on.',
    sections: [
      {
        id: 'today',
        heading: 'What works today',
        paragraphs: [],
        bullets: [
          'Import, search, file and label documents',
          'Read, review and publish fields according to your own schema',
          'Deadlines as a calendar, with email reminders',
          'Data as a table, CSV, over the REST API and [MCP](/docs/service-api-keys)',
          'Import from [Paperless-ngx](/docs/moving-from-paperless)',
        ],
      },
      {
        id: 'limits',
        heading: 'Known limits',
        paragraphs: ['As of 22 December 2026.'],
        bullets: [
          '**Large archives:** the web app loads the 200 newest documents, and the exact review status of the first 60. Older documents are stored and reachable through the API and search, but missing from lists and counts.',
          '**Place in the original:** for values read automatically, the place in the original is not stored permanently yet. It is missing from the API and MCP.',
          '**Amounts:** without a thousands separator the first digit can be lost, for example 644,76 instead of 1644,76. Check amounts before you confirm them.',
          '**E-invoices:** the data embedded in ZUGFeRD and Factur-X files is not read yet, only the visible page.',
          '**Labels:** Docuvate needs a few examples before it suggests labels.',
        ],
      },
      {
        id: 'work',
        heading: 'What we are working on',
        paragraphs: ['Without dates, because the order may change.'],
        bullets: [
          '**The place in the original for every value:** page and position are stored and also returned by the API and MCP.',
          '**Assistants only suggest:** an access token will no longer be able to confirm values. A person in the app always decides.',
          '**A simpler menu:** “Eingang” (inbox) becomes “Offene Fragen” (open questions). Calendar and data views move into documents; schemas, labels and connectors move under “Struktur”.',
          '**Automations:** classifying, filling gaps and finding duplicates as routines you can see and adjust.',
          '**Prism:** a new model for reading fields, still an experiment. More under [models](/docs/models#prism).',
        ],
      },
      {
        id: 'stays',
        heading: 'What will stay',
        paragraphs: [],
        bullets: [
          'The Community Edition runs without a GPU and without an external AI service.',
          'Your originals stay unchanged.',
          'Recognizing a document again never replaces what you confirmed.',
        ],
        callout: {
          variant: 'info',
          text: 'Is something missing or wrong here? Write to hello@docuvate.de.',
        },
      },
    ],
  },
  motivation: {
    meta: {
      title: 'Motivation | Docuvate documentation',
      description:
        'Why Docuvate exists: documents should yield reliable data, on your own hardware and under human control.',
    },
    title: 'Motivation',
    lead: 'Almost every decision in a small business or household depends on documents. Docuvate turns them into data you can trust, without handing them to outside AI services.',
    sections: [
      {
        id: 'problem',
        heading: 'The problem',
        paragraphs: [
          'Invoices, contracts, statements and notices arrive as PDFs, scans or mail attachments. The information is there but not usable: anyone who wants to know which contracts renew next month or what goes out this quarter types it up or searches.',
          'Archive systems solve finding, not understanding. Full-text search finds a document but does not tell you which amount is due when.',
        ],
      },
      {
        id: 'gap',
        heading: 'Why existing tools fall short',
        bullets: [
          '**Archives without structure:** self-hosted archives such as Paperless-ngx are strong at filing and tagging, but do not deliver reviewed fields according to your own schema.',
          '**Extraction in the cloud:** specialized services charge per page, send documents to outside servers and price for large finance departments.',
          '**Language models without evidence:** general AI assistants answer fluently but not verifiably. For amounts and deadlines, "sounds plausible" is not enough.',
        ],
        paragraphs: [],
      },
      {
        id: 'principles',
        heading: 'Our principles',
        bullets: [
          '**Evidence, not claims:** every value should point to its place in the original. How far we are is under [status and outlook](/docs/outlook#limits).',
          '**People have the last word:** corrections take precedence and survive every re-recognition. Uncertain values go to review instead of into the data.',
          '**Honest uncertainty:** recognition is calibrated. Better to report a gap than to guess wrong.',
          '**CPU, not a data center:** Docuvate runs on an ordinary server with 2 to 4 cores, without a GPU and without outside AI services.',
          '**Data stays with its owner:** self-hostable, with an open API and full export.',
        ],
        paragraphs: [],
      },
      {
        id: 'direction',
        heading: 'Where it is going',
        paragraphs: [
          'The measure is not recognition accuracy alone, but how many documents per minute of human work become reliable data. The deadline calendar already exists. More applications on the reviewed data are to follow, such as a cash-flow forecast or a utility-cost check.',
          'More on the structure is in the [architecture](/docs/architecture), and how Docuvate differs from other tools is in the [comparisons](/docs/comparisons/methodology).',
        ],
      },
    ],
  },
  architecture: {
    meta: {
      title: 'Architecture | Docuvate documentation',
      description:
        'How Docuvate is built: services, the CPU document pipeline and the layers from original to published revision.',
    },
    title: 'Architecture',
    lead: 'Docuvate consists of a few clearly separated services. Recognition runs entirely on CPU, and every layer of the data stays traceable.',
    sections: [
      {
        id: 'services',
        heading: 'Services at a glance',
        paragraphs: [
          'Every way into the system goes through the API. It checks sign-in and permissions, separates tenants and schedules analysis. The worker does the recognition; the API calls it over HTTP.',
        ],
        figure: {
          kind: 'system',
          caption:
            'Inputs on top, the API in the middle, storage and worker below. The API fetches from connectors itself; scanners deliver through the SFTP gateway.',
        },
        bullets: [
          '**API (NestJS):** REST interface, MCP server for AI assistants, sign-in with Better Auth, connectors and schedules.',
          '**Worker (Python, FastAPI):** OCR, layout, tables, embeddings and field suggestions, on CPU only.',
          '**PostgreSQL:** documents, fields, revisions and vectors. Row level security separates workspaces in the database too.',
          '**S3-compatible storage:** the original files, unchanged.',
          '**Valkey:** queue for analysis jobs. Jobs are first written to an outbox table in PostgreSQL, so none is lost when Valkey or the worker restarts.',
          '**SFTP gateway (Go):** accepts files from network scanners and fetches files from external SFTP servers.',
        ],
      },
      {
        id: 'pipeline',
        heading: 'From document to fields',
        paragraphs: [
          'Every document runs through a fixed chain once. The text is embedded only once; labels, duplicates and search then read the stored vectors.',
        ],
        figure: {
          kind: 'pipeline',
          caption:
            'The analysis chain in the worker. Anything below the calibrated confidence threshold goes to review instead of straight into the data.',
        },
        bullets: [
          '**OCR and rotation:** words with position; rotated pages are detected. For PDFs with text, the embedded text is used.',
          '**Sections and tables:** LUNA structures the text, TACO detects tables with rows and cells, borderless ones too.',
          '**Embedding:** multilingual-e5-small as an int8 model in ONNX Runtime, about 118 MB, no GPU.',
          '**Labels:** a few examples are enough; probabilities are calibrated so that "certain" means certain.',
          '**Fields:** suggestions according to the document schema. The worker determines the place in the original; it is [not stored permanently yet](/docs/outlook#limits).',
        ],
      },
      {
        id: 'layers',
        heading: 'Data in layers',
        paragraphs: [
          'Docuvate separates what was recognized from what a person decided. That is why recognition can run again at any time without losing corrections. The sync with [Paperless-ngx](/docs/moving-from-paperless#sync) is the exception.',
        ],
        figure: {
          kind: 'layers',
          caption:
            'Authority increases from left to right. Corrections override observations, never the other way round.',
        },
        bullets: [
          '**Original:** the file as it arrived.',
          '**Observations:** automatic suggestions with confidence.',
          '**Corrections:** changes made by people. Intentionally empty values are kept too.',
          '**Confirmed values and revisions:** published revisions are immutable and versioned. Data views, the API and MCP return either the current or the published state. For reports and integrations we recommend the published one.',
        ],
      },
      {
        id: 'operations',
        heading: 'Operations',
        paragraphs: [
          'To get started, Docker Compose on a server with 2 to 4 cores and at least 6 GB of memory is enough; Kubernetes has its own guide. OpenTelemetry is prepared and off by default.',
        ],
      },
    ],
  },
  serviceApiKeys: {
    meta: {
      title: 'Access tokens, API and MCP | Docuvate documentation',
      description:
        'Create access tokens, connect AI assistants over MCP and use the REST API from your own programs.',
    },
    title: 'Access tokens, API and MCP',
    lead: 'With a personal access token, AI assistants use MCP and your own programs use the REST API to reach your documents, with your permissions and only in your workspace.',
    sections: [
      {
        id: 'create',
        heading: 'Create a token',
        paragraphs: [
          'You create tokens yourself in the app, under **Settings → API and AI assistants**. A token starts with `dvt_` and is shown only once.',
        ],
        bullets: [
          '**Read only:** search, fetch documents and data. Cannot change anything.',
          '**Read and write:** additionally upload, assign labels and confirm or correct field values. Deleting is not possible.',
          '**Validity:** 30 days, 90 days, one year or unlimited. You can revoke a token at any time in the same place.',
        ],
      },
      {
        id: 'mcp',
        heading: 'AI assistants over MCP',
        paragraphs: [
          'The MCP address is `https://<your-host>/api/v1/mcp`, in the cloud `https://app.docuvate.de/api/v1/mcp`. Send the token as `Authorization: Bearer dvt_…`. After you create a token, the app shows a ready command for Claude Code and a JSON configuration for other MCP clients.',
        ],
        bullets: [
          'Read: `search_documents`, `list_documents`, `get_document`, `list_labels`, `list_schemas`, `get_schema_data`.',
          'Write (only with write access): `add_label`, `remove_label`, `confirm_field`, `upload_document`.',
          '`get_schema_data` with `published` returns the published state. `current` also contains unconfirmed values.',
        ],
        callout: {
          variant: 'warning',
          text: '`confirm_field` currently stores a value as if a person had confirmed it. Give assistants read access only. In future, tokens will only be able to suggest values; scripts that use `confirm_field` will then need to change.',
        },
      },
      {
        id: 'rest',
        heading: 'REST API and SDKs',
        paragraphs: [
          'The same token works for the REST API under `/api/v1`. All endpoints are in the [API reference](/docs/api); there are [SDKs](/docs/sdks) for TypeScript and Dart.',
          'For services without a user account, such as your own import server, the operator can additionally configure service keys through `DOCUVATE_SERVICE_API_KEYS`. For everything else, personal tokens are the simpler way.',
        ],
      },
      {
        id: 'security',
        heading: 'Security',
        bullets: [
          'Treat tokens like passwords and create a separate one for each tool.',
          'Give assistants read access only, as long as they do not need to change anything.',
          'The app shows when a token was last used. Unknown use: revoke it immediately.',
        ],
        paragraphs: [],
      },
    ],
  },
  backupUpgrade: {
    meta: {
      title: 'Backup and upgrade | Docuvate documentation',
      description: 'Backups, migrations, and controlled upgrades when self-hosting.',
    },
    title: 'Backup and upgrade',
    lead: 'Docuvate stores data in PostgreSQL and files in MinIO. Always back up both together, before every upgrade and on a schedule.',
    sections: [
      {
        id: 'volumes',
        heading: 'What to back up',
        bullets: [
          'PostgreSQL volume (`pgdata`): users, labels, fields, corrections and revisions.',
          'MinIO volume (`miniodata`): the original files.',
          'The `.env` file: without `DOCUVATE_CONNECTOR_SECRETS_KEY`, stored credentials can no longer be decrypted. Keep it separate and protected.',
          'Optional worker ML cache (`workermlcache`): only holds downloaded models and needs no backup.',
        ],
        paragraphs: [],
      },
      {
        id: 'backup',
        heading: 'Backup with Docker Compose',
        paragraphs: ['Run the commands in the Docuvate folder. The app is unavailable meanwhile.'],
        code: 'docker compose stop api worker web sftp-ingest\ndocker compose exec -T postgres pg_dump -Fc -U docuvate docuvate > docuvate.dump\ndocker compose stop minio\ndocker run --rm -v docuvate_miniodata:/data:ro -v "$PWD":/backup alpine tar czf /backup/documents.tgz -C /data .\ndocker compose up -d',
        callout: {
          variant: 'warning',
          text: 'Never run `docker compose down -v`: it deletes all documents and the database. Test a restore before you rely on a backup.',
        },
      },
      {
        id: 'migrations',
        heading: 'Migrations',
        paragraphs: [
          'Schema changes are TypeORM migrations with `up` and `down` in `apps/api`. The API does not auto-run migrations (`migrationsRun: false`).',
          'In Docker Compose the one-shot `migrate` service upgrades before API and worker. Locally: `pnpm db:migrate` with `DATABASE_URL` set.',
        ],
      },
      {
        id: 'upgrade',
        heading: 'Upgrade flow',
        code: 'docker compose pull api web worker migrate\ndocker compose up -d\nbash scripts/doctor.sh',
        paragraphs: [
          'Read the release notes and make a backup first. Then pull the new images and restart. `doctor.sh` checks that everything is running.',
          '`db-storage-guard` stops startup when Postgres is empty but the MinIO bucket still has files. Override only with `DOCUVATE_FRESH_STACK=1` when intentional.',
        ],
      },
    ],
  },
  models: {
    meta: {
      title: 'Models and hardware | Docuvate documentation',
      description:
        'Which models Docuvate uses, what they need on a CPU and how far the new field model Prism is.',
    },
    title: 'Models and hardware',
    lead: 'Docuvate uses several small models, each for one task. All of them run on the CPU, and none is a large language model.',
    sections: [
      {
        id: 'overview',
        heading: 'Which models run',
        paragraphs: [],
        bullets: [
          '**Text in PDFs:** read directly, without a model.',
          '**Scans and photos:** PP-OCRv5 mobile for Latin script, about 8 MB, Apache-2.0.',
          '**Search, labels and duplicates:** `multilingual-e5-small` as an int8 model in ONNX Runtime, about 118 MB, MIT.',
          '**Fields from your schema:** a small model of our own that compares possible values in the document and picks the matching one.',
        ],
      },
      {
        id: 'fields',
        heading: 'How fields are read',
        paragraphs: [
          'Docuvate first finds every place with the right form, such as every date. The model compares them with the name, meaning and examples of your field and with values you have already confirmed. If no place is certain enough, it takes no value. What remains is a simple search for the field name, and you review what it finds.',
          'Confirmed examples help a lot: in an internal test with 120 generated invoices and 7 fields, 44% of values were right without examples and 90% with three confirmed documents per layout. Results on real documents may differ.',
        ],
      },
      {
        id: 'prism',
        heading: 'Prism (experiment)',
        paragraphs: [
          'Prism is a possible successor for reading fields. Prism does not invent text either: it only picks places that exist in the document, each with page and position, and it can leave a field open.',
        ],
        bullets: [
          '**Not released yet:** the bundled model `prism-synthetic-1` was trained on generated pages only. We do not know yet whether it is better on real documents.',
          '**No silent change:** Docuvate cannot be switched to a model that has not been released.',
          '**Trying it out:** administrators find Prism under **Administration → ML-Pipeline**. The current model keeps working, and Prism adds suggestions to new documents. Only what a person accepts is saved.',
        ],
      },
      {
        id: 'hardware',
        heading: 'Which hardware is enough',
        paragraphs: [
          'For the Community Edition with Docker Compose we recommend 2 to 4 cores and at least 6 GB of memory. A GPU is not needed.',
        ],
        bullets: [
          'Recognition uses about 0.9 to 1.2 GB while running, the other services 1.5 to 2.5 GB.',
          'After a change of the search model, existing documents are processed again in the background. With large archives this can take hours.',
        ],
      },
      {
        id: 'optional',
        heading: 'Other text recognition',
        paragraphs: [
          'Self-hosters can use PaddleOCR (PP-OCRv4), Tesseract or Docling instead of the default. Tesseract and Docling have to be installed separately. All models with version and license are in [THIRD_PARTY_MODELS.md](https://github.com/Docuvate/docuvate/blob/main/THIRD_PARTY_MODELS.md).',
        ],
      },
    ],
  },
  kubernetes: {
    meta: {
      title: 'Kubernetes | Docuvate documentation',
      description: 'Kustomize and Helm manifests for Docuvate on Kubernetes.',
    },
    title: 'Kubernetes',
    lead: 'For production the repository ships Kustomize bases and Helm charts. The flow matches Compose: migrate job, then API and worker.',
    sections: [
      {
        id: 'manifests',
        heading: 'Manifests',
        bullets: [
          'Kustomize under `deploy/kustomize/` (dev/prod overlays).',
          'Helm chart under `deploy/helm/docuvate/`.',
          'Validation: `tools/k8s-manifest-validate.sh` (local and CI).',
        ],
        paragraphs: [],
      },
      {
        id: 'migrate',
        heading: 'Migrations in the cluster',
        paragraphs: [
          'Helm uses a `post-install,pre-upgrade` migrate job; Kustomize includes `deploy/kustomize/base/jobs/db-migrate.yaml`.',
          'Same command as Compose: `node dist/shared/infrastructure/database/run-migrate.js`.',
        ],
      },
      {
        id: 'gitops',
        heading: 'GitOps and examples',
        paragraphs: [
          'Examples for secrets, ingress, and storage classes: `deploy/gitops/examples/` and `docs/deploy/kubernetes.md`.',
        ],
      },
    ],
  },
  comparisons: {
    meta: {
      title: 'Comparisons | Docuvate documentation',
      description:
        'Honest comparisons with Paperless-ngx, Papra, Docspell, Mayan EDMS, and DocuWare.',
    },
    overviewTitle: 'Comparisons',
    overviewLead:
      'Same criteria in the same order. Unknown items are marked as not verified, not omitted.',
    methodologyTitle: 'Rubric and methodology',
    allLink: 'Rubric and methodology',
    selfHostCta: 'Self-host',
    testCtaHeading: 'Try Docuvate in 10 minutes',
    testCtaBody: 'Start the stack with Docker Compose on your machine.',
    correctionNote: 'Something outdated? Email hello@docuvate.de and we will update the tables.',
    competitorStrengthsTitle: (name) => `Where ${name} is stronger`,
    docuvateStrengthsTitle: 'Where Docuvate is stronger',
    whenToChooseTitle: 'When to choose which',
    migrationTitle: 'Migration and parallel operation',
    chooseThemLabel: (name) => `Choose ${name} if`,
    chooseUsLabel: 'Choose Docuvate if',
    standLabel: 'As of',
  },
};
