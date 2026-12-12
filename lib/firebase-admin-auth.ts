import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from '../firebase-applet-config.json';

const BOOTSTRAPPED_ADMIN_EMAIL = 'sadeenservice@gmail.com';

function getAdminAuth() {
  const adminApp = getApps().length
    ? getApp()
    : initializeApp({ projectId: firebaseConfig.projectId });
  return getAuth(adminApp);
}

function getAllowedAdminEmails(): Set<string> {
  const set = new Set<string>([BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()]);
  const envList = process.env.ADMIN_EMAILS;
  if (envList) {
    for (const raw of envList.split(',')) {
      const cleaned = raw.trim().toLowerCase();
      if (cleaned) set.add(cleaned);
    }
  }
  return set;
}

export async function verifyAdminRequest(
  request: Request
): Promise<
  | { ok: true; user: DecodedIdToken; idToken: string }
  | { ok: false; status: number; error: string }
> {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Unauthorized: Missing token.' };
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return { ok: false, status: 401, error: 'Unauthorized: Empty token.' };
  }

  try {
    const decoded = await getAdminAuth().verifyIdToken(token);
    const email = (decoded.email ?? '').toLowerCase();

    if (!decoded.email_verified || !email) {
      return {
        ok: false,
        status: 403,
        error: 'Forbidden: Verified email required.',
      };
    }

    if (!getAllowedAdminEmails().has(email)) {
      return {
        ok: false,
        status: 403,
        error: 'Forbidden: Admin access required.',
      };
    }

    return { ok: true, user: decoded, idToken: token };
  } catch {
    return { ok: false, status: 401, error: 'Unauthorized: Invalid token.' };
  }
}
