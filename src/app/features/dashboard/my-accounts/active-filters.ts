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

import { AccountFilters, NO_FILTERS, STATUS_LABELS } from './my-accounts-options';

interface ActiveFilter {
  label: string;
  /** The filters without this one. */
  rest: AccountFilters;
}

/** One button for each filter that is on, to remove it, and one to remove them all. */
@Component({
  selector: 'app-active-filters',
  template: `
    @for (filter of active(); track filter.label) {
      <button
        class="button button-quiet"
        type="button"
        [attr.aria-label]="'Remove filter ' + filter.label"
        (focus)="focused = { button: $event.target, index: $index }"
        (click)="filtersChange.emit(filter.rest)"
      >
        {{ filter.label }}
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    }
    @if (active().length > 0) {
      <button
        class="button clear"
        type="button"
        (focus)="focused = { button: $event.target, index: active().length }"
        (click)="filtersChange.emit(noFilters)"
      >
        Clear all
      </button>
    }
  `,
  styleUrl: './active-filters.scss',
  host: { '[class.none]': 'active().length === 0' },
})
export class ActiveFilters {
  readonly filters = input.required<AccountFilters>();
  readonly filtersChange = output<AccountFilters>();
  /** The last filter disappeared while it had the keyboard focus, which now needs a new place. */
  readonly focusLost = output();

  protected readonly noFilters = NO_FILTERS;
  protected readonly active = computed((): ActiveFilter[] => {
    const filters = this.filters();
    const { statuses, appetites } = filters;
    return [
      ...statuses.map((status) => ({
        label: `Status: ${STATUS_LABELS[status]}`,
        rest: { ...filters, statuses: statuses.filter((other) => other !== status) },
      })),
      ...appetites.map((appetite) => ({
        label: `Appetite: ${appetite}`,
        rest: { ...filters, appetites: appetites.filter((other) => other !== appetite) },
      })),
    ];
  });

  /** The last button that had the keyboard focus, and its position. */
  protected focused: { button: EventTarget | null; index: number } | null = null;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const document = inject(DOCUMENT);
    afterRenderEffect(() => {
      const count = this.active().length;
      const { button, index } = this.focused ?? {};
      if (index === undefined || !(button instanceof Node) || button.isConnected) return;
      this.focused = null;
      if (document.activeElement !== document.body) return;
      // The one that took its place, or else the last one.
      const next = host.querySelectorAll('button')[Math.min(index, count - 1)];
      if (next) next.focus();
      else this.focusLost.emit();
    });
  }
}
