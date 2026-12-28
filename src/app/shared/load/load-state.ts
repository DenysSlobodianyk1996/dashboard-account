import { Component, computed, ElementRef, inject, input, output } from '@angular/core';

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
  host: { tabindex: '-1' },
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
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected tryAgain(): void {
    // The button is about to disappear, and the keyboard focus would be lost with it.
    this.host.focus({ preventScroll: true });
    this.retry.emit();
  }
}
