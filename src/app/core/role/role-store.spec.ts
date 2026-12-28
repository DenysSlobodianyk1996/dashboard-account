import { TestBed } from '@angular/core/testing';

import { RoleStore } from './role-store';

/** A new injector stands for a reload: only what the browser stored is left. */
function openApp(): RoleStore {
  TestBed.resetTestingModule();
  return TestBed.inject(RoleStore);
}

describe('RoleStore', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('starts as Underwriter', () => {
    const roles = openApp();

    expect(roles.role()).toBe('Underwriter');
    expect(roles.isUnderwriter()).toBe(true);
  });

  it('keeps the chosen role after a reload', () => {
    openApp().setRole('Viewer');

    const reloaded = openApp();

    expect(reloaded.role()).toBe('Viewer');
    expect(reloaded.isUnderwriter()).toBe(false);
  });

  it('can switch back to Underwriter', () => {
    openApp().setRole('Viewer');
    openApp().setRole('Underwriter');

    expect(openApp().role()).toBe('Underwriter');
  });

  it('starts as Underwriter when the stored role is unknown', () => {
    openApp().setRole('Viewer');
    localStorage.setItem(localStorage.key(0) ?? '', 'Admin');

    expect(openApp().role()).toBe('Underwriter');
  });

  it('still switches when the browser refuses to store data', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);
    const roles = openApp();

    roles.setRole('Viewer');

    expect(roles.role()).toBe('Viewer');
  });
});

function refuse(): never {
  throw new DOMException('Access is denied', 'SecurityError');
}
