import { Location } from '@angular/common';
import { Component, signal } from '@angular/core';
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

/** Corrects "wrong" once the API has answered, which the button stands for. */
@Component({ template: `<button (click)="answered.set(true)">Answer</button>` })
class CorrectingBlock {
  protected readonly answered = signal(false);
  private readonly address = injectText('left');

  constructor() {
    this.address.correct(() =>
      this.answered() && this.address.value() === 'wrong' ? 'right' : undefined,
    );
  }
}

@Component({ template: '' })
class OtherPage {}

async function openAt(url: string) {
  let finishSlow: (opens: boolean | Promise<never>) => void = () => undefined;
  const slow = new Promise<boolean>((resolve) => (finishSlow = resolve));
  await render('<router-outlet />', {
    imports: [RouterOutlet],
    providers: [
      provideRouter([
        { path: 'page', component: TwoBlocks },
        { path: 'correcting', component: CorrectingBlock },
        { path: 'other', component: OtherPage },
        { path: 'slow', component: OtherPage, canActivate: [() => slow] },
      ]),
    ],
  });
  const router = TestBed.inject(Router);
  router.setUpLocationChangeListener();
  await router.navigateByUrl(url);
  return { router, finishSlow, user: userEvent.setup() };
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

  describe('correct', () => {
    const answer = () => screen.getByRole('button', { name: 'Answer' });

    it('replaces the value, without a step in the history', async () => {
      const { router, user } = await openAt('/other');
      await router.navigateByUrl('/correcting?left=wrong&other=1#part');

      await user.click(answer());
      await vi.waitFor(() => expect(router.url).toBe('/correcting?left=right&other=1#part'));

      TestBed.inject(Location).back();
      await vi.waitFor(() => expect(router.url).toBe('/other'));
    });

    it.each(['a link', 'the browser history'])(
      'does not get in the way of %s to another page',
      async (way) => {
        const { router, user, finishSlow } = await openAt('/other');
        const location = TestBed.inject(Location);
        if (way === 'the browser history') location.go('/slow');
        location.go('/correcting?left=wrong');
        await router.navigateByUrl('/correcting?left=wrong', { replaceUrl: true });

        if (way === 'a link') void router.navigateByUrl('/slow');
        else location.back();
        await vi.waitFor(() => expect(router.currentNavigation()).not.toBeNull());
        await user.click(answer());
        TestBed.tick();
        finishSlow(true);

        await vi.waitFor(() => expect(router.url).toBe('/slow'));
      },
    );

    it.each([
      ['cancelled', () => false],
      ['failed', () => Promise.reject<never>(new Error('No connection'))],
    ])('replaces the value after a navigation to another page has %s', async (_, outcome) => {
      const { router, user, finishSlow } = await openAt('/correcting?left=wrong');

      const leaving = router.navigateByUrl('/slow').catch(() => false);
      await user.click(answer());
      TestBed.tick();
      finishSlow(outcome());

      expect(await leaving).toBe(false);
      await vi.waitFor(() => expect(router.url).toBe('/correcting?left=right'));
    });
  });
});
