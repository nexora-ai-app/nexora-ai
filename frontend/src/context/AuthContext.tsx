import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { Platform } from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import * as Notifications from "expo-notifications";
import { api, tokenStorage, API_BASE } from "@/src/api/client";

export type User = {
  user_id: string;
  email: string;
  name?: string | null;
  picture?: string | null;
  premium_active: boolean;
};

type AuthCtx = {
  user: User | null;
  token: string | null;
  loading: boolean;
  signup: (email: string, password: string, name: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  loginGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({} as any);

async function registerPushIfPossible(userId: string) {
  if (Platform.OS === "web") return;
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== "granted") return;
    const tokenResp = await Notifications.getDevicePushTokenAsync();
    await fetch(`${API_BASE}/register-push`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: userId,
        platform: Platform.OS,
        device_token: tokenResp.data,
      }),
    });
  } catch {
    // ignore in Expo Go
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const persist = useCallback(async (tk: string, u: User) => {
    await tokenStorage.set(tk);
    setToken(tk);
    setUser(u);
    registerPushIfPossible(u.user_id);
  }, []);

  const refresh = useCallback(async () => {
    const tk = await tokenStorage.get();
    if (!tk) {
      setLoading(false);
      return;
    }
    try {
      const u = await api<User>("/auth/me", {}, tk);
      setUser(u);
      setToken(tk);
      registerPushIfPossible(u.user_id);
    } catch {
      await tokenStorage.clear();
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const signup = async (email: string, password: string, name: string) => {
    const r = await api<{ token: string; user: User }>("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password, name }),
    });
    await persist(r.token, r.user);
  };

  const login = async (email: string, password: string) => {
    const r = await api<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    await persist(r.token, r.user);
  };

  const loginGoogle = async () => {
    const redirectUrl =
      Platform.OS === "web"
        ? `${window.location.origin}/`
        : Linking.createURL("auth");
    const authUrl = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;

    let sessionId: string | null = null;

    if (Platform.OS === "web") {
      window.location.href = authUrl;
      return;
    } else {
      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl);
      if (result.type !== "success" || !result.url) return;
      const url = result.url;
      const hash = url.split("#")[1] || "";
      const query = url.split("?")[1]?.split("#")[0] || "";
      const params = new URLSearchParams(hash || query);
      sessionId = params.get("session_id");
    }

    if (!sessionId) throw new Error("No session_id from Google");
    const r = await api<{ token: string; user: User }>("/auth/google-session", {
      method: "POST",
      body: JSON.stringify({ session_id: sessionId }),
    });
    await persist(r.token, r.user);
  };

  const logout = async () => {
    // 1) Fire-and-forget backend session invalidation
    const currentToken = token;
    if (currentToken) {
      api("/auth/logout", { method: "POST" }, currentToken).catch(() => {});
    }
    // 2) Clear storage BEFORE state, so any race-condition reads see cleared token
    await tokenStorage.clear();
    // 3) Batch state resets — token first so in-flight fetches fail-fast to 401
    setToken(null);
    setUser(null);
  };

  // Handle web session_id on mount (cold start)
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const h = window.location.hash;
    const s = window.location.search;
    const params = new URLSearchParams(h.replace(/^#/, "") || s.replace(/^\?/, ""));
    const sid = params.get("session_id");
    if (sid) {
      api<{ token: string; user: User }>("/auth/google-session", {
        method: "POST",
        body: JSON.stringify({ session_id: sid }),
      })
        .then((r) => persist(r.token, r.user))
        .finally(() => {
          window.history.replaceState(null, "", window.location.pathname);
        });
    }
  }, [persist]);

  return (
    <Ctx.Provider value={{ user, token, loading, signup, login, loginGoogle, logout, refresh }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
