# -*- coding: utf-8 -*-
# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""English texts of the comparisons. Marks and source keys come from gen.py, only words live here.

Translated so far: the criteria, the legend and the DocuWare page. Other pages fall back to German.
"""

LEGEND = "✅ available · 🟡 partly / with limits · ❌ not available (per documentation) · ❔ not verified"

RUBRIC = {
 "K1": ("Audience", "Who the product is built for, in its own words."),
 "K2": ("Licence", "Licence of the core per LICENSE file or vendor."),
 "K3": ("Operation", "Self-hosted, cloud (SaaS) or both; official ways to deploy."),
 "K4": ("Cost", "Public prices. Without a list price: “on request”."),
 "K5": ("Maturity and upkeep", "Current version with date, visible project activity."),
 "K6": ("OCR", "Text recognition for scans and images: engine, local or external."),
 "K7": ("File formats", "Which formats are processed (PDF, images, Office, e-mail)."),
 "K8": ("Automatic filing without an LLM", "Rules or classic machine learning for tags, types and correspondents."),
 "K9": ("LLM features and local models", "Language model features (tagging, extraction, summaries) and whether they can run locally, for example with Ollama."),
 "K10": ("Structured fields", "Suggested values such as amount, date and sender; own fields."),
 "K11": ("Chat with documents", "Questions in natural language answered from the text (RAG): per document or across the archive."),
 "K12": ("Search", "Full text, typo tolerance, semantic search."),
 "K13": ("Organisation", "Tags or labels, folders, document types, correspondents, own fields."),
 "K14": ("Workflows and automation", "Rule-based processes, approvals, webhooks."),
 "K15": ("Import sources", "E-mail, folders and scanners, cloud storage, other document systems."),
 "K16": ("API and SDKs", "Open API, specification, official client libraries."),
 "K17": ("Users, permissions, SSO/2FA", "Roles, permissions per object, single sign-on, two-factor."),
 "K18": ("Mobile", "Responsive web, official or community apps."),
 "K19": ("Data flow by default", "Does document content leave your own server in the default set-up?"),
}

SOURCES = {
 "W1": "Docuvate home page",
 "W2": "Docuvate documentation",
 "W4": "Docuvate concepts",
 "W5": "Docuvate automations",
 "W6": "Docuvate deadlines",
 "W7": "Docuvate status and limits",
 "R2": "Docuvate AI models",
 "R3": "Docuvate scan file types",
 "R4": "Docuvate document pipeline",
 "R5": "Docuvate hybrid search",
 "R6": "Docuvate connectors",
 "R7": "Docuvate SFTP inbox",
 "R8": "Docuvate user administration",
 "R9": "Docuvate upload formats",
 "R10": "Docuvate web app",
 "R11": "Docuvate third-party models",
 "R12": "Docuvate MCP server",
 "X1": "DocuWare Cloud (German)",
 "X2": "DocuWare pricing",
 "X3": "DocuWare IDP (German)",
 "X5": "DocuWare Aura and version 7.15 (German)",
 "X6": "DocuWare developer documentation",
 "X7": "DocuWare features",
 "X8": "DocuWare e-invoices",
 "X9": "Partner offer DocuWare Cloud 4 (system.ag, German)",
}

# criterion -> (Docuvate, DocuWare)
PAGES = {
"docuware": dict(
 stand="29 December 2026",
 title="Docuvate as a DocuWare alternative for small firms",
 meta_title="DocuWare alternative for small firms | Docuvate",
 meta_description="Docuvate and DocuWare compared: pricing, invoices, workflows, archiving. What suits a small firm, and when DocuWare is the better choice.",
 lead="DocuWare is an extensive platform for documents and workflows. Docuvate is smaller: it reads invoices and contracts, asks when it is unsure and shows what is due when. This page tells you which one suits you, including what Docuvate cannot do yet.",
 audience="Docuvate suits firms with a handful of people who want to file, find and meet deadlines without a set-up project. DocuWare suits companies that need multi-level approvals, fine-grained permissions, DATEV or SAP.",
 highlights=[
  ("Price", "Community Edition free of charge for internal use, with no fee per user. Cloud free during the closed beta, later prices not decided yet", "Per user: the vendor names 30 to 125+ US dollars per month. A German partner names from €215 net per month for 4 users and from €2,990 net for the set-up"),
  ("Getting started", "Cloud by invitation, or on your own server with Docker Compose", "Cloud packages from 4 users or on your own servers"),
  ("Incoming invoices", "Reads ZUGFeRD (from version 2), Factur-X and XRechnung from the embedded data, PDFs and scans by recognition. Does not issue e-invoices", "Reads XRechnung, ZUGFeRD and formats of other countries"),
  ("Approvals", "Automations ask, for example above a limit you set. Assigning an approval to a certain person is not possible yet", "Multi-level approvals with proxies and deadlines"),
  ("Deadlines", "Recognizes due dates and notice periods, with calendar and e-mail reminder", "Due dates for tasks in workflows"),
  ("Tax-compliant archiving (GoBD)", "No commitment. The original stays unchanged", "The vendor names GoBD-compliant archiving, versions and automatic deletion"),
  ("Handover to the tax adviser", "Values as CSV, files through a connector. No DATEV interface", "DATEV transfer with booking data"),
 ],
 rows={
  "K1": ("Self-employed people, small firms and households in the cloud; teams and developers who host themselves", "Companies from small to large with document workflows, for example incoming invoices and personnel files"),
  "K2": ("Community Edition: Sustainable Use License 1.0 (source-available/fair-code), free for private and internal self-hosting. Cloud: separate commercial product built on it", "Proprietary"),
  "K3": ("Docuvate Cloud on servers in Germany (closed beta, by invitation) or self-hosted with Docker Compose or Kubernetes", "DocuWare Cloud (Microsoft Azure, data centres in the EU among others) or on-premises"),
  "K4": ("Community Edition free. Cloud free during the closed beta; later prices are not published yet", "On request; the vendor names typically 30 to 125+ US dollars per user and month. Cloud packages from 4 users. IDP, SAP and digital signatures as add-ons"),
  "K5": ("Young: version 0.1.0, public repository since 8 October 2026, cloud in closed beta", "Established product; new interface since October 2026 with version 7.15 (cloud first)"),
  "K6": ("PP-OCRv5 mobile (Latin script including German), local; PDFs with a text layer need no OCR; PaddleOCR, Tesseract or Docling optional", "OCR included; IDP packages with handwriting recognition"),
  "K7": ("PDF, images, Office (Word, Excel, PowerPoint, OpenDocument), text, e-mail files (EML, MSG) and XRechnung as XML", "Office and files of other programs, e-mails, e-invoices; full list not verified"),
  "K8": ("Matching rules (any/all/exact/regex) and label suggestions from embeddings; suggestions are confirmed, not forced", "Intelligent Indexing in every cloud package; IDP classification licensed separately"),
  "K9": ("No built-in language model features in the Community Edition. Your own AI assistants can connect through MCP; they may suggest but not confirm", "DocuWare Aura: summaries, key information and document comparison in natural language. Local models: not verified"),
  "K10": ("Suggestions for amount, date and sender plus your own fields and schemas; with e-invoices straight from the embedded data. Confirmed and corrected values stay", "IDP extracts data including line items and tables (licensed by volume)"),
  "K11": ("Not in the Community Edition", "Questions in natural language described for Aura; scope (across the archive) not verified"),
  "K12": ("Full text, tolerant of typos, with an optional semantic part; filters on fields such as betrag:12,50", "Full-text search in every cloud plan"),
  "K13": ("Labels, nested folders, schemas, recognized fields; related documents as a case on a timeline; duplicates are found", "File cabinets with index fields, versions, access permissions"),
  "K14": ("Ready-made automations and an editor of your own with triggers, conditions, actions and questions. No approval by a certain person, no webhooks", "Workflow Manager and forms in every cloud package; multi-level approvals with proxies"),
  "K15": ("Upload, Gmail and Outlook (OAuth), IMAP, Amazon S3, Paperless-ngx, scanners over SFTP. A watched folder is still missing", "Outlook and other mailboxes, Windows folders, print stream, scanners; SAP as an add-on"),
  "K16": ("REST API with OpenAPI, service keys with permissions, MCP server. SDKs for Node/TypeScript and Flutter in preview", "REST API with OAuth"),
  "K17": ("Administrator and member, invitations; 2FA (TOTP) and passkeys. No permissions per folder or document. SSO: not verified", "Fine-grained permissions for storing, viewing, editing, exporting and deleting. SSO/2FA: not verified"),
  "K18": ("Responsive web interface, no app", "Official mobile app"),
  "K19": ("Self-hosted: no, OCR and embeddings run locally. In Docuvate Cloud documents are on our servers in Germany and do not go to external AI services", "Cloud: documents are held by the vendor. On-premises is possible; the new interface with Aura starts in the cloud"),
 },
 better=[
  "Approvals and workflows: several levels, proxies, deadlines and forms. Docuvate can ask, but cannot assign an approval to a certain person yet.",
  "Archiving: versions, automatic deletion and archiving that is GoBD-compliant according to the vendor. Docuvate makes no commitment on this.",
  "Permissions: who may see, change or delete what. In Docuvate all members of a workspace see all of its documents.",
  "Connections: DATEV, SAP (add-on), electronic signature (add-on) and a mobile app.",
  "Experience: an established vendor with partners and contracts. Docuvate is in beta.",
 ],
 ours=[
  "No fee per user in the Community Edition: colleagues cost nothing extra.",
  "Try it without a sales call: install it yourself, or join the waitlist for the cloud.",
  "Asks instead of guessing: unclear values become a task, and what you confirm or correct stays, even when a document is read again.",
  "Deadlines from contracts and invoices without building a workflow first, with calendar and reminder.",
  "Recognition runs on servers in Germany or on your own, without external AI services and without a graphics card.",
  "Open: the source code can be read, and the API is documented with OpenAPI.",
 ],
 choose_them="You need approvals by certain people today, permissions per area, personnel files, DATEV or SAP, or a commitment on GoBD-compliant archiving.",
 choose_us="You are a small team, want invoices, contracts and deadlines under control, do not want to pay per person and can live with a beta.",
 migration="There is no ready-made move from DocuWare. Files you export there can be uploaded to Docuvate; index data does not come along by itself, Docuvate reads the documents again. Before you decide, try both side by side with a few real invoices and contracts.",
),
}
