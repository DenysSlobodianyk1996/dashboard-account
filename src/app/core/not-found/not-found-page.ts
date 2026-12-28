import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { StatePanel } from '../../shared/state-panel/state-panel';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink, StatePanel],
  template: `
    <app-state-panel
      kind="warning"
      heading="This page does not exist"
      detail="The link may be old or mistyped."
    >
      <a class="button button-primary" routerLink="/dashboard">Go to Dashboard</a>
    </app-state-panel>
  `,
})
export class NotFoundPage {}
