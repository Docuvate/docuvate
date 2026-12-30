// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

/**
 * Leaves out documents that another one replaces as a duplicate. `alias` is the documents table of the
 * query. The replacing document has to be readable too: with row-level security it may not be, and
 * then this one is the only one the person has.
 */
export const currentVersionSql = (alias: string): string => `NOT EXISTS (
  SELECT 1 FROM document_stack_members version_member
  JOIN document_stack_members primary_member
    ON primary_member.stack_id = version_member.stack_id AND primary_member.role = 'primary'
  WHERE version_member.document_id = ${alias}.id AND version_member.role = 'version'
)`;
