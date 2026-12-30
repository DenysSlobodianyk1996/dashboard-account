import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';

import { RoleStore } from '../../../core/role/role-store';
import { keepFocus } from '../../../shared/focus/keep-focus';
import { formatDay } from '../../../shared/format/day';
import { AttachmentsMenu } from './attachments-menu';
import { MessageReplies } from './message-replies';
import { ReplyForm } from './reply-form';
import { ReplySender } from './reply-sender';
import type { Message } from './with-messages';

/** One message, with its attachments and replies. A long text is cut until "Show more". */
@Component({
  selector: 'app-message-card',
  imports: [AttachmentsMenu, MessageReplies, ReplyForm],
  templateUrl: './message-card.html',
  styleUrl: './message-card.scss',
  host: {
    class: 'nested-card',
    role: 'article',
    tabindex: '-1',
    '[id]': 'id()',
    '[class.new]': "message().status === 'New'",
    '[attr.aria-labelledby]': "id() + '-subject'",
  },
})
export class MessageCard {
  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body');

  protected readonly formatDay = formatDay;
  protected readonly sender = inject(ReplySender);
  private readonly roles = inject(RoleStore);

  readonly message = input.required<Message>();
  /** The newest message of the account is always shown in full. */
  readonly isNewest = input(false);
  /** One below the heading of the block, or of the group. */
  readonly headingLevel = input(3);
  /** Kept by the block, because a card can be created anew in another place. */
  readonly isOpen = model(false);

  protected readonly id = computed(() => `message-${this.message().id}`);
  protected readonly isInFull = computed(() => this.isNewest() || this.isOpen());
  /** Whether the text has more lines than are shown while the message is not open. */
  private readonly isCut = signal(false);
  protected readonly hasToggle = computed(
    () => !this.isNewest() && (this.isOpen() || this.isCut() || this.message().replies.length > 0),
  );
  protected readonly toggleLabel = computed(() => (this.isOpen() ? 'Show less' : 'Show more'));

  /** A message gets one reply. */
  protected readonly canReply = computed(
    () => this.roles.isUnderwriter() && this.message().replies.length === 0,
  );
  /** Can also hold a text that was not sent because the message got a reply elsewhere. */
  protected readonly replyForm = computed(() =>
    this.roles.isUnderwriter() ? this.sender.forms().get(this.message().id) : undefined,
  );
  protected readonly sendingReply = computed(
    () => this.sender.sending().find(({ id }) => id === this.message().id)?.reply,
  );

  constructor() {
    keepFocus(() => [this.hasToggle(), this.canReply(), this.replyForm()]);

    const destroyRef = inject(DestroyRef);
    const { fonts } = inject(DOCUMENT);
    afterNextRender(() => {
      const measure = () => this.measure();
      const observer = new ResizeObserver(measure);
      observer.observe(this.body().nativeElement);
      // The web font can change where lines end, but not the height of a text that is cut.
      // jsdom has no fonts.
      fonts?.addEventListener('loadingdone', measure);
      destroyRef.onDestroy(() => {
        observer.disconnect();
        fonts?.removeEventListener('loadingdone', measure);
      });
    });
  }

  private measure(): void {
    // In full, nothing is cut, so the last answer stays.
    if (this.isInFull()) return;
    const body = this.body().nativeElement;
    const { clientHeight } = body;
    // Safari leaves the hidden lines out of `scrollHeight`, so nothing is cut for a moment. The
    // browser does not draw that.
    body.style.setProperty('-webkit-line-clamp', 'none');
    const { scrollHeight } = body;
    body.style.removeProperty('-webkit-line-clamp');
    // Both are rounded, so they can differ by one when the text fits.
    this.isCut.set(scrollHeight > clientHeight + 1);
  }
}
