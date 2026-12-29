import { screen, within } from '@testing-library/angular';

import { maritime } from '../testing/accounts';
import { messages } from '../testing/messages';
import { block, openAccount, reply } from '../testing/open-account';

const card = (subject: string) =>
  within(block('Communication').getByRole('article', { name: subject }));
const replyButton = (subject: string) =>
  card(subject).queryByRole('button', { name: `Reply: ${subject}` });
const field = (subject = 'Policy Renewal') => card(subject).getByLabelText('Your reply');
const send = (subject = 'Policy Renewal') => card(subject).getByRole('button', { name: 'Send' });

describe('The reply form', () => {
  beforeEach(() => localStorage.clear());

  async function openForm() {
    const page = await openAccount(maritime, { messages: reply(messages) });
    await page.user.click(replyButton('Policy Renewal')!);
    page.settle();
    return page;
  }

  it('opens inside the card, with the focus in its field', async () => {
    const page = await openAccount(maritime, { messages: reply(messages) });
    expect(replyButton('Policy Renewal')).toHaveAttribute('aria-expanded', 'false');

    await page.user.click(replyButton('Policy Renewal')!);

    expect(field()).toHaveFocus();
    expect(field()).toBeRequired();
    expect(replyButton('Policy Renewal')).toHaveAttribute('aria-expanded', 'true');
  });

  it('is offered for every message without a reply', async () => {
    await openAccount(maritime, { messages: reply(messages) });

    expect(replyButton('New Quote Request')).toBeVisible();
    expect(replyButton('New Business')).toBeVisible();
    expect(replyButton('Fwd: New Submission')).not.toBeInTheDocument();
  });

  it('can be open for several messages, each with its own text', async () => {
    const { user } = await openForm();
    await user.type(field(), 'First');

    await user.click(replyButton('New Quote Request')!);
    await user.type(field('New Quote Request'), 'Second');

    expect(field()).toHaveValue('First');
    expect(field('New Quote Request')).toHaveValue('Second');
  });

  it.each(['Cancel', 'Escape'])('closes with %s, which discards the text', async (way) => {
    const { user } = await openForm();
    await user.type(field(), 'Some text');

    if (way === 'Cancel')
      await user.click(card('Policy Renewal').getByRole('button', { name: way }));
    else await user.keyboard('{Escape}');

    expect(card('Policy Renewal').queryByLabelText('Your reply')).not.toBeInTheDocument();
    expect(replyButton('Policy Renewal')).toHaveFocus();
    await user.click(replyButton('Policy Renewal')!);
    expect(field()).toHaveValue('');
  });

  it('keeps the text when "Reply" is pressed again, and goes back to it', async () => {
    const { user } = await openForm();
    await user.type(field(), 'Some text');

    await user.click(replyButton('Policy Renewal')!);

    expect(field()).toHaveValue('Some text');
    expect(field()).toHaveFocus();
  });

  describe('text', () => {
    it('is not called wrong before it was left or changed', async () => {
      const { user } = await openForm();
      expect(send()).toBeDisabled();
      expect(field()).not.toHaveAccessibleDescription();

      await user.tab();

      expect(field()).toHaveAccessibleDescription('Enter your reply.');
      expect(field()).toBeInvalid();
    });

    it.each([' ', '\n \n'])('is more than spaces', async (text) => {
      const { user } = await openForm();
      await user.click(field());
      await user.paste(text);

      expect(field()).toHaveAccessibleDescription('Enter your reply.');
      expect(send()).toBeDisabled();
    });

    it.each([
      [899, '', true],
      [900, '100 characters left', true],
      [999, '1 character left', true],
      [1000, '0 characters left', true],
      [1001, 'Use at most 1,000 characters.', false],
    ])('of %i characters says "%s"', async (length, description, isValid) => {
      const { user } = await openForm();
      await user.click(field());
      // The spaces around it are not sent, and not counted.
      await user.paste(` ${'a'.repeat(length)}\n`);

      if (description) expect(field()).toHaveAccessibleDescription(description);
      else expect(field()).not.toHaveAccessibleDescription();
      expect((send() as HTMLButtonElement).disabled).toBe(!isValid);
    });

    it('does not announce the characters left at every key', async () => {
      const { user } = await openForm();
      await user.click(field());
      await user.paste('a'.repeat(950));

      expect(screen.getByText('50 characters left').closest('[aria-live]')).toBeNull();
    });
  });
});
