import { Component, computed, input } from '@angular/core';

import type { RankedFactor } from './factors';

@Component({
  selector: 'app-factor-list',
  template: `
    <div class="heading">
      <span class="direction" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24">
          <path
            [attr.d]="
              direction() === 'increasing' ? 'M12 19V5M6 11l6-6 6 6' : 'M12 5v14M6 13l6 6 6-6'
            "
          />
        </svg>
      </span>
      <h4 [id]="headingId()">
        {{ direction() === 'increasing' ? 'Increasing' : 'Decreasing' }} Winnability
      </h4>
    </div>
    <ol [attr.aria-labelledby]="headingId()">
      @for (factor of factors(); track factor.name) {
        <li>
          <span class="number" aria-hidden="true">{{ $index + 1 }}</span>
          <div class="factor">
            {{ factor.name }}
            <div class="impact">
              <div class="bar" aria-hidden="true" [style.--share]="factor.share"></div>
              <span>{{ factor.impact }}</span>
            </div>
          </div>
        </li>
      }
    </ol>
  `,
  styleUrl: './factor-list.scss',
  host: { class: 'nested-card', '[class.decreasing]': "direction() === 'decreasing'" },
})
export class FactorList {
  readonly direction = input.required<'increasing' | 'decreasing'>();
  readonly factors = input.required<RankedFactor[]>();

  protected readonly headingId = computed(() => `${this.direction()}-factors-heading`);
}
