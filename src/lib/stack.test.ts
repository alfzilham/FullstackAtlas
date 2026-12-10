import { expect, test } from "vitest";
import { stackMarkdown, validStackIds } from "./stack";

test("shared stacks discard unknown and repeated IDs", () => {
  expect(
    validStackIds("FE-001,bad,FE-001,FE-003", new Set(["FE-001", "FE-003"])),
  ).toEqual(["FE-001", "FE-003"]);
});

test("stack export states its evidence limit", () => {
  expect(
    stackMarkdown("Portal", [
      { id: "FE-003", name: "Astro", category: "Frontend" },
    ]),
  ).toContain("kompatibilitas seluruh stack belum diverifikasi");
});
