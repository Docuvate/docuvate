// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { SetupProposalDto } from '@docuvate/contracts';

/** Label sets of the marketplace; of two that fit equally well, the first one is proposed. */
const LABEL_SETS = [
  'haushalt',
  'buchhaltung',
  'vermietung',
  'gesundheit',
  'steuer',
  'energie',
  'vertraege',
  'bewerbung',
  'personal',
  'startup',
  'bau',
] as const;
type LabelSet = (typeof LABEL_SETS)[number];

interface Kind {
  /** Name and category of the schema in the marketplace. */
  name: string;
  folder: string;
  /** The label of each set that means this kind. */
  labels: Partial<Record<LabelSet, string>>;
}

const kind = (name: string, folder: string, labels: Kind['labels'] = {}): Kind => ({
  name,
  folder,
  labels,
});

/** Every marketplace schema the recognition knows. A test compares this with the marketplace. */
export const KINDS: Readonly<Partial<Record<string, Kind>>> = {
  eingangsrechnung: kind('Eingangsrechnung', 'Finanzen', {
    buchhaltung: 'Eingangsrechnung',
    haushalt: 'Rechnung',
  }),
  ausgangsrechnung: kind('Ausgangsrechnung', 'Finanzen', { buchhaltung: 'Ausgangsrechnung' }),
  kassenbon: kind('Kassenbon und Beleg', 'Finanzen', { buchhaltung: 'Kassenbeleg' }),
  kontoauszug: kind('Kontoauszug', 'Finanzen', { haushalt: 'Bank' }),
  gutschrift: kind('Gutschrift und Erstattung', 'Finanzen'),
  vertrag: kind('Vertrag', 'Verträge', { haushalt: 'Vertrag' }),
  mietvertrag: kind('Mietvertrag', 'Verträge', { haushalt: 'Wohnen', vermietung: 'Mietvertrag' }),
  versicherungspolice: kind('Versicherungspolice', 'Verträge', { haushalt: 'Versicherung' }),
  abo: kind('Abo und Mitgliedschaft', 'Verträge', { vertraege: 'Mitgliedschaft' }),
  versorgerabrechnung: kind('Strom- und Gasabrechnung', 'Energie'),
  zaehlerstand: kind('Zählerstand', 'Energie', { energie: 'Zählerstand' }),
  nebenkostenabrechnung: kind('Nebenkostenabrechnung', 'Immobilien', {
    haushalt: 'Wohnen',
    vermietung: 'Nebenkosten',
  }),
  grundsteuerbescheid: kind('Grundsteuerbescheid', 'Immobilien', { vermietung: 'Grundsteuer' }),
  handwerkerrechnung: kind('Handwerkerrechnung', 'Immobilien', {
    haushalt: 'Rechnung',
    steuer: 'Handwerkerleistungen',
    vermietung: 'Instandhaltung',
  }),
  lieferschein: kind('Lieferschein', 'Einkauf und Logistik'),
  auftragsbestaetigung: kind('Auftragsbestätigung', 'Einkauf und Logistik', { bau: 'Auftrag' }),
  lohnabrechnung: kind('Lohn- und Gehaltsabrechnung', 'Personal und Bewerbung', {
    personal: 'Gehaltsabrechnung',
  }),
  spendenquittung: kind('Spendenquittung', 'Privat und Steuer', { steuer: 'Spenden' }),
  arztrechnung: kind('Arzt- und Gesundheitsrechnung', 'Privat und Steuer', {
    gesundheit: 'Arztrechnung',
  }),
  kaufbeleg: kind('Kaufbeleg und Garantie', 'Privat und Steuer', { haushalt: 'Garantie' }),
  kfz_dokument: kind('Fahrzeugkosten', 'Fahrzeug'),
  businessplan: kind('Businessplan', 'Gründung und Start-up', { startup: 'Businessplan' }),
  geschaeftsmodell: kind('Geschäftsmodell', 'Gründung und Start-up', {
    startup: 'Geschäftsmodell',
  }),
  produktblatt: kind('Produktblatt', 'Gründung und Start-up', { startup: 'Produktportfolio' }),
  beteiligung: kind('Beteiligung und Finanzierungsrunde', 'Gründung und Start-up', {
    startup: 'Beteiligung',
  }),
  foerderbescheid: kind('Förderbescheid', 'Gründung und Start-up', { startup: 'Förderung' }),
  handelsregister: kind('Handelsregisterauszug', 'Gründung und Start-up', {
    startup: 'Gesellschaft',
  }),
  nda: kind('Vertraulichkeitsvereinbarung', 'Gründung und Start-up', {
    startup: 'Vertraulichkeit',
  }),
  lebenslauf: kind('Lebenslauf', 'Personal und Bewerbung', { bewerbung: 'Lebenslauf' }),
  bewerbung: kind('Bewerbung', 'Personal und Bewerbung', { bewerbung: 'Anschreiben' }),
  arbeitszeugnis: kind('Arbeitszeugnis', 'Personal und Bewerbung', {
    bewerbung: 'Arbeitszeugnis',
    personal: 'Zeugnis',
  }),
  stellenanzeige: kind('Stellenanzeige', 'Personal und Bewerbung', { bewerbung: 'Stellenanzeige' }),
  zertifikat: kind('Abschluss und Zertifikat', 'Personal und Bewerbung', {
    bewerbung: 'Abschluss und Zertifikat',
    personal: 'Weiterbildung',
  }),
  angebot: kind('Angebot und Kostenvoranschlag', 'Handwerk und Bau', { bau: 'Angebot' }),
  aufmass: kind('Aufmaß', 'Handwerk und Bau', { bau: 'Aufmaß' }),
  abnahmeprotokoll: kind('Abnahmeprotokoll', 'Handwerk und Bau', { bau: 'Abnahme' }),
  maengelanzeige: kind('Mängelanzeige', 'Handwerk und Bau', { bau: 'Mangel' }),
};

/** Schemas the tenant has, by their marketplace id, with the label that leads to them, or null. */
type AdoptedKinds = ReadonlyMap<string, string | null>;

/** `schemas`: oldest first. A label leads to one schema only, so a second one with it has none. */
export function adoptedKinds(
  schemas: readonly { id: string; label: string | null }[]
): AdoptedKinds {
  const taken = new Set<string>();
  const adopted = new Map<string, string | null>();
  for (const { id, label } of schemas) {
    const own = label !== null && !taken.has(label) ? label : null;
    if (own !== null) taken.add(own);
    adopted.set(id, adopted.get(id) ?? own);
  }
  return adopted;
}

/**
 * What fits the recognized documents: `found` holds the schema of each document, or null. Adopted
 * schemas keep their label. New kinds bring a folder along, and the first ones a label set.
 */
export function propose(
  found: ReadonlyMap<string, string | null>,
  adopted: AdoptedKinds = new Map()
): SetupProposalDto {
  const kinds = new Map<string, { id: string; kind: Kind; documentIds: string[] }>();
  const unknown: string[] = [];
  for (const [documentId, id] of found) {
    const known = id === null ? undefined : KINDS[id];
    if (id === null || !known) {
      unknown.push(documentId);
      continue;
    }
    const entry = kinds.get(id) ?? { id, kind: known, documentIds: [] };
    entry.documentIds.push(documentId);
    kinds.set(id, entry);
  }
  const recognized = [...kinds.values()];
  const added = recognized.filter((r) => !adopted.has(r.id));
  const covered = (set: LabelSet): number =>
    recognized.reduce((sum, r) => sum + (r.kind.labels[set] ? r.documentIds.length : 0), 0);
  // Whoever has schemas has labels as well: a whole set for one more kind would be too much.
  const labelSet = adopted.size
    ? null
    : LABEL_SETS.reduce<LabelSet | null>(
        (best, set) => (covered(set) > (best ? covered(best) : 0) ? set : best),
        null
      );
  return {
    labelSet,
    folders: [...new Set(added.map((r) => r.kind.folder))],
    schemas: recognized
      .map(({ id, documentIds, kind: k }) => ({
        id,
        label: adopted.get(id) ?? (labelSet && k.labels[labelSet]) ?? k.name,
        documentIds,
      }))
      .sort((a, b) => b.documentIds.length - a.documentIds.length),
    unknown,
  };
}

/** One document may be a mistake; from this many on, a new kind is worth an offer. */
const OFFER_FROM = 2;

/**
 * The documents to offer: in the inbox and of a kind that has a schema with a label, or of a new
 * kind that came in more than once.
 */
export function worthOffering(
  found: ReadonlyMap<string, string | null>,
  adopted: AdoptedKinds,
  inbox: ReadonlySet<string>
): Map<string, string | null> {
  const times = new Map<string | null, number>();
  for (const id of found.values()) times.set(id, (times.get(id) ?? 0) + 1);
  return new Map(
    [...found].filter(([documentId, id]) => {
      if (id === null) return false;
      if (adopted.has(id)) return !!adopted.get(id) && inbox.has(documentId);
      return (times.get(id) ?? 0) >= OFFER_FROM;
    })
  );
}
