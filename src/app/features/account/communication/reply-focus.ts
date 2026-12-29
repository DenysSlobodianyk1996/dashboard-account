import { afterNextRender, DOCUMENT, EnvironmentInjector, inject, type Signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { keepFocus } from '../../../shared/focus/keep-focus';
import { type ReplyEvent, ReplySender } from './reply-sender';

/**
 * Moves the focus with the reply forms, and keeps it when a card is created anew in another place
 * or disappears. Has to be called by the block of the messages.
 *
 * @param columns The messages as they are placed on the page.
 */
export function manageReplyFocus(accountId: Signal<number>, columns: Signal<unknown>): void {
  const document = inject(DOCUMENT);
  const injector = inject(EnvironmentInjector);

  const moveFocus = ({ message: { id }, what }: ReplyEvent) => {
    const field = document.getElementById(`reply-text-${id}`);
    const card = document.getElementById(`message-${id}`);
    const block = document.getElementById('communication');
    const active = document.activeElement;
    // The user may already be somewhere else on the page.
    const isFree =
      !active || active === document.body || active === block || !!card?.contains(active);

    switch (what) {
      case 'opened':
      case 'refused':
        field?.focus();
        break;
      case 'closed':
        document.getElementById(`reply-${id}`)?.focus();
        break;
      case 'sending':
        // "Try again" leaves the focus on the notifications.
        if (isFree || active?.matches('app-notification-outlet')) {
          // A filter can hide the message once it has a reply.
          (card ?? block)?.focus({ preventScroll: true });
        }
        break;
      case 'failed':
        if (isFree) field?.focus({ preventScroll: true });
    }
  };

  inject(ReplySender)
    .events.pipe(takeUntilDestroyed())
    .subscribe((event) => {
      if (event.message.accountId !== accountId()) return;
      afterNextRender(() => moveFocus(event), { injector });
    });

  keepFocus(columns, (lost) => {
    const card = lost.closest('[role="article"]');
    // The card is still there, and takes the focus itself.
    if (!card) return null;
    const same = lost.id ? document.getElementById(lost.id) : null;
    if (same instanceof HTMLTextAreaElement && lost instanceof HTMLTextAreaElement) {
      same.setSelectionRange(lost.selectionStart, lost.selectionEnd);
    }
    return same ?? document.getElementById(card.id) ?? document.getElementById('communication');
  });
}
