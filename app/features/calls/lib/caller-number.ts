import { isApiError } from '@/lib/api-client';
import { phoneNumbersApi } from '@/features/phone-numbers/api';

/**
 * Resolve the connected (Vapi) phone number id used as the caller for
 * outbound calls, with a user-facing message when none is connected.
 */
export async function getCallerPhoneNumberId(): Promise<string> {
  try {
    const phoneNumber = await phoneNumbersApi.get();
    return phoneNumber.id;
  } catch (error) {
    if (isApiError(error) && error.status === 404) {
      throw new Error('Please connect a phone number in settings before making calls.');
    }
    throw new Error('Failed to fetch your connected phone number.');
  }
}
