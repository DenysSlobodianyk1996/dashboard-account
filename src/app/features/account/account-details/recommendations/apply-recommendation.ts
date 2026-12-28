import { Component, computed, inject, input } from '@angular/core';

import { RoleStore } from '../../../../core/role/role-store';
import { keepFocus } from '../../../../shared/focus/keep-focus';
import type { Account } from '../../account';
import { AppliedRecommendations } from './applied-recommendations';
import type { Recommendation } from './with-recommendations';

/** "Applied", or before that the button for it, which a Viewer does not see. */
@Component({
  selector: 'app-apply-recommendation',
  template: `
    @if (recommendation().applied) {
      <span class="applied">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
          <path d="M5 12l5 5 9-10" />
        </svg>
        Applied
      </span>
    } @else if (isUnderwriter()) {
      <!-- Not disabled while saving, because a disabled button would lose the keyboard focus. -->
      <button
        class="button"
        type="button"
        [attr.aria-label]="label() + ': ' + recommendation().title"
        [attr.aria-disabled]="saving() || null"
        [attr.aria-busy]="saving() || null"
        (click)="applied.apply(recommendation(), account())"
      >
        @if (saving()) {
          <svg class="spinner" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
            <path d="M12 3a9 9 0 1 1-9 9" />
          </svg>
        }
        {{ label() }}
      </button>
    }
  `,
  styleUrl: './apply-recommendation.scss',
  host: { tabindex: '-1' },
})
export class ApplyRecommendation {
  protected readonly applied = inject(AppliedRecommendations);
  protected readonly isUnderwriter = inject(RoleStore).isUnderwriter;

  readonly recommendation = input.required<Recommendation>();
  readonly account = input.required<Account>();

  protected readonly saving = computed(() =>
    this.applied.savingIds().includes(this.recommendation().id),
  );

  protected readonly label = computed(() => (this.saving() ? 'Saving…' : 'Apply'));

  constructor() {
    keepFocus(this.recommendation);
  }
}
