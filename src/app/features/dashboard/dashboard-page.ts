import { Component } from '@angular/core';

@Component({
  selector: 'app-dashboard-page',
  template: `
    <h1>Dashboard</h1>
    <!-- Focusable, so that a link to this section also moves the keyboard here. -->
    <section id="my-accounts" aria-labelledby="my-accounts-heading" tabindex="-1">
      <h2 id="my-accounts-heading">My Accounts</h2>
    </section>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--space-24);
      padding: var(--space-24);
    }
  `,
})
export class DashboardPage {}
