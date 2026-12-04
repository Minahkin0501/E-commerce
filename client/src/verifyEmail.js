import { sendEmailVerification } from 'firebase/auth';
import { api } from './api';

/** Sends our branded verification email, or Firebase's plain one if the server can't. */
export async function sendVerification(user) {
  try {
    await api.post('/auth/send-verification');
  } catch (err) {
    if (err.status === 429) throw err; // asked too often: don't get around the limit
    console.warn('Branded verification email unavailable:', err.message);
    await sendEmailVerification(user);
  }
}
