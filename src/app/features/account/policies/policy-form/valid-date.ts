import { Directive, ElementRef, inject } from '@angular/core';
import { NG_VALIDATORS, type ValidationErrors, type Validator } from '@angular/forms';

/**
 * Refuses a date that does not exist or is only partly filled in. The browser gives an empty value
 * for it, so only the field itself can tell it from a missing date. Also checks `min` and `max`.
 */
@Directive({
  selector: 'input[appValidDate]',
  providers: [{ provide: NG_VALIDATORS, useExisting: ValidDate, multi: true }],
  // There is no `input` event while the value stays empty.
  host: { '(keyup)': 'check()', '(blur)': 'check()' },
})
export class ValidDate implements Validator {
  private readonly field = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  protected check: () => void = () => undefined;

  validate(): ValidationErrors | null {
    const { badInput, rangeUnderflow, rangeOverflow } = this.field.validity;
    return badInput || rangeUnderflow || rangeOverflow ? { date: true } : null;
  }

  registerOnValidatorChange(check: () => void): void {
    this.check = check;
  }
}
