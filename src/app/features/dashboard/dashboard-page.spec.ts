import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { render, screen, within } from '@testing-library/angular';

import { errorInterceptor } from '../../core/http/error-interceptor';
import { NotificationOutlet } from '../../core/notifications/notification-outlet';
import { DashboardPage } from './dashboard-page';

const blockHeadings = () =>
  screen.getAllByRole('region').map((block) => within(block).getByRole('heading', { level: 2 }));

describe('DashboardPage', () => {
  it('has five blocks, and one that fails does not disturb the others', async () => {
    const { fixture } = await render('<app-dashboard-page /><app-notification-outlet />', {
      imports: [DashboardPage, NotificationOutlet],
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    TestBed.inject(HttpTestingController)
      .expectOne(({ url }) => url.endsWith('/news'))
      .flush({}, { status: 500, statusText: 'Internal Server Error' });
    await fixture.whenStable();

    expect(screen.getByText('News could not be loaded')).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('The server has a problem');
    expect(blockHeadings().map((heading) => heading.textContent)).toEqual([
      'Work Queue',
      'Portfolio goals',
      'Quick actions',
      'Market intelligence',
      'My accounts',
    ]);
  });

  it('corrects the pages of both tables when they are too high at the same time', async () => {
    const { fixture } = await render('<router-outlet />', {
      imports: [RouterOutlet],
      providers: [
        provideRouter([{ path: 'dashboard', component: DashboardPage }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    const router = TestBed.inject(Router);
    const http = TestBed.inject(HttpTestingController);
    await router.navigateByUrl('/dashboard?queuePage=9&page=9#my-accounts');

    await fixture.whenStable();
    const answer = (address: string) =>
      http
        .expectOne(({ urlWithParams }) => urlWithParams.endsWith(address))
        .flush([], { headers: { 'X-Total-Count': '8' } });

    answer('/workQueue?assignee=Arthur&_page=9&_limit=6');
    answer('/accounts?_page=9&_limit=4');
    answer('/workQueue?assignee=Arthur&_page=2&_limit=6');
    answer('/accounts?_page=2&_limit=4');
    await fixture.whenStable();

    await vi.waitFor(() => expect(router.url).toBe('/dashboard?queuePage=2&page=2#my-accounts'));
  });
});
