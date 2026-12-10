export function validStackIds(raw: string, knownIds: Set<string>): string[] {
  return [...new Set(raw.split(",").filter((id) => knownIds.has(id)))].slice(
    0,
    12,
  );
}

export function stackMarkdown(
  name: string,
  technologies: { id: string; name: string; category: string }[],
): string {
  return [
    `# ${name}`,
    "",
    "Daftar pilihan pribadi; kompatibilitas seluruh stack belum diverifikasi.",
    "",
    ...technologies.map(
      (item) => `- ${item.name} (${item.id}) — ${item.category}`,
    ),
    "",
  ].join("\n");
}
