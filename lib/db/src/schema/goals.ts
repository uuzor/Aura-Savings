import { pgTable, text, numeric, integer, timestamp, index } from 'drizzle-orm/pg-core';
import { createInsertSchema } from 'drizzle-zod';
import { z } from 'zod/v4';

export const goalsTable = pgTable(
  'goals',
  {
    id: text('id').primaryKey(),
    walletAddress: text('wallet_address').notNull(),
    name: text('name').notNull(),
    emoji: text('emoji').notNull().default('🎯'),
    type: text('type').notNull().$type<'safelock' | 'target'>(),
    vaultId: text('vault_id').notNull().default(''),
    vaultAddress: text('vault_address').notNull().default(''),
    vaultSymbol: text('vault_symbol').notNull().default(''),
    targetAmount: numeric('target_amount').notNull().default('0'),
    currentAmount: numeric('current_amount').notNull().default('0'),
    depositedShares: numeric('deposited_shares').notNull().default('0'),
    currency: text('currency').notNull().default('USDC'),
    lockDays: integer('lock_days').notNull().default(0),
    projectedApy: numeric('projected_apy').notNull().default('0'),
    status: text('status').notNull().default('active').$type<'active' | 'completed' | 'withdrawn'>(),
    txHashes: text('tx_hashes').array().notNull().default([]),
    startDate: timestamp('start_date', { withTimezone: true }).notNull().defaultNow(),
    endDate: timestamp('end_date', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('goals_wallet_address_idx').on(t.walletAddress),
    index('goals_status_idx').on(t.status),
  ]
);

export const insertGoalSchema = createInsertSchema(goalsTable);
export type InsertGoal = z.infer<typeof insertGoalSchema>;
export type Goal = typeof goalsTable.$inferSelect;
