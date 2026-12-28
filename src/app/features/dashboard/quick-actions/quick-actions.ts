import { Component, inject } from '@angular/core';

import { Notifications } from '../../../core/notifications/notifications';

@Component({
  selector: 'app-quick-actions',
  template: `
    <section class="card" aria-labelledby="quick-actions-heading">
      <h2 id="quick-actions-heading">Quick actions</h2>
      <div class="actions">
        @for (action of actions; track action) {
          <button
            class="button button-primary"
            type="button"
            (click)="notifications.notAvailable(action)"
          >
            {{ action }}
          </button>
        }
      </div>
    </section>
  `,
  styles: `
    .actions {
      display: grid;
      gap: var(--space-8);
      margin-top: 20px;
    }
  `,
})
export class QuickActions {
  protected readonly notifications = inject(Notifications);
  protected readonly actions = [
    'New Submission',
    'Quote Builder',
    'Risk Models',
    'Documents Upload',
  ];
}
