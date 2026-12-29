export type LossRatioColour = 'green' | 'yellow' | 'red';

/** The limits apply to a single account. The portfolio goal has its own, stored in the API. */
export function lossRatioColour(percent: number): LossRatioColour {
  if (percent < 35) return 'green';
  return percent < 60 ? 'yellow' : 'red';
}
