import { CdkMenu, CdkMenuItemRadio, CdkMenuTrigger } from '@angular/cdk/menu';
import type { ConnectedPosition } from '@angular/cdk/overlay';
import { Component, input, output } from '@angular/core';

import { ACCOUNT_GROUPINGS, AccountGrouping, GROUPING_LABELS } from './my-accounts-options';

/** In the same places as the Filter and Sort panels. */
const POSITIONS = (['start', 'end'] as const).flatMap((edge): ConnectedPosition[] => [
  { originX: edge, overlayX: edge, originY: 'bottom', overlayY: 'top', offsetY: 8 },
  { originX: edge, overlayX: edge, originY: 'top', overlayY: 'bottom', offsetY: -8 },
]);

/** The Group button with its menu. Unlike filters and the sort, a choice applies at once. */
@Component({
  selector: 'app-account-group-menu',
  imports: [CdkMenu, CdkMenuItemRadio, CdkMenuTrigger],
  template: `
    <button class="button" type="button" [cdkMenuTriggerFor]="menu" [cdkMenuPosition]="positions">
      Group
    </button>
    <ng-template #menu>
      <div cdkMenu class="menu" aria-label="Group accounts">
        @for (option of options; track option) {
          <button
            cdkMenuItemRadio
            class="menu-item"
            type="button"
            [cdkMenuItemChecked]="option === group()"
            (cdkMenuItemTriggered)="choose(option)"
          >
            {{ option ? labels[option] : 'No grouping' }}
            @if (option === group()) {
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
                <path d="M5 12l5 5 9-10" />
              </svg>
            }
          </button>
        }
      </div>
    </ng-template>
  `,
  styleUrl: './account-group-menu.scss',
})
export class AccountGroupMenu {
  readonly group = input.required<AccountGrouping | null>();
  readonly groupChange = output<AccountGrouping | null>();

  protected readonly options = [null, ...ACCOUNT_GROUPINGS];
  protected readonly labels = GROUPING_LABELS;
  protected readonly positions = POSITIONS;

  protected choose(group: AccountGrouping | null): void {
    // The same choice again must not lead back to the first page.
    if (group !== this.group()) this.groupChange.emit(group);
  }
}
