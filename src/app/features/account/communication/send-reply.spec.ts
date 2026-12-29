import type { TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { screen, within } from '@testing-library/angular';

import { type Role, RoleStore } from '../../../core/role/role-store';
import { atlas, maritime } from '../testing/accounts';
import { messages, newBusiness, quote, renewal } from '../testing/messages';
import { block, broken, openAccount, reply } from '../testing/open-account';
import type { Message } from './with-messages';

type Page = Awaited<ReturnType<typeof openAccount>>;

const TEXT = 'Yes, please.\nSend the options.';
const QUOTE_URL = 'api/messages/2';
/** The quote with a reply that was sent from another tab. */
const answeredElsewhere: Message = {
  ...quote,
  status: 'Responded',
  replies: [{ author: 'Arthur', sentAt: '2026-01-01T12:00:00Z', body: 'Done.' }],
};

const article = (subject: string) => block('Communication').getByRole('article', { name: subject });
const card = (subject: string) => within(article(subject));
const replyButton = (subject: string) =>
  card(subject).queryByRole('button', { name: `Reply: ${subject}` });
const field = (subject: string) => card(subject).queryByLabelText('Your reply');
const replies = (subject: string) => {
  const list = card(subject).queryByRole('list', { name: 'Replies' });
  return list ? within(list).getAllByRole('listitem') : [];
};
const tryAgain = () => screen.getByRole('button', { name: 'Try again' });

/** The request with the reply, which follows once the API has said that the message has none. */
function sending(page: Page, message: Message) {
  const url = `api/messages/${message.id}`;
  page.http.expectOne({ method: 'GET', url }).flush(message);
  return page.http.expectOne({ method: 'PATCH', url });
}

/** The message as the API returns it with the reply that was sent. */
const answered = (message: Message, { request }: TestRequest): Message => ({
  ...message,
  ...(request.body as Pick<Message, 'status' | 'replies'>),
});

async function write(page: Page, subject: string, text: string) {
  await page.user.click(replyButton(subject)!);
  await page.user.click(field(subject)!);
  await page.user.paste(text);
}

async function send(page: Page, subject: string, text = TEXT) {
  await write(page, subject, text);
  await page.user.click(card(subject).getByRole('button', { name: 'Send' }));
}

async function openAndSend(subject = 'New Quote Request') {
  const page = await openAccount(maritime, { messages: reply(messages) });
  await send(page, subject);
  return page;
}

function fail(page: Page, request: TestRequest) {
  broken(request);
  page.settle();
}

function setRole(page: Page, role: Role) {
  TestBed.inject(RoleStore).setRole(role);
  page.settle();
}

/** What was requested when an account opens, but not answered yet. */
async function openUnanswered(page: Page) {
  let messagesRequest: TestRequest | undefined;
  await page.goTo(maritime, { messages: (request) => (messagesRequest = request) });
  return messagesRequest!;
}

const isShown = (subject = 'New Quote Request') => {
  expect(replies(subject)).toHaveLength(1);
  expect(card(subject).getByText('Responded')).toBeVisible();
  expect(replyButton(subject)).not.toBeInTheDocument();
  expect(field(subject)).not.toBeInTheDocument();
};
const isUndone = (subject = 'New Quote Request') => {
  expect(replies(subject)).toHaveLength(0);
  expect(card(subject).getByText('New')).toBeVisible();
};

describe('Sending a reply', () => {
  beforeEach(() => localStorage.clear());

  it('shows it at once with "Sending…", and sends it without the spaces around it', async () => {
    const page = await openAccount(maritime, { messages: reply(messages) });

    await send(page, 'New Quote Request', `  ${TEXT}\n`);

    isShown();
    const [shown] = replies('New Quote Request');
    expect(shown).toHaveTextContent(/^Arthur \/\/ .*Sending…/);
    expect(within(shown).getByText(/Yes, please/).textContent).toBe(TEXT);
    const { body } = sending(page, quote).request;
    expect(body).toEqual({
      status: 'Responded',
      replies: [{ author: 'Arthur', sentAt: expect.any(String), body: TEXT }],
    });
  });

  it('says that it was sent', async () => {
    const page = await openAndSend();
    const request = sending(page, quote);

    request.flush(answered(quote, request));
    page.settle();

    isShown();
    expect(screen.queryByText('Sending…')).not.toBeInTheDocument();
    expect(screen.getByText('Reply sent')).toBeVisible();
    expect(screen.getByText('Your reply to Sarah Chen was sent.')).toBeVisible();
  });

  it('is undone after a failure, with the form open again as it was', async () => {
    const page = await openAndSend();

    fail(page, sending(page, quote));

    isUndone();
    expect(field('New Quote Request')).toHaveValue(TEXT);
    expect(card('New Quote Request').getByRole('button', { name: 'Send' })).toBeEnabled();
    expect(screen.getByText('Reply was not sent')).toBeVisible();
    expect(screen.getByText(/^Your reply to Sarah Chen was undone\. /)).toBeVisible();
  });

  it('undoes only the one that failed', async () => {
    const page = await openAndSend();
    const failing = sending(page, quote);
    await send(page, 'Policy Renewal');
    const other = sending(page, renewal);
    other.flush(answered(renewal, other));
    page.settle();

    fail(page, failing);

    isUndone('New Quote Request');
    isShown('Policy Renewal');
    expect(screen.getByText('Reply sent')).toBeVisible();
    expect(screen.getByText('Reply was not sent')).toBeVisible();
  });

  it('keeps what is being written to other messages', async () => {
    const page = await openAndSend();
    await write(page, 'Policy Renewal', 'Half a sent');

    fail(page, sending(page, quote));

    expect(field('Policy Renewal')).toHaveValue('Half a sent');
    expect(field('Policy Renewal')).toHaveFocus();
  });

  it('is undone when the API cannot say whether the message has one', async () => {
    const page = await openAndSend();

    fail(page, page.http.expectOne(QUOTE_URL));

    isUndone();
    expect(field('New Quote Request')).toHaveValue(TEXT);
    expect(tryAgain()).toBeVisible();
  });

  describe('to a message that got one elsewhere', () => {
    async function openAndRefuse() {
      const page = await openAndSend();
      isShown();
      page.http.expectOne({ method: 'GET', url: QUOTE_URL }).flush(answeredElsewhere);
      page.settle();
      return page;
    }

    it('shows that one instead, and keeps the text in the form', async () => {
      const page = await openAndRefuse();

      page.http.expectNone(QUOTE_URL);
      expect(replies('New Quote Request')).toHaveLength(1);
      expect(replies('New Quote Request')[0]).toHaveTextContent('Done.');
      expect(screen.getByText('This message already has a reply')).toBeVisible();
      expect(screen.queryByText('Reply sent')).not.toBeInTheDocument();
      expect(field('New Quote Request')).toHaveValue(TEXT);
      expect(field('New Quote Request')).toHaveFocus();
      expect(field('New Quote Request')).toHaveAccessibleDescription(
        'This message already has a reply, so this one cannot be sent.',
      );
      expect(card('New Quote Request').getByRole('button', { name: 'Send' })).toBeDisabled();
      expect(replyButton('New Quote Request')).not.toBeInTheDocument();
    });

    it('keeps the text until the form is closed', async () => {
      const page = await openAndRefuse();
      await page.goTo(atlas);
      await page.goTo(maritime, { messages: reply([renewal, answeredElsewhere]) });
      expect(field('New Quote Request')).toHaveValue(TEXT);

      await page.user.click(card('New Quote Request').getByRole('button', { name: 'Cancel' }));

      expect(field('New Quote Request')).not.toBeInTheDocument();
      expect(article('New Quote Request')).toHaveFocus();
    });
  });

  describe('after leaving the page', () => {
    it.each(['sent', 'not sent'])(
      'does not change the page of another account when it is %s',
      async (result) => {
        const page = await openAndSend();
        const request = sending(page, quote);
        const other = { ...newBusiness, id: 9, accountId: atlas.id, status: 'New' as const };
        await page.goTo(atlas, { messages: reply([other]) });
        const before = article('New Business').textContent;
        const focused = document.activeElement;
        expect(request.cancelled).toBe(false);

        if (result === 'sent') request.flush(answered(quote, request));
        else broken(request);
        page.settle();

        expect(article('New Business').textContent).toBe(before);
        expect(focused).toHaveFocus();
        expect(
          screen.getByText(result === 'sent' ? 'Reply sent' : 'Reply was not sent'),
        ).toBeVisible();
      },
    );

    it('is still shown when the account opens again meanwhile', async () => {
      const page = await openAndSend('Policy Renewal');
      const request = sending(page, renewal);
      await page.goTo(atlas);

      await page.goTo(maritime, { messages: reply(messages) });

      isShown('Policy Renewal');
      expect(card('Policy Renewal').getByText('Sending…')).toBeVisible();
      request.flush(answered(renewal, request));
      page.settle();
      isShown('Policy Renewal');
    });

    it('stays when an answer that was requested before does not know it', async () => {
      const page = await openAndSend('Policy Renewal');
      const request = sending(page, renewal);
      await page.goTo(atlas);
      const early = await openUnanswered(page);

      request.flush(answered(renewal, request));
      early.flush(messages);
      page.settle();

      isShown('Policy Renewal');
    });

    it('is not shown twice when the API already returns it', async () => {
      const page = await openAndSend('Policy Renewal');
      const request = sending(page, renewal);
      await page.goTo(atlas);

      await page.goTo(maritime, { messages: reply([answered(renewal, request)]) });

      isShown('Policy Renewal');
    });

    it('counts as sent when only the confirmation is lost', async () => {
      const page = await openAndSend('Policy Renewal');
      const request = sending(page, renewal);
      await page.goTo(atlas);
      await page.goTo(maritime, { messages: reply([answered(renewal, request)]) });

      fail(page, request);

      isShown('Policy Renewal');
      expect(screen.getByText('Reply sent')).toBeVisible();
      expect(screen.queryByText('Reply was not sent')).not.toBeInTheDocument();
    });

    describe('and it arrived although it seemed to fail', () => {
      async function failAfterArriving() {
        const page = await openAndSend();
        const request = sending(page, quote);
        const arrived = answered(quote, request);
        fail(page, request);
        return { page, arrived };
      }

      it('counts as sent once the messages are loaded again', async () => {
        const { page, arrived } = await failAfterArriving();
        await page.goTo(atlas);
        expect(tryAgain()).toBeVisible();

        await page.goTo(maritime, { messages: reply([renewal, arrived]) });

        await page.user.click(
          card('New Quote Request').getByRole('button', { name: /^Show more/ }),
        );
        isShown();
        expect(screen.queryByText('Reply was not sent')).not.toBeInTheDocument();
        expect(screen.getByText('Reply sent')).toBeVisible();
      });

      it('counts as sent when "Try again" finds it', async () => {
        const { page, arrived } = await failAfterArriving();

        await page.user.click(tryAgain());
        page.http.expectOne({ method: 'GET', url: QUOTE_URL }).flush(arrived);
        page.settle();

        page.http.expectNone(QUOTE_URL);
        isShown();
        expect(screen.getByText('Reply sent')).toBeVisible();
      });

      it('leaves another text that was written since in the form', async () => {
        const { page, arrived } = await failAfterArriving();
        await page.user.type(field('New Quote Request')!, ' And the figures.');
        await page.goTo(atlas);

        await page.goTo(maritime, { messages: reply([renewal, arrived]) });

        expect(field('New Quote Request')).toHaveValue(`${TEXT} And the figures.`);
        expect(screen.queryByText('Reply was not sent')).not.toBeInTheDocument();
      });
    });

    it('gives way to a later answer', async () => {
      const page = await openAndSend('Policy Renewal');
      const request = sending(page, renewal);
      request.flush(answered(renewal, request));
      await page.goTo(atlas);

      await page.goTo(maritime, { messages: reply(messages) });

      isUndone('Policy Renewal');
    });

    it('can be sent again when a later answer does not have it', async () => {
      const page = await openAndSend('Policy Renewal');
      const request = sending(page, renewal);
      request.flush(answered(renewal, request));
      await page.goTo(atlas);
      // The demo data was reset meanwhile.
      await page.goTo(maritime, { messages: reply(messages) });

      await send(page, 'Policy Renewal', 'Once more');

      expect(screen.queryByText('This message already has a reply')).not.toBeInTheDocument();
      isShown('Policy Renewal');
      expect(replies('Policy Renewal')[0]).toHaveTextContent('Once more');
      sending(page, renewal);
    });

    it('has its form open when the user returns, unlike one that was never sent', async () => {
      const page = await openAndSend();
      const request = sending(page, quote);
      await write(page, 'Policy Renewal', 'Never sent');
      await page.goTo(atlas);
      fail(page, request);

      await page.goTo(maritime, { messages: reply(messages) });

      expect(field('New Quote Request')).toHaveValue(TEXT);
      expect(field('Policy Renewal')).not.toBeInTheDocument();
    });
  });

  describe('"Try again"', () => {
    async function openAndFail() {
      const page = await openAndSend();
      fail(page, sending(page, quote));
      return page;
    }
    const sentText = (page: Page) => (sending(page, quote).request.body as Message).replies[0].body;

    it('sends what the form holds now', async () => {
      const page = await openAndFail();
      await page.user.clear(field('New Quote Request')!);
      await page.user.type(field('New Quote Request')!, 'Another text');

      await page.user.click(tryAgain());

      expect(sentText(page)).toBe('Another text');
      isShown();
      expect(article('New Quote Request')).toHaveFocus();
      expect(screen.queryByText('Reply was not sent')).not.toBeInTheDocument();
    });

    it('goes to the field when its text cannot be sent, and stays', async () => {
      const page = await openAndFail();
      await page.user.clear(field('New Quote Request')!);

      await page.user.click(tryAgain());

      page.http.expectNone(QUOTE_URL);
      expect(field('New Quote Request')).toHaveFocus();
      expect(field('New Quote Request')).toHaveAccessibleDescription('Enter your reply.');
      expect(tryAgain()).toBeVisible();
    });

    it('sends what failed after the form was closed, and shows the reply', async () => {
      const page = await openAndFail();
      await page.user.click(card('New Quote Request').getByRole('button', { name: 'Cancel' }));
      await page.user.click(tryAgain());

      expect(sentText(page)).toBe(TEXT);
      isShown();
    });

    it('works from the page of another account', async () => {
      const page = await openAndFail();
      await page.goTo(atlas);

      await page.user.click(tryAgain());
      const request = sending(page, quote);
      request.flush(answered(quote, request));
      page.settle();

      expect(page.router.url).toBe('/accounts/112');
      expect(screen.getByText('Reply sent')).toBeVisible();
    });

    it('is no longer offered once the form is opened again', async () => {
      const page = await openAndFail();
      await page.user.click(card('New Quote Request').getByRole('button', { name: 'Cancel' }));

      await write(page, 'New Quote Request', 'Something new');

      expect(screen.queryByText('Reply was not sent')).not.toBeInTheDocument();
      expect(field('New Quote Request')).toHaveValue('Something new');
    });

    it('does not send a second reply to a message that got one elsewhere', async () => {
      const page = await openAndFail();
      await page.goTo(atlas);
      await page.goTo(maritime, { messages: reply([renewal, answeredElsewhere]) });

      await page.user.click(tryAgain());

      page.http.expectNone(QUOTE_URL);
      expect(screen.getByText('This message already has a reply')).toBeVisible();
      expect(field('New Quote Request')).toHaveValue(TEXT);
      expect(field('New Quote Request')).toHaveFocus();
    });

    it('is not offered twice while it is being sent', async () => {
      const page = await openAndFail();

      await page.user.click(tryAgain());

      expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
      sending(page, quote);
    });
  });

  describe('for a Viewer', () => {
    it('is not offered', async () => {
      localStorage.setItem('dashboard-account.role', 'Viewer');
      await openAccount(maritime, { messages: reply(messages) });

      expect(screen.queryByRole('button', { name: /^Reply/ })).not.toBeInTheDocument();
    });

    it('closes the open forms for good', async () => {
      const page = await openAccount(maritime, { messages: reply(messages) });
      await write(page, 'Policy Renewal', 'Half a sent');

      setRole(page, 'Viewer');
      expect(field('Policy Renewal')).not.toBeInTheDocument();
      expect(article('Policy Renewal')).toHaveFocus();

      setRole(page, 'Underwriter');
      expect(field('Policy Renewal')).not.toBeInTheDocument();
    });

    it('goes on, but opens no form and is not tried again when it fails', async () => {
      const page = await openAndSend();
      setRole(page, 'Viewer');
      isShown();
      fail(page, sending(page, quote));
      isUndone();
      expect(field('New Quote Request')).not.toBeInTheDocument();

      await page.user.click(tryAgain());

      page.http.expectNone(QUOTE_URL);
      expect(screen.getByText('You have read-only access')).toBeVisible();
      expect(field('New Quote Request')).not.toBeInTheDocument();
    });

    it.each(['while it is being sent', 'after it failed', 'after its form was closed'])(
      'keeps the text of one that failed for an Underwriter, when the role changes %s',
      async (when) => {
        const page = await openAndSend();
        if (when === 'while it is being sent') setRole(page, 'Viewer');
        fail(page, sending(page, quote));
        if (when === 'after its form was closed') {
          await page.user.click(card('New Quote Request').getByRole('button', { name: 'Cancel' }));
        }
        setRole(page, 'Viewer');
        expect(field('New Quote Request')).not.toBeInTheDocument();
        await page.user.click(tryAgain());

        setRole(page, 'Underwriter');

        expect(field('New Quote Request')).toHaveValue(TEXT);
      },
    );
  });

  describe('focus', () => {
    it('goes to the message, and back to the field after a failure', async () => {
      const page = await openAndSend();
      expect(article('New Quote Request')).toHaveFocus();

      fail(page, sending(page, quote));

      expect(field('New Quote Request')).toHaveFocus();
    });

    it('stays where the user is working when sending fails', async () => {
      const page = await openAndSend();
      const elsewhere = screen.getByRole('button', { name: 'Add policy' });
      elsewhere.focus();

      fail(page, sending(page, quote));

      expect(elsewhere).toHaveFocus();
    });

    it('stays in a dialog where "Try again" is pressed', async () => {
      const page = await openAndSend();
      fail(page, sending(page, quote));
      await page.user.click(screen.getByRole('button', { name: 'Add policy' }));
      const dialog = await screen.findByRole('dialog');

      await page.user.click(within(dialog).getByRole('button', { name: 'Try again' }));
      page.settle();

      sending(page, quote);
      expect(document.activeElement?.closest('[role="dialog"]')).toBe(dialog);
    });
  });

  describe('while the messages are filtered or grouped', () => {
    const responded = () => block('Communication').getByRole('heading', { name: /^Responded/ });
    async function openAndSendIn(query: string, shown = messages) {
      const page = await openAccount(maritime, { messages: reply(shown), query });
      await send(page, 'New Quote Request');
      return page;
    }

    it('moves to the group "Responded" and back, with the focus', async () => {
      const page = await openAndSendIn('?messageGroup=status');
      expect(responded()).toHaveTextContent('2 messages');
      expect(article('New Quote Request')).toHaveFocus();
      isShown();

      fail(page, sending(page, quote));

      expect(responded()).toHaveTextContent('1 message');
      expect(field('New Quote Request')).toHaveValue(TEXT);
      expect(field('New Quote Request')).toHaveFocus();
    });

    it.each([
      ['others are left', messages],
      ['no other is left', [quote]],
    ])('leaves the filter "New" and comes back when it fails, while %s', async (_, shown) => {
      const page = await openAndSendIn('?messageStatus=new', shown);
      expect(screen.queryByRole('article', { name: 'New Quote Request' })).toBeNull();
      expect(screen.getByRole('region', { name: 'Communication' })).toHaveFocus();

      fail(page, sending(page, quote));

      expect(field('New Quote Request')).toHaveValue(TEXT);
      expect(field('New Quote Request')).toHaveFocus();
    });

    it('stays at its place in a text whose card is created anew', async () => {
      const page = await openAccount(maritime, {
        messages: reply(messages.map((message) => ({ ...message, status: 'New', replies: [] }))),
        query: '?messageStatus=new',
      });
      await send(page, 'Policy Renewal');
      await write(page, 'Fwd: New Submission', 'Half a sentence');
      const before = field('Fwd: New Submission') as HTMLTextAreaElement;
      before.setSelectionRange(5, 7);

      // It returns to the first column, which moves this one to the second.
      fail(page, sending(page, renewal));

      const after = field('Fwd: New Submission') as HTMLTextAreaElement;
      expect(after).not.toBe(before);
      expect(after).toHaveValue('Half a sentence');
      expect(after).toHaveFocus();
      expect([after.selectionStart, after.selectionEnd]).toEqual([5, 7]);
    });
  });
});
