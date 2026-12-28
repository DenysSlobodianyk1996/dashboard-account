import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';

import { App } from './app';
import { Notifications } from './core/notifications/notifications';

const http = [provideHttpClient(), provideHttpClientTesting()];

@Component({ template: '<h1>Opened page</h1>' })
class OpenedPage {}

describe('App', () => {
  it('shows the page for the current address in the main landmark', async () => {
    await render(App, {
      providers: [http, provideRouter([{ path: '', component: OpenedPage }])],
    });

    const page = await screen.findByRole('heading', { name: 'Opened page' });

    expect(screen.getByRole('main')).toContainElement(page);
  });

  it('shows notifications outside the main landmark', async () => {
    await render(App, { providers: [http, provideRouter([])] });

    TestBed.inject(Notifications).success('Policy added');

    const message = await screen.findByText('Policy added');
    expect(screen.getByRole('main')).not.toContainElement(message);
  });

  it('surrounds the page with the header and the navigation', async () => {
    await render(App, { providers: [http, provideRouter([])] });

    expect(screen.getByRole('banner')).toHaveTextContent('Hi Arthur, welcome!');
    expect(screen.getByRole('main')).not.toContainElement(
      screen.getByRole('navigation', { name: 'Main' }),
    );
  });
});
