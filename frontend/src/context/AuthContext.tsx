"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { api, isDemoModeActive, resetDemoStore } from "@/lib/api";
import { AuthResponse, UserProfile } from "@/types";

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  isLoading: boolean;
  isDemoMode: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginDemo: (role: "user" | "admin") => Promise<void>;
  register: (firstName: string, lastName: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem("accessToken");
    setIsDemoMode(isDemoModeActive());
    if (savedToken) {
      setToken(savedToken);
      fetchProfile();
    } else {
      setIsLoading(false);
    }
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await api.get<UserProfile>("/users/me");
      setUser(res.data);
      setIsDemoMode(isDemoModeActive());
    } catch {
      logout();
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    localStorage.removeItem("demoMode");
    const res = await api.post<AuthResponse>("/auth/login", { email, password });
    localStorage.setItem("accessToken", res.data.accessToken);
    localStorage.setItem("refreshToken", res.data.refreshToken);
    setToken(res.data.accessToken);
    await fetchProfile();
  };

  const loginDemo = async (role: "user" | "admin") => {
    resetDemoStore(role);
    setIsDemoMode(true);
    setToken(`demo-jwt-${role}`);
    await fetchProfile();
  };

  const register = async (firstName: string, lastName: string, email: string, password: string) => {
    localStorage.removeItem("demoMode");
    const res = await api.post<AuthResponse>("/auth/register", {
      firstName,
      lastName,
      email,
      password,
    });
    localStorage.setItem("accessToken", res.data.accessToken);
    localStorage.setItem("refreshToken", res.data.refreshToken);
    setToken(res.data.accessToken);
    await fetchProfile();
  };

  const logout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("demoMode");
    localStorage.removeItem("demoRole");
    setIsDemoMode(false);
    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isDemoMode,
        login,
        loginDemo,
        register,
        logout,
        refreshProfile: fetchProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
