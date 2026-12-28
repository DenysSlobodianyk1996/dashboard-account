import { Component, inject, input } from '@angular/core';

import { Notifications } from '../../../core/notifications/notifications';
import { ArrowIcon } from '../../../shared/arrow-icon/arrow-icon';
import type { Account } from '../account';

@Component({
  selector: 'app-compliance',
  imports: [ArrowIcon],
  template: `
    <section aria-labelledby="compliance-heading">
      <div class="section-heading">
        <h2 id="compliance-heading">Compliance &amp; Documentation</h2>
        <button class="text-link" type="button" (click)="notifications.notAvailable('See history')">
          See history
          <app-arrow-icon />
        </button>
      </div>
      <div class="card">
        <ul>
          @for (check of account().complianceChecks; track check.name) {
            <li>
              @if (check.status === 'Passed') {
                <span class="circle passed">
                  <svg role="img" aria-label="Passed" width="12" height="12" viewBox="0 0 24 24">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                </span>
                {{ check.name }}
              } @else {
                <span class="circle pending">
                  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24">
                    <path d="M12 4v9l6 4" />
                  </svg>
                </span>
                <span class="text">
                  {{ check.name }}
                  <span class="state">Pending</span>
                </span>
              }
            </li>
          }
        </ul>
      </div>
    </section>
  `,
  styleUrl: './compliance.scss',
})
export class Compliance {
  protected readonly notifications = inject(Notifications);

  readonly account = input.required<Account>();
}
