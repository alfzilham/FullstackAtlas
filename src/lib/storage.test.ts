import { describe, expect, it } from "vitest";
import { parseStored } from "./storage";

describe("browser storage validation", () => {
  it("rejects malformed and incorrectly typed saved data", () => {
    expect(parseStored("atlas-bookmarks", "{broken", [] as string[])).toEqual(
      [],
    );
    expect(
      parseStored("atlas-bookmarks", '["FE-001", 12]', [] as string[]),
    ).toEqual([]);
    expect(parseStored("atlas-dark", '"true"', false)).toBe(false);
    expect(
      parseStored(
        "atlas-stacks",
        '[{"name":"x","ids":[2]}]',
        [] as { name: string; ids: string[] }[],
      ),
    ).toEqual([]);
  });

  it("retains valid typed entries", () => {
    expect(
      parseStored("atlas-bookmarks", '["FE-001"]', [] as string[]),
    ).toEqual(["FE-001"]);
    expect(
      parseStored(
        "atlas-comparisons",
        '[["FE-001","FE-002"]]',
        [] as string[][],
      ),
    ).toEqual([["FE-001", "FE-002"]]);
  });

  it("rejects oversized workspace data and invalid stack identifiers", () => {
    expect(
      parseStored(
        "atlas-bookmarks",
        JSON.stringify(Array(101).fill("FE-001")),
        [] as string[],
      ),
    ).toEqual([]);
    expect(
      parseStored(
        "atlas-stacks",
        '[{"name":"Portal","ids":["unknown"]}]',
        [] as { name: string; ids: string[] }[],
      ),
    ).toEqual([]);
  });
});
