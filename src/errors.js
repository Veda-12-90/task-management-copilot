export class ValidationError extends Error {
  constructor(fields) {
    super('Request validation failed.');
    this.name = 'ValidationError';
    this.fields = fields;
  }
}

export class TaskNotFoundError extends Error {
  constructor() {
    super('Task not found.');
    this.name = 'TaskNotFoundError';
  }
}
