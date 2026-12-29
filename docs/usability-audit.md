# Usability audit of the web app

Method: [usability-audit](https://github.com/artursopelnik/usability-audit-skill) (ISO 9241-110), an
expert review of the running app at 1440, 1024 and 390 px. It finds likely problems and does not
replace a test with real users. Repeat it after larger changes to a page: walk the tasks below to the
end on a desktop and a phone, and write open findings here.

Assumed visitors: office staff of a small or medium firm on a desktop, and its manager on a phone.
Tasks: file an invoice, find it again by its number, check open values, see what is due, hand data on.

## 29.12.2026

Severity: 3 major, 2 minor, 1 cosmetic. No task was impossible (4).

| Severity | Place                                | Finding                                                                                                      | State                                                              |
| -------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| 3        | Document, bar below                  | Page number, zoom and hint wrapped onto two lines and were cut off                                           | fixed                                                              |
| 3        | Document, bar below, phone           | The mascot lay on "Vergrößern"                                                                               | fixed                                                              |
| 3        | Document, head, about 820 to 1050 px | "Dokument löschen", at times also the download, outside the window                                           | fixed                                                              |
| 3        | Search                               | The number of an invoice listed another invoice first                                                        | fixed                                                              |
| 3        | Search                               | "Konnektoren", "Labels", "Schemas", "Marktplatz", "Hochladen", "Export" had no hits                          | fixed                                                              |
| 2        | Search                               | Values read without a schema had English names ("Date")                                                      | fixed                                                              |
| 2        | Document, phone                      | The note on the running analysis took five narrow lines                                                      | fixed                                                              |
| 2        | Settings, phone                      | The open area was outside the row of areas; the path ran together ("Einstellungen Allgemein")                | fixed                                                              |
| 2        | Documents, phone                     | The link to the open tasks was only 20 px high                                                               | fixed                                                              |
| 1        | Calendar, phone                      | The menu "…" stood alone in a row                                                                            | fixed                                                              |
| 1        | Marketplace, phone                   | Category filters broke inside and used only half the width                                                   | fixed                                                              |
| 3        | Ribbon, phone                        | Tabs overlap, the band is cut off without a sign that it scrolls                                             | fixed                                                              |
| 3        | Document                             | Too much at once: every text block framed, an outline of all of them, each suggestion with two large buttons | fixed                                                              |
| 2        | Labels                               | The description is cut off in its field                                                                      | open here, fixed in PR 242                                         |
| 2        | Data and overview                    | Amounts lose their currency when the text states it ("348,67 €" becomes "348,67")                            | fixed for schema fields; documents read before need a new analysis |

What works well: clear empty pages with a next step, errors that say how to go on (damaged PDF, unknown
address), the same words in menu, page and help.

Only a test with users can answer: whether "Struktur" is understood as the place for schemas, labels
and connectors, and whether "Veröffentlichen" is understood as fixing a version.
