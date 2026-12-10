# Implementation status — 10 December 2026

## Completed locally

- Inspected official logo assets and copied the mark, lockup, and favicon.
- Preserved the original TXT in `research/`.
- Built a deterministic TXT-to-JSON/XLSX pipeline for 21 technology profiles, 7 benchmark groups, 28 project cases, 13 compatibility pairs, 6 cost scenarios with 42 components, and 4 roadmap phases.
- Implemented a static React UI for overview, encyclopedia, detail, comparison, benchmark viewing, compatibility, source-based cost component calculation, architecture text, case matrix, text-based stack finder, stack selection, saved items, roadmap progress, source reference, and methodology.
- Added light and dark themes, responsive navigation, global search, shareable and saved comparisons, local persistence, and a source-backed ECharts category chart.
- `pnpm build` passed, including importer validation and TypeScript checking. `pnpm lint`, `pnpm format:check`, and `pnpm test` passed (4 unit tests). `pnpm test:e2e` passed 4 browser tests in Microsoft Edge. Desktop and 390px mobile layouts were visually reviewed; screenshots are in `docs/screenshots/`.
- Initialized the local Git repository and configured the named GitHub repository as `origin`. No commit or push has been made.

## Not yet complete

- Research prose beyond the ID-bearing rows has not been normalized into dedicated datasets.
- Source URLs, complete technology coverage, usage-sensitive vendor cost calculation, advanced recommendation scoring, virtualized table, and all requested analytics are not implemented. Compatibility, architecture, and roadmap views only cover explicit source excerpts.
- `openpyxl` could not be installed in the sandbox; the importer uses a portable standard-library XLSX fallback.
- Formal accessibility audit, performance measurements, broader E2E coverage, and deployment are pending.

Update this file with observed validation results only.
