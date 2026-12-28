import { Location } from '@angular/common';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ParamMap, provideRouter, Router, RouterOutlet } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { injectAddressState } from './address-state';

const injectText = (name: string) =>
  injectAddressState(
    (params: ParamMap) => params.get(name),
    (value) => ({ [name]: value }),
  );

/** Two blocks that change the address at the same moment. */
@Component({
  template: `
    <button (click)="left.change('new'); right.change('fixed', { replace: true })">Step</button>
    <button (click)="left.change(null, { replace: true }); right.change('fixed')">Remove</button>
  `,
})
class TwoBlocks {
  protected readonly left = injectText('left');
  protected readonly right = injectText('right');
}

async function openAt(url: string) {
  await render('<router-outlet />', {
    imports: [RouterOutlet],
    providers: [provideRouter([{ path: 'page', component: TwoBlocks }])],
  });
  const router = TestBed.inject(Router);
  router.setUpLocationChangeListener();
  await router.navigateByUrl(url);
  return { router, user: userEvent.setup() };
}

describe('injectAddressState', () => {
  it('keeps both changes and the step in the history when a correction follows a change', async () => {
    const { router, user } = await openAt('/page?left=old&right=wrong&other=1#part');

    await user.click(screen.getByRole('button', { name: 'Step' }));
    await vi.waitFor(() => expect(router.url).toBe('/page?left=new&right=fixed&other=1#part'));

    TestBed.inject(Location).back();
    await vi.waitFor(() => expect(router.url).toBe('/page?left=old&right=wrong&other=1#part'));
  });

  it('keeps a value removed that another change has just removed', async () => {
    const { router, user } = await openAt('/page?left=old&right=wrong');

    await user.click(screen.getByRole('button', { name: 'Remove' }));

    await vi.waitFor(() => expect(router.url).toBe('/page?right=fixed'));
  });
});
