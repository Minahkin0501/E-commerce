import User from '../models/User.js';
import { getAuth } from '../config/firebase.js';

function adminEmails() {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Verifies the Firebase ID token sent as "Authorization: Bearer <token>",
 * finds (or creates) the matching MongoDB user and attaches it to req.user.
 */
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Please sign in to continue.' });

  try {
    const decoded = await getAuth().verifyIdToken(token);
    const email = (decoded.email || '').toLowerCase();
    // Only promote to admin when Firebase has verified the email address.
    const shouldBeAdmin = decoded.email_verified && adminEmails().includes(email);

    let user = await User.findOne({ uid: decoded.uid });
    if (!user) {
      user = await User.create({
        uid: decoded.uid,
        email,
        name: decoded.name || '',
        role: shouldBeAdmin ? 'admin' : 'customer',
      });
    } else if (shouldBeAdmin && user.role !== 'admin') {
      user.role = 'admin';
      await user.save();
    } else if (!shouldBeAdmin && user.role === 'admin') {
      // removed from ADMIN_EMAILS (or email no longer verified): take admin access away
      user.role = 'customer';
      await user.save();
    }
    req.user = user;
    req.token = token;
    req.emailVerified = !!decoded.email_verified;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
  }
}

/** Admin routes also check that the session hasn't been revoked (e.g. after a password reset). */
export async function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admins only.' });
  try {
    await getAuth().verifyIdToken(req.token, true);
    next();
  } catch {
    return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
  }
}

/** Customers must confirm their email address before placing an order. */
export function requireVerifiedEmail(req, res, next) {
  if (!req.emailVerified) {
    return res.status(403).json({ message: 'Please verify your email address before placing an order. Check your inbox for the verification link.' });
  }
  next();
}
