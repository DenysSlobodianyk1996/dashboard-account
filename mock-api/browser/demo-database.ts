import type { Database } from '../database';

export type DemoStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** The visitor's own copy of the seed. */
export interface DemoDatabase {
  /** Returns a copy: changes to it count only after `write`. */
  read(): Database;
  write(database: Database): void;
  /** Drops every edit. */
  reset(): void;
}

interface SavedEdits {
  /** The seed the edits were made to. A new release may change it, and then they no longer fit. */
  seed: string;
  database: Database;
}

const STORAGE_KEY = 'dashboard-account.demo-data';

export function createDemoDatabase(seed: Database, storage: DemoStorage): DemoDatabase {
  const seedText = JSON.stringify(seed);
  // Used while the browser refuses to store data, as with blocked cookies or a full quota.
  let unsaved: Database | null = null;

  return {
    // Reads the storage every time, so that several open tabs see each other's edits.
    read: () => structuredClone(unsaved ?? load() ?? seed),
    write: (database) => {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify({ seed: seedText, database }));
        unsaved = null;
      } catch {
        unsaved = database;
      }
    },
    reset: () => {
      unsaved = null;
      try {
        storage.removeItem(STORAGE_KEY);
      } catch {
        // Nothing could be stored, so there is nothing to remove.
      }
    },
  };

  function load(): Database | null {
    try {
      const saved = JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null') as SavedEdits | null;
      return saved?.seed === seedText ? saved.database : null;
    } catch {
      return null;
    }
  }
}
