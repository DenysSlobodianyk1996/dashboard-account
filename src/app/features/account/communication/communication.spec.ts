import { screen, within } from '@testing-library/angular';

import { atlas, maritime } from '../testing/accounts';
import { messages, newBusiness, quote, renewal, submission } from '../testing/messages';
import { block, broken, messagesUrl, openAccount, pending, reply } from '../testing/open-account';
import type { Reply } from './with-messages';

const communication = () => block('Communication');
const card = (subject: string) => within(communication().getByRole('article', { name: subject }));

const toggle = (subject: string) => card(subject).queryByRole('button', { name: /^Show/ });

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

  // jsdom has no layout, so these tests supply the heights that Safari would measure. It leaves the
  // hidden lines out of the height of a text that is cut.
  describe('long text', () => {
    let measure: () => void;
    let long: string[];

    beforeEach(() => {
      const callbacks: (() => void)[] = [];
      measure = () => callbacks.forEach((callback) => callback());
      long = messages.map(({ body }) => body);
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: () => void) {
            callbacks.push(callback);
          }
          observe = vi.fn();
          disconnect = vi.fn();
        },
      );
      vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(24);
      vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(function (
        this: Element,
      ) {
        const isCut = getComputedStyle(this).getPropertyValue('-webkit-line-clamp') !== 'none';
        return !isCut && long.includes(this.textContent?.trim() ?? '') ? 96 : 24;
      });
    });

    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });

    async function openMeasured(shown = messages) {
      const page = await openAccount(maritime, { messages: reply(shown) });
      measure();
      page.settle();
      return page;
    }

    it('is opened and cut again with one button, which keeps the focus', async () => {
      const { user } = await openMeasured();
      const button = card('New Quote Request').getByRole('button', {
        name: 'Show more: New Quote Request',
      });
      expect(button).toHaveAttribute('aria-expanded', 'false');

      button.focus();
      await user.keyboard('{Enter}');
      expect(button).toHaveAccessibleName('Show less: New Quote Request');
      expect(button).toHaveTextContent('Show less');
      expect(button).toHaveAttribute('aria-expanded', 'true');
      expect(button).toHaveFocus();

      await user.keyboard('{Enter}');
      expect(button).toHaveAccessibleName('Show more: New Quote Request');
      expect(button).toHaveFocus();
    });

    it('opens each message on its own', async () => {
      const { user } = await openMeasured();

      await user.click(toggle('New Quote Request')!);

      expect(toggle('New Quote Request')).toHaveTextContent('Show less');
      expect(toggle('New Business')).toHaveTextContent('Show more');
    });

    it('is shown in full in the newest message, which has no button', async () => {
      await openMeasured();

      expect(toggle('Policy Renewal')).not.toBeInTheDocument();
    });

    it('has no button when the text fits', async () => {
      long = [newBusiness.body];
      await openMeasured();

      expect(toggle('New Quote Request')).not.toBeInTheDocument();
      expect(toggle('New Business')).toBeVisible();
    });

    it('loses the button, but not the focus, when the text fits after a change of size', async () => {
      const { settle } = await openMeasured();
      toggle('New Quote Request')!.focus();

      long = [];
      measure();
      settle();

      expect(toggle('New Quote Request')).not.toBeInTheDocument();
      expect(communication().getByRole('article', { name: 'New Quote Request' })).toHaveFocus();
    });

    it('is cut again after moving to another account and back', async () => {
      const { user, goTo, settle } = await openMeasured();
      await user.click(toggle('New Quote Request')!);

      await goTo(atlas);
      await goTo(maritime, { messages: reply(messages) });
      measure();
      settle();

      expect(toggle('New Quote Request')).toHaveTextContent('Show more');
    });
  });

  describe('replies', () => {
    const earlier: Reply = {
      author: 'Kate Johnson',
      sentAt: `${new Date().getFullYear()}-03-25T13:00:00Z`,
      body: 'We have received it.',
    };
    const later: Reply = {
      author: 'Arthur',
      sentAt: `${new Date().getFullYear()}-03-26T12:30:00Z`,
      body: 'It is being reviewed.',
    };
    const answered = { ...submission, replies: [later, earlier] };
    const replies = (subject: string) => {
      const list = card(subject).queryByRole('list', { name: 'Replies' });
      return list && within(list).getAllByRole('listitem');
    };

    it('are part of what "Show more" opens, oldest first, also when the text fits', async () => {
      const { user } = await openAccount(maritime, { messages: reply([renewal, answered]) });
      expect(replies('Fwd: New Submission')).toBeNull();

      await user.click(toggle('Fwd: New Submission')!);

      const [first, second] = replies('Fwd: New Submission')!;
      expect(first).toHaveTextContent('Kate Johnson // Mar 25We have received it.');
      expect(second).toHaveTextContent('Arthur // Mar 26It is being reviewed.');

      await user.click(toggle('Fwd: New Submission')!);
      expect(replies('Fwd: New Submission')).toBeNull();
    });

    it('are always shown in the newest message', async () => {
      await openAccount(maritime, { messages: reply([submission, newBusiness]) });

      expect(replies('Fwd: New Submission')).toHaveLength(1);
      expect(toggle('Fwd: New Submission')).not.toBeInTheDocument();
    });
  });
});
