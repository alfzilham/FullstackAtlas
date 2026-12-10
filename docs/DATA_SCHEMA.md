# Data schema

`research.json` contains metadata, 21 technologies, 7 benchmarks, 28 cases, 13 compatibility pairs, 6 costs, 42 cost components, an architecture excerpt, and 4 roadmap phases. `source-report.json` contains the full TXT and 12 sections with exact start and end character offsets. The latter loads only on the reference page.

Technology records carry `id`, `name`, `category`, `evidence`, and `source`. Cases retain `CASE` and related `STACK` IDs. Compatibility and cost records receive deterministic internal IDs because the source rows lack them. Cost records are labeled `engineering-assumption`; source monthly totals equal the sum of their seven component amounts. Missing fields are omitted, never represented as zero.

`src/lib/researchSchema.ts` defines Zod models for both JSON files. `pnpm build` validates them through the data test before bundling. The original prose remains available for every structured evidence span; source URLs cannot be recovered because the TXT does not contain any.
