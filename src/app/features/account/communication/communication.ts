import { Component, computed, inject, input } from '@angular/core';

import { LoadState } from '../../../shared/load/load-state';
import { StatePanel } from '../../../shared/state-panel/state-panel';
import type { Account } from '../account';
import { AccountStore } from '../account-store';
import { MessageCard } from './message-card';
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
}

/**
 * Real columns and not CSS ones, which balance their heights: opening a message would then move
 * others to the other column. Below each other, they are in the order of the messages.
 */
function inColumns(messages: Message[]): Message[][] {
  const half = Math.ceil(messages.length / 2);
  return [messages.slice(0, half), messages.slice(half)].filter(({ length }) => length > 0);
}
