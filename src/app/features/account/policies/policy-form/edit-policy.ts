import { Component, computed, inject, input, viewChild } from '@angular/core';

import { LoadState } from '../../../../shared/load/load-state';
import { StatePanel } from '../../../../shared/state-panel/state-panel';
import { type AccountLoad, accountOf } from '../../account-load';
import { AccountStore } from '../../account-store';
import { isUnsaved } from '../policy-changes';
import { PolicyDialog } from './policy-dialog';
import { PolicyForm } from './policy-form';
import { PolicySave } from './policy-save';

/** The form for a policy that exists, at its own address. */
@Component({
  selector: 'app-edit-policy',
  imports: [LoadState, PolicyDialog, PolicyForm, StatePanel],
  template: `
    @if (account(); as account) {
      <app-policy-dialog
        heading="Edit policy"
        [returnFocusTo]="'policy-menu-' + policyId()"
        [accountName]="account.name"
        [locked]="policySave.saving()"
        (closed)="policySave.close()"
      >
        <app-load-state
          [load]="store.policiesLoad()"
          [isEmpty]="found().length === 0"
          [headingLevel]="2"
          loadingText="Loading the policy"
          failedText="The policy could not be loaded"
          (retry)="store.loadPolicies(account.id)"
        >
          <app-state-panel
            whenEmpty
            inBlock
            kind="warning"
            heading="This policy does not exist"
            detail="The link may be old or mistyped."
            [headingLevel]="2"
          >
            <button class="button button-primary" type="button" (click)="policySave.close()">
              Go to the account
            </button>
          </app-state-panel>
          <!-- A loop, so that another policy at this address starts a new form. -->
          @for (policy of found(); track policy.id) {
            <app-policy-form
              submitLabel="Save changes"
              [policy]="policy"
              [saving]="policySave.saving()"
              (submitted)="policySave.start($event, policy.policyNo)"
              (cancelled)="policySave.close()"
            />
          }
        </app-load-state>
      </app-policy-dialog>
    }
  `,
})
export class EditPolicy {
  protected readonly store = inject(AccountStore);

  readonly accountLoad = input.required<AccountLoad>();
  /** From the address, so it can be anything. */
  readonly policyId = input.required<string>();

  protected readonly account = computed(() => accountOf(this.accountLoad()));
  /** The policy, or nothing when the account does not have it. */
  protected readonly found = computed(() =>
    this.store
      .policies()
      .filter((policy) => String(policy.id) === this.policyId() && !isUnsaved(policy)),
  );
  private readonly form = viewChild(PolicyForm);
  protected readonly policySave = new PolicySave({
    account: this.account,
    policyId: () => Number(this.policyId()),
    form: this.form,
  });
}
