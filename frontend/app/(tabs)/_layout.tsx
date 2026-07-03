import React, { useEffect } from "react";
import { View, StyleSheet, Platform, ActivityIndicator } from "react-native";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useAuth } from "@/src/context/AuthContext";
import { useI18n } from "@/src/i18n";
import { Theme } from "@/src/theme";

export default function TabsLayout() {
  const { user, loading } = useAuth();
  const { t } = useI18n();

  // While auth hydrates, show a spinner. Once we know the user is null (e.g.
  // during logout transition), render nothing so the AuthGate's imperative
  // navigation to "/" can reveal the Welcome screen without an overlay.
  if (loading) {
    return (
      <View style={styles.center} testID="tabs-loading">
        <ActivityIndicator color={Theme.colors.brand} size="large" />
      </View>
    );
  }
  if (!user) {
    return null;
  }

  const tabBarBackground = () => (
    <View style={StyleSheet.absoluteFill}>
      <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(9,9,11,0.85)" }]} />
    </View>
  );

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Theme.colors.brand,
        tabBarInactiveTintColor: Theme.colors.onSurfaceDim,
        tabBarStyle: {
          position: "absolute",
          borderTopWidth: 0.5,
          borderTopColor: Theme.colors.border,
          backgroundColor: "transparent",
          elevation: 0,
          height: Platform.OS === "ios" ? 84 : 68,
          paddingTop: 8,
          paddingBottom: Platform.OS === "ios" ? 24 : 10,
        },
        tabBarBackground,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t("tab_home"),
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: t("tab_chat"),
          tabBarIcon: ({ color, size }) => <Ionicons name="sparkles-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="tools"
        options={{
          title: t("tab_tools"),
          tabBarIcon: ({ color, size }) => <Ionicons name="apps-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: t("tab_history"),
          tabBarIcon: ({ color, size }) => <Ionicons name="time-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("tab_profile"),
          tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: Theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
});
