import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { Notifications } from '../notifications/notifications';
import { NAVIGATION_ITEMS } from './navigation-items';

/** Part of the visible width that one press of an arrow button moves. */
const SCROLL_STEP = 0.8;

@Component({
  selector: 'app-main-navigation',
  imports: [RouterLink],
  templateUrl: './main-navigation.html',
  styleUrl: './main-navigation.scss',
})
export class MainNavigation {
  private readonly router = inject(Router);
  private readonly notifications = inject(Notifications);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');

  protected readonly items = NAVIGATION_ITEMS;
  /** Read from the matched route, not the address, so that no section claims a not found page. */
  protected readonly currentRoutePath = computed(() => {
    this.router.lastSuccessfulNavigation();
    return this.router.routerState.snapshot.root.firstChild?.routeConfig?.path;
  });

  protected readonly overflows = signal(false);
  protected readonly atStart = signal(true);
  protected readonly atEnd = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const observer = new ResizeObserver(() => this.measure());
      // The list also changes size, when the web font arrives.
      for (const element of [this.host, this.scroller().nativeElement, this.list().nativeElement]) {
        observer.observe(element);
      }
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected measure(): void {
    const { scrollLeft, clientWidth, scrollWidth } = this.scroller().nativeElement;
    // Compared with the whole width: the arrow buttons take space only because they are shown.
    this.overflows.set(this.list().nativeElement.offsetWidth > this.host.clientWidth);
    this.atStart.set(scrollLeft <= 1);
    this.atEnd.set(scrollLeft + clientWidth >= scrollWidth - 1);
  }

  /** Browsers leave an item that is only partly visible where it is. */
  protected showFocusedItem({ target }: FocusEvent): void {
    // Not for a mouse press, which would move the item away from under the pointer.
    if (target instanceof HTMLElement && target.matches(':focus-visible')) {
      target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }
  }

  protected scroll(direction: 1 | -1): void {
    const scroller = this.scroller().nativeElement;
    scroller.scrollLeft += direction * scroller.clientWidth * SCROLL_STEP;
  }

  protected warnNoScreen(label: string): void {
    this.notifications.warning('Not available in this demo', {
      detail: `${label} has no screen yet.`,
    });
  }
}
