import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import axios from 'axios';
import { authApi, TOKEN_KEY, UNAUTHORIZED_EVENT } from '../services/api';
import { clearPrivateCache } from '../utils/monitoring';
import type { CurrentUser, LoginResponse } from '../services/types';

/** Кирүүнүн жыйынтыгы: кирди же 2FA коду керек. */
export type LoginOutcome = { user: CurrentUser } | { mfaToken: string };

interface AuthContextValue {
  user: CurrentUser | null;
  loading: boolean;
  login: (login: string, password: string) => Promise<LoginOutcome>;
  loginWithGoogle: (credential: string) => Promise<LoginOutcome>;
  verifyMfa: (mfaToken: string, code: string) => Promise<CurrentUser>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const refresh = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      setUser(await authApi.me());
    } catch (err) {
      // Интернет жок болсо токенди өчүрбөйбүз — байланыш калыбына келгенде кайра кирет.
      if (!axios.isAxiosError(err) || err.response) localStorage.removeItem(TOKEN_KEY);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const onUnauthorized = () => setUser(null);
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [refresh]);

  const accept = useCallback((res: LoginResponse): LoginOutcome => {
    if ('mfaRequired' in res) return { mfaToken: res.mfaToken };
    localStorage.setItem(TOKEN_KEY, res.token);
    setUser(res.user);
    return { user: res.user };
  }, []);

  const login = useCallback(
    async (username: string, password: string) => accept(await authApi.login(username, password)),
    [accept],
  );

  const loginWithGoogle = useCallback(async (credential: string) => accept(await authApi.google(credential)), [accept]);

  const verifyMfa = useCallback(async (mfaToken: string, code: string) => {
    const { token, user } = await authApi.verifyMfa(mfaToken, code);
    localStorage.setItem(TOKEN_KEY, token);
    setUser(user);
    return user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    clearPrivateCache();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, loginWithGoogle, verifyMfa, logout, refresh }),
    [user, loading, login, loginWithGoogle, verifyMfa, logout, refresh],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
