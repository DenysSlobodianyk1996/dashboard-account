import { Component, computed, inject } from '@angular/core';

import { Popup } from '../../shared/popup/popup';
import { DemoApi } from '../api/demo-api';
import { CURRENT_USER } from '../current-user';
import { Role, RoleStore, ROLES } from '../role/role-store';
import { RELOAD_PAGE } from '../routing/reload-page';

const ROLE_RIGHTS: Record<Role, string> = {
  Underwriter: 'can edit',
  Viewer: 'read only',
};

@Component({
  selector: 'app-avatar-menu',
  imports: [Popup],
  templateUrl: './avatar-menu.html',
  styleUrl: './avatar-menu.scss',
})
export class AvatarMenu {
  private readonly roles = inject(RoleStore);
  private readonly demoApi = inject(DemoApi);
  private readonly reloadPage = inject(RELOAD_PAGE);

  protected readonly user = CURRENT_USER;
  protected readonly role = this.roles.role;
  protected readonly roleOptions = ROLES.map((role) => ({
    role,
    label: `${role}: ${ROLE_RIGHTS[role]}`,
  }));
  /** Starts with the initials, which is what the button shows. */
  protected readonly triggerLabel = computed(
    () =>
      `${CURRENT_USER.initials}, ${CURRENT_USER.name}, ${this.role().toLowerCase()}. Open account menu`,
  );
  protected readonly canReset = this.demoApi.active;

  protected chooseRole(role: Role): void {
    this.roles.setRole(role);
  }

  protected resetDemoData(): void {
    this.demoApi.reset();
    this.reloadPage();
  }
}
