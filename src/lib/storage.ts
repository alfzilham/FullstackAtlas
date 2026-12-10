export function parseStored<T>(key: string, raw: string | null, initial: T): T {
  if (raw === null) return initial;
  if (raw.length > 100_000) return initial;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof initial === "boolean")
      return (typeof value === "boolean" ? value : initial) as T;
    if (!Array.isArray(initial) || !Array.isArray(value) || value.length > 100)
      return initial;
    const shortString = (item: unknown) =>
      typeof item === "string" &&
      (item.length > 0 || key === "atlas-stack-compare") &&
      item.length <= 128;
    if (key === "atlas-stacks") {
      return (
        value.every(
          (item) =>
            typeof item === "object" &&
            item !== null &&
            typeof item.name === "string" &&
            item.name.length <= 80 &&
            Array.isArray(item.ids) &&
            item.ids.length <= 12 &&
            item.ids.every(
              (id: unknown) =>
                typeof id === "string" && /^(LANG|FE)-\d{3}$/.test(id),
            ),
        )
          ? value
          : initial
      ) as T;
    }
    if (key === "atlas-comparisons") {
      return (
        value.every(
          (item) =>
            Array.isArray(item) &&
            item.length <= 3 &&
            item.every(
              (id: unknown) =>
                typeof id === "string" && /^(LANG|FE)-\d{3}$/.test(id),
            ),
        )
          ? value
          : initial
      ) as T;
    }
    return (value.every(shortString) ? value : initial) as T;
  } catch {
    return initial;
  }
}
