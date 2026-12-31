# Changelog

All notable changes to this project are documented here.

## [Unreleased]

### Added

- **Deleting a document is written to the audit log**, whether one by one, several at once or through an automation.
- **The settings are laid out around the person using them.** „Konto und Sicherheit“ shows the ways to sign in with their devices, all active sessions, and the own data to download or delete. The name can be changed there. An access key can be valid for a day up to a year, until a date of choice, or without end. Version and hardware moved to the administration; the settings show the edition that runs in the corner.
- **Sign in with a passkey, or add a code from an app to the password.** Both are voluntary; once one is set up, the password alone no longer signs in. Recovery codes help when the password, the phone or the passkey is missing. Adding or removing a passkey asks for the password. `DOCUVATE_REQUIRE_SECOND_FACTOR=true` makes one of the two mandatory ([docs](./docs/self-hosting.md#signing-in)).
- **A wrong suggestion of the set-up can be corrected on the spot.** Next to each document stands its kind; choosing another one moves it, also to an own schema, and the rest of the group can follow with one click. A click on the name shows the page. The steps at the top can be clicked, and choices stay.
- **All documents without a kind can be sorted in one list.** „Aufgaben“ leads to it. Each document comes with a suggestion; sure ones are ticked, guesses are marked and have to be ticked by hand. Docuvate learns from what has been sorted, also for schemas that do not come from the marketplace.
- **The administration can run at an address of its own** (`DOCUVATE_ADMIN_ORIGIN`, [docs](./docs/extensions.md)). Without the setting it stays part of the app.
- **The website is laid out around small firms.** A new page shows the features, with pictures from the app and a list of what is still missing. The menu has four entries: features, marketplace, self-hosting and documentation. The home page shows one invoice in three steps and links to the comparison with DocuWare. The sidebar of the documentation lists all comparisons.
- **The website has a new page on Docuvate as an alternative to DocuWare for small firms**, in German and English, with a short comparison and what Docuvate cannot do yet. The Docuvate column of the other comparison pages is up to date again.
- **Structuring by hand starts with the fields.** The ribbon always shows every field of the schema with its value. Choose a field and point at the place, or click a word and choose the field; Docuvate shows what it reads while you draw, warns when the text does not fit the field, and goes on to the next field without a value. Drawn tables get their rows and columns at once, and their lines can be moved with the mouse.
- **Labels, schemas and connectors show as cards or as a list**, each with a search. Connectors can be narrowed down to incoming, outgoing or both. Docuvate remembers the choice for each person. Labels and schemas taken over from the marketplace are marked as such.
- **Automations from the marketplace remember their template.** The copy belongs to the workspace; when the template has a newer version, its steps can be taken over and the values stay.
- **Extensions can refuse deletions and add events, actions and templates for automations** ([docs](./docs/extensions.md)).
- **Schemas and label sets for everyday life.** The marketplace has 41 more schemas and 10 more label sets for family, children, property, house, flat, tax office, social security, provision, pets and travel, and more labels in the set „Fahrzeug“. Three categories are new: „Familie und Kind“, „Fahrzeug“ and „Ämter und Soziales“.
- **E-invoices are validated with the official rules.** The XML schema and the Schematron rules of EN 16931, XRechnung, ZUGFeRD / Factur-X and Peppol BIS are applied when an invoice is read; „Rechnungsdaten“ lists each broken rule. Invoices read earlier are checked when they are opened.
- **E-invoices are checked.** „Rechnungsdaten“ names missing required details, amounts that contradict each other, an invalid IBAN, and profiles that do not count as e-invoices (MINIMUM, BASIC WL, ZUGFeRD 1.0).
- **E-invoices are read, not guessed.** Docuvate takes the data of ZUGFeRD (all versions, also 1.0), Factur-X and XRechnung (CII and UBL) from the XML, fills the schema fields with it and shows it in the document under „Rechnungsdaten“. XRechnung files can be uploaded as `.xml` and get a page view. The original stays unchanged and can be downloaded from every open document.
- **Prism 6 can be tried out**, like `prism-fusion-4`, next to `prism-fusion-1`. Prism 6 also finds values that run over up to three lines, uses confirmed documents of the same layout better and checks amounts that add up. It is not approved: it suggests values, and only what a person accepts is saved.
- **The panel next to a document is made of equal sections**, for the document, its data and a chosen value. New in the design system: the number field.
- **An open document shows less at once.** Suggestions, unsure and missing values stand in one short list, „Zu prüfen“; after each answer the next one is up and its place is shown on the page. Each one can be corrected right there, or marked anew in the document. Only fields are framed, text blocks appear in the tab „Struktur“. The tools and the outline stay closed until someone opens them.

### Fixed

- Cards of schemas and labels react to the pointer like those of the marketplace and open with a click anywhere on them.
- **Documents that came in before the set-up get sorted, too.** They stayed in the inbox without label and fields. The set-up now offers to use them, and on the overview Docuvate suggests a kind for every document in the inbox that fits a schema from the marketplace. All of them are confirmed together, and single ones can be left out. The offer for new kinds of documents also shows up when the database user is no superuser; until now it stayed empty there.
- **An accepted value stays in its field.** Accepting or confirming a value could show „fehlt“ right after, when the document already had a field with a similar meaning under another name, for example a second invoice number or sender. Docuvate now keeps every field on its own. Values lost this way have to be entered once more.
- Moving a line of a table by hand now moves the words into the right cells; cells edited by hand stay as they are.
- Undoing the marking of a field gives back the value it had before.
- **The search puts the document first that contains what was typed**, for example an invoice number, ahead of documents that share only a part of it. It also finds every page of the menu, and actions by other common words („Hochladen“, „Export“).
- The bar below a document stays on one line at every width, and its buttons and those above the document stay reachable on small windows and phones ([usability audit](./docs/usability-audit.md)).
- **Amounts keep the currency the document states.** An amount read next to the name of its field („Gesamtbetrag: 348,67 €“) lost it, so lists and sums showed a bare number. Documents read before need a new analysis.
- Creating an access for a scanner (SFTP) shows its password again, and existing accesses are listed.
- **Long PDFs with a text layer are read completely.** After about 2,500 words the text of all further pages was missing, without a notice. Documents analysed before need a new analysis.
- **Long scans are read to the end.** The API stopped waiting for the text recognition after five minutes and the document failed, although the worker may take up to 15 minutes.
- Automations now look at every document, not only the newest 500 that have not been handled yet.
- Deleting a document removes every version of its files when the storage bucket keeps versions.
- An automatic guess for vendor, date or amount no longer displaces the value a schema field already has.

### Changed

- **A repeated Paperless-ngx import leaves documents alone that are already in Docuvate.** It used to replace the stored file and overwrite title, labels, folder, notes and field values, even confirmed ones, when the document had changed in Paperless-ngx.
- **Document chat is not part of Community Edition.** It was removed from the CE code base (#70) and belongs to Docuvate Enterprise and Cloud, which are not yet generally available. This also covers the `localChatModel` flag and the `chat-local` Compose profile mentioned under 0.1.0-beta. README, website, comparison pages, and documentation now say so.

## [0.1.0-beta] — 2026-10-14

Community Edition beta focused on CPU-friendly ML productization and operator documentation.

### Added

- **Per-tenant ML feature flags** with installation-wide `DOCUVATE_FEATURE_*` defaults and admin overrides: `exactAnswers`, `answerAbstention`, `smartDuplicates`, `learnedValueTypes` (default **on** when env unset), `layoutKeyValueRoles` (default **off**, experimental), and `localChatModel`.
- **Structured fact index and chat router** when `exactAnswers` is enabled; optional **`answerAbstention`** match gate to refuse low-confidence fact answers instead of falling through to retrieval.
- **Smart duplicate hints** (`smartDuplicates`): template-subtracted scoring alongside content-hash matching (hints only, no auto-delete).
- **Learned value types** for field extraction (`learnedValueTypes`).
- **Optional layout key/value role head** (`layoutKeyValueRoles`, experimental).
- **Central document encoder:** `intfloat/multilingual-e5-small` as **ONNX int8 on CPU**, with **automatic per-tenant background re-index** after an embedding revision change (`GET /v1/settings/encoder-reindex`).
- **Optional Docker Compose `chat-local` profile:** Ollama with **`qwen2.5:1.5b`**; default stack runs **without Ollama** (~6 GiB host RAM guidance).
- **User documentation:** [ML feature flags](./docs/ml-feature-flags.md) (English) and [ML-Feature-Flags (DE)](./docs/ml-feature-flags.de.md); updated [Self-hosting](./docs/self-hosting.md) and README quickstart RAM profiles.
- **Third-party model manifest** and license notices for shipped ML artifacts (`THIRD_PARTY_MODELS.md`, `THIRD_PARTY_NOTICES.md`).

### Changed

- **Licensing:** Docuvate Community Edition is **source-available** under the
  [Sustainable Use License 1.0](./LICENSE) (fair-code model). Enterprise and Cloud are
  separate commercial products that build on CE (not shipped in this repository). Official
  SDKs (`@docuvate/sdk`, `docuvate` on Flutter) are **MIT**.
