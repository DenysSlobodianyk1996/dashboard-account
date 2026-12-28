import { ParamMap, Params } from '@angular/router';

import { readOption, readPage, withoutDefault } from '../../../shared/address/address-values';

/** Also the values in the address. */
export const WORK_QUEUE_TABS = ['assigned', 'pending-review', 'referrals'] as const;
export type WorkQueueTab = (typeof WORK_QUEUE_TABS)[number];

/** Which part of the Work Queue is shown. */
export interface WorkQueueView {
  tab: WorkQueueTab;
  page: number;
}

const DEFAULT_TAB: WorkQueueTab = 'assigned';

export function readWorkQueueView(params: ParamMap): WorkQueueView {
  return {
    tab: readOption(params.get('queue'), WORK_QUEUE_TABS, DEFAULT_TAB),
    page: readPage(params.get('queuePage')),
  };
}

export function writeWorkQueueView({ tab, page }: WorkQueueView): Params {
  return {
    queue: withoutDefault(tab, DEFAULT_TAB),
    queuePage: withoutDefault(page, 1),
  };
}
