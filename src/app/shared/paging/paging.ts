import { Component, computed, input, output } from '@angular/core';

import { lastPage, Page } from './page';

@Component({
  selector: 'app-paging',
  template: `
    <nav [attr.aria-label]="label()">
      <span aria-live="polite">{{ range() }}</span>
      <!-- Not "disabled" at an end: a button that disables itself drops the keyboard focus. -->
      <button
        type="button"
        aria-label="Previous page"
        [attr.aria-disabled]="page() <= 1"
        (click)="move(-1)"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
          <path d="M20 12H4M10 6l-6 6 6 6" />
        </svg>
      </button>
      <button
        type="button"
        aria-label="Next page"
        [attr.aria-disabled]="page() >= last()"
        (click)="move(1)"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
          <path d="M4 12h16M14 6l6 6-6 6" />
        </svg>
      </button>
    </nav>
  `,
  styleUrl: './paging.scss',
})
export class Paging {
  readonly label = input.required<string>();
  /** The page whose rows are visible. While the next one loads, this is still the old one. */
  readonly shown = input.required<Page<unknown>>();
  /** The page in the address, which the buttons start from. */
  readonly page = input.required<number>();
  readonly pageChange = output<number>();

  protected readonly last = computed(() => lastPage(this.shown()));
  protected readonly range = computed(() => {
    const { page, size, total } = this.shown();
    const first = (page - 1) * size + 1;
    return `${first}–${Math.min(page * size, total)} of ${total}`;
  });

  protected move(step: 1 | -1): void {
    const page = this.page() + step;
    if (page >= 1 && page <= this.last()) this.pageChange.emit(page);
  }
}
