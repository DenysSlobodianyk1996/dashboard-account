import { Component, computed, inject } from '@angular/core';

import { LoadState } from '../../../shared/load/load-state';
import { DashboardStore } from '../dashboard-store';
import { AmountGoalBar } from './amount-goal-bar';
import { RangeGoalBar } from './range-goal-bar';

@Component({
  selector: 'app-portfolio-goals',
  imports: [AmountGoalBar, LoadState, RangeGoalBar],
  template: `
    <section class="card" aria-labelledby="portfolio-goals-heading">
      <h2 id="portfolio-goals-heading">Portfolio goals</h2>
      <app-load-state
        [load]="store.goalsLoad()"
        loadingText="Loading portfolio goals"
        failedText="Portfolio goals could not be loaded"
        (retry)="store.loadGoals()"
      >
        <div class="goals">
          @for (goal of goals(); track goal.id) {
            <div>
              <h3>{{ goal.name }}</h3>
              @if (goal.unit === 'percent') {
                <app-range-goal-bar [goal]="goal" />
              } @else {
                <app-amount-goal-bar [goal]="goal" />
              }
            </div>
          }
        </div>
      </app-load-state>
    </section>
  `,
  styleUrl: './portfolio-goals.scss',
})
export class PortfolioGoals {
  protected readonly store = inject(DashboardStore);
  protected readonly goals = computed(() => {
    const load = this.store.goalsLoad();
    return load.status === 'loaded' ? load.value : [];
  });

  constructor() {
    this.store.loadGoals();
  }
}
