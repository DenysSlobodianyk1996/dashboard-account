import { inject, signal } from '@angular/core';
import type { Observable } from 'rxjs';

import { Notifications } from '../../core/notifications/notifications';
import { RoleStore } from '../../core/role/role-store';

interface OptimisticSavesOptions {
  /** Of the notifications about a record. */
  keyOf: (id: number) => string;
  /** Tells a Viewer what to do instead. */
  readOnlyDetail: string;
}

/**
 * The changes that the page shows before the API has confirmed them. What it shows is derived from
 * them, so removing one undoes only that one. Has to be created where `inject` works, in a service
 * of the whole app: a save can end after the user has left the page.
 */
export class OptimisticSaves<Change extends { id: number }, Saved> {
  private readonly notifications = inject(Notifications);
  private readonly roles = inject(RoleStore);

  private readonly running = signal<readonly Change[]>([]);
  private readonly done = signal<readonly Saved[]>([]);

  /** The changes that are being saved. One that fails is no longer here, which undoes it. */
  readonly saving = this.running.asReadonly();
  /** What the API answered, in the order in which the saves ended. */
  readonly saved = this.done.asReadonly();

  constructor(private readonly options: OptimisticSavesOptions) {}

  /** Does nothing while the same record is being saved, or for a Viewer. */
  start(
    change: Change,
    request: Observable<Saved>,
    then: { succeeded: (saved: Saved) => void; failed: (error: unknown) => void },
  ): void {
    if (this.running().some(({ id }) => id === change.id)) return;
    if (!this.mayChange()) return;

    // Of an earlier attempt.
    this.notifications.withdraw(this.options.keyOf(change.id));
    this.running.update((running) => [...running, change]);
    const stop = () =>
      this.running.update((running) => running.filter((other) => other !== change));

    request.subscribe({
      next: (saved) => {
        stop();
        this.done.update((done) => [...done, saved]);
        then.succeeded(saved);
      },
      error: (error: unknown) => {
        stop();
        then.failed(error);
      },
    });
  }

  /** The role can change while a notification still offers "Try again". */
  mayChange(): boolean {
    if (this.roles.isUnderwriter()) return true;
    this.notifications.warning('You have read-only access', {
      detail: this.options.readOnlyDetail,
    });
    return false;
  }

  /** Takes back "Try again", because sending the old change would lose what is typed now. */
  withdrawError(id: number): void {
    const key = this.options.keyOf(id);
    // The same key can also hold the news that the record was saved, which stays true.
    if (this.notifications.list().some((shown) => shown.key === key && shown.kind === 'error')) {
      this.notifications.withdraw(key);
    }
  }
}
