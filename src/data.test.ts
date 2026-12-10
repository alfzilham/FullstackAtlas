import { describe, expect, it } from "vitest";
import data from "./data/research.json";

describe("generated research coverage", () => {
  it("keeps unique source identifiers and complete case range", () => {
    expect(new Set(data.technologies.map((item) => item.id)).size).toBe(21);
    expect(data.benchmarks.map((item) => item.id)).toEqual(
      Array.from(
        { length: 7 },
        (_, i) => `BENCH-${String(i + 1).padStart(3, "0")}`,
      ),
    );
    expect(data.cases.map((item) => item.id)).toEqual(
      Array.from(
        { length: 28 },
        (_, i) => `CASE-${String(i + 1).padStart(3, "0")}`,
      ),
    );
    expect(data.compatibility).toHaveLength(13);
    expect(data.costs).toHaveLength(6);
    expect(data.costBreakdown).toHaveLength(42);
    expect(data.roadmap).toHaveLength(4);
    for (const cost of data.costs) {
      const sum = data.costBreakdown
        .filter((item) => item.scenarioId === cost.id)
        .reduce((total, item) => total + item.monthlyUSD, 0);
      expect(sum).toBeCloseTo(cost.monthlyUSD);
    }
  });

  it("preserves each extracted evidence span in the original report", () => {
    for (const item of data.technologies)
      expect(data.report).toContain(item.evidence);
    for (const item of data.benchmarks)
      expect(data.report).toContain(item.evidence);
    for (const item of data.cases) expect(data.report).toContain(item.solution);
    for (const item of data.compatibility)
      expect(data.report).toContain(
        item.pair + item.classification + item.evidence,
      );
    for (const item of data.roadmap)
      expect(data.report).toContain(item.evidence);
  });
});
