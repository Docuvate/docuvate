// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { defer, firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';

import {
  currentTenant,
  observeInTenant,
  runWithTenant,
  tenantOfRequest,
} from './tenant-context.js';

describe('tenant context', () => {
  it('is scoped to the callback, including awaited work', async () => {
    const seen = await runWithTenant('tenant-a', async () => {
      await new Promise((r) => setTimeout(r, 1));
      return currentTenant();
    });
    expect(seen).toBe('tenant-a');
    expect(currentTenant()).toBeUndefined();
  });

  it('runs an observable handler inside the tenant', async () => {
    const out = await firstValueFrom(
      observeInTenant('tenant-b', () => defer(() => of(currentTenant())))
    );
    expect(out).toBe('tenant-b');
  });

  it('reads the tenant only from an authenticated request', () => {
    expect(tenantOfRequest({ authSubject: { tenantId: 't1' } })).toBe('t1');
    expect(tenantOfRequest({})).toBeUndefined();
  });
});
