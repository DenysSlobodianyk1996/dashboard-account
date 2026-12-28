import { Component, computed, input, output, viewChild } from '@angular/core';

import { Popup } from '../../../shared/popup/popup';
import {
  ACCOUNT_APPETITES,
  ACCOUNT_STATUSES,
  AccountFilters,
  NO_FILTERS,
  STATUS_LABELS,
} from './my-accounts-options';

/** The Filter button with its popup. Nothing changes before Apply or Clear. */
@Component({
  selector: 'app-account-filter-menu',
  imports: [Popup],
  template: `
    <app-popup panelLabel="Filter accounts">
      {{ count() ? 'Filter (' + count() + ')' : 'Filter' }}
      <ng-template>
        <form #form (submit)="apply($event, form)">
          <fieldset class="menu-options">
            <legend>Status</legend>
            @for (status of statuses; track status) {
              <label>
                <input
                  type="checkbox"
                  name="status"
                  [value]="status"
                  [checked]="filters().statuses.includes(status)"
                />
                {{ statusLabels[status] }}
              </label>
            }
          </fieldset>
          <fieldset class="menu-options">
            <legend>Appetite</legend>
            @for (appetite of appetites; track appetite) {
              <label>
                <input
                  type="checkbox"
                  name="appetite"
                  [value]="appetite"
                  [checked]="filters().appetites.includes(appetite)"
                />
                {{ appetite }}
              </label>
            }
          </fieldset>
          <div class="menu-buttons">
            <button class="button button-quiet" type="button" (click)="finish(noFilters)">
              Clear
            </button>
            <button class="button button-primary" type="submit">Apply</button>
          </div>
        </form>
      </ng-template>
    </app-popup>
  `,
})
export class AccountFilterMenu {
  private readonly popup = viewChild.required(Popup);

  readonly filters = input.required<AccountFilters>();
  readonly filtersChange = output<AccountFilters>();

  protected readonly count = computed(
    () => this.filters().statuses.length + this.filters().appetites.length,
  );
  protected readonly statuses = ACCOUNT_STATUSES;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly appetites = ACCOUNT_APPETITES;
  protected readonly noFilters = NO_FILTERS;

  /** Focuses the Filter button. */
  focus(): void {
    this.popup().focus();
  }

  protected apply(event: Event, form: HTMLFormElement): void {
    event.preventDefault();
    const chosen = new FormData(form);
    this.finish({
      statuses: ACCOUNT_STATUSES.filter((status) => chosen.getAll('status').includes(status)),
      appetites: ACCOUNT_APPETITES.filter((appetite) =>
        chosen.getAll('appetite').includes(appetite),
      ),
    });
  }

  protected finish(filters: AccountFilters): void {
    this.filtersChange.emit(filters);
    this.popup().close();
  }
}
