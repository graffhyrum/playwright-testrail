# @graffhyrum/playwright-testrail

Playwright reporter that uploads test results to TestRail.

## Installation

```bash
npm i -D @graffhyrum/playwright-testrail @playwright/test
```

`@playwright/test` is a peer dependency (version 1.40 or newer).

## Usage

Register the reporter in `playwright.config.ts`:

```typescript
import { defineConfig } from "@playwright/test";

export default defineConfig({
  reporter: [["@graffhyrum/playwright-testrail"]],
});
```

Or pass it on the command line:

```bash
npx playwright test --reporter=@graffhyrum/playwright-testrail
```

When developing this package locally, you can point at the built entry with a relative path instead.

## Environment variables

Values can be set in the shell or loaded from a `.env` file in the project root.

| Variable                 | Required | Description                                                                     |
| ------------------------ | -------- | ------------------------------------------------------------------------------- |
| `TESTRAIL_HOST`          | Yes      | TestRail base URL (for example `https://yourcompany.testrail.io`)               |
| `TESTRAIL_USERNAME`      | Yes      | TestRail username or email                                                      |
| `TESTRAIL_PASSWORD`      | Yes      | TestRail API key or password (TestRail calls this the API key in the UI)        |
| `TESTRAIL_PROJECT_ID`    | Yes      | Numeric project ID                                                              |
| `TESTRAIL_RUN_ID`        | No       | Existing run ID; if omitted, a new run is created                               |
| `TESTRAIL_RUN_BASE_NAME` | No       | Prefix for auto-created run names (default: `Playwright Automated Test Run - `) |

When `CI=true`, the reporter closes the TestRail run after uploads finish.

## Mapping tests to TestRail case IDs

The reporter reads Playwright test annotations with `type: 'test_id'`. The `description` must be the TestRail case reference including the `C` prefix (for example `C42` for case 42).

Title-based naming such as `C42 - my test` is a common convention in specs, but only annotations are sent to TestRail. Add an annotation explicitly when your Playwright version does not attach one automatically:

```typescript
import { test, expect } from "@playwright/test";

test("checkout flow", async ({}, testInfo) => {
  testInfo.annotations.push({ type: "test_id", description: "C42" });
  expect(true).toBeTruthy();
});
```

Tests without a `test_id` annotation are not uploaded. If no annotated tests run, the reporter skips TestRail API calls.

## Example

```typescript
// playwright.config.ts
import { defineConfig } from "@playwright/test";

export default defineConfig({
  reporter: [["list"], ["@graffhyrum/playwright-testrail"]],
  use: {
    trace: "retain-on-failure",
  },
});
```

```bash
export TESTRAIL_HOST="https://example.testrail.io"
export TESTRAIL_USERNAME="you@example.com"
export TESTRAIL_PASSWORD="your-api-key"
export TESTRAIL_PROJECT_ID="1"
npx playwright test
```

Failed tests can attach Playwright artifacts (screenshots, traces) to the matching TestRail result when files exist on disk.

## Releasing

1. Bump `version` in `package.json` and merge the change.
2. Create a new [GitHub release](https://github.com/graffhyrum/playwright-testrail/releases/new) for that version (the release tag should match the version).
3. Publishing runs automatically via [trusted publishing](https://docs.npmjs.com/trusted-publishers) when the release is published; the `Publish` workflow builds, lints, tests, and runs `npm publish --access public` with OIDC (no npm tokens in the repository).

Configure the `@graffhyrum/playwright-testrail` package on npmjs.com with a trusted publisher for this GitHub repository, and use a GitHub Actions environment named `npm` if you want deployment protection rules.

## Development

This repository uses [Bun](https://bun.sh) and the [ts-template](https://github.com/graffhyrum/ts-template) v0.3.1 quality gate.

```bash
bun install --frozen-lockfile   # sets git core.hooksPath → githooks (no-op outside a git checkout)
bun run vet        # fmt, audit, typecheck, lint, rule-validator, stepdown, crap4ts, mutate4ts, coverage tests
bun run build      # tsup → dist/
bun run test:e2e   # Playwright demos (install browsers first)
```
