# Domain: Playwright TestRail reporter

## Purpose

Upload Playwright test results to TestRail using case IDs from Playwright `test_id` annotations (`description` like `C123`).

## Configuration

Runtime integration uses environment variables read in `ProcessEnvFacade` / `builder.ts`:

- `TESTRAIL_HOST`, `TESTRAIL_USERNAME`, `TESTRAIL_PASSWORD` (API key)
- `TESTRAIL_PROJECT_ID`, optional `TESTRAIL_RUN_ID`, `TESTRAIL_RUN_BASE_NAME`
- `CI=true` closes the run after upload

## Key modules

- `src/index.ts` - Playwright `Reporter` entry (default export)
- `src/plugin.ts` - TestRail run lifecycle, result mapping, attachments
- `src/builder.ts` - Client and run initialization

## Out of package scope

- `playwright/getProjects.ts` and `tests/*.spec.ts` support local e2e demos only
