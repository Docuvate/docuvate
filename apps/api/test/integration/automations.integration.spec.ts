// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { randomUUID } from 'node:crypto';

import { EMPTY_AUTOMATION } from '@docuvate/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PgAgentRepository } from '../../src/modules/automations/infrastructure/pg-agent.repository.js';
import { PgAutomationRepository } from '../../src/modules/automations/infrastructure/pg-automation.repository.js';
import { PgDocumentFactsRepository } from '../../src/modules/extraction-schemas/infrastructure/pg-document-facts.repository.js';
import { PersonalAccessTokenRepository } from '../../src/shared/infrastructure/auth/personal-access-tokens.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';
import {
  deleteSyntheticUser,
  insertSyntheticUser,
  newIsolationUserId,
} from './pg-test-isolation.js';

describe('automations and agents (Postgres)', () => {
  const pool = getIntegrationPool();
  const automations = new PgAutomationRepository(pool);
  const agents = new PgAgentRepository(pool);
  const tokens = new PersonalAccessTokenRepository(pool);
  const facts = new PgDocumentFactsRepository(pool);
  const userA = newIsolationUserId();
  const userB = newIsolationUserId();
  const [inFolder, inChild, elsewhere, foreign] = [1, 2, 3, 4].map(() => randomUUID());
  const [folder, child] = [randomUUID(), randomUUID()];

  const addDocument = (id: string, owner: string, folderId: string | null) =>
    pool.query(
      `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status, folder_id)
       VALUES ($1::uuid, $2, 'a.pdf', 'A', 'application/pdf', ($1::uuid)::text, 'ready', $3)`,
      [id, owner, folderId]
    );

  beforeAll(async () => {
    await insertSyntheticUser(pool, { id: userA, name: userA, email: `${userA}@example.test` });
    await insertSyntheticUser(pool, { id: userB, name: userB, email: `${userB}@example.test` });
    await pool.query(
      `INSERT INTO folders (id, user_id, name, parent_id)
       VALUES ($1, $3, 'Wohnung', NULL), ($2, $3, 'Strom', $1)`,
      [folder, child, userA]
    );
    await addDocument(inFolder, userA, folder);
    await addDocument(inChild, userA, child);
    await addDocument(elsewhere, userA, null);
    await addDocument(foreign, userB, null);
  });

  afterAll(async () => {
    await pool.query('DELETE FROM automations WHERE user_id = ANY($1)', [[userA, userB]]);
    await deleteSyntheticUser(pool, userA);
    await deleteSyntheticUser(pool, userB);
    await closeIntegrationPool();
  });

  it('handles each document once and keeps owners apart', async () => {
    const id = await automations.create({
      userId: userA,
      createdBy: userA,
      name: 'Test',
      icon: 'workflow',
      definition: EMPTY_AUTOMATION,
    });
    expect((await facts.unhandled(userA, [id], 10)).map((d) => d.id).sort()).toEqual(
      [inFolder, inChild, elsewhere].sort()
    );
    const run = await automations.claim(id, inFolder);
    expect(run).not.toBeNull();
    expect(await automations.claim(id, inFolder)).toBeNull();
    expect((await facts.unhandled(userA, [id], 10)).map((d) => d.id)).not.toContain(inFolder);

    // Page by page, so documents beyond the first page get their turn, too.
    const [first] = await facts.unhandled(userA, [id], 1);
    const rest = await facts.unhandled(userA, [id], 10, first.id);
    expect([first, ...rest].map((d) => d.id).sort()).toEqual([inChild, elsewhere].sort());

    await automations.finish(run ?? '', 'waiting', ['Gefragt']);
    expect(await automations.find(userB, id)).toBeNull();
    expect(await automations.runs(userB, { runId: run ?? '' })).toEqual([]);
    expect(await automations.delete(userB, id)).toBe(false);
    // Two answers at the same time: only one counts.
    const taken = await Promise.all([automations.take(run ?? ''), automations.take(run ?? '')]);
    expect(taken.filter(Boolean)).toHaveLength(1);
  });

  it('remembers the template of a copy', async () => {
    const id = await automations.create({
      userId: userA,
      createdBy: userA,
      name: 'Kopie',
      icon: 'bell',
      definition: EMPTY_AUTOMATION,
      catalog: { id: 'due', version: 1 },
    });
    await automations.update(userA, id, { name: 'Meine' });
    expect((await automations.find(userA, id))?.catalog).toEqual({ id: 'due', version: 1 });
    await automations.update(userA, id, { catalog: { id: 'due', version: 2 } });
    expect((await automations.find(userA, id))?.catalog).toEqual({ id: 'due', version: 2 });
  });

  it('limits an agent to its folder, and to nothing once the folder is gone', async () => {
    const { record, token } = await tokens.create(userA, {
      name: 'Agent',
      scope: 'read',
      expiresAt: null,
    });
    const id = await agents.create(userA, 'Agent', record.id);
    expect((await tokens.resolve(token))?.isAgent).toBe(true);
    expect((await tokens.list(userA)).map((t) => t.id)).not.toContain(record.id);

    const all = [inFolder, inChild, elsewhere, foreign];
    const agent = await agents.find(userA, id);
    if (!agent) throw new Error('agent missing');
    expect(await agents.visible(agent, all)).toEqual(new Set([inFolder, inChild, elsewhere]));

    await agents.update({ ...agent, scope: 'folder', folderId: folder });
    const limited = await agents.find(userA, id);
    if (!limited) throw new Error('agent missing');
    expect(await agents.visible(limited, all)).toEqual(new Set([inFolder, inChild]));

    await pool.query('UPDATE documents SET folder_id = NULL WHERE user_id = $1', [userA]);
    await pool.query('DELETE FROM folders WHERE user_id = $1', [userA]);
    const orphan = await agents.find(userA, id);
    if (!orphan) throw new Error('agent missing');
    expect(orphan).toMatchObject({ scope: 'folder', folderId: null });
    expect(await agents.visible(orphan, all)).toEqual(new Set());

    const job = await agents.addJob({
      agentId: id,
      documentId: elsewhere,
      automationId: null,
      order: 'Prüfen',
    });
    expect(await agents.jobs(userB, { jobId: job })).toEqual([]);
    expect(await agents.advance(job, 'open', 'review', 'Fertig')).toBe(true);
    expect(await agents.advance(job, 'open', 'done')).toBe(false);

    // Removing the key removes the agent, and the key stops working.
    await tokens.remove(record.id);
    expect(await agents.find(userA, id)).toBeNull();
    expect(await tokens.resolve(token)).toBeNull();
  });
});
