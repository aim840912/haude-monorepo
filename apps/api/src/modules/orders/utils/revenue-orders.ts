import type { Prisma } from '@prisma/client';

/**
 * Orders that count as revenue. Dashboard and sales reports must all use this,
 * or their totals disagree. Orders awaiting payment count: payment is confirmed
 * by phone, and unpaid ones are cancelled when they expire.
 */
export const REVENUE_ORDERS = {
  status: { notIn: ['cancelled', 'refunded'] },
} satisfies Prisma.OrderWhereInput;
