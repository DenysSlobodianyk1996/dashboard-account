import {
  afterRenderEffect,
  Component,
  computed,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';

import { StatePanel } from '../state-panel/state-panel';
import type { Load } from './load';

/**
 * Shows the content of a block once it is loaded, and until then the loading or the error state.
 * An element with the attribute `whenEmpty` takes the place of the content when `isEmpty` is set.
 */
@Component({
  selector: 'app-load-state',
  imports: [StatePanel],
  templateUrl: './load-state.html',
  styleUrl: './load-state.scss',
  host: {
    tabindex: '-1',
    '[class.refreshing]': 'refreshing()',
    '[attr.aria-busy]': 'refreshing()',
    '(focusin)': 'focused = $event.target',
  },
})
export class LoadState {
  readonly load = input.required<Load<unknown>>();
  readonly isEmpty = input(false);
  /** Said to screen readers, such as "Loading news". */
  readonly loadingText = input.required<string>();
  /** Such as "News could not be loaded". */
  readonly failedText = input.required<string>();
  /** About as many as the content will have, so that little moves when it arrives. */
  readonly skeletonRows = input(4);
  readonly retry = output();

  protected readonly rows = computed(() => Array.from({ length: this.skeletonRows() }));
  protected readonly refreshing = computed(() => {
    const load = this.load();
    return load.status === 'loaded' && !!load.refreshing;
  });
  /** The last element inside that had the keyboard focus. */
  protected focused: EventTarget | null = null;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const document = inject(DOCUMENT);
    afterRenderEffect(() => {
      this.load();
      // An element that disappears, such as "Try again", would take the focus with it.
      const wasRemoved = this.focused instanceof Node && !this.focused.isConnected;
      if (wasRemoved && document.activeElement === document.body) {
        host.focus({ preventScroll: true });
      }
    });
  }
}
