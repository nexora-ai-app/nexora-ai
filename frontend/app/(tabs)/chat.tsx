import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/src/context/AuthContext";
import { useI18n } from "@/src/i18n";
import { Theme } from "@/src/theme";
import { API_BASE } from "@/src/api/client";

type Msg = { id: string; role: "user" | "assistant"; content: string };

const SUGGESTIONS_PT = [
  "Escreva uma descrição de produto para uma cafeteira elétrica.",
  "Como aumentar as conversões da minha loja Shopify?",
  "Ideias de conteúdo para Instagram esta semana.",
];

export default function ChatScreen() {
  const { t, lang } = useI18n();
  const { token } = useAuth();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
  }, [messages, busy]);

  const send = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || busy) return;
    setInput("");
    const userMsg: Msg = { id: `u_${Date.now()}`, role: "user", content: text };
    const aiMsg: Msg = { id: `a_${Date.now()}`, role: "assistant", content: "" };
    setMessages((m) => [...m, userMsg, aiMsg]);
    setBusy(true);

    try {
      const res = await fetch(`${API_BASE}/chat/send`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ conversation_id: conversationId, text }),
      });
      if (!res.ok || !res.body) throw new Error("stream failed");
      const reader = (res.body as any).getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() || "";
        for (const p of parts) {
          const line = p.trim();
          if (!line.startsWith("data:")) continue;
          const json = line.replace(/^data:\s*/, "");
          try {
            const ev = JSON.parse(json);
            if (ev.type === "meta" && ev.conversation_id) {
              setConversationId(ev.conversation_id);
            } else if (ev.type === "delta") {
              setMessages((prev) => {
                const copy = [...prev];
                const last = copy[copy.length - 1];
                if (last && last.role === "assistant") {
                  copy[copy.length - 1] = { ...last, content: last.content + ev.content };
                }
                return copy;
              });
            } else if (ev.type === "done") {
              // end
            }
          } catch {}
        }
      }
    } catch (e: any) {
      setMessages((prev) => {
        const copy = [...prev];
        const last = copy[copy.length - 1];
        if (last && last.role === "assistant") {
          copy[copy.length - 1] = { ...last, content: `⚠️ Erro: ${e.message || e}` };
        }
        return copy;
      });
    } finally {
      setBusy(false);
    }
  };

  const newChat = () => {
    setMessages([]);
    setConversationId(null);
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={styles.logoDot} />
          <Text style={styles.headerTitle}>AI Chat</Text>
        </View>
        <Pressable testID="chat-new" onPress={newChat} style={styles.newBtn}>
          <Ionicons name="add" size={20} color={Theme.colors.onSurface} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
      >
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={styles.messagesContent}
        >
          {messages.length === 0 ? (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Ionicons name="sparkles" size={28} color={Theme.colors.brand} />
              </View>
              <Text style={styles.emptyTitle}>Nexora AI</Text>
              <Text style={styles.emptyText}>{t("chat_empty")}</Text>
              <View style={styles.suggestions}>
                {SUGGESTIONS_PT.map((s, i) => (
                  <Pressable
                    key={i}
                    testID={`chat-suggestion-${i}`}
                    onPress={() => send(s)}
                    style={styles.suggestion}
                  >
                    <Text style={styles.suggestionText}>{s}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
            messages.map((m) => (
              <View
                key={m.id}
                style={[
                  styles.bubbleRow,
                  m.role === "user" ? styles.bubbleRowUser : styles.bubbleRowAi,
                ]}
              >
                {m.role === "assistant" && (
                  <View style={styles.aiAvatar}>
                    <Ionicons name="sparkles" size={14} color={Theme.colors.brand} />
                  </View>
                )}
                <View
                  style={[
                    styles.bubble,
                    m.role === "user" ? styles.userBubble : styles.aiBubble,
                  ]}
                >
                  <Text style={styles.bubbleText}>
                    {m.content || (busy && m.role === "assistant" ? t("thinking") : "")}
                  </Text>
                </View>
              </View>
            ))
          )}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            testID="chat-input"
            value={input}
            onChangeText={setInput}
            placeholder={t("chat_placeholder")}
            placeholderTextColor={Theme.colors.onSurfaceDim}
            style={styles.input}
            multiline
            editable={!busy}
          />
          <Pressable
            testID="chat-send"
            onPress={() => send()}
            style={[styles.sendBtn, (!input.trim() || busy) && { opacity: 0.5 }]}
            disabled={!input.trim() || busy}
          >
            <Ionicons name="arrow-up" size={20} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: Theme.colors.border,
  },
  logoDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Theme.colors.brand },
  headerTitle: { color: Theme.colors.onSurface, fontSize: 18, fontWeight: "700" },
  newBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Theme.colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  messagesContent: { padding: 16, paddingBottom: 100, gap: 12 },
  empty: { alignItems: "center", paddingTop: 40, gap: 12 },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Theme.colors.brandTint,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { color: Theme.colors.onSurface, fontSize: 22, fontWeight: "800" },
  emptyText: { color: Theme.colors.onSurfaceMuted, fontSize: 14, textAlign: "center", paddingHorizontal: 24 },
  suggestions: { gap: 8, marginTop: 20, width: "100%" },
  suggestion: {
    backgroundColor: Theme.colors.surfaceSecondary,
    padding: 14,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  suggestionText: { color: Theme.colors.onSurface, fontSize: 14 },
  bubbleRow: { flexDirection: "row", alignItems: "flex-end", gap: 8, maxWidth: "100%" },
  bubbleRowUser: { justifyContent: "flex-end" },
  bubbleRowAi: { justifyContent: "flex-start" },
  aiAvatar: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: Theme.colors.brandTint,
    alignItems: "center", justifyContent: "center",
  },
  bubble: { maxWidth: "78%", padding: 12, borderRadius: Theme.radius.lg },
  userBubble: { backgroundColor: Theme.colors.brand, borderBottomRightRadius: 4 },
  aiBubble: { backgroundColor: Theme.colors.surfaceSecondary, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: Theme.colors.border },
  bubbleText: { color: "#fff", fontSize: 15, lineHeight: 21 },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    padding: 12,
    paddingBottom: Platform.OS === "ios" ? 100 : 90,
    borderTopWidth: 0.5,
    borderTopColor: Theme.colors.border,
    backgroundColor: Theme.colors.surface,
  },
  input: {
    flex: 1,
    color: Theme.colors.onSurface,
    backgroundColor: Theme.colors.surfaceSecondary,
    borderRadius: Theme.radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: Theme.colors.brand,
    alignItems: "center", justifyContent: "center",
  },
});
