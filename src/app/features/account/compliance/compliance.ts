import { Component, input } from '@angular/core';

import type { Account } from '../account';

@Component({
  selector: 'app-compliance',
  template: `
    <section aria-labelledby="compliance-heading">
      <div class="section-heading">
        <h2 id="compliance-heading">Compliance &amp; Documentation</h2>
      </div>
      <div class="card"></div>
    </section>
  `,
  styleUrl: './compliance.scss',
})
export class Compliance {
  readonly account = input.required<Account>();
}
