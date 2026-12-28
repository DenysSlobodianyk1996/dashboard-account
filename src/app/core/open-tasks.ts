import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';

import { API_BASE_URL } from './api/api-base-url';
import { CURRENT_USER } from './current-user';
import { SKIP_ERROR_NOTIFICATION } from './http/error-interceptor';

/** How many open tasks the user has, for the greeting in the header. */
@Injectable({ providedIn: 'root' })
export class OpenTasks {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/workQueue`;
  private readonly loadedTotal = signal<string | null>(null);

  /** `null` while it is not known. */
  readonly total = this.loadedTotal.asReadonly();

  load(): void {
    this.http
      .get(this.url, {
        // One work item is requested, because only the total in the response headers is needed.
        params: { assignee: CURRENT_USER.name, _limit: 1 },
        // The greeting then has no count. When the Work Queue fails too, its block shows the error.
        context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
        observe: 'response',
      })
      .subscribe({
        next: ({ headers }) => this.loadedTotal.set(headers.get('X-Total-Count')),
        error: () => undefined,
      });
  }
}
