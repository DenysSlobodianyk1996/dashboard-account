import { Component, computed, input } from '@angular/core';

import { lossRatioColour } from './loss-ratio';

/** The loss ratio of one account or policy, in the colour of its size. */
@Component({
  selector: 'app-loss-ratio-badge',
  template: `<span [class]="colour()">{{ percent() }}%</span>`,
  styles: `
    span {
      display: inline-block;
      min-width: 52px;
      padding: var(--space-4) 10px;
      border-radius: 12px;
      font-size: var(--font-size-badge);
      font-weight: var(--font-weight-bold);
      text-align: center;
    }

    .green {
      background: var(--color-green);
      color: var(--color-on-fill-dark);
    }

    .yellow {
      background: var(--color-yellow);
      color: var(--color-on-fill-dark);
    }

    .red {
      background: var(--color-red);
      color: var(--color-on-fill);
    }
  `,
})
export class LossRatioBadge {
  readonly percent = input.required<number>();
  protected readonly colour = computed(() => lossRatioColour(this.percent()));
}
