import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Linking, Platform } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import Constants from "expo-constants";
import { Theme } from "@/src/theme";

export default function About() {
  const router = useRouter();
  const version = Constants.expoConfig?.version || "1.0.0";
  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]} testID="about-page">
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => router.back()} testID="about-back">
          <Ionicons name="chevron-back" size={24} color={Theme.colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Sobre</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <LinearGradient
          colors={[Theme.colors.brand, "#0044AA"]}
          style={styles.hero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.heroLogo}>
            <Ionicons name="sparkles" size={32} color="#fff" />
          </View>
          <Text style={styles.heroTitle}>Nexora AI</Text>
          <Text style={styles.heroTag}>O seu assistente inteligente para vender mais.</Text>
          <Text style={styles.heroVersion}>Versão {version}</Text>
        </LinearGradient>

        <Text style={styles.sectionHead}>A nossa missão</Text>
        <Text style={styles.body}>
          O Nexora AI foi criado para dar a pequenos empreendedores, lojistas Shopify, dropshippers e
          vendedores da Amazon e Etsy o mesmo poder de marketing das grandes marcas — em segundos, no
          bolso.
        </Text>

        <Text style={styles.sectionHead}>Powered by</Text>
        <View style={styles.badges}>
          <View style={styles.badge}><Text style={styles.badgeText}>OpenAI GPT-5.2</Text></View>
          <View style={styles.badge}><Text style={styles.badgeText}>Stripe</Text></View>
          <View style={styles.badge}><Text style={styles.badgeText}>Expo</Text></View>
          <View style={styles.badge}><Text style={styles.badgeText}>FastAPI</Text></View>
        </View>

        <Text style={styles.sectionHead}>Legal</Text>
        <LinkRow icon="shield-checkmark-outline" label="Política de Privacidade" onPress={() => router.push("/legal/privacy")} testID="about-privacy" />
        <LinkRow icon="document-text-outline" label="Termos de Serviço" onPress={() => router.push("/legal/terms")} testID="about-terms" />

        <Text style={styles.sectionHead}>Contato</Text>
        <LinkRow icon="mail-outline" label="support@nexora.ai" onPress={() => Linking.openURL("mailto:support@nexora.ai")} testID="about-email" />
        <LinkRow icon="globe-outline" label="nexora.ai" onPress={() => Linking.openURL("https://nexora.ai")} testID="about-web" />

        <Text style={styles.copyright}>© 2026 Nexora AI • Feito com IA no {Platform.OS === "web" ? "navegador" : Platform.OS.toUpperCase()}.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function LinkRow({ icon, label, onPress, testID }: any) {
  return (
    <Pressable style={styles.row} onPress={onPress} testID={testID}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={18} color={Theme.colors.brand} />
      </View>
      <Text style={styles.rowLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={Theme.colors.onSurfaceDim} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: Theme.colors.border },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: Theme.colors.surfaceSecondary, alignItems: "center", justifyContent: "center" },
  headerTitle: { color: Theme.colors.onSurface, fontSize: 17, fontWeight: "700", flex: 1, textAlign: "center" },
  scroll: { padding: 20, gap: 12, paddingBottom: 40 },
  hero: { borderRadius: Theme.radius.lg, padding: 24, alignItems: "center", gap: 8 },
  heroLogo: { width: 64, height: 64, borderRadius: 32, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center", marginBottom: 4 },
  heroTitle: { color: "#fff", fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  heroTag: { color: "rgba(255,255,255,0.85)", fontSize: 14, textAlign: "center" },
  heroVersion: { color: "rgba(255,255,255,0.7)", fontSize: 12, marginTop: 8 },
  sectionHead: { color: Theme.colors.onSurfaceMuted, fontSize: 12, fontWeight: "700", letterSpacing: 0.5, textTransform: "uppercase", marginTop: 12 },
  body: { color: Theme.colors.onSurface, fontSize: 14, lineHeight: 22 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: Theme.radius.pill, backgroundColor: Theme.colors.brandTint, borderWidth: 1, borderColor: Theme.colors.brand },
  badgeText: { color: Theme.colors.brand, fontSize: 12, fontWeight: "700" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, backgroundColor: Theme.colors.surfaceSecondary, borderRadius: Theme.radius.lg, borderWidth: 1, borderColor: Theme.colors.border },
  rowIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: Theme.colors.brandTint, alignItems: "center", justifyContent: "center" },
  rowLabel: { flex: 1, color: Theme.colors.onSurface, fontSize: 15, fontWeight: "600" },
  copyright: { color: Theme.colors.onSurfaceDim, fontSize: 11, textAlign: "center", marginTop: 24 },
});
