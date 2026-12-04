import { getAuth } from '../config/firebase.js';
import { mailConfigured, sendVerificationEmail } from '../services/email.js';
import { HttpError } from '../middleware/error.js';

// POST /api/auth/send-verification
// The address always comes from the signed-in account, never from the request.
export async function sendVerification(req, res) {
  if (req.emailVerified) return res.json({ alreadyVerified: true });
  // the website falls back to Firebase's own email when this isn't available
  if (!mailConfigured()) throw new HttpError(503, 'Branded email is not set up.');

  const account = await getAuth().getUser(req.user.uid);
  const site = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
  const link = await getAuth().generateEmailVerificationLink(account.email, { url: `${site}/login` });
  await sendVerificationEmail({ to: account.email, name: account.displayName, link, site });
  res.json({ sent: true });
}
