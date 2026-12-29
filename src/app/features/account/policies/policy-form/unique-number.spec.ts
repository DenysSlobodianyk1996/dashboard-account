import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';

import { API_BASE_URL } from '../../../../core/api/api-base-url';
import { errorInterceptor } from '../../../../core/http/error-interceptor';
import { UniqueNumber } from './unique-number';

function setUp(ownNumber?: string | null) {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([errorInterceptor])),
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: 'api' },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const control = new FormControl('', {
    nonNullable: true,
    validators: ({ value }) => (value.includes('_') ? { characters: true } : null),
    asyncValidators: TestBed.inject(UniqueNumber).validator(ownNumber),
  });
  const request = (policyNo: string) =>
    http.expectOne(`api/policies/check-unique?policyNo=${policyNo}`);
  return { control, http, request };
}

describe('UniqueNumber', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('asks the API 400 ms after the last change', () => {
    const { control, http, request } = setUp();

    control.setValue('PL-1');
    vi.advanceTimersByTime(300);
    control.setValue('PL-12');
    vi.advanceTimersByTime(399);
    http.verify();
    expect(control.pending).toBe(true);

    vi.advanceTimersByTime(1);
    request('PL-12').flush({ unique: true });
    expect(control.valid).toBe(true);
  });

  it('refuses a number that is in use', () => {
    const { control, request } = setUp();

    control.setValue('17030212');
    vi.advanceTimersByTime(400);
    request('17030212').flush({ unique: false });

    expect(control.errors).toEqual({ inUse: true });
  });

  it('takes only the newest answer', () => {
    const { control, request } = setUp();
    control.setValue('PL-1');
    vi.advanceTimersByTime(400);
    const older = request('PL-1');

    control.setValue('PL-2');
    vi.advanceTimersByTime(400);

    expect(older.cancelled).toBe(true);
    expect(control.pending).toBe(true);
    request('PL-2').flush({ unique: false });
    expect(control.errors).toEqual({ inUse: true });
  });

  it('leaves out outer spaces', () => {
    const { control, request } = setUp();

    control.setValue('  PL-1 ');
    vi.advanceTimersByTime(400);

    request('PL-1').flush({ unique: true });
    expect(control.valid).toBe(true);
  });

  it.each(['', '   ', 'PL_1'])('does not check "%s", also when a check was under way', (value) => {
    const { control, http } = setUp();
    control.setValue('PL-1');

    control.setValue(value);
    vi.advanceTimersByTime(400);

    http.verify();
    expect(control.pending).toBe(false);
  });

  it.each(['PL-2026-0042', ' pl-2026-0042 '])(
    'accepts the own number of the policy at once, written as "%s"',
    (value) => {
      const { control, http } = setUp('PL-2026-0042');

      control.setValue(value);
      expect(control.valid).toBe(true);

      vi.advanceTimersByTime(400);
      http.verify();
    },
  );

  it('checks another number of a policy that has one', () => {
    const { control, request } = setUp('PL-2026-0042');

    control.setValue('PL-2026-004');
    vi.advanceTimersByTime(400);

    request('PL-2026-004').flush({ unique: false });
    expect(control.errors).toEqual({ inUse: true });
  });

  it('reports a failed check, and can check again', () => {
    const { control, request } = setUp();
    control.setValue('PL-1');
    vi.advanceTimersByTime(400);
    request('PL-1').flush({}, { status: 500, statusText: 'Internal Server Error' });
    expect(control.errors).toEqual({ checkFailed: true });

    control.updateValueAndValidity();
    vi.advanceTimersByTime(400);
    request('PL-1').flush({ unique: true });

    expect(control.valid).toBe(true);
  });
});
