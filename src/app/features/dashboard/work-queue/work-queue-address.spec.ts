import { convertToParamMap, Params } from '@angular/router';

import { readWorkQueueView, writeWorkQueueView } from './work-queue-address';

const read = (params: Params) => readWorkQueueView(convertToParamMap(params));

describe('Work Queue address', () => {
  it('starts with the first page of the work assigned to the user', () => {
    expect(read({})).toEqual({ tab: 'assigned', page: 1 });
  });

  it('reads the tab and page', () => {
    expect(read({ queue: 'pending-review', queuePage: '2' })).toEqual({
      tab: 'pending-review',
      page: 2,
    });
  });

  it.each(['toString', 'Referrals', '', 'assigned '])('ignores the unknown tab "%s"', (queue) => {
    expect(read({ queue, queuePage: '2' })).toEqual({ tab: 'assigned', page: 2 });
  });

  it.each(['0', '-1', '1.5', '1e1', 'two', '', ' 2'])('ignores the page "%s"', (queuePage) => {
    expect(read({ queue: 'referrals', queuePage })).toEqual({ tab: 'referrals', page: 1 });
  });

  it('accepts a page of any size, because only the API knows which one is the last', () => {
    expect(read({ queuePage: '999' }).page).toBe(999);
    expect(read({ queuePage: '9'.repeat(400) }).page).toBe(Number.MAX_SAFE_INTEGER);
  });

  it('writes the tab and page, and removes default values', () => {
    expect(writeWorkQueueView({ tab: 'referrals', page: 3 })).toEqual({
      queue: 'referrals',
      queuePage: 3,
    });
    expect(writeWorkQueueView({ tab: 'assigned', page: 1 })).toEqual({
      queue: null,
      queuePage: null,
    });
  });
});
