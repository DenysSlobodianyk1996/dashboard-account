import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import type { AbstractControl, AsyncValidatorFn } from '@angular/forms';
import { catchError, map, type Observable, of, switchMap, timer } from 'rxjs';

import { API_BASE_URL } from '../../../../core/api/api-base-url';
import { SKIP_ERROR_NOTIFICATION } from '../../../../core/http/error-interceptor';

/** In milliseconds after the last change. */
const TYPING_PAUSE = 400;

/** Asks the API whether a policy number is still free. */
@Service()
export class UniqueNumber {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  /**
   * The error is `inUse`, or `checkFailed` when there was no answer. Angular runs this again on
   * each change and drops the run before it, which cancels its pause or its request.
   *
   * @param ownNumber Of the edited policy. The API reports it as in use, so it is not checked.
   */
  validator(ownNumber: string | null = null): AsyncValidatorFn {
    return ({ value }: AbstractControl<string>) => {
      if (!needsCheck(value, ownNumber)) return of(null);

      return timer(TYPING_PAUSE).pipe(
        switchMap(() => this.isFree(value, ownNumber)),
        map((isFree) => (isFree ? null : { inUse: true })),
        catchError(() => of({ checkFailed: true })),
      );
    };
  }

  /** Asks at once. A missing number and the policy's own are free without asking. */
  isFree(policyNo: string | null, ownNumber: string | null): Observable<boolean> {
    if (!needsCheck(policyNo, ownNumber)) return of(true);

    return this.http
      .get<{ unique: boolean }>(`${this.apiBaseUrl}/policies/check-unique`, {
        params: { policyNo: policyNo.trim() },
        context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
      })
      .pipe(map(({ unique }) => unique));
  }
}

function needsCheck(policyNo: string | null, ownNumber: string | null): policyNo is string {
  const written = policyNo?.trim().toLowerCase();
  return !!written && written !== ownNumber?.trim().toLowerCase();
}
