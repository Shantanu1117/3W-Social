import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TOKEN_STORAGE_KEY, registerUnauthorizedHandler } from '../services/api';
import { fetchHealthRequest, fetchMeRequest, loginRequest, signupRequest } from '../services/authService';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const { showToast } = useToast();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [initializing, setInitializing] = useState(true);
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_STORAGE_KEY)) return null;
    try {
      const data = await fetchMeRequest();
      setUser(data.user);
      return data.user;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      if (localStorage.getItem(TOKEN_STORAGE_KEY)) {
        clearSession();
        showToast('Your session expired. Please sign in again.', 'error');
      }
    });
    return () => registerUnauthorizedHandler(null);
  }, [clearSession, showToast]);

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);

      const healthPromise = fetchHealthRequest()
        .then((health) => {
          if (active && typeof health.cloudinaryConfigured === 'boolean') {
            setCloudinaryConfigured(health.cloudinaryConfigured);
          }
        })
        .catch(() => {
          if (active) setCloudinaryConfigured(false);
        });

      const mePromise = storedToken
        ? fetchMeRequest()
            .then((data) => {
              if (active) {
                setUser(data.user);
                setToken(storedToken);
              }
            })
            .catch(() => {
              if (active) clearSession();
            })
        : Promise.resolve();

      await Promise.all([healthPromise, mePromise]);
      if (active) setInitializing(false);
    };

    bootstrap();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const signup = useCallback(async (credentials) => {
    const data = await signupRequest(credentials);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await loginRequest(credentials);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    showToast('You have been signed out.', 'info');
  }, [clearSession, showToast]);

  const patchUser = useCallback((partial) => {
    setUser((prev) => (prev ? { ...prev, ...partial } : prev));
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      initializing,
      cloudinaryConfigured,
      signup,
      login,
      logout,
      refreshUser,
      patchUser,
      setUser
    }),
    [user, token, initializing, cloudinaryConfigured, signup, login, logout, refreshUser, patchUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
