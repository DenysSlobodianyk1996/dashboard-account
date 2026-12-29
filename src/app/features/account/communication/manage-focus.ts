import { afterNextRender, DOCUMENT, EnvironmentInjector, inject, type Signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { keepFocus } from '../../../shared/focus/keep-focus';
import { type ReplyEvent, ReplySender } from './reply-sender';

/**
 * Moves the focus with the reply forms. Also keeps it when a message moves to another place, where
 * its card is created anew, or is filtered out. Has to be called by the block of the messages.
 *
 * @param sections The messages as they are placed on the page.
 */
export function manageFocus(accountId: Signal<number>, sections: Signal<unknown>): void {
  const document = inject(DOCUMENT);
  const injector = inject(EnvironmentInjector);

  const followReply = ({ message: { id }, what }: ReplyEvent) => {
    // "Try again" can also be pressed in the dialog of a policy, which covers the messages.
    if (document.querySelector('[aria-modal="true"]')) return;
    const active = document.activeElement;
    const field = document.getElementById(`reply-text-${id}`);
    const card = document.getElementById(`message-${id}`);
    const block = document.getElementById('communication');

    switch (what) {
      case 'opened':
      case 'refused':
        field?.focus();
        break;
      case 'closed':
        // "Reply" is gone when the message got a reply elsewhere.
        (document.getElementById(`reply-${id}`) ?? card)?.focus();
        break;
      case 'sending': {
        // A filter can hide the message once it has a reply.
        const target = card ?? block;
        target?.focus({ preventScroll: true });
        // Out of view after "Try again" elsewhere on the page. Scrolls no more than needed, unlike
        // `focus`. jsdom cannot scroll.
        target?.scrollIntoView?.({ block: 'nearest' });
        break;
      }
      case 'failed':
        // Unless the user is already somewhere else on the page.
        if (!active || active === document.body || active === block || card?.contains(active)) {
          field?.focus({ preventScroll: true });
        }
    }
  };

  inject(ReplySender)
    .events.pipe(takeUntilDestroyed())
    .subscribe((event) => {
      if (event.message.accountId !== accountId()) return;
      afterNextRender(() => followReply(event), { injector });
    });

  // The focus goes to the same element of the new card, to the card, or to the block.
  keepFocus(sections, (lost) => {
    const card = lost.closest('app-message-card');
    // Only a part of the card is gone, so the card itself takes the focus.
    if (!card) return null;
    const same = document.getElementById(lost.id);
    if (same instanceof HTMLTextAreaElement && lost instanceof HTMLTextAreaElement) {
      same.setSelectionRange(lost.selectionStart, lost.selectionEnd);
    }
    return same ?? document.getElementById(card.id) ?? document.getElementById('communication');
  });
}
