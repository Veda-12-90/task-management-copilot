import { mapTaskRow } from '../models/task.js';

export function createTaskRepository(database) {
  const findStatement = database.prepare('SELECT * FROM tasks WHERE id = ?');

  return {
    create(task) {
      const result = database
        .prepare('INSERT INTO tasks (title, description, priority) VALUES (?, ?, ?)')
        .run(task.title, task.description, task.priority);

      return mapTaskRow(findStatement.get(Number(result.lastInsertRowid)));
    },

    findById(id) {
      return mapTaskRow(findStatement.get(id));
    },

    list() {
      return database
        .prepare('SELECT * FROM tasks ORDER BY id ASC')
        .all()
        .map(mapTaskRow);
    },

    update(id, changes) {
      const assignments = Object.keys(changes).map((field) => `${field} = @${field}`);
      const statement = database.prepare(
        `UPDATE tasks SET ${assignments.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = @id`,
      );
      const result = statement.run({ ...changes, id });

      return result.changes === 0 ? null : mapTaskRow(findStatement.get(id));
    },

    delete(id) {
      const result = database.prepare('DELETE FROM tasks WHERE id = ?').run(id);
      return result.changes > 0;
    },
  };
}
