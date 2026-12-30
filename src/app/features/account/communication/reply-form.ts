import { hasModifierKey } from '@angular/cdk/keycodes';
import { Component, computed, input, OnInit, output } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

import { FormField } from '../../../shared/form-field/form-field';
import { charactersLeft, replyProblem } from './reply-text';
import type { Message } from './with-messages';

/** The answer to one message. The text is kept outside, because the form can be created anew. */
@Component({
  selector: 'app-reply-form',
  imports: [FormField, ReactiveFormsModule],
  template: `
    <form
      [id]="'reply-form-' + message().id"
      [attr.aria-label]="'Reply to ' + message().subject"
      [formGroup]="form"
      (ngSubmit)="submit()"
      (keydown.escape)="closeWithEscape($event)"
    >
      <app-form-field [controlId]="fieldId()" label="Your reply" [error]="error()">
        <textarea
          class="field"
          rows="4"
          formControlName="text"
          aria-required="true"
          [id]="fieldId()"
          [attr.aria-invalid]="!!error()"
          [attr.aria-describedby]="description()"
        ></textarea>
      </app-form-field>
      <!-- Not in the message of the field, which screen readers would then read at every key. -->
      @if (left(); as left) {
        <p class="left" [id]="fieldId() + '-left'">{{ left }}</p>
      }
      <div class="buttons">
        <!-- The field keeps the focus until the click. Leaving it can show a message there, which
             would move this button away from the pointer. -->
        <button
          class="button button-quiet"
          type="button"
          (mousedown)="$event.preventDefault()"
          (click)="cancelled.emit()"
        >
          Cancel
        </button>
        <button class="button button-primary" type="submit" [disabled]="!!problem()">Send</button>
      </div>
    </form>
  `,
  styleUrl: './reply-form.scss',
})
export class ReplyForm implements OnInit {
  readonly message = input.required<Message>();
  /** Fills in the form when it is created. */
  readonly text = input('');
  readonly textChange = output<string>();
  readonly submitted = output<string>();
  readonly cancelled = output();

  protected readonly form = new FormGroup({
    text: new FormControl('', {
      nonNullable: true,
      validators: ({ value }) => {
        const problem = replyProblem(value as string);
        return problem ? { problem } : null;
      },
    }),
  });
  private readonly control = this.form.controls.text;
  private readonly controlChange = toSignal(this.control.events);

  protected readonly fieldId = computed(() => `reply-text-${this.message().id}`);
  private readonly isAnswered = computed(() => this.message().replies.length > 0);
  protected readonly problem = computed(() => {
    this.controlChange();
    if (this.isAnswered()) return 'This message already has a reply, so this one cannot be sent.';
    return this.control.getError('problem') as string | undefined;
  });
  /** What is wrong with the text is shown only once the field was left or changed. */
  protected readonly error = computed(() => {
    this.controlChange();
    return this.isAnswered() || this.control.touched || this.control.dirty
      ? this.problem()
      : undefined;
  });
  protected readonly left = computed(() => {
    this.controlChange();
    return charactersLeft(this.control.value);
  });
  protected readonly description = computed(() => {
    if (this.error()) return `${this.fieldId()}-message`;
    return this.left() ? `${this.fieldId()}-left` : null;
  });

  constructor() {
    this.control.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((text) => this.textChange.emit(text));
  }

  ngOnInit(): void {
    if (!this.text()) return;
    this.control.setValue(this.text(), { emitEvent: false });
    this.control.markAsDirty();
  }

  protected submit(): void {
    if (!this.problem()) this.submitted.emit(this.control.value);
  }

  protected closeWithEscape(event: Event): void {
    const key = event as KeyboardEvent;
    // While composing a character, Escape is for the input method.
    if (hasModifierKey(key) || key.isComposing) return;
    key.preventDefault();
    this.cancelled.emit();
  }
}
