// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* First set-up of an empty archive (`short`: as a button in the guided set-up): which marketplace entries and folders suit whom. The schemas and
 * labels themselves come from the marketplace, so there is one source for them. */
export const STARTERS = [
  {
    id: 'private',
    icon: 'user',
    name: 'Meine Dokumente',
    short: 'Privat',
    desc: 'Rechnungen, Verträge, Versicherungen und Steuer.',
    labelSet: 'haushalt',
    schemas: {
      eingangsrechnung: 'Rechnung',
      vertrag: 'Vertrag',
      versicherungspolice: 'Versicherung',
    },
    folders: ['Finanzen', 'Verträge', 'Gesundheit', 'Persönliches'],
  },
  {
    id: 'home',
    icon: 'house',
    name: 'Unser Haushalt',
    short: 'Haushalt',
    desc: 'Wohnung, Energie, Auto und alles, was die Familie teilt.',
    labelSet: 'haushalt',
    schemas: {
      eingangsrechnung: 'Rechnung',
      vertrag: 'Vertrag',
      versicherungspolice: 'Versicherung',
    },
    folders: ['Wohnung', 'Energie', 'Auto', 'Versicherungen', 'Kinder'],
  },
  {
    id: 'business',
    icon: 'briefcase',
    name: 'Unser Unternehmen',
    short: 'Firma',
    desc: 'Eingangs- und Ausgangsrechnungen, Belege und Verträge.',
    labelSet: 'buchhaltung',
    schemas: {
      eingangsrechnung: 'Eingangsrechnung',
      ausgangsrechnung: 'Ausgangsrechnung',
      kassenbon: 'Kassenbeleg',
    },
    folders: ['Buchhaltung', 'Kunden', 'Lieferanten', 'Verträge', 'Personal'],
  },
  {
    id: 'startup',
    icon: 'rocket',
    name: 'Unser Start-up',
    short: 'Start-up',
    desc: 'Businessplan, Produkte, Förderung und Beteiligungen.',
    labelSet: 'startup',
    schemas: {
      businessplan: 'Businessplan',
      geschaeftsmodell: 'Geschäftsmodell',
      produktblatt: 'Produktportfolio',
      beteiligung: 'Beteiligung',
      foerderbescheid: 'Förderung',
      nda: 'Vertraulichkeit',
    },
    folders: ['Gründung', 'Produkte', 'Finanzierung', 'Kunden', 'Buchhaltung'],
  },
];
