// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { SDK_FLUTTER_PUBSPEC, SDK_NODE_INSTALL_PNPM } from '../lib/sdkInstallSnippets.ts';
import type { SiteContent } from './types';

export const enContent: SiteContent = {
  nav: {
    docs: 'Documentation',
    api: 'API',
    sdks: 'SDKs',
    github: 'GitHub',
    comparisons: 'Comparisons',
    marketplace: 'Marketplace',
    editions: 'Editions',
  },
  footer: {
    tagline: 'Turn documents into data you can trust. CPU-native and self-hostable.',
    product: 'Product',
    developers: 'Developers',
    comparisons: 'Comparisons',
    project: 'Project',
    legal: 'Legal',
    privacy: 'Privacy',
    imprint: 'Imprint',
    license: 'License',
    github: 'GitHub',
    contactEmail: 'hello@docuvate.de',
    copyrightLine: '© 2026 Docuvate',
    openApiJson: 'OpenAPI (JSON)',
  },
  legal: {
    emptyValue: 'Not provided yet',
    imprint: {
      title: 'Legal notice',
      ddgFallback: 'Information pursuant to § 5 DDG (Germany)',
      emailLabel: 'Email',
    },
    privacy: {
      title: 'Privacy',
      contactLabel: 'Contact',
      controllerLabel: 'Controller',
      paragraphs: [
        'This marketing site is a static website served via GitHub Pages (GitHub, Inc., USA). When you visit, technical data such as IP addresses may be processed in server logs. See https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement',
        'Legal basis for operating this information site is Art. 6(1)(f) GDPR (legitimate interest in an accessible product and documentation presence).',
        'Retention: log data at the hosting provider follows their policies; we do not store visitor profiles on this site.',
        'Waitlist: if you join the waitlist on docuvate.de, we process your email address and your optional details (name, company, personal or business use, approximate document volume, free text about your documents), the language, the referring website and the times of your consent and confirmation. The purpose is to invite you to the closed beta and to gauge demand. The legal basis is your consent (Art. 6(1)(a) GDPR), which you give through the confirmation link (double opt-in) and can withdraw at any time through the link in the email or by writing to us. We delete unconfirmed sign-ups after 30 days and confirmed ones when you leave the list, at the latest 12 months after the closed beta ends. The data is stored on the Docuvate Cloud servers (see below); we do not share it with third parties and do not send you advertising.',
        'Docuvate Cloud (app.docuvate.de): to provide the service we process your account data (name, email address, password as a hash, sign-in sessions, role in the workspace), the documents you upload or import together with the content recognized from them and your corrections, and the credentials of connected services, which are stored encrypted. The legal basis is the performance of a contract (Art. 6(1)(b) GDPR). If you process personal data of third parties in Docuvate for your company, we conclude a data processing agreement (Art. 28 GDPR) on request.',
        'Hosting: Docuvate Cloud runs in data centers in Germany operated by Hetzner Online GmbH, Industriestr. 25, 91710 Gunzenhausen, Germany. Document recognition runs entirely on these servers; documents are not sent to external AI services. We keep database backups for 14 days.',
        'Emails: invitations, confirmations and password reset emails are sent through the mail server of our email provider.',
        'Connected services: if you connect a mailbox (Gmail, Microsoft Outlook, IMAP) or a storage service, Docuvate only fetches attachments and files on your behalf and changes nothing there. Signing in with Google or Microsoft is additionally subject to their privacy policies. You can disconnect at any time.',
        'Cookies in the app: app.docuvate.de only sets a strictly necessary session cookie for sign-in (Section 25(2) TDDDG); there is no tracking.',
        'You have rights under Art. 15 to 21 GDPR (access, rectification, erasure, restriction, objection, data portability) and may lodge a complaint with a supervisory authority.',
        'Local storage: we only store your language (`docuvate-site-locale`) and theme (`docuvate-site-theme`) choices in localStorage so settings persist on your next visit.',
        'We do not set our own cookies and do not use Docuvate-operated tracking or analytics.',
      ],
    },
    license: {
      title: 'License (Community & Enterprise)',
      intro: [
        'Docuvate is source-available (fair-code), not OSI “open source”. The Community Edition uses the Sustainable Use License 1.0 (SUL): free for private and internal business self-hosting on infrastructure you control.',
        'Docuvate Enterprise and Docuvate Cloud are separate commercial products (private repository) built on this Community Edition. Document chat is part of Enterprise and Cloud, which are not yet generally available. This repository is the complete CE core for self-hosters.',
        'SDKs (@docuvate/sdk, Flutter package docuvate) are MIT-licensed.',
      ],
      faqHeading: 'License FAQ',
      faq: [
        {
          question: 'Can my company self-host Docuvate?',
          answer:
            'Yes, for internal business use on servers your organization owns or rents and operates. That is what the Community Edition is for.',
        },
        {
          question: 'Can an IT service provider install it for me?',
          answer:
            'Yes, when the software runs on your servers and the provider charges for setup, maintenance, or support, not for offering Docuvate as multi-tenant SaaS to others.',
        },
        {
          question: 'What is not allowed?',
          answer:
            'Offering Docuvate as a hosted or managed service to third parties, white-labeling, embedding it in a product you sell, or running it as an invisible backend inside someone else’s SaaS.',
        },
        {
          question: 'What about forks and the Docuvate name?',
          answer:
            'Forks and redistributions must use a distinct product name and branding and must not imply they are the official project or endorsed by us. See the name and branding policy in the repository (TRADEMARKS.md). Community Edition source may be viewed and modified for permitted use.',
        },
      ],
      repoLinkLabel: 'LICENSE (Community, SUL 1.0) in the repository',
      commercialLabel: 'Enterprise & Cloud (commercial)',
      commercialUrl: 'https://docuvate.de',
    },
  },
  landing: {
    meta: {
      title: 'Docuvate: Turn documents into data you can trust',
      description:
        'Docuvate reads invoices, contracts and receipts, proposes structured fields with evidence in the original, and lets you confirm them in one click. CPU-native, self-hostable, now in closed beta.',
    },
    hero: {
      badge: 'Closed beta · limited seats',
      titleLine1: 'Turn paper into',
      titleAccent: 'data you can trust.',
      lead: 'Docuvate reads invoices, contracts and receipts, proposes amounts, dates and senders, and marks where they are in the original. You confirm, Docuvate remembers.',
      primaryCta: 'Join the waitlist',
      secondaryCta: 'How it works',
      signIn: 'Already invited? Sign in',
      facts: ['Runs on CPU, no GPU', 'No cloud AI required', 'Self-hostable'],
    },
    screenshot: {
      caption:
        'The real app (in German for now): a sample invoice, read after two confirmed invoices from the same sender',
      alt: 'Docuvate shows an invoice. Number, sender, date, due date and amount are outlined in the original and listed as values on the right.',
    },
    flow: {
      kicker: 'How it works',
      heading: 'From inbox to a reviewed table',
      lead: 'Three steps, and you stay in control at every one of them.',
      steps: [
        {
          icon: 'inbox',
          title: 'Collect',
          body: 'Upload, connect mailboxes, let scanners drop files over SFTP, or import from S3 and Paperless-ngx. Several mailboxes per workspace.',
        },
        {
          icon: 'scan',
          title: 'Recognize',
          body: 'Text, layout, tables and fields are recognized on CPU. Confidence is shown honestly; uncertain values go to review instead of into your data.',
        },
        {
          icon: 'check',
          title: 'Confirm and use',
          body: 'One click confirms, a correction overrides. Reviewed values are ready as a table, an export and through the API.',
        },
      ],
    },
    principles: {
      kicker: 'Why Docuvate',
      heading: 'Built for data you can rely on',
      lead: 'Recognition is never perfect. That is why Docuvate shows how certain a value is and where it comes from.',
      cards: [
        {
          icon: 'evidence',
          title: 'Values with evidence',
          body: 'Docuvate outlines the values it read right in the original. You see at a glance where a number comes from.',
        },
        {
          icon: 'shield',
          title: 'Your correction wins',
          body: 'What you confirm or change survives re-recognition. And Docuvate learns from it for the next document.',
        },
        {
          icon: 'schema',
          title: 'Your own schemas',
          body: 'Decide which fields a document type has: invoice, contract, meter reading or your own.',
        },
        {
          icon: 'table',
          title: 'Tables and line items',
          body: 'Borderless tables are recognized too and can be adjusted directly in the editor.',
        },
        {
          icon: 'cpu',
          title: 'CPU-native',
          body: 'Compact models instead of large language models. Runs on 2 to 4 cores, without a GPU or external AI services.',
        },
        {
          icon: 'api',
          title: 'API and MCP',
          body: 'An OpenAPI contract, service keys and an MCP server, so your tools and assistants work with the same data.',
        },
      ],
    },
    integrations: {
      kicker: 'Inputs and outputs',
      heading: 'Documents come from where they already are',
      lead: 'Connections are set up in the app, no configuration files.',
      items: [
        { id: 'gmail', name: 'Gmail', description: 'Attachments from one or more accounts' },
        {
          id: 'outlook',
          name: 'Microsoft Outlook',
          description: 'Attachments from Microsoft 365 mailboxes',
        },
        {
          id: 'imap',
          name: 'Email (IMAP)',
          description: 'Any mailbox, from your provider to your own server',
        },
        { id: 'sftp', name: 'Scanner (SFTP)', description: 'Network scanners drop files directly' },
        {
          id: 'amazon_s3',
          name: 'Amazon S3',
          description: 'Import from buckets, S3-compatible too',
        },
        {
          id: 'paperless',
          name: 'Paperless-ngx',
          description: 'Bring your existing archive and metadata',
        },
        {
          id: 'home_assistant',
          name: 'Home Assistant',
          description: 'Automations when new documents arrive',
        },
      ],
    },
    vision: {
      kicker: 'Where this is going',
      heading: 'First data you have checked. Then less work.',
      lead: 'Cleanly read documents are the start. We build on them step by step, without taking decisions away from you.',
      tag: 'Planned',
      cards: [
        {
          icon: 'check',
          title: 'A complete archive',
          body: 'All documents of a household or company in one place, with deadlines, amounts and terms on a timeline.',
        },
        {
          icon: 'schema',
          title: 'Automations',
          body: 'Filing, filling gaps and finding duplicates run by themselves. Later you create routines of your own.',
        },
        {
          icon: 'users',
          title: 'Agents under supervision',
          body: 'An agent prepares the cancellation or checks the invoice against the contract. Nothing is sent until you agree.',
        },
      ],
      cta: 'Read status and outlook',
    },
    editions: {
      kicker: 'Two ways',
      heading: 'Try it hosted or run it yourself',
      lead: 'The same software. You decide where it runs.',
      beta: {
        title: 'Docuvate Cloud',
        tag: 'Closed beta',
        points: [
          'We run it, update it and back it up',
          'Workspaces with team members and roles',
          'Free during the beta, invitation via the waitlist',
        ],
        cta: 'Join the waitlist',
      },
      community: {
        title: 'Community Edition',
        tag: 'Self-host',
        points: [
          'The full core on your own hardware',
          'Docker Compose or Kubernetes',
          'Sustainable Use License 1.0, free for personal and internal use',
        ],
        cta: 'Installation guide',
        secondary: 'Source on GitHub',
      },
    },
    faq: {
      heading: 'Frequently asked questions',
      items: [
        {
          question: 'What does closed beta mean?',
          answer:
            'We invite people step by step so we can follow up on every piece of feedback. Join the waitlist; as soon as a seat is free, you will receive an invitation by email.',
        },
        {
          question: 'Do I need a GPU or an AI subscription?',
          answer:
            'No. Recognition runs on ordinary CPU servers with compact models. No documents are sent to external AI services.',
        },
        {
          question: 'What happens when recognition is wrong?',
          answer:
            'Docuvate flags uncertain values for review. You correct them right in the document, and your correction survives re-recognition.',
        },
        {
          question: 'Can I take my data with me?',
          answer:
            'Yes. Originals, fields and tables can be exported and fetched through the API. With the Community Edition you can move to your own hardware at any time.',
        },
        {
          question: 'Which documents work?',
          answer:
            'Text PDFs and scans, for example invoices, contracts, bank statements and utility bills. You define the fields yourself with schemas.',
        },
      ],
    },
    beta: {
      heading: 'Join the waitlist',
      body: 'We invite people step by step. Tell us briefly which documents you want to structure; when a seat is free, you get an invitation to app.docuvate.de.',
      signInPrompt: 'Already invited?',
      signIn: 'Sign in at app.docuvate.de',
      form: {
        email: 'Email',
        name: 'Name (optional)',
        kindLegend: 'For whom?',
        kindPrivate: 'Personal',
        kindCompany: 'Company',
        company: 'Company (optional)',
        volume: 'Documents per month',
        volumeOptions: [
          { value: '', label: 'Not specified' },
          { value: 'lt50', label: 'Fewer than 50' },
          { value: '50to500', label: '50 to 500' },
          { value: '500to5000', label: '500 to 5,000' },
          { value: 'gt5000', label: 'More than 5,000' },
        ],
        useCase: 'Which documents? (optional)',
        useCasePlaceholder: 'For example supplier invoices, utility bills, contracts',
        consentBefore: 'I want to join the waitlist and receive an invitation by email. See the ',
        consentLink: 'privacy policy',
        consentAfter: '. You can leave at any time through the link in the email.',
        submit: 'Join the waitlist',
        sending: 'Sending …',
        done: 'Almost done: we sent you an email. Please confirm the link in it.',
        error: 'That did not work. Please try again later or write to hello@docuvate.de.',
        tooMany: 'Too many sign-ups from your connection. Please try again later.',
        confirmed:
          'Thank you, your sign-up is confirmed. We will get in touch as soon as a seat is free.',
        removed: 'Your details have been deleted.',
        invalid: 'This link is invalid or has already been used.',
      },
    },
  },
  docs: {
    meta: {
      title: 'Docuvate documentation',
      description: 'Quickstart, concepts, and self-hosting configuration.',
    },
    intro: {
      heading: 'Documentation',
      lead: 'Everything to use Docuvate, run it yourself and connect it. Start in the cloud or on your own server.',
    },
    paths: [
      {
        kind: 'cloud',
        title: 'Docuvate Cloud',
        body: 'Hosted in Germany, nothing to install. By invitation during the closed beta.',
        cta: 'Join the waitlist',
        href: '/#beta',
      },
      {
        kind: 'self',
        title: 'Self-host',
        body: 'Community Edition with Docker Compose on a server with 2 to 4 cores.',
        cta: 'Go to quickstart',
        href: '/docs#quickstart',
      },
    ],
    quickstart: {
      heading: 'Quickstart with Docker Compose',
      lead: 'You need Docker with Compose and a machine with at least 6 GB of memory.',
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
          body: 'Adopt a schema from the marketplace and upload a document. [Working with Docuvate](/docs/using-docuvate) shows what comes next.',
        },
      ],
    },
    concepts: {
      heading: 'Concepts',
      lead: 'Six terms to understand Docuvate.',
      items: [
        {
          icon: 'file',
          title: 'Documents',
          body: 'Original, preview, recognized text and structure. The original stays unchanged in S3-compatible storage.',
        },
        {
          icon: 'schema',
          title: 'Schemas and fields',
          body: 'A schema defines which values are read from a kind of document. Ready-made schemas are in the [marketplace](/marktplatz).',
        },
        {
          icon: 'review',
          title: 'Review',
          body: 'Uncertain values go to the inbox. You confirm and correct right in the document; corrections take precedence.',
        },
        {
          icon: 'tag',
          title: 'Labels',
          body: 'Tags with colors. Docuvate suggests labels once it knows a few examples.',
        },
        {
          icon: 'folder',
          title: 'Folders',
          body: 'Filing like a file system. A document can sit in several folders.',
        },
        {
          icon: 'plug',
          title: 'Connectors',
          body: 'Mailboxes, scanners, S3 and Paperless-ngx deliver documents automatically. Credentials are stored encrypted.',
        },
      ],
    },
    topicsHeading: 'Topics',
    selfHosting: {
      heading: 'Self-hosting configuration',
      intro:
        'The most important variables from `.env.example`. `scripts/quickstart.sh` creates the three secrets `BETTER_AUTH_SECRET`, `DOCUVATE_CONNECTOR_SECRETS_KEY` and `WORKER_SECRET`. If you set them by hand, use at least 32 random characters each; the API does not start with the example values.',
      envGroups: [
        {
          title: 'Database and cache',
          vars: [
            { name: 'DATABASE_URL', description: 'PostgreSQL connection for API and migrations.' },
            { name: 'VALKEY_URL', description: 'Valkey (Redis-compatible) for queues and cache.' },
          ],
        },
        {
          title: 'Object storage',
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
          title: 'Auth and web',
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
          title: 'Extraction',
          vars: [
            { name: 'WORKER_URL', description: 'Internal URL of the extraction service.' },
            {
              name: 'WORKER_SECRET',
              description: 'Shared secret between the API and recognition (required).',
            },
          ],
        },
        {
          title: 'Service API and connections',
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
  },
  apiPage: {
    lead: 'HTTP interface for documents, labels, and folders. Contract: `GET /v1/openapi.json` on your instance, the same description as the [interactive API reference](/docs/api).',
  },
  sdks: {
    meta: {
      title: 'Docuvate SDKs',
      description: 'Node and Flutter clients for the headless /v1 API.',
    },
    pageLead:
      'Official clients for scripts and integrations. The contract and codegen follow the OpenAPI document exported from your instance.',
    previewBadge: 'Preview',
    overviewTable: {
      headings: {
        sdk: 'SDK',
        package: 'Package',
        status: 'Status',
        section: 'Section',
      },
      rows: [
        {
          sdk: 'Node.js and TypeScript',
          packageName: '@docuvate/sdk',
          sectionId: 'node-sdk',
          sectionLabel: 'Node.js and TypeScript',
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
      'Official Node and Flutter clients for the headless /v1 API. The contract and codegen follow the exported OpenAPI document.',
    introRuntimeSpec:
      'Your instance serves the OpenAPI description at `GET /v1/openapi.json`, matching the [interactive API reference](/docs/api).',
    introCodegenNote:
      'After API changes in your self-hosted setup: export OpenAPI and regenerate SDKs (`pnpm openapi:export`, `pnpm sdk:codegen`).',
    copyCode: 'Copy',
    copiedCode: 'Copied',
    serviceCredentials: {
      heading: 'Set up service access',
      body: 'Scripts and integrations use a service API key. The key is bound to a user and can carry document permissions.',
      steps: [
        'Set `DOCUVATE_SERVICE_API_KEYS` in `.env` as a JSON array (keyId, secret, tenantUserId, claims).',
        'Call the API at `https://your-host/v1`.',
        'Send the secret as `Authorization: Bearer <secret>` or `X-Docuvate-Api-Key`.',
      ],
    },
    node: {
      id: 'node-sdk',
      heading: 'Node.js and TypeScript',
      preview: true,
      previewNote: '',
      installHeading: 'Install Node.js SDK',
      installBody: 'Install `@docuvate/sdk` from the public Git repository:',
      installSnippet: SDK_NODE_INSTALL_PNPM,
      installSnippetLanguage: 'typescript',
      auth: '`DocuvateClient` with `baseUrl` and `apiKey` (service API key). Configure keys in the Service access section on this page.',
      examples: [
        {
          title: 'Search documents',
          language: 'typescript',
          code: [
            "import { DocuvateClient } from '@docuvate/sdk';",
            '',
            'const client = new DocuvateClient({',
            "  baseUrl: 'https://your-host/v1',",
            '  apiKey: process.env.DOCUVATE_API_KEY,',
            '});',
            '',
            'const { data, error } = await client.api.listDocuments({',
            "  query: { q: 'lease agreement', status: 'ready' },",
            '});',
            'if (error) throw error;',
            '',
            'for (const doc of data.items) {',
            '  console.log(doc.title, doc.documentDate);',
            '}',
          ].join('\n'),
        },
        {
          title: 'Create a label',
          language: 'typescript',
          code: "await client.api.createTag({ body: { name: 'Inbox' } });",
        },
      ],
    },
    flutter: {
      id: 'flutter-sdk',
      heading: 'Flutter',
      preview: true,
      previewNote: '',
      installHeading: 'Install Flutter SDK',
      installBody: 'Add the Git dependency in `pubspec.yaml` and run `flutter pub get`:',
      installSnippet: SDK_FLUTTER_PUBSPEC,
      installSnippetLanguage: 'yaml',
      auth: '`DocuvateClientConfig` with `baseUrl` and `apiKey` for headless access.',
      examples: [
        {
          title: 'Upload a document',
          language: 'dart',
          code: [
            'final client = DocuvateClient(',
            '  DocuvateClientConfig(',
            "    baseUrl: 'https://your-host/v1',",
            '    apiKey: apiKey,',
            '  ),',
            ');',
            'await client.documents.createDocument(/* MultipartFile */);',
          ].join('\n'),
        },
        {
          title: 'List labels',
          language: 'dart',
          code: 'final tags = await client.taxonomy.listTags();\nprint(tags.data?.items);',
        },
      ],
    },
  },
};
