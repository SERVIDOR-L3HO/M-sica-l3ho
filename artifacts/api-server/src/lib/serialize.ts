export function serializeRow<T extends Record<string, unknown>>(row: T): T {
  const result = { ...row } as Record<string, unknown>;
  for (const key of Object.keys(result)) {
    const val = result[key];
    if (val instanceof Date) {
      result[key] = val.toISOString();
    } else if (val === null) {
      result[key] = undefined;
    } else if (Array.isArray(val)) {
      result[key] = val.map((item) =>
        typeof item === "object" && item !== null ? serializeRow(item as Record<string, unknown>) : item
      );
    }
  }
  return result as T;
}

export function serializeRows<T extends Record<string, unknown>>(rows: T[]): T[] {
  return rows.map(serializeRow);
}
