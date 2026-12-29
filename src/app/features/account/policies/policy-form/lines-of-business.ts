import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, shareReplay } from 'rxjs';

import { API_BASE_URL } from '../../../../core/api/api-base-url';
import { SKIP_ERROR_NOTIFICATION } from '../../../../core/http/error-interceptor';

/** The lines of business that a policy can cover. */
@Service()
export class LinesOfBusiness {
  /**
   * Requested on the first use and then kept, because they do not change while the app is open.
   * `shareReplay` does not keep a failure: whoever comes next requests them again.
   */
  readonly names = inject(HttpClient)
    .get<{ id: number; name: string }[]>(`${inject(API_BASE_URL)}/linesOfBusiness`, {
      context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
    })
    .pipe(
      map((lines) => lines.map(({ name }) => name)),
      shareReplay(1),
    );
}
