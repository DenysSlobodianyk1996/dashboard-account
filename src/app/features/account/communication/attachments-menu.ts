import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, computed, inject, input } from '@angular/core';

import { Notifications } from '../../../core/notifications/notifications';
import { formatFileSize } from '../../../shared/format/file-size';
import { MENU_POSITIONS } from '../../../shared/toolbar/group-menu';
import type { Attachment } from './with-messages';

/** A button with the number of attachments of a message, which opens the list of them. */
@Component({
  selector: 'app-attachments-menu',
  imports: [CdkMenu, CdkMenuItem, CdkMenuTrigger],
  template: `
    <button
      class="trigger"
      type="button"
      [id]="triggerId()"
      [attr.aria-label]="count() + ': ' + subject()"
      [cdkMenuTriggerFor]="menu"
      [cdkMenuPosition]="positions"
    >
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">
        <path
          d="M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a1.5 1.5 0 0 1-2.5-2.5L15 7"
        />
      </svg>
      {{ count() }}
    </button>
    <ng-template #menu>
      <div cdkMenu class="menu" [attr.aria-label]="'Attachments: ' + subject()">
        @for (file of attachments(); track $index) {
          <button
            cdkMenuItem
            class="menu-item"
            type="button"
            (cdkMenuItemTriggered)="open(file.name)"
          >
            <!-- The space separates the two for screen readers. -->
            <span class="name">{{ file.name }}</span>&ngsp;<span class="table-detail size">{{
              formatFileSize(file.sizeKb)
            }}</span>
          </button>
        }
      </div>
    </ng-template>
  `,
  styleUrl: './attachments-menu.scss',
})
export class AttachmentsMenu {
  private readonly notifications = inject(Notifications);

  protected readonly formatFileSize = formatFileSize;
  protected readonly positions = MENU_POSITIONS;

  /** At least one. */
  readonly attachments = input.required<Attachment[]>();
  /** The subject of the message, which names it for screen readers. */
  readonly subject = input.required<string>();
  /** The id of the button, for whoever has to find it again. */
  readonly triggerId = input.required<string>();

  protected readonly count = computed(() => {
    const { length } = this.attachments();
    return length === 1 ? '1 attachment' : `${length} attachments`;
  });

  /** The mock API has only the names and sizes of the files. */
  protected open(name: string): void {
    this.notifications.warning('Not available in this demo', {
      detail: `${name} has no content in this demo.`,
    });
  }
}
