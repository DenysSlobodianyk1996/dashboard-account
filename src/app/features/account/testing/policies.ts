import type { Policy } from '../policies/with-policies';

export const cargo: Policy = {
  id: 5002,
  accountId: 104,
  policyNo: '17030212',
  lob: 'Marine Cargo',
  premium: 625_000,
  status: 'Active',
  effective: '2026-06-30',
  expiration: '2027-06-30',
  expiringTechnicalPremium: 587_500,
  expiringPremium: 605_000,
  renewalToTechnicalPremium: 610_000,
  renewalTechnicalPremium: 620_000,
  lossRatio: 22,
};

export const liability: Policy = {
  ...cargo,
  id: 5003,
  policyNo: '4631092',
  lob: 'General Liability',
  premium: 175_000,
  expiringTechnicalPremium: 160_000,
  expiringPremium: 165_000,
  renewalToTechnicalPremium: 170_000,
  renewalTechnicalPremium: 172_500,
  lossRatio: 55,
};

/** Pending: without dates, and without an expiring premium to compare with. */
export const workersComp: Policy = {
  ...cargo,
  id: 5004,
  policyNo: '9182371',
  lob: 'Workers Comp',
  premium: 75_000,
  status: 'Pending',
  effective: null,
  expiration: null,
  expiringTechnicalPremium: 0,
  expiringPremium: 0,
  renewalToTechnicalPremium: 73_500,
  renewalTechnicalPremium: 75_000,
  lossRatio: null,
};

/** Pending, and has no number or technical premiums either. */
export const property: Policy = {
  ...workersComp,
  id: 5005,
  policyNo: null,
  lob: 'Property',
  premium: 64_830,
  renewalToTechnicalPremium: null,
  renewalTechnicalPremium: null,
};

export const umbrella: Policy = {
  ...cargo,
  id: 5006,
  policyNo: '5274936',
  lob: 'Umbrella',
  premium: 275_000,
  effective: '2026-03-13',
  expiration: '2027-03-13',
  expiringTechnicalPremium: 245_000,
  expiringPremium: 250_000,
  renewalToTechnicalPremium: 267_500,
  renewalTechnicalPremium: 270_000,
  lossRatio: 78,
};
