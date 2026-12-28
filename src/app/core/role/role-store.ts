import { computed, Service, signal } from '@angular/core';

export const ROLES = ['Underwriter', 'Viewer'] as const;
export type Role = (typeof ROLES)[number];

const STORAGE_KEY = 'dashboard-account.role';

/** The role of the current user. There is no sign-in: the user picks it, and the browser keeps it. */
@Service()
export class RoleStore {
  private readonly current = signal<Role>(readStoredRole());

  readonly role = this.current.asReadonly();
  readonly isUnderwriter = computed(() => this.current() === 'Underwriter');

  setRole(role: Role): void {
    this.current.set(role);
    try {
      localStorage.setItem(STORAGE_KEY, role);
    } catch {
      // The browser refuses to store data, so the choice lasts until the page is reloaded.
    }
  }
}

function readStoredRole(): Role {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return ROLES.find((role) => role === stored) ?? 'Underwriter';
  } catch {
    return 'Underwriter';
  }
}
