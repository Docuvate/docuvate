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
            title: 'Adopt a schema',
            body: 'A schema tells Docuvate which values to read. Open **Einrichten → Marktplatz** (set up, marketplace) and adopt one, for example for invoices. You get your own copy to adapt.',
          },
          {
            title: 'Import documents',
            body: 'Click **Importieren** and drop your files. Five to ten typical documents are enough to begin with.',
          },
          {
            title: 'Assign a label',
            body: 'If the schema is tied to a label such as “Rechnung” (invoice), assign it yourself to the first documents. After a few examples, Docuvate suggests labels.',
          },
          {
            title: 'Review values',
            body: 'In the **Eingang** (inbox), Docuvate asks about everything it is not sure of. Confirm or correct the values. The more examples it knows, the less it asks.',
          },
        ],
      },
      {
        id: 'menu',
        heading: 'Where to find what',
        paragraphs: ['The menu is on the left: daily work on top, setup below.'],
        bullets: [
          '**Übersicht (overview):** what comes next.',
          '**Eingang (inbox):** everything you [need to decide](/docs/reviewing).',
          '**Dokumente (documents):** your [archive](/docs/organizing) with folders, labels and search.',
          '**Fristen (deadlines):** [due dates and notice periods](/docs/deadlines) as a calendar and a list.',
          '**Datenansichten (data views):** the values read, [as a table](/docs/data).',
          '**Einrichten (set up):** schemas, labels, marketplace and connectors.',
        ],
        callout: {
          variant: 'info',
          text: '`Ctrl K` searches from anywhere, `Cmd K` on a Mac. `I` opens the import.',
        },
      },
    ],
  },
  concepts: {
    meta: {
      title: 'Basic terms | Docuvate documentation',
      description: 'Documents, schemas, labels, suggestions and revisions in plain words.',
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
          '**Suggested:** Docuvate has read the value. Uncertain suggestions go to the inbox.',
          '**Confirmed:** you have checked or corrected the value. If Docuvate reads the document again, your value stays.',
          '**Published:** you have fixed the state of a document. It no longer changes; later changes make a new revision.',
        ],
      },
      {
        id: 'confidence',
        heading: 'Confidence',
        paragraphs: [
          'The percentage next to a suggestion shows how sure Docuvate is. Below the threshold, it asks you. If it finds nothing suitable, the field stays empty.',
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
        paragraphs: ['You create connections under **Einrichten → Konnektoren**.'],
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
          'Under **Dokumente**, use the filter **Fehlgeschlagen** (failed). Tick the document and choose **Neu analysieren** (analyze again). If it still fails, check whether the file is protected or damaged.',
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
          'Tick documents to move or label them together. Ready-made label sets are in the [marketplace](/marktplatz/labels).',
          'You confirm suggested labels in the inbox. Docuvate learns from this what fits your documents.',
        ],
      },
      {
        id: 'duplicates',
        heading: 'Duplicates',
        paragraphs: [
          'If Docuvate finds identical or nearly identical documents, **Duplikate** appears in the menu. You decide: keep the newest and archive the others, or “Kein Duplikat” (not a duplicate). Nothing is deleted.',
        ],
      },
      {
        id: 'delete',
        heading: 'Delete',
        paragraphs: [],
        callout: {
          variant: 'warning',
          text: 'There is no trash. After deleting, you have only a few seconds for **Rückgängig** (undo); then the document is gone for good.',
        },
      },
    ],
  },
  reviewing: {
    meta: {
      title: 'Review values | Docuvate documentation',
      description: 'Confirm, correct and publish open values in the inbox.',
    },
    title: 'Review values',
    lead: 'You do not have to look at what Docuvate reads with certainty. Everything else waits in the inbox for your decision.',
    sections: [
      {
        id: 'inbox',
        heading: 'What is in the inbox',
        paragraphs: [],
        bullets: [
          '**Unsichere Werte (uncertain values):** Docuvate found something but is not sure.',
          '**Fehlende Pflichtangaben (missing required details):** the schema asks for a detail Docuvate did not find.',
          '**Nicht klassifiziert (not classified):** the kind of document is still open.',
          '**Zur Veröffentlichung (ready to publish):** everything is reviewed and you can fix the state.',
        ],
      },
      {
        id: 'decide',
        heading: 'Decide',
        paragraphs: [
          '**Werte prüfen** shows open values one after another, next to the document. The keyboard is the fastest way:',
        ],
        bullets: [
          '`Enter` or `A`: confirm',
          '`E`: correct',
          '`X`: reject the suggestion',
          '`N`: the document does not contain it',
          '`J` and `K`: forward and back',
          '`S`: skip',
        ],
        callout: {
          variant: 'warning',
          text: 'Compare amounts and deadlines with the original, even at high confidence. The errors we know of are under [status and outlook](/docs/outlook#limits).',
        },
      },
      {
        id: 'keep',
        heading: 'What happens to your corrections',
        paragraphs: [
          'Confirmed and corrected values stay, even if you analyze a document again. Docuvate uses them as examples for similar documents in your workspace.',
          'The only exception is a repeated [sync with Paperless-ngx](/docs/moving-from-paperless#sync).',
        ],
      },
      {
        id: 'publish',
        heading: 'Publish',
        paragraphs: [
          '**Veröffentlichen** (publish) fixes the state of a document. Published does not mean public: the data stays in your workspace.',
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
          '**Fristen** shows date fields that have a role in the schema, such as “Fälligkeit” (due) or “Kündbar bis” (cancel by). If the role is missing, the page tells you.',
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
          'Turn on email reminders on the **Fristen** page. How early they arrive depends on the role:',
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
          '**Im Kalender abonnieren** creates a private link for Google Calendar, Outlook or Apple Calendar. It is shown only once.',
        ],
        callout: {
          variant: 'info',
          text: 'Anyone with the link sees titles, dates and amounts, but no files. You can revoke it at any time.',
        },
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
        heading: 'Data views',
        paragraphs: ['Under **Datenansichten**, choose a schema and then the state:'],
        bullets: [
          '**Aktuell (current):** everything there is now, including unconfirmed values. **Nur bestätigt** hides those.',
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
          'With an access token, assistants such as Claude can search your documents. You create it under **Einstellungen → API und KI-Assistenten**. The setup is more technical and described under [access tokens and MCP](/docs/service-api-keys).',
        ],
        callout: {
          variant: 'warning',
          text: 'What an assistant reads is also processed by its provider. Only hand out read-only tokens (“Nur lesen”) and revoke those you no longer need.',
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
          'Read, review and publish fields according to your own schema',
          'Deadlines as a calendar, with email reminders',
          'Data as a table and CSV',
        ],
      },
      {
        id: 'limits',
        heading: 'Known limits',
        paragraphs: ['As of 22 December 2026.'],
        bullets: [
          '**Amounts:** without a thousands separator the first digit can be lost, for example 644,76 instead of 1644,76. Check amounts before you confirm them.',
          '**Place in the original:** Docuvate marks a value in the document. If the same value appears more than once, the mark can be in the wrong place.',
          '**E-invoices:** the data embedded in ZUGFeRD and Factur-X files is not read yet, only the visible page.',
          '**More questions at the start:** Docuvate needs some confirmed examples before it suggests labels and reads values with certainty.',
          '**Downloading originals:** the app has no button for this yet. You get your data as CSV. If you need your files, write to us.',
        ],
      },
      {
        id: 'work',
        heading: 'What we are working on',
        paragraphs: ['Without dates, because the order may change.'],
        bullets: [
          '**A simpler menu:** “Eingang” (inbox) becomes “Aufgaben” (tasks). Calendar and data views move into documents; schemas, labels and connectors move under “Struktur”.',
          '**Automations:** classifying, filling gaps and finding duplicates as routines you can see and adjust. Your own routines are to follow.',
          '**Agents:** an agent prepares tasks, such as a cancellation letter. Deleting, publishing and anything that leaves Docuvate stays with you.',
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
