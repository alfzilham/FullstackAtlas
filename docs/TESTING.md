# Testing

The importer has deterministic coverage assertions through `pnpm data:validate`. `pnpm build` runs validation and TypeScript checking before Vite. Vitest checks identifier coverage and evidence provenance. Playwright exercises search, detail, bookmark persistence, compatibility and cost views, comparison sharing and saving, case deep links, and mobile navigation in Microsoft Edge. Manual desktop and 390px mobile screenshots are in `docs/screenshots/`. Broader browser, responsive, and accessibility testing is still required.
