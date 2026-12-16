# Task Management API

The API is served by the same Express application as the web UI. JSON request and response examples are shown below.

## Health

### `GET /health`

Checks that the application can query SQLite.

Successful response (`200`):

```json
{
  "status": "ok"
}
```

## Priority values

Priority values are case-sensitive and must be exactly `Low`, `Medium`, or `High`.

- On task creation, omitting `priority` defaults it to `Low`.
- On task update, omitting `priority` leaves its current value unchanged.
- An invalid value is rejected with HTTP `400`; invalid values are never silently changed to `Low`.
- Null, empty strings, unsupported values, and values of the wrong type are invalid.
- The database also enforces that priority is non-null and one of the three allowed values.

## Task routes

### `POST /api/tasks`

Create a task. `title` is required and must be a non-empty string. `description` is optional and defaults to an empty string. `priority` is optional and defaults to `Low`.

Request:

```json
{
  "title": "Prepare release",
  "description": "Check the build.",
  "priority": "High"
}
```

Response (`201 Created`):

```json
{
  "task": {
    "id": 1,
    "title": "Prepare release",
    "description": "Check the build.",
    "priority": "High",
    "createdAt": "2026-12-16 12:00:00",
    "updatedAt": "2026-12-16 12:00:00"
  }
}
```

### `GET /api/tasks`

List tasks in ID order.

Response (`200 OK`):

```json
{
  "tasks": [
    {
      "id": 1,
      "title": "Prepare release",
      "description": "Check the build.",
      "priority": "High",
      "createdAt": "2026-12-16 12:00:00",
      "updatedAt": "2026-12-16 12:00:00"
    }
  ]
}
```

### `GET /api/tasks/{id}`

Retrieve one task by its positive integer ID. Returns `404 Not Found` if no task exists.

Successful response (`200 OK`):

```json
{
  "task": {
    "id": 1,
    "title": "Prepare release",
    "description": "Check the build.",
    "priority": "High",
    "createdAt": "2026-12-16 12:00:00",
    "updatedAt": "2026-12-16 12:00:00"
  }
}
```

### `PATCH /api/tasks/{id}`

Update one or more task fields. Omitted fields are left unchanged, including priority.

Request:

```json
{
  "priority": "Medium"
}
```

Response (`200 OK`) returns the updated task in the same `{"task": ...}` shape as the detail route. Returns `404 Not Found` when the task does not exist.

### `DELETE /api/tasks/{id}`

Delete a task. Returns `204 No Content` on success and `404 Not Found` if no task exists.

## Validation errors

Invalid request fields return HTTP `400 Bad Request` with field details:

```json
{
  "error": {
    "message": "Request validation failed.",
    "fields": {
      "priority": "Must be one of: Low, Medium, High."
    }
  }
}
```

Malformed JSON returns `400 Bad Request`. A missing task returns `404 Not Found`:

```json
{
  "error": {
    "message": "Task not found."
  }
}
```
