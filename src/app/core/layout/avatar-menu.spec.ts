import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fireEvent, render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { DemoApi } from '../api/demo-api';
import { RoleStore } from '../role/role-store';
import { RELOAD_PAGE } from '../routing/reload-page';
import { AvatarMenu } from './avatar-menu';

async function setUp({ demoApiActive = false } = {}) {
  const calls: string[] = [];
  const demoApi = { active: signal(demoApiActive), reset: () => calls.push('reset') };
  await render(`<button>Before</button><app-avatar-menu /><button>After</button>`, {
    imports: [AvatarMenu],
    providers: [
      { provide: DemoApi, useValue: demoApi },
      { provide: RELOAD_PAGE, useValue: () => calls.push('reload') },
    ],
  });
  return { user: userEvent.setup(), calls };
}

const trigger = () => screen.getByRole('button', { name: /Open account menu$/ });
const menu = () => screen.queryByRole('dialog', { name: 'Account menu' });
const role = (name: RegExp) => screen.getByRole('radio', { name });

async function openWithKeyboard(user: ReturnType<typeof userEvent.setup>) {
  trigger().focus();
  await user.keyboard('{Enter}');
  await vi.waitFor(() => expect(menu()).toContainElement(document.activeElement as HTMLElement));
}

describe('AvatarMenu', () => {
  beforeEach(() => localStorage.clear());

  it('names the current user and role on its closed button', async () => {
    await setUp();

    expect(trigger()).toHaveAccessibleName('AR, Arthur, underwriter. Open account menu');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(menu()).not.toBeInTheDocument();
  });

  it('moves the focus to the current role when it opens', async () => {
    const { user } = await setUp();

    await openWithKeyboard(user);

    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(within(menu()!).getByText('Signed in as Underwriter')).toBeVisible();
    expect(role(/^Underwriter/)).toBeChecked();
    expect(role(/^Underwriter/)).toHaveFocus();
  });

  it('switches the role and stays open', async () => {
    const { user } = await setUp();
    await openWithKeyboard(user);

    await user.keyboard('{ArrowDown}');

    expect(TestBed.inject(RoleStore).role()).toBe('Viewer');
    expect(role(/^Viewer/)).toBeChecked();
    expect(await within(menu()!).findByText('Signed in as Viewer')).toBeVisible();
    expect(trigger()).toHaveAccessibleName('AR, Arthur, viewer. Open account menu');
  });

  it('closes with Escape and returns the focus to its button', async () => {
    const { user } = await setUp();
    await openWithKeyboard(user);

    // The CDK reads `keyCode`, which user-event does not set and browsers do.
    fireEvent.keyDown(document.activeElement!, { key: 'Escape', keyCode: 27 });

    await vi.waitFor(() => expect(menu()).not.toBeInTheDocument());
    expect(trigger()).toHaveFocus();
  });

  it('closes when its button is pressed again', async () => {
    const { user } = await setUp();
    await user.click(trigger());
    expect(menu()).toBeInTheDocument();

    await user.click(trigger());

    expect(menu()).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it('closes when something else is clicked and leaves the focus there', async () => {
    const { user } = await setUp();
    await user.click(trigger());

    await user.click(screen.getByRole('button', { name: 'After' }));

    await vi.waitFor(() => expect(menu()).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('closes when the keyboard focus moves on to another control', async () => {
    const { user } = await setUp();
    await openWithKeyboard(user);

    screen.getByRole('button', { name: 'After' }).focus();

    await vi.waitFor(() => expect(menu()).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('restores the demo data and then reloads the page', async () => {
    const { user, calls } = await setUp({ demoApiActive: true });
    await user.click(trigger());

    await user.click(screen.getByRole('button', { name: 'Reset demo data' }));

    expect(calls).toEqual(['reset', 'reload']);
  });

  it('offers no reset where the app uses a server', async () => {
    const { user } = await setUp({ demoApiActive: false });

    await user.click(trigger());

    expect(menu()).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reset demo data' })).not.toBeInTheDocument();
  });
});
