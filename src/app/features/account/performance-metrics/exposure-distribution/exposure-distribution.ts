import { Component, computed, inject, input } from '@angular/core';

import { LoadState } from '../../../../shared/load/load-state';
import { StatePanel } from '../../../../shared/state-panel/state-panel';
import type { Account } from '../../account';
import { AccountStore } from '../../account-store';
import { exposureOf } from './exposure';

@Component({
  selector: 'app-exposure-distribution',
  imports: [LoadState, StatePanel],
  template: `
    <section class="card" aria-labelledby="exposure-distribution-heading">
      <h3 id="exposure-distribution-heading">Exposure Distribution</h3>
      <app-load-state
        [load]="store.policiesLoad()"
        [isEmpty]="exposure().length === 0"
        [skeletonRows]="2"
        loadingText="Loading exposure"
        failedText="Exposure could not be loaded"
        (retry)="store.loadPolicies(account().id)"
      >
        <app-state-panel
          whenEmpty
          inBlock
          kind="empty"
          heading="No exposure yet"
          detail="It is calculated from the policies of this account."
        />
        <ul>
          @for (line of exposure(); track line.lob) {
            <li>
              <span class="track" aria-hidden="true">
                <span class="fill" [style.width.%]="line.percent"></span>
              </span>
              <span
                >{{ line.lob }}: <b>{{ line.percent }}%</b></span
              >
            </li>
          }
        </ul>
      </app-load-state>
    </section>
  `,
  styleUrl: './exposure-distribution.scss',
})
export class ExposureDistribution {
  protected readonly store = inject(AccountStore);
  protected readonly exposure = computed(() => exposureOf(this.store.policies()));

  readonly account = input.required<Account>();
}
