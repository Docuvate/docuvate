// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { AuthGuard, type AuthSession, PG_POOL, Public, Session } from '@docuvate/api/extension';
import { Controller, Get, Inject, Module, UseGuards } from '@nestjs/common';

/** The part of the core's pg pool this extension uses. */
interface SqlPool {
  query(sql: string, params?: unknown[]): Promise<{ rows: { count?: number }[] }>;
}

@Controller('extension-sample')
@UseGuards(AuthGuard)
export class SampleExtensionController {
  constructor(@Inject(PG_POOL) private readonly pool: SqlPool) {}

  @Public()
  @Get('ping')
  ping(): { extension: string } {
    return { extension: 'sample' };
  }

  @Get('notes/count')
  async countNotes(@Session() session: AuthSession): Promise<{ userId: string; count: number }> {
    const result = await this.pool.query(
      'SELECT count(*)::int AS count FROM extension_sample_notes WHERE user_id = $1',
      [session.user.id]
    );
    return { userId: session.user.id, count: result.rows[0]?.count ?? 0 };
  }
}

@Module({ controllers: [SampleExtensionController] })
export class SampleExtensionModule {}
