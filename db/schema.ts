// IS4447 code - table definitions for the sqlite database
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// users table
export const usersTable = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: text('created_at').notNull(),
});

// categories table
export const categoriesTable = sqliteTable('categories', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  color: text('color').notNull(),
  icon: text('icon').notNull(),
});

// job applications table
export const applicationsTable = sqliteTable('applications', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  company: text('company').notNull(),
  role: text('role').notNull(),
  categoryId: integer('category_id').notNull(),
  dateApplied: text('date_applied').notNull(),
  notes: text('notes'),
});

// tracks status changes over time for each application
export const statusLogsTable = sqliteTable('status_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  applicationId: integer('application_id').notNull(),
  status: text('status').notNull(),
  changedAt: text('changed_at').notNull(),
});

// weekly/monthly application targets set by the user
export const targetsTable = sqliteTable('targets', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  categoryId: integer('category_id'),
  period: text('period').notNull(),
  goal: integer('goal').notNull(),
});
