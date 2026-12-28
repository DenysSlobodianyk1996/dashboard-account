import { Component, computed, input } from '@angular/core';

import type { Winnability } from '../../account';
import { drawTrend } from './trend';

@Component({
  selector: 'app-trend-chart',
  template: `
    @let shown = chart();
    <svg role="img" viewBox="0 0 300 84" [attr.aria-label]="shown.description">
      <polyline [attr.points]="line()" />
      @for (label of shown.labels; track label.x; let first = $first, last = $last) {
        <!-- The outer labels end with the chart instead of being cut off by it. -->
        <text
          y="78"
          [attr.x]="last ? 300 : first ? 0 : label.x"
          [attr.text-anchor]="last ? 'end' : first ? 'start' : 'middle'"
        >
          {{ label.text }}
        </text>
      }
    </svg>
  `,
  styles: `
    svg {
      display: block;
      width: 100%;
      margin-top: var(--space-8);
    }

    polyline {
      fill: none;
      stroke: var(--color-blue);
      stroke-width: 3;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    text {
      fill: var(--color-text-muted);
      font-size: var(--font-size-secondary);
    }
  `,
})
export class TrendChart {
  readonly trend = input.required<Winnability['trend']>();

  protected readonly chart = computed(() => drawTrend(this.trend()));
  protected readonly line = computed(() =>
    this.chart()
      .points.map(({ x, y }) => `${x},${y}`)
      .join(' '),
  );
}
