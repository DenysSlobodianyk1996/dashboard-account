import { Component, input, output, viewChild } from '@angular/core';

import { Popup } from '../../../shared/popup/popup';
import { ACCOUNT_SORT_FIELDS, AccountSort, SORT_LABELS } from './my-accounts-options';

/** The Sort button with its popup. Nothing changes before Apply or Clear. */
@Component({
  selector: 'app-account-sort-menu',
  imports: [Popup],
  template: `
    <app-popup panelLabel="Sort accounts">
      Sort
      <ng-template>
        <form #form (submit)="apply($event, form)">
          <fieldset class="menu-options">
            <legend>Sort by</legend>
            @for (field of fields; track field) {
              <label>
                <!-- Required: an order alone would change nothing, without a word. -->
                <input
                  type="radio"
                  name="field"
                  required
                  [value]="field"
                  [checked]="field === sort()?.field"
                />
                {{ labels[field] }}
              </label>
            }
          </fieldset>
          <fieldset class="menu-options">
            <legend>Order</legend>
            <label>
              <input type="radio" name="order" value="asc" [checked]="sort()?.order !== 'desc'" />
              Ascending
            </label>
            <label>
              <input type="radio" name="order" value="desc" [checked]="sort()?.order === 'desc'" />
              Descending
            </label>
          </fieldset>
          <div class="menu-buttons">
            <button class="button button-quiet" type="button" (click)="finish(null)">Clear</button>
            <button class="button button-primary" type="submit">Apply</button>
          </div>
        </form>
      </ng-template>
    </app-popup>
  `,
})
export class AccountSortMenu {
  private readonly popup = viewChild.required(Popup);

  readonly sort = input.required<AccountSort | null>();
  readonly sortChange = output<AccountSort | null>();

  protected readonly fields = ACCOUNT_SORT_FIELDS;
  protected readonly labels = SORT_LABELS;

  protected apply(event: Event, form: HTMLFormElement): void {
    event.preventDefault();
    const chosen = new FormData(form);
    const field = ACCOUNT_SORT_FIELDS.find((option) => option === chosen.get('field'));
    if (field) this.finish({ field, order: chosen.get('order') === 'desc' ? 'desc' : 'asc' });
  }

  protected finish(sort: AccountSort | null): void {
    this.sortChange.emit(sort);
    this.popup().close();
  }
}
