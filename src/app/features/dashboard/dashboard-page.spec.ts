import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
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
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
    expect(blockHeadings().map((heading) => heading.textContent)).toEqual([
      'Work Queue',
      'Portfolio goals',
      'Quick actions',
      'Market intelligence',
      'My accounts',
    ]);
  });
});
