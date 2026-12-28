import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { API_BASE_URL } from '../../../core/api/api-base-url';
import { DashboardStore } from '../dashboard-store';
import { MarketIntelligence } from './market-intelligence';

const news = [
  { id: 2, title: 'Rate hardening in Cyber market', impact: 'High' },
  { id: 3, title: 'New capacity entering Marine market', impact: 'Medium' },
  { id: 4, title: 'Environmental regulatory changes in CA', impact: 'Information' },
];
const broken = (request: TestRequest) =>
  request.flush({}, { status: 500, statusText: 'Internal Server Error' });

async function setup() {
  const { fixture } = await render(MarketIntelligence, {
    providers: [
      DashboardStore,
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: 'api' },
    ],
  });
  return {
    user: userEvent.setup(),
    async answer(respond: (request: TestRequest) => void) {
      respond(
        TestBed.inject(HttpTestingController).expectOne(
          'api/news?_sort=publishedAt&_order=desc&_limit=3',
        ),
      );
      await fixture.whenStable();
    },
  };
}

const block = () => within(screen.getByRole('region', { name: 'Market intelligence' }));

describe('MarketIntelligence', () => {
  it('lists the newest news, each with its impact in words', async () => {
    const { answer } = await setup();

    await answer((request) => request.flush(news));

    const items = block().getAllByRole('listitem');
    expect(
      items.map((item) => [
        within(item).getByRole('img').getAttribute('aria-label'),
        item.textContent?.trim(),
      ]),
    ).toEqual([
      ['High impact', 'Rate hardening in Cyber market'],
      ['Medium impact', 'New capacity entering Marine market'],
      ['For information', 'Environmental regulatory changes in CA'],
    ]);
    expect(block().getByRole('status')).toBeEmptyDOMElement();
  });

  it('says that it is loading', async () => {
    await setup();

    expect(block().getByRole('status')).toHaveTextContent('Loading news');
    expect(block().queryByRole('list')).not.toBeInTheDocument();
  });

  it('says that there is no news', async () => {
    const { answer } = await setup();

    await answer((request) => request.flush([]));

    expect(block().getByRole('status')).toHaveTextContent('No news yet');
    expect(block().queryByRole('list')).not.toBeInTheDocument();
  });

  it('says that the news could not be loaded, and can try again', async () => {
    const { user, answer } = await setup();
    await answer(broken);
    expect(block().getByRole('status')).toHaveTextContent('News could not be loaded');

    await user.click(block().getByRole('button', { name: 'Try again' }));
    expect(block().getByRole('status')).toHaveTextContent('Loading news');
    await answer(broken);
    expect(block().getByRole('status')).toHaveTextContent('News could not be loaded');

    await user.click(block().getByRole('button', { name: 'Try again' }));
    await answer((request) => request.flush(news));
    expect(block().getAllByRole('listitem')).toHaveLength(3);
    expect(block().queryByText('News could not be loaded')).not.toBeInTheDocument();
  });

  it('keeps the keyboard focus inside the block when "Try again" disappears', async () => {
    const { user, answer } = await setup();
    const region = screen.getByRole('region', { name: 'Market intelligence' });
    await answer(broken);

    block().getByRole('button', { name: 'Try again' }).focus();
    await user.keyboard('{Enter}');
    expect(region).toContainElement(document.activeElement as HTMLElement);

    await answer((request) => request.flush(news));
    expect(region).toContainElement(document.activeElement as HTMLElement);
  });
});
