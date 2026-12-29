// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
// Curated label sets shipped with Docuvate. The definitions are licensed CC BY 4.0.
// Descriptions say what documents with the label look like; the classifier uses them as meaning
// until confirmed documents exist.

import { EVERYDAY_LABEL_SETS } from './catalog-everyday-labels.js';
import type { ExtractionSchemaIcon } from './extraction-schemas.js';

export interface LabelCatalogLabel {
  name: string;
  color: string;
  description: string;
}

export interface LabelSetEntry {
  id: string;
  name: string;
  icon: ExtractionSchemaIcon;
  category: string;
  description: string;
  tags: string[];
  author: string;
  version: number;
  license: string;
  labels: LabelCatalogLabel[];
}

export const BUILTIN_LABEL_SETS: readonly LabelSetEntry[] = [
  {
    id: 'steuer',
    name: 'Steuererklärung',
    icon: 'landmark',
    category: 'privat',
    description:
      'Belege, die in die Einkommensteuererklärung gehören, sortiert nach den Abschnitten des Formulars.',
    tags: ['Steuer', 'Belege'],
    author: 'Docuvate',
    version: 1,
    license: 'CC-BY-4.0',
    labels: [
      {
        name: 'Werbungskosten',
        color: '#b45309',
        description:
          'Ausgaben für den Beruf: Arbeitsmittel, Fachliteratur, Fortbildung, Fahrten zur Arbeit, Arbeitszimmer.',
      },
      {
        name: 'Sonderausgaben',
        color: '#b45309',
        description:
          'Beiträge zu Kranken-, Pflege- und Rentenversicherung, Kirchensteuer, Kinderbetreuung und Schulgeld.',
      },
      {
        name: 'Handwerkerleistungen',
        color: '#b45309',
        description:
          'Rechnungen von Handwerkern für Reparatur, Renovierung oder Wartung in der eigenen Wohnung mit ausgewiesenem Arbeitslohn.',
      },
      {
        name: 'Haushaltsnahe Dienstleistungen',
        color: '#b45309',
        description:
          'Rechnungen für Reinigung, Gartenpflege, Hausmeister, Winterdienst oder Pflege im eigenen Haushalt.',
      },
      {
        name: 'Spenden',
        color: '#b45309',
        description:
          'Zuwendungsbestätigungen und Spendenquittungen gemeinnütziger Organisationen und Parteien.',
      },
      {
        name: 'Steuerbescheid',
        color: '#b45309',
        description:
          'Bescheide und Schreiben des Finanzamts zur Einkommensteuer, Vorauszahlungen und Erstattungen.',
      },
      {
        name: 'Kapitalerträge',
        color: '#b45309',
        description:
          'Jahressteuerbescheinigungen von Banken und Brokern über Zinsen, Dividenden und Kursgewinne.',
      },
    ],
  },
  {
    id: 'haushalt',
    name: 'Haushalt',
    icon: 'house',
    category: 'privat',
    description:
      'Grundordnung für private Unterlagen: von Rechnungen über Verträge bis zu Garantien.',
    tags: ['Privat', 'Ablage'],
    author: 'Docuvate',
    version: 1,
    license: 'CC-BY-4.0',
    labels: [
      {
        name: 'Rechnung',
        color: '#0f766e',
        description:
          'Rechnungen für Einkäufe und Dienstleistungen mit Rechnungsnummer, Betrag und Zahlungsziel.',
      },
      {
        name: 'Vertrag',
        color: '#0f766e',
        description:
          'Verträge und Vereinbarungen mit Laufzeit, Kündigungsfrist und Unterschriften.',
      },
      {
        name: 'Versicherung',
        color: '#0f766e',
        description: 'Versicherungspolicen, Beitragsrechnungen und Schreiben von Versicherungen.',
      },
      {
        name: 'Bank',
        color: '#0f766e',
        description: 'Kontoauszüge, Kreditkartenabrechnungen und Mitteilungen der Bank.',
      },
      {
        name: 'Garantie',
        color: '#0f766e',
        description: 'Kaufbelege und Garantiekarten für Geräte und größere Anschaffungen.',
      },
      {
        name: 'Behörde',
        color: '#0f766e',
        description:
          'Schreiben von Ämtern und Behörden: Bescheide, Anträge, Ausweise und Meldebescheinigungen.',
      },
      {
        name: 'Wohnen',
        color: '#0f766e',
        description:
          'Mietvertrag, Nebenkostenabrechnung, Hausverwaltung und Unterlagen zur Wohnung.',
      },
    ],
  },
  {
    id: 'vermietung',
    name: 'Vermietung',
    icon: 'building-2',
    category: 'immobilien',
    description:
      'Für private Vermieter: alles rund um vermietete Wohnungen, sortiert für Anlage V.',
    tags: ['Immobilien', 'Anlage V'],
    author: 'Docuvate',
    version: 1,
    license: 'CC-BY-4.0',
    labels: [
      {
        name: 'Mietvertrag',
        color: '#7c3aed',
        description:
          'Mietverträge, Nachträge und Mieterhöhungen mit Kaltmiete, Nebenkosten und Kaution.',
      },
      {
        name: 'Nebenkosten',
        color: '#7c3aed',
        description:
          'Nebenkostenabrechnungen, Grundbesitzabgaben, Müll, Wasser, Hausstrom und Hausmeister.',
      },
      {
        name: 'Instandhaltung',
        color: '#7c3aed',
        description:
          'Rechnungen für Reparaturen, Renovierung und Wartung an der vermieteten Immobilie.',
      },
      {
        name: 'Hausgeld',
        color: '#7c3aed',
        description:
          'Hausgeldabrechnungen, Wirtschaftspläne und Protokolle der Eigentümerversammlung.',
      },
      {
        name: 'Finanzierung',
        color: '#7c3aed',
        description:
          'Darlehensverträge, Zinsbescheinigungen und Tilgungspläne der Immobilienfinanzierung.',
      },
      {
        name: 'Grundsteuer',
        color: '#7c3aed',
        description: 'Grundsteuerbescheide und Bescheide über den Grundsteuerwert.',
      },
      {
        name: 'Mieterkorrespondenz',
        color: '#7c3aed',
        description:
          'Schreiben von und an Mieter: Mängelanzeigen, Kündigungen, Übergabeprotokolle.',
      },
    ],
  },
  {
    id: 'buchhaltung',
    name: 'Buchhaltung für Selbstständige',
    icon: 'briefcase',
    category: 'finanzen',
    description:
      'Belegarten, wie sie eine Steuerkanzlei für die Buchhaltung kleiner Unternehmen erwartet.',
    tags: ['Buchhaltung', 'EÜR'],
    author: 'Docuvate',
    version: 1,
    license: 'CC-BY-4.0',
    labels: [
      {
        name: 'Eingangsrechnung',
        color: '#1d4ed8',
        description: 'Rechnungen von Lieferanten und Dienstleistern an das eigene Unternehmen.',
      },
      {
        name: 'Ausgangsrechnung',
        color: '#1d4ed8',
        description: 'Rechnungen des eigenen Unternehmens an Kunden.',
      },
      {
        name: 'Kassenbeleg',
        color: '#1d4ed8',
        description: 'Kassenbons und Quittungen für kleine Barausgaben.',
      },
      {
        name: 'Reisekosten',
        color: '#1d4ed8',
        description: 'Fahrkarten, Hotelrechnungen, Tankbelege und Spesen von Geschäftsreisen.',
      },
      {
        name: 'Bewirtung',
        color: '#1d4ed8',
        description: 'Bewirtungsbelege aus Restaurants mit Anlass und Teilnehmern.',
      },
      {
        name: 'Anlagevermögen',
        color: '#1d4ed8',
        description:
          'Rechnungen über Anschaffungen mit längerer Nutzungsdauer wie Computer, Maschinen oder Möbel.',
      },
      {
        name: 'Umsatzsteuer',
        color: '#1d4ed8',
        description:
          'Umsatzsteuervoranmeldungen, Bescheide und Schreiben des Finanzamts zur Umsatzsteuer.',
      },
    ],
  },
  {
    id: 'energie',
    name: 'Energie und Versorgung',
    icon: 'zap',
    category: 'energie',
    description:
      'Strom, Gas, Wasser und Wärme: Abrechnungen, Abschläge und Zählerstände getrennt halten.',
    tags: ['Energie', 'Verbrauch'],
    author: 'Docuvate',
    version: 1,
    license: 'CC-BY-4.0',
    labels: [
      {
        name: 'Strom',
        color: '#ca8a04',
        description: 'Stromrechnungen, Abschlagspläne und Vertragsunterlagen des Stromanbieters.',
      },
      {
        name: 'Gas',
        color: '#ca8a04',
        description: 'Gasrechnungen und Abschlagspläne des Gasversorgers.',
      },
      {
        name: 'Wasser',
        color: '#ca8a04',
        description: 'Wasser- und Abwasserrechnungen der Stadtwerke.',
      },
      {
        name: 'Wärme',
        color: '#ca8a04',
        description: 'Fernwärme- und Heizkostenabrechnungen.',
      },
      {
        name: 'Zählerstand',
        color: '#ca8a04',
        description: 'Ablesebelege und Mitteilungen von Zählerständen.',
      },
      {
        name: 'Photovoltaik',
        color: '#ca8a04',
        description: 'Unterlagen zur Solaranlage: Einspeisevergütung, Netzbetreiber, Wartung.',
      },
    ],
  },
  {
    id: 'personal',
    name: 'Personalakte',
    icon: 'briefcase',
    category: 'personal',
    description:
      'Unterlagen von Beschäftigten, sortiert nach den üblichen Abschnitten einer Personalakte.',
    tags: ['HR', 'Personal'],
    author: 'Docuvate',
    version: 1,
    license: 'CC-BY-4.0',
    labels: [
      {
        name: 'Arbeitsvertrag',
        color: '#be185d',
        description: 'Arbeitsverträge, Änderungsverträge und Zusatzvereinbarungen.',
      },
      {
        name: 'Gehaltsabrechnung',
        color: '#be185d',
        description: 'Monatliche Lohn- und Gehaltsabrechnungen mit Brutto, Netto und Abzügen.',
      },
      {
        name: 'Krankmeldung',
        color: '#be185d',
        description: 'Arbeitsunfähigkeitsbescheinigungen und Krankmeldungen.',
      },
      {
        name: 'Urlaub',
        color: '#be185d',
        description: 'Urlaubsanträge und Urlaubsbestätigungen.',
      },
      {
        name: 'Zeugnis',
        color: '#be185d',
        description: 'Arbeitszeugnisse, Zwischenzeugnisse und Referenzen.',
      },
      {
        name: 'Weiterbildung',
        color: '#be185d',
        description: 'Teilnahmebescheinigungen, Zertifikate und Schulungsnachweise.',
      },
      {
        name: 'Sozialversicherung',
        color: '#be185d',
        description: 'Meldungen und Bescheinigungen zur Sozialversicherung und Krankenkasse.',
      },
    ],
  },
  {
    id: 'gesundheit',
    name: 'Gesundheit',
    icon: 'heart-pulse',
    category: 'privat',
    description: 'Arztrechnungen, Rezepte und Schreiben der Krankenkasse, auch für die Erstattung.',
    tags: ['Gesundheit', 'Erstattung'],
    author: 'Docuvate',
    version: 1,
    license: 'CC-BY-4.0',
    labels: [
      {
        name: 'Arztrechnung',
        color: '#dc2626',
        description: 'Rechnungen von Ärzten, Zahnärzten und Therapeuten nach GOÄ oder GOZ.',
      },
      {
        name: 'Rezept',
        color: '#dc2626',
        description: 'Rezepte, Verordnungen und Apothekenquittungen.',
      },
      {
        name: 'Befund',
        color: '#dc2626',
        description: 'Arztbriefe, Befunde und Laborergebnisse.',
      },
      {
        name: 'Krankenkasse',
        color: '#dc2626',
        description:
          'Schreiben der Krankenversicherung: Beiträge, Leistungsabrechnungen und Erstattungen.',
      },
      {
        name: 'Pflege',
        color: '#dc2626',
        description: 'Unterlagen der Pflegekasse und Rechnungen von Pflegediensten.',
      },
    ],
  },
  {
    id: 'fahrzeug',
    name: 'Fahrzeug',
    icon: 'car',
    category: 'fahrzeug',
    description: 'Alles zum Auto: Kauf, Zulassung, Werkstatt, Versicherung, Steuer und Prüfungen.',
    tags: ['Fahrzeug', 'Mobilität', 'Auto'],
    author: 'Docuvate',
    version: 2,
    license: 'CC-BY-4.0',
    labels: [
      {
        name: 'Werkstatt',
        color: '#475569',
        description: 'Werkstattrechnungen für Inspektion, Reparatur und Reifenwechsel.',
      },
      {
        name: 'Tanken',
        color: '#475569',
        description: 'Tankbelege und Ladequittungen.',
      },
      {
        name: 'Kfz-Versicherung',
        color: '#475569',
        description: 'Policen und Beitragsrechnungen der Autoversicherung.',
      },
      {
        name: 'Kfz-Steuer',
        color: '#475569',
        description: 'Kraftfahrzeugsteuerbescheide des Hauptzollamts.',
      },
      {
        name: 'Hauptuntersuchung',
        color: '#475569',
        description: 'Prüfberichte von TÜV, DEKRA oder GTÜ zur Hauptuntersuchung.',
      },
      {
        name: 'Leasing und Finanzierung',
        color: '#475569',
        description: 'Leasingverträge, Finanzierungen und Raten für das Fahrzeug.',
      },
      {
        name: 'Fahrzeugkauf',
        color: '#475569',
        description: 'Kaufverträge und Rechnungen über Kauf oder Verkauf eines Fahrzeugs.',
      },
      {
        name: 'Zulassung',
        color: '#475569',
        description:
          'Fahrzeugschein, Fahrzeugbrief, Anmeldung und Abmeldung bei der Zulassungsstelle.',
      },
      {
        name: 'Unfall und Schaden',
        color: '#475569',
        description: 'Unfallberichte, Gutachten und Schreiben der Versicherung zu einem Schaden.',
      },
      {
        name: 'Bußgeld',
        color: '#475569',
        description: 'Verwarnungen, Anhörungen und Bußgeldbescheide aus dem Straßenverkehr.',
      },
      {
        name: 'Führerschein',
        color: '#475569',
        description:
          'Führerscheine, Unterlagen der Fahrschule und Schreiben der Führerscheinstelle.',
      },
    ],
  },
  {
    id: 'vertraege',
    name: 'Verträge und Abos',
    icon: 'calendar-clock',
    category: 'vertraege',
    description:
      'Laufende Verträge mit Fristen: Mobilfunk, Internet, Streaming und Mitgliedschaften.',
    tags: ['Fristen', 'Abos'],
    author: 'Docuvate',
    version: 1,
    license: 'CC-BY-4.0',
    labels: [
      {
        name: 'Mobilfunk',
        color: '#0891b2',
        description: 'Mobilfunkverträge und Handyrechnungen.',
      },
      {
        name: 'Internet',
        color: '#0891b2',
        description: 'Verträge und Rechnungen für DSL, Glasfaser oder Kabel.',
      },
      {
        name: 'Streaming',
        color: '#0891b2',
        description: 'Abonnements für Video, Musik und Software.',
      },
      {
        name: 'Mitgliedschaft',
        color: '#0891b2',
        description: 'Mitgliedschaften in Vereinen, Fitnessstudios und Verbänden.',
      },
      {
        name: 'Kündigung',
        color: '#0891b2',
        description: 'Kündigungsschreiben und Kündigungsbestätigungen.',
      },
    ],
  },
  {
    id: 'startup',
    name: 'Gründung und Start-up',
    icon: 'briefcase',
    category: 'startup',
    description:
      'Alles, was in den ersten Jahren zusammenkommt: vom Businessplan bis zur Finanzierungsrunde.',
    tags: ['Gründung', 'Investoren'],
    author: 'Docuvate',
    version: 1,
    license: 'CC-BY-4.0',
    labels: [
      {
        name: 'Businessplan',
        color: '#7c3aed',
        description: 'Businesspläne mit Zusammenfassung, Markt, Organisation und Finanzplanung.',
      },
      {
        name: 'Geschäftsmodell',
        color: '#7c3aed',
        description:
          'Beschreibungen des Geschäftsmodells, Business Model Canvas, Wertangebot und Erlösmodell.',
      },
      {
        name: 'Produktportfolio',
        color: '#7c3aed',
        description:
          'Produktblätter, Leistungsbeschreibungen, Preislisten und Übersichten des Angebots.',
      },
      {
        name: 'Finanzplan',
        color: '#7c3aed',
        description:
          'Umsatz-, Kosten- und Liquiditätsplanung, meist als Tabellen über mehrere Jahre.',
      },
      {
        name: 'Pitch-Deck',
        color: '#7c3aed',
        description:
          'Präsentationen für Investoren mit Problem, Lösung, Markt, Team und Kapitalbedarf.',
      },
      {
        name: 'Marktanalyse',
        color: '#7c3aed',
        description: 'Untersuchungen zu Markt, Zielgruppe und Wettbewerbern.',
      },
      {
        name: 'Beteiligung',
        color: '#7c3aed',
        description: 'Term Sheets, Beteiligungsverträge, Wandeldarlehen und Gesellschafterlisten.',
      },
      {
        name: 'Förderung',
        color: '#7c3aed',
        description: 'Förderanträge, Bewilligungsbescheide und Verwendungsnachweise.',
      },
      {
        name: 'Gesellschaft',
        color: '#7c3aed',
        description:
          'Gesellschaftsvertrag, Handelsregisterauszug, Gesellschafterbeschlüsse und Gewerbeanmeldung.',
      },
      {
        name: 'Marke und Patent',
        color: '#7c3aed',
        description: 'Anmeldungen und Urkunden zu Marken, Patenten und Designs.',
      },
      {
        name: 'Vertraulichkeit',
        color: '#7c3aed',
        description: 'Geheimhaltungsvereinbarungen (NDA) mit Partnern, Kunden und Dienstleistern.',
      },
    ],
  },
  {
    id: 'bewerbung',
    name: 'Bewerbungsunterlagen',
    icon: 'file-text',
    category: 'personal',
    description: 'Für die eigene Stellensuche und für alle, die Bewerbungen bekommen.',
    tags: ['Bewerbung', 'HR'],
    author: 'Docuvate',
    version: 1,
    license: 'CC-BY-4.0',
    labels: [
      {
        name: 'Lebenslauf',
        color: '#0369a1',
        description: 'Tabellarische Lebensläufe mit Berufserfahrung, Ausbildung und Kenntnissen.',
      },
      {
        name: 'Anschreiben',
        color: '#0369a1',
        description: 'Bewerbungsschreiben und Motivationsschreiben zu einer bestimmten Stelle.',
      },
      {
        name: 'Arbeitszeugnis',
        color: '#0369a1',
        description:
          'Arbeitszeugnisse, Zwischenzeugnisse und Empfehlungsschreiben früherer Arbeitgeber.',
      },
      {
        name: 'Abschluss und Zertifikat',
        color: '#0369a1',
        description:
          'Schul- und Hochschulzeugnisse, Ausbildungsabschlüsse, Zertifikate und Teilnahmebescheinigungen.',
      },
      {
        name: 'Stellenanzeige',
        color: '#0369a1',
        description: 'Ausschreibungen von Stellen mit Aufgaben, Anforderungen und Bewerbungsfrist.',
      },
      {
        name: 'Einladung',
        color: '#0369a1',
        description: 'Einladungen zu Vorstellungsgesprächen und Eignungstests mit Termin und Ort.',
      },
      {
        name: 'Zusage',
        color: '#0369a1',
        description: 'Zusagen, Vertragsangebote und Einstellungsschreiben.',
      },
      {
        name: 'Absage',
        color: '#0369a1',
        description: 'Absagen auf Bewerbungen, von Unternehmen wie von Bewerbenden.',
      },
    ],
  },
  {
    id: 'bau',
    name: 'Handwerk und Bau',
    icon: 'hammer',
    category: 'bau',
    description:
      'Ein Bauvorhaben vom Angebot bis zum Ende der Gewährleistung, für Betriebe und Bauherren.',
    tags: ['Handwerk', 'Baustelle'],
    author: 'Docuvate',
    version: 1,
    license: 'CC-BY-4.0',
    labels: [
      {
        name: 'Angebot',
        color: '#c2410c',
        description: 'Angebote und Kostenvoranschläge mit Leistungen, Preisen und Bindefrist.',
      },
      {
        name: 'Leistungsverzeichnis',
        color: '#c2410c',
        description: 'Ausschreibungen und Leistungsverzeichnisse mit Positionen und Mengen.',
      },
      {
        name: 'Auftrag',
        color: '#c2410c',
        description: 'Auftragserteilungen, Auftragsbestätigungen und Bauverträge.',
      },
      {
        name: 'Nachtrag',
        color: '#c2410c',
        description:
          'Nachtragsangebote und Anordnungen zu geänderten oder zusätzlichen Leistungen.',
      },
      {
        name: 'Aufmaß',
        color: '#c2410c',
        description: 'Aufmaßblätter und Mengenermittlungen mit Räumen, Maßen und Einheiten.',
      },
      {
        name: 'Bautagebuch',
        color: '#c2410c',
        description: 'Bautagesberichte mit Wetter, Personal, Arbeiten und Vorkommnissen.',
      },
      {
        name: 'Abnahme',
        color: '#c2410c',
        description: 'Abnahmeprotokolle und Übergabeprotokolle mit Ergebnis und Unterschriften.',
      },
      {
        name: 'Mangel',
        color: '#c2410c',
        description: 'Mängelanzeigen, Mängellisten und Nachweise über die Beseitigung.',
      },
      {
        name: 'Abschlagsrechnung',
        color: '#c2410c',
        description: 'Abschlags- und Teilrechnungen für bereits ausgeführte Arbeiten.',
      },
      {
        name: 'Schlussrechnung',
        color: '#c2410c',
        description: 'Schlussrechnungen mit Abzug der gezahlten Abschläge.',
      },
      {
        name: 'Pläne und Fotos',
        color: '#c2410c',
        description: 'Grundrisse, Zeichnungen, Skizzen und Fotos der Baustelle.',
      },
    ],
  },
  ...EVERYDAY_LABEL_SETS,
];
