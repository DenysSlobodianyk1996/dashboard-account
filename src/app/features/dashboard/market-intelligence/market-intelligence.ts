import { Component, computed, inject } from '@angular/core';

import { LoadState } from '../../../shared/load/load-state';
import { StatePanel } from '../../../shared/state-panel/state-panel';
import { DashboardStore } from '../dashboard-store';
import { NEWS_COUNT } from './with-market-news';

@Component({
  selector: 'app-market-intelligence',
  imports: [LoadState, StatePanel],
  template: `
    <section class="card" aria-labelledby="market-intelligence-heading">
      <h2 id="market-intelligence-heading">Market intelligence</h2>
      <app-load-state
        [load]="store.newsLoad()"
        [isEmpty]="news().length === 0"
        [skeletonRows]="newsCount"
        loadingText="Loading news"
        failedText="News could not be loaded"
        (retry)="store.loadNews()"
      >
        <app-state-panel
          whenEmpty
          inBlock
          kind="empty"
          heading="No news yet"
          detail="Market news appears here."
        />
        <ul>
          @for (item of news(); track item.id) {
            <li>
              <span
                role="img"
                [class]="['impact', item.impact.toLowerCase()]"
                [attr.aria-label]="impactLabels[item.impact]"
              ></span>
              <span>{{ item.title }}</span>
            </li>
          }
        </ul>
      </app-load-state>
    </section>
  `,
  styleUrl: './market-intelligence.scss',
})
export class MarketIntelligence {
  protected readonly store = inject(DashboardStore);
  protected readonly news = computed(() => {
    const load = this.store.newsLoad();
    return load.status === 'loaded' ? load.value : [];
  });

  protected readonly newsCount = NEWS_COUNT;
  protected readonly impactLabels = {
    High: 'High impact',
    Medium: 'Medium impact',
    Information: 'For information',
  };

  constructor() {
    this.store.loadNews();
  }
}
