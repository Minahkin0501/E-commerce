import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  updateProfile,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { auth } from '../firebase';
import { api } from '../api';
import { sendVerification } from '../verifyEmail';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

/** Turns Firebase error codes into messages a shopper can understand. */
export function friendlyAuthError(err) {
  const map = {
    'auth/invalid-credential': 'Wrong email or password.',
    'auth/wrong-password': 'Wrong email or password.',
    'auth/user-not-found': 'No account found with that email.',
    'auth/email-already-in-use': 'An account with this email already exists. Try signing in.',
    'auth/weak-password': 'Please choose a stronger password (at least 8 characters).',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/popup-closed-by-user': 'Sign-in was cancelled.',
    'auth/network-request-failed': 'Network error. Check your connection.',
  };
  return map[err?.code] || err?.message || 'Something went wrong.';
}

export function AuthProvider({ children }) {
  const [fbUser, setFbUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const [profileError, setProfileError] = useState('');

  const loadProfile = useCallback(async () => {
    try {
      setProfile(await api.get('/auth/me'));
      setProfileError('');
    } catch (err) {
      console.error('Could not load profile:', err);
      setProfile(null);
      setProfileError(err.message);
    }
  }, []);

  useEffect(
    () =>
      onAuthStateChanged(auth, async (user) => {
        setFbUser(user);
        if (user) await loadProfile();
        else setProfile(null);
        setLoading(false);
      }),
    [loadProfile]
  );

  const login = (email, password) => signInWithEmailAndPassword(auth, email, password);

  const register = async (name, email, password) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    await cred.user.getIdToken(true); // refresh so the token carries the display name
    await loadProfile();
    sendVerification(cred.user).catch(() => {});
    return cred;
  };

  const google = () => signInWithPopup(auth, new GoogleAuthProvider());
  const resetPassword = (email) => sendPasswordResetEmail(auth, email);
  const logout = () => signOut(auth);

  const value = {
    fbUser,
    profile,
    profileError,
    loading,
    isAdmin: profile?.role === 'admin',
    login,
    register,
    google,
    resetPassword,
    logout,
    refreshProfile: loadProfile,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
