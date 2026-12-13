export interface CreditUpdateResponse {
  data?: {
    creditsCharged?: number;
    remainingCredits?: number;
    [key: string]: unknown;
  };
  creditsCharged?: number;
  remainingCredits?: number;
  [key: string]: unknown;
}

/**
 * Updates local credit state after an AI action response.
 * Dispatches credits:changed so React Query-backed credit panels refresh.
 *
 * @param response - API response containing creditsCharged and remainingCredits.
 * @returns true when a credit update was detected.
 */
export function updateCreditsFromResponse(response: CreditUpdateResponse | null | undefined): boolean {
  const payload = response?.data || response;
  const hasCreditUpdate =
    payload &&
    Object.prototype.hasOwnProperty.call(payload, 'creditsCharged') &&
    Object.prototype.hasOwnProperty.call(payload, 'remainingCredits');

  if (!hasCreditUpdate) return false;

  const remainingCredits = Number(payload.remainingCredits);

  if (Number.isFinite(remainingCredits) && remainingCredits >= 0) {
    try {
      const rawUser = localStorage.getItem('user');
      if (rawUser) {
        const user = JSON.parse(rawUser);
        localStorage.setItem('user', JSON.stringify({ ...user, credits: remainingCredits }));
      }
    } catch {
      // Query invalidation below is the source of truth if local storage is stale.
    }
  }

  window.dispatchEvent(new CustomEvent('credits:changed', {
    detail: {
      creditsCharged: payload.creditsCharged,
      remainingCredits: payload.remainingCredits,
    },
  }));

  return true;
}