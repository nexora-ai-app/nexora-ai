import React from "react";
import InfoPage from "@/src/components/InfoPage";

export default function Terms() {
  return (
    <InfoPage
      testID="terms-page"
      title="Termos de Serviço"
      updated="Última atualização: Fevereiro de 2026"
      sections={[
        {
          heading: "1. Aceitação dos termos",
          body:
            "Ao criar uma conta e usar o Nexora AI, você concorda com estes Termos. Se você não concordar, não use o serviço.",
        },
        {
          heading: "2. Uso permitido",
          body:
            "O Nexora AI é destinado a empreendedores e pequenos negócios para gerar conteúdo de marketing legítimo. É proibido usar o serviço para gerar conteúdo ilegal, enganoso, difamatório, de spam ou que infrinja direitos autorais.",
        },
        {
          heading: "3. Conta e credenciais",
          body:
            "Você é responsável por manter a confidencialidade da sua senha e por toda atividade realizada em sua conta. Notifique-nos imediatamente em caso de uso não autorizado.",
        },
        {
          heading: "4. Planos e pagamentos",
          body:
            "O plano Gratuito oferece uso limitado. O Premium é uma assinatura mensal cobrada via Stripe. Você pode cancelar a qualquer momento; o acesso Premium permanece ativo até o fim do ciclo pago.",
        },
        {
          heading: "5. Propriedade do conteúdo",
          body:
            "Você mantém os direitos sobre os prompts que envia e os resultados gerados. Recomendamos revisar o conteúdo antes de publicá-lo — a IA pode ocasionalmente produzir informações imprecisas.",
        },
        {
          heading: "6. Limitações de responsabilidade",
          body:
            "O serviço é oferecido \"como está\". Não garantimos que as saídas da IA sejam sempre precisas, adequadas ou livres de erros. Não somos responsáveis por perdas comerciais decorrentes do uso do conteúdo gerado.",
        },
        {
          heading: "7. Encerramento",
          body:
            "Podemos suspender contas que violem estes Termos. Você pode encerrar sua conta a qualquer momento em Perfil → Contato.",
        },
        {
          heading: "8. Alterações",
          body:
            "Podemos atualizar estes Termos. Alterações relevantes serão notificadas dentro do app.",
        },
        {
          heading: "9. Contato",
          body: "support@nexora.ai",
        },
      ]}
    />
  );
}
