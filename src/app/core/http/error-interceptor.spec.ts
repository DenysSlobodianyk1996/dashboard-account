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

  describe('with several requests', () => {
    async function setupBlocks() {
      const { fixture } = await render(NotificationOutlet, {
        providers: [
          provideHttpClient(withInterceptors([errorInterceptor])),
          provideHttpClientTesting(),
        ],
      });
      const request = (url: string, respond: (request: TestRequest) => void, accountId = 104) => {
        TestBed.inject(HttpClient)
          .get(url, { params: { accountId } })
          .subscribe({ error: () => undefined });
        respond(TestBed.inject(HttpTestingController).expectOne((sent) => sent.url === url));
        return fixture.whenStable();
      };
      const fail = (request: TestRequest) =>
        request.flush(null, { status: 500, statusText: 'Failed' });
      const succeed = (request: TestRequest) => request.flush([]);
      return { request, fail, succeed };
    }

    it('shows one message for all that fail', async () => {
      const { request, fail } = await setupBlocks();

      await request('/news', fail);
      await request('/policies', fail);

      expect(screen.getAllByText('The server has a problem')).toHaveLength(1);
    });

    it('closes the message once all that failed have succeeded', async () => {
      const { request, fail, succeed } = await setupBlocks();
      await request('/news', fail);
      await request('/policies', fail);

      await request('/news', succeed);
      expect(screen.getByRole('alert')).toHaveTextContent('The server has a problem');

      await request('/policies', succeed, 101);
      expect(screen.getByRole('alert')).toBeEmptyDOMElement();
    });

    it('keeps the message when another request succeeds', async () => {
      const { request, fail, succeed } = await setupBlocks();
      await request('/news', fail);

      await request('/policies', succeed);

      expect(screen.getByRole('alert')).toHaveTextContent('The server has a problem');
    });
  });

  it('shows nothing when the request succeeds', async () => {
    const { answer, next } = await setup();

    await answer((request) => request.flush({ id: 101 }));

    expect(next).toHaveBeenCalledExactlyOnceWith({ id: 101 });
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
  });
});
