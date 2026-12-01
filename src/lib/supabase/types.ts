import type { Database } from './database.types';

/** Convenience aliases for the row/insert/update shapes of each table. */
type Tables = Database['public']['Tables'];

export type Profile = Tables['profiles']['Row'];
export type Debt = Tables['debts']['Row'];
export type Payment = Tables['payments']['Row'];
export type CheerSquadMember = Tables['cheer_squad_members']['Row'];
export type Cheer = Tables['cheers']['Row'];
export type Comparison = Tables['comparisons']['Row'];
export type Skip = Tables['skips']['Row'];

export type DebtInsert = Tables['debts']['Insert'];
export type PaymentInsert = Tables['payments']['Insert'];
export type ComparisonInsert = Tables['comparisons']['Insert'];

export type DebtStrategy = Database['public']['Enums']['debt_strategy'];
export type CheerMemberStatus =
  Database['public']['Enums']['cheer_member_status'];
