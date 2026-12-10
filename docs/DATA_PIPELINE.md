# Data pipeline

Run `pnpm data:import` to parse the original TXT, then `pnpm data:validate`. The importer checks record order and expected coverage, writes deterministic JSON, an XLSX workbook, and `docs/IMPORT_REPORT.json`. It uses openpyxl when available and a standard-library XLSX writer otherwise. It currently accepts TXT as input. Importing an existing XLSX is not implemented. The report's prose and lack of separators prevent safe automatic extraction of all entities and metrics.
