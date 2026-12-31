// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { SDK_FLUTTER_PUBSPEC, SDK_NODE_INSTALL_PNPM } from '../lib/sdkInstallSnippets.ts';
import type { SiteContent } from './types';

export const enContent: SiteContent = {
  nav: {
    docs: 'Documentation',
    api: 'API',
    sdks: 'SDKs',
    comparisons: 'Comparisons',
    marketplace: 'Marketplace',
    features: 'Features',
    compare: 'Comparison',
    trust: 'Trust',
  },
  footer: {
    tagline: 'Contracts, invoices and deadlines in view.',
    product: 'Product',
    developers: 'Developers',
    assistants: 'For AI',
    legal: 'Legal',
    privacy: 'Privacy',
    imprint: 'Imprint',
    license: 'License',
    github: 'GitHub',
    contactEmail: 'hello@docuvate.de',
    copyrightLine: '© 2026 Docuvate',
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
        'Waitlist: if you join the waitlist on docuvate.de, we process your email address and your optional details (name, company, personal or business use, approximate document volume, free text about your documents), the language, the referring website and the times of your consent and confirmation. The purpose is to tell you when paid plans can be booked and to gauge demand. The legal basis is your consent (Art. 6(1)(a) GDPR), which you give through the confirmation link (double opt-in) and can withdraw at any time through the link in the email or by writing to us. We delete unconfirmed sign-ups after 30 days and confirmed ones when you leave the list, at the latest 12 months after paid plans start. The data is stored on the Docuvate Cloud servers (see below). We copy the name, email address, company and rough number of documents of confirmed entries to our customer management system (Twenty), which we run ourselves on a server in Frankfurt am Main. We do not send you advertising.',
        'Docuvate Cloud, account: for your account we process your name, email address, password (only as a hash), passkeys or second factor, your role in the workspace and your sign-in sessions with IP address and browser. The legal basis is the contract with you (Art. 6(1)(b) GDPR). We record when you agreed to which terms so that we can prove it (Art. 6(1)(f) GDPR).',
        'Docuvate Cloud, documents: we store your documents, the text and values read from them, your corrections and the credentials of connected services, the latter encrypted. Recognition runs on our servers. Documents are not sent to external AI services unless you connect an AI assistant to Docuvate yourself. The legal basis is the contract. If you process other people’s data for your company, you are the controller and we process it on your behalf (https://docuvate.de/en/auftragsverarbeitung).',
        'Hosting and email: Docuvate Cloud runs in data centres in Germany at Hetzner Online GmbH, Industriestr. 25, 91710 Gunzenhausen. Emails such as confirmations, invitations and reminders are sent through a mail server (mailcow) that we run ourselves. We have a data processing agreement with Hetzner.',
        'Logs in the cloud: we keep a log of security-relevant actions (who, what, when, IP address) for 400 days to detect and clear up misuse (Art. 6(1)(f) GDPR). Technical server logs are overwritten continuously.',
        'Retention in the cloud: your data stays until you delete it or your account. It disappears from the encrypted backups after 45 days at the latest. We keep invoices for as long as tax law requires.',
        'Cookies in the app: app.docuvate.de only sets strictly necessary cookies for signing in (Section 25(2) TDDDG). How often which pages of the app are opened is counted without cookies, see “Statistics”.',
        'You can ask for access, rectification, erasure, restriction and transfer of your data, and object to processing based on legitimate interest. You can download a copy of your data in the settings yourself and delete your account there. You can also complain to a supervisory authority; ours is the Hessian Commissioner for Data Protection and Freedom of Information.',
        'Connected services: if you connect a mailbox (Gmail, Microsoft Outlook, IMAP) or a storage service, Docuvate only fetches attachments and files on your behalf and changes nothing there. Signing in with Google or Microsoft is additionally subject to their privacy policies. You can disconnect at any time.',
        'Marketplace: the marketplace pages load the current entries from app.docuvate.de, our server in Germany. For technical reasons this transmits your IP address; no cookies are set.',
        'Local storage: we only store your language (`docuvate-site-locale`) and theme (`docuvate-site-theme`) choices in localStorage so settings persist on your next visit.',
        'Requests and feedback: when you write to us by email or through “Help & feedback” on docuvate.de, we process your details to answer you in our ticket system (Zammad), which we run ourselves on a server in Frankfurt am Main. The legal basis is our contract with you or our legitimate interest in answering requests (Art. 6(1)(b) and (f) GDPR). We delete them at the latest three years after the end of the year in which the request was closed.',
        'Statistics: on docuvate.de and in Docuvate Cloud we count page views and single steps, for example whether someone opens the waitlist or creates an account, with Swetrix, which we run ourselves, without cookies and without storing anything in your browser. Recorded are the page and the referring page, campaign details in the address, browser, operating system, device type, language, approximate location (down to the city) and load times. From the app we only record which kind of page is opened, never names, identifiers or contents of your documents, nor which account opens it. Your IP address is only processed briefly to group views into a visit and is not stored. The data is held on our server in Frankfurt am Main. The legal basis is our legitimate interest in improving the offer (Art. 6(1)(f) GDPR). The server in Frankfurt that runs the statistics, the ticket system and the customer management is provided by (provider to be added). If your browser sends “Do Not Track”, nothing is recorded. This website sets no cookies.',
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
      title: 'Docuvate: contracts, invoices and deadlines in view',
      description:
        'Document management that reads your contracts and invoices, asks when it is unsure and shows what is due when. Servers in Germany, free to start.',
    },
    hero: {
      badge: 'Free to start',
      titleLine1: 'Notice period?',
      titleAccent: 'Already found.',
      lead: 'Give Docuvate your contracts and invoices. It picks out what matters, asks when in doubt and shows you what is coming up and when.',
      primaryCta: 'Start for free',
      secondaryCta: 'How it works',
      signIn: 'Already registered? Sign in',
      facts: ['Servers in Germany', 'Separate from other customers', 'You have the last word'],
    },
    demo: {
      label: 'Try it yourself',
      field: 'Cancel by',
      question: 'Is “Cancel by” correct?',
      reason: 'Docuvate found the date in the contract but would like to be sure.',
      yes: 'Yes, correct',
      change: 'Change',
      save: 'Save',
      doneTitle: 'It is in the calendar',
      remind: 'If you like, Docuvate reminds you by email on {date}.',
      corrected: 'Your date counts. Docuvate will not change it again.',
      cta: 'Try it with your contracts',
      again: 'Start over',
      paper: {
        from: 'Stadtwerke Musterstadt GmbH',
        address: 'Am Wasserturm 4, 12345 Musterstadt',
        title: 'Electricity contract',
        rows: [
          ['Contract no.', 'SV-20418', 'Contract number'],
          ['End of contract', '30 June 2027', 'End of term'],
          ['Monthly price', 'EUR 58.40', 'Amount'],
        ],
        clauseTitle: 'Term and cancellation',
        before: 'The contract renews unless it is cancelled in time.',
        clause: 'Cancellation possible until 31 March 2027.',
      },
      found: {
        sender: 'Contract partner',
        schema: ['Schema', 'Contract'],
        tag: ['Label', 'Electricity'],
      },
    },
    timeline: {
      heading: 'What is coming your way?',
      lead: 'Which contract is still running? Which invoice is due in January? When is the last day to cancel? One look is enough.',
      caption: 'The overview in Docuvate, with sample data. The app is in German for now.',
      alt: 'Overview in Docuvate: a timeline with invoices, two contracts and the last day to cancel, with upcoming dates below.',
    },
    trades: {
      kicker: 'For trades and construction',
      heading: 'One order. One line.',
      lead: 'Offer, measurement, part invoices, acceptance, final invoice: Docuvate puts together what carries the same order number. You see the next deadline and whether the invoices still match the offer.',
      caption:
        'Four building projects of an invented firm; the app is in German. The roof at Lindenweg is open: its invoices are €1,250 above the offer, and defects have to be fixed by 15 January.',
      alt: 'Docuvate timeline with four orders as bars. Below order AU-2026-118: offer, measurement, two part invoices, acceptance and final invoice with date and amount.',
      cta: 'How to follow an order',
    },
    flow: {
      kicker: 'How it works',
      heading: 'Invoice in, quick check, deadline in view',
      lead: 'One invoice as an example. All you need is a browser, there is nothing to install.',
      steps: [
        {
          title: 'Arrives on its own',
          body: 'Connect your mailbox or scanner, and new invoices land in Docuvate by themselves. Single files can be dropped into the window.',
        },
        {
          title: 'Quick check',
          body: 'Docuvate picks out the sender, amount and deadlines. If something is unclear, it asks you. What you correct stays.',
        },
        {
          title: 'Deadline in view',
          body: 'Due dates and last days to cancel are in the calendar. If you like, you get an email beforehand.',
        },
      ],
      example: {
        from: 'Example Electrical Ltd',
        title: 'Invoice 2026-0412',
        rows: [
          ['Light bulbs', '€70.76'],
          ['VAT 19%', '€13.44'],
        ],
        amount: ['Amount', '€84.20'],
        due: ['Due on', '8 Jan 2027'],
        source: 'From your mailbox',
        ask: 'Is this right?',
        confirmed: 'Confirmed',
        month: 'January 2027',
        remind: 'Reminder by email',
      },
    },
    compare: {
      kicker: 'For small firms',
      heading: 'Is DocuWare too big for you?',
      lead: 'Docuvate reads invoices and contracts and shows what is due when. It does not have approvals in several steps yet, and DATEV is planned for Pro. The comparison shows both sides.',
      cta: 'See the comparison',
    },
    principles: {
      kicker: 'Why Docuvate',
      heading: 'Better to ask once than to guess wrong',
      lead: 'All recognition misreads sometimes. Docuvate tells you when it is unsure and leaves the decision to you.',
      caption: 'A sample contract in the app. A similar contract had been confirmed before.',
      alt: 'Docuvate shows an electricity contract. Provider, number, end of term, last day to cancel and price are outlined in the original and listed as values on the right.',
      cards: [
        {
          icon: 'shield',
          title: 'What you confirm stays',
          body: 'Checked values are settled, even if Docuvate reads the document again later.',
        },
        {
          icon: 'evidence',
          title: 'The original is right there',
          body: 'Values are outlined in the document, so you can check them quickly without leafing through pages.',
        },
        {
          icon: 'schema',
          title: 'Fits your paperwork',
          body: 'Templates for invoices and contracts are ready. Add whatever else you need.',
        },
      ],
    },
    integrations: {
      kicker: 'Connections',
      heading: 'New invoices arrive on their own',
      lead: 'Connect your mailbox or scanner once. After that, Docuvate collects new documents itself.',
      items: [
        {
          id: 'gmail',
          name: 'Gmail',
          description: 'Attachments from one or more accounts',
        },
        {
          id: 'outlook',
          name: 'Microsoft Outlook',
          description: 'Attachments from Microsoft 365 mailboxes',
        },
        {
          id: 'imap',
          name: 'Other mailboxes',
          description: 'For example GMX or iCloud, over IMAP',
        },
        {
          id: 'sftp',
          name: 'Scanners',
          description: 'Network scanners with SFTP',
        },
        {
          id: 'amazon_s3',
          name: 'Amazon S3',
          description: 'Other S3-compatible storage too',
        },
        {
          id: 'paperless',
          name: 'Paperless-ngx',
          description: 'Bring your existing archive',
        },
        {
          id: 'home_assistant',
          name: 'Home Assistant',
          description: 'Automations when new documents arrive',
        },
      ],
    },
    vision: {
      kicker: 'Automations and assistants',
      heading: 'Docuvate takes care of what keeps coming back',
      lead: 'You decide once what should happen. When there is something to decide, Docuvate asks you.',
      cards: [
        {
          icon: 'schema',
          tag: 'New',
          title: 'Rules that keep watch for you',
          body: 'Docuvate can ask you, for example, when an invoice is over 500 euros. Use ready-made rules or build your own.',
        },
        {
          icon: 'users',
          tag: 'New',
          title: 'Your AI assistant lends a hand',
          body: 'You decide which folder it may see. What it suggests only counts once you agree.',
        },
        {
          icon: 'check',
          tag: 'Planned',
          title: 'The cancellation letter is ready',
          body: 'Docuvate writes the draft, you read it. Only what you approve is sent.',
        },
      ],
      cta: 'What works today and what does not yet',
    },
    editions: {
      kicker: 'Cloud or your own server',
      heading: 'We take care of it. Or you run it yourself.',
      lead: 'In the cloud all you need is a browser. If you prefer to run everything yourself, take the Community Edition.',
      trustCta: 'How we run and secure Docuvate Cloud',
      beta: {
        title: 'Docuvate Cloud',
        tag: 'Free to start',
        points: [
          'Nothing to install, nothing to maintain',
          'Updates and daily backups included',
          'Your documents are separate from everyone else’s',
        ],
        cta: 'Start for free',
        secondary: 'Waitlist for larger plans',
      },
      community: {
        title: 'Community Edition',
        tag: 'For tech enthusiasts',
        points: [
          'Runs on your own server, no graphics card needed',
          'With Docker Compose or Kubernetes',
          'Free for personal and internal use (Sustainable Use License)',
        ],
        cta: 'Installation guide',
        secondary: 'Source on GitHub',
      },
    },
    faq: {
      heading: 'Good to know',
      items: [
        {
          question: 'What does Docuvate Cloud cost?',
          answer:
            'Starting is free, with no end date: 15 new documents a month, upload in the browser, no connectors. Plus (200 documents, €19 a month) and Pro (1,000 documents, €79 a month) are planned. You can join the waitlist for them now.',
        },
        {
          question: 'Where are my documents kept?',
          answer: 'On a server in Germany. Your workspace is separate from everyone else’s.',
        },
        {
          question: 'What if Docuvate gets it wrong?',
          answer:
            'When Docuvate is unsure, it asks. A value can still be wrong. You change a wrong value directly, and your correction stays. So always check important deadlines in the original.',
        },
        {
          question: 'Which documents can I upload?',
          answer:
            'Anything with text, from contracts to bank statements. PDFs and photos work just as well as Office files.',
        },
        {
          question: 'Can I get my data back?',
          answer:
            'Yes. You download your values as a table (CSV). The originals are available through our API, or write to us and we will help.',
        },
      ],
    },
    beta: {
      heading: 'More than 15 documents a month?',
      body: 'Larger plans with connectors cannot be booked yet. Join the list and we will write to you when they can. You can start for free right away.',
      signInPrompt: 'No account yet?',
      signIn: 'Start for free',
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
        consentBefore: 'I want an email when larger plans can be booked. See the ',
        consentLink: 'privacy policy',
        consentAfter: '. You can leave at any time through the link in the email.',
        submit: 'Join the waitlist',
        sending: 'Sending …',
        done: 'Almost done: we sent you an email. Please confirm the link in it.',
        error: 'That did not work. Please try again later or write to hello@docuvate.de.',
        tooMany: 'Too many sign-ups from your connection. Please try again later.',
        confirmed:
          'Thank you, your sign-up is confirmed. We will get in touch when the plans can be booked.',
        removed: 'Your details have been deleted.',
        invalid: 'This link is invalid or has already been used.',
      },
    },
  },
  docs: {
    meta: {
      title: 'Docuvate documentation',
      description:
        'Understand and use Docuvate Cloud: import, review, see deadlines, use your data.',
    },
    intro: {
      heading: 'Documentation',
      lead: 'Learn how to turn documents into reviewed data with Docuvate Cloud. No prior knowledge, nothing to install.',
    },
    paths: [
      {
        kind: 'start',
        title: 'Have an account?',
        body: 'Set up your account, adopt a schema and review your first documents.',
        cta: 'First steps',
        href: '/docs/getting-started',
      },
      {
        kind: 'waitlist',
        title: 'No account yet?',
        body: 'Docuvate Cloud is free to use, with 15 new documents a month.',
        cta: 'Start for free',
        href: 'https://app.docuvate.de/',
      },
    ],
    flow: {
      heading: 'How Docuvate works',
      steps: [
        {
          title: 'Put documents in',
          body: 'Upload them or connect your mailbox. Docuvate reads the text. [Import](/docs/importing)',
        },
        {
          title: 'Answer questions',
          body: 'Docuvate looks for the details you need and asks when it is not sure. [Tasks](/docs/tasks)',
        },
        {
          title: 'Use the data',
          body: 'Deadlines are in the calendar, all values in a table. [Deadlines](/docs/deadlines) and [data](/docs/data)',
        },
      ],
    },
    topicsHeading: 'Topics',
    technicalNote:
      'Want to run Docuvate yourself or connect it? Everything technical is kept separately under [Self-hosting & developers](/docs/self-hosting).',
    pagesLabel: 'Pages in this section',
  },
  apiPage: {
    lead: 'HTTP interface for documents, labels, and folders, for automation and your own programs. Version 1 is stable. Your instance serves the same description at `GET /api/v1/openapi.json`.',
    addressLabel: 'Address',
    addressNote: 'With the domain of your instance.',
    authLabel: 'Authentication',
    authNote: 'With an [access token](/docs/service-api-keys) from the settings.',
    contractLabel: 'Description',
    contractDownload: 'Download OpenAPI document',
    contractNote: 'OpenAPI 3.1 as JSON, also for code generators.',
  },
  designPage: { open: 'Open in Storybook' },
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
      'Your instance serves the OpenAPI description at `GET /api/v1/openapi.json`, matching the [interactive API reference](/docs/api).',
    introCodegenNote:
      'After API changes in your self-hosted setup: export OpenAPI and regenerate SDKs (`pnpm openapi:export`, `pnpm sdk:codegen`).',
    serviceCredentials: {
      heading: 'Set up service access',
      body: 'Scripts and integrations use a service API key. The key is bound to a user and can carry document permissions.',
      steps: [
        'Set `DOCUVATE_SERVICE_API_KEYS` in `.env` as a JSON array (keyId, secret, tenantUserId, claims).',
        'Call the API at `https://your-host/api/v1`.',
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
      installSnippetLanguage: 'shell',
      auth: '`DocuvateClient` with `baseUrl` and `apiKey` (service API key). Configure keys in the Service access section on this page.',
      examples: [
        {
          title: 'Search documents',
          language: 'typescript',
          code: [
            "import { DocuvateClient } from '@docuvate/sdk';",
            '',
            'const client = new DocuvateClient({',
            "  baseUrl: 'https://your-host/api/v1',",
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
            "    baseUrl: 'https://your-host/api/v1',",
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
