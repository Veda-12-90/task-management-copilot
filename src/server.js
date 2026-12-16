import { createApp } from './app.js';
import { port } from './config/index.js';
import { openDatabase } from './db/database.js';
import { runMigrations } from './db/migrate.js';

const database = openDatabase();
runMigrations(database);
const app = createApp({ database });
const server = app.listen(port, () => {
  const address = server.address();
  const listeningPort = typeof address === 'object' && address ? address.port : port;
  console.log(`Task Management Application listening on port ${listeningPort}.`);
});

server.on('error', (error) => {
  console.error('Failed to start the Task Management Application:', error);
  database.close();
  process.exitCode = 1;
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    server.close((error) => {
      if (error) {
        console.error('Failed to close the HTTP server cleanly:', error);
        process.exitCode = 1;
      }

      database.close();
    });
  });
}
