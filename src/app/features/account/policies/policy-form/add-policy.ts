import { Component, computed, inject, input } from '@angular/core';

import type { Account } from '../../account';
import { type AccountLoad, accountOf } from '../../account-load';
import { AccountStore } from '../../account-store';
import type { PolicyFields } from '../with-policies';
import { PolicyDialog } from './policy-dialog';
import { PolicyForm } from './policy-form';
import { PolicySave } from './policy-save';

/** The form for a new policy, at its own address. */
@Component({
  selector: 'app-add-policy',
  imports: [PolicyDialog, PolicyForm],
  template: `
    @if (account(); as account) {
      <app-policy-dialog
        heading="Add policy"
        returnFocusTo="add-policy"
        [accountName]="account.name"
        [locked]="policySave.saving()"
        (closed)="policySave.close(account)"
      >
        <app-policy-form
          submitLabel="Add policy"
          [saving]="policySave.saving()"
          (submitted)="save($event, account)"
          (cancelled)="policySave.close(account)"
        />
      </app-policy-dialog>
    }
  `,
})
export class AddPolicy {
  private readonly store = inject(AccountStore);

  readonly accountLoad = input.required<AccountLoad>();

  protected readonly account = computed(() => accountOf(this.accountLoad()));
  protected readonly policySave = new PolicySave({
    notificationKey: 'add-policy',
    savedTitle: 'Policy added',
    savedDetail: (name) => `${name} is now in the list.`,
  });

  protected save(fields: PolicyFields, account: Account): void {
    this.policySave.start(this.store.addPolicy(account.id, fields), account);
  }
}
