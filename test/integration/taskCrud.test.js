import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { createApp } from '../../src/app.js';
import { openDatabase } from '../../src/db/database.js';
import { runMigrations } from '../../src/db/migrate.js';

async function startTestServer(context) {
  const database = openDatabase(':memory:');
  runMigrations(database);
  const server = createApp({ database }).listen(0);
  await once(server, 'listening');

  context.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    database.close();
  });

  const address = server.address();
  assert.ok(address && typeof address === 'object');
  return `http://127.0.0.1:${address.port}`;
}

async function requestJson(baseUrl, route, options = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  return {
    response,
    body: response.status === 204 ? null : await response.json(),
  };
}

test('task API supports create, read, list, update, and delete', async (context) => {
  const baseUrl = await startTestServer(context);

  const created = await requestJson(baseUrl, '/api/tasks', {
    method: 'POST',
    body: JSON.stringify({
      title: '  Prepare release  ',
      description: 'Check the build.',
      priority: 'High',
    }),
  });
  assert.equal(created.response.status, 201);
  assert.equal(created.body.task.title, 'Prepare release');
  assert.equal(created.body.task.description, 'Check the build.');
  assert.equal(created.body.task.priority, 'High');
  assert.ok(created.body.task.id > 0);
  assert.ok(created.response.headers.get('location').endsWith(`/api/tasks/${created.body.task.id}`));

  const id = created.body.task.id;
  const detail = await requestJson(baseUrl, `/api/tasks/${id}`);
  assert.equal(detail.response.status, 200);
  assert.deepEqual(detail.body.task, created.body.task);

  const list = await requestJson(baseUrl, '/api/tasks');
  assert.equal(list.response.status, 200);
  assert.deepEqual(list.body.tasks, [created.body.task]);

  const updated = await requestJson(baseUrl, `/api/tasks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ title: 'Release checklist' }),
  });
  assert.equal(updated.response.status, 200);
  assert.equal(updated.body.task.title, 'Release checklist');
  assert.equal(updated.body.task.description, 'Check the build.');
  assert.equal(updated.body.task.priority, 'High');
  assert.ok(updated.body.task.updatedAt);

  for (const priority of ['Low', 'Medium', 'High']) {
    const priorityUpdate = await requestJson(baseUrl, `/api/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ priority }),
    });
    assert.equal(priorityUpdate.response.status, 200);
    assert.equal(priorityUpdate.body.task.priority, priority);
  }

  const deleted = await fetch(`${baseUrl}/api/tasks/${id}`, { method: 'DELETE' });
  assert.equal(deleted.status, 204);
  assert.equal(await deleted.text(), '');

  const missing = await requestJson(baseUrl, `/api/tasks/${id}`);
  assert.equal(missing.response.status, 404);
  assert.deepEqual(missing.body, { error: { message: 'Task not found.' } });
});

test('task API applies defaults and rejects invalid create and update requests', async (context) => {
  const baseUrl = await startTestServer(context);

  const created = await requestJson(baseUrl, '/api/tasks', {
    method: 'POST',
    body: JSON.stringify({ title: 'Documentation' }),
  });
  assert.equal(created.response.status, 201);
  assert.equal(created.body.task.description, '');
  assert.equal(created.body.task.priority, 'Low');

  for (const body of [
    {},
    { title: '  ' },
    { title: 10 },
    { title: 'Invalid priority', priority: null },
    { title: 'Invalid priority', priority: '' },
    { title: 'Invalid priority', priority: 'low' },
    { title: 'Invalid priority', priority: 'Urgent' },
    { title: 'Invalid priority', priority: 2 },
    { title: 'Invalid priority', priority: false },
  ]) {
    const invalid = await requestJson(baseUrl, '/api/tasks', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    assert.equal(invalid.response.status, 400);
    assert.ok(invalid.body.error.fields);
  }

  for (const body of [
    {},
    { title: '' },
    { description: 10 },
    { priority: null },
    { priority: '' },
    { priority: 'low' },
    { priority: 'Urgent' },
    { priority: 2 },
    { priority: false },
  ]) {
    const invalid = await requestJson(baseUrl, `/api/tasks/${created.body.task.id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    assert.equal(invalid.response.status, 400);
  }

  const unchanged = await requestJson(baseUrl, `/api/tasks/${created.body.task.id}`);
  assert.equal(unchanged.body.task.title, 'Documentation');
  assert.equal(unchanged.body.task.description, '');
  assert.equal(unchanged.body.task.priority, 'Low');
  const listAfterInvalidRequests = await requestJson(baseUrl, '/api/tasks');
  assert.equal(listAfterInvalidRequests.body.tasks.length, 1);
});

test('task API validates IDs, handles malformed JSON, and serves the frontend', async (context) => {
  const baseUrl = await startTestServer(context);

  const invalidId = await requestJson(baseUrl, '/api/tasks/abc');
  assert.equal(invalidId.response.status, 400);

  const missingId = await requestJson(baseUrl, '/api/tasks/999');
  assert.equal(missingId.response.status, 404);

  const malformedJson = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{',
  });
  assert.equal(malformedJson.status, 400);

  const page = await fetch(baseUrl);
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /Task Management/);
  assert.match(html, /name="priority"/);
  assert.match(html, /value="Low"/);
  assert.match(html, /value="Medium"/);
  assert.match(html, /value="High"/);

  const scriptResponse = await fetch(`${baseUrl}/app.js`);
  assert.equal(scriptResponse.status, 200);
  const script = await scriptResponse.text();
  assert.match(script, /Priority: \$\{task\.priority\}/);
  assert.match(script, /priority: formData\.get\('priority'\)/);
});
