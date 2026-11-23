#!/bin/bash
# deploy-migrations.sh
# Runs SQL migration files against the RDS PostgreSQL database.
# Only runs migrations that have not been applied yet (tracked in schema_migrations).

set -euo pipefail

# --- Configuration (can be set via environment variables) ---
DB_HOST="${DB_HOST:-}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-shoppinglist}"
DB_USER="${DB_USER:-shoppinglist}"
DB_PASSWORD="${DB_PASSWORD:-}"
MIGRATIONS_DIR="${MIGRATIONS_DIR:-$(dirname "$0")/migrations}"

# --- Validate required inputs ---
if [[ -z "$DB_HOST" ]]; then
  echo "ERROR: DB_HOST is required (set via env var or edit script)"
  exit 1
fi

if [[ -z "$DB_PASSWORD" ]]; then
  echo "ERROR: DB_PASSWORD is required (set via env var or edit script)"
  exit 1
fi

if [[ ! -d "$MIGRATIONS_DIR" ]]; then
  echo "ERROR: Migrations directory not found: $MIGRATIONS_DIR"
  exit 1
fi

export PGPASSWORD="$DB_PASSWORD"

echo "Connecting to $DB_USER@$DB_HOST:$DB_PORT/$DB_NAME ..."

# --- Ensure schema_migrations table exists ---
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 <<'SQL' > /dev/null
CREATE TABLE IF NOT EXISTS schema_migrations (
  id SERIAL PRIMARY KEY,
  migration_name TEXT NOT NULL UNIQUE,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
SQL

echo "schema_migrations table ready."

# --- Run pending migrations in filename order ---
shopt -s nullglob
migration_files=("$MIGRATIONS_DIR"/*.sql)
shopt -u nullglob

if [[ ${#migration_files[@]} -eq 0 ]]; then
  echo "No migration files found in $MIGRATIONS_DIR"
  exit 0
fi

for file in "${migration_files[@]}"; do
  migration_name="$(basename "$file")"

  already_applied=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -A -c \
    "SELECT COUNT(*) FROM schema_migrations WHERE migration_name = '$migration_name';")

  if [[ "$already_applied" -gt 0 ]]; then
    echo "SKIP: $migration_name (already applied)"
    continue
  fi

  echo "RUN: $migration_name ..."
  psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 -f "$file" > /dev/null

  echo "OK: $migration_name applied"
done

echo "All migrations complete."
