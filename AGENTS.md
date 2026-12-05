# @graffhyrum/playwright-testrail

## Commands

- `bun run build` - Bundle the Playwright reporter to `dist/` (CJS, ESM, types) via tsup
- `bun run test` - Bun unit tests (quality gate)
- `bun run test:e2e` - Playwright browser tests (not in `vet`; needs `playwright install`)
- `bun run typecheck` - `bun check`
- `bun run lint` / `bun run fmt` - oxlint / `bun fmt`
- `bun run vet` - Full quality gate (see `scripts/vet.ts`)

## Layout

- `src/` - Published reporter (`index.ts` default export for Playwright)
- `playwright/` - Local Playwright project helpers (not published)
- `tests/` - Playwright e2e specs (`*.spec.ts`)
- `scripts/` - `vet.ts` and gate helpers from [ts-template](https://github.com/graffhyrum/ts-template) v0.3.1

## Testing

- Unit tests: `*.test.ts` next to source under `src/`, using `bun:test`
- Do not rely on TestRail or browsers in unit tests; mock the TestRail client and env
- E2E demos live in `tests/` and run only via `bun run test:e2e`

## Publishing

- `dist/` is built on `prepublishOnly` and is not committed
- npm trusted publishing: see README **Releasing**

## Agent docs

- `docs/agents/` - Domain and issue workflow (adapted from ts-template)
