import { Component, input } from '@angular/core';

import type { Account } from '../account';
import { ExposureDistribution } from './exposure-distribution/exposure-distribution';

@Component({
  selector: 'app-performance-metrics',
  imports: [ExposureDistribution],
  template: `
    <section aria-labelledby="performance-metrics-heading">
      <div class="section-heading">
        <h2 id="performance-metrics-heading">Performance Metrics</h2>
      </div>
      <div class="metrics">
        <div class="card"><h3>Winnability</h3></div>
        <div class="card"><h3>Loss Ratio</h3></div>
        <div class="card"><h3>Premium Growth</h3></div>
        <app-exposure-distribution [account]="account()" />
      </div>
    </section>
  `,
  styleUrl: './performance-metrics.scss',
})
export class PerformanceMetrics {
  readonly account = input.required<Account>();
}
