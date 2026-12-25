// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { CloudGuides } from './types';

/** Docs for people who use Docuvate Cloud. Nothing about servers, models or code belongs here. */
export const cloudGuidesEn: CloudGuides = {
  gettingStarted: {
    meta: {
      title: 'First steps | Docuvate documentation',
      description: 'From the invitation to your first reviewed values in Docuvate Cloud.',
    },
    title: 'First steps',
    lead: 'From the invitation to your first reviewed values. All you need is a browser and a few documents.',
    sections: [
      {
        id: 'access',
        heading: 'Get access',
        paragraphs: [
          'Docuvate Cloud is in closed beta. Join the [waitlist](/#beta). When a place is free, you get an invitation by email.',
          'The link in the invitation opens the account setup. Choose a password and sign in at app.docuvate.de.',
        ],
      },
      {
        id: 'start',
        heading: 'Start in four steps',
        paragraphs: [
          'The app is in German for now, so these pages use the German names you see on screen.',
        ],
        steps: [
          {
            title: 'Set up your archive',
            body: 'On the first start, Docuvate asks “Wessen Dokumente sind das?” (whose documents are these). Choose what fits, and Docuvate creates schemas, folders and labels for you. To pick them yourself, use the [marketplace](/marktplatz).',
          },
          {
            title: 'Import documents',
            body: 'Click **Importieren** and drop your files. Five to ten typical documents are enough to begin with.',
          },
          {
            title: 'Work through the tasks',
            body: 'What Docuvate is not sure of appears under **Aufgaben** (tasks). There are more questions at the start. Every answer gives Docuvate one more example.',
          },
          {
            title: 'See the overview',
            body: 'The **Übersicht** (overview) then shows payments and contract terms on a timeline.',
          },
        ],
      },
      {
        id: 'menu',
        heading: 'Where to find what',
        paragraphs: [
          'The menu is on the left. At the top is what you need every day. Below it, you set up what should run on its own.',
        ],
        bullets: [
          '**Übersicht (overview):** [timeline](/docs/cases), open tasks and the next dates.',
          '**Dokumente (documents):** your [archive](/docs/organizing) as a list, folders, [data](/docs/data) or [calendar](/docs/deadlines).',
          '**Aufgaben (tasks):** everything you [need to decide](/docs/tasks).',
          '**Automationen and Agenten:** [work Docuvate does for you](/docs/automations).',
          '**Struktur (structure):** schemas, labels, connectors and the marketplace.',
        ],
        callout: {
          variant: 'info',
          text: 'The mascot at the bottom right explains every page and starts a tour. `Ctrl K` searches from anywhere, `Cmd K` on a Mac.',
        },
      },
    ],
  },
  concepts: {
    meta: {
      title: 'Basic terms | Docuvate documentation',
      description: 'Documents, schemas, labels, tasks and versions in plain words.',
    },
    title: 'Basic terms',
    lead: 'Docuvate turns documents into reviewed data. These are the terms you will meet.',
    sections: [
      {
        id: 'document',
        heading: 'Document',
        paragraphs: [
          'A file you import: a PDF, photo, scan, Office file or email. Docuvate reads its text so that you can search for it. The original stays unchanged.',
        ],
      },
      {
        id: 'schema',
        heading: 'Schema and fields',
        paragraphs: [
          'A schema describes which details a kind of document contains. The invoice schema, for example, has fields for the invoice number, amount and due date. Docuvate looks for exactly these details.',
          'Ready-made schemas are in the [marketplace](/marktplatz). To create your own, start empty or let Docuvate suggest fields from sample documents.',
        ],
      },
      {
        id: 'label',
        heading: 'Label',
        paragraphs: [
          'A label is a tag such as “invoice” or “insurance”. A document can have several. Labels can also decide which schema applies: everything labeled “invoice” is then read as an invoice.',
          'Describe in a few words what a label stands for. This helps Docuvate suggest it where it fits.',
        ],
      },
      {
        id: 'folder',
        heading: 'Folder',
        paragraphs: [
          'Folders are your filing, as on your computer. They do not affect how values are read.',
        ],
      },
      {
        id: 'state',
        heading: 'Suggested, confirmed, published',
        paragraphs: ['Every value has a state, so you can see what you can rely on.'],
        bullets: [
          '**Suggested:** Docuvate has read the value. Uncertain suggestions become tasks.',
          '**Confirmed:** you have checked or corrected the value. If Docuvate reads the document again, your value stays.',
          '**Published:** you have fixed the state of a document. This version no longer changes. Later changes make a new one.',
        ],
      },
      {
        id: 'confidence',
        heading: 'Certain or uncertain',
        paragraphs: [
          'For every value, Docuvate estimates how sure it is. If that is not enough, it becomes a task. Docuvate also asks when a required detail is missing. It does not simply guess.',
        ],
      },
      {
        id: 'connector',
        heading: 'Connector',
        paragraphs: [
          'A connection to a mailbox, storage or scanner from which new documents arrive on their own. More under [importing documents](/docs/importing#connect).',
        ],
      },
    ],
  },
  motivation: {
    meta: {
      title: 'Why Docuvate | Docuvate documentation',
      description:
        'Why Docuvate exists: documents should yield reliable data, and people keep the last word.',
    },
    title: 'Why Docuvate',
    lead: 'Almost every decision in a small business or household depends on documents. Docuvate turns them into data you can check and use.',
    sections: [
      {
        id: 'problem',
        heading: 'The problem',
        paragraphs: [
          'Invoices, contracts, statements and notices arrive as PDFs, scans or mail attachments. The information is there but not usable: anyone who wants to know which contracts renew next month or what goes out this quarter types it up or searches.',
          'An archive helps you find things again. It does not tell you which amount is due when.',
        ],
      },
      {
        id: 'principles',
        heading: 'Our principles',
        paragraphs: [],
        bullets: [
          '**Evidence, not claims:** every value should point to its place in the original. How far we are is under [status and outlook](/docs/outlook#limits).',
          '**You have the last word:** what you correct takes precedence. Docuvate shows you uncertain values instead of simply accepting them.',
          '**Honest uncertainty:** better to report a gap than to guess wrong.',
          '**Your documents stay here:** Docuvate Cloud reads them on servers in Germany. Content does not go to outside AI services.',
          '**No lock-in:** you download your data as CSV. You can also [run Docuvate yourself](/docs/self-hosting).',
        ],
      },
      {
        id: 'direction',
        heading: 'Where it is going',
        paragraphs: [
          'We measure ourselves by how many documents per minute of your time become reliable data. The deadline calendar already exists. More applications are to follow, such as a cash-flow forecast or a utility-cost check.',
        ],
      },
    ],
  },
  importing: {
    meta: {
      title: 'Import documents | Docuvate documentation',
      description: 'Upload files and connect mailboxes, storage or scanners to Docuvate.',
    },
    title: 'Import documents',
    lead: 'Upload files yourself or connect sources from which new documents arrive on their own.',
    sections: [
      {
        id: 'upload',
        heading: 'Upload files',
        paragraphs: [
          'Click **Importieren**, drop your files and choose a folder if you like. Docuvate reads them in the background while you carry on.',
          'There is a shortcut, too: drop files anywhere on the window. If a folder is open, they go there.',
        ],
        bullets: [
          '**PDF and images:** PDF, JPEG, PNG, TIFF, WebP, GIF',
          '**Office:** Word, Excel, PowerPoint and OpenDocument',
          '**Text and email:** TXT, Markdown, CSV, RTF, HTML, EML and MSG',
          'A file can be up to 25 MB.',
        ],
        callout: {
          variant: 'info',
          text: 'Docuvate cannot read password-protected PDFs. Save them without protection first.',
        },
      },
      {
        id: 'connect',
        heading: 'Connect sources',
        paragraphs: ['You create connections under **Struktur → Konnektoren**.'],
        bullets: [
          '**Gmail:** with your Gmail address and an app password, which you create in your Google account.',
          '**Other mailboxes:** over IMAP, for example iCloud, GMX or your provider. With two-factor sign-in you usually need an app password.',
          '**Microsoft Outlook:** by signing in with Microsoft.',
          '**Scanners and storage:** over SFTP or S3-compatible storage. Whoever looks after your network has the credentials.',
          '**Paperless-ngx:** brings over an existing archive. Read the [moving guide](/docs/moving-from-paperless) first; it is a little more technical.',
        ],
        callout: {
          variant: 'info',
          text: 'From mailboxes, Docuvate only fetches attachments of new mail from the day you connect. It changes nothing in your mailbox. If a source says “Noch nicht eingerichtet” (not set up yet), write to hello@docuvate.de.',
        },
      },
      {
        id: 'problems',
        heading: 'If a document fails',
        paragraphs: [
          'Files that cannot be read appear under **Aufgaben** (tasks). Choose **Noch einmal versuchen** (try again). If it still fails, check whether the file is protected or damaged.',
        ],
      },
    ],
  },
  organizing: {
    meta: {
      title: 'Organize and find | Docuvate documentation',
      description: 'Folders, labels, search, duplicates and deleting in Docuvate.',
    },
    title: 'Organize and find',
    lead: 'Your archive is under “Dokumente”. Organize as much or as little as you like: search finds documents without folders too.',
    sections: [
      {
        id: 'search',
        heading: 'Search',
        paragraphs: [
          '`Ctrl K` searches text, values and labels. Docuvate also finds documents that match in meaning.',
        ],
      },
      {
        id: 'folders',
        heading: 'Folders and labels',
        paragraphs: [
          'Tick documents in the list to move or label them together. In the folder view, simply drag documents into a folder. Ready-made label sets are in the [marketplace](/marktplatz/labels).',
          'If Docuvate does not know what kind of document it has, it asks under **Aufgaben** (tasks). It learns from your answers.',
        ],
      },
      {
        id: 'duplicates',
        heading: 'Duplicates',
        paragraphs: [
          'If Docuvate finds identical or nearly identical documents, it asks under **Aufgaben**: “Ist das dasselbe Dokument?” (is this the same document). If you keep only the newest, older copies are archived. Nothing is deleted.',
        ],
      },
      {
        id: 'delete',
        heading: 'Delete',
        paragraphs: [],
        callout: {
          variant: 'warning',
          text: 'Docuvate asks before it deletes anything. There is no trash. After deleting, you have only a few seconds for **Rückgängig** (undo); then the document is gone for good.',
        },
      },
    ],
  },
  reviewing: {
    meta: {
      title: 'Work through tasks | Docuvate documentation',
      description: 'Answer Docuvate’s questions: confirm, change and publish values.',
    },
    title: 'Work through tasks',
    lead: 'You do not have to look at what Docuvate reads with certainty. Everything else becomes a task you answer with one click.',
    sections: [
      {
        id: 'questions',
        heading: 'What Docuvate asks',
        paragraphs: [],
        bullets: [
          '**Is this value correct?** Docuvate found something but is not sure.',
          '**Where is this detail?** The schema asks for it, and Docuvate did not find it.',
          '**What kind of document is this?** Docuvate did not recognize a suitable schema.',
          '**Is this the same document?** The content matches one you already have.',
          'Questions from your [automations](/docs/automations) and results from agents appear here too.',
        ],
      },
      {
        id: 'decide',
        heading: 'Answer',
        paragraphs: [
          'The document is right next to the question. The keyboard is the fastest way:',
        ],
        bullets: [
          '`Enter`: yes, correct',
          '`E`: change',
          '`N`: the document does not contain it',
          '`S`: skip',
          'Arrow keys: previous or next task',
        ],
        callout: {
          variant: 'warning',
          text: 'Compare amounts and deadlines with the original, even when Docuvate is sure. The errors we know of are under [status and outlook](/docs/outlook#limits).',
        },
      },
      {
        id: 'keep',
        heading: 'What happens to your corrections',
        paragraphs: [
          'Confirmed and corrected values stay, even if Docuvate reads a document again. Docuvate uses them as examples for similar documents in your workspace.',
          'The only exception is a repeated [sync with Paperless-ngx](/docs/moving-from-paperless#sync).',
        ],
      },
      {
        id: 'publish',
        heading: 'Publish',
        paragraphs: [
          '**Veröffentlichen** (publish) keeps a version of a document, for example for your taxes. Later corrections do not change it. Published does not mean public: the data stays in your workspace.',
        ],
      },
    ],
  },
  deadlines: {
    meta: {
      title: 'Deadlines and reminders | Docuvate documentation',
      description: 'Deadline calendar, email reminders and a feed for your own calendar.',
    },
    title: 'Deadlines and reminders',
    lead: 'Docuvate collects due dates, notice periods and other dates from your documents in one calendar.',
    sections: [
      {
        id: 'calendar',
        heading: 'Which dates appear',
        paragraphs: [
          'The calendar (**Kalender**) is a view under **Dokumente**. It shows date fields that have a role in the schema, such as “Fälligkeit” (due) or “Kündbar bis” (cancel by). Ready-made schemas from the marketplace come with these roles.',
          'Unconfirmed dates are shown too, marked “unsicher” (uncertain).',
        ],
        callout: {
          variant: 'warning',
          text: 'Do not rely on Docuvate alone for important deadlines. Check the date in the original and confirm it.',
        },
      },
      {
        id: 'remind',
        heading: 'Get reminders by email',
        paragraphs: [
          'Turn on **Per E-Mail erinnern** in the calendar. How early they arrive depends on the role:',
        ],
        bullets: [
          'Appointment: 1 day before',
          'Due date and deadline: 3 days before',
          'Cancel by and valid until: 14 days before',
          'End of term: 30 days before',
        ],
      },
      {
        id: 'subscribe',
        heading: 'See them in your own calendar',
        paragraphs: [
          'In the calendar, open **Weitere Aktionen → Im eigenen Kalender abonnieren**. This creates a private link for Google Calendar, Outlook or Apple Calendar. It is shown only once.',
        ],
        callout: {
          variant: 'info',
          text: 'Anyone with the link sees titles, dates and amounts, but no files. You can revoke it at any time.',
        },
      },
    ],
  },
  cases: {
    meta: {
      title: 'Cases and timeline | Docuvate documentation',
      description:
        'See the offer, measurement, acceptance and invoices of one order in a single line, with the next deadline and the invoice total.',
    },
    title: 'Cases and timeline',
    lead: 'What belongs together is shown together: Docuvate links documents with the same order or contract number and shows them on the timeline of the overview.',
    sections: [
      {
        id: 'order',
        heading: 'Follow a whole order',
        paragraphs: [
          'A building project brings an offer, a measurement sheet, an acceptance protocol, a notice of defects and several invoices. If they carry the same order number, Docuvate turns them into one case (**Vorgang**): a bar from the first document to the last date.',
          'Click the bar to see all documents in order.',
        ],
        shot: {
          name: 'cases',
          height: 503,
          phoneHeight: 815,
          caption:
            'Four building projects of an invented firm; the app is in German. The roof at Lindenweg is open: its invoices are €1,250 above the offer, and defects have to be fixed by 15 January.',
          alt: 'Docuvate timeline with four orders as bars. Below order AU-2026-118: offer, measurement, two part invoices, acceptance and final invoice with date and amount.',
        },
        bullets: [
          '**Next deadline:** shown right at the bar, for example “Mängel beseitigen bis 15.01.” (fix defects by), whichever document it comes from.',
          '**Invoice total:** part and final invoices are added up. The offer is listed with its amount but not counted. This way you see whether an order costs more than offered.',
          '**Many orders:** the four with the next deadlines are at the top. The other deadlines are counted per month.',
        ],
      },
      {
        id: 'contracts',
        heading: 'Contracts with amendments',
        paragraphs: [
          'A contract, its amendments and letters with the same contract number are a single bar. If a newer amendment names a different end or notice date, the newer date counts.',
        ],
      },
      {
        id: 'set-up',
        heading: 'How to set it up',
        paragraphs: [],
        steps: [
          {
            title: 'Adopt the templates',
            body: 'The [marketplace](/marktplatz) has schemas for offers, measurement sheets, acceptance protocols and notices of defects under **Handwerk und Bau** (trades and construction). The schemas for incoming, outgoing and tradesperson invoices go with them.',
          },
          {
            title: 'Assign the schemas',
            body: 'After adopting a schema, choose the labels it applies to, for example “Abnahme” for the acceptance protocol.',
          },
          {
            title: 'Import documents',
            body: 'Docuvate looks for the number in every document. If it finds none, enter it yourself in the field **Auftrag oder Projekt** (order or project).',
          },
        ],
        callout: {
          variant: 'info',
          text: 'Have you been using a schema for a while? Docuvate then offers you the new version from the marketplace there. Afterwards, analyse documents that were already read again, or add the number by hand.',
        },
      },
      {
        id: 'own-schemas',
        heading: 'Connect your own schemas',
        paragraphs: [
          'In the schema, give the text field with the number the role **Vorgang** (case). Documents of different schemas find each other if the number is in the same field everywhere. Spaces and upper or lower case do not matter.',
          'This is not only for construction: grant notices can be linked by their file number, job applications by the reference number of the position.',
        ],
      },
    ],
  },
  data: {
    meta: {
      title: 'Use your data | Docuvate documentation',
      description: 'See the values read as a table and download them as CSV.',
    },
    title: 'Use your data',
    lead: 'Every schema is also a table: one row per document, one column per field.',
    sections: [
      {
        id: 'views',
        heading: 'Values as a table',
        paragraphs: [
          'The table is a view under **Dokumente → Daten**. Choose a schema and then the state:',
        ],
        bullets: [
          '**Aktuell (current):** everything there is now, including unconfirmed values. **Nur bestätigte** hides those.',
          '**Veröffentlicht (published):** fixed states that no longer change. Use these for reports and for passing data on.',
          'Docuvate only adds up amounts within one currency.',
        ],
      },
      {
        id: 'csv',
        heading: 'Download as CSV',
        paragraphs: [
          '**Export** downloads the table as CSV, for example for Excel or your accountant.',
        ],
      },
      {
        id: 'assistants',
        heading: 'AI assistants and your own programs',
        paragraphs: [
          'You connect AI assistants as [agents](/docs/automations#agents). For your own programs, there are access tokens under **Einstellungen → API und KI-Assistenten**. This is more technical and described under [access tokens and MCP](/docs/service-api-keys).',
        ],
        callout: {
          variant: 'warning',
          text: 'What an assistant reads is also processed by its provider. Give each one only the rights it needs, and remove those you no longer use.',
        },
      },
    ],
  },
  automations: {
    meta: {
      title: 'Automations and agents | Docuvate documentation',
      description: 'Hand over recurring work: ready-made automations, your own and AI assistants.',
    },
    title: 'Automations and agents',
    lead: 'An automation waits for an event, does something and asks you when it needs a decision.',
    sections: [
      {
        id: 'adopt',
        heading: 'Adopt a ready-made automation',
        paragraphs: [
          'The [marketplace](/marktplatz/automationen) has ready-made automations, for example for notice periods or high amounts.',
        ],
        steps: [
          {
            title: 'Pick one',
            body: 'Open **Struktur → Marktplatz → Automationen** and choose **Übernehmen** (adopt).',
          },
          {
            title: 'Set the values',
            body: 'Decide, for example, from which amount Docuvate should ask you.',
          },
          {
            title: 'Turn it on',
            body: 'From then on it applies to new documents. **Auf vorhandene Dokumente anwenden** catches up on older ones.',
          },
        ],
      },
      {
        id: 'build',
        heading: 'Build your own',
        paragraphs: [
          'Under **Automationen → Neue Automation**, you decide when it starts and what happens then. A change to the steps is a draft first and only applies once you accept it.',
        ],
        bullets: [
          '**When:** a document has been read, all values are settled or a date comes near.',
          '**Then:** file it, add a label, send an email, hand it to a connector or give an agent an order.',
          '**Question:** Docuvate creates a task with your own answers.',
        ],
      },
      {
        id: 'agents',
        heading: 'Connect agents',
        paragraphs: [
          'An agent is a program of your own, such as an AI assistant on your computer. It collects orders from Docuvate. Under **Agenten → Agent verbinden**, you decide what it may see and do:',
        ],
        bullets: [
          '**Nur lesen (read only):** searches and answers questions.',
          '**Vorschlagen (suggest):** results wait under “Aufgaben” until you accept them.',
          '**Selbst ablegen (file on its own):** may also move documents and add labels.',
          'You can limit access to one folder or one label.',
        ],
        callout: {
          variant: 'info',
          text: 'Confirming values, deleting and publishing stays with you. The setup needs some technical knowledge and is described under [access tokens and MCP](/docs/service-api-keys#agents).',
        },
      },
    ],
  },
  account: {
    meta: {
      title: 'Account and privacy | Docuvate documentation',
      description: 'Protect your sign-in, and where your documents are kept in Docuvate Cloud.',
    },
    title: 'Account and privacy',
    lead: 'How to protect your sign-in, and what happens to your documents.',
    sections: [
      {
        id: 'sign-in',
        heading: 'Protect your sign-in',
        paragraphs: ['You find all of this under **Einstellungen → Konto und Sicherheit**.'],
        bullets: [
          '**Two-factor sign-in:** Docuvate also asks for a code from your authenticator app. Keep the recovery codes you see during setup in a safe place.',
          '**Passkey:** sign in without a password, for example with your fingerprint.',
          '**Forgotten password:** the sign-in page sends you a link by email. It is valid for one hour.',
        ],
      },
      {
        id: 'location',
        heading: 'Where your documents are',
        paragraphs: [],
        bullets: [
          'On servers in Germany. Docuvate also reads them there.',
          'Content does not go to outside AI services, unless you connect an assistant yourself.',
          'Your workspace is separated from all others.',
          'Database and files are backed up every night; backups are kept for 14 days.',
        ],
        callout: {
          variant: 'info',
          text: 'More on this, including what is still missing, is under [trust](/vertrauen) and in the [privacy policy](/datenschutz).',
        },
      },
      {
        id: 'leave',
        heading: 'Help, contract and leaving',
        paragraphs: [
          'Write to hello@docuvate.de if you need help, need a data processing agreement or want your account deleted. You cannot delete an account in the app yet.',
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
          'Read details according to your own schema and get unclear ones as tasks',
          'Deadlines as a calendar, with email reminders',
          'Follow documents that belong together [as a case](/docs/cases), such as a whole building order',
          'Data as a table and CSV',
          'Automations from the marketplace or built by you',
          'Your own AI assistants as agents, with your approval',
        ],
      },
      {
        id: 'limits',
        heading: 'Known limits',
        paragraphs: ['As of 22 December 2026.'],
        bullets: [
          '**Amounts:** without a thousands separator the first digit can be lost, for example 644,76 instead of 1644,76. Check amounts before you confirm them.',
          '**Place in the original:** Docuvate marks a value in the document. If the same value appears more than once, the mark can be in the wrong place.',
          '**E-invoices:** Docuvate reads ZUGFeRD from version 2 on, Factur-X and XRechnung. For ZUGFeRD 1.0 only the visible page counts. Invoices uploaded earlier need a new analysis. Docuvate cannot issue e-invoices.',
          '**More questions at the start:** Docuvate needs some confirmed examples before it suggests labels and reads values with certainty.',
          '**Downloading originals:** you can do this in the open document, one file at a time. You get your data as CSV. If you need all your files, write to us.',
        ],
      },
      {
        id: 'work',
        heading: 'What we are working on',
        paragraphs: ['Without dates, because the order may change.'],
        bullets: [
          '**Agents by Docuvate:** today you connect your own. In future, Docuvate itself is to prepare tasks, such as a cancellation letter. Anything that leaves Docuvate always needs your approval.',
          '**The place in the original for every value:** page and position are stored so that the mark is always right.',
        ],
        callout: {
          variant: 'info',
          text: 'Is something missing or wrong here? Write to hello@docuvate.de.',
        },
      },
    ],
  },
};
