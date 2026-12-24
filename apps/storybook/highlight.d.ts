// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
export type Language = 'dart' | 'json' | 'shell' | 'template' | 'typescript' | 'yaml';

export function highlight(code: string, language: Language): Promise<[string, string][][]>;
