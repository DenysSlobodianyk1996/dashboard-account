import { Component, computed, input, output, viewChild } from '@angular/core';

import { Popup } from '../popup/popup';
import { chooseFilters, type FilterGroup, type Filters } from './filters';

/** The Filter button with its popup. Nothing changes before Apply or Clear. */
@Component({
  selector: 'app-filter-menu',
  imports: [Popup],
  template: `
    <app-popup [panelLabel]="panelLabel()">
      {{ count() ? 'Filter (' + count() + ')' : 'Filter' }}
      <ng-template>
        <form #form (submit)="apply($event, form)">
          @for (group of groups(); track group.name) {
            <fieldset class="menu-options">
              <legend>{{ group.label }}</legend>
              @for (option of group.options; track option.value) {
                <label>
                  <input
                    type="checkbox"
                    [name]="group.name"
                    [value]="option.value"
                    [checked]="filters()[group.name].includes(option.value)"
                  />
                  {{ option.label }}
                </label>
              }
            </fieldset>
          }
          <div class="menu-buttons">
            <button class="button button-quiet" type="button" (click)="clear()">Clear</button>
            <button class="button button-primary" type="submit">Apply</button>
          </div>
        </form>
      </ng-template>
    </app-popup>
  `,
})
export class FilterMenu<F extends Filters<F>> {
  private readonly popup = viewChild.required(Popup);

  /** Names the panel, such as "Filter accounts". */
  readonly panelLabel = input.required<string>();
  readonly groups = input.required<readonly FilterGroup<F>[]>();
  readonly filters = input.required<NoInfer<F>>();
  readonly filtersChange = output<F>();

  protected readonly count = computed(() =>
    this.groups().reduce((count, { name }) => count + this.filters()[name].length, 0),
  );

  /** Focuses the Filter button. */
  focus(): void {
    this.popup().focus();
  }

  protected apply(event: Event, form: HTMLFormElement): void {
    event.preventDefault();
    const chosen = new FormData(form);
    this.finish(chooseFilters(this.groups(), (name, value) => chosen.getAll(name).includes(value)));
  }

  protected clear(): void {
    this.finish(chooseFilters(this.groups(), () => false));
  }

  private finish(filters: F): void {
    this.filtersChange.emit(filters);
    this.popup().close();
  }
}
