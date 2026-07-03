import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Linking,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Theme } from "@/src/theme";

const FAQ = [
  {
    q: "Como funciona o Nexora AI?",
    a: "Você descreve o que precisa (uma descrição de produto, um anúncio, hashtags…) e a IA GPT-5.2 gera um conteúdo pronto em segundos. Ideal para lojistas Shopify, Amazon, Etsy e dropshippers.",
  },
  {
    q: "O Premium é obrigatório?",
    a: "Não. O plano Gratuito permite testar todas as ferramentas com uso limitado. O Premium desbloqueia uso ilimitado e chat prioritário.",
  },
  {
    q: "Posso cancelar o Premium a qualquer momento?",
    a: "Sim. A cobrança para no fim do ciclo atual, sem multa. Basta cancelar em Perfil ou diretamente no seu painel Stripe.",
  },
  {
    q: "Meus dados estão seguros?",
    a: "Sim. Senhas ficam com bcrypt, tokens no keychain seguro, comunicação HTTPS, e nunca vendemos seus dados. Veja a Política de Privacidade para mais.",
  },
  {
    q: "A IA pode errar?",
    a: "Sim, ocasionalmente. Sempre revise o conteúdo gerado antes de publicá-lo. Você mantém o direito autoral sobre o que publica.",
  },
];

export default function Support() {
  const router = useRouter();
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const send = async () => {
    if (!message.trim()) return;
    setSending(true);
    const body = encodeURIComponent(message);
    const subj = encodeURIComponent(subject || "Suporte Nexora AI");
    try {
      await Linking.openURL(`mailto:support@nexora.ai?subject=${subj}&body=${body}`);
      setSent(true);
      setMessage("");
      setSubject("");
      setTimeout(() => setSent(false), 3000);
    } catch (e) {
      // swallow — user can copy the email manually
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]} testID="support-page">
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => router.back()} testID="support-back">
          <Ionicons name="chevron-back" size={24} color={Theme.colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Suporte</Text>
        <View style={{ width: 40 }} />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.contactRow}>
            <Pressable
              style={styles.contactCard}
              onPress={() => Linking.openURL("mailto:support@nexora.ai")}
              testID="support-email-card"
            >
              <View style={styles.contactIcon}>
                <Ionicons name="mail-outline" size={22} color={Theme.colors.brand} />
              </View>
              <Text style={styles.contactLabel}>E-mail</Text>
              <Text style={styles.contactValue}>support@nexora.ai</Text>
            </Pressable>
            <Pressable
              style={styles.contactCard}
              onPress={() => Linking.openURL("https://nexora.ai")}
              testID="support-web-card"
            >
              <View style={styles.contactIcon}>
                <Ionicons name="globe-outline" size={22} color={Theme.colors.brand} />
              </View>
              <Text style={styles.contactLabel}>Site</Text>
              <Text style={styles.contactValue}>nexora.ai</Text>
            </Pressable>
          </View>

          <Text style={styles.sectionHead}>Perguntas frequentes</Text>
          {FAQ.map((f, i) => {
            const open = openIdx === i;
            return (
              <Pressable
                key={i}
                style={styles.faqCard}
                onPress={() => setOpenIdx(open ? null : i)}
                testID={`faq-${i}`}
              >
                <View style={styles.faqHead}>
                  <Text style={styles.faqQ}>{f.q}</Text>
                  <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={Theme.colors.onSurfaceDim} />
                </View>
                {open ? <Text style={styles.faqA}>{f.a}</Text> : null}
              </Pressable>
            );
          })}

          <Text style={styles.sectionHead}>Envie uma mensagem</Text>
          <TextInput
            testID="support-subject"
            placeholder="Assunto"
            placeholderTextColor={Theme.colors.onSurfaceDim}
            value={subject}
            onChangeText={setSubject}
            style={styles.input}
          />
          <TextInput
            testID="support-message"
            placeholder="Como podemos ajudar?"
            placeholderTextColor={Theme.colors.onSurfaceDim}
            value={message}
            onChangeText={setMessage}
            multiline
            style={[styles.input, styles.textarea]}
          />
          <Pressable
            testID="support-send"
            style={[styles.sendBtn, (!message.trim() || sending) && { opacity: 0.6 }]}
            onPress={send}
            disabled={!message.trim() || sending}
          >
            {sending ? (
              <ActivityIndicator color="#fff" />
            ) : sent ? (
              <>
                <Ionicons name="checkmark-circle" size={18} color="#fff" />
                <Text style={styles.sendText}>Enviado!</Text>
              </>
            ) : (
              <>
                <Ionicons name="send-outline" size={18} color="#fff" />
                <Text style={styles.sendText}>Enviar</Text>
              </>
            )}
          </Pressable>
          <Text style={styles.disclaimer}>Respondemos em até 24h em dias úteis.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: Theme.colors.border },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: Theme.colors.surfaceSecondary, alignItems: "center", justifyContent: "center" },
  headerTitle: { color: Theme.colors.onSurface, fontSize: 17, fontWeight: "700", flex: 1, textAlign: "center" },
  scroll: { padding: 20, gap: 12, paddingBottom: 40 },
  contactRow: { flexDirection: "row", gap: 12 },
  contactCard: { flex: 1, backgroundColor: Theme.colors.surfaceSecondary, borderRadius: Theme.radius.lg, padding: 16, borderWidth: 1, borderColor: Theme.colors.border, gap: 8 },
  contactIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: Theme.colors.brandTint, alignItems: "center", justifyContent: "center" },
  contactLabel: { color: Theme.colors.onSurfaceMuted, fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  contactValue: { color: Theme.colors.onSurface, fontSize: 14, fontWeight: "600" },
  sectionHead: { color: Theme.colors.onSurfaceMuted, fontSize: 12, fontWeight: "700", letterSpacing: 0.5, textTransform: "uppercase", marginTop: 8 },
  faqCard: { backgroundColor: Theme.colors.surfaceSecondary, borderRadius: Theme.radius.lg, borderWidth: 1, borderColor: Theme.colors.border, padding: 14 },
  faqHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  faqQ: { flex: 1, color: Theme.colors.onSurface, fontSize: 14, fontWeight: "600" },
  faqA: { color: Theme.colors.onSurfaceMuted, fontSize: 13, lineHeight: 20, marginTop: 10 },
  input: { backgroundColor: Theme.colors.surfaceSecondary, borderRadius: Theme.radius.lg, borderWidth: 1, borderColor: Theme.colors.border, paddingHorizontal: 14, paddingVertical: 12, color: Theme.colors.onSurface, fontSize: 15 },
  textarea: { minHeight: 100, textAlignVertical: "top" },
  sendBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: Theme.colors.brand, borderRadius: Theme.radius.pill, paddingVertical: 14, marginTop: 4 },
  sendText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  disclaimer: { color: Theme.colors.onSurfaceDim, fontSize: 11, textAlign: "center", marginTop: 8 },
});
