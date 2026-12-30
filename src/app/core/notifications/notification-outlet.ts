import {
  afterNextRender,
  afterRenderEffect,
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

  private height = 0;

  constructor() {
    keepFocus(this.list);
    const newest = computed(() => this.list().at(-1)?.id);
    // There can be more of them than fit.
    afterRenderEffect(() => {
      const card = this.host.querySelector<HTMLElement>(`#notification-${newest()}`);
      if (card) this.host.scrollTop = card.offsetTop;
    });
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
    const { offsetHeight } = this.host;
    const added = offsetHeight - this.height;
    this.height = offsetHeight;
    if (!this.outlet.isCurrent()) return;

    const { documentElement, activeElement } = this.document;
    // Not after a mouse press, which would move the page away from under the pointer, and not for a
    // whole block, which can be higher than the window.
    const control = activeElement?.matches(':focus-visible:not([tabindex="-1"])')
      ? activeElement
      : null;
    // Stays where it is when the user has scrolled away from it.
    const wasInView =
      !!control && added > 0 && !this.host.contains(control) && this.wasShown(control, added);
    documentElement.style.setProperty('--notifications-height', `${offsetHeight}px`);
    // A dialog can also have become too low for it.
    if (wasInView && (this.covers(control) || control.closest('[aria-modal="true"]'))) {
      control.scrollIntoView({ block: 'nearest' });
    }
  }

  /** Whether its middle could be seen before this grew by so many pixels at the top. */
  private wasShown(control: Element, added: number): boolean {
    const { left, top, width, height } = control.getBoundingClientRect();
    const [x, y] = [left + width / 2, top + height / 2];
    const own = this.host.getBoundingClientRect();
    const wasCovered = x > own.left && x < own.right && y > own.top + added && y < own.bottom;
    // Also finds what is under something else, but not what is scrolled out of a dialog.
    return !wasCovered && this.document.elementsFromPoint(x, y).includes(control);
  }

  private covers(control: Element): boolean {
    const own = this.host.getBoundingClientRect();
    const { top, right, bottom, left } = control.getBoundingClientRect();
    return top < own.bottom && bottom > own.top && left < own.right && right > own.left;
  }
}
