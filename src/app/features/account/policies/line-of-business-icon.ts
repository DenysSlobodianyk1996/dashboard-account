import { Component, computed, input } from '@angular/core';

interface Icon {
  path: string;
  color: string;
}

const SHIELD = 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z';
const ICONS = new Map<string, Icon>([
  [
    'Marine Cargo',
    {
      path: 'M3 20c2 2 4 2 6 0 2 2 4 2 6 0 2 2 4 2 6 0M5 17l-2-6 9-3 9 3-2 6M6 10V6h12v4M12 3v3',
      color: 'var(--color-blue)',
    },
  ],
  ['General Liability', { path: `${SHIELD}M9 12l2 2 4-4`, color: 'var(--color-green)' }],
  [
    'Workers Comp',
    {
      path: `${SHIELD}M9 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0M7.5 17c1-2 2.5-3 4.5-3s3.5 1 4.5 3`,
      color: 'var(--color-violet-icon)',
    },
  ],
  [
    'Property',
    {
      path: 'M7 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17M7 10H4a1 1 0 0 0-1 1v10h18V11a1 1 0 0 0-1-1h-3M10 7h4M10 11h4M10 15h4',
      color: 'var(--color-yellow)',
    },
  ],
  [
    'Umbrella',
    {
      path: 'M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9zM12 12v7a2 2 0 0 0 4 0',
      color: 'var(--color-red-icon)',
    },
  ],
]);

/** A document, for the lines that the design does not draw. */
const NEUTRAL: Icon = {
  path: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  color: 'var(--color-text-muted)',
};

@Component({
  selector: 'app-line-of-business-icon',
  template: `
    <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" [style.color]="icon().color">
      <path [attr.d]="icon().path" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex-shrink: 0;
    }

    svg {
      fill: none;
      stroke: currentColor;
      stroke-width: 1.5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class LineOfBusinessIcon {
  readonly lob = input.required<string>();
  protected readonly icon = computed(() => ICONS.get(this.lob()) ?? NEUTRAL);
}
