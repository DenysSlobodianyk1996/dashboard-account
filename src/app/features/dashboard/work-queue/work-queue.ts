import { hasModifierKey } from '@angular/cdk/keycodes';
import { DatePipe } from '@angular/common';
import { Component, computed, ElementRef, inject, viewChildren } from '@angular/core';

import { CURRENT_USER } from '../../../core/current-user';
import { OpenTasks } from '../../../core/open-tasks';
import { injectAddressState } from '../../../shared/address/address-state';
import { LoadState } from '../../../shared/load/load-state';
import { lastPage } from '../../../shared/paging/page';
import { Paging } from '../../../shared/paging/paging';
import { StatePanel } from '../../../shared/state-panel/state-panel';
import { AccountMenu } from '../account-menu/account-menu';
import { DashboardStore } from '../dashboard-store';
import { WORK_QUEUE_PAGE_SIZE, WorkItem } from './with-work-queue';
import {
  readWorkQueueView,
  WORK_QUEUE_TABS,
  WorkQueueTab,
  writeWorkQueueView,
} from './work-queue-address';

const TAB_LABELS: Record<WorkQueueTab, string> = {
  assigned: 'Assigned to me',
  'pending-review': 'Pending review',
  referrals: 'Referrals',
};

const EMPTY_HEADINGS: Record<WorkQueueTab, string> = {
  assigned: 'Nothing assigned to you',
  'pending-review': 'Nothing to review',
  referrals: 'No referrals',
};

@Component({
  selector: 'app-work-queue',
  imports: [AccountMenu, DatePipe, LoadState, Paging, StatePanel],
  templateUrl: './work-queue.html',
  styleUrl: './work-queue.scss',
})
export class WorkQueue {
  protected readonly store = inject(DashboardStore);
  private readonly openTasks = inject(OpenTasks);
  private readonly address = injectAddressState(readWorkQueueView, writeWorkQueueView);

  protected readonly view = this.address.value;
  protected readonly shown = computed(() => {
    const load = this.store.workQueueLoad();
    return load.status === 'loaded' ? load.value : undefined;
  });

  protected readonly emptyHeading = computed(() => EMPTY_HEADINGS[this.view().tab]);

  protected readonly tabs = computed(() => {
    const counts = this.store.workQueueCounts();
    return WORK_QUEUE_TABS.map((id) => {
      const count = counts[id];
      return { id, label: count === undefined ? TAB_LABELS[id] : `${TAB_LABELS[id]} (${count})` };
    });
  });
  private readonly tabButtons = viewChildren<ElementRef<HTMLElement>>('tabButton');

  protected readonly pageSize = WORK_QUEUE_PAGE_SIZE;
  protected readonly statusColors: Record<WorkItem['status'], string> = {
    New: 'status-blue',
    'Pending Review': 'status-yellow',
    Completed: 'status-green',
  };
  protected readonly describePerson = describePerson;

  constructor() {
    this.store.loadWorkQueue(this.view);
    this.store.loadWorkQueueCounts();

    // Corrects a page in the address that is too high.
    this.address.correct(() => {
      const shown = this.shown();
      const { tab, page } = this.view();
      return shown?.tab === tab && page > lastPage(shown)
        ? { tab, page: lastPage(shown) }
        : undefined;
    });
  }

  protected openTab(tab: WorkQueueTab): void {
    this.address.change({ tab, page: 1 });
  }

  protected openPage(page: number): void {
    this.address.change({ tab: this.view().tab, page });
  }

  protected retry(): void {
    this.store.loadWorkQueue(this.view());
    this.store.loadWorkQueueCounts();
    // The count in the header has most likely failed too, and has no button of its own.
    this.openTasks.load();
  }

  /** The arrow keys only move the focus: opening each tab on the way would fill the history. */
  protected moveFocus(event: KeyboardEvent): void {
    // Such as Alt+Left, which goes back in the browser history.
    if (hasModifierKey(event)) return;
    const buttons = this.tabButtons().map(({ nativeElement }) => nativeElement);
    const current = buttons.findIndex((button) => button === event.target);
    const targets: Record<string, number> = {
      ArrowLeft: current - 1,
      ArrowRight: current + 1,
      Home: 0,
      End: -1,
    };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    buttons.at(targets[event.key] % buttons.length)?.focus();
  }
}

function describePerson(name: string): { name: string; initials: string } {
  if (name === CURRENT_USER.name) return { name: 'Me', initials: CURRENT_USER.initials };
  const words = name.split(' ');
  const initials = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return { name, initials: initials.map(([letter]) => letter).join('') };
}
