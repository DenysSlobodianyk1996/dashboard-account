import { convertToParamMap, Params } from '@angular/router';

import { MessagesView, readMessagesView, writeMessagesView } from './messages-address';

const read = (params: Params) => readMessagesView(convertToParamMap(params));

const everyMessage: MessagesView = { search: '', statuses: [], attachments: [], group: null };
const everythingSet: MessagesView = {
  search: 'Renewal 5/15',
  statuses: ['New', 'Read'],
  attachments: ['At least one'],
  group: 'sender',
};
const addressOfEverything = {
  messageSearch: 'Renewal 5/15',
  messageStatus: ['new', 'read'],
  messageAttachments: ['at-least-one'],
  messageGroup: 'sender',
};

describe('Messages address', () => {
  it('starts with every message, whatever the address has for the policies table', () => {
    expect(
      read({ q: 'aon', policySearch: 'cargo', policyStatus: 'active', policyGroup: 'status' }),
    ).toEqual(everyMessage);
  });

  it('reads and writes everything that can be chosen', () => {
    expect(read(addressOfEverything)).toEqual(everythingSet);
    expect(writeMessagesView(everythingSet)).toEqual(addressOfEverything);
  });

  it('removes default values', () => {
    expect(writeMessagesView(everyMessage)).toEqual({
      messageSearch: null,
      messageStatus: null,
      messageAttachments: null,
      messageGroup: null,
    });
  });

  it('ignores outer spaces of the search, and unknown values', () => {
    expect(
      read({
        messageSearch: ' quote ',
        messageStatus: ['active', 'responded'],
        messageAttachments: 'none',
        messageGroup: 'subject',
      }),
    ).toEqual({ ...everyMessage, search: 'quote', statuses: ['Responded'] });
  });
});
