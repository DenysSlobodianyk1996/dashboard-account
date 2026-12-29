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
            @if (reply === sending()) {
              <span class="sending">
                <svg class="spinner" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">
                  <path d="M12 3a9 9 0 1 1-9 9" />
                </svg>
                Sending…
              </span>
            }
          </p>
          <p class="body">{{ reply.body }}</p>
        </li>
      }
    </ul>
  `,
  styleUrl: './message-replies.scss',
})
export class MessageReplies {
  protected readonly formatDay = formatDay;

  readonly replies = input.required<Reply[]>();
  /** The one of them that the API has not confirmed yet. */
  readonly sending = input<Reply>();

  protected readonly inOrder = computed(() =>
    [...this.replies()].sort((a, b) => Date.parse(a.sentAt) - Date.parse(b.sentAt)),
  );
}
