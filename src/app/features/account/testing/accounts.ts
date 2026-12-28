import type { Account } from '../account';

/** An account with a logo and attention items. */
export const maritime: Account = {
  id: 104,
  name: 'Maritime Logistics Corp',
  logo: 'logos/maritime-logistics-corp.webp',
  status: 'Active',
  segment: 'Shipping/Logistics',
  owner: 'Kate Johnson',
  accountNumber: '54383',
  existing: true,
  addressLine1: '425 Harbor Boulevard, Suite 300',
  addressLine2: 'Seattle, WA 98104',
  lob: 'Marine Cargo',
  broker: 'Marsh McLennan',
  renewalDate: '2025-09-05',
  premium: 1_214_830,
  ratedPremium: 1_300_000,
  lossRatio: 25,
  lossRatioTarget: 42,
  appetite: 'High',
  triageScore: 182,
  winnabilityScore: 82,
  winnabilityRating: 'Very Strong',
  lifecycleStage: 'Issue',
  premiumGrowth: { ratePercent: 12.4, actual: 123_000_000, target: 150_000_000 },
  attentionItems: [
    {
      title: 'Marine Survey Required',
      dateLabel: 'Scheduled for',
      date: '2025-06-12',
      action: 'Review details',
    },
    {
      title: 'Claims Review Required',
      openClaims: 3,
      claimsAmount: 245_000,
      action: 'View claims',
    },
  ],
  complianceChecks: [
    { name: 'KYC verification', status: 'Passed' },
    { name: 'Regulatory approval', status: 'Pending' },
  ],
  winnability: {
    marketAverage: 68,
    topCompetitor: 88,
    trend: [
      { date: '2025-01-01', score: 60 },
      { date: '2025-01-15', score: 67 },
      { date: '2025-02-01', score: 82 },
    ],
    factors: [
      { name: 'Broker relationship', impact: 28 },
      { name: 'Premium pricing', impact: -24 },
    ],
  },
};

/** A new account without a logo or attention items. */
export const atlas: Account = {
  ...maritime,
  id: 112,
  name: 'Atlas Freight Services',
  logo: undefined,
  accountNumber: '54790',
  existing: false,
  addressLine1: '905 Terminal Avenue',
  addressLine2: 'Houston, TX 77002',
  attentionItems: [],
};
