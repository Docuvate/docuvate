// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocsExtendedContent } from './types';

export const docsExtendedEn: DocsExtendedContent = {
  nav: [
    {
      title: 'Getting started',
      items: [
        { path: '/docs', label: 'Overview' },
        { path: '/docs/motivation', label: 'Motivation' },
        { path: '/docs/architecture', label: 'Architecture' },
      ],
    },
    {
      title: 'Operations',
      items: [
        { path: '/docs#self-hosting', label: 'Self-hosting configuration' },
        { path: '/docs/backup-and-upgrade', label: 'Backup and upgrade' },
        { path: '/docs/models', label: 'Models (AI)' },
        { path: '/docs/kubernetes', label: 'Kubernetes' },
      ],
    },
    {
      title: 'Developers',
      items: [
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
          '**Evidence, not claims:** every value points to its place in the original.',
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
          'The measure is not recognition accuracy alone, but how many documents per minute of human work become reliable data. Applications grow on top of these reviewed data: a cash-flow forecast from invoices and contracts, a deadline calendar, a utility-cost check.',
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
          '**Fields:** suggestions according to the document schema, each with its region in the original as evidence.',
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
          '**Observations:** automatic suggestions with confidence and evidence.',
          '**Corrections:** changes made by people. Intentionally empty values are kept too.',
          '**Confirmed values and revisions:** published revisions are immutable and versioned. Exports, the API and future applications read only these.',
        ],
      },
      {
        id: 'operations',
        heading: 'Operations',
        paragraphs: [
          'To get started, Docker Compose on a server with 2 to 4 cores and 4 to 8 GB of memory is enough; Kubernetes has its own guide. OpenTelemetry is prepared and off by default.',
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
          'Confirmations over MCP count like corrections in the app and are not overwritten by re-recognition.',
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
    lead: 'Docuvate stores metadata in PostgreSQL and files in MinIO. Back up both layers and apply schema changes through TypeORM migrations.',
    sections: [
      {
        id: 'volumes',
        heading: 'What to back up',
        bullets: [
          'PostgreSQL volume (`pgdata`): users, labels, document metadata, embeddings.',
          'MinIO volume (`miniodata`): document blobs.',
          'Optional worker ML cache (`workermlcache`): speeds rebuilds, not required for data recovery.',
        ],
        paragraphs: [],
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
        bullets: [
          'Back up Postgres and MinIO.',
          'Build or pull new images; run `docker compose up --build` (migrate job must succeed).',
          'Read release notes and OpenAPI for breaking changes; regenerate SDKs if needed.',
        ],
        paragraphs: [
          '`db-storage-guard` stops startup when Postgres is empty but the MinIO bucket still has files. Override only with `DOCUVATE_FRESH_STACK=1` when intentional.',
        ],
      },
    ],
  },
  models: {
    meta: {
      title: 'Models (AI) | Docuvate documentation',
      description: 'OCR and embeddings: CPU-first, GPU optional.',
    },
    title: 'Models and hardware',
    lead: 'Docuvate is CPU-first: OCR and embeddings run without a GPU. Heavier models are optional and documented in settings.',
    sections: [
      {
        id: 'ocr',
        heading: 'OCR and extraction',
        bullets: [
          'Default: PaddleOCR PP-OCRv4 (Latin script, including German) in the worker.',
          'Text-layer PDFs skip OCR; Tesseract or Docling are optional.',
          'Heuristic fields (amount, date, sender) from extracted text.',
        ],
        paragraphs: [],
      },
      {
        id: 'embeddings',
        heading: 'Embeddings and search',
        paragraphs: [
          'Document embeddings via the worker (`paraphrase-multilingual-MiniLM-L12-v2`). Label suggestions use cosine similarity, not an LLM.',
          'Full-text search with optional typo tolerance (`pg_trgm`) and field filters; semantic components per repository configuration.',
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
