// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Extension tables may reference core tables; core tables never reference extension tables. */
export class SampleNotes20261210120000 implements MigrationInterface {
  name = 'SampleNotes20261210120000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE extension_sample_notes (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id text NOT NULL REFERENCES public."user"(id) ON DELETE CASCADE,
        body text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      'CREATE INDEX extension_sample_notes_user_id_idx ON extension_sample_notes (user_id)'
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    // Drops only sample notes, which exist for the CI check.
    await queryRunner.query('DROP TABLE extension_sample_notes');
  }
}
