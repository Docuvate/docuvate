# Docuvate vs. Paperless-ngx

> Seitenvorschlag: `/docs/vergleiche/paperless-ngx` · Stand: 09.10.2026 (Docuvate-Spalte: 29.12.2026) · Rubrik: [00-rubrik.md](./00-rubrik.md)

Paperless-ngx ist das bekannteste selbst gehostete Dokumentenarchiv und seit Jahren der Standard. Docuvate ist neu und verfolgt einen anderen Schwerpunkt: strukturierte Felder, API-first-Integration und eine Architektur mit PostgreSQL und S3-Speicher.

[Selbst hosten](/docs/self-hosting#quickstart) · [Alle Vergleiche](./01-uebersicht-matrix.md)

## Kurzfazit

**Für wen:** Paperless-ngx passt zu allen, die Papier zuverlässig digitalisieren und ein ausgereiftes, breit unterstütztes Archiv wollen. Docuvate richtet sich an Teams und Entwickler, die erkannte Felder bestätigen und Dokumente per API in eigene Systeme einbinden wollen.

## Vergleich nach Kriterien

✅ vorhanden · 🟡 teilweise / mit Einschränkung · ❌ nicht vorhanden (laut Doku) · ❔ nicht verifiziert

| # | Kriterium | Docuvate | Paperless-ngx |
|---|---|---|---|
| K1 | Zielgruppe | Selbstständige, kleine Betriebe und Haushalte in der Cloud; Teams und Entwickler, die selbst hosten [W1] | Privatpersonen, Haushalte, kleine Büros: Papier scannen, durchsuchbar archivieren [P1] |
| K2 | Lizenz | Community Edition: Sustainable Use License 1.0 (source-available/fair-code), kostenlos für privates und internes Self-Hosting. Cloud: eigenes kommerzielles Produkt auf dieser Basis [W1] [R1] | GPL-3.0 [P1] |
| K3 | Betrieb | Docuvate Cloud auf Servern in Deutschland (Closed Beta, auf Einladung) oder selbst betrieben mit Docker Compose oder Kubernetes [W1] [W2] [R1] | Self-hosted (Docker Compose, Installationsskript). Kein offizielles Cloud-Angebot; Drittanbieter-Hosting laut Community-Wiki [P1] [P5] |
| K4 | Kosten | Community Edition kostenlos. Cloud in der Closed Beta kostenlos; spätere Preise sind noch nicht veröffentlicht [W1] [R1] | Kostenlos [P1] |
| K5 | Reife & Pflege | Jung: Version 0.1.0, öffentliches Repo seit 08.10.2026, Cloud in der Closed Beta [R1] [W3] | Lange Produktgeschichte und aktive Community; Release v3.3.0 vom 06.10.2026 [P1] [P6] |
| K6 | OCR | ✅ PP-OCRv5 mobile (lateinische Schrift inkl. Deutsch) lokal; Text-Layer-PDFs ohne OCR; PaddleOCR, Tesseract oder Docling optional [R2] [R11] | ✅ Tesseract, über 100 Sprachen, lokal; optional Remote-OCR über Azure AI (opt-in) [P2] |
| K7 | Dateiformate | ✅ PDF, Bilder, Office (Word, Excel, PowerPoint, OpenDocument), Text, E-Mail-Dateien (EML, MSG) und XRechnung als XML [R3] [R9] | ✅ PDF, Bilder, Text, Office (Word, Excel, PowerPoint, LibreOffice) und E-Mails via optionalem Apache Tika; Archivierung als PDF/A [P2] |
| K8 | Auto-Zuordnung ohne LLM | ✅ Matching-Regeln (any/all/exact/regex) und Label-Vorschläge per Embeddings; Vorschläge werden bestätigt, nicht erzwungen [W1] [R2] | ✅ Klassisches ML (ohne LLM) schlägt Tags, Korrespondenten, Dokumenttypen, Speicherpfade vor; Matching-Regeln [P2] [P3] |
| K9 | LLM-Funktionen & lokale Modelle | 🟡 Keine eingebauten Sprachmodell-Funktionen in der Community Edition. Eigene KI-Assistenten lassen sich über MCP anbinden; sie dürfen vorschlagen, aber nicht bestätigen [R2] [R12] | ✅ Optional (Standard aus): LLM-Vorschläge für Titel, Datum, Tags u. a.; Backends Ollama (lokal) oder OpenAI-kompatibel; als Workflow-Aktion automatisierbar [P3] [P4] |
| K10 | Strukturierte Felder | ✅ Vorschläge für Betrag, Datum, Absender, dazu eigene Felder und Schemas; bei E-Rechnungen direkt aus den eingebetteten Daten. Bestätigte und korrigierte Werte bleiben [W1] [R4] [R10] | 🟡 Eigene Felder (Custom Fields) mit Datentypen, Werte manuell. Automatische Feldwerte wie Betrag: nicht verifiziert [P3] |
| K11 | Chat mit Dokumenten | ❌ Nicht in der Community Edition [R1] | ✅ Optional: Chat pro Dokument und über mehrere Dokumente (RAG mit LLM-Index) [P3] |
| K12 | Suche | ✅ Volltext; laut Repo hybrid mit Tippfehler-Toleranz (pg_trgm) und optionaler semantischer Komponente; Feldfilter wie betrag:12,50 [W1] [R5] | ✅ Volltext mit Autovervollständigung, Relevanz, Hervorhebung, "More like this"; mit KI zusätzlich Ähnlichkeitssuche [P2] [P3] |
| K13 | Ordnungsmodell | ✅ Labels, verschachtelte Ordner, Schemas, erkannte Felder; zusammengehörige Dokumente als Vorgang auf dem Zeitstrahl; Duplikate werden gefunden [W4] [R10] | ✅ Tags, Korrespondenten, Dokumenttypen, Speicherpfade, Custom Fields, gespeicherte Ansichten, Versionen [P2] |
| K14 | Workflows & Automatisierung | 🟡 Fertige Automationen und ein eigener Editor mit Auslösern, Bedingungen, Aktionen und Fragen. Keine Freigabe durch bestimmte Personen, keine Webhooks [W5] [R10] | ✅ Workflow-System mit Auslösern und Aktionen (inkl. KI-Vorschläge anwenden) [P2] [P3] |
| K15 | Import-Quellen | ✅ Upload, Gmail und Outlook (OAuth), IMAP, Amazon S3, Paperless-ngx, Scanner über SFTP. Überwachter Ordner fehlt noch [W1] [R6] [R7] | ✅ Consume-Ordner, mehrere E-Mail-Konten mit Regeln (IMAP, OAuth für Gmail/Outlook), Upload, API [P2] [P3] |
| K16 | API & SDKs | ✅ REST-API mit OpenAPI, Service-Schlüssel mit Berechtigungen, MCP-Server. SDKs für Node/TypeScript und Flutter als Preview [W3] [R1] [R12] | 🟡 REST-API. Offizielle SDKs: keine; Community-Clients laut Wiki [P5] |
| K17 | Mehrbenutzer, Rechte, SSO/2FA | 🟡 Administrator und Mitglied, Einladungen; 2FA (TOTP) und Passkeys. Keine Rechte je Ordner oder Dokument. SSO: nicht verifiziert [R8] [R10] | ✅ Mehrbenutzer mit globalen und objektbezogenen Rechten, OIDC/Social Login (django-allauth), 2FA (TOTP) [P2] [P3] [P4] |
| K18 | Mobile | 🟡 Responsive Weboberfläche, keine App [W3] | 🟡 Responsive Web; keine offizielle App, viele Community-Apps (iOS/Android) laut Wiki [P5] |
| K19 | Datenfluss im Standard | ✅ Selbst betrieben: nein, OCR und Embeddings laufen lokal. In der Docuvate Cloud liegen die Dokumente auf unseren Servern in Deutschland und gehen nicht an externe KI-Dienste [W1] [R2] | 🟡 Im Standard lokal. Remote-OCR (Azure) und Cloud-LLMs sind opt-in und senden dann Inhalte an den Anbieter [P2] [P4] |

## Wo Paperless-ngx stärker ist

- Reife und Community: viele Jahre Betrieb, sehr große Nutzerbasis, viele Anleitungen und Drittanbieter-Apps.
- Mehr OCR-Sprachen (über 100) und Ablage als PDF/A. Office-Dokumente und E-Mails gehen über einen Zusatzdienst (Apache Tika), Docuvate liest sie direkt.
- Workflow-System, Consume-Ordner, E-Mail-Regeln für mehrere Konten.
- Objektbezogene Rechte, OIDC-Login und Zwei-Faktor-Anmeldung sind dokumentiert.
- Optionale LLM-Vorschläge und Chat mit Dokumenten (lokal mit Ollama oder OpenAI-kompatibel); in der Docuvate Community Edition nicht enthalten.

## Wo Docuvate stärker ist

- Strukturierte Felder (Betrag, Datum, Absender) werden ohne LLM vorgeschlagen und mit einem Klick bestätigt; Korrekturen werden für spätere Verbesserungen gespeichert.
- API-first: OpenAPI-Spezifikation, Service-Schlüssel mit feingranularen Berechtigungen (ABAC), SDKs für Node und Flutter (Preview).
- Architektur für Skalierung: PostgreSQL, S3-kompatibler Speicher (MinIO) und Kubernetes-Manifeste (Kustomize/Helm) im Repo.
- KI im Standard vollständig lokal und CPU-tauglich (PP-OCRv5, Embeddings); kein Cloud-Anbieter nötig.
- Tippfehler-tolerante Suche und Feldfilter wie betrag:12,50.

## Wann Sie was wählen sollten

- **Paperless-ngx wählen, wenn:** Sie wollen ein bewährtes Archiv mit großer Community, brauchen Office/E-Mail-Verarbeitung, Workflows oder Chat mit Dokumenten, oder Ihnen ist Stabilität wichtiger als neue Funktionen.
- **Docuvate wählen, wenn:** Sie brauchen bestätigte Feldwerte für Buchhaltung oder Backoffice, wollen Dokumente headless per API in eigene Anwendungen bringen oder auf PostgreSQL/S3/Kubernetes betreiben, und Sie können mit einem jungen Projekt (0.1.0) leben.

## Wechsel und Parallelbetrieb

Docuvate übernimmt Dokumente, Tags, Dokumenttypen, Korrespondenten, Speicherpfade und benutzerdefinierte Felder aus Paperless-ngx und ändert dort nichts. Beide können parallel laufen. Ein erneuter Import holt nur neue Dokumente und lässt vorhandene unverändert. Ablauf und Grenzen stehen in der Dokumentation unter „Umstieg von Paperless-ngx“.

## Hinweis

Dieser Vergleich beruht auf öffentlichen Quellen vom 09.10.2026 (Docuvate-Spalte: 29.12.2026) (siehe [quellen.md](./quellen.md)). Funktionen ändern sich. Wenn etwas nicht mehr stimmt, schreiben Sie an hello@docuvate.de; wir korrigieren es.

**CTA-Block (wie mailtrap.io):** „Docuvate in 10 Minuten testen“ · Button *Selbst hosten* (primär) · *Quellcode auf GitHub* (sekundär)
