import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "@/src/context/AuthContext";
import { useI18n } from "@/src/i18n";
import { Theme, TOOLS } from "@/src/theme";

export default function Home() {
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useI18n();
  const firstName = (user?.name || user?.email || "").split(" ")[0].split("@")[0];

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>
              {t("home_greeting")}, {firstName} 👋
            </Text>
            <Text style={styles.subtitle}>{t("home_subtitle")}</Text>
          </View>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(firstName[0] || "N").toUpperCase()}
            </Text>
          </View>
        </View>

        <Pressable
          testID="home-open-chat"
          onPress={() => router.push("/(tabs)/chat")}
          style={({ pressed }) => [pressed && { opacity: 0.9 }]}
        >
          <LinearGradient
            colors={[Theme.colors.brand, "#0044AA"]}
            style={styles.heroCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.heroLabel}>{t("quick_start")}</Text>
              <Text style={styles.heroTitle}>{t("open_chat")}</Text>
              <Text style={styles.heroDesc}>GPT-5.2 • Nexora AI</Text>
            </View>
            <View style={styles.heroIcon}>
              <Ionicons name="sparkles" size={28} color="#fff" />
            </View>
          </LinearGradient>
        </Pressable>

        <Text style={styles.sectionTitle}>{t("tools_title")}</Text>
        <View style={styles.toolsGrid}>
          {TOOLS.slice(0, 6).map((tool) => (
            <Pressable
              key={tool.id}
              testID={`home-tool-${tool.id}`}
              onPress={() => router.push({ pathname: "/tools/[id]", params: { id: tool.id } })}
              style={({ pressed }) => [styles.toolCard, pressed && { opacity: 0.8 }]}
            >
              <View style={styles.toolIconWrap}>
                <Ionicons name={tool.icon as any} size={20} color={Theme.colors.brand} />
              </View>
              <Text style={styles.toolTitle} numberOfLines={2}>
                {t(tool.titleKey)}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          testID="home-all-tools"
          style={styles.allTools}
          onPress={() => router.push("/(tabs)/tools")}
        >
          <Text style={styles.allToolsText}>Ver todas as ferramentas</Text>
          <Ionicons name="arrow-forward" size={16} color={Theme.colors.brand} />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.surface },
  scroll: { padding: 20, paddingBottom: 120, gap: 20 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  greeting: { color: Theme.colors.onSurface, fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
  subtitle: { color: Theme.colors.onSurfaceMuted, fontSize: 14, marginTop: 2 },
  avatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: Theme.colors.brandTint,
    alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: Theme.colors.brand,
  },
  avatarText: { color: Theme.colors.brand, fontWeight: "800", fontSize: 16 },
  heroCard: {
    borderRadius: Theme.radius.lg,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 130,
  },
  heroLabel: { color: "rgba(255,255,255,0.7)", fontSize: 12, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  heroTitle: { color: "#fff", fontSize: 22, fontWeight: "800", marginTop: 4, letterSpacing: -0.3 },
  heroDesc: { color: "rgba(255,255,255,0.85)", fontSize: 13, marginTop: 4 },
  heroIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" },
  sectionTitle: { color: Theme.colors.onSurface, fontSize: 18, fontWeight: "700", marginTop: 4 },
  toolsGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 12 },
  toolCard: {
    width: "48%",
    backgroundColor: Theme.colors.surfaceSecondary,
    borderRadius: Theme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    gap: 10,
    minHeight: 100,
  },
  toolIconWrap: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: Theme.colors.brandTint,
    alignItems: "center", justifyContent: "center",
  },
  toolTitle: { color: Theme.colors.onSurface, fontSize: 14, fontWeight: "600" },
  allTools: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, padding: 12 },
  allToolsText: { color: Theme.colors.brand, fontSize: 14, fontWeight: "600" },
});
