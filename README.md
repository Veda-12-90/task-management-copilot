# Task Management Application

A small task management application built with Node.js, Express, SQLite, and vanilla JavaScript.

## Requirements

- Node.js 22 or later
- npm

## Run locally

```sh
npm ci
npm start
```

Open `http://localhost:3000` in a browser. The application applies pending SQLite migrations when it starts.

Configuration can be supplied through environment variables:

- `PORT`: HTTP port (defaults to `3000`)
- `TASK_DATABASE_PATH`: SQLite file path (defaults to `data/tasks.sqlite`)

## Task API

Tasks can be created, listed, retrieved by ID, updated, and deleted through `/api/tasks`. Tasks have a required title, an optional description, and a priority of `Low`, `Medium`, or `High`.

When priority is omitted on creation, it defaults to `Low`. An update that omits priority preserves the task's current priority. Invalid values, including null, empty strings, unknown values, and values with the wrong type or casing, are rejected with a validation response.

See [API documentation](docs/api.md) for routes, request/response examples, and validation details.

## Database

SQLite migrations are versioned in `src/db/migrations/` and run at application startup. The priority migration preserves existing task IDs and fields, backfills existing tasks with `Low`, and enforces the valid priority values in the database.

By default, the SQLite database is stored under `data/`, which is ignored by Git. Set `TASK_DATABASE_PATH` to use another location.

## Tests

```sh
npm test
```

The tests cover task validation and service behavior, API CRUD operations, priority values and defaults, migration/backfill behavior, and the health endpoint.
