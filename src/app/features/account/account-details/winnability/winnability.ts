import { Component, computed, input } from '@angular/core';

import { WinnabilityDots } from '../../../../shared/winnability-dots/winnability-dots';
import type { Account } from '../../account';
import { Recommendations } from '../recommendations/recommendations';
import { FactorList } from './factor-list';
import { rankFactors } from './factors';
import { PositionChart } from './position-chart';
import { TrendChart } from './trend-chart';

@Component({
  selector: 'app-winnability',
  imports: [FactorList, PositionChart, Recommendations, TrendChart, WinnabilityDots],
  template: `
    <!-- Focusable, so that a link to this section also moves the keyboard here. -->
    <section id="winnability" aria-labelledby="winnability-heading" tabindex="-1">
      <h3 id="winnability-heading">Winnability</h3>
      <div class="blocks">
        <div class="overview">
          <div class="nested-card">
            <h4>Overall Score</h4>
            <div class="score">
              <span class="value">{{ account().winnabilityScore }}%</span>
              <span class="rating">
                <app-winnability-dots [rating]="account().winnabilityRating" />
                {{ account().winnabilityRating }}
              </span>
            </div>
          </div>
          <div class="nested-card">
            <h4>Historical trend</h4>
            <app-trend-chart [trend]="account().winnability.trend" />
          </div>
          <div class="nested-card">
            <h4>Position</h4>
            <app-position-chart [account]="account()" />
          </div>
        </div>
        <div class="factors">
          <app-factor-list direction="increasing" [factors]="factors().increasing" />
          <app-factor-list direction="decreasing" [factors]="factors().decreasing" />
        </div>
        <app-recommendations [account]="account()" />
      </div>
    </section>
  `,
  styleUrl: './winnability.scss',
})
export class Winnability {
  readonly account = input.required<Account>();

  protected readonly factors = computed(() => rankFactors(this.account().winnability.factors));
}
