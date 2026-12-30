import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
} from '@angular/core';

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
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly notifications = inject(Notifications);
  private readonly outlet = this.notifications.addOutlet(this);
  private readonly list = computed(() =>
    this.outlet.isCurrent() ? this.notifications.list() : [],
  );

  protected readonly polite = computed(() => this.list().filter(({ kind }) => kind !== 'error'));
  protected readonly errors = computed(() => this.list().filter(({ kind }) => kind === 'error'));

  constructor() {
    keepFocus(this.list);
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(this.outlet.remove);
    afterNextRender(() => {
      const observer = new ResizeObserver(() => this.makeRoom());
      observer.observe(this.host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  /** Lets the page and the dialogs keep their controls above the notifications. */
  private makeRoom(): void {
    if (!this.outlet.isCurrent()) return;
    const { documentElement, activeElement } = this.document;
    documentElement.style.setProperty('--notifications-height', `${this.host.offsetHeight}px`);
    // It may have just been covered. Not after a mouse press, which would move the page away from
    // under the pointer, and not for a whole block, which can be higher than the window.
    if (activeElement?.matches(':focus-visible:not([tabindex="-1"])')) {
      activeElement.scrollIntoView({ block: 'nearest' });
    }
  }
}
