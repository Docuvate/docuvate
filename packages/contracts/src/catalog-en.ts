// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
// English texts of the shipped marketplace entries, by entry id and field key or label name.
// German is the source; `catalog-i18n.ts` puts the two together and names what is missing.

import { EVERYDAY_LABEL_SETS_EN, EVERYDAY_SCHEMAS_EN } from './catalog-everyday-en.js';

/** Name, description, examples. A missing text means that the German one has none either. */
type FieldTexts = readonly [label: string, description?: string, examples?: string[]];

interface EntryTexts {
  name: string;
  description: string;
  tags?: string[];
}

export type SchemaTexts = EntryTexts & { fields: Record<string, FieldTexts> };
export type LabelSetTexts = EntryTexts & {
  labels: Record<string, readonly [name: string, description: string]>;
};

const ORDER: FieldTexts = [
  'Order or project',
  'Order, purchase or project number the invoice belongs to. Progress and final invoices of one order carry the same number.',
];
const PROJECT: FieldTexts = [
  'Order or project',
  'Order, purchase or project number. Quote, site measurement, acceptance, defects and invoices of one building project carry the same number.',
];
const SITE: FieldTexts = ['Building project', 'Name or address of the construction site.'];
const INVOICE_KIND: FieldTexts = [
  'Invoice type',
  'Invoice, progress invoice, partial invoice or final invoice.',
  ['Progress invoice', 'Final invoice'],
];

export const CATEGORIES_EN: Record<string, string> = {
  finanzen: 'Finance',
  vertraege: 'Contracts',
  energie: 'Energy',
  immobilien: 'Property',
  familie: 'Family and children',
  fahrzeug: 'Vehicle',
  logistik: 'Purchasing and logistics',
  personal: 'HR and applications',
  bau: 'Trades and construction',
  startup: 'Founding and start-ups',
  soziales: 'Authorities and benefits',
  privat: 'Household and tax',
  // automations
  Fristen: 'Deadlines',
  Finanzen: 'Finance',
  Ordnung: 'Filing',
  Daten: 'Data',
};

export const SCHEMAS_EN: Record<string, SchemaTexts> = {
  ...EVERYDAY_SCHEMAS_EN,
  eingangsrechnung: {
    name: 'Supplier invoice',
    description:
      'Invoices from suppliers and service providers, with due date and early payment discount for cash planning.',
    tags: ['Cash flow', 'Accounting'],
    fields: {
      rechnungsnummer: [
        'Invoice number',
        "Number of the invoice, usually next to 'Invoice no.' or 'Invoice number'.",
      ],
      auftrag: ORDER,
      rechnungsart: INVOICE_KIND,
      lieferant: ['Supplier', 'Company that issues the invoice, from the letterhead or sender.'],
      rechnungsdatum: ['Invoice date', 'Date the invoice was issued.'],
      faelligkeit: ['Due on', "Payment term as a date. Often written as 'payable by' or 'due on'."],
      netto: ['Net amount', 'Total without VAT.'],
      umsatzsteuer: ['VAT', 'Amount of value added tax.'],
      brutto: ['Total amount', 'Total to pay, including tax.'],
      skonto_bis: ['Discount until', 'Last day to pay with the early payment discount.'],
      skonto_prozent: ['Discount in percent', 'Early payment discount rate, e.g. 2 for 2%.'],
      iban: ['Supplier IBAN', 'Bank details for the transfer.'],
    },
  },
  ausgangsrechnung: {
    name: 'Customer invoice',
    description:
      'Your own invoices to customers, to see outstanding claims and expected incoming payments.',
    tags: ['Cash flow'],
    fields: {
      rechnungsnummer: ['Invoice number'],
      auftrag: ORDER,
      rechnungsart: INVOICE_KIND,
      kunde: ['Customer', 'Recipient of the invoice.'],
      rechnungsdatum: ['Invoice date'],
      faelligkeit: ['Due on'],
      brutto: ['Total amount'],
      leistungszeitraum: ['Service period', 'Period or date of the service.'],
    },
  },
  kassenbon: {
    name: 'Receipt',
    description: 'Receipts from shops, petrol stations or restaurants for expenses and tax.',
    tags: ['Expenses', 'Tax'],
    fields: {
      haendler: ['Merchant'],
      datum: ['Date'],
      betrag: ['Amount', 'Total of the receipt.'],
      zahlungsart: ['Payment method', 'Cash, card or similar.'],
      kategorie: ['Category', 'Kind of expense, such as entertainment, office or travel.'],
    },
  },
  kontoauszug: {
    name: 'Bank statement',
    description: 'Bank statements as the starting point for the cash forecast.',
    tags: ['Cash flow'],
    fields: {
      bank: ['Bank'],
      iban: ['IBAN'],
      zeitraum_bis: ['Statement until', 'Last day of the statement.'],
      anfangssaldo: ['Opening balance'],
      endsaldo: ['Closing balance', 'Account balance at the end of the statement.'],
    },
  },
  gutschrift: {
    name: 'Credit note and refund',
    description: 'Credit notes, refunds and bonus payments.',
    fields: {
      aussteller: ['Issuer'],
      datum: ['Date'],
      betrag: ['Amount'],
      bezug: ['Reference', 'Invoice or transaction the credit note refers to.'],
    },
  },
  vertrag: {
    name: 'Contract',
    description:
      'General contracts with term, notice period and recurring payments, for keeping an eye on deadlines.',
    tags: ['Deadlines', 'Cash flow'],
    fields: {
      vertragspartner: ['Contract partner'],
      vertragsnummer: [
        'Contract number',
        'Number of the contract. Amendments, adjustments and letters about the same contract carry the same number.',
      ],
      vertragsgegenstand: ['Subject of the contract', 'What the contract is about.'],
      beginn: ['Start'],
      ende: ['End of term', 'End of the minimum term, or a fixed end.'],
      kuendbar_bis: [
        'Cancel by',
        'Last day on which the notice must arrive (end of term minus notice period).',
      ],
      kuendigungsfrist: ['Notice period', "For example '3 months to the end of the term'."],
      verlaengerung: ['Automatic renewal', 'Whether the contract renews, and for how long.'],
      betrag: ['Recurring amount', 'Regular payment.'],
      intervall: ['Payment interval', 'Monthly, quarterly, yearly.'],
    },
  },
  mietvertrag: {
    name: 'Rental agreement',
    description: 'Residential and commercial leases with rent, service charges and deposit.',
    tags: ['Property', 'Deadlines'],
    fields: {
      vermieter: ['Landlord'],
      mieter: ['Tenant'],
      objekt: ['Rented property', 'Address and location of the flat or space.'],
      mietbeginn: ['Start of tenancy'],
      kaltmiete: ['Rent excluding service charges'],
      nebenkosten: ['Service charge prepayment'],
      kaution: ['Deposit'],
      kuendigungsfrist: ['Notice period'],
    },
  },
  versicherungspolice: {
    name: 'Insurance policy',
    description: 'Policies with cover, premium and term, for an overview of your insurance.',
    tags: ['Deadlines', 'Cash flow'],
    fields: {
      versicherer: ['Insurer'],
      versicherungsnummer: ['Policy number'],
      sparte: [
        'Type of insurance',
        'Liability, household contents, building, car, occupational disability …',
      ],
      beginn: ['Start of cover'],
      ablauf: ['Expiry'],
      kuendbar_bis: ['Cancel by', 'Last day on which the notice must reach the insurer.'],
      beitrag: ['Premium'],
      zahlweise: ['Payment frequency'],
      deckungssumme: ['Sum insured'],
      selbstbeteiligung: ['Excess'],
    },
  },
  abo: {
    name: 'Subscription and membership',
    description: 'Subscriptions, software licences and memberships that renew.',
    tags: ['Deadlines'],
    fields: {
      anbieter: ['Provider'],
      produkt: ['Product or plan'],
      preis: ['Price'],
      intervall: ['Billing interval'],
      naechste_verlaengerung: ['Next renewal'],
      kuendbar_bis: [
        'Cancel by',
        'Last day on which the notice must arrive before the next renewal.',
      ],
      kuendigungsfrist: ['Notice period'],
    },
  },
  versorgerabrechnung: {
    name: 'Electricity and gas bill',
    description:
      'Annual bills from utilities with consumption, monthly instalment and additional payment.',
    tags: ['Energy', 'Cash flow'],
    fields: {
      versorger: ['Utility'],
      kundennummer: ['Customer number'],
      zaehlernummer: ['Meter number'],
      zeitraum_bis: ['Billing period until'],
      verbrauch: ['Consumption', 'Consumption in the billing period, usually in kWh.'],
      arbeitspreis: ['Unit price', 'Price per kWh in cents or euros.'],
      gesamtkosten: ['Total cost'],
      abschlag_neu: ['New instalment', 'Monthly instalment from this bill onwards.'],
      nachzahlung: [
        'Additional payment or credit',
        'Positive for an additional payment, negative for a credit.',
      ],
    },
  },
  zaehlerstand: {
    name: 'Meter reading',
    description: 'Meter readings for electricity, gas, water and heating.',
    tags: ['Energy', 'Property'],
    fields: {
      zaehlernummer: ['Meter number'],
      medium: ['Utility type', 'Electricity, gas, water, heating.'],
      ablesedatum: ['Reading date'],
      stand: ['Reading'],
      einheit: ['Unit', 'kWh, m³ …'],
    },
  },
  nebenkostenabrechnung: {
    name: 'Service charge statement',
    description:
      'Annual statements of operating costs for tenants, with the share per cost type and the result.',
    tags: ['Property', 'Cash flow'],
    fields: {
      objekt: ['Property'],
      zeitraum_bis: ['Billing period until'],
      gesamtkosten: ['Total chargeable costs'],
      anteil: ['Tenant share', 'Costs that fall to the flat.'],
      vorauszahlungen: ['Prepayments made'],
      ergebnis: ['Additional payment or credit'],
      faelligkeit: ['Due on'],
    },
  },
  grundsteuerbescheid: {
    name: 'Property tax assessment',
    description: 'Assessments from the municipality with property tax and due dates.',
    tags: ['Property', 'Tax'],
    fields: {
      gemeinde: ['Municipality'],
      aktenzeichen: ['File number'],
      objekt: ['Plot'],
      jahresbetrag: ['Yearly amount'],
      faelligkeiten: ['Due dates', 'Usually 15 Feb, 15 May, 15 Aug and 15 Nov.'],
    },
  },
  handwerkerrechnung: {
    name: 'Tradesperson invoice',
    description:
      'Invoices from tradespeople with the labour share for the German tax reduction under section 35a EStG.',
    tags: ['Tax', 'Property'],
    fields: {
      handwerker: ['Trade business'],
      auftrag: PROJECT,
      datum: ['Invoice date'],
      leistung: ['Work done'],
      arbeitskosten: ['Labour and travel costs', 'Labour share that is tax-deductible.'],
      material: ['Material costs'],
      brutto: ['Total amount'],
    },
  },
  lieferschein: {
    name: 'Delivery note',
    description: 'Delivery notes with supplier, date and the order they refer to.',
    fields: {
      lieferant: ['Supplier'],
      lieferscheinnummer: ['Delivery note number'],
      lieferdatum: ['Delivery date'],
      bestellnummer: ['Purchase order number', 'Reference to your own order.'],
      empfaenger: ['Delivery address'],
    },
  },
  auftragsbestaetigung: {
    name: 'Order confirmation',
    description: 'Confirmations of orders with delivery date and total.',
    fields: {
      lieferant: ['Supplier'],
      auftragsnummer: ['Order number'],
      datum: ['Date'],
      liefertermin: ['Delivery date'],
      summe: ['Order total'],
    },
  },
  lohnabrechnung: {
    name: 'Payslip',
    description: 'Monthly payslips with gross pay, net pay and deductions.',
    tags: ['HR'],
    fields: {
      arbeitgeber: ['Employer'],
      mitarbeiter: ['Employee'],
      monat: ['Pay month', 'First day of the pay month.'],
      brutto: ['Gross pay'],
      lohnsteuer: ['Income tax'],
      sozialabgaben: ['Social security (employee)'],
      netto: ['Amount paid out'],
    },
  },
  spendenquittung: {
    name: 'Donation receipt',
    description: 'Confirmations of donations for the tax return.',
    tags: ['Tax'],
    fields: {
      empfaenger: ['Recipient', 'Association or organisation.'],
      datum: ['Donation date'],
      betrag: ['Amount'],
      art: ['Kind of donation', 'Money or goods.'],
    },
  },
  arztrechnung: {
    name: 'Medical bill',
    description: 'Bills from doctors, pharmacies and therapists for reimbursement and tax.',
    tags: ['Tax', 'Health'],
    fields: {
      leistungserbringer: ['Practice or pharmacy'],
      datum: ['Invoice date'],
      patient: ['Patient'],
      betrag: ['Amount'],
      erstattet: ['Already reimbursed'],
    },
  },
  kaufbeleg: {
    name: 'Proof of purchase and warranty',
    description:
      'Proofs of purchase for appliances and larger items, with the end of the warranty for your inventory.',
    tags: ['Inventory'],
    fields: {
      haendler: ['Merchant'],
      produkt: ['Product'],
      kaufdatum: ['Purchase date'],
      preis: ['Price'],
      seriennummer: ['Serial number'],
      garantie_bis: ['Warranty until', 'End of the warranty or statutory guarantee.'],
    },
  },
  kfz_dokument: {
    name: 'Vehicle costs',
    description: 'Garage, fuel and other vehicle invoices with the mileage.',
    tags: ['Vehicle'],
    fields: {
      anbieter: ['Garage or petrol station'],
      datum: ['Date'],
      kennzeichen: ['Number plate'],
      kilometerstand: ['Mileage'],
      betrag: ['Amount'],
    },
  },
  businessplan: {
    name: 'Business plan',
    description:
      'Business plans with venture, capital requirement and revenue planning, so that versions can be compared.',
    tags: ['Founding', 'Funding'],
    fields: {
      unternehmen: ['Company', 'Name of the company or venture, usually on the title page.'],
      gruender: ['Founders', 'Names of the people who found or run the company.'],
      stand: ['Version date', 'Date of this version.'],
      vorhaben: ['Venture', 'What the company offers, in one sentence from the summary.'],
      zielgruppe: ['Target group', 'Who the offer is for.'],
      planungszeitraum: [
        'Planning period',
        'Period of the financial plan.',
        ['Dec 2026 to Nov 2029'],
      ],
      kapitalbedarf: ['Capital requirement', 'Total capital needed to found and get going.'],
      umsatz_jahr_1: ['Revenue in year one', 'Planned total revenue of the first year, net.'],
      umsatz_jahr_3: ['Revenue in year three', 'Planned total revenue of the third year, net.'],
      gewinnschwelle: [
        'Break-even point',
        'Point from which income covers expenses.',
        ['Month 14'],
      ],
    },
  },
  geschaeftsmodell: {
    name: 'Business model',
    description:
      'Descriptions of the business model, for example a completed Business Model Canvas.',
    tags: ['Founding', 'Strategy'],
    fields: {
      unternehmen: ['Company', 'Name of the company or product.'],
      stand: ['Version date', 'Date of this version.'],
      wertangebot: [
        'Value proposition',
        'Which problem is solved and what customers gain from it.',
      ],
      kundensegmente: ['Customer segments', 'Groups of customers the offer is aimed at.'],
      kanaele: ['Channels', 'Ways in which customers are reached and supplied.'],
      einnahmequellen: [
        'Revenue streams',
        'How money is made, for example subscription, licence or commission.',
      ],
      schluesselpartner: ['Key partners', 'Important partners and suppliers.'],
      kostenstruktur: ['Cost structure', 'The largest blocks of cost.'],
    },
  },
  produktblatt: {
    name: 'Product sheet',
    description:
      'One product or offer per document: together, the sheets give you your product portfolio as a table.',
    tags: ['Products', 'Sales'],
    fields: {
      produkt: ['Product', 'Name of the product or service.'],
      artikelnummer: ['Item number', 'Your own item or product number.'],
      kategorie: ['Category', 'Product group or product line.'],
      zielgruppe: ['Target group', 'Who the product is for.'],
      nutzen: ['Benefit', 'Most important benefit or unique selling point.'],
      preis: ['Price', 'Selling price, or price of the entry plan.'],
      verfuegbar_ab: ['Available from', 'Date of the market launch.'],
      status: ['Status', 'Idea, in development, on the market or discontinued.', ['On the market']],
    },
  },
  beteiligung: {
    name: 'Investment and funding round',
    description:
      'Term sheets, investment agreements and convertible loans with amount, valuation and deadlines.',
    tags: ['Investors', 'Deadlines'],
    fields: {
      gesellschaft: ['Company', 'Company that is invested in.'],
      investor: ['Investor', 'Person or company providing the capital.'],
      art: ['Type', 'Term sheet, investment agreement or convertible loan.', ['Convertible loan']],
      betrag: ['Investment amount', 'Amount the investor pays.'],
      bewertung: ['Pre-money valuation', 'Value of the company before the investment.'],
      anteil: ['Share in percent', 'Share held by the investor after the round.'],
      datum: ['Date', 'Date of the signature or the offer.'],
      gueltig_bis: [
        'Valid until',
        'Day until which the offer can be accepted, or the end of the term of a loan.',
      ],
    },
  },
  foerderbescheid: {
    name: 'Grant approval',
    description:
      'Approvals of grants and subsidised loans with file number, period and deadline for the proof of use.',
    tags: ['Grants', 'Deadlines'],
    fields: {
      foerdergeber: ['Funding body', 'Body that provides the funding.'],
      programm: ['Programme', 'Name of the funding programme.'],
      aktenzeichen: [
        'File number',
        'File or funding reference number. Approval, changes and proofs carry the same number.',
      ],
      summe: ['Approved amount', 'Approved funding.'],
      beginn: ['Approved from', 'Start of the approval period.'],
      ende: ['Approved until', 'End of the approval period.'],
      nachweis_bis: ['Proof of use by', 'Last day to submit the proof of use.'],
    },
  },
  handelsregister: {
    name: 'Commercial register extract',
    description: 'Register extracts and founding documents of the company.',
    tags: ['Company'],
    fields: {
      firma: ['Company name', 'Registered name of the company.'],
      registernummer: [
        'Register number',
        'Number in the German commercial register, with its section.',
      ],
      gericht: ['Register court', 'Local court that keeps the register.'],
      sitz: ['Registered office', 'Place where the company is based.'],
      stammkapital: ['Share capital', 'Registered share capital.'],
      geschaeftsfuehrung: ['Management', 'Registered managing directors or board members.'],
      stand: ['As of', 'Date of retrieval or of the last entry.'],
    },
  },
  nda: {
    name: 'Non-disclosure agreement',
    description: 'Confidentiality agreements (NDA) with partner, purpose and term.',
    tags: ['Contracts', 'Deadlines'],
    fields: {
      partner: ['Partner', 'Other party to the agreement.'],
      zweck: ['Purpose', 'Reason for exchanging information.'],
      datum: ['Date', 'Day it takes effect or was signed.'],
      ende: ['End of term', 'End of the duty of confidentiality, if given as a date.'],
      vertragsstrafe: ['Contractual penalty', 'Amount of the penalty for a breach.'],
    },
  },
  lebenslauf: {
    name: 'CV',
    description:
      'CVs at a glance: position, experience, degree and skills. Deliberately without age, origin or marital status.',
    tags: ['Applications', 'HR'],
    fields: {
      name: ['Name', 'First and last name of the person.'],
      email: ['Email', 'Email address of the person.'],
      telefon: ['Phone', 'Phone number of the person.'],
      wohnort: ['Place of residence', 'Place of residence without the street.'],
      position: ['Current position', 'Most recent job in the career history.'],
      arbeitgeber: ['Current employer', 'Employer in the most recent job.'],
      seit: ['In this position since', 'Start of the most recent job.'],
      abschluss: [
        'Highest qualification',
        'Highest school, vocational or university qualification, with subject.',
      ],
      sprachen: ['Languages', 'Languages with level.', ['German, English (C1)']],
      kenntnisse: ['Skills', 'Professional skills, tools and software.'],
    },
  },
  bewerbung: {
    name: 'Job application',
    description:
      'Cover letters with job, start date and desired salary, for applicants as well as HR departments.',
    tags: ['Applications', 'HR'],
    fields: {
      name: ['Name', 'Person who is applying.'],
      stelle: ['Job', 'Job the application is for, usually in the subject line.'],
      unternehmen: ['Company', 'Recipient of the application.'],
      kennziffer: [
        'Reference number',
        'Reference number of the job. The job ad and the applications carry the same number.',
      ],
      datum: ['Date', 'Date of the cover letter.'],
      eintritt: ['Earliest start', 'Day from which the person can start.'],
      gehaltswunsch: ['Desired salary', 'Desired yearly salary, gross.'],
      kuendigungsfrist: ['Notice period', 'Notice period of the current job.'],
    },
  },
  arbeitszeugnis: {
    name: 'Employment reference',
    description: 'Final and interim references with employer, position and period.',
    tags: ['Applications', 'HR'],
    fields: {
      name: ['Name', 'Person the reference is issued for.'],
      arbeitgeber: ['Employer', 'Company that issues the reference.'],
      position: ['Position', 'Job in the company.'],
      von: ['Employed from', 'Start of the employment.'],
      bis: ['Employed until', 'End of the employment; empty for an interim reference.'],
      art: ['Type', 'Simple, qualified or interim reference.', ['Interim reference']],
      datum: ['Issued on', 'Date of the reference.'],
    },
  },
  stellenanzeige: {
    name: 'Job advertisement',
    description:
      'Job ads with application deadline, location and salary, so that no deadline is missed.',
    tags: ['Applications', 'Deadlines'],
    fields: {
      stelle: ['Job', 'Title of the advertised job.'],
      unternehmen: ['Company', 'Employer.'],
      kennziffer: ['Reference number', 'Reference number of the job.'],
      ort: ['Place of work', 'Place, or details on remote work.'],
      frist: ['Application deadline', 'Last day to apply.'],
      beginn: ['Start of work', 'Planned start.'],
      gehalt: ['Salary', 'Salary, salary range or pay group.'],
    },
  },
  zertifikat: {
    name: 'Degree and certificate',
    description:
      'School, university and vocational qualifications, certificates and confirmations of attendance.',
    tags: ['Applications', 'Training'],
    fields: {
      name: ['Name', 'Person who holds the qualification.'],
      titel: ['Qualification or course', 'Name of the degree, certificate or course.'],
      einrichtung: ['Institution', 'School, university, chamber or provider.'],
      datum: ['Date', 'Day it was issued.'],
      note: ['Grade', 'Overall grade or result.'],
      gueltig_bis: ['Valid until', 'Expiry date, if the certificate is limited in time.'],
    },
  },
  angebot: {
    name: 'Quote and cost estimate',
    description:
      'Quotes with total and binding period, for your own business and for comparing several tradespeople.',
    tags: ['Trades', 'Deadlines'],
    fields: {
      angebotsnummer: ['Quote number', 'Number of the quote.'],
      auftrag: PROJECT,
      betrieb: ['Provider', 'Business making the offer, from the letterhead or sender.'],
      kunde: ['Customer', 'Recipient of the quote.'],
      bauvorhaben: SITE,
      leistung: ['Work', 'Work offered, in one sentence.'],
      datum: ['Quote date', 'Date of the quote.'],
      gueltig_bis: ['Valid until', 'Last day on which the quote can be accepted (binding period).'],
      brutto: ['Quote total', 'Total of the quote including VAT.'],
      arbeitskosten: ['Labour costs', 'Labour share of the quote, if shown separately.'],
      ausfuehrung: ['Execution', 'Planned period of the work.', ['Weeks 12 to 14']],
    },
  },
  aufmass: {
    name: 'Site measurement',
    description:
      'Measurement sheets with trade, quantity and date as the basis for progress and final invoices.',
    tags: ['Trades', 'Billing'],
    fields: {
      aufmassnummer: ['Measurement number', 'Number of the measurement sheet.'],
      auftrag: PROJECT,
      bauvorhaben: SITE,
      gewerk: ['Trade', 'Trade or area of work.', ['Painting']],
      bauteil: ['Building part or room', 'Room, floor or building part that was measured.'],
      datum: ['Date', 'Day of the measurement.'],
      menge: ['Total quantity', 'Sum of the measured quantity without unit.'],
      einheit: ['Unit', 'Unit of the total quantity.', ['m²', 'linear metres', 'pieces']],
      ersteller: ['Measured by', 'Person or business that took the measurements.'],
    },
  },
  abnahmeprotokoll: {
    name: 'Acceptance certificate',
    description:
      'Acceptance of building work with result, reservations and end of warranty, so that the last day for defects does not slip by.',
    tags: ['Trades', 'Deadlines'],
    fields: {
      auftrag: PROJECT,
      bauvorhaben: SITE,
      auftraggeber: ['Client', 'Person or company that accepts the work.'],
      auftragnehmer: ['Contractor', 'Business whose work is accepted.'],
      leistung: ['Accepted work', 'All of the work, or the part that was accepted.'],
      datum: ['Acceptance date', 'Day of the acceptance.'],
      ergebnis: [
        'Result',
        'Accepted without defects, accepted with reservations or refused.',
        ['Accepted with reservations'],
      ],
      maengel_bis: ['Fix defects by', 'Deadline for the defects named in the certificate.'],
      gewaehrleistung_bis: [
        'Warranty until',
        'End of the warranty, if the certificate gives it as a date.',
      ],
    },
  },
  maengelanzeige: {
    name: 'Notice of defects',
    description:
      'Reported defects with a deadline for fixing them, for clients as well as contractors.',
    tags: ['Trades', 'Deadlines'],
    fields: {
      auftrag: PROJECT,
      bauvorhaben: SITE,
      auftraggeber: ['Client', 'Person or company reporting the defect.'],
      auftragnehmer: ['Contractor', 'Business that is to fix the defect.'],
      mangel: ['Defect', 'Short description of the defect.'],
      ort: ['Location of the defect', 'Room or building part.'],
      datum: ['Date of the notice', 'Date of the letter.'],
      frist: ['Deadline for fixing', 'Last day by which the defect is to be fixed.'],
      status: ['Status', 'Open, in progress or done, if stated.'],
    },
  },
};

export const LABEL_SETS_EN: Record<string, LabelSetTexts> = {
  ...EVERYDAY_LABEL_SETS_EN,
  steuer: {
    name: 'Tax return',
    description: 'Documents for the German income tax return, sorted by the sections of the form.',
    tags: ['Tax', 'Receipts'],
    labels: {
      Werbungskosten: [
        'Work-related expenses',
        'Expenses for your job: work equipment, specialist books, training, commuting, home office.',
      ],
      Sonderausgaben: [
        'Special expenses',
        'Contributions to health, care and pension insurance, church tax, childcare and school fees.',
      ],
      Handwerkerleistungen: [
        'Tradesperson services',
        'Invoices from tradespeople for repairs, renovation or maintenance in your own home, with labour shown separately.',
      ],
      'Haushaltsnahe Dienstleistungen': [
        'Household services',
        'Invoices for cleaning, gardening, caretaking, snow clearing or care in your own household.',
      ],
      Spenden: [
        'Donations',
        'Donation confirmations and receipts from charities and political parties.',
      ],
      Steuerbescheid: [
        'Tax assessment',
        'Assessments and letters from the tax office about income tax, prepayments and refunds.',
      ],
      Kapitalerträge: [
        'Investment income',
        'Annual tax certificates from banks and brokers on interest, dividends and capital gains.',
      ],
    },
  },
  haushalt: {
    name: 'Household',
    description: 'Basic order for private papers: from invoices and contracts to warranties.',
    tags: ['Private', 'Filing'],
    labels: {
      Rechnung: [
        'Invoice',
        'Invoices for purchases and services with invoice number, amount and payment term.',
      ],
      Vertrag: ['Contract', 'Contracts and agreements with term, notice period and signatures.'],
      Versicherung: ['Insurance', 'Policies, premium invoices and letters from insurers.'],
      Bank: ['Bank', 'Bank statements, credit card statements and messages from the bank.'],
      Garantie: [
        'Warranty',
        'Proofs of purchase and warranty cards for appliances and larger purchases.',
      ],
      Behörde: [
        'Authorities',
        'Letters from public authorities: decisions, applications, IDs and registration certificates.',
      ],
      Wohnen: [
        'Home',
        'Rental agreement, service charge statement, property management and papers about the flat.',
      ],
    },
  },
  vermietung: {
    name: 'Letting property',
    description:
      'For private landlords: everything about rented flats, sorted for Anlage V of the German tax return.',
    tags: ['Property', 'Anlage V'],
    labels: {
      Mietvertrag: [
        'Rental agreement',
        'Rental agreements, amendments and rent increases with rent, service charges and deposit.',
      ],
      Nebenkosten: [
        'Service charges',
        'Service charge statements, property charges, waste, water, communal electricity and caretaker.',
      ],
      Instandhaltung: [
        'Maintenance',
        'Invoices for repairs, renovation and maintenance of the rented property.',
      ],
      Hausgeld: [
        'Owners’ association fees',
        'Fee statements, budgets and minutes of the owners’ meeting.',
      ],
      Finanzierung: [
        'Financing',
        'Loan agreements, interest certificates and repayment plans of the mortgage.',
      ],
      Grundsteuer: ['Property tax', 'Property tax assessments and assessments of the tax value.'],
      Mieterkorrespondenz: [
        'Tenant correspondence',
        'Letters to and from tenants: reports of defects, notices to quit, handover records.',
      ],
    },
  },
  buchhaltung: {
    name: 'Accounting for the self-employed',
    description:
      'The kinds of records a German tax adviser expects for the accounts of small businesses.',
    tags: ['Accounting', 'Tax'],
    labels: {
      Eingangsrechnung: [
        'Supplier invoice',
        'Invoices from suppliers and service providers to your own business.',
      ],
      Ausgangsrechnung: ['Customer invoice', 'Invoices from your own business to customers.'],
      Kassenbeleg: ['Cash receipt', 'Till receipts for small cash expenses.'],
      Reisekosten: [
        'Travel expenses',
        'Tickets, hotel invoices, fuel receipts and allowances from business trips.',
      ],
      Bewirtung: [
        'Business meals',
        'Restaurant receipts for business meals with occasion and participants.',
      ],
      Anlagevermögen: [
        'Fixed assets',
        'Invoices for longer-lasting purchases such as computers, machines or furniture.',
      ],
      Umsatzsteuer: [
        'VAT',
        'Advance VAT returns, assessments and letters from the tax office about VAT.',
      ],
    },
  },
  energie: {
    name: 'Energy and utilities',
    description:
      'Electricity, gas, water and heating: keep bills, instalments and meter readings apart.',
    tags: ['Energy', 'Consumption'],
    labels: {
      Strom: [
        'Electricity',
        'Electricity bills, instalment plans and contract papers from the electricity supplier.',
      ],
      Gas: ['Gas', 'Gas bills and instalment plans from the gas supplier.'],
      Wasser: ['Water', 'Water and sewage bills from the municipal utility.'],
      Wärme: ['Heating', 'District heating and heating cost bills.'],
      Zählerstand: ['Meter reading', 'Reading slips and notices of meter readings.'],
      Photovoltaik: [
        'Solar power',
        'Papers about the solar system: feed-in payments, grid operator, maintenance.',
      ],
    },
  },
  personal: {
    name: 'Personnel file',
    description: 'Employee documents, sorted by the usual sections of a personnel file.',
    tags: ['HR', 'Staff'],
    labels: {
      Arbeitsvertrag: [
        'Employment contract',
        'Employment contracts, amendments and supplementary agreements.',
      ],
      Gehaltsabrechnung: ['Payslip', 'Monthly payslips with gross pay, net pay and deductions.'],
      Krankmeldung: ['Sick note', 'Certificates of incapacity for work and sick notes.'],
      Urlaub: ['Holiday', 'Holiday requests and approvals.'],
      Zeugnis: ['Reference', 'Final and interim employment references.'],
      Weiterbildung: [
        'Training',
        'Confirmations of attendance, certificates and training records.',
      ],
      Sozialversicherung: [
        'Social security',
        'Notices and certificates for social security and health insurance.',
      ],
    },
  },
  gesundheit: {
    name: 'Health',
    description:
      'Medical bills, prescriptions and letters from the health insurer, also for reimbursement.',
    tags: ['Health', 'Reimbursement'],
    labels: {
      Arztrechnung: [
        'Medical bill',
        'Bills from doctors, dentists and therapists under the German fee schedules GOÄ or GOZ.',
      ],
      Rezept: ['Prescription', 'Prescriptions, referrals for treatment and pharmacy receipts.'],
      Befund: ['Medical findings', 'Doctors’ letters, findings and laboratory results.'],
      Krankenkasse: [
        'Health insurer',
        'Letters from the health insurer: contributions, benefit statements and reimbursements.',
      ],
      Pflege: ['Care', 'Papers from the care insurer and invoices from care services.'],
    },
  },
  fahrzeug: {
    name: 'Vehicle',
    description:
      'Everything about the car: purchase, registration, garage, insurance, tax and inspections.',
    tags: ['Vehicle', 'Mobility', 'Car'],
    labels: {
      Werkstatt: ['Garage', 'Garage invoices for servicing, repairs and tyre changes.'],
      Tanken: ['Fuel', 'Fuel receipts and charging receipts.'],
      'Kfz-Versicherung': ['Car insurance', 'Policies and premium invoices for the car.'],
      'Kfz-Steuer': ['Vehicle tax', 'Vehicle tax assessments from the main customs office.'],
      Hauptuntersuchung: [
        'Vehicle inspection',
        'Reports from TÜV, DEKRA or GTÜ on the general inspection.',
      ],
      'Leasing und Finanzierung': [
        'Leasing and financing',
        'Lease agreements, financing and instalments for the vehicle.',
      ],
      Fahrzeugkauf: ['Vehicle purchase', 'Contracts and invoices for buying or selling a vehicle.'],
      Zulassung: [
        'Registration',
        'Registration certificates and letters from the vehicle registration office.',
      ],
      'Unfall und Schaden': [
        'Accident and damage',
        'Accident reports, assessments and letters from the insurer about a claim.',
      ],
      Bußgeld: ['Traffic fine', 'Warnings, hearings and fines from road traffic.'],
      Führerschein: [
        'Driving licence',
        'Driving licences, papers from the driving school and letters from the licensing office.',
      ],
    },
  },
  vertraege: {
    name: 'Contracts and subscriptions',
    description:
      'Running contracts with deadlines: mobile phone, internet, streaming and memberships.',
    tags: ['Deadlines', 'Subscriptions'],
    labels: {
      Mobilfunk: ['Mobile phone', 'Mobile contracts and phone bills.'],
      Internet: ['Internet', 'Contracts and invoices for DSL, fibre or cable.'],
      Streaming: ['Streaming', 'Subscriptions for video, music and software.'],
      Mitgliedschaft: ['Membership', 'Memberships in clubs, gyms and associations.'],
      Kündigung: ['Cancellation', 'Cancellation letters and confirmations of cancellation.'],
    },
  },
  startup: {
    name: 'Founding and start-ups',
    description:
      'Everything that piles up in the first years: from the business plan to the funding round.',
    tags: ['Founding', 'Investors'],
    labels: {
      Businessplan: [
        'Business plan',
        'Business plans with summary, market, organisation and financial plan.',
      ],
      Geschäftsmodell: [
        'Business model',
        'Descriptions of the business model, Business Model Canvas, value proposition and revenue model.',
      ],
      Produktportfolio: [
        'Product portfolio',
        'Product sheets, service descriptions, price lists and overviews of the offer.',
      ],
      Finanzplan: [
        'Financial plan',
        'Revenue, cost and cash planning, usually as tables covering several years.',
      ],
      'Pitch-Deck': [
        'Pitch deck',
        'Presentations for investors with problem, solution, market, team and capital requirement.',
      ],
      Marktanalyse: ['Market analysis', 'Studies of market, target group and competitors.'],
      Beteiligung: [
        'Investment',
        'Term sheets, investment agreements, convertible loans and lists of shareholders.',
      ],
      Förderung: ['Grants', 'Grant applications, approvals and proofs of use.'],
      Gesellschaft: [
        'Company',
        'Articles of association, commercial register extract, shareholder resolutions and trade registration.',
      ],
      'Marke und Patent': [
        'Trade mark and patent',
        'Applications and certificates for trade marks, patents and designs.',
      ],
      Vertraulichkeit: [
        'Confidentiality',
        'Non-disclosure agreements (NDA) with partners, customers and service providers.',
      ],
    },
  },
  bewerbung: {
    name: 'Job applications',
    description: 'For your own job search and for everyone who receives applications.',
    tags: ['Applications', 'HR'],
    labels: {
      Lebenslauf: ['CV', 'CVs in table form with work experience, education and skills.'],
      Anschreiben: ['Cover letter', 'Cover letters and letters of motivation for a specific job.'],
      Arbeitszeugnis: [
        'Employment reference',
        'Final and interim references and letters of recommendation from former employers.',
      ],
      'Abschluss und Zertifikat': [
        'Degree and certificate',
        'School and university certificates, vocational qualifications, certificates and confirmations of attendance.',
      ],
      Stellenanzeige: [
        'Job advertisement',
        'Job ads with tasks, requirements and application deadline.',
      ],
      Einladung: [
        'Invitation',
        'Invitations to interviews and aptitude tests with date and place.',
      ],
      Zusage: ['Acceptance', 'Acceptances, contract offers and letters of appointment.'],
      Absage: ['Rejection', 'Rejections, from companies as well as from applicants.'],
    },
  },
  bau: {
    name: 'Trades and construction',
    description:
      'A building project from the quote to the end of the warranty, for contractors and clients.',
    tags: ['Trades', 'Construction site'],
    labels: {
      Angebot: ['Quote', 'Quotes and cost estimates with work, prices and binding period.'],
      Leistungsverzeichnis: [
        'Bill of quantities',
        'Tenders and bills of quantities with items and quantities.',
      ],
      Auftrag: ['Order', 'Orders placed, order confirmations and construction contracts.'],
      Nachtrag: [
        'Variation',
        'Supplementary quotes and instructions for changed or additional work.',
      ],
      Aufmaß: [
        'Site measurement',
        'Measurement sheets and quantity surveys with rooms, dimensions and units.',
      ],
      Bautagebuch: [
        'Construction diary',
        'Daily site reports with weather, staff, work and incidents.',
      ],
      Abnahme: ['Acceptance', 'Acceptance and handover certificates with result and signatures.'],
      Mangel: ['Defect', 'Notices of defects, defect lists and proof that they were fixed.'],
      Abschlagsrechnung: [
        'Progress invoice',
        'Progress and partial invoices for work already done.',
      ],
      Schlussrechnung: ['Final invoice', 'Final invoices less the progress payments made.'],
      'Pläne und Fotos': [
        'Plans and photos',
        'Floor plans, drawings, sketches and photos of the site.',
      ],
    },
  },
};

export const AUTOMATIONS_EN: Record<string, EntryTexts & { parameters: Record<string, string> }> = {
  notice: {
    name: 'Notice periods',
    description:
      'Reminds you in good time before the last day to cancel and asks what should happen to the contract.',
    parameters: { days: 'Days before' },
  },
  due: {
    name: 'Invoices before they are due',
    description: 'Sends you an email a few days before the due date.',
    parameters: { days: 'Days before' },
  },
  high: {
    name: 'Check high amounts',
    description: 'Asks when a document contains an amount above your limit.',
    parameters: { limit: 'Limit' },
  },
  file: {
    name: 'File by document type',
    description: 'Moves every new document of one type into the right folder.',
    parameters: { kind: 'Document type', target: 'Target folder' },
  },
  publish: {
    name: 'Publish settled documents',
    description: 'Keeps a version as soon as all values of a document are settled.',
    parameters: {},
  },
  handover: {
    name: 'Pass on records',
    description:
      'Hands settled documents of one type to a connector, for example for your tax adviser.',
    parameters: { kind: 'Document type', to: 'Connector' },
  },
};
