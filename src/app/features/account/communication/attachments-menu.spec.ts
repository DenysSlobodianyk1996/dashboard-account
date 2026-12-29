import { fireEvent, screen, within } from '@testing-library/angular';

import { maritime } from '../testing/accounts';
import { quote, renewal, submission } from '../testing/messages';
import { block, openAccount, reply } from '../testing/open-account';

const button = (name: RegExp | string) => block('Communication').getByRole('button', { name });
const files = () => within(screen.getByRole('menu')).getAllByRole('menuitem');

describe('Attachments', () => {
  it.each([
    ['2 attachments', renewal],
    ['1 attachment', quote],
  ])('are counted by a button, such as "%s", which names its message', async (count, message) => {
    await openAccount(maritime, { messages: reply([message]) });

    expect(button(`${count}: ${message.subject}`)).toHaveTextContent(new RegExp(`^${count}$`));
  });

  it('have no button when a message has none', async () => {
    await openAccount(maritime, { messages: reply([submission]) });

    expect(
      block('Communication').queryByRole('button', { name: /attachment/ }),
    ).not.toBeInTheDocument();
  });

  it('are listed with the name and size of each file', async () => {
    const { user } = await openAccount(maritime, { messages: reply([renewal, quote]) });

    await user.click(button(/^2 attachments/));

    expect(screen.getByRole('menu')).toHaveAccessibleName('Attachments: Policy Renewal');
    const [policy, survey, ...others] = files();
    expect(policy).toHaveAccessibleName('Current policy.pdf 842 KB');
    expect(survey).toHaveAccessibleName('Drone survey.mp4 1.2 MB');
    expect(others).toEqual([]);
  });

  it('open and close with only the keyboard, and give the focus back', async () => {
    const { user } = await openAccount(maritime, { messages: reply([renewal]) });
    const attachments = button(/^2 attachments/);
    expect(attachments).toHaveAttribute('aria-expanded', 'false');

    attachments.focus();
    await user.keyboard('{Enter}');
    expect(attachments).toHaveAttribute('aria-expanded', 'true');
    expect(files()[0]).toHaveFocus();
    // The CDK reads the old `keyCode`, which user-event leaves out for these keys.
    fireEvent.keyDown(files()[0], { key: 'ArrowDown', keyCode: 40 });
    expect(files()[1]).toHaveFocus();
    fireEvent.keyDown(files()[1], { key: 'Escape', keyCode: 27 });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(attachments).toHaveAttribute('aria-expanded', 'false');
    expect(attachments).toHaveFocus();
  });

  it('say that a chosen file is not available, and close', async () => {
    const { user } = await openAccount(maritime, { messages: reply([renewal]) });

    await user.click(button(/^2 attachments/));
    await user.click(files()[1]);

    expect(await screen.findByText('Not available in this demo')).toBeVisible();
    expect(screen.getByText('Drone survey.mp4 has no content in this demo.')).toBeVisible();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});
