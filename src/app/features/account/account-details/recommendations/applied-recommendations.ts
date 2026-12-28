import { HttpClient, HttpContext } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';

import { API_BASE_URL } from '../../../../core/api/api-base-url';
import { describeError, SKIP_ERROR_NOTIFICATION } from '../../../../core/http/error-interceptor';
import { Notifications } from '../../../../core/notifications/notifications';
import { RoleStore } from '../../../../core/role/role-store';
import type { Account } from '../../account';
import type { Recommendation } from './with-recommendations';

const initialState: {
  savingIds: number[];
  /** In the order in which the saves ended. An id is there again when it was applied again. */
  appliedIds: number[];
} = {
  savingIds: [],
  appliedIds: [],
};

/**
 * Applies recommendations. Shared by the whole app and not part of the account page, because a save
 * can end, or be tried again, after the user has left that page or opened it anew.
 */
export const AppliedRecommendations = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store) => {
    const http = inject(HttpClient);
    const apiBaseUrl = inject(API_BASE_URL);
    const notifications = inject(Notifications);
    const roles = inject(RoleStore);

    const stopSaving = (id: number) =>
      patchState(store, ({ savingIds }) => ({
        savingIds: savingIds.filter((savingId) => savingId !== id),
      }));

    function apply(recommendation: Recommendation, account: Account): void {
      const { id, title } = recommendation;
      if (store.savingIds().includes(id)) return;
      // The role can change while a notification still offers "Try again".
      if (!roles.isUnderwriter()) {
        notifications.warning('You have read-only access');
        return;
      }
      patchState(store, ({ savingIds }) => ({ savingIds: [...savingIds, id] }));

      // The user may be on another page by the time the notification appears.
      const name = `${account.name}: ${title}`;
      const key = `recommendation-${id}`;

      http
        .patch(
          `${apiBaseUrl}/recommendations/${id}`,
          { applied: true },
          { context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true) },
        )
        .subscribe({
          next: () => {
            stopSaving(id);
            patchState(store, ({ appliedIds }) => ({ appliedIds: [...appliedIds, id] }));
            notifications.success('Recommendation applied', { detail: name, key });
          },
          error: (error: unknown) => {
            stopSaving(id);
            notifications.error('Recommendation was not applied', {
              detail: `${name}. ${describeError(error).title}.`,
              action: { label: 'Try again', run: () => apply(recommendation, account) },
              key,
            });
          },
        });
    }

    return { apply };
  }),
);
