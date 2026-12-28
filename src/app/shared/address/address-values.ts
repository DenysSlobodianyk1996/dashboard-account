/** Reads one of the known options. Anything else in the address is ignored. */
export function readOption<T extends string>(
  value: string | null,
  options: readonly T[],
  defaultOption: T,
): T {
  return options.find((option) => option === value) ?? defaultOption;
}

/** Reads a page number, which starts at 1. It can be too high: only the API knows the last page. */
export function readPage(value: string | null): number {
  return value !== null && /^[1-9]\d*$/.test(value)
    ? Math.min(Number(value), Number.MAX_SAFE_INTEGER)
    : 1;
}

/** `null` removes the value from the address, which keeps no default values. */
export function withoutDefault<T>(value: T, defaultValue: T): T | null {
  return value === defaultValue ? null : value;
}
