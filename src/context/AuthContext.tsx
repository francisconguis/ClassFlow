import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { User } from '../types/classroom';
import { CURRENT_USER } from '../data/seedData';
import { AVATAR_COLORS } from '../theme/classroomTheme';
import {
  auth,
  GOOGLE_OAUTH_CONFIG,
  isFirebaseConfigured,
  isGoogleOAuthConfigured,
} from '../config/firebase';

WebBrowser.maybeCompleteAuthSession();

const AUTH_MODE_KEY = '@classroom_auth_mode_v1';

export type AuthMode = 'google' | 'demo' | null;

interface AuthContextValue {
  user: User | null;
  authMode: AuthMode;
  loading: boolean;
  authError: string | null;
  googleReady: boolean;
  isCloudEnabled: boolean;
  signInWithGoogle: () => Promise<void>;
  continueInDemoMode: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: GOOGLE_OAUTH_CONFIG.webClientId || 'unconfigured',
    androidClientId: GOOGLE_OAUTH_CONFIG.androidClientId || undefined,
    iosClientId: GOOGLE_OAUTH_CONFIG.iosClientId || undefined,
  });

  // Restore saved demo session or subscribe to Firebase Auth state
  useEffect(() => {
    let unsub: (() => void) | undefined;

    (async () => {
      try {
        const savedMode = await AsyncStorage.getItem(AUTH_MODE_KEY);
        if (savedMode === 'demo') {
          setUser(CURRENT_USER);
          setAuthMode('demo');
          setLoading(false);
          return;
        }
      } catch {
        // ignore
      }

      if (auth && isFirebaseConfigured) {
        unsub = onAuthStateChanged(auth, (fbUser) => {
          if (fbUser) {
            const name = fbUser.displayName || fbUser.email?.split('@')[0] || 'Student';
            const email = fbUser.email || '';
            setUser({
              id: fbUser.uid,
              name,
              email,
              avatarColor: pickAvatarColor(fbUser.uid),
              roleLabel: 'Google Account',
            });
            setAuthMode('google');
          } else {
            setUser(null);
            setAuthMode(null);
          }
          setLoading(false);
        });
      } else {
        setLoading(false);
      }
    })();

    return () => {
      if (unsub) unsub();
    };
  }, []);

  // Handle Google OAuth redirect response
  useEffect(() => {
    if (response?.type === 'success' && auth) {
      const { id_token } = response.params;
      if (id_token) {
        const credential = GoogleAuthProvider.credential(id_token);
        signInWithCredential(auth, credential)
          .then(() => {
            AsyncStorage.setItem(AUTH_MODE_KEY, 'google').catch(() => {});
            setAuthError(null);
          })
          .catch((err) => {
            setAuthError(err?.message || 'Google sign-in failed.');
          });
      }
    } else if (response?.type === 'error') {
      setAuthError('Google sign-in was cancelled or failed.');
    }
  }, [response]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    if (!isGoogleOAuthConfigured) {
      setAuthError(
        'Firebase & Google OAuth keys are not set in .env yet. See SETUP_STANDALONE_AND_FIREBASE.md, or tap "Continue in Demo Mode".'
      );
      return;
    }
    try {
      await promptAsync();
    } catch (e) {
      setAuthError('Could not launch Google Sign-In.');
    }
  }, [promptAsync]);

  const continueInDemoMode = useCallback(async () => {
    setAuthError(null);
    await AsyncStorage.setItem(AUTH_MODE_KEY, 'demo');
    setUser(CURRENT_USER);
    setAuthMode('demo');
  }, []);

  const signOut = useCallback(async () => {
    await AsyncStorage.removeItem(AUTH_MODE_KEY);
    if (auth && authMode === 'google') {
      try {
        await firebaseSignOut(auth);
      } catch {
        // ignore
      }
    }
    setUser(null);
    setAuthMode(null);
  }, [authMode]);

  return (
    <AuthContext.Provider
      value={{
        user,
        authMode,
        loading,
        authError,
        googleReady: Boolean(request) && isGoogleOAuthConfigured,
        isCloudEnabled: isFirebaseConfigured && authMode === 'google',
        signInWithGoogle,
        continueInDemoMode,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
