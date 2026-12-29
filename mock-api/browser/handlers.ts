import { http, HttpResponse, type HttpHandler } from 'msw/http';

import { updateAccountPremium } from '../account-premium';
import type { ApiRecord, Database } from '../database';
import { isPolicyNoUnique, queryRecords } from '../query';
import type { DemoDatabase } from './demo-database';

type NewRecord = Partial<ApiRecord>;
interface CollectionParams {
  collection: string;
}
interface RecordParams extends CollectionParams {
  id: string;
}

/** Deleting a record also deletes the records that point to it, as `json-server` does. */
const FOREIGN_KEYS: Record<string, string> = { accounts: 'accountId' };

/** Answers like `json-server`. The contract suite holds both to the same behaviour. */
export function createHandlers(baseUrl: string, demo: DemoDatabase): HttpHandler[] {
  const collectionUrl = `${baseUrl}/:collection`;
  const recordUrl = `${collectionUrl}/:id`;

  return [
    // Before the record handler, which would take "check-unique" for an id.
    http.get(`${baseUrl}/policies/check-unique`, ({ request }) => {
      const policyNo = new URL(request.url).searchParams.get('policyNo') ?? '';
      return HttpResponse.json({ unique: isPolicyNoUnique(demo.read()['policies'], policyNo) });
    }),

    http.get<CollectionParams>(collectionUrl, ({ params, request }) => {
      const records = findCollection(demo.read(), params);
      if (!records) {
        return notFound();
      }
      const { items, total } = queryRecords(records, new URL(request.url).searchParams);
      return HttpResponse.json(items, { headers: { 'X-Total-Count': String(total) } });
    }),

    http.get<RecordParams>(recordUrl, ({ params }) => {
      const record = findRecord(demo.read(), params);
      return record ? HttpResponse.json(record) : notFound();
    }),

    http.post<CollectionParams, NewRecord>(collectionUrl, async ({ params, request }) => {
      const body = await request.json();
      const database = demo.read();
      const records = findCollection(database, params);
      if (!records) {
        return notFound();
      }
      const created: ApiRecord = { ...body, id: body.id ?? nextId(records) };
      if (records.some(({ id }) => id === created.id)) {
        return HttpResponse.json({}, { status: 500 });
      }
      records.push(created);
      save(database, params, created);
      return HttpResponse.json(created, { status: 201 });
    }),

    http.put<RecordParams, NewRecord>(recordUrl, async ({ params, request }) => {
      const body = await request.json();
      return change(params, (record) => ({ ...body, id: record.id }));
    }),

    http.patch<RecordParams, NewRecord>(recordUrl, async ({ params, request }) => {
      const body = await request.json();
      return change(params, (record) => ({ ...record, ...body, id: record.id }));
    }),

    http.delete<RecordParams>(recordUrl, ({ params }) => {
      const database = demo.read();
      const deleted = findRecord(database, params);
      if (!deleted) {
        return notFound();
      }
      const foreignKey = FOREIGN_KEYS[params.collection];
      for (const [name, records] of Object.entries(database)) {
        database[name] = records.filter(
          (record) =>
            record !== deleted && (foreignKey === undefined || record[foreignKey] !== deleted.id),
        );
      }
      demo.write(database);
      return HttpResponse.json({});
    }),
  ];

  function change(params: RecordParams, update: (record: ApiRecord) => ApiRecord) {
    const database = demo.read();
    const record = findRecord(database, params);
    if (!record) {
      return notFound();
    }
    const changed = update(record);
    const records = database[params.collection];
    records[records.indexOf(record)] = changed;
    save(database, params, changed);
    return HttpResponse.json(changed);
  }

  /** Stores a database in which one record was added or changed. */
  function save(database: Database, { collection }: CollectionParams, written: ApiRecord) {
    if (collection === 'policies') {
      updateAccountPremium(database, written);
    }
    demo.write(database);
  }
}

function findCollection(
  database: Database,
  { collection }: CollectionParams,
): ApiRecord[] | undefined {
  return Object.hasOwn(database, collection) ? database[collection] : undefined;
}

function findRecord(database: Database, params: RecordParams): ApiRecord | undefined {
  return findCollection(database, params)?.find(({ id }) => String(id) === params.id);
}

function nextId(records: ApiRecord[]): number {
  return Math.max(0, ...records.map(({ id }) => id)) + 1;
}

function notFound() {
  return HttpResponse.json({}, { status: 404 });
}
