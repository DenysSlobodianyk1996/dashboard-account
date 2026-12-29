import { HttpClient, HttpContext } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStoreFeature,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap } from 'rxjs';

import { API_BASE_URL } from '../../../core/api/api-base-url';
import { SKIP_ERROR_NOTIFICATION } from '../../../core/http/error-interceptor';
import { type Load, toLoad } from '../../../shared/load/load';
import { ReplySender, withReplies } from './reply-sender';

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

const initialState: {
  messagesLoad: Load<Message[]>;
  /** How many of the sent replies were there when the messages were requested. */
  sentBefore: number;
} = { messagesLoad: { status: 'loading' }, sentBefore: 0 };

/** The messages about the account, for the block "Communication". */
export function withMessages() {
  return signalStoreFeature(
    withState(initialState),
    withProps(() => ({ _sender: inject(ReplySender) })),
    withComputed(({ messagesLoad, sentBefore, _sender }) => ({
      /** Newest first. Empty until they are loaded. With the replies that are being sent. */
      messages: computed(() => {
        const load = messagesLoad();
        if (load.status !== 'loaded') return [];
        // The answer may not know of these yet. It does know of the earlier ones, and wins over them.
        const sentSince = _sender.sent().slice(sentBefore());
        return withReplies(load.value, sentSince, _sender.sending());
      }),
    })),
    withMethods((store, http = inject(HttpClient), apiBaseUrl = inject(API_BASE_URL)) => ({
      loadMessages: rxMethod<number>(
        pipe(
          tap(() => patchState(store, { sentBefore: store._sender.sent().length })),
          switchMap((accountId) =>
            toLoad(
              http.get<Message[]>(`${apiBaseUrl}/messages`, {
                params: { accountId, _sort: 'sentAt', _order: 'desc' },
                context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
              }),
            ),
          ),
          tap((messagesLoad) => {
            if (messagesLoad.status === 'loaded') {
              store._sender.noteLoaded(messagesLoad.value, store.sentBefore());
            }
            patchState(store, { messagesLoad });
          }),
        ),
      ),
    })),
  );
}
