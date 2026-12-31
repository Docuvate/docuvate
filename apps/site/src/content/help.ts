// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
export type HelpKind = 'question' | 'idea' | 'bug';

export const help = {
  de: {
    button: 'Hilfe & Feedback',
    bubble: 'Brauchen Sie Hilfe?',
    title: 'Hilfe & Feedback',
    lead: 'Vieles steht schon in der [Dokumentation](/docs). Sonst schreiben Sie uns.',
    legend: 'Worum geht es?',
    kinds: { question: 'Frage', idea: 'Idee', bug: 'Fehler' },
    message: { question: 'Ihre Frage', idea: 'Ihre Idee', bug: 'Was ist passiert?' },
    email: 'E-Mail für unsere Antwort',
    optional: '(optional)',
    note: 'Ihre Nachricht geht mit der Adresse dieser Seite an hello@docuvate.de. Mehr unter [Datenschutz](/datenschutz).',
    submit: 'Nachricht senden',
    sending: 'Wird gesendet …',
    done: 'Danke, Ihre Nachricht ist angekommen.',
    reply: 'Wir antworten an',
    error: 'Das hat nicht geklappt. Bitte schreiben Sie an hello@docuvate.de.',
    close: 'Schließen',
  },
  en: {
    button: 'Help & feedback',
    bubble: 'Need help?',
    title: 'Help & feedback',
    lead: 'Many answers are in the [documentation](/en/docs). Otherwise write to us.',
    legend: 'What is it about?',
    kinds: { question: 'Question', idea: 'Idea', bug: 'Bug' },
    message: { question: 'Your question', idea: 'Your idea', bug: 'What happened?' },
    email: 'Email for our reply',
    optional: '(optional)',
    note: 'Your message goes to hello@docuvate.de with the address of this page. More under [Privacy](/en/datenschutz).',
    submit: 'Send message',
    sending: 'Sending …',
    done: 'Thank you, we have received your message.',
    reply: 'We will reply to',
    error: 'That did not work. Please write to hello@docuvate.de.',
    close: 'Close',
  },
};
