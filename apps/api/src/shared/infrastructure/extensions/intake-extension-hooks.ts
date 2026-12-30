// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Injectable } from '@nestjs/common';

/** A document about to be added. */
export interface DocumentIntake {
  userId: string;
  /** Brought by a connected source (mailbox, scanner, server, import), not added by hand. */
  connected: boolean;
}

export interface IntakeExtension {
  /** Error key while connected sources of this scope have to wait, otherwise null. */
  paused(userId: string): Promise<string | null>;
  /**
   * Runs before a document is stored; throw an `HttpException` whose message is an error key to
   * refuse it. The function it returns runs when storing fails afterwards.
   */
  reserve(intake: DocumentIntake): Promise<() => Promise<void>>;
}

/** Ends an import that has to wait; `message` is the error key. */
export class IntakePausedError extends Error {}

/**
 * Seam for extensions (see docs/extensions.md). A source that has to wait keeps its connection, its
 * position and its files, and goes on by itself. Without an extension nothing waits.
 */
@Injectable()
export class IntakeExtensionHooks {
  private readonly extensions: IntakeExtension[] = [];

  register(extension: IntakeExtension): void {
    this.extensions.push(extension);
  }

  async paused(userId: string): Promise<string | null> {
    for (const extension of this.extensions) {
      const reason = await extension.paused(userId);
      if (reason) return reason;
    }
    return null;
  }

  async assertNotPaused(userId: string): Promise<void> {
    const reason = await this.paused(userId);
    if (reason) throw new IntakePausedError(reason);
  }

  /** Stores a document with `store`, unless an extension refuses it. */
  async take<T>(intake: DocumentIntake, store: () => Promise<T>): Promise<T> {
    const releases: (() => Promise<void>)[] = [];
    try {
      for (const extension of this.extensions) releases.push(await extension.reserve(intake));
      return await store();
    } catch (error: unknown) {
      for (const release of releases) await release();
      throw error;
    }
  }
}
