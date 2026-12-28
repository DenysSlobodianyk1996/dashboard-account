import { DatePipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';

import { formatMoney } from '../../../shared/format/money';
import { LoadState } from '../../../shared/load/load-state';
import { StatePanel } from '../../../shared/state-panel/state-panel';
import type { Account } from '../account';
import { AccountStore } from '../account-store';
import { LineOfBusinessIcon } from './line-of-business-icon';

@Component({
  selector: 'app-policy-cards',
  imports: [DatePipe, LineOfBusinessIcon, LoadState, StatePanel],
  template: `
    <section aria-labelledby="policy-cards-heading">
      <div class="section-heading">
        <h2 id="policy-cards-heading">Policies</h2>
      </div>
      <div class="card">
        <app-load-state
          [load]="store.policiesLoad()"
          [isEmpty]="store.policies().length === 0"
          [skeletonRows]="2"
          loadingText="Loading policies"
          failedText="Policies could not be loaded"
          (retry)="store.loadPolicies(account().id)"
        >
          <app-state-panel
            whenEmpty
            inBlock
            kind="empty"
            heading="No policies yet"
            detail="The policies of this account appear here."
          />
          <ul>
            @for (policy of store.policies(); track policy.id) {
              <li class="nested-card">
                <h3><app-line-of-business-icon [lob]="policy.lob" />{{ policy.lob }}</h3>
                <p>Premium: {{ formatMoney(policy.premium) }}</p>
                <p>Eff. date: {{ (policy.effective | date: 'MM/dd/yyyy') ?? 'Pending' }}</p>
              </li>
            }
          </ul>
        </app-load-state>
      </div>
    </section>
  `,
  styleUrl: './policy-cards.scss',
})
export class PolicyCards {
  protected readonly store = inject(AccountStore);
  protected readonly formatMoney = formatMoney;

  readonly account = input.required<Account>();
}
