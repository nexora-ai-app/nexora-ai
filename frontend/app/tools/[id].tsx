import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/src/context/AuthContext";
import { useI18n } from "@/src/i18n";
import { LANGUAGES } from "@/src/i18n/translations";
import { Theme, TOOLS } from "@/src/theme";
import { api } from "@/src/api/client";

export default function ToolRunner() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { token } = useAuth();
  const { t, lang } = useI18n();
  const tool = TOOLS.find((x) => x.id === id);
  const [text, setText] = useState("");
  const [lng, setLng] = useState(lang);
  const [output, setOutput] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!tool) {
    return (
      <SafeAreaView style={styles.root}>
        <Text style={{ color: "#fff", padding: 20 }}>Tool not found</Text>
      </SafeAreaView>
    );
  }

  const LANG_LABELS: Record<string, string> = {
    pt: "Portuguese",
    en: "English",
    es: "Spanish",
    fr: "French",
    de: "German",
  };

  const run = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    setError(null);
    setOutput("");
    try {
      const targetLanguage = LANG_LABELS[lng] || "English";
      const res = await api<{ output: string }>(
        "/tools/run",
        {
          method: "POST",
          body: JSON.stringify({
            tool_id: tool.id,
            inputs: { text: text.trim(), language: targetLanguage },
          }),
        },
        token
      );
      if (!res.output || !res.output.trim()) {
        setError("Resposta vazia da IA. Toque em Tentar novamente.");
      } else {
        setOutput(res.output);
      }
    } catch (e: any) {
      const msg = e?.message || String(e);
      setError(
        msg.includes("Network") || msg.includes("Failed to fetch")
          ? "Sem conexão. Verifique sua internet e tente novamente."
          : msg.includes("401")
          ? "Sessão expirada. Faça login novamente."
          : msg
      );
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    await Clipboard.setStringAsync(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => router.back()} testID="tool-back">
          <Ionicons name="chevron-back" size={24} color={Theme.colors.onSurface} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{t(tool.titleKey)}</Text>
        </View>
        <View style={styles.headerIcon}>
          <Ionicons name={tool.icon as any} size={20} color={Theme.colors.brand} />
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>Prompt</Text>
          <TextInput
            testID="tool-input"
            style={styles.textarea}
            placeholder={tool.placeholder}
            placeholderTextColor={Theme.colors.onSurfaceDim}
            value={text}
            onChangeText={setText}
            multiline
          />

          <Text style={styles.label}>{t("language")}</Text>
          <View style={styles.langRow}>
            {LANGUAGES.map((l) => (
              <Pressable
                key={l.code}
                testID={`tool-lang-${l.code}`}
                style={[styles.chip, lng === l.code && styles.chipActive]}
                onPress={() => setLng(l.code)}
                hitSlop={8}
              >
                <Text style={[styles.chipText, lng === l.code && styles.chipTextActive]}>
                  {l.flag} {l.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            testID="tool-run-btn"
            style={[styles.runBtn, (!text.trim() || busy) && { opacity: 0.6 }]}
            onPress={run}
            disabled={!text.trim() || busy}
          >
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="sparkles" size={18} color="#fff" />
                <Text style={styles.runBtnText}>{t("run")}</Text>
              </>
            )}
          </Pressable>

          {error ? (
            <View style={styles.errorCard} testID="tool-error">
              <View style={styles.errorHeader}>
                <Ionicons name="warning-outline" size={16} color={Theme.colors.error} />
                <Text style={styles.errorTitle}>Ocorreu um erro</Text>
              </View>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable testID="tool-retry" style={styles.retryBtn} onPress={run} disabled={busy}>
                <Ionicons name="refresh-outline" size={14} color={Theme.colors.brand} />
                <Text style={styles.retryText}>Tentar novamente</Text>
              </Pressable>
            </View>
          ) : null}

          {output ? (
            <View style={styles.outputCard}>
              <View style={styles.outputHeader}>
                <Text style={styles.outputTitle}>{t("result")}</Text>
                <Pressable testID="tool-copy" style={styles.copyBtn} onPress={copy}>
                  <Ionicons name={copied ? "checkmark" : "copy-outline"} size={14} color={Theme.colors.brand} />
                  <Text style={styles.copyText}>{copied ? t("copied") : t("copy")}</Text>
                </Pressable>
              </View>
              <Text style={styles.outputText} selectable testID="tool-output">
                {output}
              </Text>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: Theme.colors.border,
  },
  back: {
    width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center",
    backgroundColor: Theme.colors.surfaceSecondary,
  },
  headerIcon: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: Theme.colors.brandTint, alignItems: "center", justifyContent: "center",
  },
  title: { color: Theme.colors.onSurface, fontSize: 18, fontWeight: "700" },
  scroll: { padding: 20, gap: 12, paddingBottom: 40 },
  label: { color: Theme.colors.onSurfaceMuted, fontSize: 12, fontWeight: "600", letterSpacing: 0.5, textTransform: "uppercase", marginTop: 4 },
  textarea: {
    color: Theme.colors.onSurface,
    backgroundColor: Theme.colors.surfaceSecondary,
    borderRadius: Theme.radius.lg,
    padding: 14,
    minHeight: 120,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    fontSize: 15,
    textAlignVertical: "top",
  },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: Theme.radius.pill,
    backgroundColor: Theme.colors.surfaceSecondary,
    borderWidth: 1, borderColor: Theme.colors.border,
    flexShrink: 0,
  },
  langRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chipActive: { backgroundColor: Theme.colors.brandTint, borderColor: Theme.colors.brand },
  chipText: { color: Theme.colors.onSurfaceMuted, fontSize: 13, fontWeight: "600" },
  chipTextActive: { color: Theme.colors.brand },
  runBtn: {
    backgroundColor: Theme.colors.brand,
    borderRadius: Theme.radius.pill,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
  },
  runBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  outputCard: {
    marginTop: 16,
    backgroundColor: Theme.colors.surfaceSecondary,
    borderRadius: Theme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    gap: 10,
  },
  outputHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  outputTitle: { color: Theme.colors.onSurfaceMuted, fontSize: 12, fontWeight: "700", letterSpacing: 0.5, textTransform: "uppercase" },
  copyBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: Theme.radius.pill, backgroundColor: Theme.colors.brandTint },
  copyText: { color: Theme.colors.brand, fontSize: 12, fontWeight: "600" },
  outputText: { color: Theme.colors.onSurface, fontSize: 15, lineHeight: 22 },
});
