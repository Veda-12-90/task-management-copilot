import { TaskNotFoundError } from '../errors.js';
import {
  validateCreateTask,
  validateTaskId,
  validateUpdateTask,
} from '../validation/taskValidation.js';

export function createTaskService(repository) {
  return {
    create(input) {
      return repository.create(validateCreateTask(input));
    },

    findById(rawId) {
      const task = repository.findById(validateTaskId(rawId));
      if (!task) {
        throw new TaskNotFoundError();
      }

      return task;
    },

    list() {
      return repository.list();
    },

    update(rawId, input) {
      const id = validateTaskId(rawId);
      const changes = validateUpdateTask(input);
      const task = repository.update(id, changes);
      if (!task) {
        throw new TaskNotFoundError();
      }

      return task;
    },

    delete(rawId) {
      const id = validateTaskId(rawId);
      if (!repository.delete(id)) {
        throw new TaskNotFoundError();
      }
    },
  };
}
