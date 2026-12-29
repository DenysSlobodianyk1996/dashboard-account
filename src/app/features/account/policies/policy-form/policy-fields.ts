import {
  type AbstractControl,
  type AsyncValidatorFn,
  FormControl,
  FormGroup,
  type ValidationErrors,
  Validators,
} from '@angular/forms';

import type { Policy, PolicyFields } from '../with-policies';

/** What the controls hold: text, which is empty for a missing value. */
export interface FormFields {
  policyNo: string;
  lob: string;
  /** Such as "2026-09-01". */
  effective: string;
  expiration: string;
  /** With or without thousands separators. */
  premium: string;
  status: Policy['status'];
}

export type FieldName = keyof FormFields;
export type PolicyFormGroup = FormGroup<{ [Name in FieldName]: FormControl<FormFields[Name]> }>;

const MAX_NUMBER_LENGTH = 20;

/** By the key of the error. A rule about two fields has its error in the group, under the field. */
const MESSAGES: Record<string, string> = {
  characters: 'Use only letters, digits and hyphens.',
  length: `Use at most ${MAX_NUMBER_LENGTH} characters.`,
  inUse: 'This number is already in use. Enter another.',
  checkFailed: 'The number could not be checked.',
  numberMissing: 'An active policy needs a number.',
  lobMissing: 'Choose a line of business.',
  date: 'Enter a valid date.',
  effectiveMissing: 'An active policy needs an effective date.',
  expirationMissing: 'An active policy needs an expiration date.',
  order: 'Must be after the effective date.',
  premiumMissing: 'Enter the renewal premium.',
  wholeDollars: 'Enter whole dollars, such as 64,830.',
  notPositive: 'Must be more than 0.',
  tooLarge: 'Enter a smaller amount.',
};

/** `uniqueNumber` checks the policy number once it follows the other rules. */
export function createPolicyForm(uniqueNumber?: AsyncValidatorFn): PolicyFormGroup {
  const control = <T>(value: T, ...validators: ((control: AbstractControl) => Errors)[]) =>
    new FormControl(value, { nonNullable: true, validators });

  const policyNo = control('', policyNoRules);
  if (uniqueNumber) policyNo.addAsyncValidators(uniqueNumber);

  return new FormGroup(
    {
      policyNo,
      lob: control('', (lob) => (Validators.required(lob) ? { lobMissing: true } : null)),
      effective: control(''),
      expiration: control(''),
      premium: control('', premiumRules),
      status: control<Policy['status']>('Pending'),
    },
    { validators: rulesBetweenFields },
  );
}

/** The message of each field that breaks a rule. */
export function errorsOf(form: PolicyFormGroup): Partial<Record<FieldName, string>> {
  const messages: Partial<Record<FieldName, string>> = {};
  for (const name of Object.keys(form.controls) as FieldName[]) {
    const errors: Errors = form.controls[name].errors ?? form.errors?.[name] ?? null;
    if (errors) messages[name] = MESSAGES[Object.keys(errors)[0]];
  }
  return messages;
}

/** Only for a valid form. */
export function readFields(form: PolicyFormGroup): PolicyFields {
  const { policyNo, lob, effective, expiration, premium, status } = form.getRawValue();
  return {
    policyNo: policyNo.trim() || null,
    lob,
    effective: effective || null,
    expiration: expiration || null,
    premium: readAmount(premium) ?? 0,
    status,
  };
}

/** Whole dollars, or `null` for anything else. */
export function readAmount(text: string): number | null {
  const digits = text.trim().replaceAll(',', '');
  return /^\d+$/.test(digits) ? Number(digits) : null;
}

type Errors = ValidationErrors | null;

function policyNoRules({ value }: AbstractControl<string>): Errors {
  const policyNo = value.trim();
  if (!/^[a-z\d-]*$/i.test(policyNo)) return { characters: true };
  return policyNo.length > MAX_NUMBER_LENGTH ? { length: true } : null;
}

function premiumRules({ value }: AbstractControl<string>): Errors {
  if (value.trim() === '') return { premiumMissing: true };
  const amount = readAmount(value);
  if (amount === null) return { wholeDollars: true };
  if (amount === 0) return { notPositive: true };
  return Number.isSafeInteger(amount) ? null : { tooLarge: true };
}

function rulesBetweenFields(form: AbstractControl<FormFields>): Errors {
  const { policyNo, effective, expiration, status } = form.value;
  const errors: Partial<Record<FieldName, Errors>> = {};
  if (status === 'Active') {
    if (!policyNo.trim()) errors.policyNo = { numberMissing: true };
    if (!effective) errors.effective = { effectiveMissing: true };
    if (!expiration) errors.expiration = { expirationMissing: true };
  }
  // Dates such as "2026-09-01" have the same order as text.
  if (effective && expiration && expiration <= effective) errors.expiration = { order: true };
  return Object.keys(errors).length > 0 ? errors : null;
}
