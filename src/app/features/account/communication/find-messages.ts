import { MESSAGE_STATUSES, type MessageFilters, type MessageGrouping } from './messages-options';
import type { Message } from './with-messages';

/** The messages that belong together. */
export interface MessageGroup {
  /** What they have in common, such as "Sarah Chen". */
  name: string;
  messages: Message[];
}

const SEARCHED_FIELDS = ['subject', 'sender', 'body'] satisfies (keyof Message)[];

/** The messages that match the search and every filter. */
export function findMessages(
  messages: readonly Message[],
  { search, statuses, attachments }: MessageFilters & { search: string },
): Message[] {
  const text = search.toLowerCase();
  return messages.filter(
    (message) =>
      SEARCHED_FIELDS.some((field) => message[field].toLowerCase().includes(text)) &&
      (statuses.length === 0 || statuses.includes(message.status)) &&
      (attachments.length === 0 || message.attachments.length > 0),
  );
}

/** The statuses in their usual order, or the senders by name. The messages keep their order. */
export function groupMessages(
  messages: readonly Message[],
  grouping: MessageGrouping,
): MessageGroup[] {
  const names =
    grouping === 'status'
      ? MESSAGE_STATUSES
      : [...new Set(messages.map(({ sender }) => sender))].sort();
  return names
    .map((name) => ({ name, messages: messages.filter((message) => message[grouping] === name) }))
    .filter((group) => group.messages.length > 0);
}
