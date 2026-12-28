import { booleanAttribute, Component, input } from '@angular/core';

const EXCLAMATION = 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v6M12 16.5v.5';
const ICONS = {
  warning: EXCLAMATION,
  error: EXCLAMATION,
  empty: 'M3 13l3-9h12l3 9v7H3zM3 13h5l1.5 3h5l1.5-3h5',
  noMatch: 'M4 11a7 7 0 1 0 14 0 7 7 0 1 0-14 0M16 16l5 5',
};

/**
 * Takes the place of a whole page, or of the content of one block, that cannot be shown.
 * The content is what to do next.
 */
@Component({
  selector: 'app-state-panel',
  template: `
    <svg [class]="kind()" aria-hidden="true" width="44" height="44" viewBox="0 0 24 24">
      <path [attr.d]="icons[kind()]" />
    </svg>
    @if (inBlock()) {
      <h3 [attr.aria-level]="headingLevel()">{{ heading() }}</h3>
    } @else {
      <h1>{{ heading() }}</h1>
    }
    <p>{{ detail() }}</p>
    <ng-content />
  `,
  styleUrl: './state-panel.scss',
  host: { '[class.in-block]': 'inBlock()' },
})
export class StatePanel {
  readonly kind = input.required<keyof typeof ICONS>();
  readonly heading = input.required<string>();
  readonly detail = input.required<string>();
  /** Set inside a block, which already has its own card and heading. */
  readonly inBlock = input(false, { transform: booleanAttribute });

  /** Of the heading inside a block. One below the heading of the block. */
  readonly headingLevel = input(3);

  protected readonly icons = ICONS;
}
