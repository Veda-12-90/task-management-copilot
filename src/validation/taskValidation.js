import { ValidationError } from '../errors.js';
import { DEFAULT_TASK_PRIORITY, TASK_PRIORITIES } from '../models/task.js';

const allowedFields = new Set(['title', 'description', 'priority']);

function assertTaskObject(input) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new ValidationError({ body: 'Must be a JSON object.' });
  }

  const unknownFields = Object.keys(input).filter((field) => !allowedFields.has(field));
  if (unknownFields.length > 0) {
    throw new ValidationError({
      body: `Unsupported field(s): ${unknownFields.join(', ')}.`,
    });
  }
}

function validateTitle(title, fields) {
  if (typeof title !== 'string' || title.trim().length === 0) {
    fields.title = 'Must be a non-empty string.';
    return undefined;
  }

  return title.trim();
}

function validateDescription(description, fields) {
  if (typeof description !== 'string') {
    fields.description = 'Must be a string.';
    return undefined;
  }

  return description;
}

function validatePriority(priority, fields) {
  if (typeof priority !== 'string' || !TASK_PRIORITIES.includes(priority)) {
    fields.priority = `Must be one of: ${TASK_PRIORITIES.join(', ')}.`;
    return undefined;
  }

  return priority;
}

export function validateCreateTask(input) {
  assertTaskObject(input);
  const fields = {};
  const title = validateTitle(input.title, fields);
  const description =
    input.description === undefined ? '' : validateDescription(input.description, fields);
  const priority = Object.hasOwn(input, 'priority')
    ? validatePriority(input.priority, fields)
    : DEFAULT_TASK_PRIORITY;

  if (Object.keys(fields).length > 0) {
    throw new ValidationError(fields);
  }

  return { title, description, priority };
}

export function validateUpdateTask(input) {
  assertTaskObject(input);
  const fields = {};
  const update = {};

  if (Object.hasOwn(input, 'title')) {
    update.title = validateTitle(input.title, fields);
  }

  if (Object.hasOwn(input, 'description')) {
    update.description = validateDescription(input.description, fields);
  }

  if (Object.hasOwn(input, 'priority')) {
    update.priority = validatePriority(input.priority, fields);
  }

  if (Object.keys(input).length === 0) {
    fields.body = 'Provide at least one field to update.';
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError(fields);
  }

  return update;
}

export function validateTaskId(value) {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    throw new ValidationError({ id: 'Must be a positive integer.' });
  }

  const id = Number(value);
  if (!Number.isSafeInteger(id)) {
    throw new ValidationError({ id: 'Must be a positive integer.' });
  }

  return id;
}
