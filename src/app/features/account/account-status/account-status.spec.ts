import { within } from '@testing-library/angular';

import type { LifecycleStage } from '../account';
import { maritime } from '../testing/accounts';
import { block, openAccount } from '../testing/open-account';

/** Such as "Submitted: Complete". */
const stages = () =>
  block('Account Status')
    .getAllByRole('listitem')
    .map((stage) => {
      const state = within(stage).getByRole('img').getAttribute('aria-label');
      return `${stage.textContent?.trim()}: ${state}`;
    });

describe('AccountStatus', () => {
  it.each<[LifecycleStage, string[]]>([
    [
      'Submitted',
      [
        'Submitted: Complete',
        'Review: Not started',
        'Quote: Not started',
        'Bind: Not started',
        'Issue: Not started',
        'Renew: Not started',
      ],
    ],
    [
      'Bind',
      [
        'Submitted: Complete',
        'Review: Complete',
        'Quote: Complete',
        'Bind: Complete',
        'Issue: Not started',
        'Renew: Not started',
      ],
    ],
    [
      'Renew',
      [
        'Submitted: Complete',
        'Review: Complete',
        'Quote: Complete',
        'Bind: Complete',
        'Issue: Complete',
        'Renew: Complete',
      ],
    ],
  ])('completes the stages up to %s', async (lifecycleStage, expected) => {
    await openAccount({ ...maritime, lifecycleStage });

    expect(stages()).toEqual(expected);
  });

  it('draws a check only on complete stages, so that they differ by more than colour', async () => {
    await openAccount({ ...maritime, lifecycleStage: 'Quote' });

    const checked = block('Account Status')
      .getAllByRole('listitem')
      .filter((stage) => within(stage).getByRole('img').querySelector('path'));

    expect(checked.map(({ textContent }) => textContent?.trim())).toEqual([
      'Submitted',
      'Review',
      'Quote',
    ]);
  });

  it('marks the stage that the account has reached', async () => {
    await openAccount({ ...maritime, lifecycleStage: 'Quote' });

    const current = block('Account Status')
      .getAllByRole('listitem')
      .filter((stage) => stage.getAttribute('aria-current') === 'step');

    expect(current.map(({ textContent }) => textContent?.trim())).toEqual(['Quote']);
  });
});
