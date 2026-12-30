import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiFetch, getToken, setToken } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch('/auth/me');
      setUser(data.user);
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email, password) => {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  const toggleWishlist = async (destinationId) => {
    if (!user) {
      return { requiresAuth: true };
    }
    const data = await apiFetch(`/auth/wishlist/${destinationId}`, { method: 'POST' });
    setUser((prev) => (prev ? { ...prev, wishlist: data.wishlist } : prev));
    return data;
  };

  const isInWishlist = (destinationId) => {
    if (!user || !Array.isArray(user.wishlist)) return false;
    return user.wishlist.some((item) => {
      const id = typeof item === 'string' ? item : item?._id;
      return String(id) === String(destinationId);
    });
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refreshUser, toggleWishlist, isInWishlist }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
