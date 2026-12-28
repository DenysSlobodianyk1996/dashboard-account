import { Component, input } from '@angular/core';

import type { Account } from '../account';

@Component({
  selector: 'app-policy-cards',
  template: `
    <section aria-labelledby="policy-cards-heading">
      <div class="section-heading">
        <h2 id="policy-cards-heading">Policies</h2>
      </div>
      <div class="card"></div>
    </section>
  `,
})
export class PolicyCards {
  readonly account = input.required<Account>();
}
