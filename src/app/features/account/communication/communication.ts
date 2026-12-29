import { Component, computed, effect, inject, input, linkedSignal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { LoadState } from '../../../shared/load/load-state';
import { StatePanel } from '../../../shared/state-panel/state-panel';
import type { Account } from '../account';
import { AccountStore } from '../account-store';
import { MessageCard } from './message-card';
import { manageReplyFocus } from './reply-focus';
import { ReplySender } from './reply-sender';
import type { Message } from './with-messages';

@Component({
  selector: 'app-communication',
  imports: [LoadState, MessageCard, StatePanel],
  templateUrl: './communication.html',
  styleUrl: './communication.scss',
})
export class Communication {
  protected readonly store = inject(AccountStore);

  readonly account = input.required<Account>();

  protected readonly columns = computed(() => inColumns(this.store.messages()));
  /** Of the whole account, whatever is shown. */
  protected readonly newestId = computed(() => this.store.messages().at(0)?.id);
  /** The messages after "Show more". The page stays when only the account changes, these do not. */
  protected readonly openIds = linkedSignal<number, number[]>({
    source: () => this.account().id,
    computation: () => [],
  });

  constructor() {
    const sender = inject(ReplySender);
    const accountId = computed(() => this.account().id);

    // Otherwise the reply would be hidden as soon as it is sent.
    sender.events.pipe(takeUntilDestroyed()).subscribe(({ message, what }) => {
      if (what === 'sending') this.setOpen(message.id, true);
    });
    manageReplyFocus(accountId, this.columns);
    effect((onCleanup) => {
      accountId();
      onCleanup(() => untracked(() => sender.leave()));
    });
  }

  protected setOpen(id: number, isOpen: boolean): void {
    this.openIds.update((ids) => {
      const others = ids.filter((other) => other !== id);
      return isOpen ? [...others, id] : others;
    });
  }
}

/**
 * Real columns and not CSS ones, which balance their heights: opening a message would then move
 * others to the other column. Below each other, they are in the order of the messages.
 */
function inColumns(messages: Message[]): Message[][] {
  const half = Math.ceil(messages.length / 2);
  return [messages.slice(0, half), messages.slice(half)].filter(({ length }) => length > 0);
}
