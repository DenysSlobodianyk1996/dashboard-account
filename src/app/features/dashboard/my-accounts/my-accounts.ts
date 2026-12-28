import { Component } from '@angular/core';

@Component({
  selector: 'app-my-accounts',
  template: `
    <!-- Focusable, so that a link to this section also moves the keyboard here. -->
    <section id="my-accounts" class="card" aria-labelledby="my-accounts-heading" tabindex="-1">
      <h2 id="my-accounts-heading">My accounts</h2>
    </section>
  `,
})
export class MyAccounts {}
