import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { RowMenu } from '../../../shared/row-menu/row-menu';

/** The three-dot menu of a table row about an account. */
@Component({
  selector: 'app-account-menu',
  imports: [RowMenu],
  template: `<app-row-menu [rowName]="accountName()" action="Open account" (chosen)="open()" />`,
})
export class AccountMenu {
  private readonly router = inject(Router);

  readonly accountId = input.required<number>();
  readonly accountName = input.required<string>();

  protected open(): void {
    void this.router.navigate(['/accounts', this.accountId()]);
  }
}
