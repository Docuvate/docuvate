// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import React from 'react';

import { reportError } from '../error-reporting.js';
import { BASE, html } from '../lib/html.js';
import { Btn } from './kit.js';

/* A render error must not leave a blank page: report it, keep the user's place, offer a reload. */
export class CrashBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error) {
    reportError(error);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return html`<div class="empty" style=${{ marginTop: '18vh' }}>
      <h3>Hier ist etwas schiefgelaufen</h3>
      <p>Der Fehler wurde gemeldet. Ihre gespeicherten Daten sind nicht betroffen.</p>
      <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)', justifyContent: 'center' }}>
        <${Btn} kind="primary" onClick=${() => location.reload()}>Neu laden</${Btn}><a class="btn" href=${BASE}>Zur Startseite</a>
      </div>
    </div>`;
  }
}
