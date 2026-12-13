import { chargeSuccessfulGeneration } from '../../../../services/generationBillingService.js';

export async function chargeCreditsForRequest(req: any, amount: any, reason: any, outcome: Record<string, any> = {
  success: true,
  kind: 'operation',
  output: true,
  status: 'completed',
}, operationId: any = null) {
  const creditsCharged = Number(amount) || 0;

  if (req.user?.plan === 'admin') {
    return { creditsCharged: 0, remainingCredits: -1 };
  }

  const userId = req.user?.id || req.user?.userId;
  if (!userId) {
    const error: any = new Error('Unauthorized');
    error.status = 401;
    throw error;
  }

  const deduction = await chargeSuccessfulGeneration({
    req,
    userId,
    amount: creditsCharged,
    reason,
    operationId,
    outcome,
  });
  if (!deduction.success) {
    const error: any = new Error(deduction.error || 'Insufficient credits');
    error.status = 402;
    error.creditsNeeded = creditsCharged;
    throw error;
  }

  return {
    creditsCharged: deduction.creditsCharged,
    remainingCredits: deduction.remainingCredits,
    billingStatus: deduction.charged ? 'charged_on_success' : 'not_charged',
  };
}
