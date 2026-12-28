import { Component, computed, input } from '@angular/core';

import type { Account, LifecycleStage } from '../account';

const STAGES: LifecycleStage[] = ['Submitted', 'Review', 'Quote', 'Bind', 'Issue', 'Renew'];

@Component({
  selector: 'app-account-status',
  template: `
    <section aria-labelledby="account-status-heading">
      <div class="section-heading">
        <h2 id="account-status-heading">Account Status</h2>
      </div>
      <div class="card">
        <ol>
          @for (stage of stages(); track stage.name) {
            <li [class.complete]="stage.complete" [attr.aria-current]="stage.current">
              <span class="circle">
                <svg
                  role="img"
                  [attr.aria-label]="stage.complete ? 'Complete' : 'Not started'"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                >
                  @if (stage.complete) {
                    <path d="M5 12l5 5 9-10" />
                  }
                </svg>
              </span>
              {{ stage.name }}
            </li>
          }
        </ol>
      </div>
    </section>
  `,
  styleUrl: './account-status.scss',
})
export class AccountStatus {
  readonly account = input.required<Account>();

  protected readonly stages = computed(() => {
    const reached = STAGES.indexOf(this.account().lifecycleStage);
    return STAGES.map((name, index) => ({
      name,
      complete: index <= reached,
      current: index === reached ? 'step' : null,
    }));
  });
}
