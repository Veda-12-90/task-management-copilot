# Task Priority Feature Code Review

## Scope and Method

Reviewed the implementation and tests against:

- `jira.md`
- `requirements.md`
- `architecture.md`
- `design-review.md`
- `impl-plan.md`

The review covered application layers, SQLite migrations, browser UI, API behavior, test coverage, documentation, `.gitignore`, and resolved npm dependencies. No application files were changed during this review.

## Summary

- **Critical findings:** 0
- **High findings:** 0
- **Medium findings:** 1
- **Low findings:** 3
- **Jira acceptance criteria:** All seven appear implemented. Automated browser interaction coverage is incomplete, but the reviewed UI code provides the required controls and display.
- **Final review recommendation:** Approved with changes.

## Findings

### CR-1: Oversized JSON requests are returned as server errors

- **Severity:** Medium
- **Location:** [src/app.js](src/app.js#L53-L61)
- **Explanation:** The error handler maps malformed JSON (`entity.parse.failed`) to HTTP 400, but does not map the JSON parser's `entity.too.large` error. The latter falls through to the generic HTTP 500 response. This was reproduced with a JSON request larger than Express's default parser limit: the server logged `PayloadTooLargeError` and returned 500.
- **Recommended fix:** Map `entity.too.large` to HTTP 413 with a stable client-facing error response. Add an integration test for an oversized JSON body and confirm that it does not produce a 500 or expose internal details.

### CR-2: UI hides field-specific validation details

- **Severity:** Low
- **Location:** [public/app.js](public/app.js#L25-L28), [public/app.js](public/app.js#L101-L103), [public/app.js](public/app.js#L156-L158); API field errors are created in [src/app.js](src/app.js#L38-L43)
- **Explanation:** The API returns field-level validation details, but the UI request helper only turns `error.message` into a thrown error. The form handlers then display only that message. Users receive the generic “Request validation failed” text rather than knowing which field, such as priority, needs correction.
- **Recommended fix:** Preserve the API's `error.fields` in the client error and render the relevant field messages beside the inputs or in the live status message.

### CR-3: Frontend behavior is not exercised by browser-level tests

- **Severity:** Low
- **Location:** [test/integration/taskCrud.test.js](test/integration/taskCrud.test.js#L168-L181)
- **Explanation:** The frontend test fetches the HTML and JavaScript and checks for priority option strings and source snippets. It does not execute the browser code or verify selecting a priority, submitting create/edit forms, and seeing the updated priority on a rendered task.
- **Recommended fix:** Add a focused browser or DOM integration test for create with each priority, editing the selected value, and priority display. Keep the existing API tests as coverage for persistence and validation.

### CR-4: No post-migration rollback procedure is implemented or tested

- **Severity:** Low
- **Location:** [src/db/migrate.js](src/db/migrate.js#L22-L33), [src/db/migrations/002_add_task_priority.sql](src/db/migrations/002_add_task_priority.sql#L1-L16), [test/integration/migrations.test.js](test/integration/migrations.test.js#L55-L89)
- **Explanation:** Migrations execute transactionally and the test suite verifies successful migration, rerunning, and preservation of a legacy task. However, the migration runner has no down-migration or operational rollback procedure, and tests do not verify recovery from a migration failure or downgrade. This matters because the priority migration rebuilds and replaces the tasks table.
- **Recommended fix:** Document the supported rollback policy (for example, restore a verified pre-migration SQLite backup or roll forward with a corrective migration). Add a failure-atomicity test proving a failed rebuild leaves the original table and task data intact. Implement a down migration only if schema downgrades are a supported deployment operation.

## Areas Reviewed

### 1. Correctness and Jira Acceptance Criteria

| Jira criterion | Assessment | Evidence |
|---|---|---|
| Users can select Low, Medium, or High when creating a task | Satisfied | Create form has the three exact options in `public/index.html`; create API validation and tests cover them. |
| Selected priority is saved in the database | Satisfied | Repository writes priority; migration adds a constrained column; API integration tests verify persistence. |
| Task list displays each task's priority | Satisfied | `public/app.js` renders the task priority; API list responses are checked in tests. |
| Omitted priority defaults to Low | Satisfied | Service validation applies the default and SQLite also declares it; API and database tests verify this. |
| Invalid priority values are rejected | Satisfied | API/service validation rejects null, empty, wrong-type, unsupported, and case-mismatched values; the SQLite CHECK constraint rejects invalid writes. |
| Existing tasks continue working without errors | Satisfied | Migration test verifies an existing task retains its ID and unrelated fields while receiving Low. CRUD and health regression tests pass. |
| README and API documentation are updated | Satisfied | `README.md` and `docs/api.md` describe values, defaults, update behavior, endpoints, and validation responses. |

### 2. Security

- Create and update input is validated before repository writes.
- Priority validation uses an exact allowlist: `Low`, `Medium`, `High`.
- SQL data values are parameterized. Update column names come from the validated field allowlist.
- Browser task content is inserted with `textContent`, avoiding HTML interpretation of user-supplied task text.
- `.gitignore` excludes environment files and SQLite/database files in [.gitignore](.gitignore#L3-L9); no apparent secrets were found in the reviewed application and documentation files.
- `npm audit --omit=dev` reported **0 vulnerabilities**.

### 3. Error Handling

- Validation errors return HTTP 400 with field details.
- Missing tasks return HTTP 404.
- Malformed JSON returns HTTP 400.
- Unexpected errors return a generic HTTP 500 without including stack details in the response.
- Oversized JSON is the exception described in CR-1.

### 4. Test Coverage

`npm test` passed **17 tests** with no failures. Coverage includes CRUD, priority create/update/default behavior, invalid values, database constraints, migration backfill, and health. The UI test currently checks static markup/source rather than executing interactions (CR-3).

### 5. Code Clarity and DRY

- The implementation follows the selected controller/service/repository layering.
- Priority values are centralized in the task model for backend validation.
- Cross-layer copies in SQL and HTML are guarded by migration and API/UI-source tests; no unnecessary service or infrastructure was introduced.
- No significant naming or duplication issue was found.

### 6. Dependency Safety

- The production dependency audit reports **0 known vulnerabilities**.
- The package uses Express and better-sqlite3; there are no separate development dependencies in the manifest.

## Verification Performed

- `npm test`: **17 passed, 0 failed**
- `npm audit --omit=dev`: **0 vulnerabilities**
- A 110 KB JSON request was checked and reproduced the CR-1 issue (HTTP 500).

## Overall Assessment

The implementation satisfies the Jira feature behavior, including the SQLite backfill and database-level allowed-value constraint. No Critical or High severity defects were found. Address CR-1 to return the correct client error for oversized JSON. CR-2 through CR-4 are lower-severity usability, verification, and operational improvements.

## Final Review Recommendation

**Approved with changes.** The Jira acceptance criteria are implemented and the test suite and dependency audit pass. Fix CR-1 before production release so oversized client requests return HTTP 413 rather than HTTP 500. Track CR-2 through CR-4 as lower-severity follow-up improvements.
