import { Component, computed, input } from '@angular/core';

import { type AmountGoal, describeAmountGoal } from './portfolio-goal';

/** How much of an amount is reached. Screen readers get all of it from the progress bar. */
@Component({
  selector: 'app-amount-goal-bar',
  template: `
    @let shown = view();
    <div class="progress">
      <div
        class="track"
        role="progressbar"
        aria-valuemin="0"
        aria-valuemax="100"
        [attr.aria-label]="goal().name"
        [attr.aria-valuenow]="filled()"
        [attr.aria-valuetext]="
          shown.value + ' of ' + shown.target + ', ' + shown.percent + '% of target'
        "
      >
        <div class="fill" [style.width.%]="filled()">{{ shown.value }}</div>
      </div>
      <span class="target" aria-hidden="true">{{ shown.target }}</span>
    </div>
    <p aria-hidden="true">{{ shown.percent }}% of target</p>
  `,
  styleUrl: './amount-goal-bar.scss',
})
export class AmountGoalBar {
  readonly goal = input.required<AmountGoal>();
  protected readonly view = computed(() => describeAmountGoal(this.goal()));
  /** The bar is full at the target, also when the amount goes beyond it. */
  protected readonly filled = computed(() => Math.min(this.view().percent, 100));
}
