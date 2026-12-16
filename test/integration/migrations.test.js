import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openDatabase } from '../../src/db/database.js';
import { runMigrations } from '../../src/db/migrate.js';

test('priority migration creates the constrained schema and is safe to rerun', (context) => {
  const database = openDatabase(':memory:');
  context.after(() => database.close());

  runMigrations(database);
  runMigrations(database);

  const columns = database.prepare('PRAGMA table_info(tasks)').all();
  assert.deepEqual(
    columns.map((column) => column.name),
    ['id', 'title', 'description', 'created_at', 'updated_at', 'priority'],
  );

  const priorityColumn = columns.find((column) => column.name === 'priority');
  assert.equal(priorityColumn.notnull, 1);
  assert.equal(priorityColumn.dflt_value, "'Low'");

  const tableSql = database
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'tasks'")
    .get().sql;
  assert.match(tableSql, /CHECK\s*\(priority IN \('Low', 'Medium', 'High'\)\)/);

  const migrations = database.prepare('SELECT name FROM schema_migrations ORDER BY name').all();
  assert.deepEqual(
    migrations.map((migration) => migration.name),
    ['001_create_tasks.sql', '002_add_task_priority.sql'],
  );

  const insertTask = database.prepare('INSERT INTO tasks (title, priority) VALUES (?, ?)');
  for (const priority of ['Low', 'Medium', 'High']) {
    insertTask.run(`Task ${priority}`, priority);
  }

  const defaultTaskId = Number(
    database.prepare('INSERT INTO tasks (title) VALUES (?)').run('Database default').lastInsertRowid,
  );
  assert.equal(
    database.prepare('SELECT priority FROM tasks WHERE id = ?').get(defaultTaskId).priority,
    'Low',
  );

  for (const priority of [null, '', 'low', 'Urgent', 2]) {
    assert.throws(() => insertTask.run('Invalid task', priority));
    assert.throws(() =>
      database.prepare('UPDATE tasks SET priority = ? WHERE id = ?').run(priority, defaultTaskId),
    );
  }
});

test('priority migration backfills legacy tasks without changing existing data', (context) => {
  const database = openDatabase(':memory:');
  context.after(() => database.close());

  database.exec(`
    CREATE TABLE schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    INSERT INTO schema_migrations (name) VALUES ('001_create_tasks.sql');

    CREATE TABLE tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    INSERT INTO tasks (id, title, description, created_at, updated_at)
    VALUES (7, 'Existing task', 'Keep this description', '2026-01-02 03:04:05', '2026-01-03 04:05:06');
  `);

  runMigrations(database);

  const task = database.prepare('SELECT * FROM tasks WHERE id = 7').get();
  assert.deepEqual(task, {
    id: 7,
    title: 'Existing task',
    description: 'Keep this description',
    created_at: '2026-01-02 03:04:05',
    updated_at: '2026-01-03 04:05:06',
    priority: 'Low',
  });
  assert.equal(database.prepare('SELECT COUNT(*) AS count FROM tasks').get().count, 1);
});
