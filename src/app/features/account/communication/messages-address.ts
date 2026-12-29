import type { ParamMap, Params } from '@angular/router';

import {
  inAddress,
  readOptions,
  withoutDefault,
  writeOptions,
} from '../../../shared/address/address-values';
import {
  ATTACHMENT_OPTIONS,
  MESSAGE_GROUPINGS,
  MESSAGE_STATUSES,
  type MessageFilters,
  type MessageGrouping,
} from './messages-options';

/** Which messages the block "Communication" shows. */
export interface MessagesView extends MessageFilters {
  /** Written while typing by `AddressSearch`. */
  search: string;
  group: MessageGrouping | null;
}

export function readMessagesView(params: ParamMap): MessagesView {
  const [group = null] = readOptions(params.getAll('messageGroup'), MESSAGE_GROUPINGS);
  return {
    search: readMessagesSearch(params),
    statuses: readOptions(params.getAll('messageStatus'), MESSAGE_STATUSES),
    attachments: readOptions(params.getAll('messageAttachments'), ATTACHMENT_OPTIONS),
    group,
  };
}

/** Not the names of the policies table, which is on the same page. */
export function writeMessagesView({ search, statuses, attachments, group }: MessagesView): Params {
  return {
    ...writeMessagesSearch(search),
    messageStatus: writeOptions(statuses),
    messageAttachments: writeOptions(attachments),
    messageGroup: group && inAddress(group),
  };
}

export function readMessagesSearch(params: ParamMap): string {
  return params.get('messageSearch')?.trim() ?? '';
}

export function writeMessagesSearch(search: string): Params {
  return { messageSearch: withoutDefault(search, '') };
}
