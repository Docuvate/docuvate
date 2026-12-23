// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  Activity,
  DatabaseBackup,
  KeyRound,
  type LucideIcon,
  MapPin,
  Rows3,
  ShieldAlert,
  ShieldCheck,
  Undo2,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { useLocale } from '../context/LocaleContext';

interface TrustItem {
  id: string;
  icon: LucideIcon;
  title: string;
  points: string[];
}

const CONTACT = 'hello@docuvate.de';

const COPY = {
  de: {
    kicker: 'Vertrauen',
    title: 'Wie wir Docuvate Cloud betreiben und absichern',
    lead: 'Ihre Dokumente enthalten Verträge, Rechnungen und Personaldaten. Hier steht, wo sie liegen, wer sie sehen kann, wie wir sie sichern und was wir tun, wenn etwas schiefgeht. Ohne Siegel, dafür nachprüfbar.',
    statusCta: 'Aktueller Status',
    privacyCta: 'Datenschutzerklärung',
    beta: 'Docuvate ist in der Closed Beta. Was hier noch fehlt, steht ausdrücklich dabei.',
    items: [
      {
        id: 'standort',
        icon: MapPin,
        title: 'Betrieb in Deutschland',
        points: [
          'Server in Rechenzentren der Hetzner Online GmbH in Deutschland.',
          'Texterkennung, Klassifikation und Feldextraktion laufen auf diesen Servern. Keine Dokumentinhalte gehen an externe KI-Dienste.',
          'Die Website docuvate.de liegt bei GitHub Pages; Ihre Dokumente haben damit nichts zu tun.',
        ],
      },
      {
        id: 'trennung',
        icon: Rows3,
        title: 'Getrennte Arbeitsbereiche',
        points: [
          'Jeder Arbeitsbereich ist in der Datenbank durch Row-Level-Security getrennt. Die Datenbank selbst erzwingt das für jede Abfrage, nicht nur die Anwendung.',
          'Rollen im Arbeitsbereich regeln, wer liest, bearbeitet oder verwaltet.',
        ],
      },
      {
        id: 'zugang',
        icon: KeyRound,
        title: 'Zugang und Verschlüsselung',
        points: [
          'Alle Verbindungen laufen über TLS.',
          'Passwörter speichern wir nur als Hash. Passkeys und Zwei-Faktor-Anmeldung sind verfügbar.',
          'Zugangsdaten für Postfächer, S3 oder Paperless-ngx speichern wir verschlüsselt.',
        ],
      },
      {
        id: 'backups',
        icon: DatabaseBackup,
        title: 'Backups und Wiederherstellung',
        points: [
          'Jede Nacht sichern wir die Datenbank und alle Dateien und bewahren die Sicherung 14 Tage auf.',
          'Jede Woche spielt ein automatischer Test die neueste Sicherung in eine leere Datenbank ein und prüft, ob alle Dokumente vollständig sind. Schlägt das fehl, werden wir alarmiert.',
          'Noch offen: eine zusätzliche verschlüsselte Kopie an einem zweiten Standort.',
        ],
      },
      {
        id: 'ueberwachung',
        icon: Activity,
        title: 'Überwachung und Störungen',
        points: [
          'Interne Alarme melden ausgefallene Dienste, Fehlerhäufungen, langsame Antworten und veraltete Backups.',
          'Eine Prüfung von außerhalb testet alle fünf Minuten, ob Docuvate erreichbar ist und ob die interne Überwachung selbst läuft. Das Ergebnis ist öffentlich.',
          'Technische Fehlerberichte bleiben auf unseren Servern und enthalten keine Dokumentinhalte, Formulareingaben oder Namen.',
        ],
      },
      {
        id: 'kontrolle',
        icon: Undo2,
        title: 'Ihre Daten bleiben Ihre',
        points: [
          'Ihre Werte laden Sie jederzeit als Tabelle (CSV) herunter. Die Originaldateien bekommen Sie über die API oder auf Anfrage.',
          'Docuvate gibt es auch zum Selbstbetrieb. Sie können also jederzeit auf eigene Server wechseln.',
          'Einen Vertrag zur Auftragsverarbeitung (AVV) erhalten Sie auf Anfrage.',
        ],
      },
      {
        id: 'sicherheit',
        icon: ShieldAlert,
        title: 'Sicherheitslücke gefunden?',
        points: [
          `Bitte schreiben Sie an ${CONTACT}. Wir antworten innerhalb von drei Werktagen und halten Sie über die Behebung auf dem Laufenden.`,
          'Bitte testen Sie nur mit eigenen Konten und greifen Sie nicht auf fremde Daten zu. Wer verantwortungsvoll meldet, muss keine rechtlichen Schritte von uns befürchten.',
          'Maschinenlesbar: /.well-known/security.txt',
        ],
      },
    ] satisfies TrustItem[],
  },
  en: {
    kicker: 'Trust',
    title: 'How we run and secure Docuvate Cloud',
    lead: 'Your documents hold contracts, invoices and personnel data. This page says where they are stored, who can see them, how we back them up and what we do when something goes wrong. No badges, but things you can check.',
    statusCta: 'Current status',
    privacyCta: 'Privacy policy',
    beta: 'Docuvate is in closed beta. Anything still missing is stated as such.',
    items: [
      {
        id: 'location',
        icon: MapPin,
        title: 'Operated in Germany',
        points: [
          'Servers in data centres of Hetzner Online GmbH in Germany.',
          'Text recognition, classification and field extraction run on these servers. No document content goes to external AI services.',
          'The website docuvate.de is hosted on GitHub Pages; your documents are not involved.',
        ],
      },
      {
        id: 'isolation',
        icon: Rows3,
        title: 'Separate workspaces',
        points: [
          'Workspaces are separated by row level security in the database. The database itself enforces this on every query, not just the application.',
          'Workspace roles control who can read, edit or manage.',
        ],
      },
      {
        id: 'access',
        icon: KeyRound,
        title: 'Access and encryption',
        points: [
          'All connections use TLS.',
          'Passwords are stored only as hashes. Passkeys and two-factor sign-in are available.',
          'Credentials for mailboxes, S3 or Paperless-ngx are stored encrypted.',
        ],
      },
      {
        id: 'backups',
        icon: DatabaseBackup,
        title: 'Backups and restore',
        points: [
          'Every night we back up the database and all files and keep each backup for 14 days.',
          'Every week an automated test restores the newest backup into an empty database and checks that every document is complete. If it fails, we are alerted.',
          'Still to come: an additional encrypted copy at a second site.',
        ],
      },
      {
        id: 'monitoring',
        icon: Activity,
        title: 'Monitoring and incidents',
        points: [
          'Internal alerts report failed services, error spikes, slow responses and stale backups.',
          'A check from outside tests every five minutes that Docuvate is reachable and that our internal monitoring is itself running. The result is public.',
          'Technical error reports stay on our servers and contain no document content, form input or names.',
        ],
      },
      {
        id: 'control',
        icon: Undo2,
        title: 'Your data stays yours',
        points: [
          'You can download your values as a table (CSV) at any time. You get the original files through the API or on request.',
          'Docuvate can also be self-hosted, so you can move to your own servers whenever you like.',
          'A data processing agreement (DPA) is available on request.',
        ],
      },
      {
        id: 'security',
        icon: ShieldAlert,
        title: 'Found a vulnerability?',
        points: [
          `Please write to ${CONTACT}. We reply within three working days and keep you posted on the fix.`,
          'Please test only with your own accounts and do not access other people’s data. If you report responsibly, you need not fear legal action from us.',
          'Machine readable: /.well-known/security.txt',
        ],
      },
    ] satisfies TrustItem[],
  },
} as const;

export function TrustPage() {
  const { locale, localizePath } = useLocale();
  const c = COPY[locale === 'de' ? 'de' : 'en'];
  return (
    <div className="site-container schemas-page trust-page">
      <header className="schemas-hero">
        <p className="schemas-kicker">{c.kicker}</p>
        <h1>{c.title}</h1>
        <p className="schemas-lead">{c.lead}</p>
        <div className="schemas-actions">
          <a className="btn btn-primary" href="/status/">
            <ShieldCheck size={16} aria-hidden="true" /> {c.statusCta}
          </a>
          <Link className="btn btn-secondary" to={localizePath('/datenschutz')}>
            {c.privacyCta}
          </Link>
        </div>
        <p className="schemas-note">{c.beta}</p>
      </header>
      <div className="trust-grid">
        {c.items.map((item) => (
          <section
            key={item.id}
            id={item.id}
            className="trust-card"
            aria-labelledby={`${item.id}-h`}
          >
            <span className="schemas-card-icon">
              <item.icon size={20} aria-hidden="true" />
            </span>
            <h2 id={`${item.id}-h`}>{item.title}</h2>
            <ul>
              {item.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
