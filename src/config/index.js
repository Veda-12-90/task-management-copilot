import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../../', import.meta.url));

const configuredPort = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(configuredPort) || configuredPort < 0 || configuredPort > 65535) {
  throw new Error('PORT must be an integer between 0 and 65535.');
}

export const port = configuredPort;
export const databasePath =
  process.env.TASK_DATABASE_PATH ?? path.join(projectRoot, 'data', 'tasks.sqlite');
