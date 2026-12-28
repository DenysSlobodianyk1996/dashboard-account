import type { ApiRecord } from './database';

export interface QueryResult {
  items: ApiRecord[];
  /** How many records match, on all pages together. */
  total: number;
}

const DEFAULT_PAGE_SIZE = 10;

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

/**
 * Answers a list request. Both APIs call this, so they cannot drift apart.
 *
 * - `field=value` keeps equal records; repeating a field accepts any of its values
 * - `q` searches the text fields of the record itself, not of objects inside it; `_searchIn` limits
 *   it to a comma-separated list of fields
 * - `_sort` and `_order` take comma-separated lists
 * - `_page` starts at 1; without `_page` and `_limit` every match is returned
 */
export function queryRecords(records: ApiRecord[], params: URLSearchParams): QueryResult {
  const matches = records.filter(
    (record) => matchesFilters(record, params) && matchesSearch(record, params),
  );
  return { items: paginate(sort(matches, params), params), total: matches.length };
}

function matchesFilters(record: ApiRecord, params: URLSearchParams): boolean {
  const fields = [...new Set(params.keys())].filter((key) => key !== 'q' && !key.startsWith('_'));
  return fields.every((field) => {
    const value = record[field];
    return !isMissing(value) && params.getAll(field).includes(String(value));
  });
}

function matchesSearch(record: ApiRecord, params: URLSearchParams): boolean {
  const text = (params.get('q') ?? '').trim().toLowerCase();
  const fields = params.get('_searchIn')?.split(',') ?? Object.keys(record);
  return (
    text === '' ||
    fields.some((field) => {
      const value = record[field];
      return typeof value === 'string' && value.toLowerCase().includes(text);
    })
  );
}

function sort(records: ApiRecord[], params: URLSearchParams): ApiRecord[] {
  const fields = params.get('_sort')?.split(',').filter(Boolean) ?? [];
  const orders = params.get('_order')?.split(',') ?? [];
  return [...records].sort((a, b) => {
    for (const [index, field] of fields.entries()) {
      const result = compare(a[field], b[field], orders[index] === 'desc' ? -1 : 1);
      if (result !== 0) {
        return result;
      }
    }
    return 0;
  });
}

function compare(a: unknown, b: unknown, direction: 1 | -1): number {
  if (isMissing(a) || isMissing(b)) {
    // Missing values stay last in both directions.
    return Number(isMissing(a)) - Number(isMissing(b));
  }
  const result =
    typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a), String(b));
  return result * direction;
}

function paginate(records: ApiRecord[], params: URLSearchParams): ApiRecord[] {
  if (!params.has('_page') && !params.has('_limit')) {
    return records;
  }
  const page = positiveInteger(params.get('_page')) ?? 1;
  const limit = positiveInteger(params.get('_limit')) ?? DEFAULT_PAGE_SIZE;
  return records.slice((page - 1) * limit, page * limit);
}

function positiveInteger(text: string | null): number | undefined {
  const value = Number(text);
  return Number.isInteger(value) && value > 0 ? value : undefined;
}

function isMissing(value: unknown): value is null | undefined {
  return value === null || value === undefined;
}

/** Whether no policy has this number yet. Letter case and outer spaces do not make a difference. */
export function isPolicyNoUnique(policies: ApiRecord[], policyNo: string): boolean {
  const normalize = (value: string) => value.trim().toLowerCase();
  return !policies.some(
    (policy) =>
      typeof policy['policyNo'] === 'string' &&
      normalize(policy['policyNo']) === normalize(policyNo),
  );
}
