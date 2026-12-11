import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Check,
  MessageCircle,
  Smartphone,
  Building2,
  Truck,
  Minus,
  Plus,
} from 'lucide-react';
import type { OrderRecord, PaymentLinkPayload, PaymentMethod } from '../types';
import { buildPaymentUrl, buildWhatsappLink, formatKz } from '../utils/paymentLink';
import { ProductVisual } from './ProductVisual';
import { DSButton, DSInput } from '../design-system/components';

interface DirectCheckoutViewProps {
  paymentLink: PaymentLinkPayload;
  onBackToMarket: () => void;
  showToast: (msg: string) => void;
}

export function DirectCheckoutView({
  paymentLink,
  onBackToMarket,
  showToast,
}: DirectCheckoutViewProps) {
  const isMultiItem = Boolean(paymentLink.items && paymentLink.items.length > 0);
  const [qty, setQty] = useState(1);
  const [method, setMethod] = useState<PaymentMethod>('multicaixa');
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const totalAmount = isMultiItem ? paymentLink.amount : paymentLink.amount * qty;

  function copyValue(value: string, key: string) {
    navigator.clipboard?.writeText(value);
    setCopiedField(key);
    showToast('Copiado!');
    setTimeout(() => setCopiedField(null), 1800);
  }

  async function handleConfirmOrder(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!buyerName.trim() || !buyerPhone.trim()) {
      setError('Escreve o teu nome e número de telefone / WhatsApp.');
      return;
    }

    setSubmitting(true);
    try {
      const items = isMultiItem
        ? (paymentLink.items || []).map((i) => ({
            name: i.name,
            price: i.price,
            qty: i.qty,
            seller: paymentLink.seller,
          }))
        : [
            {
              name: paymentLink.title,
              price: paymentLink.amount,
              qty,
              seller: paymentLink.seller,
            },
          ];

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payCode: paymentLink.code,
          buyerName: buyerName.trim(),
          buyerPhone: buyerPhone.trim(),
          deliveryAddress: deliveryAddress.trim() || `${paymentLink.location} (a combinar)`,
          paymentMethod: method,
          items,
          total: totalAmount,
          seller: paymentLink.seller,
          sellerWhatsapp: paymentLink.whatsapp || paymentLink.mcxPhone,
        }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || 'Erro ao confirmar pedido.');
      }

      const data = (await response.json()) as { order: OrderRecord };
      setConfirmedOrder(data.order);
      showToast(`Pedido ${data.order.id} confirmado!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir o pedido.');
    } finally {
      setSubmitting(false);
    }
  }

  const shareUrl = buildPaymentUrl(paymentLink);

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToMarket}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#434B45] dark:text-[#C1CBC3] hover:text-[#111311] dark:hover:text-white cursor-pointer py-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar à Praça do Cunene</span>
        </button>

        <DSButton
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => copyValue(shareUrl, 'link')}
        >
          {copiedField === 'link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copiedField === 'link' ? 'Link copiado' : 'Copiar link desta página'}</span>
        </DSButton>
      </div>

      {confirmedOrder ? (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="bg-white dark:bg-[#121714] border border-[#E2E4DE] dark:border-[#242E28] rounded-2xl p-6 sm:p-8 max-w-2xl mx-auto shadow-[var(--shadow-card)]"
        >
          <div className="flex items-start gap-4 pb-6 border-b border-[#E2E4DE] dark:border-[#242E28]">
            <div className="w-11 h-11 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[#166534] dark:text-[#34D399] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="font-mono text-xs font-semibold text-[#15803D] dark:text-[#34D399]">
                Pedido {confirmedOrder.id} Confirmado
              </p>
              <h1 className="font-display text-2xl font-bold text-[#111311] dark:text-[#F3F5F3] mt-1">
                Comprovativo de Pagamento Pronto
              </h1>
              <p className="text-sm text-[#434B45] dark:text-[#C1CBC3] mt-1">
                Envia o comprovativo ao vendedor no WhatsApp para combinar a entrega imediata.
              </p>
            </div>
          </div>

          <div className="py-6 space-y-4 border-b border-[#E2E4DE] dark:border-[#242E28] text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-[#5C665E] dark:text-[#8FA094]">Vendedor</span>
              <span className="font-medium text-[#111311] dark:text-[#F3F5F3]">
                {paymentLink.seller} · {paymentLink.location}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#5C665E] dark:text-[#8FA094]">Comprador</span>
              <span className="font-medium text-[#111311] dark:text-[#F3F5F3]">
                {confirmedOrder.buyerName} ({confirmedOrder.buyerPhone})
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#5C665E] dark:text-[#8FA094]">Entrega / Levantamento</span>
              <span className="font-medium text-[#111311] dark:text-[#F3F5F3] text-right">
                {confirmedOrder.deliveryAddress}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#5C665E] dark:text-[#8FA094]">Método</span>
              <span className="font-medium text-[#111311] dark:text-[#F3F5F3]">
                {confirmedOrder.paymentMethod === 'multicaixa'
                  ? 'Multicaixa Express'
                  : confirmedOrder.paymentMethod === 'iban'
                    ? 'Transferência Bancária (IBAN)'
                    : 'Pagamento na Entrega'}
              </span>
            </div>

            <div className="pt-2 space-y-2">
              {confirmedOrder.items.map((it, idx) => (
                <div
                  key={idx}
                  className="flex justify-between gap-4 text-[#111311] dark:text-[#F3F5F3]"
                >
                  <span>
                    {it.qty}x {it.name}
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatKz(it.price * it.qty)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#E2E4DE] dark:border-[#242E28] flex justify-between items-baseline">
              <span className="font-semibold text-[#111311] dark:text-[#F3F5F3]">Total a pagar</span>
              <span className="font-mono text-2xl font-bold text-[#15803D] dark:text-[#34D399] tabular-nums">
                {formatKz(confirmedOrder.total)}
              </span>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row gap-3">
            <a
              href={buildWhatsappLink(
                paymentLink.whatsapp || paymentLink.mcxPhone,
                `Olá ${paymentLink.seller}! Confirmei o pedido ${confirmedOrder.id} na Praça do Cunene:\n` +
                  confirmedOrder.items
                    .map((i) => `- ${i.qty}x ${i.name} (${formatKz(i.price * i.qty)})`)
                    .join('\n') +
                  `\nTotal: ${formatKz(confirmedOrder.total)}\nMétodo: ${
                    confirmedOrder.paymentMethod === 'multicaixa'
                      ? 'Multicaixa Express'
                      : confirmedOrder.paymentMethod === 'iban'
                        ? 'Transferência IBAN'
                        : 'Pagamento na Entrega'
                  }\nNome: ${confirmedOrder.buyerName}\nTelefone: ${confirmedOrder.buyerPhone}\nLocal: ${confirmedOrder.deliveryAddress}`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-xl bg-[#166534] hover:bg-[#14532D] dark:bg-[#047857] dark:hover:bg-[#065F46] text-white text-sm font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Enviar Pedido no WhatsApp</span>
            </a>

            <DSButton type="button" variant="secondary" size="lg" onClick={onBackToMarket}>
              Continuar a comprar
            </DSButton>
          </div>
        </motion.section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Coluna Esquerda: Detalhes do Produto / Cobrança */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 bg-white dark:bg-[#121714] border border-[#E2E4DE] dark:border-[#242E28] rounded-2xl overflow-hidden shadow-[var(--shadow-card)]"
          >
            <div className="aspect-[4/3] w-full bg-[#EFEFE9] dark:bg-[#171E1A] border-b border-[#E2E4DE] dark:border-[#242E28]">
              <ProductVisual
                src={paymentLink.img}
                alt={paymentLink.title}
                svgPreset={paymentLink.svgPreset}
              />
            </div>

            <div className="p-6 space-y-4">
              <div>
                <p className="text-xs text-[#5C665E] dark:text-[#8FA094]">
                  Vendedor: {paymentLink.seller} · {paymentLink.location}
                </p>
                <h1 className="font-display text-2xl font-bold text-[#111311] dark:text-[#F3F5F3] mt-1 text-balance">
                  {paymentLink.title}
                </h1>
                {paymentLink.desc && (
                  <p className="text-sm text-[#434B45] dark:text-[#C1CBC3] mt-2 leading-relaxed">
                    {paymentLink.desc}
                  </p>
                )}
              </div>

              {isMultiItem && paymentLink.items ? (
                <div className="pt-3 border-t border-[#E2E4DE] dark:border-[#242E28] space-y-2">
                  <p className="text-xs font-semibold text-[#5C665E] dark:text-[#8FA094]">
                    Itens incluídos
                  </p>
                  {paymentLink.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between text-sm text-[#111311] dark:text-[#F3F5F3]"
                    >
                      <span>
                        {item.qty}x {item.name}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatKz(item.price * item.qty)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="pt-3 border-t border-[#E2E4DE] dark:border-[#242E28] flex items-center justify-between">
                  <span className="text-sm font-medium text-[#434B45] dark:text-[#C1CBC3]">
                    Quantidade
                  </span>
                  <div className="inline-flex items-center border border-[#CBD0C7] dark:border-[#35443B] rounded-xl bg-[#F7F7F5] dark:bg-[#171E1A]">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      aria-label="Diminuir quantidade"
                      className="w-10 h-10 flex items-center justify-center text-[#111311] dark:text-[#F3F5F3] hover:bg-[#EFEFE9] dark:hover:bg-[#1D2520] rounded-l-xl cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => q + 1)}
                      aria-label="Aumentar quantidade"
                      className="w-10 h-10 flex items-center justify-center text-[#111311] dark:text-[#F3F5F3] hover:bg-[#EFEFE9] dark:hover:bg-[#1D2520] rounded-r-xl cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-[#E2E4DE] dark:border-[#242E28] flex items-baseline justify-between">
                <span className="text-sm text-[#434B45] dark:text-[#C1CBC3]">Total a pagar</span>
                <span className="font-mono text-2xl font-bold text-[#15803D] dark:text-[#34D399] tabular-nums">
                  {formatKz(totalAmount)}
                </span>
              </div>
            </div>
          </motion.section>

          {/* Coluna Direita: Módulo de Pagamento Direto */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 bg-white dark:bg-[#121714] border border-[#E2E4DE] dark:border-[#242E28] rounded-2xl p-6 sm:p-8 shadow-[var(--shadow-card)]"
          >
            <h2 className="font-display text-xl font-bold text-[#111311] dark:text-[#F3F5F3]">
              Pagamento Direto ao Vendedor
            </h2>
            <p className="text-sm text-[#434B45] dark:text-[#C1CBC3] mt-1">
              Escolhe como preferes pagar e confirma os teus dados para entrega no Cunene.
            </p>

            <form onSubmit={handleConfirmOrder} className="mt-6 space-y-6">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-sm text-red-800 dark:text-red-200">
                  {error}
                </div>
              )}

              <div className="space-y-2.5">
                <span className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3]">
                  Método de pagamento
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMethod('multicaixa')}
                    className={`flex items-center gap-2.5 p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      method === 'multicaixa'
                        ? 'border-[#166534] dark:border-[#34D399] bg-[#166534]/[0.07] dark:bg-[#10B981]/[0.12] text-[#111311] dark:text-[#F3F5F3]'
                        : 'border-[#E2E4DE] dark:border-[#242E28] bg-white dark:bg-[#171E1A] text-[#434B45] dark:text-[#C1CBC3] hover:border-[#CBD0C7] dark:hover:border-[#35443B]'
                    }`}
                  >
                    <Smartphone className="w-4 h-4 text-[#166534] dark:text-[#34D399] shrink-0" />
                    <div>
                      <p className="text-xs font-semibold">Multicaixa Express</p>
                      <p className="text-[11px] text-[#5C665E] dark:text-[#8FA094]">
                        Transferência direta
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMethod('iban')}
                    className={`flex items-center gap-2.5 p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      method === 'iban'
                        ? 'border-[#166534] dark:border-[#34D399] bg-[#166534]/[0.07] dark:bg-[#10B981]/[0.12] text-[#111311] dark:text-[#F3F5F3]'
                        : 'border-[#E2E4DE] dark:border-[#242E28] bg-white dark:bg-[#171E1A] text-[#434B45] dark:text-[#C1CBC3] hover:border-[#CBD0C7] dark:hover:border-[#35443B]'
                    }`}
                  >
                    <Building2 className="w-4 h-4 text-[#166534] dark:text-[#34D399] shrink-0" />
                    <div>
                      <p className="text-xs font-semibold">Transferência IBAN</p>
                      <p className="text-[11px] text-[#5C665E] dark:text-[#8FA094]">
                        Conta bancária
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMethod('entrega')}
                    className={`flex items-center gap-2.5 p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      method === 'entrega'
                        ? 'border-[#166534] dark:border-[#34D399] bg-[#166534]/[0.07] dark:bg-[#10B981]/[0.12] text-[#111311] dark:text-[#F3F5F3]'
                        : 'border-[#E2E4DE] dark:border-[#242E28] bg-white dark:bg-[#171E1A] text-[#434B45] dark:text-[#C1CBC3] hover:border-[#CBD0C7] dark:hover:border-[#35443B]'
                    }`}
                  >
                    <Truck className="w-4 h-4 text-[#166534] dark:text-[#34D399] shrink-0" />
                    <div>
                      <p className="text-xs font-semibold">Na Entrega</p>
                      <p className="text-[11px] text-[#5C665E] dark:text-[#8FA094]">
                        Dinheiro ou TPA
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F7F7F5] dark:bg-[#171E1A] border border-[#E2E4DE] dark:border-[#242E28] space-y-2">
                {method === 'multicaixa' && (
                  <>
                    <p className="text-xs font-semibold text-[#111311] dark:text-[#F3F5F3]">
                      Dados Multicaixa Express do Vendedor
                    </p>
                    {paymentLink.mcxPhone || paymentLink.whatsapp ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-base font-semibold text-[#111311] dark:text-[#F3F5F3]">
                          {paymentLink.mcxPhone || paymentLink.whatsapp}
                        </span>
                        <DSButton
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            copyValue(paymentLink.mcxPhone || paymentLink.whatsapp || '', 'mcx')
                          }
                        >
                          {copiedField === 'mcx' ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>Copiar número</span>
                        </DSButton>
                      </div>
                    ) : (
                      <p className="text-sm text-[#434B45] dark:text-[#C1CBC3]">
                        Confirma o pedido abaixo e envia mensagem para receber o número Express de{' '}
                        {paymentLink.seller}.
                      </p>
                    )}
                    <p className="text-xs text-[#5C665E] dark:text-[#8FA094]">
                      Referência da cobrança:{' '}
                      <span className="font-mono">{paymentLink.code}</span>
                    </p>
                  </>
                )}

                {method === 'iban' && (
                  <>
                    <p className="text-xs font-semibold text-[#111311] dark:text-[#F3F5F3]">
                      Dados Bancários (IBAN)
                    </p>
                    {paymentLink.iban ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-semibold text-[#111311] dark:text-[#F3F5F3] break-all">
                          {paymentLink.iban}
                        </span>
                        <DSButton
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => copyValue(paymentLink.iban || '', 'iban')}
                        >
                          {copiedField === 'iban' ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>Copiar IBAN</span>
                        </DSButton>
                      </div>
                    ) : (
                      <p className="text-sm text-[#434B45] dark:text-[#C1CBC3]">
                        Este vendedor não indicou IBAN público. Confirma o pedido para receber o
                        IBAN diretamente no WhatsApp.
                      </p>
                    )}
                  </>
                )}

                {method === 'entrega' && (
                  <p className="text-sm text-[#434B45] dark:text-[#C1CBC3]">
                    Pagas diretamente ao estafeta ou ao vendedor {paymentLink.seller} no momento da
                    entrega em {paymentLink.location} ou arredores.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="chk-name"
                    className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5"
                  >
                    Teu nome completo *
                  </label>
                  <DSInput
                    id="chk-name"
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Ex: Maria Ndapanda"
                  />
                </div>

                <div>
                  <label
                    htmlFor="chk-phone"
                    className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5"
                  >
                    Teu telefone / WhatsApp *
                  </label>
                  <DSInput
                    id="chk-phone"
                    type="tel"
                    required
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    placeholder="Ex: 923 000 000"
                    className="font-mono"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="chk-addr"
                  className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5"
                >
                  Bairro ou ponto de entrega
                </label>
                <DSInput
                  id="chk-addr"
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder={`Ex: Bairro Castilhos, ${paymentLink.location}`}
                />
              </div>

              <DSButton type="submit" variant="primary" size="lg" disabled={submitting} className="w-full">
                {submitting
                  ? 'A registar pedido...'
                  : `Confirmar Pagamento (${formatKz(totalAmount)})`}
              </DSButton>
            </form>
          </motion.section>
        </div>
      )}
    </main>
  );
}
