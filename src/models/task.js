export const TASK_PRIORITIES = Object.freeze(['Low', 'Medium', 'High']);
export const DEFAULT_TASK_PRIORITY = 'Low';

export function mapTaskRow(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
