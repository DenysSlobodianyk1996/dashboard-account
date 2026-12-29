import { Component, computed, inject, input, viewChild } from '@angular/core';

import { type AccountLoad, accountOf } from '../../account-load';
import { PolicyChanges } from '../policy-changes';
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
        (closed)="policySave.close()"
      >
        <app-policy-form
          submitLabel="Add policy"
          [saving]="policySave.saving()"
          (submitted)="policySave.start($event)"
          (cancelled)="policySave.close()"
        />
      </app-policy-dialog>
    }
  `,
})
export class AddPolicy {
  readonly accountLoad = input.required<AccountLoad>();

  protected readonly account = computed(() => accountOf(this.accountLoad()));
  private readonly form = viewChild(PolicyForm);
  private readonly newId = inject(PolicyChanges).newId();
  protected readonly policySave = new PolicySave({
    account: this.account,
    policyId: () => this.newId,
    form: this.form,
  });
}
