import { getCurrentIdToken } from '../firebase/firebaseAuth';

const RESERVATIONS_API_URL = (
  process.env.EXPO_PUBLIC_RESERVATIONS_API_URL ||
  'https://reservations.highlandsmusicfestival.ca'
).replace(/\/$/, '');

// Requests about the signed-in user carry their Firebase ID token, which the reservations API checks
// to identify them. Record IDs sent by the app are never trusted on their own.
export async function getAuthorizationHeaders(): Promise<Record<string, string>> {
  const idToken = await getCurrentIdToken();
  return idToken ? { Authorization: `Bearer ${idToken}` } : {};
}

export async function getUserByRecordId(recordId: string) {
  try {
    const { record } = await fetch(
      `${RESERVATIONS_API_URL}/api/airtable/get-user-by-record-id`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(await getAuthorizationHeaders()),
        },
        body: JSON.stringify({
          tableId: 'Ticket Purchases',
          recordId,
        }),
      },
    ).then(res => res.json());
    return record || null;
  } catch (error) {
    console.log('error', error);
    return null;
  }
}

// Account creation step 1: the reservations API compares the temporary password from the ticket email.
// The app never receives the ticket's password. Returns the matching ticket's ID and email, or an
// errorCode (USER_NOT_FOUND or PASSWORD_DOES_NOT_MATCH).
export async function verifyTemporaryPassword({
  email,
  temporaryPassword,
}: {
  email: string;
  temporaryPassword: string;
}): Promise<{
  user?: { id: string; emailAddress: string };
  errorCode?: string;
}> {
  try {
    const response = await fetch(
      `${RESERVATIONS_API_URL}/api/auth/verify-temporary-password`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, temporaryPassword }),
      },
    );
    const result = await response.json().catch(() => ({}));
    if (response.ok) return { user: result.user };
    return { errorCode: result.code || 'UNKNOWN' };
  } catch (error) {
    console.log('error', error);
    return { errorCode: 'UNKNOWN' };
  }
}

// Link the signed-in Firebase account to its ticket and return the ticket. A ticket that is not linked
// yet needs the temporary password from the ticket email, or a verified email address.
// errorCode is EMAIL_VERIFICATION_REQUIRED, NO_TICKET, or UNKNOWN when linking fails.
export async function linkTicketToAccount({
  temporaryPassword,
}: { temporaryPassword?: string } = {}): Promise<{
  user?: any;
  errorCode?: string;
  message?: string;
}> {
  try {
    const idToken = await getCurrentIdToken();
    if (!idToken) return { errorCode: 'UNKNOWN' };
    const response = await fetch(
      `${RESERVATIONS_API_URL}/api/airtable/add-firebase-uid`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken, temporaryPassword }),
      },
    );
    const result = await response.json().catch(() => ({}));
    if (response.ok) return { user: result.user };
    if (result.code === 'EMAIL_VERIFICATION_REQUIRED') {
      return { errorCode: result.code, message: result.message };
    }
    if (response.status === 422) return { errorCode: 'NO_TICKET' };
    return { errorCode: 'UNKNOWN', message: result.message };
  } catch (error) {
    console.log('error', error);
    return { errorCode: 'UNKNOWN' };
  }
}

// Unlink the signed-in user's own ticket from their account. Must run before the Firebase account is
// deleted, because the request is authorized with that account's ID token.
export async function removeFirebaseUid({ attendeeId }: { attendeeId: string }) {
  try {
    await fetch(`${RESERVATIONS_API_URL}/api/airtable/remove-firebase-uid`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(await getAuthorizationHeaders()),
      },
      body: JSON.stringify({ recordId: attendeeId }),
    }).then(res => res.json());
  } catch (error) {
    console.log('error', error);
  }
}

export async function sendTemporaryPasswordEmail(emailAddress: string) {
  try {
    await fetch(
      `https://highlandsmusicfestival.ca/api/email-templates/send-cabin-reservation-email?emailAddress=${encodeURIComponent(emailAddress)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailAddress }),
      },
    ).then(res => res.json());
  } catch (error) {
    console.log('error', error);
  }
}
