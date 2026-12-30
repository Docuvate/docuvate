# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""German names for the codes in an e-invoice. An unknown code is shown as it is."""

from __future__ import annotations

# UNTDID 1001, the codes EN 16931 allows and XRechnung uses.
INVOICE_TYPES: dict[str, str] = {
    "326": "Teilrechnung",
    "380": "Rechnung",
    "381": "Gutschrift",
    "384": "Rechnungskorrektur",
    "386": "Vorauszahlungsrechnung",
    "389": "Rechnung im Gutschriftverfahren",
    "751": "Rechnung",
    "875": "Abschlagsrechnung",
    "876": "Teilschlussrechnung",
    "877": "Schlussrechnung",
}

# UNTDID 4461
PAYMENT_MEANS: dict[str, str] = {
    "10": "Bar",
    "20": "Scheck",
    "30": "Überweisung",
    "42": "Zahlung auf Bankkonto",
    "48": "Kartenzahlung",
    "49": "Lastschrift",
    "54": "Kreditkarte",
    "55": "Debitkarte",
    "57": "Dauerauftrag",
    "58": "SEPA-Überweisung",
    "59": "SEPA-Lastschrift",
    "68": "Online-Bezahldienst",
    "97": "Verrechnung",
}

# UN/ECE Recommendations 20 and 21
UNITS: dict[str, str] = {
    "ANN": "Jahre",
    "C62": "Stück",
    "CMT": "cm",
    "DAY": "Tage",
    "E48": "Leistung",
    "GRM": "g",
    "H87": "Stück",
    "HAR": "ha",
    "HUR": "Std.",
    "KGM": "kg",
    "KMT": "km",
    "KWH": "kWh",
    "LS": "pauschal",
    "LTR": "l",
    "MIN": "Min.",
    "MMT": "mm",
    "MON": "Monate",
    "MTK": "m²",
    "MTQ": "m³",
    "MTR": "m",
    "MWH": "MWh",
    "NAR": "Stück",
    "NPR": "Paar",
    "P1": "%",
    "SET": "Satz",
    "TNE": "t",
    "WEE": "Wochen",
    "XBX": "Kisten",
    "XCT": "Kartons",
    "XPK": "Pakete",
    "XPP": "Stück",
}


def profile_name(guideline: str | None) -> str | None:
    """Name of the profile a guideline id (BT-24) stands for."""
    if not guideline:
        return None
    text = guideline.lower()
    # Factur-X counts from 1.0 too ("factur-x.eu:1p0:"), but is as new as ZUGFeRD 2.
    if text.startswith("urn:ferd:crossindustrydocument:invoice:1p0:"):
        # "komfort" is a spelling some programs used.
        return f"ZUGFeRD 1.0 {text.rsplit(':', 1)[1].replace('komfort', 'comfort').upper()}"
    for part, name in (
        ("xrechnung", "XRechnung"),
        ("peppol", "Peppol BIS Billing"),
        ("extended", "EXTENDED"),
        ("basicwl", "BASIC WL"),
        ("basic", "BASIC"),
        ("minimum", "MINIMUM"),
        ("en16931", "EN 16931"),
    ):
        if part in text:
            return name
    return guideline
