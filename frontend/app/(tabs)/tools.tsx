import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useI18n } from "@/src/i18n";
import { Theme, TOOLS } from "@/src/theme";

export default function ToolsScreen() {
  const router = useRouter();
  const { t } = useI18n();

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>{t("tools_title")}</Text>
        <Text style={styles.subtitle}>{t("tools_subtitle")}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
        {TOOLS.map((tool) => (
          <Pressable
            key={tool.id}
            testID={`tool-card-${tool.id}`}
            onPress={() => router.push({ pathname: "/tools/[id]", params: { id: tool.id } })}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
          >
            <View style={styles.iconWrap}>
              <Ionicons name={tool.icon as any} size={22} color={Theme.colors.brand} />
            </View>
            <Text style={styles.cardTitle} numberOfLines={2}>
              {t(tool.titleKey)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.surface },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 },
  title: { color: Theme.colors.onSurface, fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  subtitle: { color: Theme.colors.onSurfaceMuted, fontSize: 14, marginTop: 4 },
  grid: {
    paddingHorizontal: 16,
    paddingBottom: 120,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },
  card: {
    width: "48%",
    backgroundColor: Theme.colors.surfaceSecondary,
    borderRadius: Theme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    gap: 12,
    minHeight: 120,
  },
  iconWrap: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: Theme.colors.brandTint,
    alignItems: "center", justifyContent: "center",
  },
  cardTitle: { color: Theme.colors.onSurface, fontSize: 15, fontWeight: "600" },
});
