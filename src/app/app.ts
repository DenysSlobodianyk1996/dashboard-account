import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { DemoApi } from './core/api/demo-api';
import { Header } from './core/layout/header';
import { MainNavigation } from './core/layout/main-navigation';
import { NotificationOutlet } from './core/notifications/notification-outlet';
import { RELOAD_PAGE } from './core/routing/reload-page';
import { StatePanel } from './shared/state-panel/state-panel';

@Component({
  selector: 'app-root',
  imports: [Header, MainNavigation, NotificationOutlet, RouterOutlet, StatePanel],
  template: `
    <app-header />
    <div class="page">
      <app-main-navigation />
      <main>
        @if (demoDataFailed()) {
          <app-state-panel
            kind="error"
            heading="The demo data could not start"
            detail="This demo keeps its data inside your browser. If site data is blocked, or this is a private window, change that and reload the page."
          >
            <button class="button" type="button" (click)="reloadPage()">Reload page</button>
          </app-state-panel>
        } @else {
          <router-outlet />
        }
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
export class App {
  /** No page has anything to show without the data, so one message replaces them all. */
  protected readonly demoDataFailed = inject(DemoApi).failed;
  protected readonly reloadPage = inject(RELOAD_PAGE);
}
