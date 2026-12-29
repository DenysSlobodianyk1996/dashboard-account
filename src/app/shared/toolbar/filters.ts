/** One choice in a menu. */
export interface Option<T extends string = string> {
  value: T;
  label: string;
}

/** The chosen values of each group, such as `{ statuses: ['Active'] }`. None means any value. */
export type Filters<F> = { readonly [K in keyof F]: readonly string[] };

/** What one part of the filters offers. */
export interface FilterGroup<F extends Filters<F>> {
  /** Its place in the filters. */
  name: keyof F & string;
  /** Such as "Status". */
  label: string;
  options: readonly Option[];
}

/** Keeps from each group the values that `isChosen` accepts, in the order of the options. */
export function chooseFilters<F extends Filters<F>>(
  groups: readonly FilterGroup<F>[],
  isChosen: (name: keyof F & string, value: string) => boolean,
): F {
  return Object.fromEntries(
    groups.map(({ name, options }) => [
      name,
      options.map(({ value }) => value).filter((value) => isChosen(name, value)),
    ]),
  ) as unknown as F; // The groups name every part of the filters, and offer only its own values.
}
