/**
 * Database schema. Every statement runs on each new connection, so each one
 * must be idempotent (`IF NOT EXISTS`).
 *
 * Append-only: never edit a statement once it has shipped, because it will not
 * re-run against databases that already applied it. Add future changes as new
 * statements at the end of the array.
 *
 * The enum lists are written out here rather than imported from
 * request-model.ts, so a later change to the app constants cannot silently
 * change what an old statement does.
 */
export const schemaStatements: readonly string[] = [
  // v1: request intake.
  `CREATE TABLE IF NOT EXISTS requests (
    seq bigint GENERATED ALWAYS AS IDENTITY,
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title text NOT NULL CHECK (btrim(title) <> ''),
    details text NOT NULL CHECK (btrim(details) <> ''),
    team text NOT NULL CHECK (team IN ('operations', 'finance', 'support')),
    priority text NOT NULL CHECK (priority IN ('low', 'medium', 'high')),
    status text NOT NULL CHECK (status IN ('open', 'in_progress', 'done')),
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
];
