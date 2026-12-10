# Testing

- `pnpm data:validate`: source hash, record IDs, evidence spans, case-to-stack links, cost sums, workbook integrity, and lossless section partitioning.
- `pnpm test`: Zod schemas, source coverage, identifier relationships, storage validation, and shared stack parsing.
- `pnpm test:e2e`: local Edge workflow and accessibility tests against the development server.
- `pnpm build`: data validation, TypeScript, dataset schema tests, and Vite bundling.
- `pnpm test:preview`: the same browser suite against the built site at `/FullstackAtlas/`.
- `pnpm lint`, `pnpm format:check`, and `pnpm audit --audit-level high`: code style and known dependency vulnerabilities.

The latest built-site run passed 24 browser tests, including automated WCAG checks on 15 routes, mobile dark mode, keyboard focus restoration, custom dropdown interaction, and source disclosure. Automated checks do not prove full WCAG conformance. Desktop, 390px mobile, dropdown, and modal screenshots are in `docs/screenshots/`; independent assistive-technology and real-user performance checks remain open.

## Local performance sample

`pnpm measure:lab` measured a cold production-preview load in headless Edge on 10 December 2026 after the custom controls were added. On an unthrottled 1280px desktop viewport, FCP and LCP were 712 ms and CLS was 0.0005. On a 390px viewport with simulated 1.6 Mbps download, 150 ms latency, and 4× CPU throttling, FCP and LCP were 2,000 ms, CLS was 0, and the largest sampled event duration was 208 ms. Approximately 446 KB was transferred in each view. These are local synthetic observations; the sampled event duration is not INP, and field Core Web Vitals remain unmeasured.
