// ============================================================================
// CONFIGURAÇÃO OFICIAL DA LOJA — BEDAN COLCHÕES (PIX + PREÇOS + PROMOÇÕES)
// ============================================================================
// Você pode editar este arquivo diretamente OU usar o botão
// "⚙ Painel do Dono (Preços, Promoções & Pix)" no rodapé do site e depois
// clicar em "Baixar config-pix.js" para salvar permanentemente.
// ============================================================================

window.BEDAN_PIX_CONFIG = {
  chave: '+5547999088067',           // ← Chave Pix oficial (CNPJ, telefone +55..., e-mail ou aleatória)
  tipoChave: 'Telefone (exemplo)',   // ← Descrição exibida ao cliente
  recebedor: 'BEDAN COLCHOES',       // ← Nome da empresa no banco (até 25 letras, sem acentos)
  cidade: 'POUSO REDONDO',           // ← Cidade da loja (até 15 letras, sem acentos)
  whatsappPedidos: '5547999088067',  // ← WhatsApp para receber pedidos e comprovantes
  descontoPixPercent: 0,             // ← Desconto extra automático no Pix (0 a 30)
  modoDemonstracao: true             // ← Troque para false quando colocar o Pix oficial do dono
};

window.BEDAN_PROMO_CONFIG = {
  campanhaAtiva: false,              // ← Troque para true para destacar uma campanha promocional no topo
  campanhaSelo: 'PROMOÇÃO BEDAN',    // ← Texto curto do selo no topo
  campanhaTexto: 'Condições especiais por tempo limitado • Entrega Grátis no Vale e Litoral SC',
  descontoGeralPercent: 0,           // ← Desconto geral em toda a loja (ex: 10 para 10% OFF, ou 0)
  parcelasMax: 12,                   // ← Número máximo de parcelas exibido nos colchões/camas
  produtos: {
    provenca: {
      Casal: { normal: 3190, promo: null },
      Queen: { normal: 3690, promo: null },
      King: { normal: 4290, promo: null }
    },
    'encaixe-led': {
      Casal: { normal: 3490, promo: null },
      Queen: { normal: 3990, promo: null },
      King: { normal: 4650, promo: null }
    },
    siena: {
      Solteiro: { normal: 1490, promo: null },
      Casal: { normal: 1990, promo: null },
      Queen: { normal: 2450, promo: null },
      King: { normal: 2990, promo: null }
    },
    ortopedico: {
      Solteiro: { normal: 1290, promo: null },
      Casal: { normal: 1690, promo: null },
      Queen: { normal: 2150, promo: null }
    },
    bau: {
      Solteiro: { normal: 849, promo: null },
      Casal: { normal: 1190, promo: null },
      Queen: { normal: 1390, promo: null },
      King: { normal: 1690, promo: null }
    },
    travesseiro: {
      '1 Unidade': { normal: 139.9, promo: null },
      'Kit 2 Un.': { normal: 259.9, promo: null }
    }
  }
};
