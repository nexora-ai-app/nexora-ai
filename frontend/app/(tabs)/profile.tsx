import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  Platform,
  Linking,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/src/context/AuthContext";
import { useI18n } from "@/src/i18n";
import { LANGUAGES, Lang } from "@/src/i18n/translations";
import { Theme } from "@/src/theme";
import { api } from "@/src/api/client";

export default function ProfileScreen() {
  const { user, logout, token, refresh } = useAuth();
  const { t, lang, setLang } = useI18n();
  const router = useRouter();
  const [showLang, setShowLang] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [busyPay, setBusyPay] = useState(false);

  const handleLogout = async () => {
    // Navigate FIRST while user is still present — tabs unmount cleanly.
    router.replace("/");
    // Then clear state so background fetches short-circuit.
    await logout();
  };

  const initials = ((user?.name || user?.email || "N")[0] || "N").toUpperCase();

  const subscribe = async () => {
    setBusyPay(true);
    try {
      const r = await api<{ url: string }>(
        "/stripe/checkout-session",
        { method: "POST", body: JSON.stringify({}) },
        token
      );
      if (Platform.OS === "web") {
        window.location.assign(r.url);
      } else {
        await WebBrowser.openBrowserAsync(r.url);
        // Refresh user in case webhook fired
        setTimeout(refresh, 2000);
      }
    } catch (e: any) {
      console.warn("stripe error", e.message);
    } finally {
      setBusyPay(false);
    }
  };

  const currentLang = LANGUAGES.find((l) => l.code === lang);

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>{t("profile_title")}</Text>
        </View>

        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.userName}>{user?.name || "—"}</Text>
            <Text style={styles.userEmail} numberOfLines={1}>{user?.email}</Text>
          </View>
        </View>

        {/* Premium card */}
        <LinearGradient
          colors={user?.premium_active ? ["#10B981", "#047857"] : [Theme.colors.brand, "#0044AA"]}
          style={styles.premiumCard}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.premiumLabel}>
              {user?.premium_active ? t("premium_active") : t("premium_plan")}
            </Text>
            <Text style={styles.premiumTitle}>
              {user?.premium_active ? t("premium_active_title") : t("premium_title")}
            </Text>
            <Text style={styles.premiumDesc}>
              {user?.premium_active ? t("premium_desc_active") : t("premium_desc_free")}
            </Text>
            {!user?.premium_active && (
              <Pressable
                testID="subscribe-btn"
                style={styles.premiumBtn}
                onPress={subscribe}
                disabled={busyPay}
              >
                {busyPay ? (
                  <ActivityIndicator color={Theme.colors.brand} size="small" />
                ) : (
                  <>
                    <Text style={styles.premiumBtnText}>{t("premium_cta")} • $19.90/mo</Text>
                    <Ionicons name="arrow-forward" size={16} color={Theme.colors.brand} />
                  </>
                )}
              </Pressable>
            )}
          </View>
        </LinearGradient>

        {/* Free plan card */}
        {!user?.premium_active && (
          <View style={styles.freeCard}>
            <View style={styles.freeIcon}>
              <Ionicons name="checkmark-circle" size={20} color={Theme.colors.success} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.freeTitle}>{t("free_plan")}</Text>
              <Text style={styles.freeDesc}>{t("free_desc")}</Text>
            </View>
          </View>
        )}

        {/* Settings list */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t("settings")}</Text>
          <Row
            testID="row-language"
            icon="language-outline"
            label={t("language")}
            value={`${currentLang?.flag} ${currentLang?.label}`}
            onPress={() => setShowLang(true)}
          />
          <Row
            testID="row-help"
            icon="help-circle-outline"
            label={t("help")}
            onPress={() => setShowHelp(true)}
          />
          <Row
            testID="row-contact"
            icon="mail-outline"
            label={t("contact")}
            onPress={() => setShowContact(true)}
          />
          <Row
            testID="row-logout"
            icon="log-out-outline"
            label={t("logout")}
            danger
            onPress={handleLogout}
          />
        </View>

        <Text style={styles.version}>Nexora AI v1.0 • Powered by GPT-5.2</Text>
      </ScrollView>

      {/* Language modal */}
      <Modal transparent visible={showLang} animationType="fade" onRequestClose={() => setShowLang(false)}>
        <Pressable style={styles.modalScrim} onPress={() => setShowLang(false)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>{t("language")}</Text>
            {LANGUAGES.map((l) => (
              <Pressable
                key={l.code}
                testID={`lang-${l.code}`}
                style={styles.langRow}
                onPress={() => {
                  setLang(l.code as Lang);
                  setShowLang(false);
                }}
              >
                <Text style={styles.langFlag}>{l.flag}</Text>
                <Text style={styles.langName}>{l.label}</Text>
                {lang === l.code && <Ionicons name="checkmark" size={20} color={Theme.colors.brand} />}
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Help modal */}
      <Modal transparent visible={showHelp} animationType="fade" onRequestClose={() => setShowHelp(false)}>
        <Pressable style={styles.modalScrim} onPress={() => setShowHelp(false)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>{t("help")}</Text>
            <Text style={styles.helpText}>
              • Use a aba <Text style={styles.b}>AI Chat</Text> para conversar com o Nexora sobre qualquer coisa relacionada ao seu negócio.{"\n\n"}
              • Na aba <Text style={styles.b}>Ferramentas</Text>, escolha um gerador (produtos, anúncios, e-mails, hashtags, posts sociais, marketing…) e descreva o que precisa.{"\n\n"}
              • Todo o histórico é salvo automaticamente e disponível na aba <Text style={styles.b}>Histórico</Text>.{"\n\n"}
              • Assine <Text style={styles.b}>Premium</Text> para desbloquear uso ilimitado.
            </Text>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Contact modal */}
      <Modal transparent visible={showContact} animationType="fade" onRequestClose={() => setShowContact(false)}>
        <Pressable style={styles.modalScrim} onPress={() => setShowContact(false)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>{t("contact")}</Text>
            <Pressable
              style={styles.contactRow}
              onPress={() => Linking.openURL("mailto:support@nexora.ai")}
            >
              <Ionicons name="mail-outline" size={20} color={Theme.colors.brand} />
              <Text style={styles.contactText}>support@nexora.ai</Text>
            </Pressable>
            <Pressable
              style={styles.contactRow}
              onPress={() => Linking.openURL("https://nexora.ai")}
            >
              <Ionicons name="globe-outline" size={20} color={Theme.colors.brand} />
              <Text style={styles.contactText}>nexora.ai</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function Row({
  icon, label, value, danger, onPress, testID,
}: {
  icon: any; label: string; value?: string; danger?: boolean; onPress: () => void; testID?: string;
}) {
  return (
    <Pressable testID={testID} style={styles.row} onPress={onPress}>
      <View style={[styles.rowIcon, danger && { backgroundColor: "rgba(239,68,68,0.15)" }]}>
        <Ionicons name={icon} size={18} color={danger ? Theme.colors.error : Theme.colors.brand} />
      </View>
      <Text style={[styles.rowLabel, danger && { color: Theme.colors.error }]}>{label}</Text>
      {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      <Ionicons name="chevron-forward" size={18} color={Theme.colors.onSurfaceDim} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.surface },
  scroll: { padding: 20, paddingBottom: 120, gap: 16 },
  header: {},
  title: { color: Theme.colors.onSurface, fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  userCard: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: Theme.colors.surfaceSecondary,
    borderRadius: Theme.radius.lg, padding: 16,
    borderWidth: 1, borderColor: Theme.colors.border,
  },
  avatar: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: Theme.colors.brandTint,
    alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: Theme.colors.brand,
  },
  avatarText: { color: Theme.colors.brand, fontWeight: "800", fontSize: 22 },
  userName: { color: Theme.colors.onSurface, fontSize: 17, fontWeight: "700" },
  userEmail: { color: Theme.colors.onSurfaceMuted, fontSize: 13 },
  premiumCard: {
    borderRadius: Theme.radius.lg, padding: 20, gap: 4,
  },
  premiumLabel: { color: "rgba(255,255,255,0.85)", fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  premiumTitle: { color: "#fff", fontSize: 22, fontWeight: "800", marginTop: 4 },
  premiumDesc: { color: "rgba(255,255,255,0.85)", fontSize: 13, marginTop: 4, marginBottom: 14 },
  premiumBtn: {
    backgroundColor: "#fff", borderRadius: Theme.radius.pill,
    paddingVertical: 12, paddingHorizontal: 18,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, alignSelf: "flex-start",
  },
  premiumBtnText: { color: Theme.colors.brand, fontWeight: "700", fontSize: 14 },
  freeCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: Theme.colors.surfaceSecondary,
    borderRadius: Theme.radius.lg, padding: 16,
    borderWidth: 1, borderColor: Theme.colors.border,
  },
  freeIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(16,185,129,0.15)", alignItems: "center", justifyContent: "center" },
  freeTitle: { color: Theme.colors.onSurface, fontSize: 15, fontWeight: "700" },
  freeDesc: { color: Theme.colors.onSurfaceMuted, fontSize: 12, marginTop: 2 },
  section: { gap: 6 },
  sectionLabel: { color: Theme.colors.onSurfaceMuted, fontSize: 12, fontWeight: "700", letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 4, marginLeft: 4 },
  row: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 14,
    backgroundColor: Theme.colors.surfaceSecondary,
    borderRadius: Theme.radius.lg,
    borderWidth: 1, borderColor: Theme.colors.border,
  },
  rowIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: Theme.colors.brandTint, alignItems: "center", justifyContent: "center" },
  rowLabel: { flex: 1, color: Theme.colors.onSurface, fontSize: 15, fontWeight: "600" },
  rowValue: { color: Theme.colors.onSurfaceMuted, fontSize: 13 },
  version: { color: Theme.colors.onSurfaceDim, fontSize: 11, textAlign: "center", marginTop: 12 },
  modalScrim: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "center", padding: 24 },
  modalCard: { backgroundColor: Theme.colors.surfaceSecondary, borderRadius: Theme.radius.lg, padding: 20, borderWidth: 1, borderColor: Theme.colors.border, gap: 8 },
  modalTitle: { color: Theme.colors.onSurface, fontSize: 18, fontWeight: "700", marginBottom: 8 },
  langRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
  langFlag: { fontSize: 22 },
  langName: { flex: 1, color: Theme.colors.onSurface, fontSize: 16, fontWeight: "600" },
  helpText: { color: Theme.colors.onSurfaceMuted, fontSize: 14, lineHeight: 22 },
  b: { color: Theme.colors.brand, fontWeight: "700" },
  contactRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
  contactText: { color: Theme.colors.onSurface, fontSize: 15 },
});
