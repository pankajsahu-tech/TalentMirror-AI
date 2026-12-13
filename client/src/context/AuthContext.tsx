import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  acceptInviteApi,
  fetchCurrentUserApi,
  loginApi,
  logoutApi,
  registerOrganizationApi,
} from '../services/api';
import { Employee, Organization, User } from '../types';

interface AuthContextValue {
  user: User | null;
  organization: Organization | null;
  employee: Employee | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  registerOrganization: (payload: {
    organizationName: string;
    industry?: string;
    fullName: string;
    email: string;
    password: string;
  }) => Promise<User>;
  acceptInvite: (payload: { token: string; password: string; fullName?: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetchCurrentUserApi();
      setUser(res.user);
      setOrganization(res.organization);
      setEmployee(res.employee);
    } catch {
      setUser(null);
      setOrganization(null);
      setEmployee(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const res = await loginApi({ email, password });
    setUser(res.user);
    setOrganization(res.organization);
    await refreshAuth();
    return res.user;
  }, [refreshAuth]);

  const registerOrganization = useCallback(
    async (payload: {
      organizationName: string;
      industry?: string;
      fullName: string;
      email: string;
      password: string;
    }): Promise<User> => {
      const res = await registerOrganizationApi(payload);
      setUser(res.user);
      setOrganization(res.organization);
      setEmployee(null);
      return res.user;
    },
    []
  );

  const acceptInvite = useCallback(
    async (payload: { token: string; password: string; fullName?: string }): Promise<User> => {
      const res = await acceptInviteApi(payload);
      setUser(res.user);
      setOrganization(res.organization);
      await refreshAuth();
      return res.user;
    },
    [refreshAuth]
  );

  const logout = useCallback(async () => {
    await logoutApi();
    setUser(null);
    setOrganization(null);
    setEmployee(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        organization,
        employee,
        loading,
        login,
        registerOrganization,
        acceptInvite,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
