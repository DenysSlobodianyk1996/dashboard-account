import { Component, computed, DestroyRef, inject } from '@angular/core';

import { keepFocus } from '../../shared/focus/keep-focus';
import { NotificationCard } from './notification-card';
import { Notifications } from './notifications';

/**
 * Shows the notifications. Both live regions stay on the page while empty: screen readers
 * announce only what is added to a region they already know. A dialog hides the rest of the page
 * from them, so it has an outlet of its own, which replaces this one while the dialog is open.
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
  host: { tabindex: '-1' },
})
export class NotificationOutlet {
  private readonly notifications = inject(Notifications);
  private readonly outlet = this.notifications.addOutlet(this);
  private readonly list = computed(() =>
    this.outlet.isCurrent() ? this.notifications.list() : [],
  );

  protected readonly polite = computed(() => this.list().filter(({ kind }) => kind !== 'error'));
  protected readonly errors = computed(() => this.list().filter(({ kind }) => kind === 'error'));

  constructor() {
    keepFocus(this.list);
    inject(DestroyRef).onDestroy(this.outlet.remove);
  }
}
