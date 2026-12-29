import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet, withComponentInputBinding } from '@angular/router';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import { API_BASE_URL } from '../../../core/api/api-base-url';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { NotificationOutlet } from '../../../core/notifications/notification-outlet';
import type { Account } from '../account';
import { accountRoutes } from '../account.routes';
import { maritime } from './accounts';

export type Respond = (request: TestRequest) => void;

export const reply =
  (body: object): Respond =>
  (request) =>
    request.flush(body);

export const broken: Respond = (request) =>
  request.flush({}, { status: 500, statusText: 'Internal Server Error' });

export const pending: Respond = () => undefined;

export const policiesUrl = ({ id }: Account) => `api/policies?accountId=${id}`;
export const recommendationsUrl = ({ id }: Account) => `api/recommendations?accountId=${id}`;
export const messagesUrl = ({ id }: Account) =>
  `api/messages?accountId=${id}&_sort=sentAt&_order=desc`;
export const linesOfBusinessUrl = 'api/linesOfBusiness';
export const checkNumberUrl = (policyNo: string) =>
  `api/policies/check-unique?policyNo=${policyNo}`;

interface Answers {
  /** What follows the account in the address, such as "/policies/new". */
  path?: string;
  messages?: Respond;
  policies?: Respond;
  recommendations?: Respond;
  /** Follows the path in the address, such as "?policyStatus=active". */
  query?: string;
}

/** Opens the page of an account. Without other answers it has no policies, recommendations or messages. */
export async function openAccount(account = maritime, answers: Answers = {}) {
  const { fixture } = await render('<router-outlet /><app-notification-outlet />', {
    imports: [NotificationOutlet, RouterOutlet],
    providers: [
      provideRouter(
        [
          { path: 'dashboard', children: [] },
          { path: 'accounts/:id', children: accountRoutes },
        ],
        withComponentInputBinding(),
      ),
      provideHttpClient(withInterceptors([errorInterceptor])),
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: 'api' },
    ],
  });
  const router = TestBed.inject(Router);
  router.setUpLocationChangeListener();
  const http = TestBed.inject(HttpTestingController);
  /** Not `whenStable`, which would wait for the requests that are still open. */
  const settle = () => fixture.detectChanges();

  /** Answers the only open request to this address. */
  const answer = async (url: string, respond: Respond) => {
    respond(await vi.waitFor(() => http.expectOne(url)));
    settle();
  };

  /** Moves to another account in the same way. */
  const goTo = async (next: Account, answers: Answers = {}) => {
    const { path = '', query = '', messages, policies, recommendations } = answers;
    const opened = router.navigateByUrl(`/accounts/${next.id}${path}${query}`);
    await answer(`api/accounts/${next.id}`, reply(next));
    await opened;
    settle();
    await answer(policiesUrl(next), policies ?? reply([]));
    await answer(recommendationsUrl(next), recommendations ?? reply([]));
    await answer(messagesUrl(next), messages ?? reply([]));
  };

  await goTo(account, answers);
  return { user: userEvent.setup(), router, http, settle, answer, goTo };
}

/** Looks only inside one block, such as "Performance Metrics". */
export const block = (name: string) => within(screen.getByRole('region', { name }));
