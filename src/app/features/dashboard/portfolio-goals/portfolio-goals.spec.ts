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
import { PortfolioGoals } from './portfolio-goals';

const goals = [
  {
    id: 1,
    name: 'Portfolio loss ratio',
    unit: 'percent',
    value: 48.2,
    targetFrom: null,
    targetTo: 55,
    bar: {
      from: 0,
      ranges: [
        { to: 55, colour: 'green' },
        { to: 100, colour: 'red' },
      ],
    },
  },
  {
    id: 3,
    name: 'New business target',
    unit: 'usd',
    value: 15_000_000,
    targetFrom: 12_000_000,
    targetTo: null,
  },
];
const broken = (request: TestRequest) =>
  request.flush({}, { status: 500, statusText: 'Internal Server Error' });

async function setup() {
  const { fixture } = await render(PortfolioGoals, {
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
      respond(TestBed.inject(HttpTestingController).expectOne('api/portfolioGoals'));
      await fixture.whenStable();
    },
  };
}

const block = () => within(screen.getByRole('region', { name: 'Portfolio goals' }));

describe('PortfolioGoals', () => {
  it('shows a percentage on a bar, with its target and how it compares', async () => {
    const { answer } = await setup();

    await answer((request) => request.flush(goals));

    expect(block().getByRole('heading', { name: 'Portfolio loss ratio' })).toBeVisible();
    expect(
      block().getByRole('img', {
        name: '48.2 percent, 6.8 points below the target of 55 percent, good',
      }),
    ).toBeVisible();
    expect(block().getByText('48.2%')).toBeVisible();
    expect(block().getByText('Target 55%')).toBeVisible();
    expect(block().getByText('6.8 pts below target')).toBeVisible();
  });

  it('shows the progress of an amount, also beyond its target', async () => {
    const { answer } = await setup();

    await answer((request) => request.flush(goals));

    const progress = block().getByRole('progressbar', { name: 'New business target' });
    expect(progress).toHaveAttribute('aria-valuetext', '$15M of $12M, 125% of target');
    expect(progress).toHaveAttribute('aria-valuenow', '100');
    expect(block().getByText('$15M')).toBeVisible();
    expect(block().getByText('$12M')).toBeVisible();
    expect(block().getByText('125% of target')).toBeVisible();
  });

  it('says that it is loading', async () => {
    await setup();

    expect(block().getByRole('status')).toHaveTextContent('Loading portfolio goals');
    expect(block().queryByRole('img')).not.toBeInTheDocument();
  });

  it('says that the goals could not be loaded, and can try again', async () => {
    const { user, answer } = await setup();
    await answer(broken);
    expect(block().getByRole('status')).toHaveTextContent('Portfolio goals could not be loaded');

    await user.click(block().getByRole('button', { name: 'Try again' }));
    expect(block().getByRole('status')).toHaveTextContent('Loading portfolio goals');
    await answer((request) => request.flush(goals));

    expect(block().getByRole('img')).toBeVisible();
    expect(block().queryByText('Portfolio goals could not be loaded')).not.toBeInTheDocument();
  });
});
