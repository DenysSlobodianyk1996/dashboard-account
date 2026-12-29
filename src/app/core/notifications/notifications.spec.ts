import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { NotificationOutlet } from './notification-outlet';
import { NotificationKind, Notifications } from './notifications';

async function setup() {
  await render(NotificationOutlet);
  return { notifications: TestBed.inject(Notifications) };
}

describe('Notifications', () => {
  it('announces a success politely, in a live region that was already on the page', async () => {
    const { notifications } = await setup();
    const status = screen.getByRole('status');

    notifications.success('Policy added', { detail: 'PL-2026-0042 is now in the list.' });

    expect(await screen.findByText('Policy added')).toBeVisible();
    expect(status).toHaveTextContent('PL-2026-0042 is now in the list.');
  });

  it('announces a warning politely', async () => {
    const { notifications } = await setup();

    notifications.warning('You have read-only access');

    expect(await screen.findByText('You have read-only access')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('You have read-only access');
  });

  it('announces an error at once, in an alert region that was already on the page', async () => {
    const { notifications } = await setup();
    const alert = screen.getByRole('alert');

    notifications.error('Policy was not saved');

    expect(await screen.findByText('Policy was not saved')).toBeVisible();
    expect(alert).toHaveTextContent('Policy was not saved');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('closes only the notification that is dismissed', async () => {
    const { notifications } = await setup();
    const user = userEvent.setup();
    notifications.error('First');
    notifications.error('Second');
    await screen.findByText('Second');

    await user.click(screen.getAllByRole('button', { name: 'Dismiss' })[0]);

    expect(screen.queryByText('First')).not.toBeInTheDocument();
    expect(screen.getByText('Second')).toBeVisible();
  });

  it('keeps the keyboard focus when a notification closes', async () => {
    const { notifications } = await setup();
    const user = userEvent.setup();
    notifications.error('Not saved');
    (await screen.findByRole('button', { name: 'Dismiss' })).focus();

    await user.keyboard('{Enter}');

    expect(screen.queryByText('Not saved')).not.toBeInTheDocument();
    expect(document.body).not.toHaveFocus();
  });

  it('runs the action and closes', async () => {
    const { notifications } = await setup();
    const user = userEvent.setup();
    const retry = vi.fn();
    notifications.error('Policy was not saved', { action: { label: 'Try again', run: retry } });

    await user.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(retry).toHaveBeenCalledOnce();
    expect(screen.queryByText('Policy was not saved')).not.toBeInTheDocument();
  });

  it('shows a repeated message once', async () => {
    const { notifications } = await setup();

    notifications.error('No connection', { detail: 'Try later.' });
    notifications.error('No connection', { detail: 'Try later.' });
    notifications.error('No connection', { detail: 'Something else.' });

    await screen.findByText('Something else.');
    expect(screen.getAllByText('Try later.')).toHaveLength(1);
  });

  it('keeps equal messages that each have their own action', async () => {
    const { notifications } = await setup();

    notifications.error('Not saved', { action: { label: 'Retry one', run: vi.fn() } });
    notifications.error('Not saved', { action: { label: 'Retry two', run: vi.fn() } });

    expect(await screen.findByRole('button', { name: 'Retry one' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Retry two' })).toBeVisible();
  });

  it('replaces an earlier notification that has the same key', async () => {
    const { notifications } = await setup();

    notifications.error('Not saved', { key: 'save', action: { label: 'Retry one', run: vi.fn() } });
    notifications.error('Not saved', { key: 'save', action: { label: 'Retry two', run: vi.fn() } });

    expect(await screen.findByRole('button', { name: 'Retry two' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Retry one' })).not.toBeInTheDocument();
  });

  it('shows everything in the newest outlet, and again in the first when that one is gone', async () => {
    @Component({
      imports: [NotificationOutlet],
      template: `
        <div data-testid="page"><app-notification-outlet /></div>
        @if (isOpen()) {
          <div data-testid="dialog"><app-notification-outlet /></div>
        }
      `,
    })
    class PageWithDialog {
      readonly isOpen = signal(false);
    }
    const { fixture } = await render(PageWithDialog);
    TestBed.inject(Notifications).error('Not saved');
    expect(await within(screen.getByTestId('page')).findByText('Not saved')).toBeVisible();

    fixture.componentInstance.isOpen.set(true);
    await fixture.whenStable();
    expect(within(screen.getByTestId('dialog')).getByText('Not saved')).toBeVisible();
    expect(screen.getAllByText('Not saved')).toHaveLength(1);

    fixture.componentInstance.isOpen.set(false);
    await fixture.whenStable();
    expect(within(screen.getByTestId('page')).getByText('Not saved')).toBeVisible();
  });

  describe('closing by itself', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    async function show(kind: NotificationKind) {
      const { notifications } = await setup();
      notifications[kind]('Message');
      await vi.advanceTimersByTimeAsync(0);
      expect(screen.getByText('Message')).toBeVisible();
      return userEvent.setup({ advanceTimers: vi.advanceTimersByTimeAsync });
    }

    // Tests stay clear of the exact limit, because rendering takes some of the fake time.
    it.each(['success', 'warning'] as const)('closes a %s after 6 seconds', async (kind) => {
      await show(kind);

      await vi.advanceTimersByTimeAsync(5_800);
      expect(screen.getByText('Message')).toBeVisible();

      await vi.advanceTimersByTimeAsync(400);
      expect(screen.queryByText('Message')).not.toBeInTheDocument();
    });

    it('keeps an error until it is dismissed', async () => {
      await show('error');

      await vi.advanceTimersByTimeAsync(60_000);

      expect(screen.getByText('Message')).toBeVisible();
    });

    it('waits while the pointer is over it, then uses up the time that was left', async () => {
      const user = await show('success');
      await vi.advanceTimersByTimeAsync(4_000);

      await user.hover(screen.getByText('Message'));
      await vi.advanceTimersByTimeAsync(60_000);
      expect(screen.getByText('Message')).toBeVisible();

      await user.unhover(screen.getByText('Message'));
      await vi.advanceTimersByTimeAsync(1_500);
      expect(screen.getByText('Message')).toBeVisible();
      await vi.advanceTimersByTimeAsync(1_000);
      expect(screen.queryByText('Message')).not.toBeInTheDocument();
    });

    it('waits while the keyboard focus is inside it, even after the pointer leaves', async () => {
      const user = await show('success');

      await user.tab();
      expect(screen.getByRole('button', { name: 'Dismiss' })).toHaveFocus();
      await user.hover(screen.getByText('Message'));
      await user.unhover(screen.getByText('Message'));
      await vi.advanceTimersByTimeAsync(60_000);
      expect(screen.getByText('Message')).toBeVisible();

      await user.tab();
      await vi.advanceTimersByTimeAsync(6_200);
      expect(screen.queryByText('Message')).not.toBeInTheDocument();
    });
  });
});
