// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  type AutomationDefinition,
  type AutomationValue,
  SCHEMA_FIELD_ROLE_LABELS,
  SCHEMA_FIELD_ROLE_LABELS_EN,
  automationParameterOf,
} from '@docuvate/contracts';

import type { SiteLocale } from './routes';

/**
 * A ready-made automation in words. Only what the shipped ones use is covered; anything else throws,
 * so a new one cannot be published on the site without its text.
 */
export function automationInWords(def: AutomationDefinition, locale: SiteLocale) {
  const t = (de: string, en: string) => (locale === 'de' ? de : en);
  const missing = (what: string): never => {
    throw new Error(`No text for automation part "${what}"`);
  };
  const preset = (value: AutomationValue | undefined) =>
    value === undefined ? null : (automationParameterOf(def, value)?.value ?? value);
  const money = (value: AutomationValue) =>
    value && typeof value === 'object'
      ? new Intl.NumberFormat(locale === 'de' ? 'de-DE' : 'en-GB', {
          style: 'currency',
          currency: value.currency,
          maximumFractionDigits: 0,
        }).format(value.amount)
      : missing('amount');

  const when = [
    ...def.events.map((e) => {
      if (e.id === 'read')
        return t('Ein Dokument ist fertig gelesen.', 'A document has been read.');
      if (e.id === 'settled')
        return t(
          'Alle Angaben eines Dokuments sind geklärt.',
          'All values of a document are settled.'
        );
      if (!e.role) return missing(e.id);
      return t(
        `Das Datum „${SCHEMA_FIELD_ROLE_LABELS[e.role]}“ ist in höchstens ${preset(e.days)} Tagen.`,
        `The date “${SCHEMA_FIELD_ROLE_LABELS_EN[e.role]}” is at most ${preset(e.days)} days away.`
      );
    }),
    ...def.conditions.map((c) => {
      const key = `${c.subject} ${c.operator}`;
      if (key === 'amount gt')
        return t(
          `Der Betrag ist höher als ${money(preset(c.value))}.`,
          `The amount is higher than ${money(preset(c.value))}.`
        );
      if (key === 'schema is')
        return t('Es hat die Dokumentart, die Sie wählen.', 'It is of the kind you choose.');
      if (key === 'folder none')
        return t('Es liegt noch in keinem Ordner.', 'It is not in a folder yet.');
      return missing(key);
    }),
  ];
  const then = def.actions.map((a) => {
    if (a.id === 'mail')
      return t('Docuvate schickt Ihnen eine E-Mail.', 'Docuvate sends you an email.');
    if (a.id === 'folder')
      return t(
        'Docuvate verschiebt es in den Ordner, den Sie wählen.',
        'Docuvate moves it into the folder you choose.'
      );
    if (a.id === 'publish')
      return t(
        'Docuvate hält eine Fassung fest, die sich nicht mehr ändert.',
        'Docuvate keeps a version that no longer changes.'
      );
    if (a.id === 'send')
      return t(
        'Docuvate übergibt die Datei an den Konnektor, den Sie wählen.',
        'Docuvate hands the file to the connector you choose.'
      );
    return missing(a.id);
  });
  return {
    when,
    then,
    question: def.question
      ? def.question.text[locale]
          .replace('{Dokument}', t('Stromvertrag', 'Electricity contract'))
          .replace('{Betrag}', t('640 €', '€640'))
      : null,
    answers: def.question?.answers.map((a) => a.label[locale]) ?? [],
  };
}
