export interface ApiRecord {
  id: number;
  [field: string]: unknown;
}

/** Every collection of the mock API, by its name in the address. */
export type Database = Record<string, ApiRecord[]>;
