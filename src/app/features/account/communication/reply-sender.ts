import { HttpClient, HttpContext } from '@angular/common/http';
import { effect, inject, Service, signal } from '@angular/core';
import { of, Subject, switchMap } from 'rxjs';

import { API_BASE_URL } from '../../../core/api/api-base-url';
import { CURRENT_USER } from '../../../core/current-user';
import { describeError, SKIP_ERROR_NOTIFICATION } from '../../../core/http/error-interceptor';
import { Notifications } from '../../../core/notifications/notifications';
import { RoleStore } from '../../../core/role/role-store';
import { OptimisticSaves } from '../optimistic-saves';
import { replyProblem } from './reply-text';
import type { Message, Reply } from './with-messages';

interface SendingReply {
  /** Of the message. */
  id: number;
  message: Message;
  reply: Reply;
}

interface OpenForm {
  text: string;
  /** Whether it holds a reply that was not sent, which outlives leaving the page. */
  hasFailed: boolean;
}

/** What happened to the reply of a message. The block moves the focus accordingly. */
export interface ReplyEvent {
  message: Message;
  /** "refused": what the user wants to send cannot be sent. */
  what: 'opened' | 'closed' | 'sending' | 'failed' | 'refused';
}

/**
 * Sends the replies and keeps the text of the open forms. Shared by the whole app and not part of
 * the account page, because a reply can fail, or be tried again, after the user has left that page.
 * A card cannot keep the text either: it is created anew when its message moves to another place.
 */
@Service()
export class ReplySender {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/messages`;
  private readonly notifications = inject(Notifications);
  private readonly roles = inject(RoleStore);
  private readonly saves = new OptimisticSaves<SendingReply, Message>({
    keyOf,
    readOnlyDetail: 'Switch to Underwriter in the avatar menu to reply to messages.',
  });

  private readonly openForms = signal<ReadonlyMap<number, OpenForm>>(new Map());
  /** What the API said last about each message, by its id. The page shows the same. */
  private readonly latest = new Map<number, Message>();
  /**
   * The replies that were sent but not confirmed, by the id of the message. One that failed can
   * have arrived, when only the answer was lost.
   */
  private readonly unconfirmed = new Map<number, readonly Reply[]>();

  readonly sending = this.saves.saving;
  /**
   * The messages with their replies, in the order in which these were sent. A message that already
   * had a reply is here with that one.
   */
  readonly sent = this.saves.saved;
  /** By the id of the message. */
  readonly forms = this.openForms.asReadonly();
  readonly events = new Subject<ReplyEvent>();

  constructor() {
    effect(() => {
      if (!this.roles.isUnderwriter()) this.discardUnsent();
    });
  }

  /**
   * Says what the API knows, which can be more than this page has sent.
   *
   * @param sentBefore How many of the sent replies were there when the messages were requested.
   */
  noteLoaded(messages: readonly Message[], sentBefore: number): void {
    const sentSince = this.sent().slice(sentBefore);
    for (const message of withReplies(messages, sentSince, [])) {
      this.latest.set(message.id, message);
      const arrived = this.arrived(message);
      // One that is still being sent is settled when that ends.
      if (arrived && !this.isSending(message.id)) this.confirm(message, arrived);
    }
  }

  /** Opens the form because the user asked for it. One that is open already keeps its text. */
  open(message: Message): void {
    if (!this.openForms().has(message.id)) {
      this.saves.withdrawError(message.id);
      this.setForm(message.id, { text: '', hasFailed: false });
    }
    this.events.next({ message, what: 'opened' });
  }

  write(id: number, text: string): void {
    const form = this.openForms().get(id);
    if (form) this.setForm(id, { ...form, text });
  }

  /** Discards the text. */
  cancel(message: Message): void {
    this.removeForm(message.id);
    this.events.next({ message, what: 'closed' });
  }

  /**
   * Discards the texts that were never sent, because the user leaves the page or becomes a Viewer.
   * One that failed stays for when the form can be shown again.
   */
  discardUnsent(): void {
    this.openForms.update((forms) => new Map([...forms].filter(([, { hasFailed }]) => hasFailed)));
  }

  /**
   * Asks for the message first, because it can have got a reply in another tab.
   *
   * @param text Has to be valid. The spaces around it are not sent.
   */
  send(message: Message, text: string): void {
    const { id } = message;
    if (this.isSending(id) || !this.saves.mayChange()) return;
    if (this.isAnswered(id)) {
      this.refuse(message, text);
      this.events.next({ message, what: 'refused' });
      return;
    }

    const reply: Reply = {
      author: CURRENT_USER.name,
      sentAt: new Date().toISOString(),
      body: text.trim(),
    };
    const url = `${this.url}/${id}`;
    const context = new HttpContext().set(SKIP_ERROR_NOTIFICATION, true);
    const request = this.http.get<Message>(url, { context }).pipe(
      switchMap((current) => {
        if (current.replies.length > 0) return of(current);
        // Replaces the whole list, which is empty: a message with a reply gets no other.
        const answer = { status: 'Responded', replies: [reply] };
        return this.http.patch<Message>(url, answer, { context });
      }),
    );
    this.removeForm(id);
    this.unconfirmed.set(id, [...(this.unconfirmed.get(id) ?? []), reply]);
    this.saves.start({ id, message, reply }, request, {
      succeeded: (saved) => {
        this.latest.set(id, saved);
        this.settle(message, reply);
      },
      failed: (error) => this.undo(message, reply, error),
    });
    this.events.next({ message, what: 'sending' });
  }

  /** The message has a reply. Says whether it is this one, also if it was sent earlier. */
  private settle(message: Message, { body }: Reply): void {
    const latest = this.latest.get(message.id);
    const arrived = latest && this.arrived(latest);
    if (arrived?.body === body) {
      this.confirm(message, arrived);
      return;
    }
    this.unconfirmed.delete(message.id);
    this.refuse(message, body);
    this.events.next({ message, what: 'failed' });
  }

  /** The reply of the message that was sent from here without being confirmed. */
  private arrived({ id, replies }: Message): Reply | undefined {
    return this.unconfirmed.get(id)?.find((sent) => replies.some((other) => isSame(other, sent)));
  }

  /** Also takes back that it failed. Another text that was written since stays in the form. */
  private confirm({ id, sender }: Message, { body }: Reply): void {
    this.unconfirmed.delete(id);
    const text = this.openForms().get(id)?.text.trim();
    if (!text || text === body) this.removeForm(id);
    this.notifications.success('Reply sent', {
      detail: `Your reply to ${sender} was sent.`,
      key: keyOf(id),
    });
  }

  /** The text stays in the form, for the user to copy. */
  private refuse({ id, sender }: Message, text: string): void {
    this.setForm(id, { text, hasFailed: true });
    this.notifications.warning('This message already has a reply', {
      detail: `Your reply to ${sender} was not sent. Its text is still in the form.`,
      key: keyOf(id),
    });
  }

  private undo(message: Message, reply: Reply, error: unknown): void {
    const { id, sender } = message;
    // The messages were loaded again since. If they have this reply, only the answer was lost.
    if (this.isAnswered(id)) {
      this.settle(message, reply);
      return;
    }
    this.notifications.error('Reply was not sent', {
      detail: `Your reply to ${sender} was undone. ${describeError(error).detail}`,
      action: { label: 'Try again', run: () => this.tryAgain(message, reply.body) },
      key: keyOf(id),
    });
    this.setForm(id, { text: reply.body, hasFailed: true });
    this.events.next({ message, what: 'failed' });
  }

  /** Sends what the form holds now, or without a form what was not sent. */
  private tryAgain(message: Message, failedText: string): void {
    const text = this.openForms().get(message.id)?.text ?? failedText;
    if (!this.saves.mayChange()) {
      this.setForm(message.id, { text, hasFailed: true });
      return;
    }
    const problem = replyProblem(text);
    if (!problem) {
      this.send(message, text);
      return;
    }
    // Shown again, because the form can be on another page or hidden by a filter.
    this.notifications.error('Reply was not sent', {
      detail: `Your reply to ${message.sender} cannot be sent yet. ${problem}`,
      action: { label: 'Try again', run: () => this.tryAgain(message, failedText) },
      key: keyOf(message.id),
    });
    this.events.next({ message, what: 'refused' });
  }

  private isSending(id: number): boolean {
    return this.sending().some((other) => other.id === id);
  }

  private isAnswered(id: number): boolean {
    return !!this.latest.get(id)?.replies.length;
  }

  private setForm(id: number, form: OpenForm): void {
    this.openForms.update((forms) => new Map(forms).set(id, form));
  }

  private removeForm(id: number): void {
    this.openForms.update((forms) => new Map([...forms].filter(([other]) => other !== id)));
  }
}

/** The messages from the API, with the replies that it may not know of yet. */
export function withReplies(
  messages: readonly Message[],
  sent: readonly Message[],
  sending: readonly SendingReply[],
): Message[] {
  return messages.map((loaded) => {
    const message = sent.find(({ id }) => id === loaded.id) ?? loaded;
    const reply = sending.find(({ id }) => id === loaded.id)?.reply;
    // The API can already return a reply before it has confirmed it.
    if (!reply || message.replies.some((other) => isSame(other, reply))) return message;
    return { ...message, status: 'Responded', replies: [...message.replies, reply] };
  });
}

function isSame(a: Reply, b: Reply): boolean {
  return a.sentAt === b.sentAt && a.author === b.author && a.body === b.body;
}

/** Of the notifications about a message. */
function keyOf(id: number): string {
  return `message-${id}`;
}
