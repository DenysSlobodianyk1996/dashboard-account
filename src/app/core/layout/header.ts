import { Component, computed, inject } from '@angular/core';

import { CURRENT_USER } from '../current-user';
import { OpenTasks } from '../open-tasks';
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
  private readonly openTasks = inject(OpenTasks);

  protected readonly greeting = computed(() => {
    const welcome = `Hi ${CURRENT_USER.name}, welcome!`;
    const total = this.openTasks.total();
    // Without a total from the API the count is left out: a guess such as 0 would be wrong.
    if (!total) return welcome;
    return `${welcome} You have ${total} open ${total === '1' ? 'task' : 'tasks'}.`;
  });

  constructor() {
    this.openTasks.load();
  }

  protected search(event: Event): void {
    event.preventDefault();
    this.accountSearch.openMyAccounts();
  }
}
