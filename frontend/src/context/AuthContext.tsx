import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { login as apiLogin, register as apiRegister, fetchMe, setAuthToken } from "../api";
import type { UserPublic } from "../types";

type AuthState = {
  user: UserPublic | null;
  token: string | null;
  loading: boolean;
  error: string | null;
};

type AuthActions = {
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshMe: () => Promise<void>;
};

const AuthContext = createContext<(AuthState & AuthActions) | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Aplicar token guardado (si existía) y cargar /auth/me al iniciar
  useEffect(() => {
    setAuthToken(token ?? null);
    const boot = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const me = await fetchMe();
        setUser(me as UserPublic);
      } catch (e) {
        // Si el token no es válido, limpiar
        setAuthToken(null);
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    void boot();
  }, [token]);

  const handleLogin = async (email: string, password: string) => {
    setError(null);
    setLoading(true);
    try {
      const t = await apiLogin(email, password); // guarda el token en setAuthToken()
      setToken(t);
      const me = await fetchMe();
      setUser(me as UserPublic);
    } catch (e: any) {
      setError(e?.response?.data?.detail ?? "No se pudo iniciar sesión");
      setUser(null);
      setToken(null);
      setAuthToken(null);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (username: string, email: string, password: string) => {
    setError(null);
    setLoading(true);
    try {
      await apiRegister(username, email, password);
      // opcional: auto-login tras registro
      const t = await apiLogin(email, password);
      setToken(t);
      const me = await fetchMe();
      setUser(me as UserPublic);
    } catch (e: any) {
      setError(e?.response?.data?.detail ?? "No se pudo registrar");
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setAuthToken(null);
  };

  const refreshMe = async () => {
    if (!token) return;
    try {
      const me = await fetchMe();
      setUser(me as UserPublic);
    } catch {
      // si falla, cerrar sesión para no dejar estado inconsistente
      logout();
    }
  };

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      error,
      login: handleLogin,
      register: handleRegister,
      logout,
      refreshMe,
    }),
    [user, token, loading, error]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
};
