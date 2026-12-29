// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { designNav } from '../../lib/designPages';
import { cloudGuidesEn } from './cloud.en';
import type { DocsExtendedContent } from './types';

export const docsExtendedEn: DocsExtendedContent = {
  ...cloudGuidesEn,
  areas: {
    cloud: {
      label: 'Using Docuvate',
      home: '/docs',
      groups: [
        {
          title: 'Getting started',
          items: [
            { path: '/docs', label: 'Overview' },
            { path: '/docs/getting-started', label: 'First steps' },
            { path: '/docs/concepts', label: 'Basic terms' },
            { path: '/docs/motivation', label: 'Why Docuvate' },
          ],
        },
        {
          title: 'Using Docuvate',
          items: [
            { path: '/docs/importing', label: 'Import documents' },
            { path: '/docs/organizing', label: 'Organize and find' },
            { path: '/docs/tasks', label: 'Work through tasks' },
            { path: '/docs/deadlines', label: 'Deadlines and reminders' },
            { path: '/docs/cases', label: 'Cases and timeline' },
            { path: '/docs/data', label: 'Use your data' },
            { path: '/docs/automations', label: 'Automations and agents' },
          ],
        },
        {
          title: 'Docuvate Cloud',
          items: [
            { path: '/docs/account', label: 'Account and privacy' },
            { path: '/docs/outlook', label: 'Status and outlook' },
          ],
        },
        {
          title: 'Comparisons',
          items: [
            { path: '/docs/comparisons', label: 'All at a glance' },
            { path: '/docs/comparisons/docuware', label: 'DocuWare' },
            { path: '/docs/comparisons/paperless-ngx', label: 'Paperless-ngx' },
            { path: '/docs/comparisons/papra', label: 'Papra' },
            { path: '/docs/comparisons/docspell', label: 'Docspell' },
            { path: '/docs/comparisons/mayan-edms', label: 'Mayan EDMS' },
            { path: '/docs/comparisons/methodology', label: 'Criteria and methodology' },
          ],
        },
      ],
    },
    technical: {
      label: 'Self-hosting & developers',
      home: '/docs/self-hosting',
      groups: [
        {
          title: 'Self-hosting',
          items: [
            { path: '/docs/self-hosting', label: 'Overview and quickstart' },
            { path: '/docs/configuration', label: 'Configuration' },
            { path: '/docs/moving-from-paperless', label: 'Moving from Paperless-ngx' },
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
      ],
    },
    design: {
      label: 'Design',
      home: '/docs/design',
      groups: designNav('en'),
    },
  },
  selfHosting: {
    meta: {
      title: 'Self-hosting & developers | Docuvate documentation',
      description: 'Run the Docuvate Community Edition yourself, connect it and build on it.',
    },
    title: 'Self-hosting & developers',
    lead: 'Run the Community Edition on your own server, connect it over API and MCP or work on the code. These pages assume technical knowledge.',
    sections: [
      {
        id: 'quickstart',
        heading: 'Quickstart with Docker Compose',
        paragraphs: ['You need Docker with Compose and a machine with at least 6 GB of memory.'],
        steps: [
          {
            title: 'Get the repository',
            body: 'Clone the repository.',
            code: 'git clone https://github.com/Docuvate/docuvate.git\ncd docuvate',
          },
          {
            title: 'Start',
            body: 'The script checks Docker and memory, creates `.env` with random secrets, pulls the images and waits until everything runs. The first time takes a few minutes.',
            code: 'bash scripts/quickstart.sh',
          },
          {
            title: 'Sign in',
            body: 'Open `http://localhost:5173` and register. You can create the first account yourself, all others need an invitation. If something is stuck, run the diagnosis:',
            code: 'bash scripts/doctor.sh',
          },
          {
            title: 'First document',
            body: 'Adopt a schema from the marketplace and upload a document. [First steps](/docs/getting-started#start) shows what comes next.',
          },
        ],
      },
      {
        id: 'topics',
        heading: 'Topics',
        paragraphs: [],
        cards: true,
      },
      {
        id: 'ce',
        heading: 'What applies to the Community Edition',
        paragraphs: [],
        bullets: [
          'It runs without a GPU and without an external AI service.',
          'You are responsible for operations, updates and backups.',
          'How to use the app is described under [Using Docuvate](/docs). What it says about hosting and backups only applies to Docuvate Cloud.',
        ],
      },
    ],
  },
  configuration: {
    meta: {
      title: 'Self-hosting configuration | Docuvate documentation',
      description: 'The most important environment variables for running Docuvate yourself.',
    },
    title: 'Self-hosting configuration',
    lead: 'Docuvate is configured with environment variables in the .env file.',
    sections: [
      {
        id: 'secrets',
        heading: 'Secrets',
        paragraphs: [
          'The most important variables from `.env.example`. `scripts/quickstart.sh` creates the three secrets `BETTER_AUTH_SECRET`, `DOCUVATE_CONNECTOR_SECRETS_KEY` and `WORKER_SECRET`. If you set them by hand, use at least 32 random characters each; the API does not start with the example values.',
        ],
      },

      {
        id: 'env-1',
        paragraphs: [],
        heading: 'Database and cache',
        vars: [
          { name: 'DATABASE_URL', description: 'PostgreSQL connection for API and migrations.' },
          { name: 'VALKEY_URL', description: 'Valkey (Redis-compatible) for queues and cache.' },
        ],
      },
      {
        id: 'env-2',
        paragraphs: [],
        heading: 'Object storage',
        vars: [
          { name: 'MINIO_ENDPOINT', description: 'Hostname of the S3-compatible endpoint.' },
          { name: 'MINIO_PORT', description: 'Port of the storage service.' },
          { name: 'MINIO_ACCESS_KEY', description: 'Access key for buckets.' },
          { name: 'MINIO_SECRET_KEY', description: 'Secret key for buckets.' },
          {
            name: 'MINIO_BUCKET',
            description: 'Bucket name for document files (for example documents).',
          },
        ],
      },
      {
        id: 'env-3',
        paragraphs: [],
        heading: 'Auth and web',
        vars: [
          {
            name: 'BETTER_AUTH_SECRET',
            description: 'Secret for sign-in sessions (required).',
          },
          { name: 'BETTER_AUTH_URL', description: 'Public API URL for auth callbacks.' },
          { name: 'WEB_ORIGIN', description: 'Allowed browser origin for CORS and cookies.' },
          { name: 'VITE_API_URL', description: 'API base for the web app dev build.' },
        ],
      },
      {
        id: 'env-4',
        paragraphs: [],
        heading: 'Extraction',
        vars: [
          { name: 'WORKER_URL', description: 'Internal URL of the extraction service.' },
          {
            name: 'WORKER_SECRET',
            description: 'Shared secret between the API and recognition (required).',
          },
        ],
      },
      {
        id: 'env-5',
        paragraphs: [],
        heading: 'Service API and connections',
        vars: [
          {
            name: 'DOCUVATE_SERVICE_API_KEYS',
            description: 'JSON array with keyId, secret, tenantUserId, claims.',
          },
          {
            name: 'DOCUVATE_CONNECTOR_SECRETS_KEY',
            description: 'Key for stored credentials (required). Keep it safe.',
          },
          {
            name: 'DOCUVATE_GMAIL_OAUTH_CLIENT_ID',
            description: 'Optional for Gmail connection.',
          },
          {
            name: 'DOCUVATE_OUTLOOK_OAUTH_CLIENT_ID',
            description: 'Optional for Outlook connection.',
          },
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
            body: 'Under **Struktur → Konnektoren**, choose Paperless-ngx and enter the address and an API token. A user name and password work too.',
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
        paragraphs: [
          'Later runs only fetch new documents. What is already in Docuvate stays as it is: file, title, labels, folder, notes and field values.',
          'Changes you make in Paperless-ngx to a document after it was brought over therefore do not reach Docuvate.',
        ],
      },
      {
        id: 'before',
        heading: 'Before you switch off Paperless-ngx',
        paragraphs: [],
        bullets: [
          'Compare the number of documents in both systems and open a few samples.',
          'Set up a [backup](/docs/backup-and-upgrade) for Docuvate.',
          'Keep Paperless-ngx and its backup until you are sure.',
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
          '**Fields:** suggestions according to the document schema. The app marks the place in the original, [with some limits](/docs/outlook#limits).',
        ],
      },
      {
        id: 'layers',
        heading: 'Data in layers',
        paragraphs: [
          'Docuvate separates what was recognized from what a person decided. That is why recognition can run again at any time without losing corrections.',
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
          'Write (only with write access): `add_label`, `remove_label`, `confirm_field`, `upload_document`, `move_document`.',
          '`get_schema_data` with `published` returns the published state. `current` also contains unconfirmed values.',
          'The API and MCP do not return the place of a value (page and position) yet.',
        ],
        callout: {
          variant: 'warning',
          text: '`confirm_field` currently stores a value as if a person had confirmed it. Give assistants read access only. In future, tokens will only be able to suggest values; scripts that use `confirm_field` will then need to change.',
        },
      },
      {
        id: 'agents',
        heading: 'Agents',
        paragraphs: [
          'Under **Agenten → Agent verbinden**, an agent gets its own key, which only works for MCP. It asks for orders with `list_orders` and delivers with `submit_result`. Docuvate never calls the agent itself.',
          'You set rights and access per agent, see [automations and agents](/docs/automations#agents). It cannot confirm values, publish or delete.',
        ],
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
        heading: 'Prism 6 (experiment)',
        paragraphs: [
          'Prism is a possible successor for reading fields. Prism does not invent text either: it only picks places that exist in the document, each with page and position, and it can leave a field open. Prism 6 also finds values over up to three lines, copes better with tables of changing length and considers which amounts add up. A short explanation and all details are on the page [Docuvate Prism](/prism).',
        ],
        bullets: [
          '**Not released yet:** in our measurements with documents from 29 sources, Prism 6 filled in more values correctly than the current model after three confirmed examples, and fewer wrong ones. An independent test and real German household documents are still missing, so we keep testing.',
          '**No silent change:** Docuvate cannot be switched to a model that has not been released.',
          'The current model keeps working. Prism 6 only makes suggestions, and only what a person accepts is saved.',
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
    waitlistCta: 'Join the waitlist',
    waitlistHeading: 'Try it with your own invoices',
    waitlistBody:
      'Docuvate Cloud is in closed beta. Sign up and we will invite you as places open.',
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
