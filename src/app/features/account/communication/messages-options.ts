import type { FilterGroup, Option } from '../../../shared/toolbar/filters';
import type { MessageStatus } from './with-messages';

/** What messages can be filtered and grouped by, in the order of the menus and of the groups. */
export const MESSAGE_STATUSES = ['New', 'Responded', 'Read'] as const satisfies MessageStatus[];
export const ATTACHMENT_OPTIONS = ['At least one'] as const;
export const MESSAGE_GROUPINGS = ['status', 'sender'] as const;

export type MessageGrouping = (typeof MESSAGE_GROUPINGS)[number];

export interface MessageFilters {
  /** Any of these. Empty for every status. */
  statuses: readonly MessageStatus[];
  /** Empty for messages with and without attachments. */
  attachments: readonly (typeof ATTACHMENT_OPTIONS)[number][];
}

const GROUPING_LABELS: Record<MessageGrouping, string> = {
  status: 'Status',
  sender: 'Sender',
};

export const GROUPING_OPTIONS: readonly Option<MessageGrouping>[] = MESSAGE_GROUPINGS.map(
  (value) => ({ value, label: GROUPING_LABELS[value] }),
);

const toOption = (value: string): Option => ({ value, label: value });

export const FILTER_GROUPS: readonly FilterGroup<MessageFilters>[] = [
  { name: 'statuses', label: 'Status', options: MESSAGE_STATUSES.map(toOption) },
  { name: 'attachments', label: 'Attachments', options: ATTACHMENT_OPTIONS.map(toOption) },
];
