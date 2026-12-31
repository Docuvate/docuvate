// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Shared by the views on documents: the view switch, the menu of a document, the value as text. */
import { Seg } from '../components/kit.js';
import { BASE, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { useApp } from '../state/context.js';
import { isBusy, isRead, mayEdit } from '../state/model.js';

export const DOCS_CRUMB = { t: 'Dokumente', href: BASE + 'documents' };

/** The chosen folder stays when switching between list and columns; the choice is kept for next time. */
export const Views = ({ on, folder }) => {
  const { A } = useApp();
  const to = {
    list: folder ? 'documents/folder/' + folder : 'documents',
    folders: folder ? 'folders/' + folder : 'folders',
    data: 'data',
    deadlines: 'deadlines',
  };
  return html`<span data-tour="views"
    ><${Seg}
      label="Ansicht"
      value=${on}
      set=${(v) => {
        A.keepView({ documentsView: v });
        nav(to[v]);
      }}
      items=${[
        ['list', 'Liste'],
        ['folders', 'Ordner'],
        ['data', 'Daten'],
        ['deadlines', 'Kalender'],
      ]}
  /></span>`;
};

export const docIcon = (d) =>
  isBusy(d) ? 'loader' : d.state === 'failed' ? 'file-x' : 'file-text';

export function docMenu(d, S, A, then) {
  return [
    { t: 'Öffnen', icon: 'file-text', run: () => nav('doc/' + d.id) },
    ...editItems(d, S, A, then),
  ];
}

function editItems(d, S, A, then) {
  const open = S.open.some(
    (t) => t.doc?.id === d.id && !['automation', 'agent', 'extension'].includes(t.kind)
  );
  return [
    mayEdit(S, d, 'documents.publish') &&
      isRead(d) &&
      d.schema && {
        t: 'Veröffentlichen',
        icon: 'send',
        off: open ? 'Zuerst die Aufgaben erledigen' : '',
        run: () => A.publish(d.id),
      },
    mayEdit(S, d) && {
      t: 'Neu lesen',
      icon: 'refresh-cw',
      off: isBusy(d) ? 'Wird gerade gelesen' : '',
      run: () => A.retry(d.id),
    },
    mayEdit(S, d, 'documents.delete') && {
      t: 'Löschen …',
      icon: 'trash-2',
      red: true,
      run: () => A.askDeleteDocs([d.id], then),
    },
  ];
}
