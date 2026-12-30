// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it, vi } from 'vitest';

import { IntakeExtensionHooks, IntakePausedError } from './intake-extension-hooks.js';

describe('IntakeExtensionHooks', () => {
  const intake = { userId: 'anna', connected: false };
  const extension = (release = vi.fn(() => Promise.resolve())) => ({
    release,
    paused: (userId: string) => Promise.resolve(userId === 'anna' ? 'x.errors.wait' : null),
    reserve: vi.fn(() => Promise.resolve(release)),
  });

  it('lets everything through without an extension', async () => {
    const hooks = new IntakeExtensionHooks();
    expect(await hooks.paused('anna')).toBeNull();
    expect(await hooks.take(intake, () => Promise.resolve('stored'))).toBe('stored');
  });

  it('gives a reservation back only when storing fails', async () => {
    const hooks = new IntakeExtensionHooks();
    const one = extension();
    hooks.register(one);
    await hooks.take(intake, () => Promise.resolve());
    expect(one.reserve).toHaveBeenCalledWith(intake);
    expect(one.release).not.toHaveBeenCalled();
    await expect(hooks.take(intake, () => Promise.reject(new Error('disk')))).rejects.toThrow(
      'disk'
    );
    expect(one.release).toHaveBeenCalledTimes(1);
  });

  it('stores nothing when one of several extensions refuses, and undoes the others', async () => {
    const hooks = new IntakeExtensionHooks();
    const first = extension();
    hooks.register(first);
    hooks.register({ ...extension(), reserve: () => Promise.reject(new Error('x.errors.full')) });
    const store = vi.fn(() => Promise.resolve());
    await expect(hooks.take(intake, store)).rejects.toThrow('x.errors.full');
    expect(store).not.toHaveBeenCalled();
    expect(first.release).toHaveBeenCalledTimes(1);
  });

  it('says why connected sources wait', async () => {
    const hooks = new IntakeExtensionHooks();
    hooks.register(extension());
    await expect(hooks.assertNotPaused('anna')).rejects.toEqual(
      new IntakePausedError('x.errors.wait')
    );
    await expect(hooks.assertNotPaused('ben')).resolves.toBeUndefined();
  });
});
