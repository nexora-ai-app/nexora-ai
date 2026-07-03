import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Theme } from "@/src/theme";

type Section = { heading?: string; body: string };

export default function InfoPage({
  title,
  updated,
  sections,
  testID,
}: {
  title: string;
  updated?: string;
  sections: Section[];
  testID?: string;
}) {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]} testID={testID}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => router.back()} testID="info-back">
          <Ionicons name="chevron-back" size={24} color={Theme.colors.onSurface} />
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {updated ? <Text style={styles.updated}>{updated}</Text> : null}
        {sections.map((s, i) => (
          <View key={i} style={styles.section}>
            {s.heading ? <Text style={styles.heading}>{s.heading}</Text> : null}
            <Text style={styles.body}>{s.body}</Text>
          </View>
        ))}
        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: Theme.colors.border,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Theme.colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { color: Theme.colors.onSurface, fontSize: 17, fontWeight: "700", flex: 1, textAlign: "center" },
  scroll: { padding: 20, gap: 8 },
  updated: { color: Theme.colors.onSurfaceDim, fontSize: 12, marginBottom: 8 },
  section: { marginBottom: 12 },
  heading: { color: Theme.colors.onSurface, fontSize: 17, fontWeight: "700", marginBottom: 8 },
  body: { color: Theme.colors.onSurfaceMuted, fontSize: 14, lineHeight: 22 },
});
