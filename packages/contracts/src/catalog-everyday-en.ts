// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
// English texts of the schemas and label sets for everyday life, by entry id and field key or
// label name. `catalog-en.ts` takes them in.

import type { LabelSetTexts, SchemaTexts } from './catalog-en.js';

const OBJECTION = 'Last day to object, if given as a date.';
const NOTICE_DATE = 'Date printed on the notice.';
const PENSION_NUMBER = 'Pension insurance number (social security number).';

export const EVERYDAY_SCHEMAS_EN: Record<string, SchemaTexts> = {
  standesamt_urkunde: {
    name: 'Birth, marriage and death certificate',
    description: 'Certificates from the registry office with person, event and register number.',
    tags: ['Family', 'Registry office'],
    fields: {
      art: ['Kind of certificate', 'Birth, marriage or death certificate.', ['Birth certificate']],
      person: ['Person', 'Person the certificate is about; both names for a marriage.'],
      datum: ['Date of the event', 'Day of birth, marriage or death.'],
      ort: ['Place', 'Place of the event.'],
      standesamt: ['Registry office', 'Registry office that issued the certificate.'],
      registernummer: ['Register number', 'Number of the entry in the register.'],
      ausgestellt_am: ['Issued on', 'Date the certificate was issued.'],
    },
  },
  ausweis: {
    name: 'ID card and passport',
    description:
      'ID cards, passports, residence permits and driving licences, so that none expires unnoticed.',
    tags: ['Family', 'Deadlines'],
    fields: {
      art: ['Kind of ID', 'ID card, passport, residence permit or driving licence.', ['Passport']],
      person: ['Person', 'First and last name of the person.'],
      nummer: ['ID number', 'Number or serial number of the document.'],
      behoerde: ['Issuing authority', 'Authority that issued the document.'],
      ausgestellt_am: ['Issued on', 'Date of issue.'],
      gueltig_bis: ['Valid until', 'Last day the document is valid.'],
    },
  },
  elterngeldbescheid: {
    name: 'Parental allowance notice',
    description:
      'Decisions of the parental allowance office with amount, period and deadline for objections.',
    tags: ['Child', 'Deadlines'],
    fields: {
      behoerde: ['Parental allowance office', 'Authority that issues the notice.'],
      aktenzeichen: ['File number', 'File number on all letters about the application.'],
      elternteil: ['Parent', 'Person who receives the allowance.'],
      kind: ['Child', 'Name of the child.'],
      datum: ['Date of the notice', NOTICE_DATE],
      betrag: ['Amount per month', 'Allowance for one month of the child’s life.'],
      von: ['Paid from', 'First day of the period.'],
      bis: ['Paid until', 'Last day of the period.'],
      widerspruch_bis: ['Object by', OBJECTION],
    },
  },
  kindergeldbescheid: {
    name: 'Child benefit notice',
    description: 'Decisions and letters from the family benefits office about child benefit.',
    tags: ['Child', 'Family benefits office'],
    fields: {
      familienkasse: ['Family benefits office', 'Office that issues the notice.'],
      kindergeldnummer: ['Child benefit number', 'Number on all letters from the office.'],
      kind: ['Child', 'Child or children the benefit is paid for.'],
      datum: ['Date of the notice', NOTICE_DATE],
      betrag: ['Amount per month', 'Monthly payment.'],
      bis: ['Granted until', 'End of the payment, for example on the 18th birthday.'],
      nachweis_bis: ['Proof by', 'Last day to send the requested papers.'],
    },
  },
  betreuungsvertrag: {
    name: 'Childcare contract',
    description:
      'Contracts with nursery, childminder or after-school club, with fee and notice period.',
    tags: ['Child', 'Deadlines'],
    fields: {
      einrichtung: ['Childcare provider', 'Nursery, childminder or after-school club.'],
      kind: ['Child', 'Name of the child.'],
      beginn: ['Start', 'First day of care.'],
      ende: ['End', 'Last day of care, if agreed.'],
      umfang: ['Hours of care', 'Agreed hours per day or week.', ['35 hours per week']],
      beitrag: ['Fee per month', 'Monthly fee paid by the parents.'],
      essensgeld: ['Meals', 'Monthly amount for meals, if shown separately.'],
      kuendigungsfrist: ['Notice period', 'Notice needed to end the contract.'],
    },
  },
  elternbrief: {
    name: 'Letter to parents',
    description: 'Letters from nursery and school with date, reply and costs.',
    tags: ['Child', 'School'],
    fields: {
      einrichtung: ['School or nursery', 'School or nursery that writes.'],
      kind: ['Child or class', 'Child, class or group the letter is about.'],
      anlass: ['Occasion', 'What it is about, for example parents’ evening, trip or closing days.'],
      datum: ['Date', 'Date of the letter.'],
      termin: ['Event date', 'Day of the event.'],
      rueckmeldung_bis: ['Reply by', 'Last day to answer or give consent.'],
      kosten: ['Costs', 'Amount the parents should pay.'],
    },
  },
  schulzeugnis: {
    name: 'School report',
    description: 'Half-year, annual and final reports of the children.',
    tags: ['Child', 'School'],
    fields: {
      kind: ['Pupil', 'Child the report is about.'],
      schule: ['School', 'Name of the school.'],
      klasse: ['Class', 'Class or year group.'],
      zeitraum: ['School year', 'School year and half-year.', ['2026/27, first half']],
      art: ['Kind of report', 'Half-year, annual or final report.'],
      datum: ['Issued on', 'Date of the report.'],
      durchschnitt: ['Average grade', 'Average of the grades, if given.'],
    },
  },
  vorsorgeuntersuchung: {
    name: 'Check-up and vaccination',
    description: 'Records of check-ups and vaccinations with the next appointment.',
    tags: ['Child', 'Health'],
    fields: {
      person: ['Person', 'Child or adult who was examined or vaccinated.'],
      art: ['Check-up or vaccination', 'Name of the check-up or vaccination.'],
      datum: ['Date', 'Day of the check-up or vaccination.'],
      praxis: ['Practice', 'Practice that did the check-up or vaccination.'],
      naechster_termin: ['Next appointment', 'Day of the next check-up or booster.'],
    },
  },
  vollmacht: {
    name: 'Power of attorney and living will',
    description:
      'Powers of attorney, care directives and living wills, and where the original is kept.',
    tags: ['Provision', 'Family'],
    fields: {
      art: [
        'Kind',
        'Lasting power of attorney, care directive, living will or bank mandate.',
        ['Lasting power of attorney'],
      ],
      person: ['Issued by', 'Person the document applies to.'],
      bevollmaechtigt: ['Authorised person', 'Person who may act.'],
      datum: ['Date', 'Day it was signed or last confirmed.'],
      notariat: ['Notary', 'Notary who recorded or certified it.'],
      registernummer: [
        'Register number',
        'Number in the central register or the notary’s register.',
      ],
      original: ['Place of the original', 'Where the original is kept, if given.'],
    },
  },
  testament: {
    name: 'Will and certificate of inheritance',
    description: 'Wills, inheritance contracts and letters from the probate court.',
    tags: ['Provision', 'Inheritance'],
    fields: {
      art: [
        'Kind',
        'Will, inheritance contract, certificate of inheritance or record of the opening.',
        ['Certificate of inheritance'],
      ],
      erblasser: ['Testator', 'Person whose estate is settled.'],
      erben: ['Heirs', 'Named heirs, with their share if given.'],
      datum: ['Date', 'Date of the signature or letter.'],
      gericht: ['Probate court or notary', 'Office that records, keeps or issues it.'],
      aktenzeichen: ['File number', 'File number of the probate court.'],
    },
  },
  immobilienkauf: {
    name: 'Property purchase contract',
    description: 'Notarial contracts for a house, flat or plot with price and handover.',
    tags: ['Property', 'Purchase'],
    fields: {
      objekt: ['Property', 'Address of the house, flat or plot.'],
      verkaeufer: ['Seller', 'Person or company that sells.'],
      kaeufer: ['Buyer', 'Person or people who buy.'],
      kaufpreis: ['Purchase price', 'Agreed price without additional costs.'],
      datum: ['Date of notarisation', 'Day the contract was notarised.'],
      notariat: ['Notary', 'Notary who recorded the contract.'],
      urkundennummer: [
        'Deed number',
        'Number of the deed; later letters from the notary name it too.',
      ],
      zahlung_bis: ['Price due on', 'Day by which to pay, if given as a date.'],
      uebergabe: ['Handover', 'Day on which possession, benefits and charges pass on.'],
      flaeche: ['Area in m²', 'Plot or living area according to the contract.'],
    },
  },
  grundbuchauszug: {
    name: 'Land register extract',
    description:
      'Extracts and messages from the land registry with owner, parcel and encumbrances.',
    tags: ['Property'],
    fields: {
      grundbuchamt: ['Land registry', 'Local court that keeps the register.'],
      blatt: ['Folio', 'Register and folio number.', ['Musterstadt, folio 1204']],
      flurstueck: ['Parcel', 'District, section and parcel number.'],
      eigentuemer: ['Owner', 'Registered owners from section I.'],
      lasten: ['Encumbrances', 'Entries from section II, for example a right of way.'],
      grundschuld: ['Land charge', 'Registered amount from section III.'],
      stand: ['As of', 'Date of the extract.'],
    },
  },
  immobiliendarlehen: {
    name: 'Mortgage loan',
    description: 'Loan agreements and annual statements with the end of the fixed interest period.',
    tags: ['Financing', 'Deadlines'],
    fields: {
      bank: ['Bank', 'Bank or building society that grants the loan.'],
      darlehensnummer: ['Loan number', 'Number of the loan; all letters about it carry it.'],
      darlehenssumme: ['Loan amount', 'Agreed amount of the loan.'],
      zinssatz: ['Interest rate in percent', 'Fixed borrowing rate per year, e.g. 3.4 for 3.4%.'],
      rate: ['Instalment per month', 'Monthly instalment of interest and repayment.'],
      zinsbindung_bis: ['Fixed rate until', 'Last day on which the interest rate is fixed.'],
      restschuld: ['Remaining debt', 'Outstanding amount on the given date.'],
      stand: ['As of', 'Date of the contract or statement.'],
    },
  },
  energieausweis: {
    name: 'Energy certificate',
    description: 'Energy certificates for homes with energy value, class and validity.',
    tags: ['Property', 'Energy'],
    fields: {
      objekt: ['Building', 'Address of the building.'],
      registriernummer: ['Registration number', 'Registration number of the certificate.'],
      art: [
        'Kind of certificate',
        'Based on calculated demand or on measured consumption.',
        ['Demand certificate'],
      ],
      kennwert: ['Final energy in kWh/(m²·a)', 'Final energy demand or consumption per year.'],
      klasse: ['Energy efficiency class', 'Class from A+ to H.'],
      baujahr: ['Year of construction', 'Year the building was built.'],
      energietraeger: ['Energy source', 'What the heating runs on.', ['Natural gas']],
      gueltig_bis: ['Valid until', 'Last day the certificate is valid.'],
    },
  },
  wartung: {
    name: 'Home maintenance and inspection',
    description:
      'Records for heating, chimney, smoke alarms and other systems with the next appointment.',
    tags: ['House', 'Deadlines'],
    fields: {
      anlage: ['System', 'What was serviced or inspected.', ['Gas heating', 'Chimney']],
      betrieb: ['Company', 'Specialist company or chimney sweep.'],
      objekt: ['Building', 'Address or part of the building.'],
      datum: ['Date', 'Day of the service or inspection.'],
      ergebnis: ['Result', 'In order, or defects found.'],
      maengel_bis: ['Fix defects by', 'Deadline for the listed defects.'],
      naechster_termin: ['Next appointment', 'Day the next service or inspection is due.'],
    },
  },
  grundbesitzabgaben: {
    name: 'Municipal property charges notice',
    description:
      'Notices from the municipality for waste, sewage and street cleaning, often with property tax.',
    tags: ['House', 'Municipality'],
    fields: {
      gemeinde: ['Municipality', 'Municipality or association that issues the notice.'],
      kassenzeichen: ['Payment reference', 'Reference or file number to state when paying.'],
      objekt: ['Plot', 'Address of the plot.'],
      datum: ['Date of the notice', NOTICE_DATE],
      jahresbetrag: ['Annual amount', 'Total of all charges for the year.'],
      muell: ['Waste collection', 'Share for waste disposal.'],
      abwasser: ['Sewage', 'Share for waste water and rainwater.'],
      rate: ['Next instalment', 'Amount to pay next.'],
      faelligkeit: ['Next instalment due on', 'Day by which to pay the next instalment.'],
    },
  },
  baugenehmigung: {
    name: 'Building permit',
    description: 'Permits and preliminary decisions with file number, conditions and validity.',
    tags: ['House', 'Building'],
    fields: {
      behoerde: ['Building authority', 'Authority that grants the permit.'],
      aktenzeichen: [
        'File number',
        'File number of the application; all letters about it carry it.',
      ],
      vorhaben: ['Project', 'What may be built or changed.', ['Adding a conservatory']],
      objekt: ['Plot', 'Address or parcel number.'],
      datum: ['Date', 'Date of the permit.'],
      gueltig_bis: ['Valid until', 'Last day by which building must have started.'],
      auflagen: ['Conditions', 'Conditions in short.'],
      gebuehr: ['Fee', 'Fee for the permit.'],
    },
  },
  hausgeldabrechnung: {
    name: 'Owners’ association statement',
    description:
      'Annual statements and budgets of the owners’ association with result and new monthly fee.',
    tags: ['Flat', 'Ownership'],
    fields: {
      verwaltung: ['Property management', 'Management company that issues the statement.'],
      objekt: ['Flat', 'Address and number of the flat.'],
      zeitraum_bis: ['Billing period until', 'Last day of the billing period.'],
      kosten: ['Share of the costs', 'Costs that fall to the flat.'],
      ergebnis: [
        'Additional payment or credit',
        'Positive for an additional payment, negative for a credit.',
      ],
      faelligkeit: ['Due on', 'Day by which to make an additional payment.'],
      hausgeld_neu: ['New fee per month', 'Monthly fee according to the budget.'],
      ruecklage: ['Share of the reserve', 'Share of the flat in the maintenance reserve.'],
    },
  },
  mieterhoehung: {
    name: 'Rent increase',
    description: 'Letters about a new rent with old and new amount and deadline for consent.',
    tags: ['Flat', 'Deadlines'],
    fields: {
      vermieter: ['Landlord', 'Person or company that raises the rent.'],
      objekt: ['Rented property', 'Address and location of the flat.'],
      datum: ['Date of the letter', 'Date printed on the letter.'],
      miete_alt: ['Previous rent', 'Monthly rent before the increase, without service charges.'],
      miete_neu: ['New rent', 'Monthly rent after the increase, without service charges.'],
      gilt_ab: ['Applies from', 'Day from which the new rent should apply.'],
      zustimmung_bis: ['Consent by', 'Last day to consent, if given as a date.'],
      begruendung: [
        'Reason',
        'Rent index, modernisation, stepped or indexed rent.',
        ['Rent index'],
      ],
    },
  },
  wohnungsuebergabe: {
    name: 'Flat handover',
    description: 'Records of moving in and out with meter readings, keys and defects.',
    tags: ['Flat', 'Moving'],
    fields: {
      objekt: ['Flat', 'Address and location of the flat.'],
      datum: ['Date of the handover', 'Day of the handover.'],
      anlass: ['Occasion', 'Moving in or moving out.', ['Moving out']],
      vermieter: ['Landlord', 'Landlord or property management.'],
      mieter: ['Tenant', 'Person who moves in or out.'],
      maengel: ['Defects', 'Damage and open work named in the record.'],
      schluessel: ['Keys', 'Number and kind of keys handed over.'],
      zaehlerstaende: ['Meter readings', 'Electricity, gas, water and heating at the handover.'],
    },
  },
  fahrzeugschein: {
    name: 'Vehicle registration certificate',
    description: 'Registration certificate part I and part II with the data of the vehicle.',
    tags: ['Car', 'Registration'],
    fields: {
      kennzeichen: ['Number plate', 'Official registration number, field A.'],
      halter: ['Keeper', 'Person or company the vehicle is registered to, fields C.1.1 and C.1.2.'],
      fahrzeug: ['Make and model', 'Make and trade name, fields D.1 and D.3.'],
      fin: ['Vehicle identification number', 'Number with 17 characters, field E.'],
      erstzulassung: ['First registration', 'Date of the first registration, field B.'],
      kraftstoff: ['Fuel', 'Fuel or energy source, field P.3.', ['Petrol', 'Electric']],
      leistung: ['Power in kW', 'Rated power, field P.2.'],
      schluesselnummern: ['Key numbers', 'Manufacturer and type key number (HSN and TSN).'],
    },
  },
  fahrzeugkauf: {
    name: 'Vehicle purchase contract',
    description: 'Buying or selling a car, motorcycle or trailer, from a dealer or privately.',
    tags: ['Car', 'Purchase'],
    fields: {
      verkaeufer: ['Seller', 'Person or dealer that sells.'],
      kaeufer: ['Buyer', 'Person who buys.'],
      fahrzeug: ['Make and model', 'Name of the vehicle.'],
      fin: ['Vehicle identification number', 'Number with 17 characters.'],
      datum: ['Date of purchase', 'Date of the contract.'],
      preis: ['Purchase price', 'Agreed price.'],
      kilometerstand: ['Mileage', 'Mileage at the time of purchase, in kilometres.'],
      maengel: ['Known defects', 'Defects and accident damage named in the contract.'],
      garantie_bis: ['Warranty until', 'End of the warranty, if given as a date.'],
    },
  },
  hauptuntersuchung: {
    name: 'General vehicle inspection',
    description: 'Reports from TÜV, DEKRA, GTÜ and others with result and next inspection.',
    tags: ['Car', 'Deadlines'],
    fields: {
      pruefstelle: ['Inspection body', 'Organisation that did the inspection.'],
      kennzeichen: ['Number plate', 'Official registration number of the vehicle.'],
      datum: ['Date of the inspection', 'Day of the inspection.'],
      kilometerstand: ['Mileage', 'Mileage at the inspection, in kilometres.'],
      ergebnis: ['Result', 'No defects, minor defects or major defects.', ['No defects found']],
      nachpruefung_bis: ['Re-inspection by', 'Last day for the re-inspection after major defects.'],
      naechste_hu: [
        'Next general inspection',
        'Last day of the month in which the next inspection is due.',
      ],
      gebuehr: ['Fee', 'Cost of the inspection.'],
    },
  },
  kfz_steuerbescheid: {
    name: 'Vehicle tax notice',
    description: 'Notices from the main customs office about vehicle tax.',
    tags: ['Car', 'Tax'],
    fields: {
      hauptzollamt: ['Main customs office', 'Customs office that issues the notice.'],
      kassenzeichen: ['Payment reference', 'Reference or tax number of the notice.'],
      kennzeichen: ['Number plate', 'Official registration number of the vehicle.'],
      datum: ['Date of the notice', NOTICE_DATE],
      jahressteuer: ['Tax per year', 'Annual amount of tax.'],
      faelligkeit: ['Due on', 'Day the tax is payable or debited.'],
    },
  },
  bussgeldbescheid: {
    name: 'Traffic fine',
    description:
      'Hearings, warnings and fines in road traffic with deadlines for payment and objection.',
    tags: ['Car', 'Deadlines'],
    fields: {
      behoerde: ['Authority', 'Fines office or public order office.'],
      aktenzeichen: ['File number', 'File number to state when paying or answering.'],
      kennzeichen: ['Number plate', 'Registration number of the vehicle.'],
      tatzeit: ['Day of the offence', 'Day the offence was recorded.'],
      vorwurf: ['Offence', 'What the person is accused of.', ['Parking without a ticket']],
      betrag: ['Amount', 'Amount to pay, including fees and expenses.'],
      punkte: ['Points', 'Points on the driving record, if given.'],
      zahlung_bis: ['Pay by', 'Last day to pay.'],
      einspruch_bis: ['Answer or object by', 'Last day to answer or object, if given as a date.'],
    },
  },
  schadenmeldung: {
    name: 'Insurance claim',
    description: 'Accidents and damage to car, home or others, from the report to the payment.',
    tags: ['Insurance', 'Car'],
    fields: {
      versicherer: ['Insurer', 'Insurance company that handles the claim.'],
      schadennummer: ['Claim number', 'Number of the claim; all letters about it carry it.'],
      versicherungsnummer: ['Policy number', 'Number of the insurance contract.'],
      schadentag: ['Day of the damage', 'Day the damage happened.'],
      schaden: ['Damage', 'Short description of what happened.'],
      schadenhoehe: ['Amount of the damage', 'Estimated or assessed amount.'],
      erstattung: ['Payment', 'Amount the insurer pays.'],
      unterlagen_bis: ['Papers by', 'Last day to send the requested papers.'],
    },
  },
  steuerbescheid: {
    name: 'Income tax assessment',
    description: 'Tax office assessments with refund or back payment and deadline for objections.',
    tags: ['Tax office', 'Deadlines'],
    fields: {
      finanzamt: ['Tax office', 'Tax office that issues the assessment.'],
      steuernummer: ['Tax number', 'Tax number from the head of the assessment.'],
      steuerjahr: ['Tax year', 'Year the tax is assessed for.'],
      datum: ['Date of the assessment', 'Date printed on the assessment.'],
      einkommen: ['Taxable income', 'Amount the tax is calculated on.'],
      einkommensteuer: ['Assessed income tax', 'Income tax for the year without surcharges.'],
      erstattung: ['Refund', 'Amount the tax office pays back.'],
      nachzahlung: ['Back payment', 'Amount still to pay.'],
      faelligkeit: ['Back payment due on', 'Last day for the back payment.'],
      einspruch_bis: ['Object by', OBJECTION],
    },
  },
  steuervorauszahlung: {
    name: 'Tax prepayment notice',
    description: 'Income tax prepayments with amount and next date.',
    tags: ['Tax office', 'Cash flow'],
    fields: {
      finanzamt: ['Tax office', 'Tax office that issues the notice.'],
      steuernummer: ['Tax number', 'Tax number from the head of the notice.'],
      datum: ['Date of the notice', NOTICE_DATE],
      gilt_ab: ['Applies from', 'First date the new amounts apply to.'],
      betrag: ['Amount per date', 'Total to pay each quarter.'],
      faelligkeit: ['Next payment on', 'Next date on which to pay.'],
      termine: ['All dates', 'All dates named in the notice.', ['10 Mar, 10 Jun, 10 Sep, 10 Dec']],
    },
  },
  finanzamt_schreiben: {
    name: 'Letter from the tax office',
    description: 'Questions, reminders, payment demands and extensions with the day to answer.',
    tags: ['Tax office', 'Deadlines'],
    fields: {
      finanzamt: ['Tax office', 'Tax office that writes.'],
      steuernummer: ['Tax number', 'Tax number or file number of the letter.'],
      datum: ['Date', 'Date of the letter.'],
      anliegen: ['Subject', 'What it is about.', ['Send receipts', 'Reminder to file the return']],
      zeitraum: ['Tax year or period', 'Year or period the letter is about.'],
      antwort_bis: ['Answer by', 'Last day to answer or file.'],
      betrag: ['Amount', 'Amount demanded, for example in a payment reminder.'],
    },
  },
  lohnsteuerbescheinigung: {
    name: 'Annual wage tax certificate',
    description: 'Annual certificate from the employer for the tax return.',
    tags: ['Tax', 'Work'],
    fields: {
      arbeitgeber: ['Employer', 'Employer that issues the certificate.'],
      person: ['Person', 'Person the certificate is for.'],
      steuerjahr: ['Tax year', 'Calendar year of the certificate.'],
      brutto: ['Gross wages', 'Taxable gross wages, line 3.'],
      lohnsteuer: ['Wage tax', 'Wage tax withheld, line 4.'],
      solidaritaetszuschlag: ['Solidarity surcharge', 'Solidarity surcharge withheld, line 5.'],
      kirchensteuer: ['Church tax', 'Church tax withheld, if given.'],
      rentenversicherung: ['Pension contribution', 'Share paid by the employee.'],
    },
  },
  steuerbescheinigung: {
    name: 'Bank tax certificate',
    description: 'Annual tax certificates on interest, dividends and taxes withheld.',
    tags: ['Tax', 'Investment income'],
    fields: {
      bank: ['Bank or broker', 'Institution that issues the certificate.'],
      steuerjahr: ['Tax year', 'Calendar year of the certificate.'],
      kapitalertraege: ['Investment income', 'Amount of investment income.'],
      sparerpauschbetrag: ['Saver’s allowance used', 'Amount of the allowance used.'],
      kapitalertragsteuer: ['Capital gains tax', 'Capital gains tax withheld.'],
      solidaritaetszuschlag: ['Solidarity surcharge', 'Solidarity surcharge withheld.'],
      verluste: ['Losses carried forward', 'Losses that can still be offset.'],
    },
  },
  sv_meldung: {
    name: 'Social security report',
    description:
      'Certificates from the employer with period and earnings, important for the later pension.',
    tags: ['Pension', 'Work'],
    fields: {
      person: ['Person', 'Person the report is about.'],
      versicherungsnummer: ['Insurance number', PENSION_NUMBER],
      arbeitgeber: ['Employer', 'Employer that sent the report.'],
      grund: ['Reason', 'Start of work, end of work or annual report.', ['Annual report']],
      von: ['Employed from', 'Start of the reported period.'],
      bis: ['Employed until', 'End of the reported period.'],
      entgelt: ['Earnings subject to contributions', 'Reported gross earnings in the period.'],
      krankenkasse: ['Health insurer', 'Health insurer the report went to.'],
    },
  },
  renteninformation: {
    name: 'Pension information',
    description:
      'Letters from the pension insurance with earned and expected pension, comparable year by year.',
    tags: ['Pension', 'Provision'],
    fields: {
      traeger: ['Pension insurance', 'Institution that issues the letter.'],
      versicherungsnummer: ['Insurance number', PENSION_NUMBER],
      person: ['Person', 'Insured person.'],
      datum: ['Date', 'Date of the letter.'],
      rentenbeginn: [
        'Start of the standard pension',
        'Day from which the standard old-age pension can be paid.',
      ],
      rente_bisher: ['Pension earned so far', 'Monthly old-age pension from contributions so far.'],
      rente_erwartet: [
        'Expected pension',
        'Monthly old-age pension without increases, if contributions stay the same.',
      ],
      erwerbsminderung: ['Pension for full incapacity', 'Monthly pension if fully unable to work.'],
      entgeltpunkte: ['Earnings points', 'Earnings points gained so far.'],
    },
  },
  rentenbescheid: {
    name: 'Pension notice',
    description: 'Decisions about old-age, incapacity or survivors’ pensions.',
    tags: ['Pension', 'Deadlines'],
    fields: {
      traeger: ['Pension insurance', 'Institution that issues the notice.'],
      versicherungsnummer: ['Insurance number', PENSION_NUMBER],
      person: ['Person', 'Person who receives the pension.'],
      rentenart: ['Kind of pension', 'Kind of pension.', ['Standard old-age pension']],
      datum: ['Date of the notice', NOTICE_DATE],
      beginn: ['Start of the pension', 'Day from which the pension is paid.'],
      rente_brutto: ['Pension per month', 'Monthly pension before contributions.'],
      auszahlung: ['Amount paid out', 'Monthly amount after health and care insurance.'],
      befristet_bis: ['Limited until', 'Last day of payment for a temporary pension.'],
      widerspruch_bis: ['Object by', OBJECTION],
    },
  },
  krankenkassenbescheid: {
    name: 'Letter from the health insurer',
    description: 'Contributions, approvals, reimbursements and refusals from the health insurer.',
    tags: ['Health', 'Deadlines'],
    fields: {
      krankenkasse: ['Health insurer', 'Statutory or private health insurer.'],
      versichertennummer: ['Member number', 'Number of the insured person.'],
      person: ['Person', 'Insured person the letter is about.'],
      datum: ['Date', 'Date of the letter.'],
      anliegen: ['Subject', 'What it is about.', ['New contribution', 'Sick pay approved']],
      beitrag: ['Contribution per month', 'New monthly contribution, if given.'],
      leistung: ['Benefit or reimbursement', 'Amount the insurer pays.'],
      gilt_ab: ['Applies from', 'Day from which contribution or benefit apply.'],
      widerspruch_bis: ['Answer or object by', 'Last day to answer or object, if given as a date.'],
    },
  },
  krankmeldung: {
    name: 'Sick note',
    description:
      'Certificates of incapacity for work with the period, also when a child is ill. Deliberately without a diagnosis.',
    tags: ['Health', 'Work'],
    fields: {
      person: ['Person', 'Person or child who is ill.'],
      praxis: ['Practice', 'Practice that issues the certificate.'],
      art: [
        'Kind',
        'First certificate, follow-up certificate or certificate for a sick child.',
        ['Follow-up certificate'],
      ],
      von: ['Unable to work since', 'First day of incapacity.'],
      bis: ['Expected until', 'Last day of incapacity.'],
      festgestellt_am: ['Established on', 'Day of the examination.'],
    },
  },
  arbeitslosengeldbescheid: {
    name: 'Unemployment benefit notice',
    description:
      'Notices from employment agency and job centre with amount, period and deadline for objections.',
    tags: ['Work', 'Deadlines'],
    fields: {
      behoerde: ['Employment agency or job centre', 'Office that issues the notice.'],
      kundennummer: ['Customer number', 'Customer number or number of the household.'],
      person: ['Person', 'Person who receives the benefit.'],
      leistung: ['Benefit', 'Kind of benefit granted.', ['Unemployment benefit']],
      datum: ['Date of the notice', NOTICE_DATE],
      betrag: ['Amount per month', 'Monthly payment.'],
      von: ['Granted from', 'First day of the grant.'],
      bis: ['Granted until', 'Last day of the grant.'],
      widerspruch_bis: ['Object by', OBJECTION],
    },
  },
  pflegegradbescheid: {
    name: 'Care level notice',
    description: 'Decisions of the care insurer with care level, benefit and deadline.',
    tags: ['Care', 'Deadlines'],
    fields: {
      pflegekasse: ['Care insurer', 'Statutory or private care insurer.'],
      versichertennummer: ['Member number', 'Number of the insured person.'],
      person: ['Person in need of care', 'Person who is cared for.'],
      datum: ['Date of the notice', NOTICE_DATE],
      pflegegrad: ['Care level', 'Care level granted, or refusal.', ['Care level 2']],
      gilt_ab: ['Applies from', 'Day from which the care level applies.'],
      leistung: ['Benefit', 'Care allowance, care services or both.'],
      betrag: ['Amount per month', 'Monthly amount granted.'],
      widerspruch_bis: ['Object by', OBJECTION],
    },
  },
  behoerdenbescheid: {
    name: 'Official notice',
    description:
      'For all notices without their own schema: authority, decision, amount and deadline.',
    tags: ['Authorities', 'Deadlines'],
    fields: {
      behoerde: ['Authority', 'Office that issues the notice.'],
      aktenzeichen: ['File number', 'File number on all letters about the case.'],
      datum: ['Date of the notice', NOTICE_DATE],
      betreff: ['Subject', 'What it is about.', ['Housing benefit', 'Dog tax']],
      entscheidung: ['Decision', 'Granted, refused, assessed or revoked.'],
      zu_zahlen: ['To pay', 'Amount you have to pay.'],
      zu_erhalten: ['To receive', 'Amount you receive.'],
      faelligkeit: ['Due on', 'Last day to pay.'],
      gueltig_bis: ['Valid until', 'End of the grant or permit.'],
      widerspruch_bis: ['Object by', OBJECTION],
    },
  },
  tierarztrechnung: {
    name: 'Vet bill',
    description: 'Bills for pets with treatment and next vaccination.',
    tags: ['Pet', 'Health'],
    fields: {
      praxis: ['Veterinary practice', 'Practice or clinic that gave the treatment.'],
      tier: ['Animal', 'Name or kind of animal.', ['Minka the cat']],
      datum: ['Invoice date', 'Date of the bill.'],
      behandlung: ['Treatment', 'Examination, vaccination or medication in short.'],
      betrag: ['Total amount', 'Amount to pay.'],
      naechster_termin: ['Next appointment', 'Day of the next vaccination or check-up.'],
    },
  },
  reisebuchung: {
    name: 'Travel booking',
    description:
      'Bookings for hotel, flight, train or package holiday with dates and cancellation deadline.',
    tags: ['Travel', 'Deadlines'],
    fields: {
      anbieter: ['Provider', 'Hotel, airline, railway or tour operator.'],
      buchungsnummer: [
        'Booking number',
        'Number of the booking; changes and invoices carry it too.',
      ],
      ziel: ['Destination', 'Place or route.'],
      reisende: ['Travellers', 'Names of the travellers.'],
      von: ['Start of the trip', 'Day of departure, or of arrival at the hotel.'],
      bis: ['End of the trip', 'Day of return, or of departure from the hotel.'],
      preis: ['Total price', 'Price of the trip.'],
      restzahlung_bis: ['Pay by', 'Last day for the remaining payment.'],
      storno_bis: ['Free cancellation until', 'Last day to cancel at no cost.'],
    },
  },
};

const PASSPORTS = 'ID cards, passports and residence permits.';
const CHILD_BENEFIT = 'Notices and letters from the family benefits office about child benefit.';
const ATTORNEY = 'Lasting powers of attorney, care directives and bank mandates.';
const WILL =
  'Wills, inheritance contracts, certificates of inheritance and letters from the probate court.';
const PROPERTY_TAX = 'Property tax assessments and assessments of the tax value.';

export const EVERYDAY_LABEL_SETS_EN: Record<string, LabelSetTexts> = {
  familie: {
    name: 'Family',
    description: 'Certificates, IDs and benefits that concern the whole family.',
    tags: ['Family', 'Certificates'],
    labels: {
      Urkunde: [
        'Certificate',
        'Birth, marriage, death and other certificates from the registry office.',
      ],
      Ausweis: ['ID', PASSPORTS],
      'Ehe und Partnerschaft': [
        'Marriage and partnership',
        'Marriage contracts, papers about wedding, separation, divorce and changes of name.',
      ],
      Kindergeld: ['Child benefit', CHILD_BENEFIT],
      Elterngeld: [
        'Parental allowance',
        'Applications and notices about parental allowance, parental leave and maternity pay.',
      ],
      Unterhalt: ['Maintenance payments', 'Agreements, calculations, rulings and notices.'],
      Vollmacht: ['Power of attorney', ATTORNEY],
      Testament: ['Will', WILL],
    },
  },
  kind: {
    name: 'Child',
    description: 'From birth to training: everything that comes up for a child.',
    tags: ['Children', 'School'],
    labels: {
      'Schwangerschaft und Geburt': [
        'Pregnancy and birth',
        'Maternity record, papers from hospital and midwife, and registrations after the birth.',
      ],
      Kindergeld: ['Child benefit', CHILD_BENEFIT],
      Kita: [
        'Nursery',
        'Contracts, fee notices and letters from nursery, childminder and after-school club.',
      ],
      Schule: ['School', 'Registrations, letters to parents, invitations and certificates.'],
      Schulzeugnis: ['School report', 'Half-year, annual and final school reports.'],
      'Vorsorge und Impfung': [
        'Check-ups and vaccinations',
        'Records of check-ups and vaccinations.',
      ],
      'Verein und Freizeit': [
        'Clubs and leisure',
        'Sports club, music school, holiday camp and other leisure activities.',
      ],
      'Ausbildung und Studium': [
        'Training and studies',
        'Training contracts, enrolment certificates, student grants and fees.',
      ],
    },
  },
  immobilie: {
    name: 'Property',
    description: 'Buying and owning a house, flat or plot: notary, land register, bank and taxes.',
    tags: ['Ownership', 'Purchase'],
    labels: {
      Immobilienkauf: [
        'Property purchase',
        'Contracts, reservations and letters from notary and estate agent about the purchase.',
      ],
      Grundbuch: ['Land register', 'Extracts, entries and messages from the land registry.'],
      Finanzierung: [
        'Financing',
        'Loan agreements, interest certificates and repayment plans of the mortgage.',
      ],
      Grunderwerbsteuer: [
        'Property transfer tax',
        'Tax office notices about property transfer tax after the purchase.',
      ],
      Grundsteuer: ['Property tax', PROPERTY_TAX],
      'Gutachten und Energieausweis': [
        'Valuation and energy certificate',
        'Valuations, standard land values and energy certificates.',
      ],
      Lageplan: ['Site plan', 'Site plans, parcel maps and extracts from the property cadastre.'],
    },
  },
  haus: {
    name: 'House',
    description: 'Your own house day to day: systems, tradespeople, charges and insurance.',
    tags: ['Home', 'Maintenance'],
    labels: {
      'Heizung und Schornstein': [
        'Heating and chimney',
        'Service records of the heating, measurements and notices from the chimney sweep.',
      ],
      Reparatur: [
        'Repair',
        'Invoices and reports on repairs to house, roof, pipes and appliances.',
      ],
      'Umbau und Renovierung': [
        'Conversion and renovation',
        'Quotes, invoices and plans for conversion, refurbishment and modernisation.',
      ],
      Baugenehmigung: [
        'Building permit',
        'Applications, permits and letters from the building authority.',
      ],
      Grundriss: ['Floor plan', 'Floor plans, sections, area calculations and specifications.'],
      Gebäudeversicherung: [
        'Buildings insurance',
        'Policies, premium invoices and claims of the buildings insurance.',
      ],
      Grundbesitzabgaben: [
        'Municipal property charges',
        'Notices from the municipality for waste, sewage and street cleaning.',
      ],
      Grundsteuer: ['Property tax', PROPERTY_TAX],
      'Garten und Außenanlagen': [
        'Garden and grounds',
        'Invoices and papers about garden, driveway, fence, garage and terrace.',
      ],
    },
  },
  wohnung: {
    name: 'Flat',
    description: 'For everyone who rents or lives in their own flat.',
    tags: ['Rent', 'Moving'],
    labels: {
      Mietvertrag: [
        'Rental agreement',
        'Rental agreements, amendments and rent increases with rent, service charges and deposit.',
      ],
      Nebenkosten: [
        'Service charges',
        'Service charge statements, property charges, waste, water, communal electricity and caretaker.',
      ],
      Kaution: ['Deposit', 'Deposit agreements, guarantees and final statements of the deposit.'],
      Wohnungsübergabe: [
        'Flat handover',
        'Handover records on moving in and out with meter readings and keys.',
      ],
      Hausverwaltung: [
        'Property management',
        'Notices, house rules and letters from landlord or property management.',
      ],
      Hausgeld: [
        'Owners’ association fees',
        'Fee statements, budgets and minutes of the owners’ meeting.',
      ],
      Hausratversicherung: [
        'Contents insurance',
        'Policies, premium invoices and claims of the contents insurance.',
      ],
      Rundfunkbeitrag: [
        'Broadcasting fee',
        'Letters and payment requests from the broadcasting fee office.',
      ],
      Umzug: ['Moving house', 'Removal company, change of address and mail forwarding.'],
    },
  },
  finanzamt: {
    name: 'Tax office',
    description:
      'Your correspondence with the tax office. Receipts for the return belong to the label set “Tax return”.',
    tags: ['Tax', 'Deadlines'],
    labels: {
      Steuerbescheid: [
        'Tax assessment',
        'Assessments and letters from the tax office about income tax, prepayments and refunds.',
      ],
      'Abgegebene Steuererklärung': [
        'Filed tax return',
        'Completed tax returns with annexes and transmission records from ELSTER.',
      ],
      Vorauszahlung: [
        'Tax prepayment',
        'Prepayment notices with amounts and dates for the next quarters.',
      ],
      'Rückfrage vom Finanzamt': [
        'Question from the tax office',
        'Letters that ask for receipts or information or remind you to file.',
      ],
      Einspruch: ['Objection', 'Objections, confirmations of receipt and decisions on objections.'],
      'Mahnung vom Finanzamt': [
        'Payment demand from the tax office',
        'Reminders, late payment and late filing penalties and announced enforcement.',
      ],
      'Steuernummer und Steuer-ID': [
        'Tax number and tax ID',
        'Letters stating tax number, identification number and tax class.',
      ],
      Lohnsteuerbescheinigung: [
        'Wage tax certificate',
        'Annual wage tax certificates from the employer.',
      ],
    },
  },
  sozialversicherung: {
    name: 'Social security',
    description:
      'Health, care, pension, unemployment and accident insurance: contributions, reports and benefits.',
    tags: ['Pension', 'Health insurer'],
    labels: {
      Sozialversicherung: [
        'Social security',
        'Notices and certificates for social security and health insurance.',
      ],
      Krankenkasse: [
        'Health insurer',
        'Letters from the health insurer: contributions, benefit statements and reimbursements.',
      ],
      Pflege: ['Care', 'Papers from the care insurer and invoices from care services.'],
      Rente: [
        'Pension',
        'Pension information, pension notices and insurance records of the German pension insurance.',
      ],
      Arbeitslosigkeit: [
        'Unemployment',
        'Notices and letters from employment agency and job centre, for example about benefits.',
      ],
      Arbeitsunfall: [
        'Accident at work',
        'Accident reports and letters from the statutory accident insurer.',
      ],
      Krankmeldung: ['Sick note', 'Certificates of incapacity for work and sick notes.'],
      'Reha und Kur': [
        'Rehabilitation',
        'Applications, approvals and reports on rehabilitation and health cures.',
      ],
      Schwerbehinderung: [
        'Severe disability',
        'Assessment notices, disability passes and letters from the responsible office.',
      ],
    },
  },
  vorsorge: {
    name: 'Provision and estate',
    description: 'What relatives need to find quickly in an emergency.',
    tags: ['Provision', 'Inheritance'],
    labels: {
      Vollmacht: ['Power of attorney', ATTORNEY],
      Patientenverfügung: ['Living will', 'Living wills and organ donor cards.'],
      Testament: ['Will', WILL],
      Altersvorsorge: [
        'Private pension',
        'Private and company pensions: contracts, annual statements and certificates.',
      ],
      Lebensversicherung: [
        'Life insurance',
        'Life, term life, occupational disability and accident insurance.',
      ],
      Bestattung: ['Funeral', 'Funeral plans, undertaker’s invoices and papers about the grave.'],
      Erbschaftsteuer: [
        'Inheritance tax',
        'Inheritance and gift tax: notifications, returns and assessments.',
      ],
    },
  },
  haustier: {
    name: 'Pet',
    description: 'Vet, insurance and registration for dogs, cats and other animals.',
    tags: ['Dog', 'Cat'],
    labels: {
      Tierarzt: ['Vet', 'Bills and findings from veterinary practices and clinics.'],
      Heimtierausweis: ['Pet passport', 'EU pet passports, vaccination records and chip numbers.'],
      Hundesteuer: ['Dog tax', 'Registrations and notices from the municipality about dog tax.'],
      Tierversicherung: ['Pet insurance', 'Pet health insurance and animal owner’s liability.'],
      'Anschaffung des Tieres': [
        'Getting the animal',
        'Purchase contracts, adoption contracts from the shelter and pedigrees.',
      ],
    },
  },
  reise: {
    name: 'Travel',
    description: 'Bookings, tickets and records for private trips.',
    tags: ['Holiday', 'Booking'],
    labels: {
      Reisebuchung: [
        'Travel booking',
        'Confirmations and invoices from tour operators and portals.',
      ],
      Unterkunft: [
        'Accommodation',
        'Confirmations and invoices from hotels, holiday flats and campsites.',
      ],
      'Tickets und Bordkarten': [
        'Tickets and boarding passes',
        'Train tickets, flight tickets, boarding passes and ferry bookings.',
      ],
      Mietwagen: ['Rental car', 'Rental car bookings, handover records and final bills.'],
      Reiseversicherung: [
        'Travel insurance',
        'Trip cancellation, health cover abroad and luggage insurance.',
      ],
      'Visum und Einreise': [
        'Visa and entry',
        'Visas, entry forms and travel consent letters for children.',
      ],
      'Verspätung und Erstattung': [
        'Delay and refund',
        'Complaints, compensation and refunds after delays and cancellations.',
      ],
    },
  },
};
