import { Dialog } from '@angular/cdk/dialog';
import { hasModifierKey } from '@angular/cdk/keycodes';
import { OVERLAY_DEFAULT_CONFIG } from '@angular/cdk/overlay';
import {
  afterNextRender,
  Component,
  DestroyRef,
  DOCUMENT,
  EnvironmentInjector,
  inject,
  input,
  output,
  TemplateRef,
  viewChild,
} from '@angular/core';

import { NotificationOutlet } from '../../../../core/notifications/notification-outlet';

/**
 * A dialog over the account page, open for as long as this component exists. The content is what
 * comes below the heading. It does not close itself: `closed` asks the component around it to
 * leave the address of the dialog.
 */
@Component({
  selector: 'app-policy-dialog',
  template: `
    <ng-template #dialog>
      <div class="dialog">
        <header>
          <div>
            <h1 id="policy-dialog-heading">{{ heading() }}</h1>
            <p>{{ accountName() }}</p>
          </div>
          <button
            class="close"
            type="button"
            aria-label="Close"
            [disabled]="locked()"
            (click)="closed.emit()"
          >
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
        <ng-content />
      </div>
      <!-- Everything outside the dialog is hidden from screen readers and out of the Tab order. -->
      <app-notification-outlet />
    </ng-template>
  `,
  imports: [NotificationOutlet],
  styleUrl: './policy-dialog.scss',
  providers: [
    Dialog,
    // Popovers are above everything else, and would cover the notifications.
    { provide: OVERLAY_DEFAULT_CONFIG, useValue: { usePopover: false } },
  ],
})
export class PolicyDialog {
  readonly heading = input.required<string>();
  readonly accountName = input.required<string>();
  /** The id of the control that gets the focus back. Without it on the page, the table does. */
  readonly returnFocusTo = input.required<string>();
  /** Keeps the dialog open. */
  readonly locked = input(false);
  readonly closed = output();

  private readonly content = viewChild.required<TemplateRef<unknown>>('dialog');

  constructor() {
    const dialog = inject(Dialog);
    const document = inject(DOCUMENT);
    const destroyRef = inject(DestroyRef);
    // Outlives this component.
    const injector = inject(EnvironmentInjector);

    const returnFocus = (id: string) => {
      // The user may already be somewhere else. The block of a removed row can have taken the focus.
      if (!document.activeElement?.matches('body, #policies-table [tabindex="-1"]')) return;
      const target = document.getElementById(id) ?? document.getElementById('policies-table');
      target?.focus();
    };

    afterNextRender(() => {
      const opened = dialog.open(this.content(), {
        ariaLabelledBy: 'policy-dialog-heading',
        ariaModal: true,
        // Unless the first field below has it.
        autoFocus: 'dialog',
        restoreFocus: false,
        backdropClass: 'dialog-backdrop',
        width: '640px',
        maxWidth: 'calc(100vw - 48px)',
        // Also keeps a click beside the dialog from discarding what was entered.
        disableClose: true,
        // The address decides that.
        closeOnNavigation: false,
      });
      // Missing while the content is still loading.
      opened.overlayRef.overlayElement.querySelector('input')?.focus();
      opened.keydownEvents.subscribe((event) => {
        if (event.key !== 'Escape' || hasModifierKey(event) || this.locked()) return;
        event.preventDefault();
        this.closed.emit();
      });
      destroyRef.onDestroy(() => {
        const id = this.returnFocusTo();
        opened.close();
        // Not before the table shows a change that has just been saved, which can move or hide a row.
        afterNextRender(() => returnFocus(id), { injector });
      });
    });
  }
}
