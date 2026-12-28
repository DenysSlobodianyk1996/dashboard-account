import { signalStore } from '@ngrx/signals';

import { withMarketNews } from './market-intelligence/with-market-news';
import { withMyAccounts } from './my-accounts/with-my-accounts';
import { withPortfolioGoals } from './portfolio-goals/with-portfolio-goals';
import { withWorkQueue } from './work-queue/with-work-queue';

/**
 * The state of the Dashboard. Each block adds its own part, and asks for its data itself, so that
 * blocks load and fail independently.
 */
export const DashboardStore = signalStore(
  withMarketNews(),
  withPortfolioGoals(),
  withWorkQueue(),
  withMyAccounts(),
);
