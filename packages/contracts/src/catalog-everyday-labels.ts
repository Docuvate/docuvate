// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
// Shipped label sets for everyday life. Part of BUILTIN_LABEL_SETS; the definitions are licensed
// CC BY 4.0. A label that is in several sets is one label in the workspace, so it has the same
// description everywhere. English: catalog-everyday-en.ts.

import type { LabelSetEntry } from './label-catalog.js';

const set = (
  entry: Omit<LabelSetEntry, 'author' | 'version' | 'license' | 'labels'>,
  color: string,
  labels: Record<string, string>
): LabelSetEntry => ({
  ...entry,
  author: 'Docuvate',
  version: 1,
  license: 'CC-BY-4.0',
  labels: Object.entries(labels).map(([name, description]) => ({ name, color, description })),
});

const AUSWEIS = 'Personalausweise, Reisepässe und Aufenthaltstitel.';
const KINDERGELD = 'Bescheide und Schreiben der Familienkasse zu Kindergeld und Kinderzuschlag.';
const VOLLMACHT = 'Vorsorgevollmachten, Betreuungsverfügungen und Bankvollmachten.';
const TESTAMENT = 'Testamente, Erbverträge, Erbscheine und Schreiben des Nachlassgerichts.';
const ALTERSVORSORGE =
  'Private und betriebliche Altersvorsorge: Verträge, Standmitteilungen und Bescheinigungen.';
const GRUNDSTEUER = 'Grundsteuerbescheide und Bescheide über den Grundsteuerwert.';
const FINANZIERUNG =
  'Darlehensverträge, Zinsbescheinigungen und Tilgungspläne der Immobilienfinanzierung.';
const HAUSGELD = 'Hausgeldabrechnungen, Wirtschaftspläne und Protokolle der Eigentümerversammlung.';
const KRANKENKASSE =
  'Schreiben der Krankenversicherung: Beiträge, Leistungsabrechnungen und Erstattungen.';
const PFLEGE = 'Unterlagen der Pflegekasse und Rechnungen von Pflegediensten.';

export const EVERYDAY_LABEL_SETS: readonly LabelSetEntry[] = [
  set(
    {
      id: 'familie',
      name: 'Familie',
      icon: 'house',
      category: 'familie',
      description: 'Urkunden, Ausweise und Leistungen, die die ganze Familie betreffen.',
      tags: ['Familie', 'Urkunden'],
    },
    '#be185d',
    {
      Urkunde: 'Geburtsurkunden, Eheurkunden, Sterbeurkunden und andere Urkunden vom Standesamt.',
      Ausweis: AUSWEIS,
      'Ehe und Partnerschaft':
        'Eheverträge, Unterlagen zur Hochzeit, zu Trennung und Scheidung und Namensänderungen.',
      Kindergeld: KINDERGELD,
      Elterngeld: 'Anträge und Bescheide zu Elterngeld, Elternzeit und Mutterschaftsgeld.',
      Unterhalt: 'Vereinbarungen, Berechnungen, Urteile und Bescheide zum Unterhalt.',
      Vollmacht: VOLLMACHT,
      Testament: TESTAMENT,
    }
  ),
  set(
    {
      id: 'kind',
      name: 'Kind',
      icon: 'heart-pulse',
      category: 'familie',
      description: 'Von der Geburt bis zur Ausbildung: alles, was zu einem Kind anfällt.',
      tags: ['Kinder', 'Schule'],
    },
    '#0369a1',
    {
      'Schwangerschaft und Geburt':
        'Mutterpass, Unterlagen von Klinik und Hebamme und Anmeldungen nach der Geburt.',
      Kindergeld: KINDERGELD,
      Kita: 'Betreuungsverträge, Beitragsbescheide und Schreiben von Kita, Tagespflege und Hort.',
      Schule: 'Anmeldungen, Elternbriefe, Einladungen und Bescheinigungen der Schule.',
      Schulzeugnis: 'Halbjahres-, Jahres- und Abschlusszeugnisse der Schule.',
      'Vorsorge und Impfung': 'Nachweise über Vorsorgeuntersuchungen und Impfungen.',
      'Verein und Freizeit':
        'Sportverein, Musikschule, Ferienlager und andere Angebote in der Freizeit.',
      'Ausbildung und Studium':
        'Ausbildungsverträge, Immatrikulationsbescheinigungen, BAföG und Studienbeiträge.',
    }
  ),
  set(
    {
      id: 'immobilie',
      name: 'Immobilie',
      icon: 'landmark',
      category: 'immobilien',
      description:
        'Kauf und Eigentum von Haus, Wohnung oder Grundstück: Notar, Grundbuch, Bank und Steuern.',
      tags: ['Eigentum', 'Kauf'],
    },
    '#7c3aed',
    {
      Immobilienkauf:
        'Kaufverträge, Reservierungen und Schreiben von Notariat und Makler zum Kauf einer Immobilie.',
      Grundbuch: 'Grundbuchauszüge, Eintragungen und Mitteilungen des Grundbuchamts.',
      Finanzierung: FINANZIERUNG,
      Grunderwerbsteuer: 'Grunderwerbsteuerbescheide des Finanzamts nach dem Kauf.',
      Grundsteuer: GRUNDSTEUER,
      'Gutachten und Energieausweis': 'Wertgutachten, Bodenrichtwerte und Energieausweise.',
      Lageplan: 'Lagepläne, Flurkarten und Auszüge aus dem Liegenschaftskataster.',
    }
  ),
  set(
    {
      id: 'haus',
      name: 'Haus',
      icon: 'house',
      category: 'immobilien',
      description: 'Das eigene Haus im Alltag: Technik, Handwerker, Abgaben und Versicherung.',
      tags: ['Eigenheim', 'Wartung'],
    },
    '#15803d',
    {
      'Heizung und Schornstein':
        'Wartungsprotokolle der Heizung, Messungen und Bescheide des Schornsteinfegers.',
      Reparatur: 'Rechnungen und Berichte über Reparaturen an Haus, Dach, Leitungen und Geräten.',
      'Umbau und Renovierung':
        'Angebote, Rechnungen und Pläne für Umbau, Sanierung und Modernisierung.',
      Baugenehmigung: 'Bauanträge, Genehmigungen und Schreiben der Bauaufsicht.',
      Grundriss: 'Grundrisse, Schnitte, Wohnflächenberechnungen und Baubeschreibungen.',
      Gebäudeversicherung: 'Policen, Beitragsrechnungen und Schäden der Wohngebäudeversicherung.',
      Grundbesitzabgaben: 'Bescheide der Gemeinde über Müll, Abwasser und Straßenreinigung.',
      Grundsteuer: GRUNDSTEUER,
      'Garten und Außenanlagen':
        'Rechnungen und Unterlagen zu Garten, Einfahrt, Zaun, Garage und Terrasse.',
    }
  ),
  set(
    {
      id: 'wohnung',
      name: 'Wohnung',
      icon: 'building-2',
      category: 'immobilien',
      description: 'Für alle, die zur Miete oder in der eigenen Wohnung wohnen.',
      tags: ['Miete', 'Umzug'],
    },
    '#0f766e',
    {
      Mietvertrag:
        'Mietverträge, Nachträge und Mieterhöhungen mit Kaltmiete, Nebenkosten und Kaution.',
      Nebenkosten:
        'Nebenkostenabrechnungen, Grundbesitzabgaben, Müll, Wasser, Hausstrom und Hausmeister.',
      Kaution: 'Kautionsvereinbarungen, Bürgschaften und Abrechnungen der Mietkaution.',
      Wohnungsübergabe:
        'Übergabeprotokolle bei Einzug und Auszug mit Zählerständen und Schlüsseln.',
      Hausverwaltung: 'Aushänge, Hausordnung und Schreiben von Vermieter oder Hausverwaltung.',
      Hausgeld: HAUSGELD,
      Hausratversicherung: 'Policen, Beitragsrechnungen und Schäden der Hausratversicherung.',
      Rundfunkbeitrag: 'Schreiben und Zahlungsaufforderungen des Beitragsservice.',
      Umzug: 'Umzugsunternehmen, Ummeldung und Nachsendeauftrag.',
    }
  ),
  set(
    {
      id: 'finanzamt',
      name: 'Finanzamt',
      icon: 'landmark',
      category: 'privat',
      description:
        'Der Schriftwechsel mit dem Finanzamt. Belege für die Erklärung ordnet das Label-Set „Steuererklärung“.',
      tags: ['Steuer', 'Fristen'],
    },
    '#b45309',
    {
      Steuerbescheid:
        'Bescheide und Schreiben des Finanzamts zur Einkommensteuer, Vorauszahlungen und Erstattungen.',
      'Abgegebene Steuererklärung':
        'Ausgefüllte Steuererklärungen mit Anlagen und Übertragungsprotokolle von ELSTER.',
      Vorauszahlung: 'Vorauszahlungsbescheide mit Beträgen und Terminen für die nächsten Quartale.',
      'Rückfrage vom Finanzamt':
        'Schreiben, in denen das Finanzamt Belege oder Auskünfte anfordert oder an die Abgabe erinnert.',
      Einspruch: 'Einsprüche, Eingangsbestätigungen und Entscheidungen über Einsprüche.',
      'Mahnung vom Finanzamt':
        'Mahnungen, Säumniszuschläge, Verspätungszuschläge und Vollstreckungsankündigungen.',
      'Steuernummer und Steuer-ID':
        'Mitteilungen über Steuernummer, Identifikationsnummer und Steuerklasse.',
      Lohnsteuerbescheinigung: 'Jährliche Lohnsteuerbescheinigungen des Arbeitgebers.',
    }
  ),
  set(
    {
      id: 'sozialversicherung',
      name: 'Sozialversicherung',
      icon: 'shield',
      category: 'soziales',
      description:
        'Krankenkasse, Pflege, Rente, Arbeitslosigkeit und Unfall: Beiträge, Meldungen und Leistungen.',
      tags: ['Rente', 'Krankenkasse'],
    },
    '#4338ca',
    {
      Sozialversicherung: 'Meldungen und Bescheinigungen zur Sozialversicherung und Krankenkasse.',
      Krankenkasse: KRANKENKASSE,
      Pflege: PFLEGE,
      Rente:
        'Renteninformationen, Rentenbescheide und Versicherungsverläufe der Deutschen Rentenversicherung.',
      Arbeitslosigkeit:
        'Bescheide und Schreiben von Arbeitsagentur und Jobcenter, zum Beispiel zum Arbeitslosengeld.',
      Arbeitsunfall: 'Unfallanzeigen und Schreiben von Berufsgenossenschaft und Unfallkasse.',
      Krankmeldung: 'Arbeitsunfähigkeitsbescheinigungen und Krankmeldungen.',
      'Reha und Kur': 'Anträge, Bewilligungen und Berichte zu Rehabilitation und Kur.',
      Schwerbehinderung:
        'Feststellungsbescheide, Schwerbehindertenausweise und Schreiben des Versorgungsamts.',
    }
  ),
  set(
    {
      id: 'vorsorge',
      name: 'Vorsorge und Nachlass',
      icon: 'file-signature',
      category: 'familie',
      description: 'Was Angehörige im Ernstfall schnell finden müssen.',
      tags: ['Vorsorge', 'Erbe'],
    },
    '#57534e',
    {
      Vollmacht: VOLLMACHT,
      Patientenverfügung: 'Patientenverfügungen und Organspendeausweise.',
      Testament: TESTAMENT,
      Altersvorsorge: ALTERSVORSORGE,
      Lebensversicherung: 'Lebens-, Risikolebens-, Berufsunfähigkeits- und Unfallversicherungen.',
      Bestattung: 'Bestattungsvorsorge, Rechnungen des Bestatters und Unterlagen zum Grab.',
      Erbschaftsteuer: 'Erbschaft- und Schenkungsteuer: Anzeigen, Erklärungen und Bescheide.',
    }
  ),
  set(
    {
      id: 'haustier',
      name: 'Haustier',
      icon: 'heart-pulse',
      category: 'privat',
      description: 'Tierarzt, Versicherung und Anmeldung für Hund, Katze und andere Tiere.',
      tags: ['Hund', 'Katze'],
    },
    '#a16207',
    {
      Tierarzt: 'Rechnungen und Befunde von Tierarztpraxen und Tierkliniken.',
      Heimtierausweis: 'EU-Heimtierausweise, Impfnachweise und Chipnummern.',
      Hundesteuer: 'Anmeldungen und Bescheide der Gemeinde zur Hundesteuer.',
      Tierversicherung: 'Tierkrankenversicherung und Tierhalterhaftpflicht.',
      'Anschaffung des Tieres': 'Kaufverträge, Schutzverträge des Tierheims und Stammbäume.',
    }
  ),
  set(
    {
      id: 'reise',
      name: 'Reise',
      icon: 'calendar-clock',
      category: 'privat',
      description: 'Buchungen, Tickets und Nachweise für private Reisen.',
      tags: ['Urlaub', 'Buchung'],
    },
    '#0891b2',
    {
      Reisebuchung: 'Buchungsbestätigungen und Rechnungen von Reiseveranstaltern und Portalen.',
      Unterkunft: 'Bestätigungen und Rechnungen von Hotels, Ferienwohnungen und Campingplätzen.',
      'Tickets und Bordkarten': 'Fahrkarten, Flugtickets, Bordkarten und Fährbuchungen.',
      Mietwagen: 'Mietwagenbuchungen, Übergabeprotokolle und Abrechnungen.',
      Reiseversicherung: 'Reiserücktritt, Auslandskrankenschutz und Gepäckversicherung.',
      'Visum und Einreise': 'Visa, Einreiseformulare und Reisevollmachten für Kinder.',
      'Verspätung und Erstattung':
        'Beschwerden, Entschädigungen und Erstattungen bei Verspätung und Ausfall.',
    }
  ),
];
