import { useState, useEffect, type FormEvent } from 'react';
import { Copy, Check, MessageCircle, ExternalLink, Link2 } from 'lucide-react';
import type { PaymentLinkItem, PaymentLinkPayload } from '../types';
import { buildPaymentUrl, buildWhatsappLink, formatKz } from '../utils/paymentLink';
import { DSButton, DSInput, DSModal, DSTextarea } from '../design-system/components';

interface PaymentLinkModalProps {
  isOpen: boolean;
  initialData?: {
    title: string;
    amount: number;
    seller: string;
    location: string;
    whatsapp?: string;
    mcxPhone?: string;
    iban?: string;
    desc?: string;
    img?: string;
    productId?: string;
    items?: PaymentLinkItem[];
    existingCode?: string;
  } | null;
  onClose: () => void;
  onOpenPaymentPage: (payload: PaymentLinkPayload) => void;
  showToast: (msg: string) => void;
}

export function PaymentLinkModal({
  isOpen,
  initialData,
  onClose,
  onOpenPaymentPage,
  showToast,
}: PaymentLinkModalProps) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [seller, setSeller] = useState('');
  const [location, setLocation] = useState('Ondjiva');
  const [mcxPhone, setMcxPhone] = useState('');
  const [iban, setIban] = useState('');
  const [desc, setDesc] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [generated, setGenerated] = useState<{ payload: PaymentLinkPayload; url: string } | null>(
    null
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setCopied(false);

    if (initialData) {
      setTitle(initialData.title);
      setAmount(String(initialData.amount));
      setSeller(initialData.seller);
      setLocation(initialData.location || 'Ondjiva');
      setMcxPhone(initialData.mcxPhone || initialData.whatsapp || '');
      setIban(initialData.iban || '');
      setDesc(initialData.desc || '');

      if (initialData.existingCode) {
        const payload: PaymentLinkPayload = {
          code: initialData.existingCode,
          title: initialData.title,
          amount: initialData.amount,
          seller: initialData.seller,
          location: initialData.location,
          whatsapp: initialData.whatsapp,
          mcxPhone: initialData.mcxPhone || initialData.whatsapp,
          iban: initialData.iban,
          desc: initialData.desc,
          img: initialData.img,
          productId: initialData.productId,
          items: initialData.items,
          createdAt: Date.now(),
        };
        setGenerated({ payload, url: buildPaymentUrl(payload) });
      } else {
        setGenerated(null);
      }
    } else {
      setTitle('');
      setAmount('');
      setSeller('');
      setLocation('Ondjiva');
      setMcxPhone('');
      setIban('');
      setDesc('');
      setGenerated(null);
    }
  }, [isOpen, initialData]);

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    setError('');
    const numAmount = Number(amount);
    if (!title.trim() || !Number.isFinite(numAmount) || numAmount <= 0) {
      setError('Indica o que estás a cobrar e o valor em Kz.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/payment-links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          amount: numAmount,
          seller: seller.trim() || 'Vendedor do Cunene',
          location,
          whatsapp: mcxPhone.trim(),
          mcxPhone: mcxPhone.trim(),
          iban: iban.trim(),
          desc: desc.trim(),
          img: initialData?.img,
          productId: initialData?.productId,
          items: initialData?.items,
        }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || 'Erro ao gerar link de pagamento.');
      }

      const data = (await response.json()) as { paymentLink: PaymentLinkPayload };
      const url = buildPaymentUrl(data.paymentLink);
      setGenerated({ payload: data.paymentLink, url });
      showToast('Link direto de pagamento gerado!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar link.');
    } finally {
      setLoading(false);
    }
  }

  function handleCopy() {
    if (!generated) return;
    navigator.clipboard?.writeText(generated.url);
    setCopied(true);
    showToast('Link copiado!');
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <DSModal
      isOpen={isOpen}
      onClose={onClose}
      titleId="paylink-modal-title"
      title="Link direto de pagamento"
      subtitle="Cria e partilha um link de cobrança imediato, sem conta necessária."
    >
      {generated ? (
        <div className="pt-5 space-y-5">
          <div className="p-4 rounded-xl bg-[#F7F7F5] dark:bg-[#121714] border border-[#E2E4DE] dark:border-[#242E28] space-y-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#5C665E] dark:text-[#8FA094]">
                {generated.payload.seller} · {generated.payload.location}
              </span>
              <span className="font-mono text-xs text-[#5C665E] dark:text-[#8FA094]">
                Ref: {generated.payload.code}
              </span>
            </div>
            <p className="font-display font-semibold text-base text-[#111311] dark:text-[#F3F5F3]">
              {generated.payload.title}
            </p>
            <p className="font-mono text-2xl font-bold text-[#15803D] dark:text-[#34D399] tabular-nums">
              {formatKz(generated.payload.amount)}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5">
              Link pronto para partilhar
            </label>
            <div className="flex items-center gap-2">
              <div className="flex-1 px-3 py-2.5 rounded-xl border border-[#CBD0C7] dark:border-[#35443B] bg-[#F7F7F5] dark:bg-[#121714] font-mono text-xs text-[#434B45] dark:text-[#C1CBC3] truncate">
                {generated.url}
              </div>
              <DSButton type="button" variant="secondary" size="md" onClick={handleCopy}>
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copiado' : 'Copiar'}</span>
              </DSButton>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={buildWhatsappLink(
                undefined,
                `Olá! Segue o link direto de pagamento para "${generated.payload.title}" (${formatKz(generated.payload.amount)}) na Praça do Cunene:\n${generated.url}`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl bg-[#166534] hover:bg-[#14532D] dark:bg-[#047857] dark:hover:bg-[#065F46] text-white text-sm font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Enviar no WhatsApp</span>
            </a>

            <DSButton
              type="button"
              variant="secondary"
              size="md"
              onClick={() => {
                const p = generated.payload;
                onClose();
                onOpenPaymentPage(p);
              }}
            >
              <ExternalLink className="w-4 h-4" />
              <span>Testar / Pagar Agora</span>
            </DSButton>
          </div>

          <button
            type="button"
            onClick={() => setGenerated(null)}
            className="w-full py-2 text-sm font-medium text-[#434B45] dark:text-[#C1CBC3] hover:text-[#111311] dark:hover:text-white cursor-pointer"
          >
            Criar outro link de pagamento
          </button>
        </div>
      ) : (
        <form onSubmit={handleGenerate} className="pt-4 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-sm text-red-800 dark:text-red-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="pl-title"
                className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5"
              >
                Produto ou descrição da cobrança *
              </label>
              <DSInput
                id="pl-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Saco de Feijão 25kg"
              />
            </div>

            <div>
              <label
                htmlFor="pl-amount"
                className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5"
              >
                Valor a receber (Kz) *
              </label>
              <DSInput
                id="pl-amount"
                type="number"
                min={1}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Ex: 12000"
                className="font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="pl-seller"
                className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5"
              >
                Teu nome ou loja
              </label>
              <DSInput
                id="pl-seller"
                type="text"
                value={seller}
                onChange={(e) => setSeller(e.target.value)}
                placeholder="Ex: Loja Júlia"
              />
            </div>

            <div>
              <label
                htmlFor="pl-mcx"
                className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5"
              >
                WhatsApp / Multicaixa Express
              </label>
              <DSInput
                id="pl-mcx"
                type="tel"
                value={mcxPhone}
                onChange={(e) => setMcxPhone(e.target.value)}
                placeholder="Ex: 923 456 789"
                className="font-mono"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="pl-iban"
              className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5"
            >
              IBAN para transferência (opcional)
            </label>
            <DSInput
              id="pl-iban"
              type="text"
              value={iban}
              onChange={(e) => setIban(e.target.value)}
              placeholder="Ex: AO06 0040 0000 ..."
              className="font-mono"
            />
          </div>

          <div>
            <label
              htmlFor="pl-desc"
              className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5"
            >
              Nota para o comprador (opcional)
            </label>
            <DSTextarea
              id="pl-desc"
              rows={2}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Detalhes de entrega ou levantamento em Ondjiva / Xangongo..."
            />
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            <DSButton type="submit" variant="primary" size="lg" disabled={loading} className="flex-1">
              <Link2 className="w-4 h-4" />
              <span>{loading ? 'A gerar...' : 'Gerar Link de Pagamento'}</span>
            </DSButton>
            <DSButton type="button" variant="secondary" size="lg" onClick={onClose}>
              Cancelar
            </DSButton>
          </div>
        </form>
      )}
    </DSModal>
  );
}
