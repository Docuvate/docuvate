// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { APP_URL } from '../lib/appUrl';
import {
  ArrowRight,
  Check,
  Copy,
  FileCode2,
  FolderTree,
  Inbox,
  Layers,
  type LucideIcon,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppShot } from '../components/AppShot';
import { useLocale } from '../context/LocaleContext';
import { comparisonsDetailPath } from '../lib/compareData';

type ShotName = 'ask' | 'calendar' | 'search' | 'automation' | 'data';

/** Heights at a width of 1000, and of 354 on phones. */
const SHOTS: Record<ShotName, [number, number]> = {
  ask: [627, 314],
  calendar: [488, 545],
  search: [485, 381],
  automation: [594, 545],
  data: [383, 436],
};

interface Feature {
  shot: ShotName;
  title: string;
  body: string;
  points: string[];
  more: [label: string, path: string];
  caption: string;
  alt: string;
}

interface Extra {
  icon: LucideIcon;
  title: string;
  body: string;
  path: string;
}

interface Copy {
  kicker: string;
  title: string;
  lead: string;
  cta: string;
  docsCta: string;
  features: Feature[];
  extrasTitle: string;
  extrasMore: string;
  extras: Extra[];
  missingTitle: string;
  missingLead: string;
  missing: string[];
  compareCta: string;
}

const COPY: Record<'de' | 'en', Copy> = {
  de: {
    kicker: 'Funktionen',
    title: 'Was Docuvate Ihnen abnimmt',
    lead: 'Rechnungen und Verträge lesen, Fristen im Blick behalten, alles wiederfinden. Die Bilder zeigen die App mit den Unterlagen eines erfundenen Malerbetriebs.',
    cta: 'Kostenlos starten',
    docsCta: 'Zur Dokumentation',
    features: [
      {
        shot: 'ask',
        title: 'Lesen und nachfragen',
        body: 'Docuvate liest Absender, Beträge und Termine heraus. Ist es unsicher, fragt es Sie und zeigt die Stelle im Original.',
        points: [
          'Mit einem Klick bestätigen oder ändern',
          'Was Sie bestätigen, bleibt',
          'Fertige Schemas für Rechnungen, Verträge und mehr, eigene Felder kommen dazu',
        ],
        more: ['Aufgaben erledigen', '/docs/aufgaben'],
        caption: 'Docuvate ist sich beim Fälligkeitsdatum nicht sicher und fragt.',
        alt: 'Links eine Rechnung, auf der das Datum 14.01.2027 umrandet ist. Rechts die Frage „Stimmt Fällig am?“ mit den Antworten Ja, Ändern und Steht nicht drin.',
      },
      {
        shot: 'calendar',
        title: 'Fristen im Blick',
        body: 'Fälligkeiten und Kündigungstage aus Ihren Dokumenten stehen in einem Kalender. So zahlen Sie pünktlich und verpassen keine Kündigung.',
        points: [
          'Erinnerung per E-Mail, auf Wunsch',
          'Im eigenen Kalender abonnieren, zum Beispiel in Outlook oder Google',
        ],
        more: ['Fristen und Erinnerungen', '/docs/fristen'],
        caption: 'Der Kalender als Liste: Zahlungen und Kündigungstage nebeneinander.',
        alt: 'Liste mit drei Rechnungen und ihren Beträgen im Januar 2027, darunter Kündigungstage für Leasing und Haftpflicht.',
      },
      {
        shot: 'search',
        title: 'Alles wiederfinden',
        body: 'Ein Suchfeld für alles. Docuvate sucht in den Texten, in den gelesenen Werten und in den Labels.',
        points: [
          'Findet auch Dokumente, die nur dem Sinn nach passen',
          'Scans sind genauso durchsuchbar wie PDFs',
        ],
        more: ['Ordnen und finden', '/docs/ordnen'],
        caption: 'Die Suche nach „Farben“ findet den Lieferanten und eine Stelle im Mietvertrag.',
        alt: 'Suchfeld mit dem Wort Farben und zwei Treffern: Rechnung Farben Muster und Mietvertrag Lager.',
      },
      {
        shot: 'automation',
        title: 'Wiederkehrendes abgeben',
        body: 'Automationen legen Dokumente ab, schicken E-Mails oder fragen nach, bevor etwas durchrutscht.',
        points: [
          'Fertige Automationen übernehmen und nur den Betrag oder die Tage einstellen',
          'Eigene bauen, ohne zu programmieren',
        ],
        more: ['Automationen', '/docs/automationen'],
        caption: 'Bei Rechnungen über 500 € fragt Docuvate nach.',
        alt: 'Die Automation „Hohe Beträge prüfen“ mit der Grenze 500 Euro und der Frage, ob der Betrag in Ordnung ist.',
      },
      {
        shot: 'data',
        title: 'Werte weitergeben',
        body: 'Aus Ihren Rechnungen wird eine Tabelle, eine Zeile je Dokument. Sie laden sie als CSV herunter, für Excel oder Ihre Steuerberatung.',
        points: ['Summen über alle Rechnungen', 'Stände festschreiben, die sich nicht mehr ändern'],
        more: ['Daten nutzen', '/docs/daten'],
        caption: 'Drei Rechnungen als Tabelle. Das Fragezeichen zeigt, was noch offen ist.',
        alt: 'Tabelle mit Lieferant, Rechnungsnummer, Fälligkeit und Gesamtbetrag für drei Rechnungen, darunter die Summe von 2.131,00 Euro.',
      },
    ],
    extrasTitle: 'Außerdem dabei',
    extrasMore: 'Mehr dazu',
    extras: [
      {
        icon: Inbox,
        title: 'Dokumente kommen von allein',
        body: 'Aus Gmail, Outlook und anderen Postfächern, vom Netzwerkscanner, aus S3 oder Paperless-ngx.',
        path: '/docs/importieren',
      },
      {
        icon: FileCode2,
        title: 'E-Rechnungen lesen',
        body: 'XRechnung, Factur-X und ZUGFeRD ab Version 2 liest Docuvate direkt aus den eingebetteten Daten.',
        path: '/docs/ausblick#grenzen',
      },
      {
        icon: Layers,
        title: 'Vorgänge',
        body: 'Angebot, Abnahme und Rechnungen eines Auftrags stehen zusammen, mit der nächsten Frist.',
        path: '/docs/vorgaenge',
      },
      {
        icon: FolderTree,
        title: 'Ordner und Labels',
        body: 'Ordnen Sie so viel oder so wenig, wie Sie möchten. Docuvate schlägt Labels vor.',
        path: '/docs/ordnen#ordner',
      },
      {
        icon: Copy,
        title: 'Duplikate finden',
        body: 'Kommt dieselbe Rechnung zweimal, fragt Docuvate nach, statt sie doppelt abzulegen.',
        path: '/docs/ordnen#duplikate',
      },
      {
        icon: Sparkles,
        title: 'Eigene KI-Assistenten',
        body: 'Verbinden Sie einen Assistenten. Was er vorschlägt, gilt erst, wenn Sie zustimmen.',
        path: '/docs/automationen#agenten',
      },
    ],
    missingTitle: 'Was es noch nicht gibt',
    missingLead: 'Damit Sie vorher wissen, ob Docuvate zu Ihnen passt:',
    missing: [
      'Freigaben durch bestimmte Personen',
      'Rechte für einzelne Ordner: Im Arbeitsbereich sehen alle alles',
      'Übergabe an DATEV mit Buchungsdaten',
      'E-Rechnungen ausstellen',
      'Eine App fürs Handy: Docuvate läuft dort im Browser',
    ],
    compareCta: 'Vergleich mit DocuWare',
  },
  en: {
    kicker: 'Features',
    title: 'What Docuvate takes off your hands',
    lead: 'Reading invoices and contracts, keeping an eye on deadlines, finding everything again. The pictures show the app with the paperwork of an invented painting firm. The app is in German for now.',
    cta: 'Start for free',
    docsCta: 'Read the documentation',
    features: [
      {
        shot: 'ask',
        title: 'Reads, and asks',
        body: 'Docuvate picks out senders, amounts and dates. If it is not sure, it asks you and shows the place in the original.',
        points: [
          'Confirm or change with one click',
          'What you confirm stays',
          'Ready-made schemas for invoices, contracts and more, plus your own fields',
        ],
        more: ['Working through tasks', '/docs/tasks'],
        caption: 'Docuvate is not sure about the due date and asks.',
        alt: 'On the left an invoice with the date 14.01.2027 outlined. On the right the question whether this due date is right, with answers to confirm, change or mark as missing.',
      },
      {
        shot: 'calendar',
        title: 'Deadlines in view',
        body: 'Due dates and last days to cancel from your documents are in one calendar. You pay on time and miss no cancellation.',
        points: [
          'Reminders by email, if you like',
          'Subscribe in your own calendar, such as Outlook or Google',
        ],
        more: ['Deadlines and reminders', '/docs/deadlines'],
        caption: 'The calendar as a list: payments next to last days to cancel.',
        alt: 'List with three invoices and their amounts in January 2027, followed by last days to cancel a lease and a liability insurance.',
      },
      {
        shot: 'search',
        title: 'Find everything again',
        body: 'One search box for everything. Docuvate searches the texts, the values it has read and the labels.',
        points: [
          'Also finds documents that only match in meaning',
          'Scans can be searched just like PDFs',
        ],
        more: ['Organise and find', '/docs/organizing'],
        caption: 'Searching for “Farben” (paint) finds the supplier and a passage in the lease.',
        alt: 'Search box with the word Farben and two results: an invoice and a lease for a storage hall.',
      },
      {
        shot: 'automation',
        title: 'Hand over what repeats',
        body: 'Automations file documents, send emails or ask you before something slips through.',
        points: [
          'Take a ready-made automation and just set the amount or the days',
          'Build your own without programming',
        ],
        more: ['Automations', '/docs/automations'],
        caption: 'Docuvate asks about invoices above €500.',
        alt: 'The automation for checking high amounts, with a limit of 500 euros and the question whether the amount is all right.',
      },
      {
        shot: 'data',
        title: 'Pass on the values',
        body: 'Your invoices become a table, one row per document. Download it as CSV for Excel or your tax adviser.',
        points: ['Totals across all invoices', 'Fix versions that no longer change'],
        more: ['Using the data', '/docs/data'],
        caption: 'Three invoices as a table. The question mark shows what is still open.',
        alt: 'Table with supplier, invoice number, due date and total for three invoices, with a sum of 2,131.00 euros below.',
      },
    ],
    extrasTitle: 'Also included',
    extrasMore: 'More about this',
    extras: [
      {
        icon: Inbox,
        title: 'Documents arrive on their own',
        body: 'From Gmail, Outlook and other mailboxes, network scanners, S3 or Paperless-ngx.',
        path: '/docs/importing',
      },
      {
        icon: FileCode2,
        title: 'Reads e-invoices',
        body: 'Docuvate reads XRechnung, Factur-X and ZUGFeRD from version 2 straight from the embedded data.',
        path: '/docs/outlook#limits',
      },
      {
        icon: Layers,
        title: 'Cases',
        body: 'The quote, acceptance and invoices of one job are shown together, with the next deadline.',
        path: '/docs/cases',
      },
      {
        icon: FolderTree,
        title: 'Folders and labels',
        body: 'Organise as much or as little as you like. Docuvate suggests labels.',
        path: '/docs/organizing#folders',
      },
      {
        icon: Copy,
        title: 'Finds duplicates',
        body: 'If the same invoice arrives twice, Docuvate asks instead of filing it twice.',
        path: '/docs/organizing#duplicates',
      },
      {
        icon: Sparkles,
        title: 'Your own AI assistants',
        body: 'Connect an assistant. What it suggests only counts once you agree.',
        path: '/docs/automations#agents',
      },
    ],
    missingTitle: 'What is not there yet',
    missingLead: 'So you know beforehand whether Docuvate suits you:',
    missing: [
      'Approvals by specific people',
      'Permissions for single folders: everyone in a workspace sees everything',
      'Handover to DATEV with booking data',
      'Issuing e-invoices',
      'A phone app: Docuvate runs in the browser there',
    ],
    compareCta: 'Comparison with DocuWare',
  },
};

export function FeaturesPage() {
  const { locale, localizePath } = useLocale();
  const c = COPY[locale === 'de' ? 'de' : 'en'];
  const start = (
    <a className="btn primary lg" href={APP_URL}>
      {c.cta}
      <ArrowRight size={18} aria-hidden="true" />
    </a>
  );
  return (
    <div className="site-container schemas-page trust-page features-page">
      <header className="schemas-hero">
        <p className="schemas-kicker">{c.kicker}</p>
        <h1>{c.title}</h1>
        <p className="schemas-lead">{c.lead}</p>
        <div className="schemas-actions">
          {start}
          <Link className="btn lg" to={localizePath('/docs')}>
            {c.docsCta}
          </Link>
        </div>
      </header>
      {c.features.map((f) => (
        <section key={f.shot} id={f.shot} className="feature-row" aria-labelledby={`${f.shot}-h`}>
          <div>
            <h2 id={`${f.shot}-h`}>{f.title}</h2>
            <p>{f.body}</p>
            <ul>
              {f.points.map((p) => (
                <li key={p}>
                  <Check size={16} strokeWidth={2.4} aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
            <Link to={localizePath(f.more[1])}>{f.more[0]}</Link>
          </div>
          <AppShot
            name={f.shot}
            height={SHOTS[f.shot][0]}
            phoneHeight={SHOTS[f.shot][1]}
            text={f}
          />
        </section>
      ))}
      <h2>{c.extrasTitle}</h2>
      <div className="trust-grid">
        {c.extras.map((x) => (
          <section key={x.title} className="trust-card">
            <span className="schemas-card-icon">
              <x.icon size={20} aria-hidden="true" />
            </span>
            <h3>{x.title}</h3>
            <p>{x.body}</p>
            <Link to={localizePath(x.path)} aria-label={`${c.extrasMore}: ${x.title}`}>
              {c.extrasMore}
            </Link>
          </section>
        ))}
      </div>
      <section className="docs-compare-cta-band" aria-labelledby="missing-heading">
        <h2 id="missing-heading">{c.missingTitle}</h2>
        <p>{c.missingLead}</p>
        <ul>
          {c.missing.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
        <div className="schemas-actions">
          {start}
          <Link className="btn lg" to={comparisonsDetailPath(locale, 'docuware')}>
            {c.compareCta}
          </Link>
        </div>
      </section>
    </div>
  );
}
