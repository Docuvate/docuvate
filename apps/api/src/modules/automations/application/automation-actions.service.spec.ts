// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* eslint-disable @typescript-eslint/consistent-type-assertions -- partial doubles */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const send = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock('../../auth/infrastructure/mail/transactional-mailer.js', () => ({
  createTransactionalMailer: () => ({ configured: true, send }),
}));

import { AutomationActionsService } from './automation-actions.service.js';

describe('AutomationActionsService mail', () => {
  beforeEach(() => {
    send.mockClear();
  });

  function mailWhenCreatorReads(tenantId: string | null): Promise<string> {
    const unused = {} as never;
    const service = new AutomationActionsService(
      { emailOf: () => Promise.resolve('person@example.com') } as never,
      unused,
      unused,
      unused,
      unused,
      unused,
      unused,
      unused,
      unused,
      unused,
      unused,
      { tenantOf: () => Promise.resolve(tenantId) } as never,
      unused
    );
    return service.run({ id: 'mail' } as never, {
      automation: { userId: 'workspace-1', createdBy: 'person-1', name: 'Rechnungen' } as never,
      definition: {} as never,
      document: { id: 'doc-1', title: 'Rechnung 7' } as never,
      refs: {} as never,
    });
  }

  it('goes to the person who made the automation', async () => {
    await mailWhenCreatorReads('workspace-1');
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ to: 'person@example.com' }));
  });

  it.each([
    ['works in another workspace', 'person-1'],
    ['is suspended', null],
  ])('sends nothing when that person %s', async (_why, tenantId) => {
    await expect(mailWhenCreatorReads(tenantId)).rejects.toThrow('E-Mail ist nicht möglich');
    expect(send).not.toHaveBeenCalled();
  });
});
