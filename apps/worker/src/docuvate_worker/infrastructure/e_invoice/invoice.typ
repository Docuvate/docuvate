// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
// Page view of an e-invoice; `d` is the invoice (domain/e_invoice.py), set by render.py.

#let muted = rgb("#5b6470")
#let rule = 0.5pt + rgb("#c9ced6")

#let number(value, min: 0) = {
  let negative = value.starts-with("-")
  let parts = value.trim("-").split(".")
  let digits = parts.at(0).clusters().rev()
  let grouped = digits.chunks(3).map(c => c.rev().join()).rev().join(".")
  let decimals = parts.at(1, default: "").trim("0", at: end)
  while decimals.len() < min { decimals += "0" }
  if negative { "-" }
  grouped
  if decimals != "" { "," + decimals }
}
#let currency = if d.currency == "EUR" { "€" } else if d.currency == none { "" } else { d.currency }
#let money(value) = if value == none { "" } else { number(value, min: 2) + if currency != "" { "\u{a0}" + currency } }
#let day(value) = if value == none { none } else { value.split("-").rev().join(".") }
#let percent(value) = if value == none { "" } else { number(value) + "\u{a0}%" }
#let filled(rows) = rows.filter(r => r.at(1) != none and r.at(1) != "")

#set document(title: "E-Rechnung")
#set text(font: ("Liberation Sans", "DejaVu Sans"), size: 9.5pt, lang: "de", hyphenate: false)
#set par(leading: 0.55em)
#set page(
  paper: "a4",
  margin: (x: 20mm, top: 18mm, bottom: 22mm),
  footer: context [
    #set text(size: 7.5pt, fill: muted)
    Ansicht der E-Rechnung, aus der XML-Datei erstellt. Maßgeblich ist die XML-Datei.
    #h(1fr) Seite #counter(page).display() von #counter(page).final().first()
  ],
)

#let party(title, p) = [
  #text(size: 8pt, fill: muted, title) \
  #let place = (p.postalCode, p.city).filter(x => x != none).join(" ")
  #let country = if p.country in (none, "DE") { none } else { p.country }
  #let rows = (p.tradingName,) + p.street + (place, country)
  #strong(if p.name == none { "" } else { p.name }) \
  #rows.filter(x => x != none and x != "").join(linebreak())
  #let ids = filled((
    ("USt-IdNr.", p.vatId),
    ("Steuernummer", p.taxNumber),
    ("Ansprechpartner", p.contact),
    ("Telefon", p.phone),
    ("E-Mail", p.email),
  ))
  #if ids.len() > 0 {
    set text(size: 8.5pt)
    parbreak()
    ids.map(r => r.at(0) + ": " + r.at(1)).join(linebreak())
  }
]

#let pairs(rows, width: auto) = grid(
  columns: (auto, width),
  column-gutter: 5mm,
  row-gutter: 2mm,
  ..rows.map(r => (text(fill: muted, r.at(0)), r.at(1))).flatten()
)

#let section(title) = { v(5mm); block(sticky: true, strong(title)); v(1mm) }

#text(size: 18pt, weight: "bold", if d.typeName == none { "Rechnung" } else { d.typeName })
#v(4mm)

#grid(
  columns: (1fr, 1fr),
  column-gutter: 10mm,
  party("Rechnungssteller", d.seller), party("Rechnungsempfänger", d.buyer),
)
#v(5mm)

#let period = if d.periodStart != none or d.periodEnd != none {
  (day(d.periodStart), day(d.periodEnd)).filter(x => x != none).join(" bis ")
}
#pairs(filled((
  ("Rechnungsnummer", d.number),
  ("Rechnungsdatum", day(d.issueDate)),
  ("Fällig am", day(d.dueDate)),
  ("Lieferdatum", day(d.deliveryDate)),
  ("Leistungszeitraum", period),
  ("Bestellnummer", d.orderReference),
  ("Vertragsnummer", d.contractReference),
  ("Projektnummer", d.projectReference),
  ("Käuferreferenz", d.buyerReference),
  ("Bezug auf Rechnung", d.precedingInvoices.join(", ")),
)))

#if d.lines.len() > 0 {
  section("Positionen")
  table(
    columns: (auto, 1fr, auto, auto, auto, auto),
    align: (left, left, right, right, right, right),
    stroke: (x, y) => (bottom: rule),
    inset: (x: 1.5mm, y: 1.8mm),
    table.header(..("Pos.", "Bezeichnung", "Menge", "Einzelpreis", "USt.", "Netto").map(strong)),
    ..d
      .lines
      .map(l => {
        let details = (
          l.description,
          if l.itemNumber != none { "Artikelnummer: " + l.itemNumber },
          if l.adjustment != none {
            (if l.adjustment.starts-with("-") { "Rabatt: " } else { "Zuschlag: " }) + money(l.adjustment)
          },
        ).filter(x => x != none)
        (
          if l.id == none { "" } else { l.id },
          {
            if l.name != none { l.name }
            for x in details { linebreak(); text(size: 8.5pt, fill: muted, x) }
          },
          if l.quantity == none { "" } else {
            number(l.quantity) + if l.unit != none { "\u{a0}" + l.unit }
          },
          money(l.unitPrice) + if l.priceQuantity != none and number(l.priceQuantity) != "1" {
            " je " + number(l.priceQuantity)
          },
          percent(l.vatRate),
          money(l.netAmount),
        )
      })
      .flatten()
  )
  if d.hiddenLines > 0 [
    Diese Ansicht zeigt nicht alle Positionen. #d.hiddenLines weitere stehen in der XML-Datei.
  ]
}

#let t = d.totals
#let nonzero(value) = value != none and value.replace(regex("[-0.]"), "") != ""
#let sums = (
  if d.adjustments.len() > 0 { ("Summe der Positionen", t.linesNet) },
  ..d.adjustments.map(a => (
    if a.reason != none { a.reason } else if a.charge { "Zuschlag" } else { "Rabatt" },
    if a.charge { a.amount } else { "-" + a.amount },
  )),
  ("Nettobetrag", t.net),
  ..if d.taxes.len() == 0 { (("Umsatzsteuer", t.vat),) } else {
    d.taxes.map(x => (
      "Umsatzsteuer"
        + if x.rate != none { " " + percent(x.rate) }
        + if d.taxes.len() > 1 and x.basis != none { " auf " + money(x.basis) },
      x.amount,
    ))
  },
  ("Gesamtbetrag", t.gross),
  if nonzero(t.prepaid) { ("Bereits gezahlt", t.prepaid) },
  if nonzero(t.rounding) { ("Rundung", t.rounding) },
  if t.due != t.gross { ("Zu zahlen", t.due) },
).filter(r => r != none and r.at(1) != none)
#v(4mm)
#align(right, block(breakable: false, grid(
  columns: (auto, auto),
  column-gutter: 8mm,
  row-gutter: 2.2mm,
  align: (left, right),
  ..sums
    .map(r => {
      let show-as = if r.at(0) in ("Gesamtbetrag", "Zu zahlen") { strong } else { x => x }
      (show-as(r.at(0)), show-as(money(r.at(1))))
    })
    .flatten()
)))
#for x in d.taxes.filter(x => x.exemptionReason != none) [
  #par(text(size: 8.5pt, x.exemptionReason))
]

#let p = d.payment
#let payment = filled((
  ("Zahlungsart", p.means),
  ("Zahlungsempfänger", d.payee),
  ("Kontoinhaber", p.accountName),
  ("IBAN", p.iban),
  ("BIC", p.bic),
  ("Verwendungszweck", p.reference),
  ("Mandatsreferenz", p.mandateReference),
  ..p.cashDiscounts.map(c => (
    "Skonto",
    percent(c.percent)
      + if c.until != none { " bis " + day(c.until) } else { " innerhalb von " + str(c.days) + " Tagen" }
      + if c.basis != none { " auf " + money(c.basis) },
  )),
  ("Zahlungsbedingungen", p.terms),
))
#if payment.len() > 0 {
  section("Zahlung")
  pairs(payment, width: 1fr)
}

#if d.notes.len() > 0 {
  section("Hinweise")
  d.notes.map(n => par(n)).join()
}

#if d.attachments.len() > 0 {
  section("Anhänge in der XML-Datei")
  d.attachments.join(linebreak())
}
