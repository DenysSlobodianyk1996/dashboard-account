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

/**
 * Reads all of the known options that are there. Keeps the order of the options, so that two
 * addresses with the same choices are equal.
 */
export function readOptions<T extends string>(
  values: readonly string[],
  options: readonly T[],
): T[] {
  return options.filter((option) => values.includes(inAddress(option)));
}

export function writeOptions(options: readonly string[]): string[] | null {
  return options.length > 0 ? options.map(inAddress) : null;
}

/** "Under Review" becomes "under-review", and "lossRatio" becomes "loss-ratio". */
export function inAddress(option: string): string {
  return option
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replaceAll(' ', '-')
    .toLowerCase();
}
