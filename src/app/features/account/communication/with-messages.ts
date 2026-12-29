import { HttpClient, HttpContext } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStoreFeature,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap } from 'rxjs';

import { API_BASE_URL } from '../../../core/api/api-base-url';
import { SKIP_ERROR_NOTIFICATION } from '../../../core/http/error-interceptor';
import { type Load, toLoad } from '../../../shared/load/load';

export interface Message {
  id: number;
  accountId: number;
  subject: string;
  sender: string;
  /** In UTC, such as "2025-04-05T14:20:00Z". */
  sentAt: string;
  status: MessageStatus;
  body: string;
  attachments: Attachment[];
  /** Oldest first. */
  replies: Reply[];
}

export type MessageStatus = 'New' | 'Read' | 'Responded';

export interface Attachment {
  name: string;
  sizeKb: number;
}

export interface Reply {
  author: string;
  /** In UTC, like that of the message. */
  sentAt: string;
  body: string;
}

const initialState: { messagesLoad: Load<Message[]> } = { messagesLoad: { status: 'loading' } };

/** The messages about the account, for the block "Communication". */
export function withMessages() {
  return signalStoreFeature(
    withState(initialState),
    withComputed(({ messagesLoad }) => ({
      /** Newest first. Empty until they are loaded. */
      messages: computed(() => {
        const load = messagesLoad();
        return load.status === 'loaded' ? load.value : [];
      }),
    })),
    withMethods((store, http = inject(HttpClient), apiBaseUrl = inject(API_BASE_URL)) => ({
      loadMessages: rxMethod<number>(
        pipe(
          switchMap((accountId) =>
            toLoad(
              http.get<Message[]>(`${apiBaseUrl}/messages`, {
                params: { accountId, _sort: 'sentAt', _order: 'desc' },
                context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
              }),
            ),
          ),
          tap((messagesLoad) => patchState(store, { messagesLoad })),
        ),
      ),
    })),
  );
}
