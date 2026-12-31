// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it, vi } from 'vitest';

import { stubPgPool } from '../../../shared/infrastructure/database/pg-pool.spec-util.js';
import { ACCOUNT_QUERIES, WORKSPACE_QUERIES } from '../domain/export-queries.js';
import { ExportOwnDataUseCase } from './export-own-data.use-case.js';

const unused = () => Promise.reject(new Error('no file is read here'));
const unusedStorage = { putObject: unused, getObject: unused, deleteObject: unused };

const exported = async (workspaceId: string | null) => {
  const query = vi.fn().mockResolvedValue({ rows: [] });
  await new ExportOwnDataUseCase(stubPgPool({ query }), unusedStorage).execute(
    'person',
    workspaceId
  );
  return (sql: string): unknown => query.mock.calls.find(([text]) => text === sql)?.[1];
};

describe('export of the own data', () => {
  it('takes the login from the person and the documents from the workspace they own', async () => {
    const idFor = await exported('workspace');
    expect(idFor(ACCOUNT_QUERIES.konto)).toEqual(['person']);
    expect(idFor(WORKSPACE_QUERIES.dokumente)).toEqual(['workspace']);
  });

  it("leaves out the documents of someone else's workspace", async () => {
    const idFor = await exported(null);
    expect(idFor(ACCOUNT_QUERIES.konto)).toEqual(['person']);
    expect(idFor(WORKSPACE_QUERIES.dokumente)).toBeUndefined();
  });
});
