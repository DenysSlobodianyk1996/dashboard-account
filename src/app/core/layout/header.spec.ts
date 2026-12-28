import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { API_BASE_URL } from '../api/api-base-url';
import { errorInterceptor } from '../http/error-interceptor';
import { NotificationOutlet } from '../notifications/notification-outlet';
import { Header } from './header';

@Component({ template: '' })
class Page {}

async function openAt(url: string) {
  const { fixture } = await render('<app-header /><app-notification-outlet />', {
    imports: [Header, NotificationOutlet],
    providers: [
      provideRouter([{ path: '**', component: Page }]),
      provideHttpClient(withInterceptors([errorInterceptor])),
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: 'api' },
    ],
  });
  await TestBed.inject(Router).navigateByUrl(url);
  fixture.detectChanges();
  const countRequest = TestBed.inject(HttpTestingController).expectOne(
    'api/workQueue?assignee=Arthur&_limit=1',
  );
  return { user: userEvent.setup(), countRequest, settle: () => fixture.whenStable() };
}

const greeting = () => screen.getByText(/^Hi Arthur/).textContent?.trim();

describe('Header', () => {
  describe('open task count', () => {
    it.each([
      ['12', 'Hi Arthur, welcome! You have 12 open tasks.'],
      ['1', 'Hi Arthur, welcome! You have 1 open task.'],
      ['0', 'Hi Arthur, welcome! You have 0 open tasks.'],
    ])('greets with a total of %s from the API', async (total, expected) => {
      const { countRequest, settle } = await openAt('/dashboard');

      // One record comes back, however many there are.
      countRequest.flush([{ id: 1 }], { headers: { 'X-Total-Count': total } });
      await settle();

      expect(greeting()).toBe(expected);
    });

    it('leaves the count out while it is loading', async () => {
      await openAt('/dashboard');

      expect(greeting()).toBe('Hi Arthur, welcome!');
    });

    it('only leaves the count out when it could not be loaded', async () => {
      const { countRequest, settle } = await openAt('/dashboard');

      countRequest.flush({}, { status: 500, statusText: 'Internal Server Error' });
      await settle();

      expect(greeting()).toBe('Hi Arthur, welcome!');
      expect(screen.getByRole('alert')).toBeEmptyDOMElement();
    });

    it('leaves the count out when the answer has no total', async () => {
      const { countRequest, settle } = await openAt('/dashboard');

      countRequest.flush([{ id: 1 }]);
      await settle();

      expect(greeting()).toBe('Hi Arthur, welcome!');
    });
  });

  describe('search', () => {
    const field = () => screen.getByRole('searchbox', { name: 'Search the workbench' });

    async function openAndSettle(url: string) {
      const { user, countRequest, settle } = await openAt(url);
      countRequest.flush([], { headers: { 'X-Total-Count': '0' } });
      await settle();
      return { user, settle };
    }

    it('opens My Accounts with the text when Enter is pressed', async () => {
      const { user } = await openAndSettle('/accounts/101');

      await user.type(field(), ' Goals & Co {Enter}');

      await vi.waitFor(() =>
        expect(TestBed.inject(Router).url).toBe('/dashboard?q=Goals%20%26%20Co#my-accounts'),
      );
      expect(field()).toHaveValue('Goals & Co');
    });

    it('leaves the rest of the address alone', async () => {
      const { user } = await openAndSettle('/dashboard?queue=referrals&q=Acme');

      await user.clear(field());
      await user.type(field(), 'Aon{Enter}');

      await vi.waitFor(() =>
        expect(TestBed.inject(Router).url).toBe('/dashboard?queue=referrals&q=Aon#my-accounts'),
      );
    });

    it('is filled from the address', async () => {
      await openAndSettle('/dashboard?q=Acme');

      expect(field()).toHaveValue('Acme');
    });

    it('follows the address when it changes', async () => {
      const { settle } = await openAndSettle('/dashboard?q=Acme');

      await TestBed.inject(Router).navigateByUrl('/dashboard');
      await settle();

      expect(field()).toHaveValue('');
    });

    it('drops the filter when the text is cleared', async () => {
      const { user } = await openAndSettle('/dashboard?q=Acme');

      await user.clear(field());
      await user.type(field(), '{Enter}');

      await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/dashboard#my-accounts'));
    });
  });
});
