import { Component, input } from '@angular/core';

import type { Account } from '../../account';

@Component({
  selector: 'app-exposure-distribution',
  template: `
    <section class="card" aria-labelledby="exposure-distribution-heading">
      <h3 id="exposure-distribution-heading">Exposure Distribution</h3>
    </section>
  `,
  styleUrl: './exposure-distribution.scss',
})
export class ExposureDistribution {
  readonly account = input.required<Account>();
}
