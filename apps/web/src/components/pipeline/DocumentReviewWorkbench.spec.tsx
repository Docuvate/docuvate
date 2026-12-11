// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/** @vitest-environment jsdom */
import type { DocumentDto } from '@docuvate/contracts';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '../../i18n';
import { DocumentReviewWorkbench } from './DocumentReviewWorkbench';

const doc = {
  id: 'd1',
  title: 'Rechnung',
  filename: 'r.pdf',
  status: 'ready',
  tags: [],
  tagSuggestions: [],
  extractedFields: [],
} as unknown as DocumentDto;

function renderWorkbench(onSaveValue = vi.fn(), onCorrectPosition = vi.fn()) {
  render(
    <MemoryRouter>
      <DocumentReviewWorkbench
        doc={doc}
        fields={[{ key: 'datum', value: '01.01.2026', confidence: 0.6 }]}
        suggestions={[]}
        fieldLabelForKey={(key) => (key === 'iban' ? 'IBAN' : 'Datum')}
        fieldTargets={[
          { key: 'datum', label: 'Datum' },
          { key: 'iban', label: 'IBAN' },
        ]}
        saving={false}
        nextDocumentId={null}
        onConfirm={vi.fn()}
        onConfirmMany={vi.fn()}
        onSaveValue={onSaveValue}
        onAcceptSuggestion={vi.fn()}
        onRejectSuggestion={vi.fn()}
        onReassign={vi.fn()}
        onLocate={vi.fn()}
        onCorrectPosition={onCorrectPosition}
        onLabelsUpdated={vi.fn()}
        onOpenAspect={vi.fn()}
      />
    </MemoryRouter>
  );
  return { onSaveValue, onCorrectPosition };
}

beforeEach(async () => {
  await i18n.changeLanguage('de');
});

afterEach(() => {
  cleanup();
});

describe('DocumentReviewWorkbench missing fields', () => {
  it('lists expected fields without a value and saves a typed value', () => {
    const { onSaveValue } = renderWorkbench();
    const missing = screen.getByTestId('review-workbench-missing');
    expect(within(missing).getByText('1 Feld fehlt')).toBeTruthy();
    expect(within(missing).queryByText('Datum')).toBeNull();
    fireEvent.click(within(missing).getByRole('button', { name: 'Wert für IBAN eingeben' }));
    const input = within(missing).getByRole('textbox', { name: 'Neuer Wert für IBAN' });
    fireEvent.change(input, { target: { value: 'DE02 1203 0000 0000 2020 51' } });
    fireEvent.click(within(missing).getByRole('button', { name: 'Speichern' }));
    expect(onSaveValue).toHaveBeenCalledWith('iban', 'DE02 1203 0000 0000 2020 51');
  });

  it('starts marking a missing field in the document', () => {
    const { onCorrectPosition } = renderWorkbench();
    fireEvent.click(screen.getByRole('button', { name: 'IBAN im Dokument markieren' }));
    expect(onCorrectPosition).toHaveBeenCalledWith('iban');
  });
});
