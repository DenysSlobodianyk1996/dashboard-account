import { DestroyRef, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import type { Observable } from 'rxjs';

import { describeError } from '../../../../core/http/error-interceptor';
import { Notifications } from '../../../../core/notifications/notifications';
import type { Account } from '../../account';
import type { Policy } from '../with-policies';

interface PolicySaveOptions {
  /** Lets a result replace the one of an earlier attempt. */
  notificationKey: string;
  /** Such as "Policy added". */
  savedTitle: string;
  /** What to say about the policy with this name. */
  savedDetail: (name: string) => string;
}

/**
 * Saves the policy of a form dialog and closes the dialog, for a new policy and a changed one alike.
 * Has to be created where `inject` works.
 */
export class PolicySave {
  private readonly router = inject(Router);
  private readonly notifications = inject(Notifications);
  private readonly destroyRef = inject(DestroyRef);

  private readonly running = signal(false);
  readonly saving = this.running.asReadonly();

  constructor(private readonly options: PolicySaveOptions) {}

  start(request: Observable<Policy>, account: Account): void {
    const { notificationKey: key, savedTitle, savedDetail } = this.options;
    this.running.set(true);
    // Goes on when the user leaves with Back, because the API may have the policy by then.
    request.subscribe({
      next: ({ policyNo, lob }) => {
        this.notifications.success(savedTitle, {
          detail: savedDetail(policyNo ?? `The ${lob} policy`),
          key,
        });
        if (!this.destroyRef.destroyed) this.close(account);
      },
      error: (error: unknown) => {
        this.running.set(false);
        this.notifications.error('Policy was not saved', {
          detail: `${describeError(error).title}. What you entered is still in the form.`,
          key,
        });
      },
    });
  }

  /** Replaces the address, so that Back does not open the form again. */
  close({ id }: Account): void {
    void this.router.navigate(['/accounts', id], {
      queryParamsHandling: 'preserve',
      replaceUrl: true,
      scroll: 'manual',
    });
  }
}
