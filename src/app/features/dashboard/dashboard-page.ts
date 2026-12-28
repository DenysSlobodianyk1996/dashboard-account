import { Component } from '@angular/core';

import { DashboardStore } from './dashboard-store';
import { MarketIntelligence } from './market-intelligence/market-intelligence';
import { MyAccounts } from './my-accounts/my-accounts';
import { PortfolioGoals } from './portfolio-goals/portfolio-goals';
import { QuickActions } from './quick-actions/quick-actions';
import { WorkQueue } from './work-queue/work-queue';

@Component({
  selector: 'app-dashboard-page',
  imports: [MarketIntelligence, MyAccounts, PortfolioGoals, QuickActions, WorkQueue],
  providers: [DashboardStore],
  template: `
    <h1 class="visually-hidden">Dashboard</h1>
    <div class="overview">
      <app-work-queue />
      <app-portfolio-goals />
      <div class="side">
        <app-quick-actions />
        <app-market-intelligence />
      </div>
    </div>
    <app-my-accounts />
  `,
  styleUrl: './dashboard-page.scss',
})
export class DashboardPage {}
