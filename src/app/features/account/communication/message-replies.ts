import { Component, computed, input } from '@angular/core';

import { formatDay } from '../../../shared/format/day';
import type { Reply } from './with-messages';

/** The replies to one message, oldest first. */
@Component({
  selector: 'app-message-replies',
  template: `
    <ul aria-label="Replies">
      @for (reply of inOrder(); track $index) {
        <li>
          <p class="origin">
            {{ reply.author }} //
            <time [attr.datetime]="reply.sentAt">{{ formatDay(reply.sentAt) }}</time>
          </p>
          <p>{{ reply.body }}</p>
        </li>
      }
    </ul>
  `,
  styleUrl: './message-replies.scss',
})
export class MessageReplies {
  protected readonly formatDay = formatDay;

  readonly replies = input.required<Reply[]>();

  protected readonly inOrder = computed(() =>
    [...this.replies()].sort((a, b) => Date.parse(a.sentAt) - Date.parse(b.sentAt)),
  );
}
