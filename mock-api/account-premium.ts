import type { ApiRecord, Database } from './database';

/**
 * Sets the premium of the policy's account to the total of its policies. Both APIs call this after
 * a policy is added or changed. The rated premium of the account is a stored value and stays.
 */
export function updateAccountPremium(database: Database, { accountId }: Partial<ApiRecord>): void {
  const account = database['accounts']?.find(({ id }) => id === accountId);
  if (account) {
    account['premium'] = database['policies']
      .filter((policy) => policy['accountId'] === accountId)
      .reduce((total, { premium }) => total + (typeof premium === 'number' ? premium : 0), 0);
  }
}
