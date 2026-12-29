import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';

import { describeError } from '../../../../core/http/error-interceptor';
import { Notifications } from '../../../../core/notifications/notifications';
import type { Account } from '../../account';
import { type AccountLoad, accountOf } from '../../account-load';
import { AccountStore } from '../../account-store';
import type { PolicyFields } from '../with-policies';
import { PolicyDialog } from './policy-dialog';
import { PolicyForm } from './policy-form';

/** Lets a result replace the one of an earlier attempt. */
const NOTIFICATION_KEY = 'add-policy';

/** The form for a new policy, at its own address. */
@Component({
  selector: 'app-add-policy',
  imports: [PolicyDialog, PolicyForm],
  template: `
    @if (account(); as account) {
      <app-policy-dialog
        heading="Add policy"
        returnFocusTo="#add-policy"
        [accountName]="account.name"
        [locked]="saving()"
        (closed)="close(account)"
      >
        <app-policy-form
          submitLabel="Add policy"
          [saving]="saving()"
          (submitted)="save($event, account)"
          (cancelled)="close(account)"
        />
      </app-policy-dialog>
    }
  `,
})
export class AddPolicy {
  private readonly router = inject(Router);
  private readonly notifications = inject(Notifications);
  private readonly store = inject(AccountStore);
  private readonly destroyRef = inject(DestroyRef);

  readonly accountLoad = input.required<AccountLoad>();

  protected readonly account = computed(() => accountOf(this.accountLoad()));
  protected readonly saving = signal(false);

  protected save(fields: PolicyFields, account: Account): void {
    this.saving.set(true);
    // Goes on when the user leaves with Back, because the API may have the policy by then.
    this.store.addPolicy(account.id, fields).subscribe({
      next: ({ policyNo, lob }) => {
        this.notifications.success('Policy added', {
          detail: `${policyNo ?? `The ${lob} policy`} is now in the list.`,
          key: NOTIFICATION_KEY,
        });
        if (!this.destroyRef.destroyed) this.close(account);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.notifications.error('Policy was not saved', {
          detail: `${describeError(error).title}. What you entered is still in the form.`,
          key: NOTIFICATION_KEY,
        });
      },
    });
  }

  /** Replaces the address, so that Back does not open the form again. */
  protected close({ id }: Account): void {
    void this.router.navigate(['/accounts', id], {
      queryParamsHandling: 'preserve',
      replaceUrl: true,
      scroll: 'manual',
    });
  }
}
