import { Component } from '@angular/core';
import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';

import { App } from './app';

@Component({ template: '<h1>Opened page</h1>' })
class OpenedPage {}

describe('App', () => {
  it('shows the page for the current address in the main landmark', async () => {
    await render(App, { providers: [provideRouter([{ path: '', component: OpenedPage }])] });

    const page = await screen.findByRole('heading', { name: 'Opened page' });

    expect(screen.getByRole('main')).toContainElement(page);
  });
});
