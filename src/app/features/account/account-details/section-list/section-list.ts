import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Notifications } from '../../../../core/notifications/notifications';

/** The sections of Account Details. Only Winnability has a screen. */
@Component({
  selector: 'app-section-list',
  imports: [RouterLink],
  template: `
    <nav aria-label="Account details">
      <div class="open-group">
        <div class="group">
          Decision Support
          <span class="count">4 <span class="visually-hidden">sections</span></span>
        </div>
        <ul>
          <li>
            <a
              [routerLink]="[]"
              queryParamsHandling="preserve"
              fragment="winnability"
              aria-current="true"
              >Winnability</a
            >
          </li>
          @for (section of decisionSupport; track section) {
            <li>
              <button type="button" (click)="notifications.notAvailable(section)">
                {{ section }}
              </button>
            </li>
          }
        </ul>
      </div>
      @for (group of closedGroups; track group.name) {
        <button class="group" type="button" (click)="notifications.notAvailable(group.name)">
          {{ group.name }}
          <span class="count">
            {{ group.sections }} <span class="visually-hidden">sections</span>
          </span>
        </button>
      }
    </nav>
  `,
  styleUrl: './section-list.scss',
})
export class SectionList {
  protected readonly notifications = inject(Notifications);

  protected readonly decisionSupport = [
    'Exposure Review & Suggested Coverage',
    'Portfolio Strategy Alignment',
    'Broker Analytics',
  ];
  protected readonly closedGroups = [
    { name: 'Risk Assessment', sections: 6 },
    { name: 'Documents and Compliance', sections: 2 },
  ];
}
