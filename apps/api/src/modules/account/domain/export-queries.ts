// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/*
 * What a data export contains, one JSON list per entry. Columns are named one by one where a table
 * holds secrets: password hashes, tokens and stored credentials never leave the database.
 */
const rows = (select: string): string => `SELECT to_jsonb(t) AS row FROM (${select}) t`;

export const ACCOUNT_QUERIES = {
  konto: rows(
    `SELECT id, name, email, "emailVerified", "createdAt", "updatedAt" FROM "user" WHERE id = $1`
  ),
  anmeldearten: rows(`SELECT "providerId", "createdAt" FROM account WHERE "userId" = $1`),
  sitzungen: rows(
    `SELECT "createdAt", "updatedAt", "expiresAt", "ipAddress", "userAgent"
       FROM session WHERE "userId" = $1`
  ),
  passkeys: rows(`SELECT name, "deviceType", "createdAt" FROM passkey WHERE "userId" = $1`),
  wiederherstellungscodes: rows(`SELECT created_at FROM recovery_codes WHERE user_id = $1`),
  zugriffsschluessel: rows(
    `SELECT name, scope, created_at, expires_at, last_used_at, revoked_at
       FROM personal_access_tokens WHERE user_id = $1`
  ),
  protokoll: rows(
    `SELECT occurred_at, action, target_type, target_id, outcome, client_address
       FROM audit_events WHERE actor_id = $1 ORDER BY occurred_at`
  ),
  einstellungen: `SELECT to_jsonb(p) - 'document_chat_cloud_api_key_encrypted' AS row
       FROM user_preferences p WHERE user_id = $1`,
};

export const WORKSPACE_QUERIES = {
  dokumente: rows(
    `SELECT id, filename, title, mime_type, status, document_date, notes, folder_id,
            ingest_source, extracted_text, created_at, updated_at
       FROM documents WHERE user_id = $1 ORDER BY created_at`
  ),
  feldwerte: rows(
    `SELECT v.* FROM document_field_values v
       JOIN documents d ON d.id = v.document_id WHERE d.user_id = $1`
  ),
  labels: rows(`SELECT id, name, color, description FROM tags WHERE user_id = $1`),
  dokumentLabels: rows(
    `SELECT dt.document_id, dt.tag_id FROM document_tags dt
       JOIN documents d ON d.id = dt.document_id WHERE d.user_id = $1`
  ),
  ordner: rows(`SELECT id, name, parent_id FROM folders WHERE user_id = $1`),
  schemas: rows(
    `SELECT id, name, description, draft, created_at FROM extraction_schemas WHERE tenant_id = $1`
  ),
  automationen: rows(
    `SELECT name, enabled, definition, created_at FROM automations WHERE user_id = $1`
  ),
  konnektoren: rows(
    `SELECT plugin_id, display_name, enabled, created_at
       FROM connector_installations WHERE user_id = $1`
  ),
  chats: rows(
    `SELECT c.id, c.title, c.created_at,
            (SELECT jsonb_agg(jsonb_build_object('role', m.role, 'content', m.content,
                                                 'createdAt', m.created_at) ORDER BY m.created_at)
               FROM chat_messages m WHERE m.thread_id = c.id) AS messages
       FROM chat_threads c WHERE c.user_id = $1`
  ),
};
