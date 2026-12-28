import { httpResource } from '@angular/common/http';
import { Component, computed, inject, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';

import { API_BASE_URL } from '../api/api-base-url';
import { CURRENT_USER } from '../current-user';
import { AvatarMenu } from './avatar-menu';

@Component({
  selector: 'app-header',
  imports: [AvatarMenu],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  private readonly router = inject(Router);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  /** One work item is requested, because only the total in the response headers is needed. */
  private readonly openTasks = httpResource<unknown>(() => ({
    url: `${this.apiBaseUrl}/workQueue`,
    params: { assignee: CURRENT_USER.name, _limit: 1 },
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

  private readonly searchedText = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(map((params) => params.get('q') ?? '')),
    { requireSync: true },
  );
  /** What is typed. It starts again from the address whenever the search there changes. */
  protected readonly searchText = linkedSignal(() => this.searchedText());

  protected search(event: Event): void {
    event.preventDefault();
    const text = this.searchText().trim();
    this.searchText.set(text);
    void this.router.navigate(['/dashboard'], {
      queryParams: { q: text || null },
      queryParamsHandling: 'merge',
    });
  }
}
