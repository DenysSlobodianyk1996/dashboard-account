import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import type { ConnectedPosition } from '@angular/cdk/overlay';
import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';

const END_ALIGNED = { originX: 'end', overlayX: 'end' } as const;
const BELOW_OR_ABOVE: ConnectedPosition[] = [
  { ...END_ALIGNED, originY: 'bottom', overlayY: 'top' },
  { ...END_ALIGNED, originY: 'top', overlayY: 'bottom' },
];

/** The three-dot menu of a table row about an account. */
@Component({
  selector: 'app-account-menu',
  imports: [CdkMenu, CdkMenuItem, CdkMenuTrigger],
  template: `
    <button
      class="trigger"
      type="button"
      [attr.aria-label]="'Actions for ' + accountName()"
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
      <div cdkMenu class="menu" [attr.aria-label]="'Actions for ' + accountName()">
        <!-- Not a link: the menu closes on Space without following it. -->
        <button cdkMenuItem class="menu-item" type="button" (cdkMenuItemTriggered)="open()">
          Open account
        </button>
      </div>
    </ng-template>
  `,
  styleUrl: './account-menu.scss',
})
export class AccountMenu {
  private readonly router = inject(Router);

  readonly accountId = input.required<number>();
  readonly accountName = input.required<string>();

  protected readonly positions = BELOW_OR_ABOVE;

  protected open(): void {
    void this.router.navigate(['/accounts', this.accountId()]);
  }
}
