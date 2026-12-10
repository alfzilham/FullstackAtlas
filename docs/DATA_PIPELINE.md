# Data pipeline

Run `pnpm data:import` to parse the original TXT, then `pnpm data:validate`. The importer enforces the known record order and counts, preserves source IDs, checks cost component sums and source spans, writes `research.json`, `source-report.json`, an 11-sheet XLSX workbook, and `docs/IMPORT_REPORT.json`.

The generated workbook contains a `SOURCE REPORT` sheet with the original text in Excel-safe chunks. `python scripts/import_research.py --source path/to/file.xlsx` can read this FullstackAtlas workbook and reconstruct the TXT before parsing. Arbitrary third-party workbook layouts are not accepted; they require an explicit mapping rather than guessed columns. The importer uses openpyxl when available and a standard-library XLSX writer otherwise.

The TXT has no newline separators or URL fields. Twelve deterministic source sections preserve every character, while only entities with reliable boundaries are normalized. The Zod schemas and provenance tests run during the build. Missing or unsupported research values are not converted to zero.
