import type { WinnabilityFactor } from '../../account';

export interface RankedFactor {
  name: string;
  /** Such as "+28%" or "−24%". */
  impact: string;
  /** Length of the bar from 0 to 1, where 1 is the strongest factor of both directions. */
  share: number;
}

export function rankFactors(factors: WinnabilityFactor[]) {
  const strength = ({ impact }: WinnabilityFactor) => Math.abs(impact);
  const strongest = Math.max(...factors.map(strength));
  const ranked = [...factors].sort((a, b) => strength(b) - strength(a));
  const toRanked = (factor: WinnabilityFactor): RankedFactor => ({
    name: factor.name,
    impact: `${factor.impact > 0 ? '+' : '−'}${strength(factor)}%`,
    share: strength(factor) / strongest,
  });

  return {
    increasing: ranked.filter(({ impact }) => impact > 0).map(toRanked),
    decreasing: ranked.filter(({ impact }) => impact < 0).map(toRanked),
  };
}
