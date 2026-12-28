import { HttpContext, httpResource } from '@angular/common/http';
import { Component, computed, inject } from '@angular/core';

import { API_BASE_URL } from '../api/api-base-url';
import { CURRENT_USER } from '../current-user';
import { SKIP_ERROR_NOTIFICATION } from '../http/error-interceptor';
import { AccountSearch } from '../search/account-search';
import { AvatarMenu } from './avatar-menu';

@Component({
  selector: 'app-header',
  imports: [AvatarMenu],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  protected readonly accountSearch = inject(AccountSearch);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  /** One work item is requested, because only the total in the response headers is needed. */
  private readonly openTasks = httpResource<unknown>(() => ({
    url: `${this.apiBaseUrl}/workQueue`,
    params: { assignee: CURRENT_USER.name, _limit: 1 },
    // The greeting then has no count. When the Work Queue fails too, its block shows the error.
    context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
  }));

  protected readonly greeting = computed(() => {
    const welcome = `Hi ${CURRENT_USER.name}, welcome!`;
    const total = this.openTasks.hasValue()
      ? this.openTasks.headers()?.get('X-Total-Count')
      : undefined;
    // Without a total from the API the count is left out: a guess such as 0 would be wrong.
    if (!total) return welcome;
    return `${welcome} You have ${total} open ${total === '1' ? 'task' : 'tasks'}.`;
  });

  protected search(event: Event): void {
    event.preventDefault();
    this.accountSearch.openMyAccounts();
  }
}
