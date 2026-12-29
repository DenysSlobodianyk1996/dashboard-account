import { messages, newBusiness, quote, renewal, submission } from '../testing/messages';
import { findMessages, groupMessages } from './find-messages';

const everything = { search: '', statuses: [], attachments: [] };

describe('findMessages', () => {
  it.each([
    ['', messages],
    ['QUOTE', [quote]],
    ['isabel', [newBusiness]],
    ['applicant', [submission]],
    // Not in the status, the names of attachments or the replies.
    ['responded', []],
    ['payroll', []],
    ['thank you', []],
  ])('finds "%s" in the subject, sender and text', (search, found) => {
    expect(findMessages(messages, { ...everything, search })).toEqual(found);
  });

  it('accepts any of the statuses, but needs a match in both filters and the search', () => {
    const attachments = ['At least one'] as const;

    expect(findMessages(messages, { ...everything, statuses: ['Read', 'Responded'] })).toEqual([
      submission,
      newBusiness,
    ]);
    expect(findMessages(messages, { ...everything, attachments })).toEqual([
      renewal,
      quote,
      newBusiness,
    ]);
    const both = { statuses: ['Read', 'Responded'], attachments } as const;
    expect(findMessages(messages, { ...both, search: '' })).toEqual([newBusiness]);
    expect(findMessages(messages, { ...both, search: 'quote' })).toEqual([]);
  });
});

describe('groupMessages', () => {
  it('has the statuses in the order of the filter, and keeps the order inside', () => {
    expect(groupMessages([newBusiness, submission, renewal, quote], 'status')).toEqual([
      { name: 'New', messages: [renewal, quote] },
      { name: 'Responded', messages: [submission] },
      { name: 'Read', messages: [newBusiness] },
    ]);
  });

  it('has only the statuses that there are', () => {
    expect(groupMessages([newBusiness], 'status')).toEqual([
      { name: 'Read', messages: [newBusiness] },
    ]);
  });

  it('has the senders by name', () => {
    const another = { ...submission, sender: quote.sender };

    expect(groupMessages([renewal, quote, another, newBusiness], 'sender')).toEqual([
      { name: 'Isabel Kreller', messages: [newBusiness] },
      { name: 'Michael Roberts', messages: [renewal] },
      { name: 'Sarah Chen', messages: [quote, another] },
    ]);
  });
});
