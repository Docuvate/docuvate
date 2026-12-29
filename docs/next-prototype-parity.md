# Docuvate Next: prototype parity

Target: the "Docuvate Next" prototype (claude.ai artifact YZaw7QA887W4aP2pYy4jpT), implemented 1:1 as a
working MVP. This file is the continuation state: update it with every increment.

Status: VERIFIED (live, browser-checked) · PARTIAL · MISSING. Decisions by Thomas (15.12.2026):
the editor overlays structure on the original until recognition is reliable; ribbon commands are
chosen for "as much structure per minute as possible".

| Screen | Status | Done | Open (prototype) |
|---|---|---|---|
| Shell (sidebar, topbar, ribbon) | VERIFIED | logo, palette, nav groups, ribbon rows, title row | workspace switcher (needs multi-tenancy) |
| Übersicht | VERIFIED | open decisions, stats, processing, recent | — |
| Eingang | VERIFIED | decision rows, filters | — |
| Dokumente | PARTIAL | edge-to-edge panes, stage tabs, one command row, title min width | columns Absender, Schema, Betrag, Seiten (needs schema values in list API) |
| Dokument-Editor | PARTIAL | title row above tabs, flush panes, status bar, compact outline, inspector shows "Dokument" on Start and for documents without open work | (tabs Seite, Text and Bilder were dropped on purpose: their commands are in Start and Struktur); nav pane Seiten/Gliederung/Felder grouped by object type; inspector per selected object (field/table/cell/block); status bar page nav + Ganze Seite/Seitenbreite; Verlauf (undo/redo) group |
| Prüfen | PARTIAL | queue, workbench rows, keyboard | prototype layout (queue left, document, decision panel) |
| Duplikate | PARTIAL | groups, archive/dismiss | side-by-side compare as in prototype |
| Datenansichten | PARTIAL | schema views, layers, publish, CSV, currency totals | grouping/aggregation UI as in prototype, revision compare |
| Schemas | PARTIAL | list, editor, templates incl. Währung | schema test run on selected documents, per-field quality from confirmed values |
| Labels | PARTIAL | list, suggestions | zero-shot suggestions without examples (ML) |
| Connectoren | PARTIAL | existing connector settings | split "Meine Verbindungen" vs "Katalog" |
| Einstellungen | PARTIAL | tabs | left nav + scope badges (Arbeitsbereich/Persönlich) |
| Automationen | MISSING | — | needs a rules backend; no placeholder UI |

ML (CPU), see project note "docuvate-ml-schema-fields": schema-field ranker live (n-gram encoder;
e5 measured worse). Open: zero-shot labels, DOCX structure without PDF raster,
multi-page TIFF check, heading detection for the outline, borderless tables, RTL.
