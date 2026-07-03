import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/src/context/AuthContext";
import { useI18n } from "@/src/i18n";
import { Theme, TOOLS } from "@/src/theme";
import { api } from "@/src/api/client";

type HistItem = {
  history_id: string;
  tool_id: string;
  tool_title: string;
  input: string;
  output: string;
  created_at: string;
};
type Conv = {
  conversation_id: string;
  title: string;
  updated_at: string;
};

export default function HistoryScreen() {
  const { t } = useI18n();
  const { token } = useAuth();
  const router = useRouter();
  const [tools, setTools] = useState<HistItem[]>([]);
  const [convs, setConvs] = useState<Conv[]>([]);
  const [busy, setBusy] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const r = await api<{ tools: HistItem[]; conversations: Conv[] }>("/history", {}, token);
      setTools(r.tools || []);
      setConvs(r.conversations || []);
    } catch {}
    setBusy(false);
  }, [token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const iconOf = (toolId: string) =>
    (TOOLS.find((t) => t.id === toolId)?.icon as any) || "sparkles-outline";

  const isEmpty = tools.length === 0 && convs.length === 0;

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>{t("history_title")}</Text>
      </View>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={busy} onRefresh={load} tintColor={Theme.colors.brand} />}
      >
        {isEmpty ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="time-outline" size={28} color={Theme.colors.brand} />
            </View>
            <Text style={styles.emptyText}>{t("history_empty")}</Text>
          </View>
        ) : (
          <>
            {convs.length > 0 && (
              <>
                <Text style={styles.sectionLabel}>Conversas</Text>
                {convs.map((c) => (
                  <Pressable
                    key={c.conversation_id}
                    testID={`hist-conv-${c.conversation_id}`}
                    style={styles.row}
                    onPress={() => router.push("/(tabs)/chat")}
                  >
                    <View style={styles.rowIcon}>
                      <Ionicons name="chatbubble-outline" size={18} color={Theme.colors.brand} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowTitle} numberOfLines={1}>{c.title || "Conversa"}</Text>
                      <Text style={styles.rowTime}>{new Date(c.updated_at).toLocaleString()}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={Theme.colors.onSurfaceDim} />
                  </Pressable>
                ))}
              </>
            )}

            {tools.length > 0 && (
              <>
                <Text style={styles.sectionLabel}>Ferramentas</Text>
                {tools.map((h) => {
                  const expanded = expandedId === h.history_id;
                  return (
                    <Pressable
                      key={h.history_id}
                      testID={`hist-tool-${h.history_id}`}
                      style={styles.row}
                      onPress={() => setExpandedId(expanded ? null : h.history_id)}
                    >
                      <View style={styles.rowIcon}>
                        <Ionicons name={iconOf(h.tool_id)} size={18} color={Theme.colors.brand} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.rowTitle} numberOfLines={1}>{h.tool_title}</Text>
                        <Text style={styles.rowTime} numberOfLines={expanded ? undefined : 1}>
                          {expanded ? h.output : h.input}
                        </Text>
                      </View>
                      <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={18} color={Theme.colors.onSurfaceDim} />
                    </Pressable>
                  );
                })}
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.surface },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  title: { color: Theme.colors.onSurface, fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  scroll: { paddingHorizontal: 16, paddingBottom: 120, gap: 8 },
  empty: { alignItems: "center", paddingTop: 80, gap: 14 },
  emptyIcon: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: Theme.colors.brandTint,
    alignItems: "center", justifyContent: "center",
  },
  emptyText: { color: Theme.colors.onSurfaceMuted, fontSize: 15, textAlign: "center" },
  sectionLabel: { color: Theme.colors.onSurfaceMuted, fontSize: 12, fontWeight: "700", letterSpacing: 0.5, textTransform: "uppercase", marginTop: 12, marginBottom: 4, paddingHorizontal: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    backgroundColor: Theme.colors.surfaceSecondary,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  rowIcon: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: Theme.colors.brandTint, alignItems: "center", justifyContent: "center",
  },
  rowTitle: { color: Theme.colors.onSurface, fontSize: 15, fontWeight: "600" },
  rowTime: { color: Theme.colors.onSurfaceMuted, fontSize: 12, marginTop: 2 },
});
