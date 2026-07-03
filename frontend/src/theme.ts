export const Theme = {
  colors: {
    surface: "#09090B",
    surfaceSecondary: "#18181B",
    surfaceTertiary: "#27272A",
    onSurface: "#FAFAFA",
    onSurfaceMuted: "#A1A1AA",
    onSurfaceDim: "#71717A",
    brand: "#0066FF",
    brandDim: "#1E3A8A",
    brandTint: "rgba(0,102,255,0.12)",
    onBrand: "#FFFFFF",
    border: "#27272A",
    borderStrong: "#3F3F46",
    success: "#10B981",
    warning: "#F59E0B",
    error: "#EF4444",
  },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, "2xl": 32, "3xl": 48 },
  radius: { sm: 6, md: 12, lg: 16, pill: 999 },
  fontSize: { sm: 12, base: 14, lg: 16, xl: 20, "2xl": 24, "3xl": 32, "4xl": 40 },
};

export const TOOLS: {
  id: string;
  icon: string;
  titleKey: string;
  placeholder: string;
}[] = [
  { id: "product_description", icon: "cube-outline", titleKey: "tool_product_description", placeholder: "Ex: Fone Bluetooth com cancelamento de ruído..." },
  { id: "ads_generator", icon: "megaphone-outline", titleKey: "tool_ads_generator", placeholder: "Ex: Curso online de marketing digital..." },
  { id: "title_creator", icon: "text-outline", titleKey: "tool_title_creator", placeholder: "Ex: Loja Shopify de suplementos..." },
  { id: "email_generator", icon: "mail-outline", titleKey: "tool_email_generator", placeholder: "Ex: E-mail de recuperação de carrinho..." },
  { id: "translator", icon: "language-outline", titleKey: "tool_translator", placeholder: "Ex: Cole o texto a traduzir..." },
  { id: "hashtag_generator", icon: "pricetag-outline", titleKey: "tool_hashtag_generator", placeholder: "Ex: fitness, moda sustentável..." },
  { id: "instagram_post", icon: "logo-instagram", titleKey: "tool_instagram_post", placeholder: "Ex: Lançamento de coleção verão..." },
  { id: "facebook_post", icon: "logo-facebook", titleKey: "tool_facebook_post", placeholder: "Ex: Promoção Black Friday..." },
  { id: "tiktok_script", icon: "logo-tiktok", titleKey: "tool_tiktok_script", placeholder: "Ex: Antes e depois de usar produto X..." },
  { id: "marketing_planner", icon: "calendar-outline", titleKey: "tool_marketing_planner", placeholder: "Ex: Loja de cosméticos naturais em Portugal..." },
];
