# Task Priority Feature Implementation Plan

## Project Context

The Task Management application is a new greenfield application. No existing application source code, database, migration setup, API implementation, UI, or tests are available.

The implementation plan uses a simple, beginner-friendly stack:

- **Frontend:** HTML, CSS, and vanilla JavaScript
- **Backend:** Node.js with Express
- **Database:** SQLite
- **Migrations:** SQL migration files executed by a small existing-style migration runner
- **Testing:** Node built-in test runner plus a lightweight HTTP testing package
- **Documentation:** README and OpenAPI or equivalent API documentation

This stack is intentionally small. It supports a clean layered design without introducing microservices, containers, message queues, or other unnecessary infrastructure.

## Application Structure

The initial implementation should use a modular structure such as:

```text
src/
  app.js
  server.js
  config/
  controllers/
  services/
  repositories/
  validation/
  db/
    migrations/
    database.js
public/
  index.html
  styles.css
  app.js
test/
  unit/
  integration/
README.md
package.json
```

Actual filenames should follow the team's selected conventions during implementation. The structure remains thin and beginner-friendly:

- Controllers handle HTTP requests and responses.
- Services contain task and priority business rules.
- Repositories contain SQLite data access.
- Validation validates request fields.
- The database migration folder contains versioned SQL migrations.
- The frontend contains task creation, editing, list, and delete UI.

## Phase 1: Initialize the Application

### 1.1 Select and configure the stack

- **Task:** Establish Node.js, Express, SQLite, migration tooling, and test tooling.
- **Relevant files:** `package.json`, application entry files, database configuration, test configuration.
- **Dependencies:** None.
- **Expected outcome:** The application has one clear package setup and can start successfully.
- **Verification:** Install is possible; the server starts; the test runner executes a smoke test.

### 1.2 Create the application structure

- **Task:** Create the layered folders for configuration, controllers, services, repositories, validation, database access, migrations, frontend assets, and tests.
- **Relevant files:** `src/**`, `public/**`, `test/**`.
- **Dependencies:** 1.1.
- **Expected outcome:** Source files are organized by responsibility rather than placed in one large file.
- **Verification:** The project structure is reviewable and application entry points are easy to find.

### 1.3 Configure environment and database

- **Task:** Add environment configuration for the server port and SQLite database location. Provide separate test and application database locations if supported.
- **Relevant files:** `src/config/**`, `src/db/database.js`, environment-example file if the project uses one.
- **Dependencies:** 1.1.
- **Expected outcome:** Database connections and server configuration are centralized.
- **Verification:** The application can open the configured database and tests can use an isolated database.

### 1.4 Establish initial migrations

- **Task:** Add migration infrastructure and the initial task-table migration. Migration SQL must account for SQLite limitations: SQLite cannot add a column with a combined NOT NULL and CHECK constraint directly in all upgrade forms, and existing SQLite versions do not support adding an arbitrary CHECK constraint or changing a column's nullability with ALTER TABLE.
- **Relevant files:** `src/db/migrations/**`, migration runner, database configuration.
- **Dependencies:** 1.3.
- **Expected outcome:** Databases can be created or upgraded predictably, and migrations that rebuild a table preserve task identity and unrelated data.
- **Verification:** Fresh migration, migration rerun, existing-row migration, and rollback behavior succeed.

### 1.5 Add application health or startup smoke check

- **Task:** Add a minimal server startup and health route consistent with the selected API conventions.
- **Relevant files:** `src/app.js`, `src/server.js`, controller or route registration.
- **Dependencies:** 1.1 through 1.4.
- **Expected outcome:** The application can confirm that the server and database are available.
- **Verification:** Start command succeeds and health or root request responds successfully.

## Phase 2: Implement Basic Task CRUD

### 2.1 Create the task data model

- **Task:** Define the task fields for the initial CRUD implementation. The baseline fields should match the application's existing story requirements or a documented minimal task model.
- **Relevant files:** Task migration, task entity/model, repository, service, and API DTO or validation schema.
- **Dependencies:** Phase 1.
- **Expected outcome:** A task can be represented consistently across database, API, and UI layers.
- **Verification:** Unit or integration tests create and read a task record.

### 2.2 Implement task repository operations

- **Task:** Add SQLite repository methods for create, find-by-ID, list, update, and delete.
- **Relevant files:** `src/repositories/**`, database access code.
- **Dependencies:** 2.1.
- **Expected outcome:** Each CRUD operation performs one clear database action.
- **Verification:** Repository integration tests cover all task operations.

### 2.3 Implement task service operations

- **Task:** Add task business operations for create, view/list, update, and delete. Keep HTTP concerns outside the service.
- **Relevant files:** `src/services/**`.
- **Dependencies:** 2.2.
- **Expected outcome:** Controllers delegate task behavior to a reusable service layer.
- **Verification:** Unit tests cover successful operations and missing task behavior.

### 2.4 Implement task API endpoints

- **Task:** Add create, list, detail, update, and delete endpoints using one consistent validation and error format.
- **Relevant files:** `src/controllers/**`, route registration, validation middleware or functions.
- **Dependencies:** 2.3.
- **Expected outcome:** The API exposes complete task CRUD behavior.
- **Verification:** Integration tests cover successful CRUD responses and not-found behavior.

### 2.5 Implement the basic task UI

- **Task:** Build task creation and edit forms, a task list, and delete controls using HTML, CSS, and vanilla JavaScript.
- **Relevant files:** `public/index.html`, `public/styles.css`, `public/app.js`.
- **Dependencies:** 2.4.
- **Expected outcome:** Users can create, view, update, and delete tasks through the browser.
- **Verification:** UI or browser tests cover the CRUD flow and API error states.

## Phase 3: Implement Task Priority

### 3.1 Define shared priority values

- **Task:** Define exact priority values `Low`, `Medium`, and `High` in one shared location.
- **Relevant files:** Priority constants or enum, task validation, task service, task entity/model, UI option values.
- **Dependencies:** Phase 2.
- **Expected outcome:** Priority values are not duplicated inconsistently across application layers.
- **Verification:** Unit tests prove exactly the three values are valid and casing is exact.

### 3.2 Update task persistence

- **Task:** Rebuild the existing SQLite `tasks` table in a versioned migration so the final column has `priority TEXT NOT NULL DEFAULT 'Low'` and a CHECK constraint limited to `Low`, `Medium`, and `High` values. Use the exact application values `Low`, `Medium`, and `High`.
- **Relevant files:** Task migration, ORM or SQL table definition, task entity/model, repository SQL.
- **Dependencies:** 3.1.
- **Expected outcome:** Every task row has a valid, non-null priority, and SQLite rejects unsupported values during direct SQL writes.
- **Verification:** Migration tests verify the column definition, default, CHECK constraint, backfill behavior, and rejection of invalid direct writes.

### 3.3 Backfill existing tasks

- **Task:** Execute the SQLite table rebuild inside a transaction. Create a replacement table with the same task columns and the final priority definition, copy every existing task using its original ID and unrelated column values, set missing or NULL priorities to `Low`, replace the original table, and recreate indexes and triggers. After the migration, verify foreign keys and rebuild integrity.
- **Relevant files:** Database migration files and migration verification scripts.
- **Dependencies:** 3.2.
- **Expected outcome:** Existing tasks remain intact, preserve their original IDs and unrelated data, and receive `Low` when priority is missing.
- **Verification:** Migrate a copy containing existing tasks and verify row count, ID/value preservation, no NULL priorities, and only `Low`, `Medium`, or `High` in the priority column.

### 3.4 Implement create-priority default and update-preservation rules

- **Task:** During create, default omitted priority to `Low`. During update, omit `priority` to preserve the existing value; do not reset it to Low.
- **Relevant files:** Create/update request validation, task service, task repository.
- **Dependencies:** 3.1 through 3.3.
- **Expected outcome:** Priority omission behaves correctly and consistently for create and update operations.
- **Verification:** Unit and API integration tests cover omitted create and omitted update priority.

### 3.5 Implement invalid-priority rejection

- **Task:** Reject invalid create and update priority values before repository persistence. Use HTTP 400 or the application's existing validation status and identify the `priority` field in the error response.
- **Relevant files:** Validation schema or middleware, task service, task controller, shared API error format.
- **Dependencies:** 3.1 and 3.4.
- **Expected outcome:** Unsupported strings, lowercase variants, unknown labels, explicit null, empty strings, and wrong types do not alter tasks or create invalid records.
- **Verification:** API tests prove invalid requests are rejected and no task data changes.

### 3.6 Update API request and response models

- **Task:** Add optional `priority` to task create/update payloads and include `priority` in detail and list responses.
- **Relevant files:** Request DTOs or validation schemas, response DTOs or serializers, task controllers.
- **Dependencies:** 3.4 and 3.5.
- **Expected outcome:** API clients can submit priorities and receive stored priorities.
- **Verification:** Contract or integration tests verify create/update/list/detail payload shapes.

### 3.7 Update UI creation and editing

- **Task:** Add Low, Medium, and High selection controls to task creation and editing. Creation should default to Low; editing should display the existing priority.
- **Relevant files:** `public/index.html`, `public/app.js`, UI state/rendering code.
- **Dependencies:** 3.6.
- **Expected outcome:** Users can create and change task priorities using valid choices.
- **Verification:** UI tests cover the Low default and valid priority changes.

### 3.8 Display priority in the task list

- **Task:** Render priority for every task in the existing task list UI.
- **Relevant files:** Task-list HTML/JavaScript templates and CSS.
- **Dependencies:** 3.6 and 3.7.
- **Expected outcome:** The task list visibly shows each task priority.
- **Verification:** UI/component or browser test confirms priority is displayed for Low, Medium, and High.

## Phase 4: Add Tests and Verification

### 4.1 Add priority unit tests

- **Task:** Add focused unit tests for exact priority validation and create/update default rules.
- **Relevant files:** `test/unit/**`, task service and validation modules.
- **Dependencies:** Phase 3.
- **Expected outcome:** Priority logic is independently verified.
- **Verification:** Unit suite passes and covers valid values, omitted values, and invalid values.

### 4.2 Add task repository and migration tests

- **Task:** Verify persistence, migration, backfill, constraints, and direct invalid database writes.
- **Relevant files:** `test/integration/**`, test database setup, migration tests.
- **Dependencies:** 3.2 through 3.5.
- **Expected outcome:** Database behavior matches the API contract.
- **Verification:** Fresh and existing-task migration tests pass; invalid direct writes fail.

### 4.3 Add task API integration tests

- **Task:** Test complete create, view/list, update, and delete flows with priority included.
- **Relevant files:** `test/integration/**`, test HTTP client setup.
- **Dependencies:** 3.6 through 3.8.
- **Expected outcome:** CRUD and priority behavior work together through HTTP.
- **Verification:** Integration suite verifies valid create/update, omitted priority behavior, invalid rejection, and unchanged data after rejected requests.

### 4.4 Add UI tests

- **Task:** Cover priority selection, create default, edit change, list display, and API error handling.
- **Relevant files:** UI test files and browser/component test setup.
- **Dependencies:** 3.7 and 3.8.
- **Expected outcome:** Browser behavior matches API behavior.
- **Verification:** UI tests cover all three priorities and invalid submission prevention.

### 4.5 Run regression verification

- **Task:** Run the smallest relevant suites, full tests, applicable lint/type checks, migration checks, and a build or startup smoke check.
- **Relevant files:** Package scripts and project test configuration.
- **Dependencies:** 4.1 through 4.4.
- **Expected outcome:** Priority changes do not regress existing task CRUD behavior.
- **Verification:** All configured checks pass in a clean environment.

### 4.6 Acceptance-criteria verification

- **Task:** Map implemented behavior directly to Jira acceptance criteria and record the evidence.
- **Relevant files:** Test output, API examples, UI screenshots or test evidence, migration results.
- **Dependencies:** 4.5.
- **Expected outcome:** Every Jira acceptance criterion has a measurable verification result.
- **Verification:** The criterion mapping below is complete.

## Phase 5: Update Documentation

### 5.1 Update README

- **Task:** Document setup, database migration, run/test commands, task CRUD usage, priorities, and project structure.
- **Relevant files:** `README.md`.
- **Dependencies:** Phase 4.
- **Expected outcome:** A new developer can run, migrate, test, and understand the application.
- **Verification:** Follow README steps in a clean environment.

### 5.2 Update API documentation

- **Task:** Document task endpoints, create/update payload fields, exact priority values, create default, update omission behavior, invalid-priority rejection, and response examples.
- **Relevant files:** OpenAPI/Swagger file or existing API documentation source.
- **Dependencies:** 3.6 and 4.3.
- **Expected outcome:** API consumers can implement create, update, detail, and list operations correctly.
- **Verification:** API examples match integration test behavior and HTTP error responses.

### 5.3 Final documentation consistency review

- **Task:** Check README, API documentation, architecture, requirements, and implementation against Jira and remove contradictory behavior.
- **Relevant files:** `README.md`, API documentation, and project design documents.
- **Dependencies:** 5.1 and 5.2.
- **Expected outcome:** Documentation consistently states that invalid priorities are rejected.
- **Verification:** Search and manual review confirm no omitted or contradictory priority rule remains.

## Priority Behavior Matrix

| Scenario | Create | Update |
|---|---|---|
| `Low` supplied | Store `Low` | Change to `Low` |
| `Medium` supplied | Store `Medium` | Change to `Medium` |
| `High` supplied | Store `High` | Change to `High` |
| Priority omitted | Store `Low` | Preserve existing priority |
| Another string supplied | Reject request | Reject request |
| Explicit `null` | Reject request | Reject request |
| Empty string | Reject request | Reject request |
| Wrong type | Reject request | Reject request |

## Database Migration Plan

### SQLite-compatible migration approach

SQLite does not use an enum type for this feature and does not support adding a NOT NULL constraint or CHECK constraint to an existing table with `ALTER TABLE`. The priority migration must rebuild `tasks` and recreate any indexes or triggers.

1. Take a database backup or perform the migration on a copy before applying it to real data.
2. Temporarily disable foreign-key enforcement only if the migration runner requires it for table replacement. Run `PRAGMA foreign_keys = OFF` before the transaction and restore and verify foreign-key settings after the migration.
3. Begin an explicit transaction.
4. Create `tasks_new` with every existing task column, preserving column types and constraints, plus:
   - `priority TEXT NOT NULL DEFAULT 'Low'`
   - `CHECK (priority IN ('Low', 'Medium', 'High'))`
5. Copy rows from `tasks` into `tasks_new` with an explicit column list. Preserve every original task ID and unrelated field. Use `COALESCE(priority, 'Low')` if the compatibility migration includes the old priority column or values are temporarily NULL.
6. Drop the old `tasks` table and rename `tasks_new` to `tasks`.
7. Recreate all task indexes and triggers exactly as they existed.
8. Commit the transaction only after migration steps complete successfully.
9. Run `PRAGMA foreign_key_check` and verify migration results.

For a fresh database, the initial task migration should create `tasks` directly with `priority TEXT NOT NULL DEFAULT 'Low'` and the three-value CHECK constraint; a separate rebuild migration is not necessary.

### Verification

- Confirm the `tasks` schema contains `priority TEXT NOT NULL DEFAULT 'Low'` and the three-value CHECK constraint.
- Confirm `SELECT COUNT(*) FROM tasks` is unchanged.
- Confirm every original task ID still maps to the same unrelated task data.
- Confirm `SELECT COUNT(*) FROM tasks WHERE priority IS NULL` is zero.
- Confirm `SELECT COUNT(*) FROM tasks WHERE priority NOT IN ('Low', 'Medium', 'High')` is zero.
- Confirm direct insert and update attempts using `null`, an empty string, lowercase values, or unknown values fail.
- Confirm valid Low, Medium, and High inserts and updates succeed.
- Confirm `PRAGMA foreign_key_check` returns no violations.
- Confirm the migration works on both a fresh database and a copy containing representative existing tasks.

### Rollback and rerun considerations

- The migration runner should record the migration as applied only after the transaction commits.
- Store a database backup or a reversible migration step before replacing `tasks`.
- A rollback migration should rebuild `tasks` back to the pre-feature schema and must preserve all task IDs and unrelated data.
- Rollback must remove the priority column and its constraint only after the application is compatible with the previous schema.
- Migration scripts must be rerunnable only where the migration runner is designed to manage applied migrations; never expose a destructive rerun endpoint.
- Prefer restoring the pre-migration backup for production rollback when transaction-level rollback or application compatibility is uncertain.

Existing task records must not be recreated or replaced by new rows: each row must retain its original primary key, and all unrelated fields must be copied unchanged.

## Verification and Acceptance-Criteria Mapping

| Jira acceptance criterion | Verification |
|---|---|
| AC1: Users can select Low, Medium, or High during creation | UI and create API tests cover all three valid values |
| AC2: Selected priority is saved in the database | Repository and integration tests verify persisted priority |
| AC3: Task list displays priority | UI and list API tests verify priority is returned and rendered |
| AC4: Omitted priority defaults to Low | Create API/service tests verify Low for omitted priority |
| AC5: Invalid priority values are rejected | Validation and integration tests reject invalid strings, null, empty values, and wrong types |
| AC6: Existing tasks continue working | Migration and CRUD regression tests pass without task loss or field changes |
| AC7: README and API documentation are updated | Documentation review confirms setup, fields, examples, and validation behavior |

## Risks and Dependencies

### Risks

- SQLite migration and constraint behavior may differ depending on migration tooling.
- Framework request parsing may coerce some wrong-type values unless validation occurs before persistence.
- A migration that makes the column non-null too early may block rolling deployments.
- Duplicating priority constants in frontend and backend may allow drift.
- Strict API schemas may affect existing clients, although no existing client code is available for this new application.

### Dependencies

- Node.js runtime and package tooling.
- Express and SQLite packages chosen during initialization.
- Migration and HTTP testing packages selected during setup.
- UI browser or DOM testing tooling if chosen for UI verification.
- A clean database for migration testing.

## Implementation Completion Criteria

The implementation is complete when:

- Basic task CRUD works through the API and UI.
- Valid task priorities are accepted and persisted.
- Create omission stores Low.
- Update omission preserves existing priority.
- Invalid create/update priority values are rejected atomically.
- Existing-task backfill and migration constraints work.
- Task detail and list responses include priority.
- Unit, repository, migration, API, and UI tests pass.
- README and API documentation match the implemented behavior.
