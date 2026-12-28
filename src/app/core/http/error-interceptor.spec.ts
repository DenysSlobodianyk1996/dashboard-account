import {
  HttpClient,
  HttpContext,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';

import { NotificationOutlet } from '../notifications/notification-outlet';
import { errorInterceptor, SKIP_ERROR_NOTIFICATION } from './error-interceptor';

async function setup(context = new HttpContext()) {
  const { fixture } = await render(NotificationOutlet, {
    providers: [
      provideHttpClient(withInterceptors([errorInterceptor])),
      provideHttpClientTesting(),
    ],
  });
  const next = vi.fn();
  const error = vi.fn();
  TestBed.inject(HttpClient).get('/accounts/101', { context }).subscribe({ next, error });
  const request = TestBed.inject(HttpTestingController).expectOne('/accounts/101');

  return {
    next,
    error,
    async answer(respond: (request: TestRequest) => void) {
      respond(request);
      await fixture.whenStable();
    },
  };
}

describe('errorInterceptor', () => {
  it('explains a failed connection', async () => {
    const { answer } = await setup();

    await answer((request) => request.error(new ProgressEvent('error')));

    expect(screen.getByRole('alert')).toHaveTextContent('No connection to the server');
    expect(screen.getByRole('alert')).toHaveTextContent('Check your connection and try again.');
  });

  it.each([
    [404, 'Not found'],
    [500, 'The server has a problem'],
    [503, 'The server has a problem'],
    [400, 'The request failed'],
  ])('explains a %i answer', async (status, title) => {
    const { answer } = await setup();

    await answer((request) => request.flush(null, { status, statusText: 'Failed' }));

    expect(screen.getByRole('alert')).toHaveTextContent(title);
  });

  it('still passes the error to the caller', async () => {
    const { answer, error } = await setup();

    await answer((request) => request.flush(null, { status: 500, statusText: 'Failed' }));

    expect(error).toHaveBeenCalledExactlyOnceWith(expect.any(HttpErrorResponse));
  });

  it('shows nothing when the request opted out, but still passes the error on', async () => {
    const { answer, error } = await setup(new HttpContext().set(SKIP_ERROR_NOTIFICATION, true));

    await answer((request) => request.flush(null, { status: 404, statusText: 'Not Found' }));

    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
    expect(error).toHaveBeenCalledOnce();
  });

  it('shows nothing when the request succeeds', async () => {
    const { answer, next } = await setup();

    await answer((request) => request.flush({ id: 101 }));

    expect(next).toHaveBeenCalledExactlyOnceWith({ id: 101 });
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
  });
});
