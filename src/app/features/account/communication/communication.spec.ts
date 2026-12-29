import { screen, within } from '@testing-library/angular';

import { atlas, maritime } from '../testing/accounts';
import { messages, newBusiness, quote, renewal, submission } from '../testing/messages';
import { block, broken, messagesUrl, openAccount, pending, reply } from '../testing/open-account';

const communication = () => block('Communication');
const card = (subject: string) => within(communication().getByRole('article', { name: subject }));

describe('Communication', () => {
  it('shows the messages newest first, for the keyboard and screen readers too', async () => {
    await openAccount(maritime, { messages: reply(messages) });

    const subjects = communication()
      .getAllByRole('heading', { level: 3 })
      .map(({ textContent }) => textContent);
    expect(subjects).toEqual([
      'Policy Renewal',
      'New Quote Request',
      'Fwd: New Submission',
      'New Business',
    ]);
  });

  it('shows who wrote a message, and the day with its year when it is not this one', async () => {
    await openAccount(maritime, { messages: reply(messages) });

    expect(card('Policy Renewal').getByText(/^Michael Roberts/)).toHaveTextContent(
      /^Michael Roberts \/\/ Apr 5$/,
    );
    expect(card('New Business').getByText(/^Isabel Kreller/)).toHaveTextContent(
      /^Isabel Kreller \/\/ Feb 28, 2024$/,
    );
    expect(card('Policy Renewal').getByText(renewal.body)).toBeVisible();
  });

  it.each([
    ['New', renewal],
    ['Responded', submission],
  ])('labels a message with the status %s', async (status, message) => {
    await openAccount(maritime, { messages: reply([message]) });

    expect(card(message.subject).getByText(status)).toBeVisible();
  });

  it('has no label for a message that was read', async () => {
    await openAccount(maritime, { messages: reply([newBusiness]) });

    expect(card('New Business').queryByText('Read')).not.toBeInTheDocument();
  });

  it('says that it is loading', async () => {
    await openAccount(maritime, { messages: pending });

    expect(communication().getByRole('status')).toHaveTextContent('Loading messages');
    expect(communication().queryByText('No messages yet')).not.toBeInTheDocument();
  });

  it('says when the account has no messages', async () => {
    await openAccount(maritime, { messages: reply([]) });

    expect(communication().getByRole('heading', { name: 'No messages yet' })).toBeVisible();
    expect(communication().getByText('Messages about this account appear here.')).toBeVisible();
  });

  it('loads the messages again after a failure', async () => {
    const { user, answer } = await openAccount(maritime, { messages: broken });
    expect(
      communication().getByRole('heading', { name: 'Messages could not be loaded' }),
    ).toBeVisible();

    await user.click(communication().getByRole('button', { name: 'Try again' }));
    await answer(messagesUrl(maritime), reply([quote]));

    expect(card('New Quote Request').getByText(quote.body)).toBeVisible();
  });

  it('removes the messages of the previous account at once', async () => {
    const { goTo } = await openAccount(maritime, { messages: reply(messages) });

    await goTo(atlas, { messages: pending });

    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect(communication().getByRole('status')).toHaveTextContent('Loading messages');
  });
});
