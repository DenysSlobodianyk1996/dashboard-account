import { Component, computed, input, output } from '@angular/core';

import { keepFocus } from '../focus/keep-focus';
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
  /** Of the heading in the error state. One below the heading of the block. */
  readonly headingLevel = input(3);
  readonly retry = output();

  protected readonly rows = computed(() => Array.from({ length: this.skeletonRows() }));
  protected readonly refreshing = computed(() => {
    const load = this.load();
    return load.status === 'loaded' && !!load.refreshing;
  });

  constructor() {
    keepFocus(() => [this.load(), this.isEmpty()]);
  }
}
