import { formatDate } from '@angular/common';
import { Component, inject, input, LOCALE_ID } from '@angular/core';

import { Notifications } from '../../../core/notifications/notifications';
import { ArrowIcon } from '../../../shared/arrow-icon/arrow-icon';
import { formatMoney } from '../../../shared/format/money';
import type { AttentionItem } from '../account';

@Component({
  selector: 'app-needs-attention',
  imports: [ArrowIcon],
  template: `
    <section class="card" aria-labelledby="needs-attention-heading">
      <div class="heading">
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24">
          <path d="M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v6M12 16.5v.5" />
        </svg>
        <h2 id="needs-attention-heading">Needs Attention</h2>
      </div>
      <ul>
        @for (item of items(); track item.title) {
          <li>
            <h3>{{ item.title }}</h3>
            <p>{{ describe(item) }}</p>
            <button
              class="text-link"
              type="button"
              (click)="notifications.notAvailable(item.action)"
            >
              {{ item.action }}
              <app-arrow-icon />
            </button>
          </li>
        }
      </ul>
    </section>
  `,
  styleUrl: './needs-attention.scss',
})
export class NeedsAttention {
  protected readonly notifications = inject(Notifications);
  private readonly locale = inject(LOCALE_ID);

  readonly items = input.required<AttentionItem[]>();

  protected describe(item: AttentionItem): string {
    if ('date' in item) {
      return `${item.dateLabel} ${formatDate(item.date, 'MM/dd/yyyy', this.locale)}`;
    }
    const claims = `${item.openClaims} open ${item.openClaims === 1 ? 'claim' : 'claims'}`;
    return `${claims} // ${formatMoney(item.claimsAmount)} total`;
  }
}
