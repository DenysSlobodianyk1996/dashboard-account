import { Component, computed, input } from '@angular/core';

import type { WinnabilityRating } from '../account/account-summary';

const FILLED_DOTS: Record<WinnabilityRating, number> = {
  'Very Strong': 4,
  Strong: 3,
  Medium: 2,
  Weak: 1,
};

/** Draws a rating as one to four filled dots. Hidden from screen readers, which need the words. */
@Component({
  selector: 'app-winnability-dots',
  template: `
    @for (filled of dots(); track $index) {
      <span class="dot" [class.filled]="filled"></span>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      gap: var(--space-4);
    }

    .dot {
      width: 10px;
      height: 10px;
      border: 1px solid var(--color-blue);
      border-radius: 50%;
    }

    .filled {
      background: var(--color-blue);
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class WinnabilityDots {
  readonly rating = input.required<WinnabilityRating>();

  protected readonly dots = computed(() =>
    [1, 2, 3, 4].map((dot) => dot <= FILLED_DOTS[this.rating()]),
  );
}
