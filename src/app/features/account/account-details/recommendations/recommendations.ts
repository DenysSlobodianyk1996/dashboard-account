import { Component, input } from '@angular/core';

import type { Account } from '../../account';

@Component({
  selector: 'app-recommendations',
  template: `
    <section class="nested-card" aria-labelledby="recommendations-heading">
      <h4 id="recommendations-heading">AI-Powered Recommendations</h4>
    </section>
  `,
  styleUrl: './recommendations.scss',
})
export class Recommendations {
  readonly account = input.required<Account>();
}
