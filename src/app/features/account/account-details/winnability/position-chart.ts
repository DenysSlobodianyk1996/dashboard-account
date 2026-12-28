import { Component, computed, input } from '@angular/core';

import type { Account } from '../../account';

/** The bars are hidden from screen readers: the text beside each one says the same. */
@Component({
  selector: 'app-position-chart',
  template: `
    @for (bar of bars(); track bar.label) {
      <div class="track" aria-hidden="true">
        <div class="fill" [style.width.%]="bar.score"></div>
      </div>
      <span class="label">{{ bar.label }}: {{ bar.score }}%</span>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: minmax(60px, 1fr) auto;
      gap: 10px var(--space-16);
      align-items: center;
      margin-top: var(--space-12);
    }

    .track {
      height: 20px;
      overflow: hidden;
      border-radius: 0 12px 12px 0;
      background: var(--color-track);
    }

    .fill {
      height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, var(--color-track), var(--color-blue));
    }

    .label {
      color: var(--color-text-muted);

      &:nth-of-type(1) {
        color: var(--color-text);
      }
    }
  `,
})
export class PositionChart {
  readonly account = input.required<Account>();

  protected readonly bars = computed(() => {
    const { winnabilityScore, winnability } = this.account();
    return [
      { label: 'Your score', score: winnabilityScore },
      { label: 'Market avg', score: winnability.marketAverage },
      { label: 'Top competitor', score: winnability.topCompetitor },
    ];
  });
}
