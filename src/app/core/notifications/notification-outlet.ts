import { Component, computed, inject } from '@angular/core';

import { NotificationCard } from './notification-card';
import { Notifications } from './notifications';

/**
 * Shows the notifications. Both live regions stay on the page while empty: screen readers
 * announce only what is added to a region they already know.
 */
@Component({
  selector: 'app-notification-outlet',
  imports: [NotificationCard],
  template: `
    <div role="status" aria-atomic="false">
      @for (notification of polite(); track notification.id) {
        <app-notification-card [notification]="notification" />
      }
    </div>
    <div role="alert" aria-atomic="false">
      @for (notification of errors(); track notification.id) {
        <app-notification-card [notification]="notification" />
      }
    </div>
  `,
  styleUrl: './notification-outlet.scss',
})
export class NotificationOutlet {
  private readonly list = inject(Notifications).list;

  protected readonly polite = computed(() => this.list().filter(({ kind }) => kind !== 'error'));
  protected readonly errors = computed(() => this.list().filter(({ kind }) => kind === 'error'));
}
