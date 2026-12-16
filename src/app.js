import express from 'express';
import { createHealthController } from './controllers/healthController.js';
import { createTaskController } from './controllers/taskController.js';
import { TaskNotFoundError, ValidationError } from './errors.js';
import { createTaskRepository } from './repositories/taskRepository.js';
import { createTaskService } from './services/taskService.js';
import { fileURLToPath } from 'node:url';

const publicDirectory = fileURLToPath(new URL('../public/', import.meta.url));

export function createApp({ database }) {
  if (!database) {
    throw new TypeError('A database connection is required to create the application.');
  }

  const taskController = createTaskController(
    createTaskService(createTaskRepository(database)),
  );
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());
  app.get('/health', createHealthController(database));
  app.post('/api/tasks', taskController.create);
  app.get('/api/tasks', taskController.list);
  app.get('/api/tasks/:id', taskController.findById);
  app.patch('/api/tasks/:id', taskController.update);
  app.delete('/api/tasks/:id', taskController.delete);
  app.use(express.static(publicDirectory));
  app.use((request, response, next) => {
    if (request.path.startsWith('/api/')) {
      response.status(404).json({ error: { message: 'Route not found.' } });
      return;
    }

    next();
  });
  app.use((error, _request, response, _next) => {
    if (error instanceof ValidationError) {
      response.status(400).json({
        error: {
          message: error.message,
          fields: error.fields,
        },
      });
      return;
    }

    if (error instanceof TaskNotFoundError) {
      response.status(404).json({ error: { message: error.message } });
      return;
    }

    if (error.type === 'entity.parse.failed') {
      response.status(400).json({
        error: { message: 'Request body must contain valid JSON.' },
      });
      return;
    }

    console.error('Unhandled request error:', error);
    response.status(500).json({ error: { message: 'Internal server error.' } });
  });

  return app;
}
