import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, bindAccessToken } from '../api/client';
import type { SessionUser } from '../api/types';

const KEY = 'savora.session.v1';

type Session = {
  user: SessionUser;
  accessToken: string;
  refreshToken: string | null;
};

type AuthContextValue = {
  ready: boolean;
  user: SessionUser | null;
  favoriteIds: string[];
  login: (email: string, password: string) => Promise<void>;
  signup: (input: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    password: string;
    confirmPassword: string;
  }) => Promise<string | null>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  toggleFavorite: (menuItemId: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const tokenRef = useRef<string | null>(null);
  tokenRef.current = session?.accessToken ?? tokenRef.current;
  bindAccessToken(() => tokenRef.current);

  const persist = useCallback(async (next: Session | null) => {
    tokenRef.current = next?.accessToken ?? null;
    setSession(next);
    if (next) {
      await AsyncStorage.setItem(KEY, JSON.stringify(next));
    } else {
      await AsyncStorage.removeItem(KEY);
      setFavoriteIds([]);
    }
  }, []);

  const loadFavorites = useCallback(async () => {
    try {
      const data = await api<{ favoriteIds: string[] }>(
        '/customer?resource=favorites',
      );
      setFavoriteIds(data.favoriteIds ?? []);
    } catch {
      setFavoriteIds([]);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (!raw) {
          return;
        }
        const saved = JSON.parse(raw) as Session;
        if (!saved.accessToken) {
          return;
        }
        tokenRef.current = saved.accessToken;
        const me = await api<{ user: SessionUser }>('/auth/me');
        if (!alive) {
          return;
        }
        const next = { ...saved, user: me.user };
        await persist(next);
        await loadFavorites();
      } catch {
        tokenRef.current = null;
        await AsyncStorage.removeItem(KEY);
      } finally {
        if (alive) {
          setReady(true);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [loadFavorites, persist]);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await api<{
        user: SessionUser;
        accessToken: string | null;
        refreshToken: string | null;
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (!data.accessToken) {
        throw new Error('Sign-in did not return a session');
      }
      await persist({
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });
      await loadFavorites();
    },
    [loadFavorites, persist],
  );

  const signup = useCallback(
    async (input: {
      firstName: string;
      lastName: string;
      email: string;
      phone?: string;
      password: string;
      confirmPassword: string;
    }) => {
      const data = await api<{
        user: SessionUser;
        accessToken: string | null;
        message?: string;
      }>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      if (data.accessToken && data.user) {
        await persist({
          user: data.user,
          accessToken: data.accessToken,
          refreshToken: null,
        });
        return null;
      }
      return data.message ?? 'Check your email to verify your account';
    },
    [persist],
  );

  const logout = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {
      // Local sign-out still clears the saved session.
    }
    await persist(null);
  }, [persist]);

  const refreshUser = useCallback(async () => {
    if (!tokenRef.current) {
      return;
    }
    const me = await api<{ user: SessionUser }>('/auth/me');
    setSession(current => {
      if (!current) {
        return current;
      }
      const next = { ...current, user: me.user };
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
  }, []);

  const toggleFavorite = useCallback(async (menuItemId: string) => {
    const data = await api<{ favoriteIds: string[] }>('/customer', {
      method: 'POST',
      body: JSON.stringify({ action: 'favorite', menuItemId }),
    });
    setFavoriteIds(data.favoriteIds ?? []);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      user: session?.user ?? null,
      favoriteIds,
      login,
      signup,
      logout,
      refreshUser,
      toggleFavorite,
    }),
    [
      ready,
      session,
      favoriteIds,
      login,
      signup,
      logout,
      refreshUser,
      toggleFavorite,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return value;
}
