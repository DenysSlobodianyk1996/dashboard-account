import { signalStore } from '@ngrx/signals';

import { withPolicies } from './policies/with-policies';
import { withRecommendations } from './account-details/recommendations/with-recommendations';

/** What the account page loads after the account itself. Each part loads and fails on its own. */
export const AccountStore = signalStore(withPolicies(), withRecommendations());
