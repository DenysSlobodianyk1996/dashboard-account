import { Component, computed, DOCUMENT, inject, input, linkedSignal } from '@angular/core';

import { AddressSearch } from '../../../shared/address/address-search';
import { injectAddressState } from '../../../shared/address/address-state';
import { keepFocus } from '../../../shared/focus/keep-focus';
import { LoadState } from '../../../shared/load/load-state';
import { StatePanel } from '../../../shared/state-panel/state-panel';
import { ActiveFilters } from '../../../shared/toolbar/active-filters';
import { FilterMenu } from '../../../shared/toolbar/filter-menu';
import { GroupMenu } from '../../../shared/toolbar/group-menu';
import type { Account } from '../account';
import { isAccountPage } from '../account-path';
import { AccountStore } from '../account-store';
import { findMessages, groupMessages } from './find-messages';
import { MessageCard } from './message-card';
import {
  type MessagesView,
  readMessagesSearch,
  readMessagesView,
  writeMessagesSearch,
  writeMessagesView,
} from './messages-address';
import {
  FILTER_GROUPS,
  GROUPING_OPTIONS,
  type MessageFilters,
  type MessageGrouping,
} from './messages-options';
import type { Message } from './with-messages';

@Component({
  selector: 'app-communication',
  imports: [ActiveFilters, FilterMenu, GroupMenu, LoadState, MessageCard, StatePanel],
  templateUrl: './communication.html',
  styleUrl: './communication.scss',
})
export class Communication {
  protected readonly store = inject(AccountStore);
  protected readonly search = new AddressSearch({
    read: readMessagesSearch,
    write: writeMessagesSearch,
    isSearchedOn: isAccountPage,
  });
  private readonly address = injectAddressState(readMessagesView, writeMessagesView);

  readonly account = input.required<Account>();

  protected readonly view = this.address.value;
  protected readonly shown = computed(() => findMessages(this.store.messages(), this.view()));
  /** One for each group, or a single one without a name. */
  protected readonly sections = computed(() => {
    const { group } = this.view();
    if (!group) return [{ name: null, count: '', columns: inColumns(this.shown()) }];
    return groupMessages(this.shown(), group).map(({ name, messages }) => ({
      name,
      count: countMessages(messages.length),
      columns: inColumns(messages),
    }));
  });
  /** Nothing is said when no message is left, because the text in place of them is. */
  protected readonly announcement = computed(() => {
    const total = this.shown().length;
    if (total === 0) return '';
    const { search, statuses, attachments } = this.view();
    if (!search && !statuses.length && !attachments.length) return countMessages(total);
    return `${countMessages(total)} ${total === 1 ? 'matches' : 'match'}`;
  });
  /** Of the whole account, whatever is shown. */
  protected readonly newestId = computed(() => this.store.messages().at(0)?.id);
  /** The messages after "Show more". The page stays when only the account changes, these do not. */
  protected readonly openIds = linkedSignal<number, number[]>({
    source: () => this.account().id,
    computation: () => [],
  });

  protected readonly filterGroups = FILTER_GROUPS;
  protected readonly groupings = GROUPING_OPTIONS;

  constructor() {
    const document = inject(DOCUMENT);
    // A message can move to another place, where its card is created anew, or be filtered out. The
    // focus then goes to the same element of the new card, to the card, or to the block.
    keepFocus(
      this.sections,
      (lost) =>
        document.getElementById(lost.id) ??
        document.getElementById(lost.closest('app-message-card')?.id ?? '') ??
        document.getElementById('communication'),
    );
  }

  protected filterBy({ statuses, attachments }: MessageFilters): void {
    this.change({ statuses, attachments });
  }

  protected groupBy(group: MessageGrouping | null): void {
    this.change({ group });
  }

  protected clearSearchAndFilters(): void {
    this.change({ search: '', statuses: [], attachments: [] });
  }

  protected setOpen(id: number, isOpen: boolean): void {
    this.openIds.update((ids) => (isOpen ? [...ids, id] : ids.filter((other) => other !== id)));
  }

  private change(changes: Partial<MessagesView>): void {
    // Not from `view`, which misses a search that is still on its way to the address.
    this.address.change({ ...this.address.latest(), ...changes });
  }
}

function countMessages(total: number): string {
  return `${total} ${total === 1 ? 'message' : 'messages'}`;
}

/**
 * Real columns and not CSS ones, which balance their heights: opening a message would then move
 * others to the other column. Below each other, they are in the order of the messages.
 */
function inColumns(messages: Message[]): Message[][] {
  const half = Math.ceil(messages.length / 2);
  return [messages.slice(0, half), messages.slice(half)].filter(({ length }) => length > 0);
}
