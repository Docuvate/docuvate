# Docuvate als DocuWare-Alternative für kleine Betriebe

> Seitenvorschlag: `/docs/vergleiche/docuware` · Stand: 29.12.2026 · Rubrik: [00-rubrik.md](./00-rubrik.md)

DocuWare ist eine umfangreiche Plattform für Dokumente und Abläufe. Docuvate ist kleiner: Es liest Rechnungen und Verträge, fragt bei Zweifeln nach und zeigt, was wann fällig ist. Hier sehen Sie, was zu Ihnen passt, auch was Docuvate noch nicht kann.

[Selbst hosten](/docs/self-hosting#quickstart) · [Alle Vergleiche](./01-uebersicht-matrix.md)

## Kurzfazit

**Für wen:** Docuvate passt zu Betrieben mit einer Handvoll Leuten, die ablegen, wiederfinden und Fristen einhalten wollen, ohne ein Einführungsprojekt. DocuWare passt zu Unternehmen, die mehrstufige Freigaben, feine Rechte, DATEV oder SAP brauchen.

## Auf einen Blick

| Thema | Docuvate | DocuWare |
|---|---|---|
| Preis | Community Edition für interne Nutzung kostenlos, ohne Gebühr pro Nutzer. Cloud in der Closed Beta kostenlos, spätere Preise stehen noch nicht fest [W1] | Pro Nutzer: Hersteller nennt 30 bis 125+ US-$ im Monat. Ein deutscher Partner nennt ab 215 € netto im Monat für 4 Nutzer, Einführung ab 2.990 € netto [X2] [X9] |
| Einstieg | Cloud auf Einladung oder auf dem eigenen Server mit Docker Compose [W1] | Cloud-Pakete ab 4 Nutzern oder auf eigenen Servern [X1] [X2] |
| Eingangsrechnungen | Liest ZUGFeRD (ab Version 2), Factur-X und XRechnung aus den eingebetteten Daten, PDFs und Scans per Erkennung. Stellt keine E-Rechnungen aus [W7] | Liest XRechnung, ZUGFeRD und Formate anderer Länder [X8] |
| Freigaben | Automationen fragen nach, etwa ab einem Betrag, den Sie festlegen. Eine Freigabe bestimmten Personen zuweisen geht noch nicht [W5] | Mehrstufige Freigaben mit Vertretung und Fristen [X7] |
| Fristen | Erkennt Fälligkeiten und Kündigungsfristen, mit Kalender und Erinnerung per E-Mail [W6] | Fristen für Aufgaben in Workflows [X7] |
| Aufbewahrung nach GoBD | Keine Zusage. Das Original bleibt unverändert [R10] | Hersteller nennt GoBD-konforme Archivierung, Versionen und automatisches Löschen [X7] |
| Übergabe ans Steuerbüro | Werte als CSV, Dateien über einen Konnektor. Keine DATEV-Schnittstelle [W5] [W7] | Übergabe an DATEV mit Buchungsdaten [X7] |

## Vergleich nach Kriterien

✅ vorhanden · 🟡 teilweise / mit Einschränkung · ❌ nicht vorhanden (laut Doku) · ❔ nicht verifiziert

| # | Kriterium | Docuvate | DocuWare |
|---|---|---|---|
| K1 | Zielgruppe | Selbstständige, kleine Betriebe und Haushalte in der Cloud; Teams und Entwickler, die selbst hosten [W1] | Unternehmen vom kleinen Betrieb bis zum Konzern mit Dokumenten-Workflows, z. B. Rechnungseingang, Personalakten [X1] |
| K2 | Lizenz | Community Edition: Sustainable Use License 1.0 (source-available/fair-code), kostenlos für privates und internes Self-Hosting. Cloud: eigenes kommerzielles Produkt auf dieser Basis [W1] [R1] | Proprietär [X1] |
| K3 | Betrieb | Docuvate Cloud auf Servern in Deutschland (Closed Beta, auf Einladung) oder selbst betrieben mit Docker Compose oder Kubernetes [W1] [W2] [R1] | DocuWare Cloud (Microsoft Azure, Rechenzentren u. a. in der EU) oder On-Premises [X1] [X2] |
| K4 | Kosten | Community Edition kostenlos. Cloud in der Closed Beta kostenlos; spätere Preise sind noch nicht veröffentlicht [W1] [R1] | Auf Anfrage; Hersteller nennt typisch 30 bis 125+ US-$ pro Nutzer und Monat. Cloud-Pakete ab 4 Nutzern. IDP, SAP und digitale Signatur als Add-on [X1] [X2] |
| K5 | Reife & Pflege | Jung: Version 0.1.0, öffentliches Repo seit 08.10.2026, Cloud in der Closed Beta [R1] [W3] | Etabliertes Produkt; neue Oberfläche seit Oktober 2026 mit Version 7.15 (Cloud zuerst) [X5] |
| K6 | OCR | ✅ PP-OCRv5 mobile (lateinische Schrift inkl. Deutsch) lokal; Text-Layer-PDFs ohne OCR; PaddleOCR, Tesseract oder Docling optional [R2] [R11] | ✅ OCR enthalten; IDP-Pakete mit Handschrifterkennung [X3] [X7] |
| K7 | Dateiformate | ✅ PDF, Bilder, Office (Word, Excel, PowerPoint, OpenDocument), Text, E-Mail-Dateien (EML, MSG) und XRechnung als XML [R3] [R9] | ✅ Office und Dateien anderer Programme, E-Mails, E-Rechnungen; vollständige Liste nicht verifiziert [X7] [X8] |
| K8 | Auto-Zuordnung ohne LLM | ✅ Matching-Regeln (any/all/exact/regex) und Label-Vorschläge per Embeddings; Vorschläge werden bestätigt, nicht erzwungen [W1] [R2] | ✅ Intelligent Indexing in allen Cloud-Paketen; IDP-Klassifizierung eigens lizenziert [X1] [X3] |
| K9 | LLM-Funktionen & lokale Modelle | 🟡 Keine eingebauten Sprachmodell-Funktionen in der Community Edition. Eigene KI-Assistenten lassen sich über MCP anbinden; sie dürfen vorschlagen, aber nicht bestätigen [R2] [R12] | ✅ DocuWare Aura: Zusammenfassungen, Schlüsselinformationen, Dokumentvergleich in natürlicher Sprache. Lokale Modelle: nicht verifiziert [X5] |
| K10 | Strukturierte Felder | ✅ Vorschläge für Betrag, Datum, Absender, dazu eigene Felder und Schemas; bei E-Rechnungen direkt aus den eingebetteten Daten. Bestätigte und korrigierte Werte bleiben [W1] [R4] [R10] | ✅ IDP extrahiert Daten inkl. Einzelpositionen und Tabellen (nach Volumen lizenziert) [X3] |
| K11 | Chat mit Dokumenten | ❌ Nicht in der Community Edition [R1] | 🟡 Fragen in natürlicher Sprache für Aura beschrieben; Umfang (über das Archiv) nicht verifiziert [X5] |
| K12 | Suche | ✅ Volltext; laut Repo hybrid mit Tippfehler-Toleranz (pg_trgm) und optionaler semantischer Komponente; Feldfilter wie betrag:12,50 [W1] [R5] | ✅ Volltextsuche in allen Cloud-Plänen [X2] |
| K13 | Ordnungsmodell | ✅ Labels, verschachtelte Ordner, Schemas, erkannte Felder; zusammengehörige Dokumente als Vorgang auf dem Zeitstrahl; Duplikate werden gefunden [W4] [R10] | ✅ Aktenschränke mit Indexfeldern, Versionen, Zugriffsrechte [X2] [X7] |
| K14 | Workflows & Automatisierung | 🟡 Fertige Automationen und ein eigener Editor mit Auslösern, Bedingungen, Aktionen und Fragen. Keine Freigabe durch bestimmte Personen, keine Webhooks [W5] [R10] | ✅ Workflow Manager und Formulare in allen Cloud-Paketen; mehrstufige Freigaben mit Vertretung [X1] [X7] |
| K15 | Import-Quellen | ✅ Upload, Gmail und Outlook (OAuth), IMAP, Amazon S3, Paperless-ngx, Scanner über SFTP. Überwachter Ordner fehlt noch [W1] [R6] [R7] | ✅ Outlook und andere Postfächer, Windows-Ordner, Druckausgabe, Scanner; SAP als Add-on [X2] [X7] |
| K16 | API & SDKs | ✅ REST-API mit OpenAPI, Service-Schlüssel mit Berechtigungen, MCP-Server. SDKs für Node/TypeScript und Flutter als Preview [W3] [R1] [R12] | ✅ REST-API mit OAuth [X6] |
| K17 | Mehrbenutzer, Rechte, SSO/2FA | 🟡 Administrator und Mitglied, Einladungen; 2FA (TOTP) und Passkeys. Keine Rechte je Ordner oder Dokument. SSO: nicht verifiziert [R8] [R10] | ✅ Fein einstellbare Rechte für Ablegen, Ansehen, Bearbeiten, Exportieren und Löschen. SSO/2FA: nicht verifiziert [X7] |
| K18 | Mobile | 🟡 Responsive Weboberfläche, keine App [W3] | ✅ Offizielle Mobile-App [X5] |
| K19 | Datenfluss im Standard | ✅ Selbst betrieben: nein, OCR und Embeddings laufen lokal. In der Docuvate Cloud liegen die Dokumente auf unseren Servern in Deutschland und gehen nicht an externe KI-Dienste [W1] [R2] | 🟡 Cloud: Dokumente liegen beim Anbieter. On-Premises ist möglich; die neue Oberfläche mit Aura startet in der Cloud [X1] [X5] |

## Wo DocuWare stärker ist

- Freigaben und Abläufe: mehrere Stufen, Vertretung, Fristen und Formulare. Docuvate kann nachfragen, aber eine Freigabe noch nicht bestimmten Personen zuweisen.
- Aufbewahrung: Versionen, automatisches Löschen und eine laut Hersteller GoBD-konforme Archivierung. Docuvate gibt dazu keine Zusage.
- Rechte: Wer darf was sehen, ändern oder löschen? In Docuvate sehen alle Mitglieder eines Arbeitsbereichs alle seine Dokumente.
- Anbindungen: DATEV, SAP (Add-on), elektronische Signatur (Add-on) und eine mobile App.
- Erfahrung: ein etablierter Hersteller mit Partnern und Verträgen. Docuvate ist in der Beta.

## Wo Docuvate stärker ist

- Keine Gebühr pro Nutzer in der Community Edition: Kollegen kosten nichts extra.
- Ausprobieren ohne Vertriebsgespräch: selbst installieren oder für die Cloud auf die Warteliste.
- Nachfragen statt raten: Unklare Werte werden zur Aufgabe, und was Sie bestätigen oder korrigieren, bleibt, auch wenn ein Dokument neu gelesen wird.
- Fristen aus Verträgen und Rechnungen, ohne vorher einen Workflow zu bauen, mit Kalender und Erinnerung.
- Die Erkennung läuft auf Servern in Deutschland oder auf Ihrem eigenen, ohne fremde KI-Dienste und ohne Grafikkarte.
- Offen: Der Quellcode ist einsehbar, die Schnittstelle mit OpenAPI dokumentiert.

## Wann Sie was wählen sollten

- **DocuWare wählen, wenn:** Sie brauchen heute Freigaben durch bestimmte Personen, Rechte je Bereich, Personalakten, DATEV oder SAP, oder eine Zusage zur GoBD-konformen Archivierung.
- **Docuvate wählen, wenn:** Sie sind ein kleines Team, wollen Rechnungen, Verträge und Fristen im Griff haben, nicht pro Kopf zahlen und können mit einer Beta leben.

## Wechsel und Parallelbetrieb

Einen fertigen Umzug aus DocuWare gibt es nicht. Dateien, die Sie dort exportieren, können Sie in Docuvate hochladen; Indexdaten kommen nicht von selbst mit, Docuvate liest die Dokumente neu. Testen Sie vor der Entscheidung beides nebeneinander mit ein paar echten Rechnungen und Verträgen.

## Hinweis

Dieser Vergleich beruht auf öffentlichen Quellen vom 29.12.2026 (siehe [quellen.md](./quellen.md)). Funktionen ändern sich. Wenn etwas nicht mehr stimmt, schreiben Sie an hello@docuvate.de; wir korrigieren es.

**CTA-Block (wie mailtrap.io):** „Docuvate in 10 Minuten testen“ · Button *Selbst hosten* (primär) · *Quellcode auf GitHub* (sekundär)
