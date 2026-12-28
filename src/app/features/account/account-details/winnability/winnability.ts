import { Component, input } from '@angular/core';

import type { Account } from '../../account';
import { Recommendations } from '../recommendations/recommendations';

@Component({
  selector: 'app-winnability',
  imports: [Recommendations],
  template: `
    <!-- Focusable, so that a link to this section also moves the keyboard here. -->
    <section id="winnability" aria-labelledby="winnability-heading" tabindex="-1">
      <h3 id="winnability-heading">Winnability</h3>
      <app-recommendations [account]="account()" />
    </section>
  `,
  styleUrl: './winnability.scss',
})
export class Winnability {
  readonly account = input.required<Account>();
}
