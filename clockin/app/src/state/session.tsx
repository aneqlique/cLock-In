import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { api, type RegisterInput, type UserUpdate } from '@/api';
import { setToken, setUnauthorizedHandler } from '@/api/client';
import { cancelReminders } from '@/lib/notifications';
import type { User } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { clearWidgets } from '@/widgets/update';
import { TOKEN_KEY, USER_KEY } from './storage';

type Session = {
  /** True until the saved session has been read. */
  loading: boolean;
  user: User | null;
  signIn: (username: string, password: string) => Promise<void>;
  /** Creates the account and logs straight in. */
  register: (input: RegisterInput) => Promise<void>;
  signOut: () => Promise<void>;
  /** Saves to the account. Shows the change right away and undoes it if saving fails. */
  updateUser: (updates: UserUpdate) => Promise<void>;
  refreshUser: () => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

function isExpired(token: string): boolean {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).exp * 1000 < Date.now() + 60000;
  } catch {
    return true;
  }
}

export function SessionProvider({ children }: PropsWithChildren) {
  const queries = useQueryClient();
  const { setMode } = useTheme();
  const [loading, setLoading] = useState(true);
  const [user, setUserState] = useState<User | null>(null);
  const userRef = useRef<User | null>(null);

  const setUser = useCallback((next: User | null) => {
    userRef.current = next;
    setUserState(next);
    (next ? AsyncStorage.setItem(USER_KEY, JSON.stringify(next)) : AsyncStorage.removeItem(USER_KEY)).catch(() => {});
  }, []);

  const signOut = useCallback(async () => {
    setToken(null);
    setUser(null);
    queries.clear();
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
    clearWidgets();
    await cancelReminders();
  }, [queries, setUser]);

  const refreshUser = useCallback(async () => {
    const id = userRef.current?._id;
    const me = await api.me();
    if (userRef.current?._id === id) setUser(me);
  }, [setUser]);

  useEffect(() => {
    setUnauthorizedHandler(() => void signOut());
    (async () => {
      try {
        const [token, saved] = await Promise.all([SecureStore.getItemAsync(TOKEN_KEY), AsyncStorage.getItem(USER_KEY)]);
        if (token && saved && !isExpired(token)) {
          setToken(token);
          setUser(JSON.parse(saved));
          refreshUser().catch(() => {}); // pick up changes made on another device
        } else {
          clearWidgets();
        }
      } catch {
        // Treat unreadable storage as signed out.
      } finally {
        setLoading(false);
      }
    })();
  }, [refreshUser, setUser, signOut]);

  const signIn = useCallback(
    async (username: string, password: string) => {
      const { token } = await api.login(username, password);
      setToken(token);
      try {
        const me = await api.me();
        await SecureStore.setItemAsync(TOKEN_KEY, token);
        queries.clear();
        setMode(me.theme);
        setUser(me);
      } catch (e) {
        setToken(null);
        throw e;
      }
    },
    [queries, setMode, setUser]
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      await api.register(input);
      await signIn(input.username, input.password);
    },
    [signIn]
  );

  const updateUser = useCallback(
    async (updates: UserUpdate) => {
      const before = userRef.current;
      if (!before) return;
      setUser({ ...before, ...updates });
      try {
        const saved = await api.updateUser(before._id, updates);
        if (userRef.current?._id === saved._id) setUser(saved);
      } catch (e) {
        if (userRef.current?._id === before._id) setUser(before);
        throw e;
      }
      // Posts show the author's name and photo, and privacy changes what's visible.
      if ('username' in updates || 'profilePicture' in updates || 'isPrivate' in updates) {
        queries.invalidateQueries({ queryKey: ['posts'] });
        queries.invalidateQueries({ queryKey: ['people'] });
      }
    },
    [queries, setUser]
  );

  const value = useMemo(
    () => ({ loading, user, signIn, register, signOut, updateUser, refreshUser }),
    [loading, user, signIn, register, signOut, updateUser, refreshUser]
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession needs SessionProvider');
  return session;
}

/** The logged-in user. Only for screens behind login. */
export function useUser(): User {
  const { user } = useSession();
  const last = useRef(user);
  if (user) last.current = user; // screens stay mounted for a moment while logging out
  if (!last.current) throw new Error('useUser needs a logged-in user');
  return last.current;
}

export const useUse24h = () => useSession().user?.timeFormat === '24h';
