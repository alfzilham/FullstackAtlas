import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "playwright/test";

for (const route of [
  "/",
  "/teknologi",
  "/perbandingan",
  "/benchmark",
  "/kompatibilitas",
  "/biaya",
  "/arsitektur",
  "/kasus",
  "/finder",
  "/builder",
  "/banding-stack",
  "/tersimpan",
  "/roadmap",
  "/referensi",
  "/metodologi",
]) {
  test(`accessibility audit: ${route}`, async ({ page }) => {
    await page.goto(`#${route}`);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      results.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.map((node) => node.target),
      })),
    ).toEqual([]);
  });
}

test("accessibility audit: dark mode on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("#/");
  await page.getByRole("button", { name: "Aktifkan tema gelap" }).click();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    results.violations.map((violation) => ({
      id: violation.id,
      nodes: violation.nodes.map((node) => node.target),
    })),
  ).toEqual([]);
});

test("dialogs keep keyboard focus and return it on close", async ({ page }) => {
  await page.goto("#/");
  const trigger = page.getByRole("button", { name: "Buka pencarian global" });
  await trigger.focus();
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Pencarian global" });
  await expect(
    dialog.getByPlaceholder("Cari teknologi atau halaman..."),
  ).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("button").last()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});
