// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import {
  aspectForPrimary,
  commandForPrimary,
  contextToolsFor,
  primaryForAspect,
  STRUCTURING_PRIMARIES,
} from './structuringRibbon';

describe('structuring ribbon contract', () => {
  it('maps every aspect onto one primary and back', () => {
    expect(primaryForAspect('text')).toBe('text');
    expect(primaryForAspect('image')).toBe('image');
    expect(primaryForAspect('table')).toBe('table');
    expect(primaryForAspect('layout')).toBe('layout');
    expect(primaryForAspect('fields')).toBe('fields');
    for (const primary of STRUCTURING_PRIMARIES) {
      expect(primaryForAspect(aspectForPrimary(primary))).toBe(primary);
    }
  });

  it('opens text as a text stage with correction tools, not a scroll', () => {
    expect(commandForPrimary('text')).toEqual({
      primary: 'text',
      stage: 'text',
      context: 'text',
      layoutTab: null,
      inspector: null,
    });
  });

  it('opens layout as the page with region tools; side panel stays closed until chosen', () => {
    expect(commandForPrimary('layout')).toEqual({
      primary: 'layout',
      stage: 'page',
      context: 'layout',
      layoutTab: null,
      inspector: null,
    });
  });

  it('opens table as the page with table context and tables side tab', () => {
    expect(commandForPrimary('table')).toEqual({
      primary: 'table',
      stage: 'page',
      context: 'table',
      layoutTab: 'tables',
      inspector: null,
    });
  });

  it('keeps fields on the page and hides the third row; image has no stub tools', () => {
    expect(commandForPrimary('fields').context).toBeNull();
    expect(commandForPrimary('fields').inspector).toBe('fields');
    expect(contextToolsFor('fields', { textDirty: true, hasOverlays: true })).toEqual([]);
    expect(contextToolsFor(null, { textDirty: true, hasOverlays: true })).toEqual([]);
    expect(contextToolsFor('image', { textDirty: false, hasOverlays: true })).toEqual([]);
  });

  it('disables save when the text is clean and omits overlay when the page has no regions', () => {
    const text = contextToolsFor('text', { textDirty: false, hasOverlays: false });
    expect(text.find((tool) => tool.id === 'edit-text')).toEqual({
      id: 'edit-text',
      enabled: true,
      reason: null,
    });
    expect(text.find((tool) => tool.id === 'save-text')).toEqual({
      id: 'save-text',
      enabled: false,
      reason: 'clean',
    });
    const dirty = contextToolsFor('text', { textDirty: true, hasOverlays: false });
    expect(dirty.find((tool) => tool.id === 'save-text')?.enabled).toBe(true);

    const layout = contextToolsFor('layout', { textDirty: false, hasOverlays: false });
    expect(layout.map((tool) => tool.id)).toEqual(['pointer', 'text-select', 'region']);
    const withRegions = contextToolsFor('layout', { textDirty: false, hasOverlays: true });
    expect(withRegions.find((tool) => tool.id === 'overlay')?.enabled).toBe(true);
    expect(contextToolsFor('table', { textDirty: false, hasOverlays: false })).toEqual([]);
  });
});
