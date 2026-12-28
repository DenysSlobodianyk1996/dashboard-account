import { Component, inject, input } from '@angular/core';

import { LoadState } from '../../../../shared/load/load-state';
import { StatePanel } from '../../../../shared/state-panel/state-panel';
import type { Account } from '../../account';
import { AccountStore } from '../../account-store';
import { ApplyRecommendation } from './apply-recommendation';

@Component({
  selector: 'app-recommendations',
  imports: [ApplyRecommendation, LoadState, StatePanel],
  template: `
    <section class="nested-card" aria-labelledby="recommendations-heading">
      <div class="heading">
        <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24">
          <path
            d="M9 15l-3-3c2-6 7-10 15-10 0 8-4 13-10 15zM6 12H2l3-5 4 1M12 18v4l5-3-1-4M5 16c-2 1-2.5 5-2.5 5.5C4 21.5 7 21 8 19"
          />
          <circle cx="15" cy="9" r="1.5" />
        </svg>
        <h4 id="recommendations-heading">AI-Powered Recommendations</h4>
      </div>
      <app-load-state
        [load]="store.recommendationsLoad()"
        [isEmpty]="store.recommendations().length === 0"
        [skeletonRows]="2"
        [headingLevel]="5"
        loadingText="Loading recommendations"
        failedText="Recommendations could not be loaded"
        (retry)="store.loadRecommendations(account().id)"
      >
        <app-state-panel
          whenEmpty
          inBlock
          kind="empty"
          heading="No recommendations"
          detail="Suggestions for this account appear here."
          [headingLevel]="5"
        />
        <ul>
          @for (recommendation of store.recommendations(); track recommendation.id) {
            <li>
              <div class="recommendation">
                <p>{{ recommendation.title }}</p>
                <p class="description">{{ recommendation.description }}</p>
              </div>
              <app-apply-recommendation [recommendation]="recommendation" [account]="account()" />
            </li>
          }
        </ul>
      </app-load-state>
    </section>
  `,
  styleUrl: './recommendations.scss',
})
export class Recommendations {
  protected readonly store = inject(AccountStore);

  readonly account = input.required<Account>();
}
