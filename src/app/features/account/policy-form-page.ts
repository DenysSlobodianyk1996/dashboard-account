import { Component, input } from '@angular/core';

@Component({
  selector: 'app-policy-form-page',
  template: `<h1>{{ policyId() ? 'Edit policy' : 'Add policy' }}</h1>`,
  styles: `
    :host {
      display: block;
      padding: var(--space-24);
    }
  `,
})
export class PolicyFormPage {
  /** From the address. Missing when the policy is new. */
  readonly policyId = input<string>();
}
