import { CdkMenu, CdkMenuItemRadio, CdkMenuTrigger } from '@angular/cdk/menu';
import type { ConnectedPosition } from '@angular/cdk/overlay';
import { Component, computed, input, output } from '@angular/core';

import type { Option } from './filters';

/** In the same places as the Filter and Sort panels. */
export const MENU_POSITIONS = (['start', 'end'] as const).flatMap((edge): ConnectedPosition[] => [
  { originX: edge, overlayX: edge, originY: 'bottom', overlayY: 'top', offsetY: 8 },
  { originX: edge, overlayX: edge, originY: 'top', overlayY: 'bottom', offsetY: -8 },
]);

/** The Group button with its menu. Unlike filters and the sort, a choice applies at once. */
@Component({
  selector: 'app-group-menu',
  imports: [CdkMenu, CdkMenuItemRadio, CdkMenuTrigger],
  template: `
    <button class="button" type="button" [cdkMenuTriggerFor]="menu" [cdkMenuPosition]="positions">
      Group
    </button>
    <ng-template #menu>
      <div cdkMenu class="menu" [attr.aria-label]="menuLabel()">
        @for (option of options(); track option.value) {
          <button
            cdkMenuItemRadio
            class="menu-item"
            type="button"
            [cdkMenuItemChecked]="option.value === group()"
            (cdkMenuItemTriggered)="choose(option.value)"
          >
            {{ option.label }}
            @if (option.value === group()) {
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
                <path d="M5 12l5 5 9-10" />
              </svg>
            }
          </button>
        }
      </div>
    </ng-template>
  `,
  styleUrl: './group-menu.scss',
})
export class GroupMenu<G extends string> {
  /** Names the menu, such as "Group accounts". */
  readonly menuLabel = input.required<string>();
  readonly groupings = input.required<readonly Option<G>[]>();
  readonly group = input.required<G | null>();
  readonly groupChange = output<G | null>();

  protected readonly options = computed((): { value: G | null; label: string }[] => [
    { value: null, label: 'No grouping' },
    ...this.groupings(),
  ]);
  protected readonly positions = MENU_POSITIONS;

  protected choose(group: G | null): void {
    // The same choice again must not lead back to the first page.
    if (group !== this.group()) this.groupChange.emit(group);
  }
}
