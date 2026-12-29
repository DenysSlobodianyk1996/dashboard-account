import { Location } from '@angular/common';
import { computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';

import type { Account } from '../../account';
import { type ChangeForm, type PolicyChange, PolicyChanges } from '../policy-changes';
import type { PolicyFields } from '../with-policies';
import { openedFromAccountPage } from './open-policy-form';

interface PolicySaveOptions {
  account: () => Account | undefined;
  /** Of the policy in the form. */
  policyId: () => number;
}

/**
 * Saves the policy of a form dialog and closes the dialog, for a new policy and a changed one alike.
 * Has to be created where `inject` works.
 */
export class PolicySave {
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly changes = inject(PolicyChanges);

  private isClosing = false;
  /** Keeps the form blocked until it is gone. */
  private readonly isSaved = signal(false);
  /** Also when the save began in a form that was open earlier. */
  readonly saving = computed(
    () => this.isSaved() || this.changes.saving().some((change) => this.isOwn(change)),
  );

  constructor(private readonly options: PolicySaveOptions) {
    this.changes.succeeded.pipe(takeUntilDestroyed()).subscribe((change) => {
      if (!this.isOwn(change)) return;
      this.isSaved.set(true);
      this.close();
    });
  }

  start(fields: PolicyFields, form: ChangeForm): void {
    const account = this.options.account();
    if (account) this.changes.save({ id: this.options.policyId(), account, fields }, form);
  }

  /** Leaves no step in the history that opens the form again, or that seems to do nothing. */
  close(): void {
    const account = this.options.account();
    // A second step back could leave the app.
    if (!account || this.isClosing) return;
    this.isClosing = true;
    if (openedFromAccountPage(this.location)) {
      this.location.back();
    } else {
      void this.router.navigate(['/accounts', account.id], {
        queryParamsHandling: 'preserve',
        replaceUrl: true,
        scroll: 'manual',
      });
    }
  }

  private isOwn({ id, account }: PolicyChange): boolean {
    return id === this.options.policyId() && account.id === this.options.account()?.id;
  }
}
