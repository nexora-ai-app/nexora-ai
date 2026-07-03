import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useRouter, Redirect } from "expo-router";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { useAuth } from "@/src/context/AuthContext";
import { useI18n } from "@/src/i18n";
import { Theme } from "@/src/theme";

const HERO =
  "https://images.unsplash.com/photo-1597773150796-e5c14ebecbf5?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njd8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMGRhcmslMjBlbGVjdHJpYyUyMGJsdWUlMjBiYWNrZ3JvdW5kfGVufDB8fHx8MTc4Mjk2OTc0OXww&ixlib=rb-4.1.0&q=85";

export default function Welcome() {
  const router = useRouter();
  const { user, loading, loginGoogle } = useAuth();
  const { t } = useI18n();

  if (loading) {
    return (
      <View style={styles.loadingRoot}>
        <ActivityIndicator color={Theme.colors.brand} size="large" />
      </View>
    );
  }

  // Declarative redirect after login — avoids useEffect race with render cycle
  if (user) return <Redirect href="/(tabs)" />;

  const onGoogle = async () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await loginGoogle();
    } catch (e) {
      console.warn(e);
    }
  };

  const onEmail = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/auth/login");
  };

  return (
    <View style={styles.root} testID="welcome-screen">
      <Image source={{ uri: HERO }} style={StyleSheet.absoluteFillObject} contentFit="cover" />
      <LinearGradient
        colors={["rgba(9,9,11,0.2)", "rgba(9,9,11,0.75)", "#09090B"]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFillObject}
      />
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <View style={styles.top}>
          <View style={styles.brandRow}>
            <View style={styles.logoDot} />
            <Text style={styles.brand}>Nexora AI</Text>
          </View>
        </View>

        <View style={styles.bottom}>
          <Text style={styles.title} testID="welcome-title">
            {t("welcome_title")}
          </Text>
          <Text style={styles.subtitle} testID="welcome-subtitle">
            {t("welcome_subtitle")}
          </Text>

          <Pressable
            testID="get-started-btn"
            style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.85 }]}
            onPress={onEmail}
          >
            <Text style={styles.primaryBtnText}>{t("get_started")}</Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </Pressable>

          <Pressable
            testID="google-login-btn"
            style={({ pressed }) => [styles.socialBtn, pressed && { opacity: 0.85 }]}
            onPress={onGoogle}
          >
            <Ionicons name="logo-google" size={18} color={Theme.colors.onSurface} />
            <Text style={styles.socialBtnText}>{t("continue_google")}</Text>
          </Pressable>

          <Pressable
            testID="apple-login-btn"
            style={({ pressed }) => [styles.socialBtn, pressed && { opacity: 0.85 }, { opacity: 0.6 }]}
            onPress={() => {}}
            disabled
          >
            <Ionicons name="logo-apple" size={18} color={Theme.colors.onSurface} />
            <Text style={styles.socialBtnText}>{t("continue_apple")}</Text>
            <Text style={styles.soon}>{t("soon")}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.surface },
  loadingRoot: { flex: 1, backgroundColor: Theme.colors.surface, alignItems: "center", justifyContent: "center" },
  safe: { flex: 1, justifyContent: "space-between" },
  top: { paddingHorizontal: 24, paddingTop: 16 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  logoDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: Theme.colors.brand },
  brand: { color: Theme.colors.onSurface, fontSize: 18, fontWeight: "700", letterSpacing: -0.3 },
  bottom: { paddingHorizontal: 24, paddingBottom: 24, gap: 12 },
  title: { color: Theme.colors.onSurface, fontSize: 34, lineHeight: 40, fontWeight: "800", letterSpacing: -0.8 },
  subtitle: { color: Theme.colors.onSurfaceMuted, fontSize: 16, lineHeight: 22, marginBottom: 16 },
  primaryBtn: {
    backgroundColor: Theme.colors.brand,
    borderRadius: Theme.radius.pill,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  primaryBtnText: { color: Theme.colors.onBrand, fontWeight: "700", fontSize: 16 },
  socialBtn: {
    borderRadius: Theme.radius.pill,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
    borderWidth: 1,
    borderColor: Theme.colors.borderStrong,
    backgroundColor: "rgba(24,24,27,0.6)",
  },
  socialBtnText: { color: Theme.colors.onSurface, fontWeight: "600", fontSize: 15 },
  soon: { color: Theme.colors.onSurfaceDim, fontSize: 11, marginLeft: 6 },
});
