import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { Notifications } from '../notifications/notifications';
import { MainNavigation } from './main-navigation';

@Component({ template: '' })
class Page {}

const routes = [
  { path: 'dashboard', component: Page },
  { path: 'accounts/:id', children: [{ path: 'policies/new', component: Page }] },
  { path: '**', component: Page },
];

async function openAt(url: string) {
  const { fixture } = await render(MainNavigation, { providers: [provideRouter(routes)] });
  await TestBed.inject(Router).navigateByUrl(url);
  await fixture.whenStable();
  return { user: userEvent.setup(), settle: () => fixture.whenStable() };
}

function currentItems() {
  return [...document.querySelectorAll('[aria-current]')].map((item) => item.textContent?.trim());
}

describe('MainNavigation', () => {
  it('lists every section in the order of the design', async () => {
    await openAt('/dashboard');

    const items = within(screen.getByRole('navigation', { name: 'Main' })).getAllByRole('listitem');

    expect(items.map((item) => item.textContent?.trim())).toEqual([
      'Dashboard',
      'Accounts',
      'Brokers',
      'Submissions',
      'Organizations',
      'Goals & Rules',
      'Admin',
    ]);
  });

  it.each([
    ['/dashboard', ['Dashboard']],
    ['/dashboard?q=acme#my-accounts', ['Dashboard']],
    ['/accounts/101/policies/new', ['Accounts']],
    ['/unknown', []],
  ])('marks the current section at %s', async (url, expected) => {
    await openAt(url);

    expect(currentItems()).toEqual(expected);
  });

  it('leads from Accounts to My Accounts on the Dashboard', async () => {
    const { user } = await openAt('/accounts/101/policies/new');

    await user.click(screen.getByRole('link', { name: 'Accounts' }));

    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/dashboard#my-accounts'));
  });

  it.each(['Brokers', 'Submissions', 'Organizations', 'Goals & Rules', 'Admin'])(
    'warns that %s has no screen and stays on the page',
    async (label) => {
      const { user } = await openAt('/dashboard');

      screen.getByRole('button', { name: label }).focus();
      await user.keyboard('{Enter}');

      expect(TestBed.inject(Notifications).list()).toMatchObject([
        {
          kind: 'warning',
          title: 'Not available in this demo',
          detail: `${label} has no screen yet.`,
        },
      ]);
      expect(TestBed.inject(Router).url).toBe('/dashboard');
    },
  );

  // jsdom has no layout, so these tests supply the widths that a browser would measure.
  describe('scrolling', () => {
    let measure: () => void;

    beforeEach(() => {
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: () => void) {
            measure = callback;
          }
          observe = vi.fn();
          disconnect = vi.fn();
        },
      );
    });

    afterEach(() => vi.unstubAllGlobals());

    async function openWithWidths(widths: { available: number; items: number }) {
      const { user, settle } = await openAt('/dashboard');
      const nav = screen.getByRole('navigation', { name: 'Main' });
      const resize = async ({ available, items }: typeof widths) => {
        // The arrow buttons and the gaps before them take 112 px while they are shown.
        const arrows = screen.queryByRole('button', { name: 'Scroll navigation left' }) ? 112 : 0;
        define(nav.parentElement!, 'clientWidth', available);
        define(nav, 'clientWidth', available - arrows);
        define(nav, 'scrollWidth', Math.max(items, available - arrows));
        define(nav.querySelector('ul')!, 'offsetWidth', items);
        measure();
        await settle();
      };
      await resize(widths);
      return { user, settle, nav, resize };
    }

    const arrow = (side: 'left' | 'right') =>
      screen.queryByRole('button', { name: `Scroll navigation ${side}` });

    it('has no arrow buttons while everything fits', async () => {
      await openWithWidths({ available: 1656, items: 1100 });

      expect(arrow('left')).not.toBeInTheDocument();
      expect(arrow('right')).not.toBeInTheDocument();
    });

    it('removes the arrow buttons as soon as everything fits without them', async () => {
      const { resize } = await openWithWidths({ available: 786, items: 1100 });
      expect(arrow('right')).toBeVisible();

      await resize({ available: 1150, items: 1100 });

      expect(arrow('right')).not.toBeInTheDocument();
    });

    it('shows the whole item that the keyboard focus moves to', async () => {
      const { user } = await openWithWidths({ available: 786, items: 1100 });
      const item = screen.getByRole('link', { name: 'Accounts' });
      item.scrollIntoView = vi.fn();
      // jsdom only guesses at `:focus-visible`, which browsers apply to keyboard focus.
      vi.spyOn(item, 'matches').mockReturnValue(true);
      screen.getByRole('link', { name: 'Dashboard' }).focus();

      await user.tab();

      expect(item).toHaveFocus();
      expect(item.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
    });

    it('scrolls with the arrow buttons and tells which end is reached', async () => {
      const { user, settle, nav, resize } = await openWithWidths({ available: 786, items: 1100 });
      await resize({ available: 786, items: 1100 });
      expect(arrow('left')).toHaveAttribute('aria-disabled', 'true');
      expect(arrow('right')).toHaveAttribute('aria-disabled', 'false');

      await user.click(arrow('right')!);
      expect(nav.scrollLeft).toBeGreaterThan(0);

      nav.scrollLeft = 1100 - (786 - 112);
      nav.dispatchEvent(new Event('scroll'));
      await settle();
      expect(arrow('left')).toHaveAttribute('aria-disabled', 'false');
      expect(arrow('right')).toHaveAttribute('aria-disabled', 'true');

      await user.click(arrow('left')!);
      expect(nav.scrollLeft).toBeLessThan(1100 - (786 - 112));
    });
  });
});

function define(element: Element, property: string, value: number) {
  Object.defineProperty(element, property, { configurable: true, value });
}
