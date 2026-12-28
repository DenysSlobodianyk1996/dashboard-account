import type { Policy } from '../../policies/with-policies';

export interface Exposure {
  lob: string;
  /** Share of the total premium, with one decimal. */
  percent: number;
}

/** How the premium is spread over the lines of business, largest first. */
export function exposureOf(policies: Policy[]): Exposure[] {
  const premiums = new Map<string, number>();
  let total = 0;
  for (const { lob, premium } of policies) {
    premiums.set(lob, (premiums.get(lob) ?? 0) + premium);
    total += premium;
  }
  return [...premiums]
    .sort(([, a], [, b]) => b - a)
    .map(([lob, premium]) => ({
      lob,
      percent: total === 0 ? 0 : Math.round((premium / total) * 1000) / 10,
    }));
}
