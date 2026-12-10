export function parseStored<T>(key: string, raw: string | null, initial: T): T {
  if (raw === null) return initial;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof initial === "boolean")
      return (typeof value === "boolean" ? value : initial) as T;
    if (!Array.isArray(initial) || !Array.isArray(value)) return initial;
    if (key === "atlas-stacks") {
      return (
        value.every(
          (item) =>
            typeof item === "object" &&
            item !== null &&
            typeof item.name === "string" &&
            Array.isArray(item.ids) &&
            item.ids.every((id: unknown) => typeof id === "string"),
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
            item.every((id: unknown) => typeof id === "string"),
        )
          ? value
          : initial
      ) as T;
    }
    return (
      value.every((item) => typeof item === "string") ? value : initial
    ) as T;
  } catch {
    return initial;
  }
}
