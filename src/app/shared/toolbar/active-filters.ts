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

import { chooseFilters, type FilterGroup, type Filters } from './filters';

interface ActiveFilter<F> {
  label: string;
  /** The filters without this one. */
  rest: F;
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
        (click)="clear()"
      >
        Clear all
      </button>
    }
  `,
  styleUrl: './active-filters.scss',
  host: { '[class.none]': 'active().length === 0' },
})
export class ActiveFilters<F extends Filters<F>> {
  readonly groups = input.required<readonly FilterGroup<F>[]>();
  readonly filters = input.required<NoInfer<F>>();
  readonly filtersChange = output<F>();
  /** The last filter disappeared while it had the keyboard focus, which now needs a new place. */
  readonly focusLost = output();

  protected readonly active = computed((): ActiveFilter<F>[] => {
    const filters = this.filters();
    return this.groups().flatMap(({ name, label, options }) =>
      options
        .filter(({ value }) => filters[name].includes(value))
        .map((option) => ({
          label: `${label}: ${option.label}`,
          rest: { ...filters, [name]: filters[name].filter((other) => other !== option.value) },
        })),
    );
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

  protected clear(): void {
    this.filtersChange.emit(chooseFilters(this.groups(), () => false));
  }
}
