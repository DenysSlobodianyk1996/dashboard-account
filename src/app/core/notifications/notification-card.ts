import { Component, computed, effect, inject, input, signal } from '@angular/core';

import { Notification, NotificationAction, Notifications } from './notifications';

const VISIBLE_FOR_MS = 6_000;

@Component({
  selector: 'app-notification-card',
  templateUrl: './notification-card.html',
  styleUrl: './notification-card.scss',
  host: {
    '[id]': "'notification-' + notification().id",
    '[class]': 'notification().kind',
    '(mouseenter)': 'hovered.set(true)',
    '(mouseleave)': 'hovered.set(false)',
    '(focusin)': 'focused.set(true)',
    '(focusout)': 'focused.set(false)',
  },
})
export class NotificationCard {
  readonly notification = input.required<Notification>();

  private readonly notifications = inject(Notifications);

  protected readonly hovered = signal(false);
  protected readonly focused = signal(false);
  private readonly countingDown = computed(
    () => this.notification().kind !== 'error' && !this.hovered() && !this.focused(),
  );
  private remainingMs = VISIBLE_FOR_MS;

  constructor() {
    effect((onCleanup) => {
      if (!this.countingDown()) return;

      const startedAt = performance.now();
      const timer = setTimeout(() => this.dismiss(), this.remainingMs);
      onCleanup(() => {
        clearTimeout(timer);
        this.remainingMs -= performance.now() - startedAt;
      });
    });
  }

  protected dismiss(): void {
    this.notifications.dismiss(this.notification().id);
  }

  protected runAction(action: NotificationAction): void {
    this.dismiss();
    action.run();
  }
}
