// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* The pages of the administration, for this app and for one of its own (administration.js). */
import { html } from '../../lib/html.js';
import { useApp } from '../../state/context.js';
import { MarketReview } from '../marketplace.js';
import { AuditLog, Members } from './admin.js';
import { MlPipelineAdmin } from './mlPipeline.js';

/** `[id, label, icon]`; the id is the last part of the address. */
export const ADMIN_PAGES = [
  ['users', 'Benutzer der Instanz', 'users'],
  ['marketplace-review', 'Marktplatz-Einreichungen', 'store'],
  ['audit', 'Protokoll', 'scroll-text'],
  ['ml-pipeline', 'ML-Pipeline', 'cpu'],
];

/** `users`: the accounts from `GET /admin/users`, `reload` asks for them again. */
export function AdminPage({ id, users, reload }) {
  const { A } = useApp();
  if (id === 'users') return html`<${Members} users=${users} reload=${reload} />`;
  if (id === 'marketplace-review') return html`<${MarketReview} />`;
  if (id === 'audit') return html`<${AuditLog} users=${users} />`;
  if (id === 'ml-pipeline') return html`<${MlPipelineAdmin} toast=${A.toast} />`;
  return null;
}
