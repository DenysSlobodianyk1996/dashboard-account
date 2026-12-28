import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import { API_BASE_URL } from '../../../../core/api/api-base-url';
import { Header } from '../../../../core/layout/header';
import { NotificationOutlet } from '../../../../core/notifications/notification-outlet';
import { DashboardStore } from '../../dashboard-store';
import { MyAccounts } from '../my-accounts';

@Component({ template: '<h1>Account page</h1>' })
class AccountPage {}

export const namex = {
  id: 102,
  name: 'NAMEX Tech Solutions',
  status: 'Active',
  segment: 'Large Enterprise',
  lob: 'D&O Liability',
  broker: 'Willis Towers',
  renewalDate: '2025-04-16',
  premium: 2_300_000,
  ratedPremium: 2_800_000,
  lossRatio: 32,
  appetite: 'High',
  triageScore: 180,
  winnabilityRating: 'Very Strong',
};

/** Accounts with only a name of their own, enough to tell answers apart. */
export const named = (...names: string[]) =>
  names.map((name, index) => ({ ...namex, id: 200 + index, name }));

const SEARCHED_FIELDS = 'name,segment,lob,broker,appetite,status,winnabilityRating';

/** The address of a request, such as `accountsUrl({ search: 'aon', query: 'status=Active' })`. */
export function accountsUrl({ page = 1, size = 4, search = '', query = '' } = {}): string {
  const searched = search && `q=${encodeURIComponent(search)}&_searchIn=${SEARCHED_FIELDS}&`;
  return `api/accounts?${searched}${query && `${query}&`}_page=${page}&_limit=${size}`;
}

export const reply =
  (items: unknown[], total = 12) =>
  (request: TestRequest) =>
    request.flush(items, { headers: { 'X-Total-Count': String(total) } });

export const broken = (request: TestRequest) =>
  request.flush({}, { status: 500, statusText: 'Internal Server Error' });

/** Opens an address where /dashboard has only My Accounts, below the header if it is wanted. */
export async function openAt(url: string, { header = false } = {}) {
  const { fixture } = await render(
    `${header ? '<app-header />' : ''}<router-outlet /><app-notification-outlet />`,
    {
      imports: [Header, NotificationOutlet, RouterOutlet],
      providers: [
        provideRouter([
          { path: 'dashboard', component: MyAccounts, providers: [DashboardStore] },
          { path: 'accounts/:id', component: AccountPage },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: 'api' },
      ],
    },
  );
  const router = TestBed.inject(Router);
  router.setUpLocationChangeListener();
  const http = TestBed.inject(HttpTestingController);
  const settle = () => fixture.whenStable();
  const answer = async (address: string, respond: (request: TestRequest) => void) => {
    respond(await vi.waitFor(() => http.expectOne(address)));
    await settle();
  };

  await router.navigateByUrl(url);
  // The page does not settle before the header has its number of open tasks.
  if (header) await answer('api/workQueue?assignee=Arthur&_limit=1', reply([]));
  await settle();
  return { user: userEvent.setup(), router, http, settle, answer };
}

export const block = () => within(screen.getByRole('region', { name: 'My accounts' }));
export const button = (name: string) => block().getByRole('button', { name });
export const accounts = () =>
  block()
    .getAllByRole('link')
    .map((link) => link.textContent?.trim());
