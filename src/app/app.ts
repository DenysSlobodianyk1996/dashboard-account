import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { Header } from './core/layout/header';
import { MainNavigation } from './core/layout/main-navigation';
import { NotificationOutlet } from './core/notifications/notification-outlet';

@Component({
  selector: 'app-root',
  imports: [Header, MainNavigation, NotificationOutlet, RouterOutlet],
  template: `
    <app-header />
    <div class="page">
      <app-main-navigation />
      <main>
        <router-outlet />
      </main>
    </div>
    <app-notification-outlet />
  `,
  styles: `
    .page {
      display: grid;
      // Lets the navigation be narrower than its items, which then scroll.
      grid-template-columns: minmax(0, 1fr);
      gap: 20px;
      max-width: var(--page-max-width);
      margin: 0 auto;
      padding: var(--space-16) var(--page-gutter) 64px;
    }
  `,
})
export class App {}
