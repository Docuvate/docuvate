# Docuvate vs. Mayan EDMS

> Seitenvorschlag: `/docs/vergleiche/mayan-edms` · Stand: 09.10.2026 (Docuvate-Spalte: 29.12.2026) · Rubrik: [00-rubrik.md](./00-rubrik.md)

Mayan EDMS ist ein umfangreiches Open-Source-DMS für Organisationen mit Prozessen, Rechten und Compliance-Anforderungen. Docuvate ist deutlich schlanker und auf Erkennung und schnelle Ablage ausgerichtet.

[Selbst hosten](/docs/self-hosting#quickstart) · [Alle Vergleiche](./01-uebersicht-matrix.md)

## Kurzfazit

**Für wen:** Mayan passt zu Organisationen, die Workflows, Aufbewahrung, Signaturen und feine Rechte brauchen. Docuvate passt zu kleineren Teams, die schnell starten und Dokumente vor allem finden, auswerten und per API nutzen wollen.

## Vergleich nach Kriterien

✅ vorhanden · 🟡 teilweise / mit Einschränkung · ❌ nicht vorhanden (laut Doku) · ❔ nicht verifiziert

| # | Kriterium | Docuvate | Mayan EDMS |
|---|---|---|---|
| K1 | Zielgruppe | Selbstständige, kleine Betriebe und Haushalte in der Cloud; Teams und Entwickler, die selbst hosten [W1] | Organisationen jeder Größe mit Bedarf an DMS-Prozessen (Behörden, Industrie, Forschung) [M1] |
| K2 | Lizenz | Community Edition: Sustainable Use License 1.0 (source-available/fair-code), kostenlos für privates und internes Self-Hosting. Cloud: eigenes kommerzielles Produkt auf dieser Basis [W1] [R1] | GPL-2.0; Name/Logo als Marke geschützt [M3] |
| K3 | Betrieb | Docuvate Cloud auf Servern in Deutschland (Closed Beta, auf Einladung) oder selbst betrieben mit Docker Compose oder Kubernetes [W1] [W2] [R1] | Self-hosted (Docker Compose, VM, Hardware, Cloud); kommerzieller Support durch Mayan EDMS LLC [M1] [M2] |
| K4 | Kosten | Community Edition kostenlos. Cloud in der Closed Beta kostenlos; spätere Preise sind noch nicht veröffentlicht [W1] [R1] | Software kostenlos; Support-/Service-Pakete kostenpflichtig (Preise auf Anfrage/nicht verifiziert) [M1] |
| K5 | Reife & Pflege | Jung: Version 0.1.0, öffentliches Repo seit 08.10.2026, Cloud in der Closed Beta [R1] [W3] | Sehr reif (seit 2010); v4.12.2 vom 16.09.2026 [M1] [M4] |
| K6 | OCR | ✅ PP-OCRv5 mobile (lateinische Schrift inkl. Deutsch) lokal; Text-Layer-PDFs ohne OCR; PaddleOCR, Tesseract oder Docling optional [R2] [R11] | ✅ Tesseract (austauschbares Backend), verteilbar auf mehrere Worker, sprachabhängig [M2] |
| K7 | Dateiformate | ✅ PDF, Bilder, Office (Word, Excel, PowerPoint, OpenDocument), Text, E-Mail-Dateien (EML, MSG) und XRechnung als XML [R3] [R9] | ✅ PDF, Office-Text-Layer, Bilder; Archive optional entpacken; Datei-Metadaten (EXIF, GPS) [M2] |
| K8 | Auto-Zuordnung ohne LLM | ✅ Matching-Regeln (any/all/exact/regex) und Label-Vorschläge per Embeddings; Vorschläge werden bestätigt, nicht erzwungen [W1] [R2] | 🟡 Dokumenttypen, Metadaten, Smart Links, Indizes; Zuordnung regel-/typbasiert, klassisches ML nicht beschrieben [M2] |
| K9 | LLM-Funktionen & lokale Modelle | 🟡 Keine eingebauten Sprachmodell-Funktionen in der Community Edition. Eigene KI-Assistenten lassen sich über MCP anbinden; sie dürfen vorschlagen, aber nicht bestätigen [R2] [R12] | ✅ Integration mit OpenAI und Ollama (lokal): Zusammenfassen, Klassifizieren, strukturierte Extraktion, semantische Suche; Ausgaben steuern Workflows [M2] |
| K10 | Strukturierte Felder | ✅ Vorschläge für Betrag, Datum, Absender, dazu eigene Felder und Schemas; bei E-Rechnungen direkt aus den eingebetteten Daten. Bestätigte und korrigierte Werte bleiben [W1] [R4] [R10] | ✅ Metadatentypen pro Dokumenttyp; strukturierte Extraktion per LLM [M2] |
| K11 | Chat mit Dokumenten | ❌ Nicht in der Community Edition [R1] | ❔ nicht verifiziert (Prompts/semantische Suche beschrieben, Chat-Oberfläche nicht) [M2] |
| K12 | Suche | ✅ Volltext; laut Repo hybrid mit Tippfehler-Toleranz (pg_trgm) und optionaler semantischer Komponente; Feldfilter wie betrag:12,50 [W1] [R5] | ✅ Volltext; semantische Suche über OpenAI-Integration [M2] |
| K13 | Ordnungsmodell | ✅ Labels, verschachtelte Ordner, Schemas, erkannte Felder; zusammengehörige Dokumente als Vorgang auf dem Zeitstrahl; Duplikate werden gefunden [W4] [R10] | ✅ Dokumenttypen, Metadaten, Tags, Kabinette/Indizes, Versionierung, Verknüpfungen [M2] |
| K14 | Workflows & Automatisierung | 🟡 Fertige Automationen und ein eigener Editor mit Auslösern, Bedingungen, Aktionen und Fragen. Keine Freigabe durch bestimmte Personen, keine Webhooks [W5] [R10] | ✅ Ausgereifte Workflow-Engine (Zustände, Übergänge, Eskalation, Aktionen), Aufbewahrungsrichtlinien, Signaturen [M2] |
| K15 | Import-Quellen | ✅ Upload, Gmail und Outlook (OAuth), IMAP, Amazon S3, Paperless-ngx, Scanner über SFTP. Überwachter Ordner fehlt noch [W1] [R6] [R7] | ✅ Watch-/Staging-Ordner, IMAP/POP3, Cloud-Objektspeicher, SANE-Scanner, Upload [M2] |
| K16 | API & SDKs | ✅ REST-API mit OpenAPI, Service-Schlüssel mit Berechtigungen, MCP-Server. SDKs für Node/TypeScript und Flutter als Preview [W3] [R1] [R12] | 🟡 Versionierte REST-API mit OpenAPI-Doku und Batch-Requests. Offizielle SDKs: nicht verifiziert [M2] |
| K17 | Mehrbenutzer, Rechte, SSO/2FA | 🟡 Administrator und Mitglied, Einladungen; 2FA (TOTP) und Passkeys. Keine Rechte je Ordner oder Dokument. SSO: nicht verifiziert [R8] [R10] | ✅ RBAC mit Rechten pro Objekt und Vererbung, 2FA (TOTP); SSO/LDAP erweiterbar [M2] |
| K18 | Mobile | 🟡 Responsive Weboberfläche, keine App [W3] | ❔ Offizielle App: nicht verifiziert [M2] |
| K19 | Datenfluss im Standard | ✅ Selbst betrieben: nein, OCR und Embeddings laufen lokal. In der Docuvate Cloud liegen die Dokumente auf unseren Servern in Deutschland und gehen nicht an externe KI-Dienste [W1] [R2] | 🟡 Im Standard lokal; OpenAI-Integration sendet Inhalte an OpenAI (Ollama-Variante lokal) [M2] |

## Wo Mayan EDMS stärker ist

- Ausgereifte Workflow-Engine mit Eskalation, Aufbewahrungsrichtlinien, digitalen Signaturen und Versionierung.
- Sehr feine Rechte (RBAC plus Rechte pro Objekt mit Vererbung), Zwei-Faktor, erweiterbare SSO/LDAP-Anbindung.
- LLM-Integration (OpenAI oder lokal mit Ollama) für Klassifizierung, Extraktion und Zusammenfassung, gekoppelt an Workflows.
- Verteilte OCR, viele Quellen (Scanner via SANE, IMAP/POP3, Objektspeicher), Virenscan mit ClamAV.
- Über 14 Jahre Entwicklung und kommerzieller Support verfügbar.

## Wo Docuvate stärker ist

- Schnellerer Einstieg: Bibliothek, Labels und Ordner ohne DMS-Modellierung (Dokumenttypen, Metadaten, Workflows).
- Feldvorschläge und Label-Vorschläge funktionieren ohne LLM, auch auf CPU.
- Gmail/Outlook per OAuth und Paperless-ngx als fertige Quellen.
- Moderne Oberfläche mit Hell/Dunkel-Modus und SDKs für Node und Flutter (Preview).

## Wann Sie was wählen sollten

- **Mayan EDMS wählen, wenn:** Sie brauchen ein echtes DMS mit Freigabeprozessen, Aufbewahrung, Audit und feinen Rechten oder kommerziellen Support.
- **Docuvate wählen, wenn:** Sie wollen Dokumente schnell ablegen, Felder gewinnen und wiederfinden, ohne ein DMS aufwendig zu modellieren.

## Wechsel und Parallelbetrieb

Kein direkter Import bekannt.

## Hinweis

Dieser Vergleich beruht auf öffentlichen Quellen vom 09.10.2026 (Docuvate-Spalte: 29.12.2026) (siehe [quellen.md](./quellen.md)). Funktionen ändern sich. Wenn etwas nicht mehr stimmt, schreiben Sie an hello@docuvate.de; wir korrigieren es.

**CTA-Block (wie mailtrap.io):** „Docuvate in 10 Minuten testen“ · Button *Selbst hosten* (primär) · *Quellcode auf GitHub* (sekundär)
