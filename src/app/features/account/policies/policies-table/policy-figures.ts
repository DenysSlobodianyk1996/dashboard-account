import type { Policy } from '../with-policies';

export interface PolicyTotals {
  count: number;
  expiringTechnicalPremium: number;
  expiringPremium: number;
  renewalToTechnicalPremium: number;
  renewalTechnicalPremium: number;
  premium: number;
  /** In percent, with one decimal. `null` when no policy has an expiring premium. */
  rateChange: number | null;
  /** In percent, with one decimal. `null` when there is none to average. */
  lossRatio: number | null;
}

/** In percent, with one decimal. `null` without an expiring premium to compare with. */
export function rateChange({
  expiringPremium,
  premium,
}: Pick<Policy, 'expiringPremium' | 'premium'>): number | null {
  if (!expiringPremium) return null;
  return oneDecimal(((premium - expiringPremium) * 100) / expiringPremium);
}

/** The rate change and the loss ratio leave out the policies without an expiring premium. */
export function totalsOf(policies: Policy[]): PolicyTotals {
  const compared = policies.filter(({ expiringPremium }) => expiringPremium);
  const withLossRatio = compared.filter(({ lossRatio }) => lossRatio !== null);
  /** The larger the expiring premium, the more a loss ratio counts. */
  const weight = sum(withLossRatio, ({ expiringPremium }) => expiringPremium);
  const weighted = sum(
    withLossRatio,
    ({ lossRatio, expiringPremium }) => (lossRatio ?? 0) * (expiringPremium ?? 0),
  );

  return {
    count: policies.length,
    expiringTechnicalPremium: sum(policies, (policy) => policy.expiringTechnicalPremium),
    expiringPremium: sum(policies, (policy) => policy.expiringPremium),
    renewalToTechnicalPremium: sum(policies, (policy) => policy.renewalToTechnicalPremium),
    renewalTechnicalPremium: sum(policies, (policy) => policy.renewalTechnicalPremium),
    premium: sum(policies, (policy) => policy.premium),
    rateChange: rateChange({
      expiringPremium: sum(compared, (policy) => policy.expiringPremium),
      premium: sum(compared, (policy) => policy.premium),
    }),
    lossRatio: weight === 0 ? null : oneDecimal(weighted / weight),
  };
}

function sum(policies: Policy[], amount: (policy: Policy) => number | null): number {
  return policies.reduce((total, policy) => total + (amount(policy) ?? 0), 0);
}

function oneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}
