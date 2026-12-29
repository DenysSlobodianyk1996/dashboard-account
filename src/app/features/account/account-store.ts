import { signalStore } from '@ngrx/signals';

import { withMessages } from './communication/with-messages';
import { withPolicies } from './policies/with-policies';
import { withRecommendations } from './account-details/recommendations/with-recommendations';

/** What the account page loads after the account itself. Each part loads and fails on its own. */
export const AccountStore = signalStore(withPolicies(), withRecommendations(), withMessages());
