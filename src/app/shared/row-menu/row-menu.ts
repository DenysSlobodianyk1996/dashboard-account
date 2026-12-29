import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import type { ConnectedPosition } from '@angular/cdk/overlay';
import { Component, input, output } from '@angular/core';

const END_ALIGNED = { originX: 'end', overlayX: 'end' } as const;
const BELOW_OR_ABOVE: ConnectedPosition[] = [
  { ...END_ALIGNED, originY: 'bottom', overlayY: 'top' },
  { ...END_ALIGNED, originY: 'top', overlayY: 'bottom' },
];

/** The three-dot menu of a table row, with its only action. */
@Component({
  selector: 'app-row-menu',
  imports: [CdkMenu, CdkMenuItem, CdkMenuTrigger],
  template: `
    <button
      class="trigger"
      type="button"
      [attr.id]="triggerId()"
      [attr.aria-label]="'Actions for ' + rowName()"
      [cdkMenuTriggerFor]="menu"
      [cdkMenuPosition]="positions"
    >
      <span class="circle">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
          <circle cx="12" cy="6" r="1.75" />
          <circle cx="12" cy="12" r="1.75" />
          <circle cx="12" cy="18" r="1.75" />
        </svg>
      </span>
    </button>
    <ng-template #menu>
      <div cdkMenu class="menu" [attr.aria-label]="'Actions for ' + rowName()">
        <!-- Not a link: the menu closes on Space without following it. -->
        <button cdkMenuItem class="menu-item" type="button" (cdkMenuItemTriggered)="chosen.emit()">
          {{ action() }}
        </button>
      </div>
    </ng-template>
  `,
  styleUrl: './row-menu.scss',
})
export class RowMenu {
  /** What the row is about, such as "GreenField Energy Ltd". */
  readonly rowName = input.required<string>();
  /** Such as "Open account". */
  readonly action = input.required<string>();
  /** The id of the button, for whoever has to find it again. */
  readonly triggerId = input<string>();
  readonly chosen = output();

  protected readonly positions = BELOW_OR_ABOVE;
}
