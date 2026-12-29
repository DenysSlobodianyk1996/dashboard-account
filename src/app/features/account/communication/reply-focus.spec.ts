import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, computed, inject, signal } from '@angular/core';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { API_BASE_URL } from '../../../core/api/api-base-url';
import { newBusiness, quote, renewal } from '../testing/messages';
import { broken } from '../testing/open-account';
import { MessageCard } from './message-card';
import { manageReplyFocus } from './reply-focus';
import { ReplySender, withReplies } from './reply-sender';

const all = [renewal, quote, { ...newBusiness, status: 'New' as const }];

/** Shows only new messages, two in the first column. */
@Component({
  selector: 'app-new-messages',
  imports: [MessageCard],
  template: `
    <section id="communication" tabindex="-1" aria-label="Communication">
      @for (column of columns(); track $index) {
        <div>
          @for (message of column; track message.id) {
            <app-message-card [message]="message" />
          }
        </div>
      }
    </section>
  `,
})
class NewMessages {
  private readonly sender = inject(ReplySender);
  protected readonly columns = computed(() => {
    const messages = withReplies(all, [], this.sender.sending());
    const shown = messages.filter(({ status }) => status === 'New');
    return [shown.slice(0, 2), shown.slice(2)];
  });

  constructor() {
    manageReplyFocus(signal(renewal.accountId), this.columns);
  }
}

describe('The focus, while a filter shows only new messages', () => {
  beforeEach(() => localStorage.clear());

  const card = (subject: string) => within(screen.getByRole('article', { name: subject }));
  const field = (subject: string) =>
    card(subject).getByLabelText<HTMLTextAreaElement>('Your reply');

  async function open() {
    const { fixture } = await render(NewMessages, {
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: 'api' },
      ],
    });
    const user = userEvent.setup();
    const write = async (subject: string, text: string) => {
      await user.click(card(subject).getByRole('button', { name: `Reply: ${subject}` }));
      await user.type(field(subject), text);
    };
    const send = async () => {
      await write('Policy Renewal', 'Yes');
      await user.click(card('Policy Renewal').getByRole('button', { name: 'Send' }));
      return fixture.debugElement.injector.get(HttpTestingController).expectOne('api/messages/1');
    };
    return { user, write, send, settle: () => fixture.detectChanges() };
  }

  it('goes to the block when the answered message is gone, and back when that fails', async () => {
    const { send, settle } = await open();

    const request = await send();
    expect(screen.queryByRole('article', { name: 'Policy Renewal' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Communication' })).toHaveFocus();

    broken(request);
    settle();
    expect(field('Policy Renewal')).toHaveValue('Yes');
    expect(field('Policy Renewal')).toHaveFocus();
  });

  it('stays at its place in a text whose card moves to the other column', async () => {
    const { send, write, settle } = await open();
    const request = await send();
    await write('New Business', 'Half a sentence');
    const before = field('New Business');
    before.setSelectionRange(5, 7);

    broken(request);
    settle();

    const after = field('New Business');
    expect(after).not.toBe(before);
    expect(after).toHaveFocus();
    expect(after).toHaveValue('Half a sentence');
    expect([after.selectionStart, after.selectionEnd]).toEqual([5, 7]);
  });
});
