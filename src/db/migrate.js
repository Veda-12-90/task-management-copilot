import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const migrationsDirectory = fileURLToPath(new URL('./migrations/', import.meta.url));

export function runMigrations(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const migrationNames = readdirSync(migrationsDirectory)
    .filter((name) => /^\d+_[a-z0-9_]+\.sql$/.test(name))
    .sort();
  const appliedMigrations = new Set(
    database.prepare('SELECT name FROM schema_migrations').all().map((row) => row.name),
  );

  for (const name of migrationNames) {
    if (appliedMigrations.has(name)) {
      continue;
    }

    const sql = readFileSync(path.join(migrationsDirectory, name), 'utf8');
    const applyMigration = database.transaction(() => {
      database.exec(sql);
      database.prepare('INSERT INTO schema_migrations (name) VALUES (?)').run(name);
    });

    applyMigration();
  }
}
