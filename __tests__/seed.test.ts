
jest.mock('../db/client', () => {
  const tables: Record<string, Record<string, unknown>[]> = {
    users: [],
    categories: [],
    applications: [],
    status_logs: [],
    targets: [],
  };
  let nextId = 1;

  function tableName(tableObj: unknown): string {
    const sym = Symbol.for('drizzle:Name');
    const t = tableObj as Record<symbol, string>;
    return t[sym] ?? 'unknown';
  }

  const db = {
    select: () => ({
      from: (tableObj: unknown) =>
        Promise.resolve([...(tables[tableName(tableObj)] ?? [])]),
    }),
    insert: (tableObj: unknown) => ({
      values: (data: unknown) => {
        const name = tableName(tableObj);
        const rows = Array.isArray(data) ? data : [data];
        rows.forEach((row) => {
          tables[name].push({ ...(row as object), id: nextId++ });
        });
        return Promise.resolve();
      },
    }),
  };

  return { db, __tables: tables, __reset: () => { Object.keys(tables).forEach((k) => (tables[k] = [])); nextId = 1; } };
});

// tests

import { seedJobsIfEmpty } from '../db/seed';

// pull the helpers
const clientModule = jest.requireMock('../db/client') as {
  __tables: Record<string, Record<string, unknown>[]>;
  __reset: () => void;
};

beforeEach(() => {
  clientModule.__reset();
});

describe('seedJobsIfEmpty', () => {
  it('inserts at least 3 categories on first call', async () => {
    await seedJobsIfEmpty();
    expect(clientModule.__tables.categories.length).toBeGreaterThanOrEqual(3);
  });

  it('inserts at least 6 applications on first call', async () => {
    await seedJobsIfEmpty();
    expect(clientModule.__tables.applications.length).toBeGreaterThanOrEqual(6);
  });

  it('does NOT duplicate data when called twice (idempotency)', async () => {
    await seedJobsIfEmpty();
    const catCountAfterFirst = clientModule.__tables.categories.length;
    const appCountAfterFirst = clientModule.__tables.applications.length;

    await seedJobsIfEmpty();
    expect(clientModule.__tables.categories.length).toBe(catCountAfterFirst);
    expect(clientModule.__tables.applications.length).toBe(appCountAfterFirst);
  });

  it('each application has non-null company, role, categoryId, and dateApplied', async () => {
    await seedJobsIfEmpty();
    for (const app of clientModule.__tables.applications) {
      expect(app.company).toBeTruthy();
      expect(app.role).toBeTruthy();
      expect(app.categoryId).toBeTruthy();
      expect(app.dateApplied).toBeTruthy();
    }
  });

  it('inserts at least 1 weekly target and 1 monthly target', async () => {
    await seedJobsIfEmpty();
    const weekly = clientModule.__tables.targets.filter((t) => t.period === 'weekly');
    const monthly = clientModule.__tables.targets.filter((t) => t.period === 'monthly');
    expect(weekly.length).toBeGreaterThanOrEqual(1);
    expect(monthly.length).toBeGreaterThanOrEqual(1);
  });
});
