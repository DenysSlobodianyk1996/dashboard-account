import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { Subject, type Subscription } from 'rxjs';

import { API_BASE_URL } from '../../../core/api/api-base-url';
import { describeError, SKIP_ERROR_NOTIFICATION } from '../../../core/http/error-interceptor';
import { Notifications } from '../../../core/notifications/notifications';
import { RoleStore } from '../../../core/role/role-store';
import type { Account } from '../account';
import { UniqueNumber } from './policy-form/unique-number';
import type { Policy, PolicyFields } from './with-policies';

/** A new policy, or other fields for one that exists. */
export interface PolicyChange {
  /** Of the policy. A new one has an id from `newId`, until the API gives it another. */
  id: number;
  account: Account;
  /** Of the policy before the change. A new one has none. */
  ownNumber: string | null;
  fields: PolicyFields;
}

/** The open form of a policy. */
export interface ChangeForm {
  /** Sends what it holds now. */
  submit(): void;
}

/** A new policy has nothing to compare with yet. */
const WITHOUT_FIGURES = {
  expiringTechnicalPremium: null,
  expiringPremium: null,
  renewalToTechnicalPremium: null,
  renewalTechnicalPremium: null,
  lossRatio: null,
} satisfies Partial<Policy>;

/** Whether the API does not have the policy yet, so that it cannot be opened. */
export function isUnsaved({ id }: Pick<Policy, 'id'>): boolean {
  return id < 0;
}

/**
 * Saves new and changed policies. Shared by the whole app and not part of the account page, because
 * a save can end, or be tried again, after the user has left that page or opened it anew.
 */
@Service()
export class PolicyChanges {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/policies`;
  private readonly notifications = inject(Notifications);
  private readonly roles = inject(RoleStore);
  private readonly uniqueNumber = inject(UniqueNumber);

  private readonly running = signal<readonly PolicyChange[]>([]);
  private readonly done = signal<readonly Policy[]>([]);
  /** By the id of the policy. */
  private readonly forms = new Map<number, ChangeForm>();
  /** The checks before a change is sent again, by the id of the policy. */
  private readonly checks = new Map<number, Subscription>();
  private lastNewId = 0;

  /** The changes that are being saved. One that fails is no longer here, which undoes it. */
  readonly saving = this.running.asReadonly();
  /** What the API answered, in the order in which the saves ended. */
  readonly saved = this.done.asReadonly();
  /** Emits each change once it is saved. */
  readonly succeeded = new Subject<PolicyChange>();

  newId(): number {
    return --this.lastNewId;
  }

  /**
   * From now on "Try again" sends what this form holds. An earlier change of the policy that was not
   * saved is given up, because sending it would close the form and lose what is typed there.
   *
   * @returns Has to be called when the form closes.
   */
  openForm(id: number, form: ChangeForm): () => void {
    this.forms.set(id, form);
    this.checks.get(id)?.unsubscribe();
    const key = keyOf(id);
    // The same key can also hold the news that the policy was saved, which stays true.
    if (this.notifications.list().some((shown) => shown.key === key && shown.kind === 'error')) {
      this.notifications.withdraw(key);
    }
    return () => {
      if (this.forms.get(id) === form) this.forms.delete(id);
    };
  }

  save(change: PolicyChange): void {
    const { id, account, fields } = change;
    if (this.running().some((other) => other.id === id)) return;
    if (!this.mayChange()) return;
    const isNew = isUnsaved(change);
    const key = keyOf(id);
    const context = new HttpContext().set(SKIP_ERROR_NOTIFICATION, true);
    const request = isNew
      ? this.http.post<Policy>(
          this.url,
          { ...WITHOUT_FIGURES, ...fields, accountId: account.id },
          { context },
        )
      : this.http.patch<Policy>(`${this.url}/${id}`, fields, { context });

    // Of an earlier attempt.
    this.notifications.withdraw(key);
    this.running.update((running) => [...running, change]);
    const stop = () =>
      this.running.update((running) => running.filter((other) => other !== change));

    request.subscribe({
      next: (policy) => {
        stop();
        this.done.update((done) => [...done, policy]);
        const name = nameOf(policy);
        if (isNew) {
          this.notifications.success('Policy added', {
            detail: `${name} is now in the list.`,
            key,
          });
        } else {
          this.notifications.success('Policy saved', {
            detail: `${name} now has your changes.`,
            key,
          });
        }
        this.succeeded.next(change);
      },
      error: (error: unknown) => {
        stop();
        this.reportFailure(change, error);
      },
    });
  }

  private tryAgain(change: PolicyChange): void {
    const { id, account, ownNumber, fields } = change;
    const form = this.forms.get(id);
    if (form) {
      form.submit();
      return;
    }
    if (!this.mayChange()) return;

    // Another policy may have taken the number since the form checked it.
    const check = this.uniqueNumber.isFree(fields.policyNo, ownNumber).subscribe({
      next: (isFree) => {
        if (isFree) {
          this.save(change);
          return;
        }
        this.notifications.error('Policy was not saved', {
          detail: `${account.name}, ${nameOf(fields)}. This number is now in use by another policy.`,
          key: keyOf(id),
        });
      },
      error: (error: unknown) => this.reportFailure(change, error),
    });
    this.checks.set(id, check);
    check.add(() => this.checks.delete(id));
  }

  private reportFailure(change: PolicyChange, error: unknown): void {
    const { id, account, fields } = change;
    const undone = `Your change was undone. ${describeError(error).detail}`;
    this.notifications.error('Policy was not saved', {
      // Without the form, nothing else on the page says which policy this is about.
      detail: this.forms.has(id) ? undone : `${account.name}, ${nameOf(fields)}. ${undone}`,
      action: { label: 'Try again', run: () => this.tryAgain(change) },
      key: keyOf(id),
    });
  }

  /** The role can change while a notification still offers "Try again". */
  private mayChange(): boolean {
    if (this.roles.isUnderwriter()) return true;
    this.notifications.warning('You have read-only access', {
      detail: 'Switch to Underwriter in the avatar menu to edit policies.',
    });
    return false;
  }
}

/** The policies of an account from the API, with the changes that the API may not know of yet. */
export function withChanges(
  policies: readonly Policy[],
  accountId: number | null,
  saved: readonly Policy[],
  saving: readonly PolicyChange[],
): Policy[] {
  const changed = [...policies];
  const put = (policy: Policy) => {
    const index = changed.findIndex(({ id }) => id === policy.id);
    if (index === -1) changed.push(policy);
    else changed[index] = policy;
  };

  for (const policy of saved) {
    if (policy.accountId === accountId) put(policy);
  }
  for (const { id, account, fields } of saving) {
    if (account.id !== accountId) continue;
    const current = changed.find((policy) => policy.id === id);
    if (current) {
      put({ ...current, ...fields });
    } else if (isUnsaved({ id }) && !isKnown(changed, fields)) {
      put({ ...WITHOUT_FIGURES, ...fields, id, accountId });
    }
  }
  return changed;
}

/** Whether the API already returns a new policy, although its save has not ended here. */
function isKnown(policies: readonly Policy[], { policyNo }: PolicyFields): boolean {
  return policyNo !== null && policies.some((policy) => policy.policyNo === policyNo);
}

/** Of the notifications about a policy. */
function keyOf(id: number): string {
  return `policy-${id}`;
}

function nameOf({ policyNo, lob }: Pick<Policy, 'policyNo' | 'lob'>): string {
  return policyNo ?? `The ${lob} policy`;
}
