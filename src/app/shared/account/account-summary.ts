export type AccountStatus = 'Active' | 'Under Review';
export type AccountAppetite = 'High' | 'Medium' | 'Cautious';
export type WinnabilityRating = 'Very Strong' | 'Strong' | 'Medium' | 'Weak';

/** The fields of an account that lists of accounts show. */
export interface AccountSummary {
  id: number;
  name: string;
  segment: string;
  lob: string;
  broker: string;
  /** Such as "2025-04-16". */
  renewalDate: string;
  premium: number;
  ratedPremium: number;
  /** In percent. */
  lossRatio: number;
  appetite: AccountAppetite;
  status: AccountStatus;
  triageScore: number;
  winnabilityRating: WinnabilityRating;
}
