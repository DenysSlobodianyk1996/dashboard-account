import { Component, input } from '@angular/core';

import type { Account } from '../account';
import { SectionList } from './section-list/section-list';
import { Winnability } from './winnability/winnability';

@Component({
  selector: 'app-account-details',
  imports: [SectionList, Winnability],
  template: `
    <section aria-labelledby="account-details-heading">
      <div class="section-heading">
        <h2 id="account-details-heading">Account Details</h2>
      </div>
      <div class="card">
        <app-section-list />
        <app-winnability [account]="account()" />
      </div>
    </section>
  `,
  styleUrl: './account-details.scss',
})
export class AccountDetails {
  readonly account = input.required<Account>();
}
