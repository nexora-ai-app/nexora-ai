import React from "react";
import InfoPage from "@/src/components/InfoPage";

export default function Privacy() {
  return (
    <InfoPage
      testID="privacy-page"
      title="Política de Privacidade"
      updated="Última atualização: Fevereiro de 2026"
      sections={[
        {
          heading: "1. Informações que coletamos",
          body:
            "Coletamos apenas os dados necessários para prestar o serviço: nome, e-mail, foto de perfil (quando você faz login com Google), conteúdo que você envia à IA (prompts) e o histórico das gerações. Nunca vendemos seus dados.",
        },
        {
          heading: "2. Como usamos seus dados",
          body:
            "Usamos seus dados para: (a) autenticar sua conta, (b) executar as ferramentas de IA que você solicita, (c) exibir seu histórico dentro do app, (d) processar pagamentos do plano Premium via Stripe, (e) enviar notificações push relevantes se você optar por recebê-las.",
        },
        {
          heading: "3. Compartilhamento com terceiros",
          body:
            "Os prompts enviados são processados por provedores de IA (OpenAI) sob acordo comercial. Os pagamentos são processados pela Stripe. Notificações push usam a infraestrutura Emergent. Nenhum outro terceiro recebe seus dados.",
        },
        {
          heading: "4. Retenção",
          body:
            "Mantemos seu histórico enquanto sua conta existir. Você pode apagar itens individualmente. Ao encerrar a conta, todos os dados são removidos em até 30 dias.",
        },
        {
          heading: "5. Segurança",
          body:
            "Senhas são armazenadas com bcrypt. Tokens JWT são armazenados no keychain seguro do dispositivo. As comunicações são criptografadas via HTTPS.",
        },
        {
          heading: "6. Seus direitos (GDPR/LGPD)",
          body:
            "Você pode solicitar acesso, correção, portabilidade ou exclusão dos seus dados a qualquer momento em support@nexora.ai.",
        },
        {
          heading: "7. Contato",
          body: "Dúvidas? support@nexora.ai",
        },
      ]}
    />
  );
}
