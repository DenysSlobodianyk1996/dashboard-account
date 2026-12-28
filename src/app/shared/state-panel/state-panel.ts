import { Component, input } from '@angular/core';

/** Takes the place of a whole page that cannot be shown. The content is what to do next. */
@Component({
  selector: 'app-state-panel',
  template: `
    <svg [class]="kind()" aria-hidden="true" width="44" height="44" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v6M12 16.5v.5" />
    </svg>
    <h1>{{ heading() }}</h1>
    <p>{{ detail() }}</p>
    <ng-content />
  `,
  styleUrl: './state-panel.scss',
})
export class StatePanel {
  readonly kind = input.required<'warning' | 'error'>();
  readonly heading = input.required<string>();
  readonly detail = input.required<string>();
}
