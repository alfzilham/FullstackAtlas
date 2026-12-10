import { expect, test } from "playwright/test";

test("dashboard, search, detail, and bookmark work", async ({ page }) => {
  await page.goto("#/");
  await expect(
    page.getByRole("heading", { name: "Peta teknologi fullstack" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Ensiklopedia" }).click();
  await page.getByPlaceholder("Cari nama atau isi riset...").fill("Astro");
  await expect(
    page.getByRole("heading", { name: "Astro", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Simpan Astro" }).click();
  await page.getByRole("link", { name: "Baca profil" }).click();
  await expect(page.getByText("FE-003", { exact: true }).first()).toBeVisible();
  await page.getByRole("link", { name: "Tersimpan" }).click();
  await expect(page.getByRole("link", { name: "Astro" }).first()).toBeVisible();
});

test("source-backed compatibility, costs, and case detail work", async ({
  page,
}) => {
  await page.goto("#/kompatibilitas");
  await expect(
    page.getByRole("heading", { name: "Kompatibilitas teknologi" }),
  ).toBeVisible();
  await page
    .getByPlaceholder("Cari pasangan teknologi...")
    .fill("Prisma ORM + AWS");
  await expect(
    page.getByRole("heading", { name: "Prisma ORM + AWS RDS Proxy" }),
  ).toBeVisible();
  await page.goto("#/biaya");
  await expect(page.getByText("$2.00").first()).toBeVisible();
  await expect(page.getByText("$239.50").last()).toBeVisible();
  await page
    .getByRole("checkbox", { name: /AI API \/ GPU Inference/ })
    .uncheck();
  await expect(page.getByText("$169.50")).toBeVisible();
  await page.goto("#/kasus?case=CASE-012");
  await expect(
    page.getByRole("dialog", { name: "Skenario Multi-Tenant Enterprise SaaS" }),
  ).toBeVisible();
});

test("mobile navigation opens and closes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("#/");
  await page.getByRole("button", { name: "Buka navigasi" }).click();
  await page.getByRole("link", { name: "Peta jalan belajar" }).click();
  await expect(
    page.getByRole("heading", { name: "Peta jalan belajar" }),
  ).toBeVisible();
  await expect(page.getByRole("dialog", { name: /./ })).toHaveCount(0);
});

test("comparison URL, saved selection, and global search work", async ({
  page,
}) => {
  await page.goto("#/perbandingan");
  await page.getByLabel("Tambah teknologi").selectOption("FE-003");
  await page.getByLabel("Tambah teknologi").selectOption("FE-001");
  await expect(page).toHaveURL(/#\/perbandingan\?ids=FE-003%2CFE-001/);
  await page.getByRole("button", { name: "Simpan perbandingan" }).click();
  await page.getByRole("link", { name: "Tersimpan" }).click();
  await page.getByRole("link", { name: /Astro.*React/ }).click();
  await expect(
    page.getByRole("heading", { name: "Bandingkan teknologi" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Buka pencarian global" }).click();
  await page
    .getByPlaceholder("Cari teknologi atau halaman...")
    .fill("CASE-012");
  await page
    .getByRole("dialog", { name: "Pencarian global" })
    .getByRole("button", { name: /Multi-Tenant Enterprise SaaS CASE-012/ })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Skenario Multi-Tenant Enterprise SaaS" }),
  ).toBeVisible();
});

test("stack builder, stack comparison, and local workspace work", async ({
  page,
}) => {
  await page.goto("#/builder");
  await page.getByLabel("Tambah profil").selectOption("FE-003");
  await page.getByLabel("Tambah profil").selectOption("FE-001");
  await expect(page).toHaveURL(/#\/builder\?ids=FE-003%2CFE-001/);
  await page.getByLabel("Nama stack").fill("Portal uji");
  await page.getByRole("button", { name: "Simpan stack" }).click();
  await page.getByRole("link", { name: "Bandingkan stack" }).click();
  await page.getByLabel("Stack 1").selectOption("saved:0");
  await page.getByLabel("Stack 2").selectOption("case:CASE-012");
  await expect(page.getByRole("heading", { name: "Portal uji" })).toBeVisible();
  await expect(page.getByText("STACK-012")).toBeVisible();
  await page.getByRole("link", { name: "Tersimpan" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Ekspor data pribadi" }).click();
  await expect((await download).suggestedFilename()).toBe(
    "fullstackatlas-workspace.json",
  );
  await page.getByRole("button", { name: "Hapus semua data lokal" }).click();
  await page
    .getByRole("button", { name: "Ya, hapus semua data lokal" })
    .click();
  await expect(page.getByText("Belum ada stack tersimpan.")).toBeVisible();
});

test("research sections provide a shareable source view", async ({ page }) => {
  await page.goto("#/referensi");
  await page.getByLabel("Pilih bagian").selectOption("SECTION-005");
  await expect(page).toHaveURL(/#\/referensi\?section=SECTION-005/);
  await expect(
    page.getByRole("heading", { name: "Data dan ORM" }),
  ).toBeVisible();
  await expect(
    page.getByText("5. Lapisan Data", { exact: false }),
  ).toBeVisible();
});
