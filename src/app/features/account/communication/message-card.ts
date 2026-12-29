import { Component, computed, input } from '@angular/core';

import { formatDay } from '../../../shared/format/day';
import type { Message } from './with-messages';

/** One message. The block keeps what is open, because a card can be created anew in another place. */
@Component({
  selector: 'app-message-card',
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
  protected readonly formatDay = formatDay;

  readonly message = input.required<Message>();

  protected readonly id = computed(() => `message-${this.message().id}`);
}
