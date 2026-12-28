import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Notifications } from '../../../core/notifications/notifications';
import { ArrowIcon } from '../../../shared/arrow-icon/arrow-icon';
import { formatShortMoney } from '../../../shared/format/short-money';
import { WinnabilityDots } from '../../../shared/winnability-dots/winnability-dots';
import type { Account } from '../account';
import { ExposureDistribution } from './exposure-distribution/exposure-distribution';

@Component({
  selector: 'app-performance-metrics',
  imports: [ArrowIcon, ExposureDistribution, RouterLink, WinnabilityDots],
  templateUrl: './performance-metrics.html',
  styleUrl: './performance-metrics.scss',
})
export class PerformanceMetrics {
  protected readonly notifications = inject(Notifications);

  readonly account = input.required<Account>();

  protected readonly growth = computed(() => {
    const { ratePercent, actual, target } = this.account().premiumGrowth;
    return {
      // Without a minus sign, because the words already say that it is a decrease.
      change: `${Math.abs(ratePercent)}%`,
      direction: describeDirection(ratePercent),
      premiums: `${formatShortMoney(actual)} vs ${formatShortMoney(target)} target`,
    };
  });
}

function describeDirection(ratePercent: number): string {
  if (ratePercent === 0) return 'YoY change';
  return ratePercent > 0 ? 'YoY increase' : 'YoY decrease';
}
