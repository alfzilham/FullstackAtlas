<p align="center"><img src="public/branding/logo-lockup.webp" alt="FullstackAtlas" width="420" /></p>

# FullstackAtlas

**Choose the right technology for the right problem.**

FullstackAtlas is a static, Indonesian-language research explorer for fullstack technology decisions. It presents source-backed records extracted from the supplied 10 December 2026 report and preserves the full original text for audit. The site is live on [GitHub Pages](https://alfzilham.github.io/FullstackAtlas/).

## Current coverage

- 21 ID-bearing technology profiles: 12 language rows and 9 frontend rows.
- 7 ID-bearing benchmark groups, displayed with their source conditions.
- 13 explicit compatibility pairs and 6 infrastructure cost scenarios with 42 cost components.
- 28 project scenarios and their corresponding stack entries.
- 4 phases of the source learning roadmap with local progress tracking.
- Local bookmarks and saved stack selections.
- A stack builder with JSON and Markdown export, shareable URL, and source mentions; side-by-side comparison of researched scenarios and personal stacks.
- Recent profile history, personal data export, and local data clearing.
- Shareable and locally saved technology comparisons, plus global search across pages, profiles, cases, and benchmark IDs.
- A source-backed category chart and selectable cost components within each reported scenario.
- Full source report search, 12 shareable report sections, and TXT download.

The source also contains extensive prose that has not been normalized into separate entities. The UI displays explicit compatibility rows and lets users include or exclude cost components within each source scenario. It does not infer other relationships or calculate new vendor prices. Claims in the report have not been independently verified.

## Application screenshots

These are captures of the running local app after implementation.

![Desktop overview](docs/screenshots/overview-desktop.png)

![Mobile overview](docs/screenshots/overview-mobile.png)

[Custom dropdown](docs/screenshots/custom-dropdown.png) · [Custom search modal](docs/screenshots/custom-modal.png)

## Stack and architecture

React, TypeScript, Vite, React Router HashRouter, Tailwind CSS, ECharts, Fuse.js, Zod, Radix Select, Lucide React, and CSS design tokens. ECharts and the full source report load in separate bundles. Plus Jakarta Sans and JetBrains Mono are self-hosted. The app is static and uses localStorage for personal selections. A Python standard-library importer creates JSON and a portable XLSX workbook from the TXT source. `openpyxl` is optional and used automatically when installed.

```
research/*.txt or generated *.xlsx → scripts/import_research.py
                                     ├─ src/data/research.json
                                     ├─ src/data/source-report.json
                                     ├─ research/*.xlsx
                                     └─ docs/IMPORT_REPORT.json
JSON datasets → React app → Vite static output
```

## Development

Requires Node 24+, pnpm 11+, and Python 3.11+.

```sh
pnpm install
pnpm data:import
pnpm data:validate
pnpm dev
pnpm typecheck
pnpm build
```

`pnpm data:import` reads `research/Ensiklopedia Teknologi Fullstack.txt` by default. The `--source` option accepts TXT or a FullstackAtlas workbook containing the `SOURCE REPORT` sheet. The import preserves original evidence text in JSON and the workbook. Its report is in `docs/IMPORT_REPORT.json`.

## Testing and deployment

Run `pnpm test`, `pnpm test:e2e`, `pnpm lint`, and `pnpm format:check` after dependencies are available. `pnpm build` validates both research datasets and TypeScript before bundling. `pnpm test:preview` exercises the built site on `/FullstackAtlas/`. The GitHub Actions workflow runs quality checks and the production-preview suite before deploying from `main`. GitHub Pages must use the GitHub Actions publishing source.

## Research method and limitations

The supplied TXT has no newline separators or source URLs. The importer only promotes explicitly identified rows to structured entities, partitions the full text without dropping characters, and stores it in `source-report.json`. The workbook includes a `SOURCE REPORT` sheet in chunks small enough for Excel cells. It does not recreate all 40+ conceptual worksheets implied by the research narrative. Numerical claims, prices, and version statements in the report need independent verification before financial or architectural commitments. The app marks unsupported comparisons and unknown relationships rather than inventing missing values.

## Repository

- `src/` — application and generated research JSON
- `scripts/` — deterministic importer
- `research/` — original TXT copy and generated workbook
- `public/branding/` — supplied official logo assets
- `docs/` — import report, architecture, and implementation status

## Contribution and license

Preserve source identifiers and evidence text when extending extraction. Add new structured fields only when their boundaries and meanings can be validated from the source. No software license has been selected by the repository owner.

Author: [alfzilham](https://github.com/alfzilham).
