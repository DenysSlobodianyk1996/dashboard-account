import { Component, computed, ElementRef, inject, input } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';

import { keepFocus } from '../../shared/focus/keep-focus';
import { makeFocusable } from '../../shared/focus/make-focusable';
import { StatePanel } from '../../shared/state-panel/state-panel';
import type { AccountLoad } from './account-load';

/** Holds every page of one account. Those pages open only when the account is loaded. */
@Component({
  selector: 'app-account-layout',
  imports: [RouterLink, RouterOutlet, StatePanel],
  template: `
    @let load = accountLoad();
    @switch (load.status) {
      @case ('found') {
        <router-outlet />
      }
      @case ('not-found') {
        <app-state-panel
          kind="warning"
          heading="This account does not exist"
          detail="The link may be old or mistyped."
        >
          <a class="button button-primary" routerLink="/dashboard">Go to Dashboard</a>
        </app-state-panel>
      }
      @case ('failed') {
        <app-state-panel
          kind="error"
          heading="This account could not be loaded"
          [detail]="load.reason"
        >
          <button class="button" type="button" (click)="retry()">
            {{ retrying() ? 'Trying again…' : 'Try again' }}
          </button>
        </app-state-panel>
      }
    }
  `,
})
export class AccountLayout {
  readonly accountLoad = input.required<AccountLoad>();

  private readonly router = inject(Router);
  protected readonly retrying = computed(() => this.router.currentNavigation() !== null);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // "Try again" is gone once the account is there.
    keepFocus(this.accountLoad, () => {
      const main = host.closest('main');
      return main && makeFocusable(main);
    });
  }

  protected retry(): void {
    void this.router.navigateByUrl(this.router.url, { onSameUrlNavigation: 'reload' });
  }
}
