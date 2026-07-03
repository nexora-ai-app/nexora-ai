import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

const KEY = "nexora_auth_token";

export const tokenStorage = {
  async get(): Promise<string | null> {
    if (Platform.OS === "web") return AsyncStorage.getItem(KEY);
    try {
      return await SecureStore.getItemAsync(KEY);
    } catch {
      return null;
    }
  },
  async set(token: string): Promise<void> {
    if (Platform.OS === "web") return AsyncStorage.setItem(KEY, token);
    try {
      await SecureStore.setItemAsync(KEY, token);
    } catch {}
  },
  async clear(): Promise<void> {
    if (Platform.OS === "web") return AsyncStorage.removeItem(KEY);
    try {
      await SecureStore.deleteItemAsync(KEY);
    } catch {}
  },
};

export const API_BASE = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api`;

export async function api<T = any>(
  path: string,
  init: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as any),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const j = await res.json();
      msg = j.detail || j.message || msg;
    } catch {}
    throw new Error(msg);
  }
  const ct = res.headers.get("content-type") || "";
  return ct.includes("application/json") ? res.json() : (res.text() as any);
}
