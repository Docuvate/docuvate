# Docuvate vs. Docspell

> Seitenvorschlag: `/docs/vergleiche/docspell` · Stand: 09.10.2026 (Docuvate-Spalte: 29.12.2026) · Rubrik: [00-rubrik.md](./00-rubrik.md)

Docspell ist ein ausgereifter Dokumenten-Organizer mit klassischem Machine Learning und starker E-Mail-Integration. Docuvate ergänzt Feldvorschläge und Embedding-basierte Labels.

[Selbst hosten](/docs/self-hosting#quickstart) · [Alle Vergleiche](./01-uebersicht-matrix.md)

## Kurzfazit

**Für wen:** Docspell passt zu Haushalten und kleinen Gruppen, die viel per E-Mail bekommen und Metadaten vorschlagen lassen wollen. Docuvate passt zu Teams, die zusätzlich Felder und eine moderne API brauchen.

## Vergleich nach Kriterien

✅ vorhanden · 🟡 teilweise / mit Einschränkung · ❌ nicht vorhanden (laut Doku) · ❔ nicht verifiziert

| # | Kriterium | Docuvate | Docspell |
|---|---|---|---|
| K1 | Zielgruppe | Selbstständige, kleine Betriebe und Haushalte in der Cloud; Teams und Entwickler, die selbst hosten [W1] | Persönlicher Dokumenten-Organizer für Haushalte, Familien und kleine Gruppen/Firmen [D1] |
| K2 | Lizenz | Community Edition: Sustainable Use License 1.0 (source-available/fair-code), kostenlos für privates und internes Self-Hosting. Cloud: eigenes kommerzielles Produkt auf dieser Basis [W1] [R1] | AGPL-3.0 [D1] [D3] |
| K3 | Betrieb | Docuvate Cloud auf Servern in Deutschland (Closed Beta, auf Einladung) oder selbst betrieben mit Docker Compose oder Kubernetes [W1] [W2] [R1] | Self-hosted (Docker Compose, weitere Pakete) [D2] |
| K4 | Kosten | Community Edition kostenlos. Cloud in der Closed Beta kostenlos; spätere Preise sind noch nicht veröffentlicht [W1] [R1] | Kostenlos [D1] |
| K5 | Reife & Pflege | Jung: Version 0.1.0, öffentliches Repo seit 08.10.2026, Cloud in der Closed Beta [R1] [W3] | Letztes Release v0.43.0 vom 15.03.2025; Nightly-Builds und Commits weiterhin (Oktober 2026) [D3] |
| K6 | OCR | ✅ PP-OCRv5 mobile (lateinische Schrift inkl. Deutsch) lokal; Text-Layer-PDFs ohne OCR; PaddleOCR, Tesseract oder Docling optional [R2] [R11] | ✅ Tesseract, lokal; durchsuchbares PDF aus Bildscans [D2] [D4] |
| K7 | Dateiformate | ✅ PDF, Bilder, Office (Word, Excel, PowerPoint, OpenDocument), Text, E-Mail-Dateien (EML, MSG) und XRechnung als XML [R3] [R9] | ✅ Viele Formate; ZIP und EML werden entpackt; Konvertierung nach PDF, Original bleibt erhalten [D2] |
| K8 | Auto-Zuordnung ohne LLM | ✅ Matching-Regeln (any/all/exact/regex) und Label-Vorschläge per Embeddings; Vorschläge werden bestätigt, nicht erzwungen [W1] [R2] | ✅ ML/NLP (Stanford CoreNLP) schlägt Korrespondenten, Tags, Datum vor; lernt aus bestehenden Dokumenten [D1] |
| K9 | LLM-Funktionen & lokale Modelle | 🟡 Keine eingebauten Sprachmodell-Funktionen in der Community Edition. Eigene KI-Assistenten lassen sich über MCP anbinden; sie dürfen vorschlagen, aber nicht bestätigen [R2] [R12] | ❔ nicht verifiziert (keine LLM-Funktionen in Doku/Feature-Liste gefunden) [D1] [D4] |
| K10 | Strukturierte Felder | ✅ Vorschläge für Betrag, Datum, Absender, dazu eigene Felder und Schemas; bei E-Rechnungen direkt aus den eingebetteten Daten. Bestätigte und korrigierte Werte bleiben [W1] [R4] [R10] | 🟡 Eigene Felder (Custom Fields); Datumserkennung per NLP; Betrag automatisch: nicht verifiziert [D1] [D4] |
| K11 | Chat mit Dokumenten | ❌ Nicht in der Community Edition [R1] | ❌ Keine Chat-Funktion in der Doku [D2] [D4] |
| K12 | Suche | ✅ Volltext; laut Repo hybrid mit Tippfehler-Toleranz (pg_trgm) und optionaler semantischer Komponente; Feldfilter wie betrag:12,50 [W1] [R5] | ✅ Volltext über PostgreSQL oder Apache SOLR, kombinierbar mit Filtern [D4] |
| K13 | Ordnungsmodell | ✅ Labels, verschachtelte Ordner, Schemas, erkannte Felder; zusammengehörige Dokumente als Vorgang auf dem Zeitstrahl; Duplikate werden gefunden [W4] [R10] | ✅ Tags mit Kategorien, Ordner, Korrespondenten, Custom Fields [D4] |
| K14 | Workflows & Automatisierung | 🟡 Fertige Automationen und ein eigener Editor mit Auslösern, Bedingungen, Aktionen und Fragen. Keine Freigabe durch bestimmte Personen, keine Webhooks [W5] [R10] | 🟡 Geplante Abfragen mit Benachrichtigung (E-Mail, Matrix, Gotify), Event-Benachrichtigungen, Add-ons [D2] [D4] |
| K15 | Import-Quellen | ✅ Upload, Gmail und Outlook (OAuth), IMAP, Amazon S3, Paperless-ngx, Scanner über SFTP. Überwachter Ordner fehlt noch [W1] [R6] [R7] | ✅ IMAP-Import (zeitgesteuert), Watch-Ordner, Upload, Android-Upload-App, CLI [D1] [D2] [D4] |
| K16 | API & SDKs | ✅ REST-API mit OpenAPI, Service-Schlüssel mit Berechtigungen, MCP-Server. SDKs für Node/TypeScript und Flutter als Preview [W3] [R1] [R12] | 🟡 REST-API, CLI (dsc). Offizielle SDKs: nicht verifiziert [D1] |
| K17 | Mehrbenutzer, Rechte, SSO/2FA | 🟡 Administrator und Mitglied, Einladungen; 2FA (TOTP) und Passkeys. Keine Rechte je Ordner oder Dokument. SSO: nicht verifiziert [R8] [R10] | ✅ Collectives mit mehreren Nutzern; OpenID Connect; 2FA (TOTP) [D2] [D4] [D5] |
| K18 | Mobile | 🟡 Responsive Weboberfläche, keine App [W3] | 🟡 Mobilfreundliche Web-App; Android-App zum Hochladen [D1] |
| K19 | Datenfluss im Standard | ✅ Selbst betrieben: nein, OCR und Embeddings laufen lokal. In der Docuvate Cloud liegen die Dokumente auf unseren Servern in Deutschland und gehen nicht an externe KI-Dienste [W1] [R2] | ✅ Lokal (keine externen KI-Dienste vorgesehen) [D1] [D4] |

## Wo Docspell stärker ist

- Länger im Einsatz, stabile Funktionen für E-Mail: IMAP-Import nach Zeitplan, EML/ZIP entpacken, Versand aus der App.
- Konvertierung aller Dateien in durchsuchbare PDFs, Originale bleiben erhalten.
- OpenID Connect und Zwei-Faktor-Anmeldung dokumentiert.
- Benachrichtigungen über E-Mail, Matrix oder Gotify sowie Add-ons.
- Android-App zum Hochladen.

## Wo Docuvate stärker ist

- Strukturierte Felder mit Ein-Klick-Bestätigung.
- Gmail und Outlook per OAuth, S3, Paperless-ngx als Quellen.
- OpenAPI-basierte API mit Service-Schlüsseln und SDKs (Preview).
- Aktivere Release-Pflege: Docspell hat seit März 2025 kein stabiles Release veröffentlicht (Nightlies laufen).

## Wann Sie was wählen sollten

- **Docspell wählen, wenn:** Sie wollen ein erprobtes System mit starker E-Mail-Verarbeitung und SSO, und Feldextraktion ist nicht wichtig.
- **Docuvate wählen, wenn:** Sie wollen Felder und eine API für eigene Anwendungen, und ein junges Projekt ist für Sie in Ordnung.

## Wechsel und Parallelbetrieb

Kein direkter Import bekannt. Übergang über Dateiexport und Docuvate-Upload oder API.

## Hinweis

Dieser Vergleich beruht auf öffentlichen Quellen vom 09.10.2026 (Docuvate-Spalte: 29.12.2026) (siehe [quellen.md](./quellen.md)). Funktionen ändern sich. Wenn etwas nicht mehr stimmt, schreiben Sie an hello@docuvate.de; wir korrigieren es.

**CTA-Block (wie mailtrap.io):** „Docuvate in 10 Minuten testen“ · Button *Selbst hosten* (primär) · *Quellcode auf GitHub* (sekundär)
