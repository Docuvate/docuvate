// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
// Shipped schemas for everyday life: family, home, car, tax office and social security. Part of
// BUILTIN_SCHEMA_CATALOG; the definitions are licensed CC BY 4.0. English: catalog-everyday-en.ts.

import type { SchemaCatalogEntry, SchemaCatalogField } from './schema-catalog.js';

type More = Partial<Pick<SchemaCatalogField, 'required' | 'examples' | 'role'>>;

const field =
  (type: SchemaCatalogField['type']) =>
  (key: string, label: string, description: string, more: More = {}): SchemaCatalogField => ({
    key,
    label,
    type,
    required: false,
    description,
    examples: [],
    ...more,
  });
const text = field('text');
const date = field('date');
const number = field('decimal');
const money = field('currency');
const must = { required: true } as const;

const schema = (
  entry: Omit<SchemaCatalogEntry, 'author' | 'version' | 'license'>
): SchemaCatalogEntry => ({ ...entry, author: 'Docuvate', version: 1, license: 'CC-BY-4.0' });

export const EVERYDAY_SCHEMAS: readonly SchemaCatalogEntry[] = [
  // Family and children
  schema({
    id: 'standesamt_urkunde',
    name: 'Geburts-, Heirats- und Sterbeurkunde',
    icon: 'file-signature',
    category: 'familie',
    description: 'Urkunden vom Standesamt mit Person, Ereignis und Registernummer.',
    tags: ['Familie', 'Standesamt'],
    fields: [
      text('art', 'Art der Urkunde', 'Geburtsurkunde, Eheurkunde oder Sterbeurkunde.', {
        ...must,
        examples: ['Geburtsurkunde'],
      }),
      text(
        'person',
        'Person',
        'Person, für die die Urkunde gilt; bei einer Ehe beide Namen.',
        must
      ),
      date(
        'datum',
        'Datum des Ereignisses',
        'Tag der Geburt, der Eheschließung oder des Todes.',
        must
      ),
      text('ort', 'Ort', 'Ort des Ereignisses.'),
      text('standesamt', 'Standesamt', 'Standesamt, das die Urkunde ausgestellt hat.'),
      text('registernummer', 'Registernummer', 'Nummer des Eintrags im Register.', {
        examples: ['G 118/2026'],
      }),
      date('ausgestellt_am', 'Ausgestellt am', 'Datum der Ausstellung der Urkunde.'),
    ],
  }),
  schema({
    id: 'ausweis',
    name: 'Ausweis und Reisepass',
    icon: 'shield',
    category: 'familie',
    description:
      'Personalausweise, Reisepässe, Aufenthaltstitel und Führerscheine, damit keiner unbemerkt abläuft.',
    tags: ['Familie', 'Fristen'],
    fields: [
      text(
        'art',
        'Art des Ausweises',
        'Personalausweis, Reisepass, Aufenthaltstitel oder Führerschein.',
        {
          ...must,
          examples: ['Reisepass'],
        }
      ),
      text('person', 'Person', 'Vor- und Nachname der Person.', must),
      text('nummer', 'Ausweisnummer', 'Nummer oder Seriennummer des Ausweises.'),
      text('behoerde', 'Ausstellende Behörde', 'Behörde, die den Ausweis ausgestellt hat.'),
      date('ausgestellt_am', 'Ausgestellt am', 'Datum der Ausstellung.'),
      date('gueltig_bis', 'Gültig bis', 'Letzter Tag der Gültigkeit.', {
        ...must,
        role: 'valid_until',
      }),
    ],
  }),
  schema({
    id: 'elterngeldbescheid',
    name: 'Elterngeldbescheid',
    icon: 'hand-coins',
    category: 'familie',
    description: 'Bescheide der Elterngeldstelle mit Betrag, Bezugszeitraum und Einspruchsfrist.',
    tags: ['Kind', 'Fristen'],
    fields: [
      text('behoerde', 'Elterngeldstelle', 'Behörde, die den Bescheid ausstellt.', must),
      text('aktenzeichen', 'Aktenzeichen', 'Aktenzeichen, das alle Schreiben zum Antrag tragen.', {
        role: 'reference',
      }),
      text('elternteil', 'Elternteil', 'Person, die das Elterngeld bekommt.'),
      text('kind', 'Kind', 'Name des Kindes.'),
      date('datum', 'Datum des Bescheids', 'Datum, das auf dem Bescheid steht.', must),
      money('betrag', 'Betrag im Monat', 'Elterngeld für einen Lebensmonat des Kindes.', {
        ...must,
        role: 'receivable',
      }),
      date('von', 'Bezug von', 'Erster Tag des Bezugszeitraums.'),
      date('bis', 'Bezug bis', 'Letzter Tag des Bezugszeitraums.', { role: 'term_end' }),
      date(
        'widerspruch_bis',
        'Widerspruch bis',
        'Letzter Tag für den Widerspruch, falls als Datum genannt.',
        {
          role: 'deadline',
        }
      ),
    ],
  }),
  schema({
    id: 'kindergeldbescheid',
    name: 'Kindergeldbescheid',
    icon: 'hand-coins',
    category: 'familie',
    description: 'Bescheide und Schreiben der Familienkasse zu Kindergeld und Kinderzuschlag.',
    tags: ['Kind', 'Familienkasse'],
    fields: [
      text('familienkasse', 'Familienkasse', 'Familienkasse, die den Bescheid ausstellt.', must),
      text(
        'kindergeldnummer',
        'Kindergeldnummer',
        'Nummer, die alle Schreiben der Familienkasse tragen.',
        {
          role: 'reference',
        }
      ),
      text('kind', 'Kind', 'Kind oder Kinder, für die gezahlt wird.'),
      date('datum', 'Datum des Bescheids', 'Datum, das auf dem Bescheid steht.', must),
      money('betrag', 'Betrag im Monat', 'Monatliche Zahlung.', { role: 'receivable' }),
      date('bis', 'Bewilligt bis', 'Ende der Zahlung, zum Beispiel zum 18. Geburtstag.', {
        role: 'term_end',
      }),
      date(
        'nachweis_bis',
        'Nachweis bis',
        'Letzter Tag, um angeforderte Unterlagen einzureichen.',
        {
          role: 'deadline',
        }
      ),
    ],
  }),
  schema({
    id: 'betreuungsvertrag',
    name: 'Kita- und Betreuungsvertrag',
    icon: 'file-signature',
    category: 'familie',
    description: 'Verträge mit Kita, Tagespflege oder Hort mit Beitrag und Kündigungsfrist.',
    tags: ['Kind', 'Fristen'],
    fields: [
      text('einrichtung', 'Einrichtung', 'Kita, Tagespflege oder Hort.', must),
      text('kind', 'Kind', 'Name des Kindes.', must),
      date('beginn', 'Beginn', 'Erster Tag der Betreuung.', must),
      date('ende', 'Ende', 'Letzter Tag der Betreuung, falls vereinbart.', { role: 'term_end' }),
      text('umfang', 'Betreuungsumfang', 'Vereinbarte Stunden je Tag oder Woche.', {
        examples: ['35 Stunden je Woche'],
      }),
      money('beitrag', 'Beitrag im Monat', 'Monatlicher Elternbeitrag.', { role: 'payable' }),
      money(
        'essensgeld',
        'Essensgeld',
        'Monatlicher Betrag für Verpflegung, falls getrennt genannt.'
      ),
      text(
        'kuendigungsfrist',
        'Kündigungsfrist',
        'Frist, mit der die Betreuung gekündigt werden kann.'
      ),
    ],
  }),
  schema({
    id: 'elternbrief',
    name: 'Elternbrief',
    icon: 'calendar-clock',
    category: 'familie',
    description: 'Schreiben von Kita und Schule mit Termin, Rückmeldung und Kosten.',
    tags: ['Kind', 'Schule'],
    fields: [
      text('einrichtung', 'Schule oder Kita', 'Schule oder Kita, die schreibt.', must),
      text('kind', 'Kind oder Klasse', 'Kind, Klasse oder Gruppe, um die es geht.'),
      text(
        'anlass',
        'Anlass',
        'Worum es geht, zum Beispiel Elternabend, Ausflug oder Schließtage.',
        must
      ),
      date('datum', 'Datum', 'Datum des Schreibens.'),
      date('termin', 'Termin', 'Tag der Veranstaltung.', { role: 'appointment' }),
      date('rueckmeldung_bis', 'Rückmeldung bis', 'Letzter Tag für Antwort oder Einwilligung.', {
        role: 'deadline',
      }),
      money('kosten', 'Kosten', 'Betrag, den die Eltern zahlen sollen.', { role: 'payable' }),
    ],
  }),
  schema({
    id: 'schulzeugnis',
    name: 'Schulzeugnis',
    icon: 'file-text',
    category: 'familie',
    description: 'Halbjahres-, Jahres- und Abschlusszeugnisse der Kinder.',
    tags: ['Kind', 'Schule'],
    fields: [
      text('kind', 'Schülerin oder Schüler', 'Kind, für das das Zeugnis ausgestellt ist.', must),
      text('schule', 'Schule', 'Name der Schule.', must),
      text('klasse', 'Klasse', 'Klasse oder Jahrgangsstufe.', { examples: ['4b'] }),
      text('zeitraum', 'Schuljahr', 'Schuljahr und Halbjahr.', {
        ...must,
        examples: ['2026/27, 1. Halbjahr'],
      }),
      text('art', 'Art des Zeugnisses', 'Halbjahreszeugnis, Jahreszeugnis oder Abschlusszeugnis.'),
      date('datum', 'Ausgestellt am', 'Datum des Zeugnisses.'),
      text('durchschnitt', 'Notendurchschnitt', 'Durchschnitt der Noten, falls angegeben.'),
    ],
  }),
  schema({
    id: 'vorsorgeuntersuchung',
    name: 'Vorsorgeuntersuchung und Impfung',
    icon: 'heart-pulse',
    category: 'familie',
    description: 'Nachweise über Vorsorgeuntersuchungen und Impfungen mit dem nächsten Termin.',
    tags: ['Kind', 'Gesundheit'],
    fields: [
      text('person', 'Person', 'Kind oder Erwachsener, der untersucht oder geimpft wurde.', must),
      text('art', 'Untersuchung oder Impfung', 'Bezeichnung der Untersuchung oder Impfung.', {
        ...must,
        examples: ['U7', 'Tetanus'],
      }),
      date('datum', 'Datum', 'Tag der Untersuchung oder Impfung.', must),
      text('praxis', 'Praxis', 'Praxis, die untersucht oder geimpft hat.'),
      date(
        'naechster_termin',
        'Nächster Termin',
        'Tag der nächsten Untersuchung oder Auffrischung.',
        {
          role: 'appointment',
        }
      ),
    ],
  }),
  schema({
    id: 'vollmacht',
    name: 'Vollmacht und Patientenverfügung',
    icon: 'file-signature',
    category: 'familie',
    description:
      'Vorsorgevollmachten, Betreuungs- und Patientenverfügungen und wo das Original liegt.',
    tags: ['Vorsorge', 'Familie'],
    fields: [
      text(
        'art',
        'Art',
        'Vorsorgevollmacht, Betreuungsverfügung, Patientenverfügung oder Bankvollmacht.',
        {
          ...must,
          examples: ['Vorsorgevollmacht'],
        }
      ),
      text('person', 'Ausgestellt von', 'Person, für die die Vollmacht oder Verfügung gilt.', must),
      text('bevollmaechtigt', 'Bevollmächtigte Person', 'Person, die handeln darf.'),
      date('datum', 'Datum', 'Tag der Unterschrift oder der letzten Bestätigung.', must),
      text('notariat', 'Notariat', 'Notariat, das beurkundet oder beglaubigt hat.'),
      text(
        'registernummer',
        'Registernummer',
        'Nummer im Zentralen Vorsorgeregister oder im Urkundenverzeichnis.'
      ),
      text('original', 'Aufbewahrungsort', 'Wo das Original liegt, falls angegeben.'),
    ],
  }),
  schema({
    id: 'testament',
    name: 'Testament und Erbschein',
    icon: 'file-signature',
    category: 'familie',
    description: 'Testamente, Erbverträge und Schreiben des Nachlassgerichts.',
    tags: ['Vorsorge', 'Erbe'],
    fields: [
      text('art', 'Art', 'Testament, Erbvertrag, Erbschein oder Eröffnungsprotokoll.', {
        ...must,
        examples: ['Erbschein'],
      }),
      text('erblasser', 'Erblasser', 'Person, deren Nachlass geregelt wird.', must),
      text('erben', 'Erben', 'Genannte Erben, mit Anteil, falls angegeben.'),
      date('datum', 'Datum', 'Datum der Unterschrift oder des Schreibens.', must),
      text(
        'gericht',
        'Nachlassgericht oder Notariat',
        'Stelle, die beurkundet, verwahrt oder ausstellt.'
      ),
      text('aktenzeichen', 'Aktenzeichen', 'Aktenzeichen des Nachlassgerichts.', {
        role: 'reference',
      }),
    ],
  }),

  // Owning, building and renting a home
  schema({
    id: 'immobilienkauf',
    name: 'Immobilienkaufvertrag',
    icon: 'house',
    category: 'immobilien',
    description:
      'Notarielle Kaufverträge für Haus, Wohnung oder Grundstück mit Kaufpreis und Übergabe.',
    tags: ['Immobilien', 'Kauf'],
    fields: [
      text('objekt', 'Immobilie', 'Adresse von Haus, Wohnung oder Grundstück.', must),
      text('verkaeufer', 'Verkäufer', 'Person oder Firma, die verkauft.', must),
      text('kaeufer', 'Käufer', 'Person oder Personen, die kaufen.', must),
      money('kaufpreis', 'Kaufpreis', 'Vereinbarter Kaufpreis ohne Nebenkosten.', must),
      date('datum', 'Datum der Beurkundung', 'Tag, an dem der Vertrag beurkundet wurde.', must),
      text('notariat', 'Notariat', 'Notariat, das den Vertrag beurkundet hat.'),
      text(
        'urkundennummer',
        'Urkundennummer',
        'Nummer der Urkunde; spätere Schreiben des Notariats nennen sie auch.',
        {
          examples: ['418/2026'],
          role: 'reference',
        }
      ),
      date(
        'zahlung_bis',
        'Kaufpreis fällig am',
        'Tag, bis zu dem gezahlt werden muss, falls als Datum genannt.',
        {
          role: 'due',
        }
      ),
      date('uebergabe', 'Übergabe', 'Tag, an dem Besitz, Nutzen und Lasten übergehen.', {
        role: 'appointment',
      }),
      number('flaeche', 'Fläche in m²', 'Grundstücks- oder Wohnfläche laut Vertrag.'),
    ],
  }),
  schema({
    id: 'grundbuchauszug',
    name: 'Grundbuchauszug',
    icon: 'landmark',
    category: 'immobilien',
    description:
      'Auszüge und Mitteilungen des Grundbuchamts mit Eigentümer, Flurstück und Belastungen.',
    tags: ['Immobilien'],
    fields: [
      text('grundbuchamt', 'Grundbuchamt', 'Amtsgericht, das das Grundbuch führt.', must),
      text('blatt', 'Grundbuchblatt', 'Grundbuch und Blattnummer.', {
        ...must,
        examples: ['Musterstadt, Blatt 1204'],
      }),
      text('flurstueck', 'Flur und Flurstück', 'Gemarkung, Flur und Flurstück.'),
      text('eigentuemer', 'Eigentümer', 'Eingetragene Eigentümer aus Abteilung I.'),
      text(
        'lasten',
        'Lasten und Beschränkungen',
        'Einträge aus Abteilung II, zum Beispiel ein Wegerecht.'
      ),
      money('grundschuld', 'Grundschuld', 'Eingetragener Betrag aus Abteilung III.'),
      date('stand', 'Stand', 'Datum des Auszugs.', must),
    ],
  }),
  schema({
    id: 'immobiliendarlehen',
    name: 'Immobiliendarlehen',
    icon: 'hand-coins',
    category: 'immobilien',
    description:
      'Darlehensverträge und Jahreskontoauszüge der Baufinanzierung mit Ende der Zinsbindung.',
    tags: ['Finanzierung', 'Fristen'],
    fields: [
      text('bank', 'Bank', 'Bank oder Bausparkasse, die das Darlehen gibt.', must),
      text(
        'darlehensnummer',
        'Darlehensnummer',
        'Nummer des Darlehens; alle Schreiben dazu tragen sie.',
        {
          ...must,
          role: 'reference',
        }
      ),
      money('darlehenssumme', 'Darlehenssumme', 'Vereinbarter Darlehensbetrag.'),
      number(
        'zinssatz',
        'Sollzins in Prozent',
        'Gebundener Sollzinssatz im Jahr, z. B. 3,4 für 3,4 %.'
      ),
      money('rate', 'Rate im Monat', 'Monatliche Rate aus Zins und Tilgung.', { role: 'payable' }),
      date('zinsbindung_bis', 'Zinsbindung bis', 'Letzter Tag, an dem der Zinssatz fest ist.', {
        role: 'term_end',
      }),
      money('restschuld', 'Restschuld', 'Offener Betrag zum genannten Stichtag.'),
      date('stand', 'Stand', 'Datum des Vertrags oder Stichtag des Auszugs.'),
    ],
  }),
  schema({
    id: 'energieausweis',
    name: 'Energieausweis',
    icon: 'zap',
    category: 'immobilien',
    description: 'Energieausweise für Wohngebäude mit Kennwert, Klasse und Gültigkeit.',
    tags: ['Immobilien', 'Energie'],
    fields: [
      text('objekt', 'Gebäude', 'Adresse des Gebäudes.', must),
      text('registriernummer', 'Registriernummer', 'Registriernummer des Ausweises.'),
      text('art', 'Art des Ausweises', 'Bedarfsausweis oder Verbrauchsausweis.', {
        examples: ['Bedarfsausweis'],
      }),
      number(
        'kennwert',
        'Endenergie in kWh/(m²·a)',
        'Endenergiebedarf oder Endenergieverbrauch im Jahr.'
      ),
      text('klasse', 'Energieeffizienzklasse', 'Klasse von A+ bis H.', { examples: ['D'] }),
      text('baujahr', 'Baujahr', 'Baujahr des Gebäudes.'),
      text('energietraeger', 'Energieträger', 'Womit geheizt wird.', { examples: ['Erdgas'] }),
      date('gueltig_bis', 'Gültig bis', 'Letzter Tag der Gültigkeit.', {
        ...must,
        role: 'valid_until',
      }),
    ],
  }),
  schema({
    id: 'wartung',
    name: 'Wartung und Prüfung am Haus',
    icon: 'wrench',
    category: 'immobilien',
    description:
      'Protokolle zu Heizung, Schornstein, Rauchmeldern und anderen Anlagen mit dem nächsten Termin.',
    tags: ['Haus', 'Fristen'],
    fields: [
      text('anlage', 'Anlage', 'Was gewartet oder geprüft wurde.', {
        ...must,
        examples: ['Gasheizung', 'Schornstein'],
      }),
      text('betrieb', 'Betrieb', 'Fachbetrieb oder Schornsteinfeger.', must),
      text('objekt', 'Gebäude', 'Adresse oder Gebäudeteil.'),
      date('datum', 'Datum', 'Tag der Wartung oder Prüfung.', must),
      text('ergebnis', 'Ergebnis', 'In Ordnung oder festgestellte Mängel.'),
      date('maengel_bis', 'Mängel beseitigen bis', 'Frist für die genannten Mängel.', {
        role: 'deadline',
      }),
      date(
        'naechster_termin',
        'Nächster Termin',
        'Tag, an dem die nächste Wartung oder Prüfung fällig ist.',
        {
          role: 'appointment',
        }
      ),
    ],
  }),
  schema({
    id: 'grundbesitzabgaben',
    name: 'Bescheid über Grundbesitzabgaben',
    icon: 'landmark',
    category: 'immobilien',
    description:
      'Bescheide der Gemeinde über Müll, Abwasser und Straßenreinigung, oft zusammen mit der Grundsteuer.',
    tags: ['Haus', 'Gemeinde'],
    fields: [
      text('gemeinde', 'Gemeinde', 'Gemeinde oder Zweckverband, der den Bescheid ausstellt.', must),
      text(
        'kassenzeichen',
        'Kassenzeichen',
        'Kassen- oder Aktenzeichen, das bei der Zahlung angegeben wird.',
        {
          role: 'reference',
        }
      ),
      text('objekt', 'Grundstück', 'Adresse des Grundstücks.'),
      date('datum', 'Datum des Bescheids', 'Datum, das auf dem Bescheid steht.', must),
      money('jahresbetrag', 'Jahresbetrag', 'Summe aller Abgaben für das Jahr.', must),
      money('muell', 'Müllabfuhr', 'Anteil für die Abfallentsorgung.'),
      money('abwasser', 'Abwasser', 'Anteil für Schmutz- und Niederschlagswasser.'),
      money('rate', 'Nächste Rate', 'Betrag, der als Nächstes zu zahlen ist.', { role: 'payable' }),
      date(
        'faelligkeit',
        'Nächste Rate fällig am',
        'Tag, bis zu dem die nächste Rate zu zahlen ist.',
        {
          role: 'due',
        }
      ),
    ],
  }),
  schema({
    id: 'baugenehmigung',
    name: 'Baugenehmigung',
    icon: 'hammer',
    category: 'immobilien',
    description: 'Genehmigungen und Bauvorbescheide mit Aktenzeichen, Auflagen und Gültigkeit.',
    tags: ['Haus', 'Bau'],
    fields: [
      text('behoerde', 'Bauaufsicht', 'Behörde, die genehmigt.', must),
      text(
        'aktenzeichen',
        'Aktenzeichen',
        'Aktenzeichen des Bauantrags; alle Schreiben dazu tragen es.',
        {
          ...must,
          role: 'reference',
        }
      ),
      text('vorhaben', 'Vorhaben', 'Was gebaut oder geändert werden darf.', {
        ...must,
        examples: ['Anbau eines Wintergartens'],
      }),
      text('objekt', 'Grundstück', 'Adresse oder Flurstück.'),
      date('datum', 'Datum', 'Datum der Genehmigung.', must),
      date('gueltig_bis', 'Gültig bis', 'Letzter Tag, bis zu dem mit dem Bau begonnen sein muss.', {
        role: 'valid_until',
      }),
      text('auflagen', 'Auflagen', 'Bedingungen und Auflagen in Kurzform.'),
      money('gebuehr', 'Gebühr', 'Gebühr für die Genehmigung.', { role: 'payable' }),
    ],
  }),
  schema({
    id: 'hausgeldabrechnung',
    name: 'Hausgeldabrechnung',
    icon: 'building-2',
    category: 'immobilien',
    description:
      'Jahresabrechnungen und Wirtschaftspläne der Eigentümergemeinschaft mit Ergebnis und neuem Hausgeld.',
    tags: ['Wohnung', 'Eigentum'],
    fields: [
      text('verwaltung', 'Hausverwaltung', 'Verwaltung, die abrechnet.', must),
      text('objekt', 'Wohnung', 'Adresse und Nummer der Wohnung.', must),
      date(
        'zeitraum_bis',
        'Abrechnungszeitraum bis',
        'Letzter Tag des Abrechnungszeitraums.',
        must
      ),
      money('kosten', 'Anteil an den Kosten', 'Kosten, die auf die Wohnung entfallen.'),
      money(
        'ergebnis',
        'Nachzahlung oder Guthaben',
        'Positiv bei Nachzahlung, negativ bei Guthaben.',
        must
      ),
      date('faelligkeit', 'Fällig am', 'Tag, bis zu dem eine Nachzahlung zu zahlen ist.', {
        role: 'due',
      }),
      money(
        'hausgeld_neu',
        'Neues Hausgeld im Monat',
        'Monatliches Hausgeld laut Wirtschaftsplan.'
      ),
      money('ruecklage', 'Anteil an der Rücklage', 'Anteil der Wohnung an der Erhaltungsrücklage.'),
    ],
  }),
  schema({
    id: 'mieterhoehung',
    name: 'Mieterhöhung',
    icon: 'house',
    category: 'immobilien',
    description:
      'Schreiben zur Mietanpassung mit alter und neuer Miete und Frist für die Zustimmung.',
    tags: ['Wohnung', 'Fristen'],
    fields: [
      text('vermieter', 'Vermieter', 'Person oder Firma, die die Miete erhöht.', must),
      text('objekt', 'Mietobjekt', 'Adresse und Lage der Wohnung.'),
      date('datum', 'Datum des Schreibens', 'Datum, das auf dem Schreiben steht.', must),
      money('miete_alt', 'Bisherige Kaltmiete', 'Monatliche Kaltmiete vor der Erhöhung.'),
      money('miete_neu', 'Neue Kaltmiete', 'Monatliche Kaltmiete nach der Erhöhung.', must),
      date('gilt_ab', 'Gilt ab', 'Tag, ab dem die neue Miete gelten soll.', must),
      date(
        'zustimmung_bis',
        'Zustimmung bis',
        'Letzter Tag für die Zustimmung, falls als Datum genannt.',
        {
          role: 'deadline',
        }
      ),
      text('begruendung', 'Begründung', 'Mietspiegel, Modernisierung, Staffel oder Index.', {
        examples: ['Mietspiegel'],
      }),
    ],
  }),
  schema({
    id: 'wohnungsuebergabe',
    name: 'Wohnungsübergabe',
    icon: 'file-signature',
    category: 'immobilien',
    description: 'Protokolle bei Einzug und Auszug mit Zählerständen, Schlüsseln und Mängeln.',
    tags: ['Wohnung', 'Umzug'],
    fields: [
      text('objekt', 'Wohnung', 'Adresse und Lage der Wohnung.', must),
      date('datum', 'Datum der Übergabe', 'Tag der Übergabe.', must),
      text('anlass', 'Anlass', 'Einzug oder Auszug.', { examples: ['Auszug'] }),
      text('vermieter', 'Vermieter', 'Vermieter oder Hausverwaltung.'),
      text('mieter', 'Mieter', 'Person, die ein- oder auszieht.'),
      text('maengel', 'Mängel', 'Im Protokoll genannte Schäden und offene Arbeiten.'),
      text('schluessel', 'Schlüssel', 'Zahl und Art der übergebenen Schlüssel.'),
      text('zaehlerstaende', 'Zählerstände', 'Strom, Gas, Wasser und Heizung bei der Übergabe.'),
    ],
  }),

  // Car
  schema({
    id: 'fahrzeugschein',
    name: 'Fahrzeugschein und Fahrzeugbrief',
    icon: 'car',
    category: 'fahrzeug',
    description: 'Zulassungsbescheinigung Teil I und Teil II mit den Daten des Fahrzeugs.',
    tags: ['Auto', 'Zulassung'],
    fields: [
      text('kennzeichen', 'Kennzeichen', 'Amtliches Kennzeichen, Feld A.', {
        ...must,
        examples: ['MU-ST 123'],
      }),
      text(
        'halter',
        'Halter',
        'Person oder Firma, auf die das Fahrzeug zugelassen ist, Felder C.1.1 und C.1.2.'
      ),
      text(
        'fahrzeug',
        'Marke und Modell',
        'Marke und Handelsbezeichnung, Felder D.1 und D.3.',
        must
      ),
      text('fin', 'Fahrzeug-Identifizierungsnummer', 'Nummer mit 17 Stellen, Feld E.', {
        role: 'reference',
      }),
      date('erstzulassung', 'Erstzulassung', 'Datum der ersten Zulassung, Feld B.'),
      text('kraftstoff', 'Kraftstoff', 'Kraftstoffart oder Energiequelle, Feld P.3.', {
        examples: ['Benzin', 'Elektro'],
      }),
      number('leistung', 'Leistung in kW', 'Nennleistung, Feld P.2.'),
      text(
        'schluesselnummern',
        'Schlüsselnummern',
        'Hersteller- und Typschlüsselnummer (HSN und TSN).'
      ),
    ],
  }),
  schema({
    id: 'fahrzeugkauf',
    name: 'Kaufvertrag für ein Fahrzeug',
    icon: 'car',
    category: 'fahrzeug',
    description: 'Kauf oder Verkauf von Auto, Motorrad oder Anhänger, vom Händler oder von privat.',
    tags: ['Auto', 'Kauf'],
    fields: [
      text('verkaeufer', 'Verkäufer', 'Person oder Autohaus, das verkauft.', must),
      text('kaeufer', 'Käufer', 'Person, die kauft.', must),
      text('fahrzeug', 'Marke und Modell', 'Bezeichnung des Fahrzeugs.', must),
      text('fin', 'Fahrzeug-Identifizierungsnummer', 'Nummer mit 17 Stellen.', {
        role: 'reference',
      }),
      date('datum', 'Kaufdatum', 'Datum des Vertrags.', must),
      money('preis', 'Kaufpreis', 'Vereinbarter Preis.', must),
      number('kilometerstand', 'Kilometerstand', 'Kilometerstand beim Kauf.'),
      text('maengel', 'Bekannte Mängel', 'Im Vertrag genannte Mängel und Unfallschäden.'),
      date(
        'garantie_bis',
        'Garantie bis',
        'Ende von Garantie oder Gewährleistung, falls als Datum genannt.',
        {
          role: 'valid_until',
        }
      ),
    ],
  }),
  schema({
    id: 'hauptuntersuchung',
    name: 'Hauptuntersuchung',
    icon: 'gauge',
    category: 'fahrzeug',
    description: 'Prüfberichte von TÜV, DEKRA, GTÜ und anderen mit Ergebnis und nächster Prüfung.',
    tags: ['Auto', 'Fristen'],
    fields: [
      text('pruefstelle', 'Prüfstelle', 'Organisation, die geprüft hat.', must),
      text('kennzeichen', 'Kennzeichen', 'Amtliches Kennzeichen des Fahrzeugs.', must),
      date('datum', 'Datum der Prüfung', 'Tag der Untersuchung.', must),
      number('kilometerstand', 'Kilometerstand', 'Kilometerstand bei der Prüfung.'),
      text('ergebnis', 'Ergebnis', 'Ohne Mängel, geringe Mängel oder erhebliche Mängel.', {
        examples: ['Ohne festgestellte Mängel'],
      }),
      date(
        'nachpruefung_bis',
        'Nachprüfung bis',
        'Letzter Tag für die Nachprüfung bei erheblichen Mängeln.',
        {
          role: 'deadline',
        }
      ),
      date(
        'naechste_hu',
        'Nächste Hauptuntersuchung',
        'Letzter Tag des Monats, in dem die nächste Prüfung fällig ist.',
        {
          ...must,
          role: 'deadline',
        }
      ),
      money('gebuehr', 'Gebühr', 'Kosten der Prüfung.'),
    ],
  }),
  schema({
    id: 'kfz_steuerbescheid',
    name: 'Kfz-Steuerbescheid',
    icon: 'landmark',
    category: 'fahrzeug',
    description: 'Bescheide des Hauptzollamts über die Kraftfahrzeugsteuer.',
    tags: ['Auto', 'Steuer'],
    fields: [
      text('hauptzollamt', 'Hauptzollamt', 'Hauptzollamt, das den Bescheid ausstellt.', must),
      text('kassenzeichen', 'Kassenzeichen', 'Kassenzeichen oder Steuernummer des Bescheids.', {
        role: 'reference',
      }),
      text('kennzeichen', 'Kennzeichen', 'Amtliches Kennzeichen des Fahrzeugs.', must),
      date('datum', 'Datum des Bescheids', 'Datum, das auf dem Bescheid steht.'),
      money('jahressteuer', 'Steuer im Jahr', 'Jährlicher Steuerbetrag.', {
        ...must,
        role: 'payable',
      }),
      date(
        'faelligkeit',
        'Fällig am',
        'Tag, an dem die Steuer zu zahlen ist oder abgebucht wird.',
        {
          role: 'due',
        }
      ),
    ],
  }),
  schema({
    id: 'bussgeldbescheid',
    name: 'Verwarnung und Bußgeldbescheid',
    icon: 'car',
    category: 'fahrzeug',
    description:
      'Anhörungen, Verwarnungen und Bußgelder im Straßenverkehr mit Zahlungs- und Einspruchsfrist.',
    tags: ['Auto', 'Fristen'],
    fields: [
      text('behoerde', 'Behörde', 'Bußgeldstelle oder Ordnungsamt.', must),
      text(
        'aktenzeichen',
        'Aktenzeichen',
        'Aktenzeichen, das bei Zahlung und Antwort angegeben wird.',
        {
          ...must,
          role: 'reference',
        }
      ),
      text('kennzeichen', 'Kennzeichen', 'Kennzeichen des betroffenen Fahrzeugs.'),
      date('tatzeit', 'Tag des Verstoßes', 'Tag, an dem der Verstoß festgestellt wurde.'),
      text('vorwurf', 'Vorwurf', 'Was vorgeworfen wird.', { examples: ['Parken ohne Parkschein'] }),
      money('betrag', 'Betrag', 'Zu zahlender Betrag mit Gebühren und Auslagen.', {
        role: 'payable',
      }),
      number('punkte', 'Punkte', 'Punkte im Fahreignungsregister, falls genannt.'),
      date('zahlung_bis', 'Zahlbar bis', 'Letzter Tag für die Zahlung.', { role: 'due' }),
      date(
        'einspruch_bis',
        'Antwort oder Einspruch bis',
        'Letzter Tag für Anhörung oder Einspruch, falls als Datum genannt.',
        {
          role: 'deadline',
        }
      ),
    ],
  }),
  schema({
    id: 'schadenmeldung',
    name: 'Schadenmeldung',
    icon: 'shield',
    category: 'vertraege',
    description:
      'Unfälle und Schäden bei Auto, Haus oder Haftpflicht, von der Meldung bis zur Zahlung.',
    tags: ['Versicherung', 'Auto'],
    fields: [
      text('versicherer', 'Versicherer', 'Versicherung, die den Schaden bearbeitet.', must),
      text(
        'schadennummer',
        'Schadennummer',
        'Nummer des Schadens; alle Schreiben dazu tragen sie.',
        {
          ...must,
          role: 'reference',
        }
      ),
      text('versicherungsnummer', 'Versicherungsnummer', 'Nummer des Versicherungsvertrags.'),
      date('schadentag', 'Schadentag', 'Tag, an dem der Schaden entstanden ist.', must),
      text('schaden', 'Schaden', 'Kurze Beschreibung, was passiert ist.'),
      money('schadenhoehe', 'Schadenhöhe', 'Geschätzte oder festgestellte Höhe des Schadens.'),
      money('erstattung', 'Erstattung', 'Betrag, den die Versicherung zahlt.', {
        role: 'receivable',
      }),
      date(
        'unterlagen_bis',
        'Unterlagen bis',
        'Letzter Tag, um angeforderte Unterlagen einzureichen.',
        {
          role: 'deadline',
        }
      ),
    ],
  }),

  // Tax office
  schema({
    id: 'steuerbescheid',
    name: 'Einkommensteuerbescheid',
    icon: 'landmark',
    category: 'privat',
    description: 'Bescheide des Finanzamts mit Erstattung oder Nachzahlung und Einspruchsfrist.',
    tags: ['Finanzamt', 'Fristen'],
    fields: [
      text('finanzamt', 'Finanzamt', 'Finanzamt, das den Bescheid ausstellt.', must),
      text('steuernummer', 'Steuernummer', 'Steuernummer aus dem Kopf des Bescheids.', {
        ...must,
        role: 'reference',
      }),
      text('steuerjahr', 'Steuerjahr', 'Jahr, für das die Steuer festgesetzt wird.', {
        ...must,
        examples: ['2025'],
      }),
      date('datum', 'Datum des Bescheids', 'Datum, das auf dem Bescheid steht.', must),
      money(
        'einkommen',
        'Zu versteuerndes Einkommen',
        'Betrag, nach dem die Steuer berechnet wird.'
      ),
      money(
        'einkommensteuer',
        'Festgesetzte Einkommensteuer',
        'Einkommensteuer für das Jahr ohne Zuschläge.'
      ),
      money('erstattung', 'Erstattung', 'Betrag, den das Finanzamt zurückzahlt.', {
        role: 'receivable',
      }),
      money('nachzahlung', 'Nachzahlung', 'Betrag, der noch zu zahlen ist.', { role: 'payable' }),
      date('faelligkeit', 'Nachzahlung fällig am', 'Letzter Tag für die Nachzahlung.', {
        role: 'due',
      }),
      date(
        'einspruch_bis',
        'Einspruch bis',
        'Letzter Tag für den Einspruch, falls als Datum genannt.',
        {
          role: 'deadline',
        }
      ),
    ],
  }),
  schema({
    id: 'steuervorauszahlung',
    name: 'Vorauszahlungsbescheid',
    icon: 'calendar-clock',
    category: 'privat',
    description: 'Vorauszahlungen zur Einkommensteuer mit Betrag und nächstem Termin.',
    tags: ['Finanzamt', 'Cashflow'],
    fields: [
      text('finanzamt', 'Finanzamt', 'Finanzamt, das den Bescheid ausstellt.', must),
      text('steuernummer', 'Steuernummer', 'Steuernummer aus dem Kopf des Bescheids.', {
        role: 'reference',
      }),
      date('datum', 'Datum des Bescheids', 'Datum, das auf dem Bescheid steht.', must),
      date('gilt_ab', 'Gilt ab', 'Erster Termin, für den die neuen Beträge gelten.'),
      money('betrag', 'Betrag je Termin', 'Summe, die je Vierteljahr zu zahlen ist.', {
        ...must,
        role: 'payable',
      }),
      date('faelligkeit', 'Nächste Zahlung am', 'Nächster Termin, an dem zu zahlen ist.', {
        role: 'due',
      }),
      text('termine', 'Alle Termine', 'Alle im Bescheid genannten Termine.', {
        examples: ['10.3., 10.6., 10.9., 10.12.'],
      }),
    ],
  }),
  schema({
    id: 'finanzamt_schreiben',
    name: 'Schreiben vom Finanzamt',
    icon: 'landmark',
    category: 'privat',
    description:
      'Rückfragen, Erinnerungen, Mahnungen und Fristverlängerungen mit dem Tag der Antwort.',
    tags: ['Finanzamt', 'Fristen'],
    fields: [
      text('finanzamt', 'Finanzamt', 'Finanzamt, das schreibt.', must),
      text('steuernummer', 'Steuernummer', 'Steuernummer oder Aktenzeichen des Schreibens.', {
        role: 'reference',
      }),
      date('datum', 'Datum', 'Datum des Schreibens.', must),
      text('anliegen', 'Anliegen', 'Worum es geht.', {
        ...must,
        examples: ['Belege nachreichen', 'Erinnerung an die Steuererklärung'],
      }),
      text('zeitraum', 'Steuerjahr oder Zeitraum', 'Jahr oder Zeitraum, um den es geht.'),
      date('antwort_bis', 'Antwort bis', 'Letzter Tag für Antwort oder Abgabe.', {
        role: 'deadline',
      }),
      money('betrag', 'Betrag', 'Geforderter Betrag, zum Beispiel bei einer Mahnung.', {
        role: 'payable',
      }),
    ],
  }),
  schema({
    id: 'lohnsteuerbescheinigung',
    name: 'Lohnsteuerbescheinigung',
    icon: 'wallet',
    category: 'privat',
    description: 'Jährliche Bescheinigung des Arbeitgebers für die Steuererklärung.',
    tags: ['Steuer', 'Arbeit'],
    fields: [
      text('arbeitgeber', 'Arbeitgeber', 'Arbeitgeber, der die Bescheinigung ausstellt.', must),
      text('person', 'Person', 'Person, für die die Bescheinigung gilt.', must),
      text('steuerjahr', 'Steuerjahr', 'Kalenderjahr der Bescheinigung.', {
        ...must,
        examples: ['2025'],
      }),
      money('brutto', 'Bruttoarbeitslohn', 'Steuerpflichtiger Bruttoarbeitslohn, Zeile 3.', must),
      money('lohnsteuer', 'Lohnsteuer', 'Einbehaltene Lohnsteuer, Zeile 4.', must),
      money(
        'solidaritaetszuschlag',
        'Solidaritätszuschlag',
        'Einbehaltener Solidaritätszuschlag, Zeile 5.'
      ),
      money('kirchensteuer', 'Kirchensteuer', 'Einbehaltene Kirchensteuer, falls angegeben.'),
      money(
        'rentenversicherung',
        'Beitrag zur Rentenversicherung',
        'Anteil der beschäftigten Person.'
      ),
    ],
  }),
  schema({
    id: 'steuerbescheinigung',
    name: 'Steuerbescheinigung der Bank',
    icon: 'landmark',
    category: 'privat',
    description: 'Jahressteuerbescheinigungen über Zinsen, Dividenden und einbehaltene Steuern.',
    tags: ['Steuer', 'Kapitalerträge'],
    fields: [
      text('bank', 'Bank oder Broker', 'Institut, das die Bescheinigung ausstellt.', must),
      text('steuerjahr', 'Steuerjahr', 'Kalenderjahr der Bescheinigung.', {
        ...must,
        examples: ['2025'],
      }),
      money('kapitalertraege', 'Kapitalerträge', 'Höhe der Kapitalerträge.', must),
      money(
        'sparerpauschbetrag',
        'Genutzter Sparer-Pauschbetrag',
        'In Anspruch genommener Betrag.'
      ),
      money('kapitalertragsteuer', 'Kapitalertragsteuer', 'Einbehaltene Kapitalertragsteuer.'),
      money('solidaritaetszuschlag', 'Solidaritätszuschlag', 'Einbehaltener Solidaritätszuschlag.'),
      money(
        'verluste',
        'Nicht ausgeglichene Verluste',
        'Verluste, die noch verrechnet werden können.'
      ),
    ],
  }),

  // Social security and authorities
  schema({
    id: 'sv_meldung',
    name: 'Meldung zur Sozialversicherung',
    icon: 'shield',
    category: 'soziales',
    description:
      'Meldebescheinigungen des Arbeitgebers mit Zeitraum und Entgelt, wichtig für die spätere Rente.',
    tags: ['Rente', 'Arbeit'],
    fields: [
      text('person', 'Person', 'Person, für die gemeldet wurde.', must),
      text(
        'versicherungsnummer',
        'Versicherungsnummer',
        'Nummer der Rentenversicherung (Sozialversicherungsnummer).',
        {
          ...must,
          role: 'reference',
        }
      ),
      text('arbeitgeber', 'Arbeitgeber', 'Arbeitgeber, der gemeldet hat.', must),
      text('grund', 'Grund der Meldung', 'Anmeldung, Abmeldung oder Jahresmeldung.', {
        examples: ['Jahresmeldung'],
      }),
      date('von', 'Beschäftigt von', 'Beginn des gemeldeten Zeitraums.', must),
      date('bis', 'Beschäftigt bis', 'Ende des gemeldeten Zeitraums.'),
      money('entgelt', 'Beitragspflichtiges Entgelt', 'Gemeldetes Bruttoentgelt im Zeitraum.'),
      text('krankenkasse', 'Krankenkasse', 'Krankenkasse, an die gemeldet wurde.'),
    ],
  }),
  schema({
    id: 'renteninformation',
    name: 'Renteninformation',
    icon: 'hand-coins',
    category: 'soziales',
    description:
      'Schreiben der Rentenversicherung mit erreichter und erwarteter Rente, Jahr für Jahr vergleichbar.',
    tags: ['Rente', 'Vorsorge'],
    fields: [
      text('traeger', 'Rentenversicherung', 'Träger, der das Schreiben ausstellt.', must),
      text(
        'versicherungsnummer',
        'Versicherungsnummer',
        'Nummer der Rentenversicherung (Sozialversicherungsnummer).',
        {
          role: 'reference',
        }
      ),
      text('person', 'Person', 'Versicherte Person.', must),
      date('datum', 'Datum', 'Datum des Schreibens.', must),
      date(
        'rentenbeginn',
        'Beginn der Regelaltersrente',
        'Tag, ab dem die Regelaltersrente gezahlt werden kann.'
      ),
      money(
        'rente_bisher',
        'Bisher erreichte Rente',
        'Monatliche Altersrente nach den bisherigen Beiträgen.'
      ),
      money(
        'rente_erwartet',
        'Erwartete Rente',
        'Monatliche Altersrente ohne Rentenanpassung, wenn die Beiträge gleich bleiben.',
        must
      ),
      money(
        'erwerbsminderung',
        'Rente bei voller Erwerbsminderung',
        'Monatliche Rente bei voller Erwerbsminderung.'
      ),
      number('entgeltpunkte', 'Entgeltpunkte', 'Bisher erworbene Entgeltpunkte.'),
    ],
  }),
  schema({
    id: 'rentenbescheid',
    name: 'Rentenbescheid',
    icon: 'hand-coins',
    category: 'soziales',
    description: 'Bescheide über Altersrente, Erwerbsminderungsrente oder Hinterbliebenenrente.',
    tags: ['Rente', 'Fristen'],
    fields: [
      text('traeger', 'Rentenversicherung', 'Träger, der den Bescheid ausstellt.', must),
      text(
        'versicherungsnummer',
        'Versicherungsnummer',
        'Nummer der Rentenversicherung (Sozialversicherungsnummer).',
        {
          role: 'reference',
        }
      ),
      text('person', 'Person', 'Person, die die Rente bekommt.', must),
      text('rentenart', 'Rentenart', 'Art der Rente.', { ...must, examples: ['Regelaltersrente'] }),
      date('datum', 'Datum des Bescheids', 'Datum, das auf dem Bescheid steht.', must),
      date('beginn', 'Rentenbeginn', 'Tag, ab dem die Rente gezahlt wird.'),
      money('rente_brutto', 'Rente im Monat', 'Monatliche Rente vor Abzug der Beiträge.'),
      money(
        'auszahlung',
        'Auszahlungsbetrag',
        'Monatlicher Betrag nach Kranken- und Pflegeversicherung.',
        {
          role: 'receivable',
        }
      ),
      date('befristet_bis', 'Befristet bis', 'Letzter Tag der Zahlung bei einer Rente auf Zeit.', {
        role: 'term_end',
      }),
      date(
        'widerspruch_bis',
        'Widerspruch bis',
        'Letzter Tag für den Widerspruch, falls als Datum genannt.',
        {
          role: 'deadline',
        }
      ),
    ],
  }),
  schema({
    id: 'krankenkassenbescheid',
    name: 'Schreiben der Krankenkasse',
    icon: 'heart-pulse',
    category: 'soziales',
    description: 'Beiträge, Bewilligungen, Erstattungen und Ablehnungen der Krankenversicherung.',
    tags: ['Gesundheit', 'Fristen'],
    fields: [
      text('krankenkasse', 'Krankenkasse', 'Krankenkasse oder private Krankenversicherung.', must),
      text('versichertennummer', 'Versichertennummer', 'Nummer der versicherten Person.', {
        role: 'reference',
      }),
      text('person', 'Person', 'Versicherte Person, um die es geht.'),
      date('datum', 'Datum', 'Datum des Schreibens.', must),
      text('anliegen', 'Anliegen', 'Worum es geht.', {
        ...must,
        examples: ['Neuer Beitrag', 'Krankengeld bewilligt'],
      }),
      money('beitrag', 'Beitrag im Monat', 'Neuer monatlicher Beitrag, falls genannt.', {
        role: 'payable',
      }),
      money('leistung', 'Leistung oder Erstattung', 'Betrag, den die Krankenkasse zahlt.', {
        role: 'receivable',
      }),
      date('gilt_ab', 'Gilt ab', 'Tag, ab dem Beitrag oder Leistung gelten.'),
      date(
        'widerspruch_bis',
        'Antwort oder Widerspruch bis',
        'Letzter Tag für Antwort oder Widerspruch, falls als Datum genannt.',
        {
          role: 'deadline',
        }
      ),
    ],
  }),
  schema({
    id: 'krankmeldung',
    name: 'Krankmeldung',
    icon: 'heart-pulse',
    category: 'soziales',
    description:
      'Bescheinigungen über Arbeitsunfähigkeit mit Zeitraum, auch bei Erkrankung eines Kindes. Bewusst ohne Diagnose.',
    tags: ['Gesundheit', 'Arbeit'],
    fields: [
      text('person', 'Person', 'Erkrankte Person oder erkranktes Kind.', must),
      text('praxis', 'Praxis', 'Praxis, die die Bescheinigung ausstellt.'),
      text(
        'art',
        'Art',
        'Erstbescheinigung, Folgebescheinigung oder Bescheinigung für ein krankes Kind.',
        {
          examples: ['Folgebescheinigung'],
        }
      ),
      date('von', 'Arbeitsunfähig seit', 'Erster Tag der Arbeitsunfähigkeit.', must),
      date('bis', 'Voraussichtlich bis', 'Letzter Tag der Arbeitsunfähigkeit.', {
        ...must,
        role: 'term_end',
      }),
      date('festgestellt_am', 'Festgestellt am', 'Tag der Feststellung.'),
    ],
  }),
  schema({
    id: 'arbeitslosengeldbescheid',
    name: 'Bescheid über Arbeitslosengeld',
    icon: 'hand-coins',
    category: 'soziales',
    description:
      'Bescheide von Arbeitsagentur und Jobcenter mit Betrag, Zeitraum und Widerspruchsfrist.',
    tags: ['Arbeit', 'Fristen'],
    fields: [
      text(
        'behoerde',
        'Arbeitsagentur oder Jobcenter',
        'Stelle, die den Bescheid ausstellt.',
        must
      ),
      text('kundennummer', 'Kundennummer', 'Kundennummer oder Nummer der Bedarfsgemeinschaft.', {
        role: 'reference',
      }),
      text('person', 'Person', 'Person, die die Leistung bekommt.'),
      text('leistung', 'Leistung', 'Art der bewilligten Leistung.', {
        ...must,
        examples: ['Arbeitslosengeld'],
      }),
      date('datum', 'Datum des Bescheids', 'Datum, das auf dem Bescheid steht.', must),
      money('betrag', 'Betrag im Monat', 'Monatliche Zahlung.', { role: 'receivable' }),
      date('von', 'Bewilligt von', 'Erster Tag der Bewilligung.'),
      date('bis', 'Bewilligt bis', 'Letzter Tag der Bewilligung.', { role: 'term_end' }),
      date(
        'widerspruch_bis',
        'Widerspruch bis',
        'Letzter Tag für den Widerspruch, falls als Datum genannt.',
        {
          role: 'deadline',
        }
      ),
    ],
  }),
  schema({
    id: 'pflegegradbescheid',
    name: 'Pflegegradbescheid',
    icon: 'heart-pulse',
    category: 'soziales',
    description: 'Bescheide der Pflegekasse mit Pflegegrad, Leistung und Widerspruchsfrist.',
    tags: ['Pflege', 'Fristen'],
    fields: [
      text('pflegekasse', 'Pflegekasse', 'Pflegekasse oder private Pflegeversicherung.', must),
      text('versichertennummer', 'Versichertennummer', 'Nummer der versicherten Person.', {
        role: 'reference',
      }),
      text('person', 'Pflegebedürftige Person', 'Person, die gepflegt wird.', must),
      date('datum', 'Datum des Bescheids', 'Datum, das auf dem Bescheid steht.', must),
      text('pflegegrad', 'Pflegegrad', 'Festgestellter Pflegegrad oder Ablehnung.', {
        ...must,
        examples: ['Pflegegrad 2'],
      }),
      date('gilt_ab', 'Gilt ab', 'Tag, ab dem der Pflegegrad gilt.'),
      text('leistung', 'Leistung', 'Pflegegeld, Pflegesachleistung oder beides.'),
      money('betrag', 'Betrag im Monat', 'Bewilligter monatlicher Betrag.', { role: 'receivable' }),
      date(
        'widerspruch_bis',
        'Widerspruch bis',
        'Letzter Tag für den Widerspruch, falls als Datum genannt.',
        {
          role: 'deadline',
        }
      ),
    ],
  }),
  schema({
    id: 'behoerdenbescheid',
    name: 'Bescheid einer Behörde',
    icon: 'landmark',
    category: 'soziales',
    description: 'Für alle Bescheide ohne eigenes Schema: Behörde, Entscheidung, Betrag und Frist.',
    tags: ['Behörde', 'Fristen'],
    fields: [
      text('behoerde', 'Behörde', 'Amt, das den Bescheid ausstellt.', must),
      text('aktenzeichen', 'Aktenzeichen', 'Aktenzeichen, das alle Schreiben zum Vorgang tragen.', {
        role: 'reference',
      }),
      date('datum', 'Datum des Bescheids', 'Datum, das auf dem Bescheid steht.', must),
      text('betreff', 'Betreff', 'Worum es geht.', {
        ...must,
        examples: ['Wohngeld', 'Hundesteuer'],
      }),
      text('entscheidung', 'Entscheidung', 'Bewilligt, abgelehnt, festgesetzt oder aufgehoben.'),
      money('zu_zahlen', 'Zu zahlen', 'Betrag, den Sie zahlen müssen.', { role: 'payable' }),
      money('zu_erhalten', 'Zu erhalten', 'Betrag, den Sie bekommen.', { role: 'receivable' }),
      date('faelligkeit', 'Fällig am', 'Letzter Tag für die Zahlung.', { role: 'due' }),
      date('gueltig_bis', 'Gültig bis', 'Ende der Bewilligung oder Genehmigung.', {
        role: 'valid_until',
      }),
      date(
        'widerspruch_bis',
        'Widerspruch bis',
        'Letzter Tag für den Widerspruch, falls als Datum genannt.',
        {
          role: 'deadline',
        }
      ),
    ],
  }),

  // Pets and travel
  schema({
    id: 'tierarztrechnung',
    name: 'Tierarztrechnung',
    icon: 'heart-pulse',
    category: 'privat',
    description: 'Rechnungen für Haustiere mit Behandlung und nächster Impfung.',
    tags: ['Haustier', 'Gesundheit'],
    fields: [
      text('praxis', 'Tierarztpraxis', 'Praxis oder Klinik, die behandelt hat.', must),
      text('tier', 'Tier', 'Name oder Art des Tieres.', { ...must, examples: ['Katze Minka'] }),
      date('datum', 'Rechnungsdatum', 'Datum der Rechnung.', must),
      text('behandlung', 'Behandlung', 'Untersuchung, Impfung oder Medikamente in Kurzform.'),
      money('betrag', 'Gesamtbetrag', 'Zu zahlender Betrag.', { ...must, role: 'payable' }),
      date('naechster_termin', 'Nächster Termin', 'Tag der nächsten Impfung oder Kontrolle.', {
        role: 'appointment',
      }),
    ],
  }),
  schema({
    id: 'reisebuchung',
    name: 'Reisebuchung',
    icon: 'calendar-clock',
    category: 'privat',
    description:
      'Buchungen für Hotel, Flug, Bahn oder Pauschalreise mit Reisedaten und Stornofrist.',
    tags: ['Reise', 'Fristen'],
    fields: [
      text('anbieter', 'Anbieter', 'Hotel, Fluggesellschaft, Bahn oder Reiseveranstalter.', must),
      text(
        'buchungsnummer',
        'Buchungsnummer',
        'Nummer der Buchung; Änderungen und Rechnungen tragen sie auch.',
        {
          ...must,
          role: 'reference',
        }
      ),
      text('ziel', 'Reiseziel', 'Ort oder Strecke.', must),
      text('reisende', 'Reisende', 'Namen der Reisenden.'),
      date('von', 'Reisebeginn', 'Tag der Abreise oder Anreise im Hotel.', {
        ...must,
        role: 'appointment',
      }),
      date('bis', 'Reiseende', 'Tag der Rückkehr oder Abreise aus dem Hotel.'),
      money('preis', 'Gesamtpreis', 'Preis der Reise.', { role: 'payable' }),
      date('restzahlung_bis', 'Zahlung bis', 'Letzter Tag für die Restzahlung.', { role: 'due' }),
      date(
        'storno_bis',
        'Kostenlos stornierbar bis',
        'Letzter Tag, um ohne Kosten zu stornieren.',
        {
          role: 'deadline',
        }
      ),
    ],
  }),
];
