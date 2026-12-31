-- One-time codes that sign a person in when the password, the phone or the passkey is gone.
-- Only a keyed hash is stored; using a code deletes its row.
CREATE TABLE recovery_codes (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  code_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, code_hash)
);
