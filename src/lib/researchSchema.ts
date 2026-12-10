import { z } from "zod";

const evidence = z.string().min(1);
const source = z.literal("primary-report");

export const researchSchema = z.object({
  metadata: z.object({
    title: z.string().min(1),
    edition: z.string().min(1),
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
    sourceType: z.literal("TXT"),
    limitations: z.string().min(1),
  }),
  technologies: z.array(
    z.object({
      id: z.string().regex(/^(LANG|FE)-\d{3}$/),
      name: z.string().min(1),
      category: z.string().min(1),
      evidence,
      source,
    }),
  ),
  benchmarks: z.array(
    z.object({ id: z.string().regex(/^BENCH-\d{3}$/), evidence, source }),
  ),
  cases: z.array(
    z.object({
      id: z.string().regex(/^CASE-\d{3}$/),
      title: z.string().min(1),
      problem: evidence,
      stackId: z.string().regex(/^STACK-\d{3}$/),
      solution: evidence,
      source,
    }),
  ),
  compatibility: z.array(
    z.object({
      id: z.string().regex(/^COMP-\d{3}$/),
      pair: z.string().min(1),
      classification: z.string().min(1),
      evidence,
      source,
    }),
  ),
  costs: z.array(
    z.object({
      id: z.string().regex(/^COST-\d{3}$/),
      scenario: z.string().min(1),
      monthlyUSD: z.number().nonnegative(),
      annualUSD: z.number().nonnegative(),
      source,
      type: z.literal("engineering-assumption"),
    }),
  ),
  costBreakdown: z.array(
    z.object({
      id: z.string().regex(/^COST-\d{3}-ITEM-\d{2}$/),
      scenarioId: z.string().regex(/^COST-\d{3}$/),
      component: z.string().min(1),
      monthlyUSD: z.number().nonnegative(),
      note: z.string(),
      source,
      type: z.literal("engineering-assumption"),
    }),
  ),
  architecture: evidence,
  roadmap: z.array(
    z.object({ id: z.string().regex(/^PHASE-\d{3}$/), evidence, source }),
  ),
});

export const sourceReportSchema = z.object({
  reportSections: z.array(
    z.object({
      id: z.string().regex(/^SECTION-\d{3}$/),
      title: z.string().min(1),
      start: z.number().int().nonnegative(),
      end: z.number().int().positive(),
      text: evidence,
      source,
    }),
  ),
  report: evidence,
});

export type Research = z.infer<typeof researchSchema>;
export type SourceReport = z.infer<typeof sourceReportSchema>;
