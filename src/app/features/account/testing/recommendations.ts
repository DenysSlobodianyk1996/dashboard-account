import type { Recommendation } from '../account-details/recommendations/with-recommendations';

export const discount: Recommendation = {
  id: 1,
  accountId: 104,
  title: 'Offer 5% premium discount',
  description: 'Would strengthen retention.',
  applied: false,
};

export const riskControl: Recommendation = {
  ...discount,
  id: 2,
  title: 'Propose risk control services',
  description: 'Can reduce the loss ratio.',
};
