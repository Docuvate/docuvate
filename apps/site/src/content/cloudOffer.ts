// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import dataProcessing from './legal/auftragsverarbeitung.md?raw';
import terms from './legal/agb.md?raw';
import withdrawal from './legal/widerruf.md?raw';

export type LegalText = 'terms' | 'withdrawal' | 'dataProcessing';
export type DeclarationKind = 'withdrawal' | 'cancellation';

/** The binding text is German; the English page says so and links to it. */
export const LEGAL_TEXTS: Record<LegalText, { path: string; markdown: string }> = {
  terms: { path: '/agb', markdown: terms },
  withdrawal: { path: '/widerruf', markdown: withdrawal },
  dataProcessing: { path: '/auftragsverarbeitung', markdown: dataProcessing },
};

export const DECLARATION_PATHS: Record<DeclarationKind, string> = {
  withdrawal: '/vertrag-widerrufen',
  cancellation: '/kuendigen',
};

export const cloudOffer = {
  de: {
    pricesNav: 'Preise',
    /** § 312k and § 356a BGB prescribe the wording of the two links and of the send buttons. */
    links: {
      terms: 'AGB',
      withdrawal: 'Widerrufsbelehrung',
      dataProcessing: 'Auftragsverarbeitung',
      withdraw: 'Vertrag widerrufen',
      cancel: 'Verträge hier kündigen',
    },
    legal: {
      terms: {
        title: 'Allgemeine Geschäftsbedingungen',
        summary: 'Die Bedingungen für Docuvate Cloud, für Verbraucher und Unternehmen.',
      },
      withdrawal: {
        title: 'Widerrufsbelehrung',
        summary: 'Wie Verbraucher einen Vertrag über Docuvate Cloud binnen 14 Tagen widerrufen.',
      },
      dataProcessing: {
        title: 'Vertrag zur Auftragsverarbeitung',
        summary: 'Für Unternehmen, die mit Docuvate Cloud Daten anderer verarbeiten.',
      },
      germanText: '',
    },
    form: {
      withdrawal: {
        title: 'Vertrag widerrufen',
        lead: 'Als Verbraucher können Sie Ihren Vertrag über Docuvate Cloud binnen 14 Tagen widerrufen. Gründe brauchen Sie nicht anzugeben.',
        submit: 'Widerruf bestätigen',
        done: 'Ihr Widerruf ist eingegangen.',
      },
      cancellation: {
        title: 'Vertrag kündigen',
        lead: 'Hier kündigen Sie einen bezahlten Plan von Docuvate Cloud, ohne sich anzumelden.',
        submit: 'jetzt kündigen',
        done: 'Ihre Kündigung ist eingegangen.',
      },
      name: 'Name',
      email: 'E-Mail-Adresse für die Bestätigung',
      contract: 'Welcher Vertrag?',
      contractHint: 'Zum Beispiel der Plan und die E-Mail-Adresse Ihres Kontos.',
      kind: 'Art der Kündigung',
      ordinary: 'Ordentlich, zum nächstmöglichen Zeitpunkt oder zu einem Datum',
      extraordinary: 'Außerordentlich, aus wichtigem Grund',
      endsOn: 'Kündigen zum (optional)',
      endsOnHint: 'Ohne Datum gilt der nächstmögliche Zeitpunkt.',
      reason: 'Grund',
      required: 'Mit * markierte Felder sind Pflicht.',
      sending: 'Wird gesendet …',
      receivedAt: 'Eingegangen am',
      receipt:
        'Wir schicken Ihnen eine Bestätigung per E-Mail. Sie können diese Seite auch speichern.',
      save: 'Als Datei speichern',
      invalid: 'Bitte prüfen Sie Ihre Angaben.',
      tooMany: 'Zu viele Versuche von Ihrem Anschluss. Bitte schreiben Sie an hello@docuvate.de.',
      error: 'Das hat nicht geklappt. Bitte schreiben Sie an hello@docuvate.de, das gilt genauso.',
      privacyBefore: 'Wie wir Ihre Angaben verarbeiten, steht unter ',
      privacyLink: 'Datenschutz',
    },
    prices: {
      kicker: 'Preise',
      title: 'Ein Preis für alle im Arbeitsbereich',
      lead: 'Kostenlos können Sie sofort starten. Plus und Pro sind noch nicht buchbar; das sind die geplanten Preise.',
      month: 'im Monat',
      documents: 'neue Dokumente im Monat',
      plans: [
        {
          name: 'Kostenlos',
          price: '0 €',
          documents: '15',
          text: 'Zum Ausprobieren und für wenige Dokumente.',
          points: [
            'Lesen, prüfen und an Fristen erinnern',
            'Hochladen im Browser',
            'Team mit bis zu 3 Personen',
            'Ohne Konnektoren',
          ],
          cta: 'Kostenlos anfangen',
        },
        {
          name: 'Plus',
          price: '19 €',
          documents: '200',
          text: 'Für Haushalte, Selbstständige und kleine Betriebe.',
          points: [
            'Alles aus Kostenlos',
            'Konnektoren, zum Beispiel für Ihr Postfach',
            'Team mit bis zu 15 Personen',
            'Hilfe per E‑Mail',
          ],
          cta: 'Auf die Warteliste',
        },
        {
          name: 'Pro',
          price: '79 €',
          documents: '1.000',
          text: 'Für Betriebe mit mehreren Kollegen.',
          points: [
            'Alles aus Plus',
            'DATEV: Rechnungen buchen und mit den Belegen an die Steuerkanzlei geben',
            'Team mit bis zu 50 Personen',
          ],
          cta: 'Auf die Warteliste',
        },
      ],
      tax: 'Geplante Endpreise. Verbindlich wird ein Preis erst, wenn Sie einen Plan bestellen.',
      selfHosting: 'Lieber auf dem eigenen Server? Die Community Edition ist kostenlos.',
      selfHostingCta: 'Zur Installation',
      questions: 'Fragen zu den Preisen',
      faq: [
        {
          question: 'Was passiert, wenn die 15 Dokumente aufgebraucht sind?',
          answer:
            'Bis Ihr nächster Monat beginnt, kommen keine neuen Dokumente dazu. Gezählt wird je Monat ab dem Tag, an dem Sie Ihr Konto angelegt haben. Ihre vorhandenen Dokumente bleiben nutzbar, und nichts wird berechnet.',
        },
        {
          question: 'Wann gibt es Plus und Pro?',
          answer:
            'Einen Termin gibt es noch nicht. Wenn Sie auf der [Warteliste](/#beta) stehen, schreiben wir Ihnen.',
        },
      ],
    },
  },
  en: {
    pricesNav: 'Pricing',
    links: {
      terms: 'Terms',
      withdrawal: 'Right of withdrawal',
      dataProcessing: 'Data processing',
      withdraw: 'Withdraw from contract',
      cancel: 'Cancel contracts here',
    },
    legal: {
      terms: {
        title: 'Terms and conditions',
        summary: 'The terms for Docuvate Cloud, for consumers and businesses.',
      },
      withdrawal: {
        title: 'Right of withdrawal',
        summary:
          'As a consumer you can withdraw from a contract for Docuvate Cloud within 14 days, without giving a reason. The online form is enough.',
      },
      dataProcessing: {
        title: 'Data processing agreement',
        summary:
          'For businesses that process other people’s data with Docuvate Cloud (Art. 28 GDPR).',
      },
      germanText: 'Contracts are concluded in German, so only the German text is binding.',
    },
    form: {
      withdrawal: {
        title: 'Withdraw from contract',
        lead: 'As a consumer you can withdraw from your contract for Docuvate Cloud within 14 days. You need not give a reason.',
        submit: 'Confirm withdrawal',
        done: 'We have received your withdrawal.',
      },
      cancellation: {
        title: 'Cancel a contract',
        lead: 'Cancel a paid plan of Docuvate Cloud here, without signing in.',
        submit: 'Cancel now',
        done: 'We have received your cancellation.',
      },
      name: 'Name',
      email: 'Email address for the confirmation',
      contract: 'Which contract?',
      contractHint: 'For example the plan and the email address of your account.',
      kind: 'Type of cancellation',
      ordinary: 'Ordinary, at the earliest possible time or on a date',
      extraordinary: 'Extraordinary, for good cause',
      endsOn: 'Cancel as of (optional)',
      endsOnHint: 'Without a date, the earliest possible time applies.',
      reason: 'Reason',
      required: 'Fields marked with * are required.',
      sending: 'Sending …',
      receivedAt: 'Received on',
      receipt: 'We will send you a confirmation by email. You can also save this page.',
      save: 'Save as a file',
      invalid: 'Please check your entries.',
      tooMany: 'Too many attempts from your connection. Please write to hello@docuvate.de.',
      error: 'That did not work. Please write to hello@docuvate.de, which counts just the same.',
      privacyBefore: 'How we process your details: ',
      privacyLink: 'Privacy',
    },
    prices: {
      kicker: 'Pricing',
      title: 'One price for everyone in the workspace',
      lead: 'You can start for free right away. Plus and Pro cannot be booked yet; these are the planned prices.',
      month: 'per month',
      documents: 'new documents per month',
      plans: [
        {
          name: 'Free',
          price: '€0',
          documents: '15',
          text: 'To try it out and for a few documents.',
          points: [
            'Reading, checking and deadline reminders',
            'Upload in the browser',
            'Team of up to 3 people',
            'No connectors',
          ],
          cta: 'Start for free',
        },
        {
          name: 'Plus',
          price: '€19',
          documents: '200',
          text: 'For households, the self-employed and small firms.',
          points: [
            'Everything in Free',
            'Connectors, for example for your mailbox',
            'Team of up to 15 people',
            'Help by email',
          ],
          cta: 'Join the waitlist',
        },
        {
          name: 'Pro',
          price: '€79',
          documents: '1,000',
          text: 'For firms with several colleagues.',
          points: [
            'Everything in Plus',
            'DATEV: book invoices and pass them with their receipts to your tax advisor',
            'Team of up to 50 people',
          ],
          cta: 'Join the waitlist',
        },
      ],
      tax: 'Planned final prices. A price only becomes binding when you order a plan.',
      selfHosting: 'Rather on your own server? The Community Edition is free.',
      selfHostingCta: 'Installation',
      questions: 'Questions about pricing',
      faq: [
        {
          question: 'What happens when the 15 documents are used up?',
          answer:
            'No new documents until your next month starts. A month is counted from the day you created your account. Your existing documents stay usable, and nothing is charged.',
        },
        {
          question: 'When will Plus and Pro be available?',
          answer:
            'There is no date yet. If you are on the [waitlist](/en#beta), we will write to you.',
        },
      ],
    },
  },
};

export type OfferLocale = keyof typeof cloudOffer;
