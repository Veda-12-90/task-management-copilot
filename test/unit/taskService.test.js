import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TaskNotFoundError } from '../../src/errors.js';
import { createTaskService } from '../../src/services/taskService.js';

test('task service validates and delegates create operations', () => {
  let receivedTask;
  const repository = {
    create(task) {
      receivedTask = task;
      return { id: 1, ...task };
    },
  };
  const service = createTaskService(repository);

  assert.deepEqual(service.create({ title: 'New task' }), {
    id: 1,
    title: 'New task',
    description: '',
    priority: 'Low',
  });
  assert.deepEqual(receivedTask, {
    title: 'New task',
    description: '',
    priority: 'Low',
  });
});

test('task service reports missing tasks for read, update, and delete', () => {
  const repository = {
    findById: () => null,
    update: () => null,
    delete: () => false,
  };
  const service = createTaskService(repository);

  assert.throws(() => service.findById('1'), TaskNotFoundError);
  assert.throws(() => service.update('1', { title: 'Updated' }), TaskNotFoundError);
  assert.throws(() => service.delete('1'), TaskNotFoundError);
});
