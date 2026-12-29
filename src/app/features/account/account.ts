import type { AccountSummary } from '../../shared/account/account-summary';

/** Everything the API returns about one account, except its policies, recommendations and messages. */
export interface Account extends AccountSummary {
  /** Address of the picture, relative to the app. Most accounts have none. */
  logo?: string;
  /** The underwriter. */
  owner: string;
  accountNumber: string;
  /** False for an organization that is not insured yet. */
  existing: boolean;
  addressLine1: string;
  addressLine2: string;
  /** In percent. */
  lossRatioTarget: number;
  /** From 0 to 100. */
  winnabilityScore: number;
  /** The last stage that is reached. */
  lifecycleStage: LifecycleStage;
  premiumGrowth: {
    /** Yearly change in percent. Negative for a decrease. */
    ratePercent: number;
    actual: number;
    target: number;
  };
  attentionItems: AttentionItem[];
  complianceChecks: ComplianceCheck[];
  winnability: Winnability;
}

export type LifecycleStage = 'Submitted' | 'Review' | 'Quote' | 'Bind' | 'Issue' | 'Renew';

export type AttentionItem = {
  title: string;
  /** Text of the link, such as "View report". */
  action: string;
} & (
  | {
      /** Such as "Scheduled for". */
      dateLabel: string;
      /** Such as "2025-06-12". */
      date: string;
    }
  | { openClaims: number; claimsAmount: number }
);

export interface ComplianceCheck {
  name: string;
  status: 'Passed' | 'Pending';
}

export interface Winnability {
  /** Scores from 0 to 100, like those of the trend. */
  marketAverage: number;
  topCompetitor: number;
  /** Oldest first. */
  trend: { date: string; score: number }[];
  factors: WinnabilityFactor[];
}

export interface WinnabilityFactor {
  name: string;
  /** In percentage points. Negative when it lowers winnability. */
  impact: number;
}
