import { Component } from '@angular/core';

/** Ends the text of a `.text-link`. */
@Component({
  selector: 'app-arrow-icon',
  template: `
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24">
      <path d="M4 12h16M14 6l6 6-6 6" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
    }

    svg {
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class ArrowIcon {}
