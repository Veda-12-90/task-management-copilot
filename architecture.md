# Task Priority Feature Architecture

## 1. Architecture Overview

Implement the Task Priority feature by extending the application's existing layered architecture. The feature should not introduce standalone services or new infrastructure.

The flow will remain:

- User interface
- Existing task API
- Existing task domain/service layer
- Existing task repository
- Existing database

Priority handling should be centralized in the shared task domain/service logic so that create, update, and data-access behavior remain consistent. The UI will support priority selection and display, while the API and database will enforce the allowed-value rules and the Low default.

## 2. Technology Stack

The implementation should reuse the project's existing stack:

- Existing frontend framework and UI components
- Existing backend/API framework
- Existing task domain and service patterns
- Existing database and migration tooling
- Existing unit and integration testing frameworks
- Existing README and API documentation tools

No new framework or infrastructure service is required for this feature.

## 3. Key Components and Responsibilities

### Task UI

- Shows Low, Medium, and High choices for task creation and editing.
- Defaults omitted priority values to Low during task creation.
- Prevents invalid priority values from being submitted where the UI allows client-side validation.
- Treats explicit `null`, empty, or unsupported priority values as invalid; does not convert them to Low.
- Displays each task's priority in the task list.
- Sends `priority` in task create and update requests.
- Does not implement independent priority rules where shared UI code or API validation can handle them.

### Task API

- Accepts an optional `priority` field in task create and update requests.
- Includes `priority` in task detail and task-list responses.
- Uses the shared domain/service priority validation behavior.
- Rejects invalid or unrecognized API values with HTTP 400 and a validation response that identifies `priority` when the existing API convention supports field validation.
- Defaults omitted priority to Low during task creation.
- Preserves the existing priority when an update omits `priority`.

### Task Domain/Service Layer

- Defines the allowed priorities:
  - `Low`
  - `Medium`
  - `High`
- Provides shared priority validation logic.
- Applies Low when priority is omitted during task creation.
- Rejects invalid or unrecognized priority values during creation or update.
- Treats explicit `null`, empty strings, and unsupported value types as invalid values.
- Preserves an existing priority when updates omit the field.
- Keeps priority rules separate from HTTP and database-specific concerns.

### Task Repository/Data Layer

- Maps priority between task application objects and database records.
- Saves priority during task creation and update.
- Retrieves priority for task detail and list operations.
- Uses the existing database transaction and persistence patterns.
- Does not accept an invalid priority value that bypasses service validation.

### Database Migration

- Adds the priority column to the task table.
- Supplies Low as the database default.
- Backfills existing tasks with Low.
- Adds a database constraint or enum when the database supports it and the constraint matches existing project conventions.
- Uses a phased migration to avoid making existing tasks unavailable during deployment.

### Tests and Documentation

- Extend existing task tests for priority behavior.
- Cover create, update, task list, migration, omitted-value, explicit-null, wrong-type, and invalid-value rejection scenarios.
- Verify invalid create and update requests do not create or modify tasks.
- Verify database constraint or enum rejects direct invalid writes.
- Update the README and API documentation with exact values, omitted-field behavior, and invalid-value rejection.

## 4. Database Changes

Add a priority field to the existing task table.

| Field | Proposed definition |
|---|---|
| `priority` | Required character value with `Low` as the default |

Allowed values:

- `Low`
- `Medium`
- `High`

### Migration Sequence

1. Add a nullable `priority` column with `Low` as the database default.
2. Backfill existing task rows with `Low` and verify all existing rows contain a valid value.
3. Deploy application code that validates create and update requests and reads/writes the priority column.
4. Make the column non-null after all existing rows are valid and application writes are ready.
5. Add a database enum or check constraint when supported and consistent with the existing schema.
6. Verify migration success and retain a tested rollback procedure.

The migration must be backward-compatible and must finish before existing tasks are displayed or modified.

## 5. Application Data Flow

### Task Creation

1. The user selects Low, Medium, or High in the task creation UI.
2. The UI sends task fields and the optional priority to the task API.
3. The API passes the request to the task service.
4. The service:
   - Keeps a valid priority.
   - Uses Low when priority is omitted.
   - Rejects the request when priority is invalid.
   - Rejects explicit `null`, empty strings, and unsupported types.
5. After validation succeeds, the repository saves the task and validated priority.
6. The API returns the created task including priority.

### Task Update

1. The user changes the priority in the existing task UI.
2. The UI sends the update request.
3. The API passes the request to the task service.
4. The service applies these rules:
   - Valid priority: update to the supplied value.
   - Omitted priority: preserve the existing value.
   - Invalid priority: reject the request with a validation error.
   - Explicit `null`, empty strings, and unsupported types: reject the request.
5. After validation succeeds, the repository saves the changed fields.
6. The API returns the updated task.

### Task Listing

1. The UI requests the existing task list endpoint.
2. The API requests tasks from the repository.
3. Each task response includes its stored priority.
4. The UI renders the priority alongside the task.
5. Priority filtering and sorting are not included.

### Existing Task Migration

1. Deployment runs the database migration.
2. Existing tasks receive Low when no priority exists.
3. The task column becomes non-null with a Low default.
4. Existing task operations resume with priority included in task responses.

## 6. Integration with Existing Functionality

- Add priority fields to the existing task create, update, detail, and list models.
- Reuse existing task endpoints and API response conventions.
- Keep priority optional in API requests to preserve compatibility.
- Return priority in task detail and list responses.
- Preserve existing update behavior for fields other than priority.
- Add priority to existing task UI views and forms.
- Backfill existing records rather than deleting or recreating tasks.
- Keep migration and priority logic isolated from unrelated application features.
- Update existing task tests instead of creating a separate priority subsystem.
- Update README and API documentation with priority values and default behavior.

## 7. Architectural Decisions

- Use one shared priority validation implementation in the task domain/service layer.
- Store priority as a database field on the task record.
- Default an omitted priority to `Low` during task creation.
- Reject invalid or unrecognized priority values during creation and update.
- Reject explicit `null`, empty strings, and unsupported priority value types.
- Preserve existing priority when an update omits the field.
- Use a database constraint or enum as the final integrity boundary and enforce allowed values consistently in application logic.
- Do not add filtering, sorting, caching, events, or separate priority services because they are not required by the story.
