import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ValidationError } from '../../src/errors.js';
import {
  validateCreateTask,
  validateTaskId,
  validateUpdateTask,
} from '../../src/validation/taskValidation.js';

test('create validation trims title and defaults description', () => {
  assert.deepEqual(validateCreateTask({ title: '  Plan work  ' }), {
    title: 'Plan work',
    description: '',
    priority: 'Low',
  });
});

test('create validation accepts a string description', () => {
  assert.deepEqual(validateCreateTask({ title: 'Plan work', description: 'Details' }), {
    title: 'Plan work',
    description: 'Details',
    priority: 'Low',
  });
});

test('create validation accepts each allowed priority', () => {
  for (const priority of ['Low', 'Medium', 'High']) {
    assert.equal(validateCreateTask({ title: 'Plan work', priority }).priority, priority);
  }
});

test('create validation rejects missing or blank titles', () => {
  for (const input of [{}, { title: '' }, { title: '  ' }, { title: 12 }]) {
    assert.throws(() => validateCreateTask(input), ValidationError);
  }
});

test('update validation preserves omitted fields and accepts partial updates', () => {
  assert.deepEqual(validateUpdateTask({ description: '' }), { description: '' });
  assert.deepEqual(validateUpdateTask({ title: 'New title' }), { title: 'New title' });
});

test('update validation accepts valid priority values and preserves omitted priority', () => {
  for (const priority of ['Low', 'Medium', 'High']) {
    assert.deepEqual(validateUpdateTask({ priority }), { priority });
  }

  assert.deepEqual(validateUpdateTask({ title: 'New title' }), { title: 'New title' });
});

test('update validation rejects empty updates and unknown fields', () => {
  assert.throws(() => validateUpdateTask({}), ValidationError);
  assert.throws(
    () => validateUpdateTask({ title: 'Plan work', owner: 'Veda' }),
    ValidationError,
  );
});

test('create and update validation reject invalid priority values', () => {
  for (const priority of [null, '', 'low', 'Urgent', 1, false, [], {}]) {
    assert.throws(
      () => validateCreateTask({ title: 'Plan work', priority }),
      ValidationError,
    );
    assert.throws(
      () => validateUpdateTask({ priority }),
      ValidationError,
    );
  }
});

test('task IDs must be positive safe integers', () => {
  assert.equal(validateTaskId('42'), 42);
  for (const value of ['0', '-1', '1.2', 'abc', '9007199254740992']) {
    assert.throws(() => validateTaskId(value), ValidationError);
  }
});
