import { eq } from 'drizzle-orm';
import { db } from './client';
import {
  applicationsTable,
  categoriesTable,
  statusLogsTable,
  targetsTable,
  usersTable,
} from './schema';

const EXTRA_MARKER = 'more exmaples';

export async function addExtraSampleApplications() {
  const now = new Date();
  const dates = [0, 1, 2].map((offset) => {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    return localDateStr(d);
  });

  const extras = [
    { company: 'Johnson & Johnson', role: 'Product Designer', dateApplied: dates[0], changedAt: dates[0] + 'T14:38:21.000Z' },
    { company: 'KPMG', role: 'IT Audit', dateApplied: dates[1], changedAt: dates[1] + 'T11:52:09.000Z' },
    { company: 'Pepsi Co.', role: 'Full Stack Developer', dateApplied: dates[2], changedAt: dates[2] + 'T09:27:44.000Z' },
  ];

  const cats = await db.select().from(categoriesTable);
  if (cats.length === 0) return;
  const cat = cats[0];

  const stale = await db.select().from(applicationsTable).where(eq(applicationsTable.notes, EXTRA_MARKER));
  for (const app of stale) {
    await db.delete(statusLogsTable).where(eq(statusLogsTable.applicationId, app.id));
    await db.delete(applicationsTable).where(eq(applicationsTable.id, app.id));
  }

  for (const entry of extras) {
    await db.insert(applicationsTable).values({
      company: entry.company,
      role: entry.role,
      categoryId: cat.id,
      dateApplied: entry.dateApplied,
      notes: EXTRA_MARKER,
    });
    const all = await db.select().from(applicationsTable);
    const inserted = all.find((a) => a.company === entry.company && a.notes === EXTRA_MARKER);
    if (inserted) {
      await db.insert(statusLogsTable).values({
        applicationId: inserted.id,
        status: 'applied',
        changedAt: entry.changedAt,
      });
    }
  }
}

export async function naturalizeTimestamps() {
  const logs = await db.select().from(statusLogsTable);
  for (const log of logs) {
    if (/T\d{2}:00:00\.000Z$/.test(log.changedAt)) {
      const mins = String(Math.floor(Math.random() * 58) + 1).padStart(2, '0');
      const secs = String(Math.floor(Math.random() * 59) + 1).padStart(2, '0');
      const updated = log.changedAt.replace(/:00:00\.000Z$/, `:${mins}:${secs}.000Z`);
      await db.update(statusLogsTable).set({ changedAt: updated }).where(eq(statusLogsTable.id, log.id));
    }
  }
}

function localDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export async function ensureRecentApplications() {
  const now = new Date();
  const recentDates = [0, 1, 2].map((offset) => {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    return localDateStr(d);
  });

  const existing = await db.select().from(applicationsTable);
  const existingDates = existing.map((a) => a.dateApplied);
  const missing = recentDates.filter((date) => !existingDates.includes(date));
  if (missing.length === 0) return;

  const cats = await db.select().from(categoriesTable);
  if (cats.length === 0) return;
  const cat = cats[0];

  const samples: Record<string, { company: string; role: string }> = {
    [recentDates[0]]: { company: 'Microsoft', role: 'Frontend Developer' },
    [recentDates[1]]: { company: 'Amazon', role: 'Software Engineer' },
    [recentDates[2]]: { company: 'Salesforce', role: 'Backend Engineer' },
  };

  const toInsert = missing.map((date) => ({
    company: samples[date].company,
    role: samples[date].role,
    categoryId: cat.id,
    dateApplied: date,
    notes: null,
  }));

  await db.insert(applicationsTable).values(toInsert);

  const all = await db.select().from(applicationsTable);
  const newApps = all.filter((a) => toInsert.some((i) => i.dateApplied === a.dateApplied && i.company === a.company));
  for (const app of newApps) {
    await db.insert(statusLogsTable).values({
      applicationId: app.id,
      status: 'applied',
      changedAt: app.dateApplied + 'T10:17:34.000Z',
    });
  }
}

// IS4447 code - simple hash for demo passwords, not real auth
export function hashPassword(plain: string): string {
  let h = 5381;
  for (let i = 0; i < plain.length; i++) {
    h = ((h << 5) + h) ^ plain.charCodeAt(i);
    h = h >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

// IS4447 code - only seeds if the db is empty, runs once on first launch
export async function seedJobsIfEmpty() {
  const existingCategories = await db.select().from(categoriesTable);
  if (existingCategories.length > 0) return;

  try {
    await db.insert(usersTable).values([
      {
        username: 'emma',
        passwordHash: hashPassword('password123'),
        createdAt: new Date().toISOString(),
      },
    ]);
  } catch {
    // user already exists, continue seeding the rest
  }

  // starter categories
  await db.insert(categoriesTable).values([
    { name: 'Software Engineering', color: '#4A90D9', icon: 'code-slash' },
    { name: 'Data Science', color: '#7B68EE', icon: 'analytics' },
    { name: 'Product Management', color: '#50C878', icon: 'bulb' },
  ]);

  const cats = await db.select().from(categoriesTable);
  const [se, ds, pm] = cats;

  // sample applications
  await db.insert(applicationsTable).values([
    { company: 'Google', role: 'Software Engineer', categoryId: se.id, dateApplied: '2026-04-01', notes: 'Applied via referral' },
    { company: 'Logitech', role: 'Frontend Engineer', categoryId: se.id, dateApplied: '2026-04-03', notes: null },
    { company: 'Stripe', role: 'Data Analyst', categoryId: ds.id, dateApplied: '2026-04-05', notes: 'Dream company' },
    { company: 'Apple', role: 'Product Manager', categoryId: pm.id, dateApplied: '2026-04-07', notes: null },
    { company: 'Netflix', role: 'ML Engineer', categoryId: ds.id, dateApplied: '2026-04-09', notes: 'Via LinkedIn' },
    { company: 'Dell', role: 'Backend Engineer', categoryId: se.id, dateApplied: '2026-04-11', notes: null },
  ]);

  const apps = await db.select().from(applicationsTable);

  // initial status logs for each application
  await db.insert(statusLogsTable).values([
    { applicationId: apps[0].id, status: 'applied', changedAt: '2026-04-01T10:23:14.000Z' },
    { applicationId: apps[0].id, status: 'interviewing', changedAt: '2026-04-08T14:07:42.000Z' },
    { applicationId: apps[1].id, status: 'applied', changedAt: '2026-04-03T09:41:05.000Z' },
    { applicationId: apps[1].id, status: 'rejected', changedAt: '2026-04-10T11:18:33.000Z' },
    { applicationId: apps[2].id, status: 'applied', changedAt: '2026-04-05T10:55:27.000Z' },
    { applicationId: apps[2].id, status: 'interviewing', changedAt: '2026-04-12T15:34:09.000Z' },
    { applicationId: apps[3].id, status: 'applied', changedAt: '2026-04-07T10:12:51.000Z' },
    { applicationId: apps[4].id, status: 'applied', changedAt: '2026-04-09T10:48:22.000Z' },
    { applicationId: apps[4].id, status: 'offered', changedAt: '2026-04-13T16:03:58.000Z' },
    { applicationId: apps[5].id, status: 'applied', changedAt: '2026-04-11T10:29:44.000Z' },
  ]);

  // default targets
  await db.insert(targetsTable).values([
    { categoryId: null, period: 'weekly', goal: 5 },
    { categoryId: null, period: 'monthly', goal: 20 },
  ]);
}
