// The API parses date fields into Date objects, but the database stores
// them as "YYYY-MM-DD" strings (drizzle date columns in string mode).
export type DatesAsStrings<T> = {
  [K in keyof T]: Exclude<T[K], Date> | (Date extends T[K] ? string : never);
};

export function datesToStrings<T extends object>(data: T): DatesAsStrings<T> {
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      key,
      value instanceof Date ? value.toISOString().split("T")[0] : value,
    ]),
  ) as DatesAsStrings<T>;
}
