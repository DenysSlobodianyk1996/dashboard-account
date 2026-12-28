import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition } from '@angular/cdk/overlay';
import {
  afterRenderEffect,
  Component,
  computed,
  DOCUMENT,
  ElementRef,
  inject,
  InjectionToken,
  signal,
  viewChild,
} from '@angular/core';

import { DemoApi } from '../api/demo-api';
import { CURRENT_USER } from '../current-user';
import { Role, RoleStore, ROLES } from '../role/role-store';

export const RELOAD_PAGE = new InjectionToken<() => void>('RELOAD_PAGE', {
  factory: () => {
    const { location } = inject(DOCUMENT);
    return () => location.reload();
  },
});

const ROLE_RIGHTS: Record<Role, string> = {
  Underwriter: 'can edit',
  Viewer: 'read only',
};

const BELOW_RIGHT_ALIGNED: ConnectedPosition = {
  originX: 'end',
  originY: 'bottom',
  overlayX: 'end',
  overlayY: 'top',
  offsetY: 8,
};

/**
 * A non-modal dialog, not an ARIA menu: it holds radio buttons that keep it open, while a menu
 * closes on each choice and may contain only menu items.
 */
@Component({
  selector: 'app-avatar-menu',
  imports: [CdkConnectedOverlay, CdkOverlayOrigin],
  templateUrl: './avatar-menu.html',
  styleUrl: './avatar-menu.scss',
})
export class AvatarMenu {
  private readonly document = inject(DOCUMENT);
  private readonly roles = inject(RoleStore);
  private readonly demoApi = inject(DemoApi);
  private readonly reloadPage = inject(RELOAD_PAGE);
  private readonly trigger = viewChild.required<ElementRef<HTMLElement>>('trigger');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');

  protected readonly user = CURRENT_USER;
  protected readonly positions = [BELOW_RIGHT_ALIGNED];
  protected readonly role = this.roles.role;
  protected readonly roleOptions = ROLES.map((role) => ({
    role,
    label: `${role}: ${ROLE_RIGHTS[role]}`,
  }));
  protected readonly triggerLabel = computed(
    () => `${CURRENT_USER.name}, ${this.role().toLowerCase()}. Open account menu`,
  );
  protected readonly canReset = this.demoApi.active;
  protected readonly open = signal(false);

  constructor() {
    afterRenderEffect(() => {
      this.panel()?.nativeElement.querySelector<HTMLElement>('input:checked')?.focus();
    });
  }

  protected toggle(): void {
    this.open.update((open) => !open);
  }

  protected chooseRole(role: Role): void {
    this.roles.setRole(role);
  }

  protected closeWhenFocusLeaves({ relatedTarget }: FocusEvent): void {
    // Without a target the focus went nowhere: the window lost it, or plain text was clicked.
    if (!(relatedTarget instanceof Node)) return;
    const stays = [this.panel(), this.trigger()].some((part) =>
      part?.nativeElement.contains(relatedTarget),
    );
    if (!stays) this.open.set(false);
  }

  protected closed(): void {
    this.open.set(false);
    // The focus was inside the removed panel, unless the user has already moved it elsewhere.
    if (this.document.activeElement === this.document.body) {
      this.trigger().nativeElement.focus();
    }
  }

  protected resetDemoData(): void {
    this.demoApi.reset();
    this.reloadPage();
  }
}
