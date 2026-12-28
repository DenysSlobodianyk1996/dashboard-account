import type { Policy } from '../policies/with-policies';

export const cargo: Policy = {
  id: 5002,
  accountId: 104,
  lob: 'Marine Cargo',
  premium: 625_000,
  effective: '2026-06-30',
};

export const liability: Policy = {
  ...cargo,
  id: 5003,
  lob: 'General Liability',
  premium: 175_000,
};

/** Has no date yet. */
export const workersComp: Policy = {
  ...cargo,
  id: 5004,
  lob: 'Workers Comp',
  premium: 75_000,
  effective: null,
};
