import { Component, computed, input } from '@angular/core';

import { describeRangeGoal, labelSide, type RangeGoal } from './portfolio-goal';

/** A percentage on a bar with coloured ranges. Screen readers get all of it as one sentence. */
@Component({
  selector: 'app-range-goal-bar',
  template: `
    @let shown = view();
    <div class="goal" role="img" [attr.aria-label]="shown.inWords">
      <div [class]="['label', side(shown.targetPosition)]" [style.--at.%]="shown.targetPosition">
        Target {{ shown.target }}
      </div>
      <div class="bar">
        <div class="ranges">
          @for (range of shown.ranges; track $index) {
            <span [class]="range.colour" [style.width.%]="range.width"></span>
          }
        </div>
        <span class="marker" [style.--at.%]="shown.position"></span>
        <span
          [class]="['value', side(shown.position)]"
          [class.on-red]="shown.valueOnRed"
          [style.--at.%]="shown.position"
          >{{ shown.value }}</span
        >
      </div>
      <div
        [class]="['label', 'comparison', shown.colour + '-text', side(shown.position)]"
        [style.--at.%]="shown.position"
      >
        {{ shown.comparison }}
      </div>
    </div>
  `,
  styleUrl: './range-goal-bar.scss',
})
export class RangeGoalBar {
  readonly goal = input.required<RangeGoal>();
  protected readonly view = computed(() => describeRangeGoal(this.goal()));
  protected readonly side = labelSide;
}
