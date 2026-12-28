import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { NotificationOutlet } from './core/notifications/notification-outlet';

@Component({
  selector: 'app-root',
  imports: [NotificationOutlet, RouterOutlet],
  template: `
    <main>
      <router-outlet />
    </main>
    <app-notification-outlet />
  `,
})
export class App {}
