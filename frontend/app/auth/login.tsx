import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/src/context/AuthContext";
import { useI18n } from "@/src/i18n";
import { Theme } from "@/src/theme";

export default function LoginScreen() {
  const router = useRouter();
  const { login, signup, loginGoogle } = useAuth();
  const { t } = useI18n();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null);
    setBusy(true);
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        if (!name.trim()) throw new Error("Nome obrigatório");
        await signup(email.trim(), password, name.trim());
      }
      // Navigation to /(tabs) is handled by the AuthGate in root _layout.tsx
    } catch (e: any) {
      setErr(e.message || "Erro");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable style={styles.back} onPress={() => router.back()} testID="auth-back">
            <Ionicons name="chevron-back" size={24} color={Theme.colors.onSurface} />
          </Pressable>

          <View style={styles.brandRow}>
            <View style={styles.logoDot} />
            <Text style={styles.brand}>Nexora AI</Text>
          </View>

          <Text style={styles.title}>
            {mode === "login" ? t("login") : t("signup")}
          </Text>

          {mode === "signup" && (
            <View style={styles.field}>
              <Ionicons name="person-outline" size={18} color={Theme.colors.onSurfaceMuted} />
              <TextInput
                testID="auth-name-input"
                placeholder={t("name")}
                placeholderTextColor={Theme.colors.onSurfaceDim}
                value={name}
                onChangeText={setName}
                style={styles.input}
                autoCapitalize="words"
              />
            </View>
          )}

          <View style={styles.field}>
            <Ionicons name="mail-outline" size={18} color={Theme.colors.onSurfaceMuted} />
            <TextInput
              testID="auth-email-input"
              placeholder={t("email")}
              placeholderTextColor={Theme.colors.onSurfaceDim}
              value={email}
              onChangeText={setEmail}
              style={styles.input}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <View style={styles.field}>
            <Ionicons name="lock-closed-outline" size={18} color={Theme.colors.onSurfaceMuted} />
            <TextInput
              testID="auth-password-input"
              placeholder={t("password")}
              placeholderTextColor={Theme.colors.onSurfaceDim}
              value={password}
              onChangeText={setPassword}
              style={styles.input}
              secureTextEntry
            />
          </View>

          {err && <Text style={styles.err}>{err}</Text>}

          <Pressable
            testID="auth-submit-btn"
            style={({ pressed }) => [styles.primaryBtn, (busy || pressed) && { opacity: 0.85 }]}
            onPress={submit}
            disabled={busy}
          >
            <Text style={styles.primaryBtnText}>
              {busy ? "..." : mode === "login" ? t("login") : t("signup")}
            </Text>
          </Pressable>

          <Pressable
            testID="auth-toggle-mode"
            onPress={() => setMode(mode === "login" ? "signup" : "login")}
          >
            <Text style={styles.toggle}>
              {mode === "login" ? t("no_account") : t("have_account")}
            </Text>
          </Pressable>

          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.or}>ou</Text>
            <View style={styles.line} />
          </View>

          <Pressable
            testID="auth-google-btn"
            style={({ pressed }) => [styles.socialBtn, pressed && { opacity: 0.85 }]}
            onPress={loginGoogle}
          >
            <Ionicons name="logo-google" size={18} color={Theme.colors.onSurface} />
            <Text style={styles.socialBtnText}>{t("continue_google")}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.surface },
  scroll: { padding: 24, gap: 12 },
  back: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: Theme.colors.surfaceSecondary, marginBottom: 12 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 },
  logoDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: Theme.colors.brand },
  brand: { color: Theme.colors.onSurface, fontSize: 16, fontWeight: "700" },
  title: { color: Theme.colors.onSurface, fontSize: 32, fontWeight: "800", letterSpacing: -0.6, marginBottom: 16 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Theme.colors.surfaceSecondary,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    paddingHorizontal: 14,
  },
  input: { flex: 1, color: Theme.colors.onSurface, paddingVertical: 14, fontSize: 15 },
  err: { color: Theme.colors.error, fontSize: 13 },
  primaryBtn: {
    backgroundColor: Theme.colors.brand,
    borderRadius: Theme.radius.pill,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  primaryBtnText: { color: Theme.colors.onBrand, fontWeight: "700", fontSize: 16 },
  toggle: { color: Theme.colors.brand, textAlign: "center", padding: 12, fontSize: 14 },
  divider: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 12 },
  line: { flex: 1, height: 1, backgroundColor: Theme.colors.border },
  or: { color: Theme.colors.onSurfaceDim, fontSize: 12 },
  socialBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: Theme.radius.pill,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Theme.colors.borderStrong,
    backgroundColor: Theme.colors.surfaceSecondary,
  },
  socialBtnText: { color: Theme.colors.onSurface, fontWeight: "600", fontSize: 15 },
});
