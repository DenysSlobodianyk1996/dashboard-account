import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  OnInit,
  output,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { merge, startWith, Subject, switchMap } from 'rxjs';

import { type Load, toLoad } from '../../../../shared/load/load';
import type { ChangeForm } from '../policy-changes';
import type { PolicyFields } from '../with-policies';
import { FormField } from './form-field';
import { LinesOfBusiness } from './lines-of-business';
import {
  createPolicyForm,
  errorsOf,
  type FieldName,
  formatAmount,
  readAmount,
  readFields,
  writeFields,
} from './policy-fields';
import { UniqueNumber } from './unique-number';
import { ValidDate } from './valid-date';

/** The fields of a policy. What happens to them is up to the component around the form. */
@Component({
  selector: 'app-policy-form',
  imports: [FormField, ReactiveFormsModule, ValidDate],
  templateUrl: './policy-form.html',
  styleUrl: './policy-form.scss',
})
export class PolicyForm implements OnInit, ChangeForm {
  /** Such as "Add policy". */
  readonly submitLabel = input.required<string>();
  /** Fills in the form when it opens. A new policy has none. */
  readonly policy = input<PolicyFields>();
  /** Nothing can be changed or sent meanwhile. */
  readonly saving = input(false);
  readonly submitted = output<PolicyFields>();
  readonly cancelled = output();

  isOpen = true;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly numberField = viewChild.required<ElementRef<HTMLElement>>('numberField');
  private readonly submitButton = viewChild.required<ElementRef<HTMLElement>>('submitButton');

  protected readonly form = createPolicyForm();
  /** The group alone does not report when a second control is left. */
  private readonly formChange = toSignal(
    merge(this.form.events, ...Object.values(this.form.controls).map(({ events }) => events)),
  );
  protected readonly valid = computed(() => {
    this.formChange();
    return this.form.valid;
  });
  protected readonly isActive = computed(() => {
    this.formChange();
    return this.form.controls.status.value === 'Active';
  });
  protected readonly checkingNumber = computed(() => {
    this.formChange();
    return this.form.controls.policyNo.pending;
  });
  protected readonly numberCheckFailed = computed(() => {
    this.formChange();
    return this.form.controls.policyNo.hasError('checkFailed');
  });
  /** Only of the fields that were left or changed. */
  protected readonly errors = computed(() => {
    this.formChange();
    const errors = errorsOf(this.form);
    for (const name of Object.keys(errors) as FieldName[]) {
      const { touched, dirty } = this.form.controls[name];
      if (!touched && !dirty) delete errors[name];
    }
    return errors;
  });

  private readonly uniqueNumber = inject(UniqueNumber);
  private readonly linesOfBusiness = inject(LinesOfBusiness);
  private readonly retryLines = new Subject<void>();
  protected readonly linesLoad = toSignal<Load<string[]>, Load<string[]>>(
    this.retryLines.pipe(
      startWith(undefined),
      switchMap(() => toLoad(this.linesOfBusiness.names)),
    ),
    { initialValue: { status: 'loading' } },
  );
  protected readonly lines = computed(() => {
    const load = this.linesLoad();
    const lines = load.status === 'loaded' ? load.value : [];
    // The policy keeps its line also while they load, or without them.
    const own = this.policy()?.lob;
    return own === undefined || lines.includes(own) ? lines : [...lines, own];
  });
  protected readonly linesFailed = computed(() => this.linesLoad().status === 'failed');

  constructor() {
    // For a policy that arrives after the dialog has opened. Before that, the form is not on the page.
    afterNextRender(() => this.numberField().nativeElement.focus());
    inject(DestroyRef).onDestroy(() => (this.isOpen = false));
  }

  ngOnInit(): void {
    const policy = this.policy();
    const { policyNo } = this.form.controls;
    // Reads its own number each time, because undoing a change also brings that back.
    policyNo.addAsyncValidators((control) =>
      this.uniqueNumber.validator(this.policy()?.policyNo)(control),
    );
    if (policy) writeFields(this.form, policy);
  }

  protected loadLines(): void {
    this.retryLines.next();
  }

  protected checkNumber(): void {
    this.form.controls.policyNo.updateValueAndValidity();
  }

  protected formatPremium(): void {
    const { premium } = this.form.controls;
    const amount = readAmount(premium.value);
    if (amount !== null && premium.valid) premium.setValue(formatAmount(amount));
  }

  /** Also called for "Try again" in a notification, when the button of the form can be disabled. */
  submit(): void {
    if (this.saving()) return;
    if (!this.form.valid) {
      this.showProblem();
      return;
    }
    // The field that has the focus is about to be disabled.
    this.submitButton().nativeElement.focus();
    this.submitted.emit(readFields(this.form));
  }

  /** Goes to the first field to correct, or to the number while it is still being checked. */
  private showProblem(): void {
    this.form.markAllAsTouched();
    const [name = 'policyNo'] = Object.keys(errorsOf(this.form));
    this.host.querySelector<HTMLElement>(`[formControlName="${name}"]`)?.focus();
  }
}
