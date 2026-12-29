import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import type { AbstractControl, AsyncValidatorFn } from '@angular/forms';
import { catchError, map, of, switchMap, timer } from 'rxjs';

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
      const policyNo = value.trim();
      if (!policyNo || policyNo.toLowerCase() === ownNumber?.trim().toLowerCase()) return of(null);

      return timer(TYPING_PAUSE).pipe(
        switchMap(() =>
          this.http.get<{ unique: boolean }>(`${this.apiBaseUrl}/policies/check-unique`, {
            params: { policyNo },
            context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
          }),
        ),
        map(({ unique }) => (unique ? null : { inUse: true })),
        catchError(() => of({ checkFailed: true })),
      );
    };
  }
}
