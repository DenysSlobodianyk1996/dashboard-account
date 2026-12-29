import { createPolicyForm, errorsOf, type FormFields, readFields } from './policy-fields';

const valid: FormFields = {
  policyNo: 'PL-2026-0042',
  lob: 'Property',
  effective: '2026-09-01',
  expiration: '2027-08-31',
  premium: '64,830',
  status: 'Active',
};

function fill(changes: Partial<FormFields>) {
  const form = createPolicyForm();
  form.setValue({ ...valid, ...changes });
  return form;
}

describe('the rules of the policy form', () => {
  it('starts a new policy as Pending, and asks for a line and a premium', () => {
    const form = createPolicyForm();

    expect(form.value.status).toBe('Pending');
    expect(errorsOf(form)).toEqual({
      lob: 'Choose a line of business.',
      premium: 'Enter the renewal premium.',
    });
  });

  it('accepts a complete policy', () => {
    const form = fill({});

    expect(errorsOf(form)).toEqual({});
    expect(form.valid).toBe(true);
  });

  it.each(['A', 'pl-2026-0042', '12345678901234567890', '  PL-1  '])(
    'accepts the number "%s"',
    (policyNo) => {
      expect(fill({ policyNo }).valid).toBe(true);
    },
  );

  it.each([
    ['PL 1', 'Use only letters, digits and hyphens.'],
    ['PL_1', 'Use only letters, digits and hyphens.'],
    ['123456789012345678901', 'Use at most 20 characters.'],
  ])('refuses the number "%s"', (policyNo, message) => {
    const form = fill({ policyNo });

    expect(errorsOf(form)).toEqual({ policyNo: message });
    expect(form.valid).toBe(false);
  });

  it('needs the number and both dates for an active policy, but not for a pending one', () => {
    const form = fill({ policyNo: ' ', effective: '', expiration: '' });

    expect(errorsOf(form)).toEqual({
      policyNo: 'An active policy needs a number.',
      effective: 'An active policy needs an effective date.',
      expiration: 'An active policy needs an expiration date.',
    });
    expect(form.valid).toBe(false);

    form.controls.status.setValue('Pending');
    expect(errorsOf(form)).toEqual({});
    expect(form.valid).toBe(true);
  });

  it.each(['2026-08-31', '2026-09-01'])(
    'refuses the expiration date %s, which is not after the effective date',
    (expiration) => {
      const message = 'Must be after the effective date.';

      expect(errorsOf(fill({ expiration }))).toEqual({ expiration: message });
      expect(errorsOf(fill({ expiration, status: 'Pending' }))).toEqual({ expiration: message });
    },
  );

  it('follows a change of the effective date', () => {
    const form = fill({ expiration: '2026-08-31' });

    form.controls.effective.setValue('2026-08-30');

    expect(form.valid).toBe(true);
  });

  it.each([
    ['64830', 64_830],
    ['64,830', 64_830],
    ['1,214,830', 1_214_830],
    [' 1 ', 1],
  ])('reads the premium "%s"', (premium, amount) => {
    const form = fill({ premium });

    expect(form.valid).toBe(true);
    expect(readFields(form).premium).toBe(amount);
  });

  it.each([
    ['  ', 'Enter the renewal premium.'],
    ['0', 'Must be more than 0.'],
    ['-5', 'Enter whole dollars, such as 64,830.'],
    ['64.50', 'Enter whole dollars, such as 64,830.'],
    ['64830,50', 'Enter whole dollars, such as 64,830.'],
    ['64,83', 'Enter whole dollars, such as 64,830.'],
    ['1214,830', 'Enter whole dollars, such as 64,830.'],
    ['64,,830', 'Enter whole dollars, such as 64,830.'],
    ['1e5', 'Enter whole dollars, such as 64,830.'],
    [',', 'Enter whole dollars, such as 64,830.'],
    ['99999999999999999999', 'Enter a smaller amount.'],
  ])('refuses the premium "%s"', (premium, message) => {
    expect(errorsOf(fill({ premium }))).toEqual({ premium: message });
  });

  it('gives the fields as the API keeps them', () => {
    expect(readFields(fill({ policyNo: ' PL-1 ' }))).toEqual({
      policyNo: 'PL-1',
      lob: 'Property',
      effective: '2026-09-01',
      expiration: '2027-08-31',
      premium: 64_830,
      status: 'Active',
    });
    expect(
      readFields(fill({ policyNo: ' ', effective: '', expiration: '', status: 'Pending' })),
    ).toMatchObject({ policyNo: null, effective: null, expiration: null });
  });
});
