# Nexora AI — Product Requirements

## Vision
Premium AI assistant mobile app for entrepreneurs, Shopify/Amazon/Etsy sellers, dropshippers and small businesses. Boosts sales and saves time.

## Design
- Modern minimalist, premium dark theme
- Palette: `#09090B` (surface), `#FAFAFA` (on-surface), Electric Blue `#0066FF` (brand)
- Rounded buttons (pill radius 999) for CTAs, `lg` (16) for cards
- Font: system + Ionicons

## Features (v1 delivered)
1. **Welcome screen** with hero image and CTAs (`Começar`, Google, Apple placeholder).
2. **Auth**: Email/Password (JWT) + Google OAuth (Emergent managed). Apple = "Em breve".
3. **Bottom tabs (5)**: Home · AI Chat · Ferramentas · Histórico · Perfil.
4. **Home**: greeting, gradient Quick-Start card (opens chat), 6 featured tools, link to all.
5. **AI Chat**: ChatGPT-style streaming SSE UI powered by **GPT-5.2**. Suggestions. History persisted per conversation.
6. **Ferramentas (10 tools)**: Descrição de Produto, Anúncios, Títulos, E-mails, Tradutor, Hashtags, Post Instagram, Post Facebook, Script TikTok, Plano de Marketing.
7. **Histórico**: Conversas + Ferramentas expandable rows.
8. **Perfil**: user card + Premium card (Stripe checkout $19.90/mo) + Free plan, Idioma (PT/EN/ES/FR/DE modal), Ajuda, Contato, Sair.
9. **i18n**: 5 languages persisted (AsyncStorage).
10. **Push notifications**: Emergent managed — welcome push on signup. Registered on login/app-open (native builds only).
11. **Stripe subscription**: hosted Checkout, webhook activates `premium_active`.

## Backend endpoints (`/api`)
- `POST /auth/signup` · `POST /auth/login` · `POST /auth/google-session` · `GET /auth/me` · `POST /auth/logout`
- `POST /chat/send` (SSE) · `GET /chat/conversations` · `GET /chat/conversations/{id}/messages`
- `POST /tools/run` · `GET /history` · `DELETE /history/{id}`
- `POST /register-push` · `POST /stripe/checkout-session` · `POST /stripe/webhook`

## Data (MongoDB — `nexora_ai`)
- `users`, `user_sessions`, `conversations`, `messages`, `tool_history`.

## Tech
- Backend: FastAPI + Motor + `emergentintegrations` (OpenAI GPT-5.2) + Stripe + httpx
- Frontend: Expo SDK 54 + expo-router + reanimated + expo-image + expo-blur + expo-secure-store + expo-notifications
- Auth: JWT (30d) + Emergent Google session_token (7d)

## Roadmap
- Apple Sign-In (requires paid Apple Dev account + native build)
- Image generation tool (Nano Banana)
- Team workspaces & role-based sharing
- Voice-to-text prompt (Whisper)
