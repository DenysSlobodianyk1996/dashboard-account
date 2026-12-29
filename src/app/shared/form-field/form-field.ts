import { Component, input } from '@angular/core';

/**
 * A label above a form control, and below it a message. The control is the content and needs the id
 * `controlId`. While there is a message, it also needs `aria-describedby` with that id and
 * "-message". An element with the attribute `extra` follows the message, such as a button.
 */
@Component({
  selector: 'app-form-field',
  template: `
    <label [for]="controlId()">{{ label() }}</label>
    <ng-content />
    <!-- Always on the page, so that screen readers notice the change. -->
    <div class="message" aria-live="polite" [id]="controlId() + '-message'">
      @if (error()) {
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v6M12 16.5v.5" />
        </svg>
        <span>{{ error() }}</span>
      } @else if (progress()) {
        <svg class="spinner" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">
          <path d="M12 3a9 9 0 1 1-9 9" />
        </svg>
        <span class="progress">{{ progress() }}</span>
      }
      <ng-content select="[extra]" />
    </div>
  `,
  styleUrl: './form-field.scss',
})
export class FormField {
  readonly label = input.required<string>();
  readonly controlId = input.required<string>();
  readonly error = input<string>();
  /** Says that something about the field is under way. An error takes its place. */
  readonly progress = input<string>();
}
