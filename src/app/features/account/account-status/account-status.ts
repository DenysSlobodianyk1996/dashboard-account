import { Component, input } from '@angular/core';

import type { Account } from '../account';

@Component({
  selector: 'app-account-status',
  template: `
    <section aria-labelledby="account-status-heading">
      <div class="section-heading">
        <h2 id="account-status-heading">Account Status</h2>
      </div>
      <div class="card"></div>
    </section>
  `,
  styleUrl: './account-status.scss',
})
export class AccountStatus {
  readonly account = input.required<Account>();
}
