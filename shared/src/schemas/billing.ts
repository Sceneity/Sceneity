import { z } from 'zod';

export const CreditBalanceSchema = z.object({
  credits: z.number(),
  plan: z.string(),
  updatedAt: z.string().optional(),
});
export type CreditBalance = z.infer<typeof CreditBalanceSchema>;

export const BillingProviderSchema = z.enum(['stripe', 'razorpay', 'paypal']);
export type BillingProvider = z.infer<typeof BillingProviderSchema>;
