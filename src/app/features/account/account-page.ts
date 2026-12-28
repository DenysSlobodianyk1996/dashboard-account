import { Component, computed, input } from '@angular/core';

import type { AccountLoad } from './account-load';

@Component({
  selector: 'app-account-page',
  template: `<h1>{{ name() }}</h1>`,
  styles: `
    :host {
      display: block;
      padding: var(--space-24);
    }
  `,
})
export class AccountPage {
  readonly accountLoad = input.required<AccountLoad>();

  protected readonly name = computed(() => {
    const load = this.accountLoad();
    return load.status === 'found' ? load.account.name : '';
  });
}
